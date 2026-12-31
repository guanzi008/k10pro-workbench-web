// SPDX-License-Identifier: MIT
import { COMMAND, FrameStreamParser, ProtocolError, buildHello, buildRead, buildWrite, encodeFrame,
  encodeMessage, parseHelloReply, parseReadReply, parseWriteReply } from './frame.mjs';
import { encodeText, frequencyUnits, visibleText, view } from '../core/encoding.mjs';
import {payload as aprsPayload} from '../core/rf.mjs';
import { ReportStream, stockReport } from './report.mjs';
import { LIVE, buildTune, buildShortwave, checkLiveAck, parseAudioControl, parseLiveStatus, parseShortwave } from './live.mjs';

const CHANNEL_COUNT = 999, CHANNEL_BYTES = 64, ATTRIBUTES = 0x11000;
const APP_REQUEST = 0x4b80, APP_REPLY = 0x4b81, STOCK_APRS = 0x02e1;
const TIMEOUT = 4500;
const same = (a, b) => a.length === b.length && a.every((value, i) => value === b[i]);

const CHANNEL_FIELDS = {
  step:[14,12], busyLock:[17,1],
  direction: [12, 2], bandwidth: [13, 1], power: [16, 2], reverse: [18, 1],
  modulation: [21, 3], squelch: [23, 9], aprs: [61, 1],
};
// Stock 8.01.53 frequency envelopes, inclusive, in Hz.
const BANDS = [[25000000, 76000000], [108000000, 135999900], [136000000, 173999900],
  [174000000, 349999900], [350000000, 399999900], [400000000, 469999900], [470000000, 580000000]];

export function decodeChannel(record, number) {
  const units = new DataView(record.buffer, record.byteOffset, CHANNEL_BYTES).getUint32(0, true);
  if (!units || units === 0xffffffff) return null;
  return { number, name: visibleText(record.subarray(24, 40)), frequency: units * 10,
    aprs: record[61] === 1 };
}

export function channelSettings(record) {
  const fields = view(record);
  return { name: visibleText(record.subarray(24, 40)), frequency: fields.getUint32(0, true) * 10,
    offset: fields.getUint32(4, true) * 10,
    ...Object.fromEntries(Object.entries(CHANNEL_FIELDS).map(([key, [at]]) => [key, record[at]])),
  };
}

export function editChannel(original, changes) {
  if (!(original instanceof Uint8Array) || original.length !== CHANNEL_BYTES) throw Error('信道记录长度不符');
  const next = original.slice(), fields = view(next);
  for (const [key, value] of Object.entries(changes)) {
    if (key === 'rxTone' || key === 'txTone') {
      if (!Number.isInteger(value) || (value!==0 && (value<670 || value>2541))) throw Error('亚音范围为 67.0–254.1 Hz');
      const at=key==='rxTone'?10:11;
      next[at]=value===0?0:1;
      fields.setUint32(at*4,value,true);
    } else if (key === 'name') {
      if (/[\u0000-\u001f\u007f]/u.test(value)) throw Error('信道名含有控制字符');
      try { next.set(encodeText(value, 16), 24); }
      catch { throw Error('信道名最多 16 字节，可用 GB2312 中文、英文和数字'); }
    } else if (key === 'frequency' || key === 'offset') {
      if (!Number.isSafeInteger(value) || value % 10 !== 0)
        throw Error('信道频率和偏移须为 10 Hz 的整数倍');
      const units = frequencyUnits(value);
      if (key === 'frequency' && (units === 0 || units === 0xffffffff)) throw Error('接收频率无效');
      if (key === 'offset' && units > 99999999) throw Error('频差超出原厂范围');
      fields.setUint32(key === 'frequency' ? 0 : 4, units, true);
    } else {
      const field = Object.hasOwn(CHANNEL_FIELDS, key) ? CHANNEL_FIELDS[key] : undefined;
      if (!field || !Number.isInteger(value) || value < 0 || value > field[1]) throw Error('信道设置无效');
      next[field[0]] = value;
    }
  }
  return next;
}

export class RadioSession {
  constructor(transport, { mode = 'stock', onReport = () => {}, onAudio = () => {}, onDisconnect = () => {}, onLog = () => {} } = {}) {
    this.transport = transport;
    this.wired = transport.kind === 'serial' || transport.kind === 'usb';
    this.mode = mode;
    this.onReport = onReport;
    this.onAudio = onAudio;
    this.onDisconnect = onDisconnect;
    this.onLog=onLog;
    this.rxBytes=0;
    this.rxFrames=0;
    this.silentReads=0;
    this.profile = transport.protocolProfile;
    // The 199-byte limit belongs to the radio's request ring. Replies
    // may include a 241-byte ADPCM frame spread over several notifications.
    this.parser = new FrameStreamParser({ ...this.profile,
      ...(transport.kind==='ble'?{maxFrameLength:383}:{}), direction: 'response',
      onError: error => { this.lastFrameError = error; } });
    if (transport.kind === 'usb') transport.onReadGap = () => this.parser.reset();
    this.stream = new ReportStream(mode, onReport);
    this.channelNames=new Map();
    this.sessionId = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
    this.pending = null;
    this.tail = Promise.resolve();
    this.closed = false;
    this.live = false;
    this.audioActive=false;
    this.audioEpoch=0;
    this.lastAudio=0;
    void this.receive();
  }

