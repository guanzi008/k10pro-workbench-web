// SPDX-License-Identifier: MIT
import {bindWiredMic} from './protocol/wired-mic.mjs';
import {bindMirrorAudio} from './protocol/mirror-audio.mjs';
import {Handset} from './protocol/panel.mjs';

export function bindHandset(el, status, live, log) {
  const retry=el('mirror-retry'), display=el('screen'), note=el('screen-note'), keys=el('keypad');
  const ctx=display.getContext('2d'), image=ctx.createImageData(128,64);
  const monitor=bindMirrorAudio(el('phone-audio'),el('mirror-audio-note'),log);
  let session, panel, pressed, leaving;
  const visible=()=>document.body.dataset.page==='mirror' && !document.hidden;
  const say=(text,error)=>{
    if(note.textContent!==text || note.dataset.error!==String(!!error))status(note,text,error);
  };
  const controls=[
    [20,'A/B'],[21,'V/M'],[22,'BAND'],[19,'侧键 3'],
    [2,'MENU'],[6,'◀'],[10,'▶'],[14,'EXIT'],
    [3,'1'],[7,'2'],[11,'3'],[15,'＊'],
    [4,'4'],[8,'5'],[12,'6'],[16,'0'],
    [5,'7'],[9,'8'],[13,'9'],[17,'#'],
    [0,'侧键 1'],[1,'侧键 2'],[18,'PTT · 按住讲话']
  ];
  let inverse=false, latest, start=performance.now(), frames=0;
  function paint(bytes){
    const on=inverse?[7,14,23,255]:[204,230,255,255], off=inverse?[204,230,255,255]:[7,14,23,255];
    for(let y=0;y<64;y++)for(let x=0;x<128;x++) {
      const ink=bytes[(y>>3)*128+x]&(1<<(y&7));
      image.data.set(ink?on:off,4*(y*128+x));
    }
    ctx.putImageData(image,0,0);
  }
  function reset(){
    latest=null;frames=0;start=performance.now();
    el('empty').hidden=false;
    el('pause').textContent='暂停';
    el('fps').textContent='— 帧 / 秒';
    el('telemetry').textContent='电量 —　信号 —';
    for(const id of ['pause','one','save-screen'])el(id).disabled=true;
  }
  el('invert').onclick=()=>{inverse=!inverse;el('invert').setAttribute('aria-pressed',inverse);if(latest)paint(latest)};
  el('rate').onchange=()=>{if(panel){panel.interval=1000/Number(el('rate').value);panel.wake?.()}};
  el('pause').onclick=()=>{
    if(!panel||panel.held||panel.pendingUp)return;
    panel.frozen=!panel.frozen;panel.wake?.();
    el('pause').textContent=panel.frozen?'继续':'暂停';
    el('fps').textContent=panel.frozen?'已暂停':'正在读屏';
    for(const key of keys.children)key.disabled=panel.frozen || (key.dataset.key==='18'&&!panel.canTalk);
  };
  el('one').onclick=()=>{if(panel){panel.single=true;panel.wake?.()}};
  el('save-screen').onclick=()=>{
    if(!latest)return;
    const a=document.createElement('a');a.download='K10-LCD-'+Date.now()+'.png';
    a.href=display.toDataURL('image/png');a.click();
  };
  const render=bytes=>{
    if(!panel||leaving)return;
    latest=bytes.slice();paint(latest);
    el('empty').hidden=true;
    const now=performance.now();frames++;
    if(now-start>=900){el('fps').textContent=(frames*1000/(now-start)).toFixed(1)+' 帧 / 秒';start=now;frames=0}
    for(const id of ['pause','one','save-screen'])el(id).disabled=panel.held||panel.pendingUp;
    for(const key of keys.children)key.disabled=panel.frozen || !panel?.ready || (key.dataset.key==='18' && !panel.canTalk);
    if(panel){
      if (panel.ready && !retry.hidden) {
        monitor.bind(session);
        bindWiredMic(el('wired-mic'),el('wired-note'),el('phone-audio'),panel);
        retry.hidden=true;
        if(session.resumeMonitor && visible()){
          session.resumeMonitor=false;
          el('phone-audio').click();
        }
      }
      keys.dataset.tx=String(panel.held && panel.talking);
      const mic=panel.mic?.enabled?'手机':'手台';
      say(panel.notice || (panel.held ? panel.talking?'正在发射，请对'+mic+'麦克风讲话':'等待手台确认…':'按住 PTT 讲话，松开结束。'),Boolean(panel.notice));
    }
  };
  function release(event,cancelled=true) {
    if (!pressed || (event && event.pointerId!==pressed.id))return;
    const {bit,start,button}=pressed;
    pressed=null;
    button.classList.remove('pressed');
    if(bit===18) {panel?.ptt(false);keys.dataset.tx='false';}
    else if(!cancelled)panel?.press(bit,performance.now()-start>=900);
  }
  for(const [bit,name] of controls) {
    const btn=document.createElement('button');
    btn.type='button';btn.disabled=true;btn.textContent=bit===18?'PTT':name;btn.dataset.key=bit;
    btn.oncontextmenu=e=>e.preventDefault();
    btn.onpointerdown=e=>{
      if(!panel?.ready || panel.frozen || session.mirrorChanging || session.unconfirmedAudio || e.button!==0 || pressed || leaving)return;
      btn.setPointerCapture(e.pointerId);
      pressed={id:e.pointerId,start:performance.now(),bit,button:btn};
      btn.classList.add('pressed');
      if(bit===18)panel.ptt(true);
    };
    btn.onpointerup=e=>release(e,false);
    btn.onpointercancel=btn.onlostpointercapture=e=>release(e);
    btn.onclick=e=>{if(e.detail===0 && bit!==18 && !pressed && !session?.unconfirmedAudio)panel?.press(bit,false)};
    keys.append(btn);
  }
  function stop() {
    if(leaving)return leaving;
    if(!panel)return;
    const old=panel;
    release();
    const owner=session;
    leaving=(async()=>{
      await old.shutdown();
      if(panel===old)panel=null;
      await monitor.stop();
      owner.panelActive=false;
      if(owner===session)dispatchEvent(new Event('k10-stop-settled'));
      reset();
      retry.hidden=false;
      retry.disabled=false;
      for(const key of keys.children)key.disabled=true;
      if(owner===session && !owner.closed)void live.refresh();
    })().finally(()=>{leaving=null});
    return leaving;
  }
  async function show(){
    if(leaving)await leaving;
    if(!visible() || panel)return;
    retry.hidden=false;
    retry.disabled=false;
    retry.textContent=session?.identity?'重新读屏':'连接手台';
    if(!session?.identity){retry.hidden=true;say(session?'仅接收上报模式':'连接后可点按或长按按键。');return;}
    if(!session.live){
      say(session.locked?'手台启用了写频密码，请在机身核对设置。':session.wired && session.installerVersion!==15 ?
        '请安装 8.01.53 工作台固件和对应资源。':'正在获取手台状态…');
      return;
    }
    if(!live.safeToEdit() || session.configBusy){
      say('请等待实时状态，或先结束调频、收音、短波和设置读写。',true);return;
    }
    session.panelActive=true;
    retry.disabled=true;
    const current=panel=new Handset(session,render,say);
    current.interval=1000/Number(el('rate').value);
    const state=live.status();
    if(state)el('telemetry').textContent=el('live-meter').textContent;
    current.sample=async()=>{
      const status=await session.liveStatus();
      if(panel===current && status)el('telemetry').textContent='RSSI '+status.rssi+' · '+(status.centivolts?(status.centivolts/100).toFixed(2)+' V':'电量 —');
    };
    say('正在读取屏幕…');
    try{await current.run();}
    catch(error){if(current===panel){say(error.message,true);await stop();}}
  }
  addEventListener('k10-live',()=>{if(visible() && !panel && !leaving && live.safeToEdit())void show()});
  retry.onclick=()=>session?.identity?(session.live?void show():void live.refresh()):el('setup').click();
  addEventListener('k10-page',e=>{if(e.detail==='mirror')void show();else void stop()});
  addEventListener('blur',()=>release());
  addEventListener('pagehide',()=>release());
  addEventListener('keydown',e=>{
    if(e.code!=='Space'||!visible()||!panel?.ready||e.repeat||pressed||panel.frozen||session.mirrorChanging||session.unconfirmedAudio||
      e.target.closest('input,select,button,textarea,summary,dialog,[contenteditable]'))return;
    e.preventDefault();
    const button=keys.querySelector('[data-key="18"]');
    pressed={id:-1,bit:18,start:performance.now(),button};
    button.classList.add('pressed');panel.ptt(true);
  });
  addEventListener('keyup',e=>{if(e.code==='Space'&&pressed?.id===-1)release()});
  addEventListener('k10-background',()=>void stop());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)void stop();else void show()});
  return {
    bind(next){
      if(session===next)return;
      void stop();reset();session=next;
      ctx.clearRect(0,0,128,64);
      if(visible())void show();
    },
    shutdown:stop
  };
}
