// SPDX-License-Identifier: MIT
import {BrowserAudioSink, RadioAudio} from '../core/audio.mjs';
import {encodeMessage} from './frame.mjs';
import {LIVE,parseAudioControl} from './live.mjs';

// Opt in only after a read-only capability check. Older firmware ignores
// flag 0x20, which would leave the speaker on and prevent panel controls.
export function bindMirrorAudio(button, note) {
  const sink = new BrowserAudioSink();
  let owner, running, busy, closing;
  function render(message) {
    button.disabled = !owner || !!busy || !!closing || button.dataset.wired === 'true';
    if (!busy) button.checked = !!running;
    note.textContent = message ?? (running
      ? running.audio.open ? '正在收听 · 手台静音' : '等待信号 · 手台静音'
      : '开启后手台静音');
  }
  async function command(session, op) {
    const flags = 0x20 | (session.wired ? 0 : 0x80);
    const reply = await session.request(encodeMessage(LIVE.AUDIO,
      Uint8Array.of(op, op === 1 ? flags : 0)), LIVE.AUDIO+1,
      data => data.length===12, {optional:true, replyMs:1500});
    if (!reply) throw Error('收音未收到回执，请重新连接。');
    if (!(reply.payload[11] & 0x20)) throw Error('手机收听需要更新工作台固件和 NOR 资源。');
    return {...parseAudioControl(reply), muted: Boolean(reply.payload[9] & 0x20)};
  }
  async function release(current) {
    if (running === current) running = null;
    const {session,audio} = current;
    if (session.mirrorAudio === audio) session.mirrorAudio = null;
    audio.stop();
    clearInterval(current.check);
    if (!session.closed && current.requested) {
      try {
        if ((await command(session,0)).enabled) throw Error('手台未停止收音');
      } catch (error) {
        // Do not keep the mute lease alive with further panel reads.
        if (!session.closed) { session.close(error); session.onDisconnect(error); }
        throw error;
      }
    }
  }
  async function change(session,on) {
    if (!on) {
      if (running) await release(running);
      return;
    }
    await sink.unlock();
    if (sink.context.state !== 'running') throw Error('手机未允许播放声音。');
    if (owner !== session || session.closed || closing || document.hidden) return;
    const state = await command(session,2);
    if (owner !== session || session.closed || closing || document.hidden) return;
    if (state.enabled) throw Error('请先关闭电台页的接收音频。');
    const audio = new RadioAudio({sink, onUpdate:()=>{ if (running?.audio===audio && !busy) render(); }});
    const current = running = {session,audio};
    session.mirrorAudio = audio;
    audio.start();
    try {
      current.requested = true;
      const started = await command(session,1);
      if (!started.enabled || !started.muted) throw Error('手台未确认静音。');
      if (session.closed || owner!==session || closing) return;
      if (document.hidden) { await release(current); return; }
      current.check = setInterval(async()=>{
        if (current!==running || current.probing || busy || closing || session.mirrorTalking) return;
        current.probing = true;
        try {
          const state = await command(session,2);
          if (current===running && (!state.enabled || !state.muted || sink.context.state!=='running'))
            await toggle(false,'收听已停止，请重新开启。');
        } catch (error) {
          if (current===running) await toggle(false,error.message);
        } finally { current.probing=false; }
      },2500);
    } catch (error) {
      await release(current);
      throw error;
    }
  }
  async function toggle(on,message) {
    if (!owner || busy || closing) return;
    const session=owner;
    const task=busy=change(session,on);
    render(on?'正在开启…':'正在关闭…');
    try {await task;} catch (error) {message=error.message;}
    finally {
      if (task===busy) busy=null;
      if (session===owner) render(message);
    }
  }
  button.addEventListener('route',()=>render());
  button.onchange=()=>void toggle(button.checked);
  function stop() {
    owner = null;
    if (closing) return closing;
    closing = (async()=>{
      try {await busy;} catch { /* Already reported by toggle. */ }
      if (running) await release(running);
    })().catch(()=>{}).finally(()=>{closing=null;render();});
    render();
    return closing;
  }
  document.addEventListener('visibilitychange',()=>{if (document.hidden && owner) void toggle(false);});
  render();
  return { bind(session){owner=session;render();}, stop };
}
