// SPDX-License-Identifier: MIT
import { degreesToRadians, dopplerFactor, ecfToLookAngles, eciToEcf, geodeticToEcf, gstime,
  json2satrec, propagate, radiansToDegrees, twoline2satrec } from '../vendor/satellite.mjs';

const DAY = 86400000;
const GP = 'https://celestrak.org/NORAD/elements/gp.php';
const OMM_NUMBERS = ['MEAN_MOTION', 'ECCENTRICITY', 'INCLINATION', 'RA_OF_ASC_NODE',
  'ARG_OF_PERICENTER', 'MEAN_ANOMALY', 'BSTAR', 'MEAN_MOTION_DOT', 'MEAN_MOTION_DDOT'];

export const SATELLITES = [
  { name: '中国空间站 · 天宫', id: 48274, observe:true, hz:0 },
  { name: 'ISS · FM', fm:true, id: 25544, hz: 437800000 },
  { name: 'ISS · APRS', id: 25544, hz: 437825000 },
  { name: 'ISS · SSTV VHF', id: 25544, hz: 145800000 },
  { name: 'ISS · SSTV UHF', id: 25544, hz: 437550000 },
  { name: 'SO-50', id: 27607, fm:true, hz: 436795000 },
  { name: 'AO-91', id: 43017, fm:true, hz: 145960000 },
  { name: 'PO-101', id: 43678, fm:true, hz: 145900000 },
  { name: 'IO-86', id: 40931, fm:true, hz: 435880000 },
  { name: 'UMKA-1 · SSTV', id: 57172, hz: 437625000 },
  { name: 'SONATE-2 · SSTV', id: 59112, hz: 145880000 },
  { name: 'LilacSat-2 · FM / APRS', id: 40908, fm:true, hz: 437200000 },
  { name: 'RS38S · SSTV', id: 57189, hz: 437825000 },
  { name: 'RS57S · SSTV', id: 57182, hz: 436080000 },
  { name: 'RS27S · SSTV', id: 57203, hz: 436125000 },
  { name: 'RS18S · SSTV', id: 67290, hz: 437350000 },
  { name: 'RS95S · SSTV', id: 67291, hz: 436950000 },
  { name: 'HC1PX · SSTV', id: 67279, hz: 437050000 },
];

function checksum(line) {
  let sum = 0;
  for (const char of line.slice(0, 68)) {
    if (char === '-') sum++;
    else if (char >= '0' && char <= '9') sum += Number(char);
  }
  return sum % 10 === Number(line[68]);
}

export function parseOrbit(text, id) {
  const source = text.trim();
  let record;
  if (source.startsWith('{') || source.startsWith('[')) {
    const value = JSON.parse(source);
    const omm = (Array.isArray(value) ? value : [value]).find(item => Number(item?.NORAD_CAT_ID) === id);
    if (!omm || typeof omm.EPOCH !== 'string' ||
        !OMM_NUMBERS.every(key => omm[key] !== '' && omm[key] != null && Number.isFinite(Number(omm[key]))) ||
        !(omm.MEAN_MOTION > 0) || omm.ECCENTRICITY < 0 || omm.ECCENTRICITY >= 1)
      throw Error('所选卫星的 OMM 轨道数据无效');
    record = json2satrec(omm);
  } else {
    const lines = source.split(/\r?\n/);
    const at = lines.findIndex(line => /^1 \d{5}/.test(line) && Number(line.slice(2, 7)) === id);
    const first = lines[at], second = lines[at + 1];
    if (!first || !second || !/^2 \d{5}/.test(second) || Number(second.slice(2, 7)) !== id ||
        [first, second].some(line => line.length !== 69 || !/\d$/.test(line) || !checksum(line)))
      throw Error('所选卫星的 TLE 行号或校验位无效');
    record = twoline2satrec(first, second);
  }
  const epoch = (record.jdsatepoch - 2440587.5) * DAY;
  if (record.error || !Number.isFinite(epoch) || !Number.isFinite(record.no))
    throw Error('轨道参数无法计算');
  return { record, epoch };
}

export function canTrackEpoch(epoch, now = Date.now()) {
  return Number.isFinite(epoch) && epoch <= now + DAY && now - epoch <= 7 * DAY;
}

/** Fetch by catalog number. Cache successful results so reopening the panel
    does not send repeated queries for the same set of orbital elements. */
