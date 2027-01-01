// SPDX-License-Identifier: MIT
import { canTrackEpoch, fetchOrbit, lookAngle, parseOrbit, predictPasses, SATELLITES } from './core/orbit.mjs';
import { formatMHz, parseMHz } from './core/encoding.mjs';
import { MobileBluetooth } from './protocol/mobile.mjs';

export function bindSatellitePanel(el, showStatus, radioPanel) {
  const form = el('sat-form'), list = el('sat-select'), track = el('sat-track'), note = el('sat-note');
  const entries = el('sat-passes');
  let observer, radio, prediction, imported, calculation, trackTimer, tracking, lastFrequency, trackingRequest;
  let updateTimer;
  list.replaceChildren(...SATELLITES.map((sat, i) => new Option(sat.name, String(i))));
  el('sat-frequency').disabled=true;el('sat-frequency').placeholder='轨道观测';
  const chosen = () => SATELLITES[Number(list.value)];
  if(el('sat-kind')) el('sat-kind').onchange=event=>{
    const old=list.value,kind=event.target.value;
    list.replaceChildren(...SATELLITES.flatMap((sat,i)=>{
      const matches=kind==='all' || sat.name.includes(kind) || (kind==='FM' && sat.fm);
      return matches ? [new Option(sat.name,String(i))]:[];
    }));
    if([...list.options].some(o=>o.value===old))list.value=old;
    if(list.value!==old)list.dispatchEvent(new Event('change'));
  };

  function updateButtons() {
    el('sat-from-gps').disabled = !radioPanel.gps();
    track.textContent = tracking ? '停止跟踪' : chosen()?.fm ? '只跟频 · 手台收听' : '跟踪接收频率';
    track.disabled = chosen().observe || !tracking && (!prediction || !radioPanel.canTrack() ||
      !canTrackEpoch(prediction.orbit.epoch) || Boolean(trackingRequest));
  }

  function currentLook() {
    const now = Date.now();
    if (!prediction) return;
    const pos = lookAngle(prediction.orbit, observer, now, prediction.hz);
    if (pos) {
      el('sat-now').textContent = `方位 ${pos.azimuth.toFixed(0)}° · 仰角 ${pos.elevation.toFixed(1)}°`+(prediction.hz?' · '+formatMHz(pos.frequency)+' MHz':'');
    }
    const next=prediction.passes.find(p=>p.rise>now);
    if (el('sat-aim')) aim(pos?.elevation<0 && next ? next.points[0] : pos);
    const points = prediction.passes.find(pass => pass.set >= now)?.points;
    drawSky(el('sat-sky'), points ?? [], pos?.elevation >= 0 ? pos : null);
    return pos;
  }

  let heading, target, pointing = false;
  function renderAim() {
    const pin = el('sat-dot'), note = el('sat-guide');
    pin.hidden = true;
    if (!pointing) {note.textContent=el('sat-mount')?.value==='rear'?'将手机背面指向卫星。':'将屏幕上沿指向卫星。';return;}
    if (!target) {note.textContent='请先计算过境。';return;}
    if (!heading) {note.textContent='等待手机方向…';return;}
    const dx=(target.azimuth-heading.azimuth+540)%360-180;
    const dy=target.elevation-heading.elevation;
    const rad=Math.PI/180;
    const a=heading.elevation*rad,b=target.elevation*rad;
    const cosine=Math.sin(a)*Math.sin(b)+Math.cos(a)*Math.cos(b)*Math.cos(dx*rad);
    const error=Math.acos(Math.max(-1,Math.min(1,cosine)))/rad;
    const near=error<=5;
    const move=(v,plus,minus)=>Math.abs(v)<3?'':(v>0?plus:minus)+Math.abs(v).toFixed(0)+'°';
    const guide=near?'已对准': [move(dx,'右转','左转'),move(dy,'抬高','压低')].filter(Boolean).join(' · ');
    note.textContent=(target.elevation < 0 ? '地平线下 · ' : '') + guide + ' · 偏差 '+error.toFixed(1)+'°' +
      (heading.uncalibrated ? ' · 请校准指南针' : heading.trueNorth ? ' · 真北' : ' · 磁北');
    pin.style.left=(50+Math.max(-43,Math.min(43,dx*.55*Math.cos(b))))+'%';
    pin.style.top=(50-Math.max(-40,Math.min(40,dy)))+'%';
    pin.dataset.aligned=String(near);
    pin.hidden=false;
  }
  function aim(position) {target=position;renderAim();}
  function switchAim(on) {
    pointing=on; heading=null;
    el('sat-aim').textContent=on?'关闭指向':'手机指向';
    el('sat-reticle').hidden=!on;
    renderAim();
    MobileBluetooth.post({action:'pointing',enabled:on,rear:el('sat-mount')?.value==='rear'});
  }
  if (el('sat-aim')) {
    el('sat-aim').onclick=()=>switchAim(!pointing);
    el('sat-mount').onchange=()=>pointing?switchAim(true):renderAim();
    el('sat-phone').onclick=()=>{
      showStatus(note,'正在获取手机位置…');
      MobileBluetooth.post({action:'phone-fix'});
    };
    globalThis.addEventListener('k10-sensors',({detail:d})=>{
      if (d.motionError) {switchAim(false);el('sat-guide').textContent=d.motionError;}
      if (d.locationError) showStatus(note,d.locationError,true);
      if (Number.isFinite(d.lat) && Number.isFinite(d.lon)) {
        el('sat-lat').value=d.lat.toFixed(6);
        el('sat-lon').value=d.lon.toFixed(6);
        height=d.alt; changeInputs();
        showStatus(note,'已获取手机位置，精度约 '+Math.round(d.accuracy)+' 米。');
      }
      if (pointing && Number.isFinite(d.azimuth)) {const alpha=0.55;
        const delta=heading ? (d.azimuth-heading.azimuth+540)%360-180 : 0;
        heading=heading ? {...d,azimuth:(heading.azimuth+delta*alpha+360)%360,
          elevation:heading.elevation+alpha*(d.elevation-heading.elevation)} : d;
        renderAim();}
    });
    globalThis.addEventListener('k10-background',()=>{ if(pointing) switchAim(false); });
    globalThis.addEventListener('k10-page',e=>{if(pointing && e.detail!=='satellite')switchAim(false)});
  }

  function changeInputs() {
    calculation?.abort();
    if (tracking) void stopTracking(true);
    prediction = null;
    if (pointing) switchAim(false);
    if (el('sat-aim')) aim(null);
    el('sat-results').hidden = true;
    showStatus(note, '设置观测位置后计算过境。');
    updateButtons();
  }

  list.addEventListener('change', () => {
    el('sat-frequency').disabled=!!chosen().observe;
    el('sat-frequency').value=chosen().observe?'':formatMHz(chosen().hz);
    el('sat-orbit-download').href = `https://celestrak.org/NORAD/elements/gp.php?CATNR=${chosen().id}&FORMAT=JSON`;
    if (imported?.id !== chosen().id) imported = null;
    changeInputs();
  });
  for (const name of ['sat-frequency', 'sat-lat', 'sat-lon']) el(name).addEventListener('input', changeInputs);
  let height = 0;
  el('sat-lat').addEventListener('input', () => { height = 0; });
  el('sat-lon').addEventListener('input', () => { height = 0; });
  el('sat-from-gps').addEventListener('click', () => {
    const fix = radioPanel.gps();
    if (!fix) return;
    el('sat-lat').value = fix.latitude.toFixed(6);
    el('sat-lon').value = fix.longitude.toFixed(6);
    height = fix.altitude ?? 0;
    changeInputs();
  });
  el('sat-orbit-file').addEventListener('change', async event => {
    const file = event.target.files?.[0], id = chosen().id;
    if (!file) return;
    event.target.value = '';
    try {
      if (file.size > 64000) throw Error('轨道文件超过 64 KiB');
      const orbit = parseOrbit(await file.text(), id);
      if (chosen().id !== id) return;
      imported = { id, orbit };
      changeInputs();
      showStatus(note, '轨道文件已导入，可以计算过境。');
    } catch (error) { showStatus(note, error.message, true); }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const lat = el('sat-lat').valueAsNumber, lon = el('sat-lon').valueAsNumber;
    if (!(lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180)) {
      showStatus(note, '请输入有效的观测纬度和经度。', true);
      return;
    }
    changeInputs();
    const task = new AbortController();
    calculation = task;
    showStatus(note, '正在计算过境…');
    try {
      const sat = chosen(), hz = sat.observe ? 0 : parseMHz(el('sat-frequency').value);
      if (!sat.observe && (hz < 1000000 || hz > 0xffffffff)) throw Error('下行频率超出范围');
      const orbit = imported?.id === sat.id ? imported.orbit : await fetchOrbit(sat.id, task.signal,
        MobileBluetooth.available ? MobileBluetooth.orbitSource : undefined);
      if (task.signal.aborted) return;
      observer = { lat, lon, alt: height };
      const passes = predictPasses(orbit, observer, Date.now(), hz);
      prediction = { orbit, hz, passes };
      dispatchEvent(new CustomEvent('k10-orbit',{detail:{...prediction,id:sat.id}}));
      renderPasses();
      currentLook();
      showStatus(note, canTrackEpoch(orbit.epoch) ?
        `${passes.length ? '未来 24 小时过境' : '未来 24 小时没有可见过境'} · 轨道历元 ${new Date(orbit.epoch).toLocaleString('zh-CN')}` :
        '轨道历元超过跟踪时限。更新轨道数据后可开启跟踪。');
      updateButtons();
    } catch (error) {
      if (!task.signal.aborted) showStatus(note, error.message, true);
    }
  });

  function renderPasses() {
    entries.replaceChildren();
    for (const pass of prediction.passes) {
      const row = entries.insertRow();
      for (const value of [new Date(pass.rise).toLocaleString('zh-CN'), `${pass.peak.toFixed(1)}°`,
        new Date(pass.set).toLocaleString('zh-CN')]) row.insertCell().textContent = value;
    }
    el('sat-results').hidden = false;
  }

  async function applyTracking(task) {
    try {
      if (tracking !== task || document.hidden || task.session.closed) return;
      if (task.stopAudio) {
        await radioPanel.stopTrackingAudio(task.session);
        task.stopAudio = false;
        if (tracking !== task) return;
      }
      if (task.restore) {
        await radioPanel.stopTuning(task.session);
        task.restore = false;
        if (tracking !== task) return;
      }
      const pos = currentLook();
      if (!pos || !canTrackEpoch(prediction.orbit.epoch)) throw Error('轨道已失效，请重新计算');
      if (pos.elevation >= 0) {
        if (lastFrequency === null || Math.abs(lastFrequency - pos.frequency) >= 250) {
          await radioPanel.tune(task.session, { ...task.options, hz: pos.frequency }, 'satellite');
          if (tracking !== task) return;
          lastFrequency = pos.frequency;
        }
        task.failures = 0;
        showStatus(note, `跟踪接收 ${formatMHz(lastFrequency)} MHz`);
      } else if (lastFrequency !== null) {
        await stopTracking(true, '卫星已离开，恢复机身设置。', false);
        return;
      } else {
        showStatus(note, '等卫星进入地平线后开始调频。');
      }
      if (tracking === task) trackTimer = setTimeout(() => scheduleTracking(task), 1000);
    } catch (error) {
      if (tracking === task) {
        if (!task.session.closed && ['TIMEOUT','RADIO_BUSY'].includes(error.code) && ++task.failures <= 2) {
          showStatus(note, '等待手台确认，正在更新跟踪频率…');
          trackTimer = setTimeout(() => scheduleTracking(task), 1000);
        } else {
          await stopTracking(error.code !== 'TUNE_MISMATCH', `跟踪停止 · ${error.message}`, false);
        }
      }
    }
  }

  function scheduleTracking(task) {
    const pending = applyTracking(task);
    trackingRequest = pending;
    void pending.finally(() => {
      if (trackingRequest === pending) { trackingRequest = null; updateButtons(); }
    });
  }

  async function stopTracking(restore, message, wait = true) {
    const task = tracking, applied = Boolean(task && lastFrequency !== null);
    const pending = trackingRequest;
    clearTimeout(trackTimer);
    tracking = null;
    lastFrequency = null;
    radioPanel.onSatelliteTracking(false);
    if (restore && task && (applied || pending || task.restore) && !task.session.closed) {
      try {
        if (wait) await pending;
        await radioPanel.stopTuning(task.session);
      } catch (error) {
        if (radio === task.session) showStatus(note, `跟踪已停止 · ${error.message}`, true);
        updateButtons();
        return;
      }
    }
    if (message && radio === task?.session) showStatus(note, message);
    updateButtons();
  }

  track.addEventListener('click', () => {
    if (tracking) { void stopTracking(true, '已停止跟踪。'); return; }
    if (!prediction || !radio || track.disabled) return;
    const plan = radioPanel.enterTracking(!!chosen().fm);
    if (!plan) { showStatus(note, '请等手台空闲后再开始跟踪。', true); return; }
    tracking = { session: radio, failures: 0, stopAudio: plan.stopAudio, options: { side: plan.side, modulation: 0, bandwidth: 0 }, restore: plan.needsRestore };
    lastFrequency = null;
    updateButtons();
    scheduleTracking(tracking);
  });
  const update = () => {
    if (!document.hidden && !tracking) currentLook();
    updateButtons();
    updateTimer = setTimeout(update, 1500);
  };
  update();
  globalThis.addEventListener('k10-tune-released', () => {
    if (tracking) void stopTracking(false, '手台已退出临时接收。');
  });
  globalThis.addEventListener('pagehide', () => {
    clearTimeout(updateTimer);
    void stopTracking(false);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && tracking) void stopTracking(true);
  });
  globalThis.addEventListener('k10-background', () => { if (tracking) void stopTracking(true); });
  globalThis.addEventListener('k10-page',({detail})=>{
    if(tracking && !['satellite','radio','media'].includes(detail))void stopTracking(true,'已停止卫星跟踪。');
  });
  return {
    tracking: () => Boolean(tracking),
    bind(session) { if (session !== radio) { void stopTracking(false); radio = session; updateButtons(); } },
    shutdown() {
      const wasTracking = Boolean(tracking || trackingRequest);
      void stopTracking(false);
      return wasTracking;
    },
  };
}

