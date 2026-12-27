// SPDX-License-Identifier: MIT
export const SAMPLE_RATE = 8000;
export const FRAME_SAMPLES = 320;
const MAX_RECORD_SAMPLES = SAMPLE_RATE * 10 * 60;
const STEPS = [
  7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31,
  34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143,
  157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658,
  724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272,
  2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132,
  7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500,
  20350, 22385, 24623, 27086, 29794, 32767,
];
const INDEX_ADJUST = [-1, -1, -1, -1, 2, 4, 6, 8];

export function decodeAudio(data) {
  if ((data.length !== 165 && data.length !== 229) || data[4] >= STEPS.length) return null;
  const fields = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let level = fields.getInt16(2, true), index = data[4];
  const samples = new Int16Array((data.length-5)*2);
  for (let i = 0; i < samples.length; i++) {
    const nibble = (data[5 + (i >> 1)] >> ((i & 1) * 4)) & 15;
    const step = STEPS[index];
    let difference = step >> 3;
    if (nibble & 4) difference += step;
    if (nibble & 2) difference += step >> 1;
    if (nibble & 1) difference += step >> 2;
    level = Math.max(-32768, Math.min(32767, level + (nibble & 8 ? -difference : difference)));
    samples[i] = level;
    index = Math.max(0, Math.min(88, index + INDEX_ADJUST[nibble & 7]));
  }
  return { sequence: data[0], gap: Boolean(data[1] & 1), samples };
}

// Keep the same 21-tap, 5-phase interpolator and continuous history as RadioPcm.kt.
const bank=Array.from({length:5},(_,k)=>{
  const coeff=Array.from({length:21},(_,i)=>{
    const t=i-10+(4*k%5)/5, x=.93*Math.PI*t;
    return (.42+.5*Math.cos(Math.PI*t/11)+.08*Math.cos(2*Math.PI*t/11))*(x===0?1:Math.sin(x)/x);
  });
  const scale=coeff.reduce((sum,t)=>sum+t);
  return coeff.map(t=>t/scale);
});
export class PhonePcm {
  history=new Int16Array(21);
  cursor=0;
  convert(input,reset=false) {
    if(input.length===320)return input;
    if(input.length!==448)throw Error('音频采样数错误');
    if(reset){this.history.fill(0);this.cursor=0;}
    const pcm=new Int16Array(560);
    let at=0;
    for(let out=0;out<560;out++) {
      const k=out%5;
      if(k!==1){
        this.history[this.cursor]=input[at++];
        this.cursor=(this.cursor+1)%21;
      }
      let sum=0,j=this.cursor;
      for(const value of bank[k]) {
        if(--j<0)j=20;
        sum+=value*this.history[j];
      }
      pcm[out]=Math.min(32767,Math.max(-32768,Math.round(sum)));
    }
    return pcm;
  }
}

export function pcmBytes(samples) {
  const data = new Uint8Array(samples.length * 2);
  const fields = new DataView(data.buffer);
  for (let i = 0; i < samples.length; i++) fields.setInt16(i * 2, samples[i], true);
  return data;
}

export function waveFile(chunks, count) {
  const header = new Uint8Array(44), data = new DataView(header.buffer);
  const text = (at, code) => header.set(new TextEncoder().encode(code), at);
  text(0, 'RIFF');
  data.setUint32(4, count * 2 + 36, true);
  text(8, 'WAVEfmt ');
  data.setUint32(16, 16, true);
  data.setUint16(20, 1, true);
  data.setUint16(22, 1, true);
  data.setUint32(24, SAMPLE_RATE, true);
  data.setUint32(28, SAMPLE_RATE * 2, true);
  data.setUint16(32, 2, true);
  data.setUint16(34, 16, true);
  text(36, 'data');
  data.setUint32(40, count * 2, true);
  return new Blob([header, ...chunks], { type: 'audio/wav' });
}

/** Record one squelch segment at a time. Limit queued playback and recording memory. */
export class RadioAudio {
  constructor({ sink, onRecording, onUpdate = () => {}, onPcm = () => {}, onStop = () => {} }) {
    this.onPcm = onPcm;
    this.onStop = onStop;
    this.converter=new PhonePcm();
    this.sink = sink;
    this.onRecording = onRecording;
    this.onUpdate = onUpdate;
    this.play = true;
    this.autoRecord = false;
    this.active = false;
    this.open = false;
    this.manual = false;
    this.previous = null;
    this.lost = 0;
    this.received = 0;
    this.pendingGap = false;
    this.record = null;
    this.recordTimer = null;
  }