  async receive() {
    try {
      while (!this.closed) {
        const bytes = await this.transport.read();
        if (this.closed) return;
        if (!bytes) throw new Error('手台已断开');
        this.rxBytes+=bytes.byteLength;
        if (this.mode !== 'stock' && !this.audioActive && !this.mirrorAudio && !this.stoppingAudio) this.stream.push(bytes);
        for (const frame of this.parser.push(bytes)) {
          this.rxFrames++;
          this.silentReads=0;
          if (frame.command === STOCK_APRS && this.mode === 'stock') {
            const report = stockReport(frame.payload);
            if (report) this.onReport(report);
          } else if (this.mirrorAudio && (frame.command === LIVE.AUDIO_FRAME || frame.command === LIVE.AUDIO_STATUS)) {
            const mirror=this.mirrorAudio;
            const received=mirror.received;
            mirror.feed(frame.command, frame.payload);
            if(frame.command===LIVE.AUDIO_STATUS && mirror.open)mirror.lastFrameAt=performance.now();
            if(mirror.received!==received){
              mirror.lastFrameAt=performance.now();
              this.lastAudio=Date.now();
              this.previousAttempt=undefined;
            }
          } else if (this.live && (frame.command === LIVE.AUDIO_FRAME || frame.command === LIVE.AUDIO_STATUS)) {
            if (frame.command === LIVE.AUDIO_FRAME && [165,229].includes(frame.payload.length) && frame.payload[4] <= 88)
              {this.lastAudio = Date.now(); this.previousAttempt=undefined;}
            this.onAudio(frame.command, frame.payload);
          } else if (this.pending?.command === frame.command && this.pending.match(frame.payload)) {
            this.pending.resolve(frame);
            this.pending = null;
          }
        }
      }
    } catch (error) {
      if (!this.closed) {
        this.close(error);
        this.onDisconnect(error);
      }
    }
  }

  run(task) {
    const next = this.tail.then(() => {
      if (this.closed) throw new Error('手台已断开');
      return task();
    });
    this.tail = next.catch(() => {});
    return next;
  }