function drawSky(canvas, points, now) {
  const ctx = canvas.getContext('2d');
  const center = canvas.width / 2, radius = center - 18;
  const xy = ({ azimuth, elevation }) => {
    const angle = azimuth * Math.PI / 180, r = radius * (90 - elevation) / 90;
    return [center + r * Math.sin(angle), center - r * Math.cos(angle)];
  };
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#c0d0c2';
  ctx.fillStyle = '#f1f6ee';
  for (const size of [1, 2/3, 1/3]) {
    ctx.beginPath();
    ctx.arc(center, center, radius * size, 0, 2 * Math.PI);
    if (size === 1) ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(18, center); ctx.lineTo(center * 2 - 18, center);
  ctx.moveTo(center, 18); ctx.lineTo(center, center * 2 - 18);
  ctx.stroke();
  ctx.font = '12px system-ui';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#43584a';
  for (const [label, x, y] of [['北', center, 12], ['东', center * 2 - 9, center + 4],
    ['南', center, center * 2 - 3], ['西', 9, center + 4]]) ctx.fillText(label, x, y);
  if (points.length) {
    ctx.beginPath();
    ctx.moveTo(...xy(points[0]));
    for (const point of points.slice(1)) ctx.lineTo(...xy(point));
    ctx.strokeStyle = '#22654d';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = 1;
  }
  if (now) {
    const [x, y] = xy(now);
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#22654d';
    ctx.fill();
  }
}