  start() {
    this.active = true;
    this.open = false;
    this.previous = null;
    this.lost = this.received = this.missedMs = 0;
    this.pendingGap = true;
    this.onUpdate();
  }

  stop() {
    this.active = this.open = this.manual = false;
    this.previous = null;
    this.sink.clear();
    this.finishRecording();
    this.onStop();
    this.onUpdate();
  }

  setManual(value) {
    this.manual = value;
    if (!value) this.finishRecording();
    this.onUpdate();
  }

  finishRecording() {
    clearTimeout(this.recordTimer);
    const rec = this.record;
    this.record = null;
    if (rec?.count) {
      this.onRecording({
        blob: waveFile(rec.chunks, rec.count), time: rec.time, seconds: rec.count / SAMPLE_RATE,
        name: `K10-${new Date(rec.time).toISOString().replace(/[:.]/g, '-')}.wav`,
      });
    }
  }

  feed(command, data) {
    if (!this.active) return;
    if (command === 0x07e2) {
      if (data.length !== 12) return;
      this.open = Boolean(data[0] & 1);
      this.pendingGap = !this.open;
      this.previous = null;
      // A squelch-close can immediately follow the last notification.
      // Let scheduled samples play out. Explicit stop still clears.
      if (!this.open && !this.manual) this.finishRecording();
      this.onUpdate();
      return;
    }
    const frame = decodeAudio(data);
    if (!frame || frame.sequence === this.previous) return;
    const missed = this.previous === null ? 0 : (frame.sequence - this.previous - 1) & 255;
    this.previous = frame.sequence;
    this.lost += missed;
    this.received++;
    const opened = !this.open;
    this.open = true;
    const gap = this.pendingGap || frame.gap || missed > 0;
    this.pendingGap = false;
    const skipped = data[1] & 128 ? (data[1] >> 4) & 7 : 0;
    frame.samples=this.converter.convert(frame.samples,gap || skipped>0);
    this.missedMs += skipped*10;
    const silence = (missed <= 128 && !frame.gap ? missed*frame.samples.length : 0) + skipped*80;
    if (silence) this.onPcm(new Int16Array(silence));
    this.onPcm(frame.samples);
    if (this.play) this.sink.push(frame.samples, gap);
    if (this.manual || this.autoRecord) {
      if (!this.record) this.record = { chunks: [], count: 0, time: Date.now() };
      // Preserve the WAV timebase across short notification gaps.
      if (silence) {
        this.record.chunks.push(new Uint8Array(silence * 2));
        this.record.count += silence;
      }
      this.record.chunks.push(pcmBytes(frame.samples));
      this.record.count += frame.samples.length;
      if (this.record.count >= MAX_RECORD_SAMPLES) {
        this.finishRecording();
        this.manual = false;
      }
      if (this.autoRecord && !this.manual && this.record) {
        clearTimeout(this.recordTimer);
        this.recordTimer = setTimeout(() => {
          this.open = false;
          this.previous = null;
          this.finishRecording();
          this.onUpdate();
        }, 1600);
      }
    } else if (this.record) {
      this.finishRecording();
    }
    if (opened || gap || this.received===1 || this.received % 10 === 0) this.onUpdate();
  }
}

export class BrowserAudioSink {
  constructor() {
    this.context = null;
    this.position = 0;
    this.sources = new Set();
  }

  async unlock() {
    if (!this.context) {
      const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Context) throw Error('此设备无法播放实时音频');
      this.context = new Context();
    }
    await this.context.resume();
  }

  push(samples, gap) {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    // Keep valid audio already queued across predictor resets.
    if (this.position > now + .45) this.clear();
    if (this.position <= now) this.position = now + .12;
    const buffer = ctx.createBuffer(1, samples.length, SAMPLE_RATE);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) channel[i] = samples[i] / 32768;
    const note = ctx.createBufferSource();
    note.buffer = buffer;
    note.connect(ctx.destination);
    note.onended = () => this.sources.delete(note);
    this.sources.add(note);
    note.start(this.position);
    this.position += samples.length / SAMPLE_RATE;
  }

  clear() {
    for (const source of this.sources) { try{source.stop();}catch{/* Already ended. */} }
    this.sources.clear();
    this.position = 0;
  }
}