  async restartVfoWhenIdle() {
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        checkLiveAck(await this.exchange(encodeMessage(LIVE.RELOAD), LIVE.RELOAD + 1));
        return;
      } catch (error) {
        if (error.code !== 'RADIO_BUSY' || attempt === 3) throw error;
        // The stock CPS writer leaves a short programming state active.
        await new Promise(resolve => setTimeout(resolve, 350));
      }
    }
  }

  request(body, command, match, options) {
    return this.run(() => this.exchange(body, command, match, options));
  }

  async exchange(body, command, match = () => true, { optional = false, replyMs = 1200 } = {}) {
    if (this.closed) throw new Error('手台已断开');
    const frame = encodeFrame(body, this.profile);
    const audioControl=!!(this.stoppingAudio && optional &&
      (command===LIVE.AUDIO+1 || command===LIVE.STATUS+1));
    this.lastFrameError = null;
    let timer, probeTimer;
    const limit = new Promise((_, reject) => {
      const label = command === COMMAND.HELLO_REPLY ? '固件握手'
        : command === APP_REPLY ? 'NOR 固件识别'
        : command === LIVE.STATUS + 1 ? '工作台状态' : '命令回执';
      timer = setTimeout(() => reject(new ProtocolError(label+'超时'+
        (this.lastFrameError ? '，收到的数据帧校验失败' : '，手台未回复'), 'TIMEOUT')), command===0x02de?9000:command===LIVE.SHORTWAVE+1?6500:TIMEOUT);
    });
    try {
      const reply = new Promise((resolve, reject) => {
        this.pending = { command, match, resolve, reject };
      });
      const sent = Promise.resolve().then(async () => {
        try {
          await this.writeFrame(frame,audioControl);
        } catch (error) {
          if(audioControl && error.code==='AUDIO_WRITE_PENDING')return;
          if (error.code!=='USB_OUT_INTERRUPTED' || this.transport.kind!=='usb') throw error;
          // A failed host transfer may have reached the radio. Only HELLO
          // and releasing the same PTT lease may be written again.
          if (command===COMMAND.HELLO_REPLY && optional) return;
          if (command!==0x07d9 || !optional || body.length!==12) throw error;
          if (body[9]===8 && body[10]===21 && body[11]===0x53) {
            if (this.pending) await this.writeFrame(frame);
          }
          // For DOWN, KEEP and reads, wait for a possible late reply.
          // A missed ACK follows the panel's normal release/timeout path.
        }
      });
      let sentReply = reply;
      if (optional) {
        // Probing an older firmware may produce no reply. Finish writing
        // before allowing a second transaction on the same connection.
        const probe = sent.then(() => new Promise(resolve => {
          probeTimer = setTimeout(resolve, replyMs, null);
        }));
        sentReply = Promise.race([reply, probe]);
      }
      const result=(await Promise.race([Promise.all([sent, sentReply]), limit]))[1];
      if(!result && this.transport.kind==='ble')this.parser.expireReply(command);
      return result;
    } catch (error) {
      if (!this.closed) {
        this.close(error);
        this.onDisconnect(error);
      }
      throw error;
    } finally {
      clearTimeout(timer);
      clearTimeout(probeTimer);
      this.pending = null;
    }
  }

  async writeFrame(frame,audioControl=false) {
    if (!this.wired) return this.transport.write(frame,{audioControl});
    for (let at = 0; at < frame.length;) {
      if (at) await new Promise(resolve => setTimeout(resolve, 5));
      if (this.closed) throw Error('手台已断开');
      const left = frame.length - at;
      const length = left === 64 ? 63 : Math.min(left, 64);
      await this.transport.write(frame.subarray(at, at + length));
      at += length;
    }
  }

  async identify() {
    const hello = buildHello(this.sessionId, undefined, this.profile);
    let response;
    // A freshly connected module can acknowledge FFF2 before it forwards
    // the first HELLO. Reuse the same session and never replay a write.
    if (this.transport.kind === 'ble') {
      // Match the Android client. CCCD completion can precede the module's
      // link notification to the MCU.
      await new Promise(resolve => setTimeout(resolve, 120));
      for (let attempt = 0; attempt < 2 && !response; attempt++) {
        response = await this.request(hello, COMMAND.HELLO_REPLY, undefined, {optional: true});
        if (!response) this.parser.reset();
      }
    }
    if (this.transport.kind === 'usb') {
      for (const replyMs of [500,900]) {
        response=await this.request(hello,COMMAND.HELLO_REPLY,undefined,{optional:true,replyMs});
        if (response) break;
        this.parser.reset();
        await new Promise(resolve=>setTimeout(resolve,120));
      }
    }
    const identity = parseHelloReply(response ?? await this.request(hello, COMMAND.HELLO_REPLY));
    if (!/(^|\D)8\.01\.53(\D|$)/.test(identity.firmware) || identity.paramsVersion !== 0) {
      throw new Error(`此工作台适配 8.01.53，手台报告 ${identity.firmware || '未知版本'}`);
    }
    if (this.wired) {
      const payload = Uint8Array.of(255, 0, 1, 0);
      const reply = await this.request(encodeMessage(APP_REQUEST, payload), APP_REPLY,
        reply => payload.every((byte, index) => reply[index] === byte));
      const version = reply.payload[5];
      const expectedSize = [15,17,19,21].includes(version) ? 16 : 8;
      if (reply.payload.length !== expectedSize || reply.payload[4] || ![14, 15, 16, 17, 18, 19, 20, 21].includes(version) ||
          reply.payload[6] !== 16 || reply.payload[7]) {
        throw new Error('手台未报告配套的 8.01.53 NOR 应用协议');
      }
      this.installerVersion = version;
    }
    this.identity = identity.firmware;
    this.locked = identity.passwordValid !== 0;
    return this.identity;
  }

  read(address, count) {
    return this.run(() => this.readRecord(address, count));
  }

  sendAprs(raw,allowed){
    const body=encodeMessage(0x02dd,aprsPayload(raw));
    return this.run(async()=>{
      this.requireLive();
      if(!allowed())throw Error('手台状态已变化，取消发送');
      const reply=await this.exchange(body,0x02de,p=>p.length===4);
      if(reply.payload[0])throw Error('手台忙或拒绝发射，请检查信道、频率和电量');
    });
  }

  async slotCommand(payload){
    if(!this.wired || !this.configBusy || payload.length<4 || payload.length>372)throw Error('应用槽请求无效');
    const reply=await this.request(encodeMessage(APP_REQUEST,payload),APP_REPLY,
      p=>p.length>=8 && same(p.subarray(0,4),payload.subarray(0,4)),{optional:true,replyMs:4000});
    if(!reply)throw Object.assign(Error('等待手台回执超时'),{code:'ACK_TIMEOUT'});
    return reply.payload;
  }

  async readRecord(address, count) {
    const reply = await this.exchange(buildRead(address, count, this.sessionId), COMMAND.READ_REPLY,
      data => data.length >= 8 && new DataView(data.buffer, data.byteOffset, 4).getUint32(0, true) === address);
    return parseReadReply(reply, address, count);
  }

  unlocked() {
    if (!this.identity) throw new Error('请先读取手台身份');
    if (this.locked) throw new Error('此手台需要密码，请在写频工具中授权后读取');
  }

  requireLive() {
    this.unlocked();
    if (!this.live) throw new Error('请连接工作台固件的蓝牙');
  }

  async detectLive() {
    if (!this.identity || this.locked || (this.wired && ![15,17,19,21].includes(this.installerVersion))) return null;
    const reply = await this.request(encodeMessage(LIVE.STATUS), LIVE.STATUS + 1, undefined, { optional: true });
    if (!reply) return null;
    const status = parseLiveStatus(reply.payload);
    this.taggedStatus = !!(reply.payload[3] & 32) && reply.payload[95] === 0x38;
    this.canPauseReport = status.canPauseReport;
    // Web Bluetooth exposes notifications, but no negotiated ATT length.
    // A frame may span notifications. Confirm actual delivery and downgrade
    // on a live carrier if this receiver cannot deliver complete long frames.
    this.longAudio = !this.recoverMirror && status.longAudio && this.canPauseReport && !this.wired &&
      (this.transport.payloadSize==null || this.transport.payloadSize>=241);
    this.live = true;
    if (this.wired && !this.heartbeat) {
      this.heartbeat = setInterval(() => {
        if (this.closed || !this.live || this.renewing || this.configBusy || this.stoppingAudio) return;
        this.renewing = true;
        this.renew().catch(error => {
          if (!this.closed) { this.close(error); this.onDisconnect(error); }
        }).finally(() => { this.renewing = false; });
      }, 1500);
    }
    return this.completeNames(status,reply.payload);
  }

  async completeNames(state,body) {
    // Status reserves the last six bytes of each side for live telemetry.
    // A CPS read is needed only when its 10-byte prefix is unterminated.
    for (const [side,item] of state.sides.entries()) {
      if (!item.channel || item.channel>CHANNEL_COUNT) continue;
      const pos=48+32*side;
      const prefix=body.slice(pos,pos+10);
      if (prefix.includes(0) || prefix.includes(255)) continue;
      const address=(item.channel-1)*CHANNEL_BYTES+24;
      let name=this.channelNames.get(item.channel);
      if (name && !same(prefix,name.subarray(0,10))) name=null;
      if (!name && !this.audioActive && !state.audio && !state.control && !this.panelActive && !this.configBusy) {
        const reply=await this.request(buildRead(address,16,this.sessionId),COMMAND.READ_REPLY,
          bytes=>bytes.length===24 && view(bytes).getUint32(0,true)===address &&
            view(bytes).getUint16(4,true)===16 && view(bytes).getUint16(6,true)===0,
          {optional:true,replyMs:1250});
        if (reply) {
          const raw=parseReadReply(reply,address,16);
          if (same(prefix,raw.subarray(0,10))) {
            name=raw;this.channelNames.set(item.channel,raw);
          }
        }
      }
      if (name) item.name=visibleText(name);
    }
    return state;
  }

  // A quiet receiver has no audio frames but still replies to control
  // reads. Only renew FFF3 after two silent polls AND a silent short read.
  // Keep this whole sequence serialized. It never sends a key or START.
  async readStatus(tuning) {
    const read=()=>this.statusQuery(tuning, tuning ? 900 : 1800);
    const bytes=this.rxBytes, frames=this.rxFrames, invalid=this.parser.invalidFrames;
    const reply=await read();
    if(reply || tuning || this.transport.kind!=='ble')return reply;
    const available=()=>!this.closed && !this.configBusy && !this.stoppingAudio && !this.unconfirmedAudio &&
      !this.mirrorTalking && !this.mirrorChanging && Date.now()-this.lastAudio>2000;
    if(!available())return null;
    const diagnostic='状态查询期间 FFF3 收到 '+(this.rxBytes-bytes)+' B，异常帧 '+(this.parser.invalidFrames-invalid);
    const listening=!!(this.audioActive || this.mirrorAudio);
    const token=new Uint8Array(4);
    view(token).setUint32(0,this.sessionId,true);
    const probe=()=>listening
      ? this.exchange(encodeMessage(LIVE.AUDIO,Uint8Array.of(2,0)),LIVE.AUDIO+1,
          p=>p.length===12 && !p[0],{optional:true,replyMs:650})
      : this.exchange(encodeMessage(0x07da,token),0x07db,p=>p.length===8,{optional:true,replyMs:650});
    const short=await probe();
    if(!available())return null;
    if(short && listening){
      const s=parseAudioControl(short);
      const audio={audio:s.enabled,capturing:s.open,attempted:(s.sent+s.dropped)&65535,
        frameBytes:this.longAudio?241:177,muted:!!(short.payload[9]&32)};
      throw new ProtocolError('实时状态延迟，已读到收音状态 · '+diagnostic,'TIMEOUT',{audio});
    }
    if(short || this.rxFrames!==frames)
      throw new ProtocolError((short?'频率回读正常，实时状态未返回':'实时状态未返回')+' · '+diagnostic,'TIMEOUT');
    if(++this.silentReads<2 || !this.transport.refreshNotifications)
      throw new ProtocolError('手台状态和短查询均无回复 · '+diagnostic,'TIMEOUT');
    this.onLog('连续两次状态和短查询无回复，正在重新订阅 FFF3 · '+diagnostic);
    this.parser.reset();
    await this.transport.refreshNotifications();
    if(!available())return null;
    const recovered=await read();
    if(recovered){this.onLog('FFF3 已恢复，实时状态已同步');return recovered;}
    if(!available() || this.rxFrames!==frames || await probe())return null;
    // Only a persistently silent, previously working session enters the
    // normal reconnect policy. A single missed ACK never closes GATT.
    if(available() && this.rxFrames===frames && this.rxBytes===bytes){
      const error=new ProtocolError('重新订阅后 FFF3 仍无数据，蓝牙连接失效','BLE_SILENT');
      this.close(error);
      this.onDisconnect(error);
      throw error;
    }
    this.silentReads=0;
    return null;
  }

  async liveStatus(tuning=false) {
    this.requireLive();
    let reply;
    try{reply=await this.run(()=>this.readStatus(tuning));}
    catch(error){
      if(error.details?.audio && this.audioActive)await this.checkAudioDelivery(error.details.audio);
      throw error;
    }
    if (!reply) throw new ProtocolError('手台未返回实时状态，稍后重试', 'TIMEOUT');
    const state = parseLiveStatus(reply.payload);
    if (!state.audio) this.audioActive = false;
    await this.checkAudioDelivery(state);
    return this.completeNames(state,reply.payload);
  }

  async checkAudioDelivery(state) {
    if (state.audio && this.audioActive && !this.stoppingAudio && this.longAudio && state.frameBytes===241 && Date.now()-this.lastAudio>2000) {
      const last=this.previousAttempt;
      this.previousAttempt=state.attempted;
      if (state.capturing && (last!==undefined || !this.lastAudio) && ((state.attempted-(last??0))&65535)>=4) {
        // Change format on this carrier only after the radio confirms
        // actual capture. Never issue a stop/start pair during recovery.
        this.longAudio=false;
        if(!this.stoppingAudio) await this.receiveAudio(true);
      }
    }
  }

  // Each status response echoes the sequence. The high bit requests
  // renewal only for a receiver already held by this transport.
  statusQuery(renew, replyMs=950) {
    this.statusId = (this.statusId || 0) % 127 + 1;
    const id = this.taggedStatus ? this.statusId | (renew ? 128 : 0) : 0;
    return this.exchange(encodeMessage(LIVE.STATUS, id ? Uint8Array.of(id) : new Uint8Array()),
      LIVE.STATUS+1, body=>body.length===96 && body[0]===1 &&
        (id ? !!(body[3]&32) && body[19]===id : !(body[3]&32) || body[19]===0),
      {optional:true,replyMs});
  }

  async tune(options, current=()=>true, previous=null) {
    this.requireLive();
    const body = buildTune(options);
    const valid = (retry=false) => {
      if (!current(retry)) throw new ProtocolError('调频请求已取消', 'CANCELLED');
    };
    for (let attempt=0; attempt<2; attempt++) {
      const ack = await this.run(() => {
        valid(attempt>0);
        return this.exchange(body,LIVE.TUNE+1, data=>data.length===2,{optional:true,replyMs:1100});
      });
      if (!ack) break; // read back an uncertain write, never replay it
      if (ack.payload[0]!==2 || attempt) { checkLiveAck(ack); break; }
      await new Promise(resolve=>setTimeout(resolve,160));
      valid(true);
      const state=await this.liveStatus(Boolean(previous));
      if (previous ? state.control!==1 || state.selected!==previous.side ||
          state.receiving!==previous.side || state.sides[previous.side].rx!==previous.hz
          : state.control!==0) checkLiveAck(ack);
    }
    let state;
    for (let attempt=0; attempt<2; ++attempt) {
      valid();
      const reply = await this.run(()=>this.statusQuery(true));
      if (!reply) continue;
      state = parseLiveStatus(reply.payload);
      const side = options.side === 255 ? state.selected : options.side;
      if (state.control === 1 && state.selected === side && state.receiving === side &&
          state.sides[side].rx === options.hz &&
          ['modulation','bandwidth','squelch'].every(key => options[key] == null ||
            options[key] === 255 || options[key] === state.sides[side][key])) return state;
    }
    if (!state) throw new ProtocolError('调频后未收到实时状态', 'TIMEOUT');
    throw new ProtocolError('手台未保持目标接收频率', 'TUNE_MISMATCH',{state});
  }

  renew() {
    const data = encodeFrame(encodeMessage(LIVE.KEEP, Uint8Array.of(1)), this.profile);
    return this.run(() => this.writeFrame(data));
  }

  async selectSide(side) {
    this.requireLive();
    if (![0,1].includes(side)) throw Error('请选择 A 或 B');
    this.panelSequence = ((this.panelSequence ?? 0) + 1) & 255;
    const seq = this.panelSequence, data = new Uint8Array(8);
    view(data).setUint32(0, this.sessionId, true);
    data.set([seq,8,10,0x40 + side],4);
    const reply = await this.request(encodeMessage(0x07d8,data),0x07d9,
      body => body.length === 20 && body[0] === seq && body[1] === 8 && body[3] === 1,
      {optional:true, replyMs:1600});
    if (reply?.payload[2]) throw Error('请先退出临时调频、短波或插件');
    for (let n=0; n<4; n++) {
      await new Promise(r => setTimeout(r, 170));
      const state = await this.liveStatus();
      if (state.selected === side) return state;
    }
    throw Error('手台未确认主侧切换');
  }

  async keepTuning() {
    this.requireLive();
    if (this.wired && this.heartbeat) return;
    if (this.canPauseReport) return this.renew();
    const ack = await this.request(encodeMessage(LIVE.KEEP), LIVE.KEEP + 1, undefined, {optional:true});
    if (!ack) throw new ProtocolError('手台未返回续期回执', 'TIMEOUT');
    checkLiveAck(ack);
  }

  async reload() {
    this.requireLive();
    const ack = await this.request(encodeMessage(LIVE.RELOAD), LIVE.RELOAD + 1, undefined, {optional:true});
    if (ack) checkLiveAck(ack);
    else if ((await this.liveStatus()).control !== 0) throw new ProtocolError('尚未恢复原信道', 'TIMEOUT');
  }

  async shortwave(operation, options) {
    this.requireLive();
    const body = operation === 'tune' ? buildShortwave(options) :
      encodeMessage(LIVE.SHORTWAVE, Uint8Array.of(operation === 'stop' ? 2 : 0));
    return this.run(async()=>{
      let reply=await this.exchange(body,LIVE.SHORTWAVE+1,undefined,{optional:true,replyMs:operation==='tune'?4700:1350});
      if(!reply && operation!=='query'){
        reply=await this.exchange(encodeMessage(LIVE.SHORTWAVE,Uint8Array.of(0)),LIVE.SHORTWAVE+1);
      }
      const status=reply?parseShortwave(reply):{present:false,available:false};
      if(operation==='stop'&&status.active)throw Error('短波仍在工作，请重试退出');
      if(operation==='tune'&&status.present&&(!status.active||status.mode!==options.mode||status.hz!==options.hz))
        throw Error('手台未确认目标频率或解调模式，请重新检测');
      return status;
    });
  }

  // Both audio modes use the same firmware command and reply. Keep the
  // complete stop/query sequence on one queue entry. No LCD or status poll
  // may renew a muted receiver midway through the recovery interval.
  async stopReceiving(phone=false, progress=()=>{}){
    if(this.stopTask)return this.stopTask;
    this.stoppingAudio=true;
    this.audioActive=false;
    this.audioEpoch++;
    const task=this.run(async()=>{
      const frames=this.rxFrames;
      const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
      const command=async op=>{
        const reply=await this.exchange(encodeMessage(LIVE.AUDIO,Uint8Array.of(op,0)),
          LIVE.AUDIO+1,p=>p.length===12 && p[0]===0 && (op!==0 || p[1]===0),
          {optional:true,replyMs:this.wired?900:520});
        if(!reply)return null;
        return parseAudioControl(reply);
      };
      const status=async()=>{
        const reply=await this.exchange(encodeMessage(LIVE.STATUS),LIVE.STATUS+1,
          p=>p.length===96 && p[0]===1,{optional:true,replyMs:670});
        return reply ? {enabled:parseLiveStatus(reply.payload).audio}:null;
      };
      const done=async()=>{
        this.unconfirmedAudio=this.retryPhoneStop=false;
        this.lastAudio=0;
        this.previousAttempt=undefined;
        await this.transport.audioPriority?.(false);
        return {enabled:false,open:false};
      };
      for(let attempt=0;attempt<3;attempt++){
        if(this.closed)throw Error('手台已断开');
        // Only the explicit OFF operation is idempotent. Never replay
        // an ambiguous start, PTT, key press, tune or configuration write.
        if(await command(0))return done();
        if(attempt===0){
          const state=await command(2);
          if(state && !state.enabled)return done();
        }
        if(attempt<2){
          progress('正在重新确认停止收音…');
          await wait(90+attempt*110);
        }
      }
      let report=await status();
      if(report && !report.enabled)return done();
      if(phone || this.wired){
        progress('已停止播放，等待手台恢复扬声器…');
        // Firmware expires a phone/USB audio lease after 550 ticks.
        // Keep GATT and its subscription open but send no renewal.
        await wait(5800);
        if(this.closed)throw Error('手台已断开');
        report=await status();
        if(report && !report.enabled)return done();
      }
      // With no replies at all, restore the notification path before
      // the final OFF. No commands are sent during the speaker timeout.
      if(!this.wired && !this.closed && !this.mirrorTalking && frames===this.rxFrames &&
          this.transport.refreshNotifications){
        progress('正在恢复蓝牙通知并核对关闭状态…');
        this.parser.reset();
        await this.transport.refreshNotifications();
      }
      if(await command(0))return done();
      this.retryPhoneStop=phone;
      this.unconfirmedAudio=true;
      throw new ProtocolError('已停止本机播放，手台尚未确认。请点「重试关闭」。','AUDIO_STOP_PENDING');
    });
    this.stopTask=task;
    try{return await task;}
    finally{this.stoppingAudio=false;this.stopTask=null;}
  }

  async receiveAudio(on,progress) {
    this.requireLive();
    if(!on)return this.stopReceiving(!!this.mirrorAudio || !!this.retryPhoneStop,progress);
    if(this.stopTask)await this.stopTask;
    if(this.unconfirmedAudio)throw Error('请先重试关闭收音。');
    if(this.transport.kind==='ble' && this.mode!=='stock' && !this.canPauseReport)
      throw Error('接收音频需要选择原厂 APRS 上报模式');
    const epoch=++this.audioEpoch;
    const flags=this.canPauseReport && !this.wired ? (this.longAudio?0xc0:0x80) : 0;
    const command=op=>this.request(encodeMessage(LIVE.AUDIO,Uint8Array.of(op,op===1?flags:0)),
      LIVE.AUDIO+1,p=>p.length===12,{optional:true,replyMs:1800});
    this.audioActive=true;
    this.previousAttempt=undefined;
    this.lastAudio=0;
    try{
      let reply=await command(1);
      for(let n=0;reply?.payload[0]===2 && reply.payload[4]===1 && n<4;n++){
        await new Promise(resolve=>setTimeout(resolve,220));
        if(this.audioEpoch!==epoch)return {enabled:false};
        reply=await command(1);
      }
      if(this.audioEpoch!==epoch)return {enabled:false};
      if(!reply && !this.lastAudio)reply=await command(2);
      if(this.audioEpoch!==epoch)return {enabled:false};
      let result=reply?parseAudioControl(reply):null;
      if(!result && !this.lastAudio && !this.wired){
        // Both START and the read-only 07E0 query can lose their 07E1.
        // Check the independent audio bit. Do not issue a second START.
        const status=await this.request(encodeMessage(LIVE.STATUS),LIVE.STATUS+1,
          p=>p.length===96 && p[0]===1,{optional:true,replyMs:1100});
        if(this.audioEpoch!==epoch)return {enabled:false};
        if(status){
          const state=parseLiveStatus(status.payload);
          result={enabled:state.audio,open:state.capturing};
          if(result.enabled)this.onLog('收音回执未到，实时状态已确认收音开启');
        }
      }
      if(!result && this.lastAudio)result={enabled:true,open:true};
      if(!result)throw new ProtocolError('无法确认收音状态，请重试','TIMEOUT');
      if(!result.enabled)throw new ProtocolError('手台收音状态未改变','RADIO_BUSY');
      await this.transport.audioPriority?.(true);
      return result;
    }catch(error){
      if(this.audioEpoch===epoch){
        this.audioActive=false;
        if(!this.closed && error.code==='TIMEOUT')await this.stopReceiving(false);
      }
      throw error;
    }
  }

  async channels(first, count, onProgress = () => {}) {
    this.unlocked();
    if (!Number.isInteger(first) || !Number.isInteger(count) || first < 1 || count < 1 || count > CHANNEL_COUNT || first + count - 1 > CHANNEL_COUNT) {
      throw new Error('起始信道和数量必须在 1 到 999 的范围内');
    }
    const output=[];
    for(let offset=0;offset<count;offset+=64) {
      const length=Math.min(64,count-offset);
      output.push(...await this.run(()=>this.readChannels(first+offset,length,n=>onProgress(offset+n,count))));
    }
    return output;
  }

  async readChannels(first, count, onProgress) {
    const index = first - 1;
    const attributes = await this.readRecord(ATTRIBUTES + index, count);
    const result = [];
    for (let i = 0; i < count; i += 2) {
      const even = attributes[i] !== 255, odd = i + 1 < count && attributes[i + 1] !== 255;
      if (even || odd) {
        const from = i + (even ? 0 : 1);
        const records = await this.readRecord((index + from) * CHANNEL_BYTES, even && odd ? 128 : CHANNEL_BYTES);
        for (let offset = 0; offset < records.length; offset += CHANNEL_BYTES) {
          const channel = decodeChannel(records.subarray(offset, offset + CHANNEL_BYTES), first + from + offset / CHANNEL_BYTES);
          if (channel) this.channelNames.set(channel.number,records.slice(offset+24,offset+40));
          if (channel) result.push({ ...channel, attribute: attributes[from + offset / CHANNEL_BYTES],
            raw: records.slice(offset, offset + CHANNEL_BYTES) });
        }
      }
      onProgress(Math.min(i + 2, count), count);
    }
    return result;
  }

  async freeChannel() {
    this.unlocked();
    for(let i=0;i<CHANNEL_COUNT;i+=128) {
      const at=(await this.read(ATTRIBUTES+i, Math.min(128,CHANNEL_COUNT-i))).indexOf(255);
      if (at!==-1) {
        const raw=new Uint8Array(CHANNEL_BYTES);
        raw[14]=9; raw[22]=255;
        return {number:1+i+at,raw,attribute:255,empty:true};
      }
    }
    throw Error('没有空闲信道');
  }

  async saveChannel(channel, changes) {
    this.unlocked();
    if (!Number.isInteger(channel.number) || channel.number < 1 || channel.number > CHANNEL_COUNT)
      throw Error('信道号无效');
    const index = channel.number - 1, address = index * CHANNEL_BYTES;
    const next = editChannel(channel.raw, changes);
    return this.run(async () => {
      const [attribute] = await this.readRecord(ATTRIBUTES + index, 1);
      const current = await this.readRecord(address, CHANNEL_BYTES);
      const creating=channel.empty===true && attribute===255;
      if (attribute !== channel.attribute || (!creating && (attribute===255 || !same(current,channel.raw))))
        throw new ProtocolError('手台信道已有改动，请重新读取后编辑', 'STALE_CHANNEL');
      if (!creating && same(next, current)) return { record: current, attribute, reloaded: false, saved: false };
      const proposed = channelSettings(next);
      let nextAttribute=attribute;
      if (creating || Object.hasOwn(changes, 'frequency')) {
        const index=BANDS.findIndex(([min,max])=>proposed.frequency>=min && proposed.frequency<=max);
        if(index<0)throw Error('接收频率超出手台频段');
        nextAttribute=(creating?0:attribute&0xf0)|index;
        const header = await this.readRecord(0x19000, 16);
        if (header[8] === 1) {
          const group = header[9];
          const base = group === 0 ? 0x19010 : group <= 8 ? 0x1c010 + (group - 1) * 0x110 : null;
          if (base === null || (group && view(await this.readRecord(base - 16, 4)).getUint32(0, true) !== 0x5a5a9876))
            throw Error('请用写频工具核对自定义频段组');
          const region = await this.readRecord(base, 76);
          const limits = view(region);
          // Match Stock53.bandIndex: unset boundaries are FF and mean
          // the OEM limits. Do not manufacture an enabled custom band.
          const [min,max]=BANDS[index];
          const boundary=(at,stock)=>{
            const hz=limits.getUint32(at+index*4,true)*10;
            return hz>=min && hz<=max ? hz:stock;
          };
          let lo=boundary(0x10,min),hi=boundary(0x30,max);
          if(lo>=hi) [lo,hi]=[min,max];
          const fallback=index===5 && region.subarray(0,7).every(x=>x===0);
          if ((!region[index] && !fallback) || proposed.frequency<lo || proposed.frequency>hi)
            throw Error('接收频率超出手台已启用的自定义范围');
        }
      }
      if (['frequency', 'offset', 'direction'].some(key => Object.hasOwn(changes, key))) {
        const tx = proposed.frequency + (proposed.direction === 1 ? proposed.offset :
          proposed.direction === 2 ? -proposed.offset : 0);
        if (proposed.direction > 2 || !BANDS.some(([lo,hi])=>tx>=lo && tx<=hi))
          throw Error('频差计算后的发射频率超出原厂范围');
      }
      this.channelNames.delete(channel.number);
      const ack = await this.exchange(buildWrite(address, next, this.sessionId, this.profile),
        COMMAND.WRITE_REPLY, payload => payload.length === 4 && view(payload).getUint32(0, true) === address);
      parseWriteReply(ack, address);
      const record = await this.readRecord(address, CHANNEL_BYTES);
      if (!same(record, next)) throw new ProtocolError('写入后信道回读不符，请重新读取确认', 'READBACK_MISMATCH');
      // Expose a new record to the scanner only after all 64 bytes match.
      if(nextAttribute!==attribute){
        const slot=ATTRIBUTES+index;
        if((await this.readRecord(slot,1))[0]!==attribute) throw Error('信道属性已改变，请重新读取');
        const attrAck=await this.exchange(buildWrite(slot,Uint8Array.of(nextAttribute),this.sessionId,this.profile),
          COMMAND.WRITE_REPLY,body=>body.length===4 && view(body).getUint32(0,true)===slot);
        parseWriteReply(attrAck,slot);
        if((await this.readRecord(slot,1))[0]!==nextAttribute)throw Error('信道属性回读不符，请重新读取');
      }
      this.channelNames.set(channel.number,record.slice(24,40));
      let reloaded = false, reloadError = null;
      if (this.live) {
        try {
          await this.restartVfoWhenIdle();
          reloaded = true;
        } catch (error) {
          reloadError = error.message;
        }
      }
      return { record, attribute:nextAttribute, reloaded, saved: true, reloadError };
    });
  }

  close(error = new Error('手台已断开')) {
    if (this.closed) return;
    clearInterval(this.heartbeat);
    this.closed = true;
    this.pending?.reject(error);
    this.pending = null;
    void Promise.resolve(this.transport.close()).catch(() => {});
  }
}
