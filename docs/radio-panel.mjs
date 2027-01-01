// SPDX-License-Identifier: MIT
import { phoneSstv } from './core/phone-sstv.mjs';
import { BrowserAudioSink, RadioAudio } from './core/audio.mjs';
import { formatMHz, parseMHz } from './core/encoding.mjs';
import { deleteRecording, openRecordings, recentRecordings, storeRecording } from './core/recordings.mjs';
import { ProtocolError } from './protocol/frame.mjs';
import { MobileBluetooth } from './protocol/mobile.mjs';

export function bindLivePanel(el, showStatus) {
  let session, snapshot, selected = false, polling, updating, statusError;
  let manualRequest = false, switching = false;
  let renewal, renewing = false, tuneRevision = 0, nextStep = false;
  let held = null, tuningRequest = null;
  function stopRenewal() {
    clearInterval(renewal);
    renewal = null;
    held = null;
  }
  function startRenewal(target) {
    if (renewal || target.wired) return;
    renewal = setInterval(async () => {
      if (session !== target || target.closed || shuttingDown || renewing) return;
      renewing = true;
      const token = tuneRevision;
      try { await target.keepTuning(); }
      catch (error) {
        if (session !== target || token !== tuneRevision) return;
        if (error.code === 'RADIO_BUSY') {
          stopRenewal();
          manualTune = false;
          if (satTuning) window.dispatchEvent(new Event('k10-tune-released'));
        }
        showStatus(liveNote, error.message, true);
      } finally { renewing = false; }
    }, 1000);
  }
  let manualTune = false, satTuning = false, fmTracking = false, shortwave = false, shuttingDown = false;
  let audioPending = false, audioTransition = false;
  const shortwavePane = el('shortwave-panel');
  const audioPower = el('audio-power'), audioRecord = el('audio-record');
  const liveNote = el('live-note'), swNote = el('sw-note');
  const recordingList = el('recordings');
  const records = [];
  const archive = openRecordings();
  const recordingWrites = new Map();
  const browserSink = new BrowserAudioSink();
  const phoneDecoder = globalThis.sstv?.PhoneDecoder ? phoneSstv(el,showStatus,MobileBluetooth) : null;
  const audio = new RadioAudio({
    sink: browserSink,
    onPcm: samples => phoneDecoder?.feed(samples),
    onStop: () => phoneDecoder?.finish(),
    onUpdate: renderAudio,
    onRecording: addRecording,
  });

  const radioTask = () => snapshot?.control === 3;
  function renderAudio() {
    const pendingStop=session?.unconfirmedAudio;
    audioPower.textContent = session?.stoppingAudio ? '正在关闭…' : pendingStop ? '重试关闭' :
      audio.active ? '关闭接收音频' : '开启接收音频';
    const needsStock = session && !session.canPauseReport && session.mode !== 'stock';
    audioPower.disabled = radioTask() || fmTracking || audioPending || !!session?.stoppingAudio || !session?.live || (!audio.active && !pendingStop && (needsStock || shortwave));
    audioRecord.disabled = audioPending || !audio.active;
    audioRecord.textContent = audio.manual ? '结束录音' : '手动录音';
    const activeTransport=session?.wired?'USB':session?.longAudio?'蓝牙 241 B':'蓝牙 177 B';
    el('audio-counts').textContent = audio.active ?
      `${audio.open ? '正在接收' : '等待静噪打开'} · ${activeTransport} · ${audio.received} 帧 · 缺失 ${audio.lost} 帧 · 采样缺失 ${audio.missedMs} ms` : '';
    el('audio-note').textContent = radioTask() ? '手台正在独立跟频或录音，结束任务后可收听。' : fmTracking ? 'FM 跟踪中，请使用手台收听。' :
      pendingStop ? '手台尚未确认停止，请重试关闭。' : needsStock ? '请更新工作台固件，或选择原厂 APRS 上报模式。' :
      audio.active ? audio.autoRecord ? '收到来话时自动保存录音。' : '已开启接收音频。' :
      session?.canPauseReport && session.transport.kind === 'ble' ? '收音时暂停 KISS 或 GPS 上报，关闭后恢复。' : '';
    const capture=el('receive-sstv');
    capture.disabled=audioPower.disabled;
    capture.textContent=session?.stoppingAudio?'正在关闭…':pendingStop?'重试关闭':audio.active && el('audio-sstv').checked?'停止接收':'开始收图';
    el('receive-note').textContent=el('audio-counts').textContent || (session?.live ? el('audio-note').textContent || '选好频率后即可收图。' : '无需连接即可从 WAV 解码。实时收图请先连接工作台版手台。');
    el('sw-form').querySelector('[type="submit"]').disabled = radioTask() || audio.active || audioPending || !session?.live;
  }

  el('receive-sstv').onclick=()=>{
    if(session?.unconfirmedAudio){audioPower.click();return;}
    if(!el('audio-sstv').checked){el('audio-sstv').click();if(audio.active){renderAudio();return;}}
    audioPower.click();
  };
  el('audio-sstv').addEventListener('change',renderAudio);
  const opts=el('audio-play').closest('.option-row');
  window.addEventListener('k10-page',({detail})=>{
    if(detail==='media')el('media-options').append(opts);
    else el('audio-panel').insertBefore(opts,el('audio-power').closest('.buttons'));
  });
  function displayRecording(record) {
    if (records.some(item => item.id === record.id)) return;
    const url = URL.createObjectURL(record.blob);
    const row = document.createElement('li');
    const title = document.createElement('strong');
    title.textContent = `${new Date(record.time).toLocaleTimeString('zh-CN', { hour12: false })} · ${record.seconds.toFixed(1)} 秒`;
    const player = document.createElement('audio');
    player.controls = true;
    player.preload = 'none';
    player.src = url;
    player.addEventListener('play', () => {
      for (const item of records) if (item.player !== player) item.player.pause();
    });
    const actions = document.createElement('div');
    actions.className = 'option-row';
    const save = document.createElement('button');
    save.className = 'secondary';
    save.type = 'button';
    save.textContent = '保存 WAV';
    save.addEventListener('click', () => saveMedia(record.blob, record.name));
    actions.append(save);
    if (phoneDecoder) {
      const decode=document.createElement('button');
      decode.className='secondary';
      decode.type='button';
      decode.textContent='解码 SSTV';
      decode.onclick=()=>phoneDecoder.decode(record.blob);
      actions.append(decode);
    }
    const remove = document.createElement('button');
    remove.className = 'secondary';
    remove.type = 'button';
    remove.textContent = '移除';
    const item = { id: record.id, row, player, url, time: record.time };
    remove.addEventListener('click', async () => {
      try {
        await recordingWrites.get(item.id);
        await deleteRecording(await archive, item.id);
        removeRecording(item);
      } catch (error) { showStatus(liveNote, error.message, true); }
    });
    actions.append(remove);
    row.append(title, player, actions);
    const insert = records.findIndex(existing => existing.time < item.time);
    if (insert === -1) {
      records.push(item);
      recordingList.append(row);
    } else {
      records[insert].row.before(row);
      records.splice(insert, 0, item);
    }
    if (records.length > 12) removeRecording(records.at(-1));
    el('recordings-card').hidden = false;
  }

  function addRecording(record) {
    const saved = { ...record, id: `${record.time}-${crypto.getRandomValues(new Uint32Array(1))[0]}` };
    displayRecording(saved);
    const write = archive.then(db => storeRecording(db, saved))
      .catch(error => { showStatus(el('recording-location'), error.message, true); })
      .finally(() => recordingWrites.delete(saved.id));
    recordingWrites.set(saved.id, write);
  }

  void archive.then(recentRecordings).then(clips => clips.forEach(displayRecording));

  function removeRecording(item) {
    item.player.pause();
    URL.revokeObjectURL(item.url);
    item.row.remove();
    records.splice(records.indexOf(item), 1);
    el('recordings-card').hidden = false;
  }

  const saveMedia=(blob,name)=>MobileBluetooth.withFile('save-media',blob,name);
  el('sstv-card').hidden = el('sstv-option').hidden = !phoneDecoder;
  el('sstv-import').addEventListener('change',event=>{
    const file=event.target.files?.[0];
    event.target.value='';
    if(file)void phoneDecoder?.decode(file);
  });
  if(!phoneDecoder){
    el('receive-sstv').hidden=true;
    showStatus(el('recording-location'),'SSTV 解码模块加载失败，请重新载入页面。',true);
  }

  const idlePrompt = () => {
    if (!session) return '连接 8.01.53 工作台固件后可用。';
    if (session.locked) return '此手台启用了写频密码。';
    if (!session.identity) return '当前连接使用仅接收上报模式。';
    if (session.wired && ![15,17,19,21].includes(session.installerVersion)) return '请更新工作台固件和配套资源。';
    return '手台未返回实时状态。请检查工作台固件和配套 NOR 资源。';
  };

  function bind(next) {
    ++tuneRevision;
    tuningRequest = null;
    stopRenewal();
    nextStep = false;
    clearTimeout(polling);
    audio.stop();
    session = next;
    closingAudio=null;
    el('tune-side').disabled = false;
    el('tune-frequency').value = '';
    snapshot = null;
    for (const control of document.querySelectorAll('#tune-form input, #tune-form select, [data-step], #vfo-a, #vfo-b')) control.disabled = false;
    statusError = null;
    manualTune = satTuning = fmTracking = shortwave = shuttingDown = audioPending = audioTransition = selected = false;
    manualRequest = false;
    el('live-controls').hidden = true;
    el('vfo-display').hidden = el('tune-form').hidden = el('shortwave-panel').hidden = false;
    el('refresh-live').hidden = true;
    el('restore-tune').disabled = true;
    el('sw-close').disabled = true;
    el('tune-form').querySelector('[type="submit"]').disabled = true;
    liveNote.textContent=next?.identity && !next.locked ? '正在读取手台实时状态…' : idlePrompt();
    liveNote.dataset.error='false';
    renderAudio();
  }

  function showSnapshot(state) {
    const wasTask = radioTask();
    snapshot = state;
    if (radioTask() || wasTask) {
      el('tune-frequency').value = '';
      el('tune-side').value = String(state.selected);
    }
    for (const control of document.querySelectorAll('#tune-form input, #tune-form select, [data-step], #vfo-a, #vfo-b')) {
      control.disabled = radioTask() || (control.id === 'tune-side' && manualRequest);
    }
    el('live-controls').hidden = false;
    el('refresh-live').hidden = false;
    if (!selected && !manualTune && !satTuning) el('tune-side').value = String(state.selected);
    if (!manualTune && !satTuning && !el('tune-frequency').value && (radioTask() || document.activeElement!==el('tune-frequency'))) {
      const current=state.sides[Number(el('tune-side').value)];
      if(current?.rx) el('tune-frequency').value=formatMHz(current.rx);
    }
    const sides = ['vfo-a', 'vfo-b'], names = ['FM', 'AM', 'SSB', 'CW'];
    for (const [i, side] of state.sides.entries()) {
      const row = el(sides[i]);
      const badge = document.createElement('span'), frequency = document.createElement('strong');
      const status = document.createElement('span'), label = document.createElement('small');
      badge.textContent = i === 0 ? 'A' : 'B';
      frequency.textContent = side.rx ? formatMHz(side.rx).slice(0, -1) : '—';
      status.textContent = names[side.modulation] ?? '';
      label.textContent = [
        side.channel === null ? 'VFO' : `CH ${side.channel}`, side.name,
        side.bandwidth === 1 ? '窄带' : '宽带',
        ['低功率', '高功率', 'TURBO'][side.power], `静噪 ${side.squelch}`, side.aprs ? 'APRS' : '',
      ].filter(Boolean).join(' · ');
      row.dataset.selected = String(i === state.selected);
      row.setAttribute('aria-pressed', row.dataset.selected);
      row.replaceChildren(badge, frequency, status, label);
    }
    const battery = state.centivolts ? `${(state.centivolts / 100).toFixed(2)} V` : `ADC ${state.battery}`;
    el('live-meter').textContent = `RSSI ${state.rssi} · 电池 ${battery}`;
    const gps = state.gps;
    el('live-gps').textContent = gps.position ?
      `${gps.position.latitude.toFixed(4)}, ${gps.position.longitude.toFixed(4)}${gps.position.altitude === null ? '' : ` · ${gps.position.altitude} m`}` :
      gps.heard ? 'GPS 搜星' : gps.enabled ? '等待 GPS' : 'GPS 关闭';
    el('restore-tune').disabled = satTuning || (state.control !== 1 && !manualTune);
    if (!audioTransition && audio.active && !state.audio) {
      audio.stop();
      void session?.transport.audioPriority?.(false);
    }
    if (held && (state.control !== 1 || state.selected !== held.side || state.receiving !== held.side ||
        state.sides[held.side].rx !== held.hz)) {
      const input = el('tune-frequency');
      if (document.activeElement !== input && Number(input.value) === held.hz / 1e6) {
        const rx = state.sides[Number(el('tune-side').value)].rx;
        input.value = rx ? formatMHz(rx) : '';
      }
      stopRenewal();
      if (satTuning) window.dispatchEvent(new Event('k10-tune-released'));
      manualTune = false;
      el('restore-tune').disabled = state.control !== 1;
      showStatus(liveNote, '手台已恢复机身设置。');
    }
    if (satTuning && held && Number(el('tune-side').value) === held.side &&
        document.activeElement !== el('tune-frequency')) {
      el('tune-frequency').value = formatMHz(state.sides[held.side].rx);
    }
    if (radioTask()) showStatus(liveNote,'手台正在独立跟频或录音，可在手机工作台结束任务。');
    else if (wasTask) showStatus(liveNote,'手台任务已结束。');
    shortwave = state.control === 2;
    el('sw-close').disabled = !shortwave;
    el('tune-form').querySelector('[type="submit"]').disabled = radioTask() || satTuning || shortwave || manualRequest;
    renderAudio();
  }

  async function refresh(initial = false, pollAudio = false) {
    const target = session;
    if (!target || updating === target || shuttingDown || switching) return;
    if (!target.identity || target.locked || target.configBusy || target.panelActive) return;
    if (audioTransition || target.stoppingAudio || target.unconfirmedAudio) return;
    if (!initial && audio.active && (!pollAudio ||
        (Date.now()-target.lastAudio<2000 && !manualTune && !satTuning))) return;
    if (manualRequest || tuningRequest) return;
    const token = tuneRevision;
    updating = target;
    try {
      let state = target.live ? await target.liveStatus(!!held) : await target.detectLive();
      if (session!==target || token!==tuneRevision) return;
      if (held && state && !target.taggedStatus &&
          (state.control!==1 || state.selected!==held.side || state.receiving!==held.side ||
           state.sides[held.side].rx!==held.hz)) state=await target.liveStatus(true);
      if (token !== tuneRevision) return;
      if (session !== target || audioTransition || target.stoppingAudio) return;
      if (!state) {
        showStatus(liveNote, idlePrompt());
        el('refresh-live').hidden = false;
        return;
      }
      const firstStatus=!snapshot;
      showSnapshot(state);
      window.dispatchEvent(new Event('k10-live'));
      if(firstStatus && !radioTask())showStatus(liveNote,'工作台固件已连接。');
      else if(statusError && liveNote.textContent===statusError)showStatus(liveNote,'实时状态已恢复。');
      statusError=null;
    } catch (error) {
      if (session === target && !audioTransition && !target.stoppingAudio) {
        statusError=error.message;
        showStatus(liveNote, error.message, true);
      }
    } finally {
      if (updating === target) updating = null;
    }
  }

  addEventListener('k10-stop-settled',renderAudio);
  function startPolling(resumeAudio=false) {
    const target = session;
    let count = 0;
    const tick = async first => {
      if (!target || target !== session || target.closed) return;
      if (first || !document.hidden) await refresh(first, ++count % 3 === 0);
      if (target === session && resumeAudio && target.live && !audioPending && !audio.active) {
        resumeAudio=false;
        audioPower.click();
      }
      if (target === session && !target.closed) polling = setTimeout(() => void tick(false), 1750);
    };
    clearTimeout(polling);
    void tick(true);
  }

  async function stopTuning(target = session) {
    if (target === session) {
      ++tuneRevision;
      nextStep = false;
      stopRenewal();
    }
    if (target?.live && !target.closed) await target.reload();
    if (target === session) {
      manualTune = false;
      el('tune-frequency').value = '';
      el('restore-tune').disabled = true;
    }
  }

  async function tune(target, options, kind) {
    // The new frequency can already be on air while the old one is still
    // held in the panel. Only the tune readback may publish that transition.
    const request = {};
    tuningRequest = request;
    try { return await issueTune(target, options, kind); }
    finally { if (tuningRequest === request) tuningRequest = null; }
  }

  async function issueTune(target, options, kind) {
    if (radioTask()) throw Error('手台任务进行中，请先在手机工作台停止。');
    if (!target?.live || target.closed) throw Error('请连接工作台固件');
    if (target.configBusy) throw Error('请等待设置读写完成。');
    if (satTuning && kind !== 'satellite') throw Error('请先停止卫星跟踪');
    if (shortwave) throw Error('请先退出短波收听');
    const token = ++tuneRevision;
    // A front-panel key or PTT may have released the previous pass
    // between status polls. Never restart it on the next Doppler step.
    if (kind === 'satellite' && held) {
      const actual = await target.liveStatus(true);
      if (token !== tuneRevision || target !== session || !satTuning) return;
      if (!held || actual.control !== 1 || actual.selected !== held.side || actual.receiving !== held.side ||
          actual.sides[held.side].rx !== held.hz) {
        showSnapshot(actual);
        return;
      }
      if (actual.sides[held.side].rx === options.hz && held.side === options.side &&
          actual.sides[held.side].modulation === options.modulation &&
          actual.sides[held.side].bandwidth === options.bandwidth) {
        showSnapshot(actual);
        return;
      }
    }
    let state;
    const current = (retry=false) => session===target && token===tuneRevision && !shuttingDown &&
      (kind==='satellite' ? satTuning : !retry || !nextStep);
    try { state = await target.tune(options,current,held); }
    catch (error) {
      if (current() && error.code === 'TUNE_MISMATCH') {
        const actual=error.details?.state;
        if (held && actual?.control===1 && actual.selected===held.side &&
            actual.receiving===held.side && actual.sides[held.side].rx===held.hz) {
          throw new ProtocolError('手台仍在原接收频率', 'RADIO_BUSY');
        }
        stopRenewal();
        manualTune = false;
        if (satTuning) window.dispatchEvent(new Event('k10-tune-released'));
        if (actual) showSnapshot(actual);
      }
      if (current() && error.code === 'TIMEOUT') {
        // An uncertain satellite write also needs a read before the next
        // step. A local release must never trigger an automatic retune.
        manualTune = kind === 'manual';
        held = options;
        startRenewal(target);
        el('restore-tune').disabled = !manualTune;
      }
      throw error;
    }
    if (session === target && token === tuneRevision) {
      manualTune = kind === 'manual';
      held = options;
      startRenewal(target);
      showSnapshot(state);
      el('restore-tune').disabled = manualRequest || kind === 'satellite';
    }
  }

  async function shutdown(wasTracking = false) {
    const target = session;
    if (!target || target.closed) return;
    shuttingDown = true;
    stopRenewal();
    nextStep = false;
    clearTimeout(polling);
    try {
      if (audio.active || audioPending || target.unconfirmedAudio) await target.receiveAudio(false);
      if (shortwave) await target.shortwave('stop');
      if (manualRequest || manualTune || satTuning || wasTracking || snapshot?.control === 1) await stopTuning(target);
    } finally {
      audio.stop();
    }
  }

  // Stop a previously opened stream before the first FM tune. Keep the
  // radio speaker and squelch under local control until tracking ends.
  async function stopTrackingAudio(target) {
    if (target !== session || !fmTracking) return;
    audio.stop();
    await target.receiveAudio(false);
    if (session === target) renderAudio();
  }

  function enterTracking(fm) {
    if (radioTask() || !session?.live || session.configBusy || session.panelActive || !snapshot || shortwave || shuttingDown || audioPending || manualRequest) return false;
    const needsRestore = manualTune;
    manualTune = false;
    satTuning = true;
    fmTracking = fm;
    renderAudio();
    const stopAudio = fm && (audio.active || session.audioActive || snapshot.audio || session.unconfirmedAudio);
    return { needsRestore, stopAudio, side: Number(el('tune-side').value) };
  }

  for (const [i,id] of ['vfo-a','vfo-b'].entries()) {
    el(id).addEventListener('click', async () => {
      const target = session;
      if (radioTask() || !target?.live || target.configBusy || !snapshot || switching || manualRequest || audioPending || satTuning) return;
      if (manualTune || shortwave) { showStatus(liveNote, '请先恢复机身调频或退出短波。', true); return; }
      switching = true;
      try {
        if (snapshot.selected !== i) {
          const state = await target.selectSide(i);
          if (session !== target) return;
          showSnapshot(state);
        }
        el('tune-side').value = String(i);
        el('tune-side').dispatchEvent(new Event('change'));
        showStatus(liveNote, '当前主侧 ' + (i ? 'B' : 'A'));
      } catch (error) { if (session === target) showStatus(liveNote,error.message,true); }
      finally { switching = false; }
    });
  }
  for (const button of document.querySelectorAll('[data-step]')) button.onclick = () => {
    const side = snapshot?.sides[Number(el('tune-side').value)];
    if (radioTask() || !side || switching || satTuning || shortwave || shuttingDown) return;
    const input = el('tune-frequency');
    try {
      const hz = (input.value ? parseMHz(input.value) : side.rx) + Number(button.dataset.step)*Number(el('step-hz').value);
      if (hz < 25e6 || hz > 580e6) throw Error('接收频率超出范围');
      input.value = formatMHz(hz);
      if (manualRequest) nextStep = true;
      else el('tune-form').requestSubmit();
    } catch (error) { showStatus(liveNote,error.message,true); }
  };
  el('refresh-live').addEventListener('click', () => void refresh(true));
  el('tune-side').addEventListener('change', () => {
    selected = true;
    const side = snapshot?.sides[Number(el('tune-side').value)];
    if (side?.rx) el('tune-frequency').value = formatMHz(side.rx);
  });
  el('tune-form').addEventListener('submit', async event => {
    event.preventDefault();
    const target = session;
    if (radioTask() || manualRequest || switching || target?.configBusy) return;
    manualRequest = true;
    const submit = el('tune-form').querySelector('[type="submit"]');
    submit.disabled = el('tune-side').disabled = el('restore-tune').disabled = true;
    try {
      do {
        nextStep = false;
        try {
          await tune(target, {
            hz: parseMHz(el('tune-frequency').value), side: Number(el('tune-side').value),
            modulation: Number(el('tune-mod').value), bandwidth: Number(el('tune-bw').value),
            squelch: el('tune-sql').value === '' ? null : el('tune-sql').valueAsNumber,
          }, 'manual');
          if (session === target && manualTune) showStatus(liveNote, '临时接收频率已生效。');
        } catch (error) {
          if (session === target) showStatus(liveNote, error.message, true);
        }
      } while (nextStep && session === target && !target?.closed && !shuttingDown);
    } finally {
      if (session === target) {
        manualRequest = false;
        el('tune-side').disabled = false;
        el('restore-tune').disabled = satTuning || (!manualTune && snapshot?.control !== 1);
        submit.disabled = satTuning || shortwave || !target?.live;
      }
    }
  });
  el('restore-tune').addEventListener('click', async () => {
    try {
      await stopTuning();
      showStatus(liveNote, '已恢复机身设置。');
      await refresh(true, true);
    } catch (error) { showStatus(liveNote, error.message, true); }
  });

  // Channel reads can be requested while the recording is already visible
  // but the OFF acknowledgement is still in flight. Expose completion of
  // the whole UI transition, including the cleanup of audioPending.
  let closingAudio=null;
  audioPower.addEventListener('click', () => {
    if (audioPending || session?.stoppingAudio) return;
    const stopping=audio.active || session?.unconfirmedAudio;
    const pending=toggleAudio();
    if (stopping) closingAudio=pending;
  });
  async function toggleAudio() {
    const target = session;
    if (!target || radioTask() || fmTracking || audioPending || target.stoppingAudio) return;
    if (target.configBusy || target.panelActive) {showStatus(liveNote,'请等待设置读写完成。',true);return;}
    const on = !audio.active && !target.unconfirmedAudio;
    audioPending = audioTransition = true;
    renderAudio();
    try {
      if (on) {
        audio.play = el('audio-play').checked;
        audio.autoRecord = el('audio-auto').checked;
        if (audio.play) {
          try { await browserSink.unlock(); }
          catch { audio.play=false;el('audio-play').checked=false;showStatus(liveNote,'监听暂不可用，录音和解码可继续。',true); }
        }
        if(session!==target)return;
        audio.start();
      }
      // Stop the output, recording and decoder immediately. Keep the
      // session alive until the receiver's own state has been verified.
      if(!on)audio.stop();
      const pending=target.receiveAudio(on,text=>{
        if(session===target){el('audio-note').textContent=text;el('receive-note').textContent=text;}
      });
      renderAudio();
      await pending;
      if(target!==session)return;
      showStatus(el('audio-note'), on ? '已开启，等待来话。' : '接收音频已关闭。');
    } catch (error) {
      if(target!==session)return;
      audio.stop();
      showStatus(el('audio-note'), error.message, true);
      showStatus(liveNote, error.message, true);
    } finally {
      if(session===target){
        closingAudio=null;
        audioPending = audioTransition = false;
        renderAudio();
      }
    }
  }
  globalThis.addEventListener('k10-background',()=>{audio.finishRecording()});
  el('audio-record').addEventListener('click', () => audio.setManual(!audio.manual));
  el('audio-play').addEventListener('change', async event => {
    audio.play = event.target.checked;
    if (audio.active && audio.play) {
      try { await browserSink.unlock(); }
      catch (error) { showStatus(el('audio-note'), error.message, true); }
    }
  });
  el('audio-auto').addEventListener('change', event => {
    audio.autoRecord = event.target.checked;
    if (!audio.autoRecord && !audio.manual) audio.finishRecording();
    renderAudio();
  });

  function swStatus(state) {
    shortwave = state.active;
    el('sw-close').disabled = !shortwave;
    el('tune-form').querySelector('[type="submit"]').disabled = shortwave || satTuning || manualRequest;
    showStatus(swNote, !state.available ? '等不到短波状态，请检查配套 NOR 资源。' : !state.present ?
      '手台未检测到 Si4732。' : state.active ?
      `${['FM', 'AM', 'LSB', 'USB'][state.mode]} ${formatMHz(state.hz)} MHz · RSSI ${state.rssi} dBμV · SNR ${state.snr} dB` : 'Si4732 就绪。');
    renderAudio();
  }
  function swBandwidth() {
    const am = el('sw-mode').value === '1';
    const list = am ? [6, 4, 3, 2, 1, 1.8, 2.5] : [1.2, 2.2, 3, 4, .5, 1];
    el('sw-bandwidth').replaceChildren(...list.map((bw, index) => new Option(`${bw} kHz`, String(index))));
    el('sw-bfo').disabled = am;
  }
  el('sw-mode').addEventListener('change', swBandwidth);
  swBandwidth();
  for(const [id,hz,mode] of [['sw-am','7.100','1'],['sw-usb','14.270','3']]){
    el(id).onclick=()=>{el('sw-frequency').value=hz;el('sw-mode').value=mode;swBandwidth()};
  }
  el('sw-read').onclick=()=>shortwavePane.dispatchEvent(new Event('toggle'));
  shortwavePane.addEventListener('toggle', async () => {
    if (radioTask() || !shortwavePane.open)return;
    if (!session?.live || audio.active || satTuning || session.configBusy) {
      showStatus(swNote,!session?.live?'请连接工作台固件后重新检测。':'请先结束音频、卫星跟踪或设置读写。',true);return;
    }
    try { swStatus(await session.shortwave('query')); }
    catch (error) { showStatus(swNote, error.message, true); }
  });
  el('sw-form').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      if (radioTask() || !session || session.configBusy || audio.active || satTuning) throw Error('请先停止音频或卫星跟踪');
      if (manualTune) await stopTuning();
      swStatus(await session.shortwave('tune', {
        hz: parseMHz(el('sw-frequency').value), mode: Number(el('sw-mode').value),
        bandwidth: Number(el('sw-bandwidth').value), bfo: el('sw-bfo').disabled ? 0 : el('sw-bfo').valueAsNumber,
        agc: el('sw-agc').valueAsNumber, volume: el('sw-volume').valueAsNumber,
      }));
    } catch (error) { showStatus(swNote, error.message, true); }
  });
  el('sw-close').addEventListener('click', async () => {
    try {
      if(session){
        const target=session,state=await target.shortwave('stop');
        if(target!==session)return;
        swStatus(state);
        if(!state.active)await refresh();
      }
    }
    catch (error) { showStatus(swNote, error.message, true); }
  });

  return {
    bind, startPolling, shutdown, tune, stopTuning,
    onAudio: (command, data) => audio.feed(command, data),
    gps: () => snapshot?.gps.position,
    status: () => snapshot,
    refresh: () => refresh(true,true),
    onSatelliteTracking: enabled => {
      satTuning = enabled;
      if (!enabled) fmTracking = false;
      renderAudio();
      el('tune-form').querySelector('[type="submit"]').disabled = enabled || shortwave || !session?.live;
    },
    canTrack: () => Boolean(session?.live && !radioTask() && !shortwave && !shuttingDown),
    pendingAudioStop: () => (audioPending && closingAudio) || session?.stopTask,
    safeToEdit: () => !radioTask() && !session?.stoppingAudio && !session?.unconfirmedAudio && !session?.panelActive && !manualRequest && !switching && !audio.active && !audioPending && !shortwave && !manualTune && !satTuning,
    enterTracking, stopTrackingAudio,
  };
}
