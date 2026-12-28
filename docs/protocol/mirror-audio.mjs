// SPDX-License-Identifier: MIT
import {BrowserAudioSink,RadioAudio} from '../core/audio.mjs';
import {encodeMessage} from './frame.mjs';
import {LIVE,parseAudioControl} from './live.mjs';

const PHONE=0x20;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));

export function bindMirrorAudio(button,note,log=()=>{}){
  const sink=new BrowserAudioSink();
  let owner,running,busy,closing;

  function render(message){
    button.disabled=!owner || !!busy || !!closing;
    if(!busy)button.checked=!!running;
    const audio=running?.audio;
    const counts=audio?.received?' · '+audio.received+' 帧 · 缺失 '+audio.lost+
      (audio.missedMs?' · 采样缺失 '+audio.missedMs+' ms':''):'';
    note.textContent=message ?? (owner?.unconfirmedAudio?'手台未确认停止，请再次点开关重试。':audio ?
      (audio.open?(owner?.wired?'正在收听':'正在收听 · 读屏暂停'):'等待信号')+' · 手台静音'+counts : '开启后手台静音');
  }

  async function command(session,op){
    const flags=PHONE|(session.wired?0:session.longAudio?0xc0:0x80);
    const reply=await session.request(encodeMessage(LIVE.AUDIO,Uint8Array.of(op,op===1?flags:0)),
      LIVE.AUDIO+1, data=>data.length===12,{optional:true,replyMs:session.wired?1500:950});
    if(!reply)return null;
    session.lastMirrorRequest=performance.now();
    if(!(reply.payload[11]&PHONE))throw Error('本机收听需要配套的工作台固件和 NOR 资源。');
    return {...parseAudioControl(reply), muted:Boolean(reply.payload[9]&PHONE)};
  }

  async function query(session){
    const state=await command(session,2);
    if(state || session.closed)return state;
    // A missing ACK is ambiguous. Only query, never replay the start.
    await wait(120);
    return command(session,2);
  }

  async function release(current){
    if(running!==current)return;
    running=null;
    const {session,audio}=current;
    clearInterval(current.timer);
    const totals={received:audio.received,lost:audio.lost};
    audio.stop();
    try{
      if(session.closed || !current.requested)return;
      await session.stopReceiving(true,render);
    }finally{
      if(session.mirrorAudio===audio)session.mirrorAudio=null;
      log('本机收听结束 · 接收 '+totals.received+' 帧 · 缺失 '+totals.lost+' 帧');
    }
  }

  async function maintain(current){
    const {session,audio}=current;
    if(running!==current || current.probing || busy || closing || session.closed || session.mirrorTalking)return;
    if(sink.context.state!=='running'){
      await toggle(false,'播放已暂停，已结束收听。');
      return;
    }
    // Every acknowledged LCD request already renews the 5.5 s speaker
    // lease. Active audio needs no extra replies competing for FFF3.
    const now=performance.now();
    const recent=now-(session.lastMirrorRequest??-Infinity)<1800;
    const flowing=now-(audio.lastFrameAt??-Infinity)<1500;
    const checkDelivery=!session.wired && !flowing && now-current.checkedAt>=(session.longAudio?1800:4000);
    if(!checkDelivery && recent && (flowing || now-current.checkedAt<5000))return;
    current.probing=true;
    try{
      if(checkDelivery){
        current.checkedAt=now;
        let status;
        try{status=await session.liveStatus();}catch(error){
          if(session.closed || error.code!=='TIMEOUT')throw error;
          if(current!==running || busy || closing || session.mirrorTalking)return;
          log(error.message);
          status=error.details?.audio;
          if(!status)return;
        }
        if(current!==running || busy || closing || session.mirrorTalking)return;
        if(!status.audio || status.muted===false){
          current.requested=false;
          await toggle(false,'手台已结束本机收听。');
          return;
        }
        const previous=current.attempted;
        current.attempted=status.attempted;
        if(!audio.received && status.capturing!==current.capturing){
          current.capturing=status.capturing;
          log(status.capturing?'手台采集中，已尝试 '+status.attempted+' 帧 · 网页尚未收到音频':
            '手台未采集音频，等待接收信号');
        }
        if(session.longAudio && status.capturing && status.frameBytes===241 &&
           (previous!==undefined || !audio.received) && ((status.attempted-(previous??0))&65535)>=4 &&
           performance.now()-(audio.lastFrameAt??-Infinity)>1500){
          session.longAudio=false;
          const next=await command(session,1);
          if(current!==running || busy || closing)return;
          if(next && (!next.enabled || !next.muted))throw Error('短帧切换失败');
          log(next?'未收到完整长帧，已切换到 177 B。':'已请求切换到 177 B，等待音频。');
        }
        return;
      }
      if(!recent && (flowing || now-current.checkedAt<5000)){
        await session.renew();
        session.lastMirrorRequest=performance.now();
        return;
      }
      current.checkedAt=now;
      const state=await command(session,2);
      if(running!==current || busy || closing)return;
      if(!state){
        if(performance.now()-(audio.lastFrameAt??-Infinity)<1500)return;
        if(++current.misses<3){log('本机收听状态暂未返回，等待下一次确认。');return;}
        await toggle(false,'收听状态持续无回复，已结束收听。');
      }else if(!state.enabled || !state.muted){
        current.requested=false;
        await toggle(false,'手台已结束本机收听。');
      }else current.misses=0;
    }catch(error){
      if(!session.closed && running===current && !busy && !closing)await toggle(false,error.message);
    }finally{current.probing=false;}
  }

  async function change(session,on){
    if(!on){if(running)await release(running);return;}
    await sink.unlock();
    if(sink.context.state!=='running')throw Error('浏览器未允许播放声音。');
    if(owner!==session || session.closed || closing || document.hidden)return;
    if(session.stopTask)await session.stopTask;
    if(session.unconfirmedAudio){await session.stopReceiving(true,render);return;}
    const state=await query(session);
    if(owner!==session || session.closed || closing || document.hidden)return;
    if(!state)throw Error('手台未返回收听能力，请稍后再试。');
    if(state.enabled && !state.muted)throw Error('请先关闭电台页的接收音频。');
    const audio=new RadioAudio({sink,onUpdate:()=>{if(running?.audio===audio && !busy)render()}});
    const current=running={session,audio,misses:0,requested:false};
    session.lastAudio=0;
    session.previousAttempt=undefined;
    session.mirrorAudio=audio;
    audio.start();
    try{
      current.requested=true;
      const started=state.enabled && !session.recoverMirror ? state : await command(session,1) ?? await query(session);
      if(!started?.enabled || !started.muted){
        if(started)current.requested=false;
        throw Error('手台未确认本机收听。');
      }
      if(session.closed || owner!==session || closing || document.hidden){await release(current);return;}
      current.checkedAt=performance.now();
      current.timer=setInterval(()=>void maintain(current),1000);
      log(state.enabled?'已接回本机收听。':'本机收听已开启 · 手台静音');
    }catch(error){await release(current);throw error;}
  }
  async function toggle(on,message){
    if(!owner || busy || closing)return;
    const session=owner;
    if(session.mirrorTalking){render('请先松开 PTT。');return;}
    session.mirrorChanging=true;
    const task=busy=change(session,on);
    render(on && !session.unconfirmedAudio?'正在开启…':'正在关闭…');
    try{await task;}catch(error){message=error.message;if(!session.closed)log(message);}
    finally{
      session.mirrorChanging=false;
      if(task===busy)busy=null;
      if(session===owner)render(message);
    }
  }
  function stop(){
    owner=null;
    if(closing)return closing;
    closing=(async()=>{
      try{await busy;}catch{/* Reported by toggle. */}
      if(running)await release(running);
    })().catch(()=>{}).finally(()=>{closing=null;render()});
    render();
    return closing;
  }

  button.onchange=()=>void toggle(button.checked);
  document.addEventListener('visibilitychange',()=>{if(document.hidden && owner)void toggle(false)});
  render();
  return {bind(session){owner=session;render()},stop};
}