export async function fetchOrbit(id, signal, source = downloadOrbit) {
  const key = `k10-orbit-omm-${id}`;
  let stored;
  try { stored = JSON.parse(globalThis.localStorage?.getItem(key) ?? 'null'); } catch { /* Use the service. */ }
  if (stored && Date.now() - stored.at < 2 * 3600000) {
    try { const cached=parseOrbit(stored.text,id); if(canTrackEpoch(cached.epoch))return cached; } catch { /* A newer response can replace malformed data. */ }
  }
  try {
    const text = await source(id, signal);
    if (text.length > 24000) throw Error('返回的轨道数据过大');
    const orbit = parseOrbit(text, id);
    try { globalThis.localStorage?.setItem(key, JSON.stringify({ text, at: Date.now() })); } catch { /* Cache is optional. */ }
    return orbit;
  } catch (error) {
    if (signal.aborted) throw error;
    if (stored) {
      try { const cached=parseOrbit(stored.text,id); if(canTrackEpoch(cached.epoch))return {...cached,cached:true}; } catch { /* Import remains available. */ }
    }
    throw Error('无法获取轨道数据，可导入所选卫星的 TLE 或 OMM JSON');
  }
}

async function downloadOrbit(id,signal) {
  // Each source gets its own deadline. An expired fetch must not abort
  // the next one. The same-origin subset also works without third-party CORS.
  const sources=[
    [new URL('./orbits.json',import.meta.url),async r=>(await r.json()).orbits[id],2300],
    [GP+'?CATNR='+id+'&FORMAT=JSON',r=>r.text(),5500],
    ['https://tle.ivanstanojevic.me/api/tle/'+id,async r=>{
      const item=await r.json();
      return item.line1+'\n'+item.line2;
    },4500],
  ];
  for(const [url,read,timeout] of sources){
    if(signal.aborted)throw Error('已取消轨道请求');
    const request=new AbortController(), cancel=()=>request.abort();
    signal.addEventListener('abort',cancel,{once:true});
    const timer=setTimeout(cancel,timeout);
    try{
      const r=await fetch(url,{signal:request.signal,credentials:'omit',cache:'no-cache'});
      if(!r.ok)continue;
      const text=await read(r);
      if(typeof text==='string' && text.length<=24000 && canTrackEpoch(parseOrbit(text,id).epoch))return text;
    }catch{ /* Try the next independent source. */ }
    finally{
      clearTimeout(timer);
      signal.removeEventListener('abort',cancel);
    }
  }
  throw Error('没有近期轨道数据');
}

export function lookAngle(orbit, observer, time, hz) {
  const date = new Date(time);
  const vectors = propagate(orbit.record, date);
  if (!vectors?.position || !vectors.velocity || orbit.record.error) return null;
  const site = { latitude: degreesToRadians(observer.lat), longitude: degreesToRadians(observer.lon),
    height: (observer.alt ?? 0) / 1000 };
  const gmst = gstime(date);
  const position = eciToEcf(vectors.position, gmst), velocity = eciToEcf(vectors.velocity, gmst);
  const { azimuth, elevation } = ecfToLookAngles(site, position);
  const factor = dopplerFactor(geodeticToEcf(site), position, velocity);
  if (![azimuth, elevation, factor].every(Number.isFinite)) return null;
  return { azimuth: radiansToDegrees(azimuth), elevation: radiansToDegrees(elevation),
    frequency: Math.round(hz * factor / 10) * 10 };
}

export function predictPasses(orbit, observer, start, hz) {
  const passes = [];
  let pass;
  const step = 30000;
  for (let time = start; time <= start + DAY && passes.length < 5; time += step) {
    const look = lookAngle(orbit, observer, time, hz);
    if (!look) return passes;
    if (look.elevation >= 0) {
      if (!pass) {
        const rise = time === start ? time : horizon(orbit, observer, hz, time - step, time, true);
        pass = { rise, peak: look.elevation, points: [] };
      }
      pass.peak = Math.max(pass.peak, look.elevation);
      pass.points.push(look);
    } else if (pass) {
      passes.push({ ...pass, set: horizon(orbit, observer, hz, time - step, time, false) });
      pass = null;
    }
  }
  return passes;
}

function horizon(orbit, observer, hz, lo, hi, rising) {
  while (hi - lo > 1000) {
    const time = Math.floor((hi + lo) / 2);
    const visible = (lookAngle(orbit, observer, time, hz)?.elevation ?? -90) >= 0;
    if (visible === rising) hi = time;
    else lo = time;
  }
  return hi;
}
