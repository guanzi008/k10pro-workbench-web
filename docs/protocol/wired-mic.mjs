// SPDX-License-Identifier: MIT
// This is a separate audio cable, never a PTT or USB serial payload.
// Only explicitly selected non-default outputs may carry microphone audio.
export function bindWiredMic(input, note, listen, panel) {
  const native = panel.session.transport.command?.bind(panel.session.transport);
  const devices = navigator.mediaDevices;
  const supported = native || (devices?.selectAudioOutput && devices.getUserMedia &&
    globalThis.AudioContext?.prototype.setSinkId);
  let output, active, disposed=false, generation=0, preparing=false;
  const describe = message => { if (!disposed) note.textContent=message || '需接手台音频适配线'; };
  const refresh = () => {
    if(disposed)return;
    input.disabled=!supported || listen.checked || preparing || !!panel.startVoice || panel.held || panel.pendingUp;
    const blocked = String(input.checked || preparing);
    if (listen.dataset.wired !== blocked) {
      listen.dataset.wired=blocked;
      listen.dispatchEvent(new Event('route'));
    }
    if(!supported) describe('此浏览器不能指定送话输出，请用 App');
  };
  const lost=()=>{
    if(disposed || !input.checked)return;
    panel.ptt(false);
    stop();
    input.checked=false;
    describe('送话线路已断开，已松开 PTT');
    refresh();
  };
  async function arm() {
    if(!input.checked){output=null;describe();refresh();return;}
    preparing=true;refresh();
    try {
      if(native) await native('mic-authorize',{}, {timeout:30000});
      else {
        const device=await devices.selectAudioOutput();
        if (!device.deviceId || ['default','communications'].includes(device.deviceId) ||
            !/usb|wired|headphone|line out|耳机|有线/i.test(device.label))
          throw Error('请选择外接音频适配线');
        output=device.deviceId;
      }
      if(!disposed) describe('按住 PTT 使用手机麦克风');
    } catch(error) {
      if (!disposed) {input.checked=false;describe(native?error.message:'请连接并选择专用音频适配线');}
    } finally { preparing=false;refresh(); }
  }
  async function start(){
    if(preparing || disposed || listen.checked)throw Error('请先关闭手机收听并确认送话线路');
    const token=++generation;
    const current=active={};
    if(native) await native('mic-start');
    else {
      const ctx=current.ctx=new AudioContext();
      await ctx.setSinkId(output);
      if (token!==generation)return;
      if (ctx.sinkId!==output) throw Error('音频输出未就绪');
      ctx.onsinkchange=()=>{if(active===current && ctx.sinkId!==output)lost()};
      await ctx.resume();
      if (token!==generation)return;
      const stream=await devices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
      if (token!==generation){stream.getTracks().forEach(t=>t.stop());return;}
      current.stream=stream;
      for(const track of stream.getTracks())track.onended=lost;
      const gain=current.gain=ctx.createGain();
      gain.gain.value=0;
      ctx.createMediaStreamSource(stream).connect(gain).connect(ctx.destination);
    }
  }
  function stop(){
    generation++;
    const old=active;
    active=null;
    if (!old)return;
    if(native)void native('mic-stop').catch(()=>{});
    if(old.gain)old.gain.gain.value=0;
    old.stream?.getTracks().forEach(t=>{t.onended=null;t.stop()});
    if(old.ctx)void old.ctx.close().catch(()=>{});
  }
  function gate(){
    if(!active || active.gated)return;
    active.gated=true;
    if(native)void native('mic-gate').catch(lost);
    else if(active.ctx?.state==='running' && active.ctx.sinkId===output && active.gain)active.gain.gain.value=.12;
    else lost();
  }
  input.checked=false;
  input.onchange=()=>void arm();
  listen.addEventListener('change',refresh);
  addEventListener('k10-mic-lost',lost);
  describe();refresh();
  const route=panel.mic={
    get enabled(){return input.checked},
    start,stop,gate,refresh,
    dispose(){
      disposed=true;stop();
      listen.removeEventListener('change',refresh);
      removeEventListener('k10-mic-lost',lost);
      input.onchange=null;
      input.checked=false;
      delete listen.dataset.wired;
      listen.dispatchEvent(new Event('route'));
      input.disabled=true;
      if(panel.mic===route)panel.mic=null;
    }
  };
  return route;
}
