// SPDX-License-Identifier: MIT
import { crc16X25, encodeMessage } from './frame.mjs';

const PANEL = 0x07d8;
const DIRECTORY = 8;
const PAGE_SIZE = 128;
const NO_KEY = 255;
const PTT = 21, DOWN = 0x51, KEEP = 0x52, UP = 0x53, PROBE = 0xa5;

// Farad GPIO bit index -> stock 8.01.53 scanner code. PTT uses separate down, keep and up messages.
const keys = [24, 23, 17, 1, 4, 7, 12, 2, 5, 8, 13, 3, 6, 9, 18, 14, 0, 15, null, 25, 10, 11, 16];

export class Handset {
  constructor(session, draw, status) {
    this.session = session;
    this.draw = draw;
    this.status = status;
    this.pixels = new Uint8Array(PAGE_SIZE * DIRECTORY);
    this.hashes = new Array(DIRECTORY);
    this.sequence = 0;
    this.queue = [];
    this.ready = false;
    this.closed = false;
    this.canTalk = false;
    this.shortPages = false;
    this.partial = null;
    this.wireless = session.transport.kind === 'ble';
    this.usb = session.transport.kind === 'usb' || session.transport.kind === 'serial';
    this.held = false;
    this.pendingUp = false;
    this.sentDown = false;
    this.talking = false;
    this.nextHold = 0;
    this.nextKey = 0;
    this.notice = '';
    this.wake = null;
  }

  ptt(down) {
    if (down && this.retiring) return;
    if (!down) {
      this.startVoice=null;
      this.mic?.stop();
    }
    if (down && this.mic?.enabled) {
      if (!this.ready || this.closed || !this.canTalk || this.startVoice || this.held || this.pendingUp) return;
      const attempt=this.startVoice={};
      this.mic.refresh();
      this.status('正在打开手机麦克风…');
      this.mic.start().then(()=>{
        if(this.startVoice!==attempt || this.closed)return;
        this.startVoice=null;
        this.setPtt(true);
        if(!this.held){this.mic?.stop();this.mic?.refresh();}
      }).catch(error=>{
        if(this.startVoice!==attempt)return;
        this.startVoice=null;
        this.mic?.stop();
        this.mic?.refresh();
        this.status(error.message || '无法打开麦克风',true);
      });
      return;
    }
    this.setPtt(down);
  }

  setPtt(down) {
    if (!this.ready || this.closed || !this.canTalk || down === this.held) return;
    if (down) {
      if (document.hidden || this.pendingUp || this.queue.length || performance.now() < this.nextKey) {
        this.status('请等待手台处理完上一次按键，再按住 PTT。', true);
        return;
      }
      this.notice = '';
      this.held = true;
      this.status('PTT 已按下，等待手台确认…');
    } else {
      this.held = false;
      this.pendingUp = this.sentDown;
      if (!this.talking) this.notice = '请按住 PTT，看到「发射中」再讲话。';
      if (!this.sentDown) this.status(this.notice);
      else this.status('正在松开 PTT…');
    }
    this.session.mirrorTalking = this.held || this.pendingUp;
    this.mic?.refresh();
    this.wake?.();
  }

  get pttDue() {
    return this.pendingUp || (this.held && (!this.sentDown || performance.now() >= this.nextHold));
  }

  async pause(ms) {
    await new Promise(resolve => {
      const timer = setTimeout(resolve, ms);
      this.wake = () => { clearTimeout(timer); resolve(); };
    });
    this.wake = null;
  }

  press(bit, held) {
    const key = keys[bit];
    if (!this.ready || this.closed || this.retiring || this.startVoice || this.held || this.pendingUp || key == null) return;
    if (this.queue.length >= 12) {
      this.status('按键较快，请等手台处理完再按。', true);
      return;
    }
    this.notice = '';
    this.queue.push({key, held});
    this.wake?.();
  }

  get listening(){return this.wireless && !!this.session.mirrorAudio;}
  async query(page, key, flag, replyMs) {
    const sequence = this.sequence = (this.sequence + 1) & 255;
    const data = new Uint8Array(8);
    new DataView(data.buffer).setUint32(0, this.session.sessionId, true);
    data.set([sequence, page, key, flag], 4);
    const reply = await this.session.request(encodeMessage(PANEL, data), PANEL + 1,
      bytes => bytes[0] === sequence && bytes[1] === page, {optional:true, replyMs});
    if (!reply) {
      // The next notification may be the tail of an independent ADPCM
      // frame. A missed LCD response must not discard that audio.
      if(!this.listening)this.session.parser.reset();
      return null;
    }
    this.session.lastMirrorRequest=performance.now();
    const body = reply.payload;
    if (body[2] === 1) throw Error('手台会话已变更，请重新连接。');
    return body;
  }

  async readPage(page, digest) {
    // The complete page is fastest. If the BLE module cuts a reply short,
    // fetch four independent 32-byte quarters. Legacy firmware returns
    // the full page for those same read-only requests.
    // A PTT refresh can preempt any quarter. Resume at the next one if
    // the firmware's page digest still matches the one we started with.
    if (this.partial?.page !== page || this.partial.digest !== digest)
      this.partial = {page, digest, pixels: new Uint8Array(PAGE_SIZE),
        part: this.shortPages || (this.usb && this.held) ? 0 : -1};
    const pending = this.partial;
    let tries = 0;
    while (pending.part < 4) {
      if (this.closed || this.pttDue || this.session.mirrorChanging) return null;
      const part = pending.part;
      const body = await this.query(page, NO_KEY, part < 0 ? 0 : 0x80 + part,
        this.held ? 170 : this.wireless ? 650 : 450);
      if (!body) {
        if (this.held || this.pttDue) return null;
        if (this.listening) {
          if (part < 0) pending.part=0;
          return null;
        }
        if (++tries >= 3) throw Error(`读屏第 ${page + 1} 页超时，请重新连接手台。`);
        if (part < 0) pending.part = 0;
        continue;
      }
      if (!body[2] && body[3] === 1 && body.length === 132) {
        this.partial = null;
        return body.subarray(4);
      }
      if (part < 0 || body[2] || body[3] !== 3 || body.length !== 36)
        throw Error('手台屏幕数据长度或版本错误。');
      if (!this.usb || !this.held) this.shortPages = true;
      pending.pixels.set(body.subarray(4), part * 32);
      pending.part++;
      tries = 0;
    }
    this.partial = null;
    return pending.pixels;
  }

  async readDirectory(stroke) {
    const probe = !this.ready;
    const key = stroke?.key ?? NO_KEY;
    const flag = probe ? PROBE : Number(stroke?.held ?? false);
    let body;
    // Retry only reads. Each request gets a fresh sequence to reject
    // the late response to a timed-out operation.
    const attempts = stroke || this.listening ? 1 : probe && this.wireless ? 5 : 3;
    for (let i = 0; i < attempts; ++i) {
      if (this.closed) return null;
      if (i && this.pttDue) return null;
      if (i && probe) this.status(`已握手，正在重读屏幕摘要（${i + 1}/${attempts}）…`);
      body = await this.query(DIRECTORY, key, flag,
        this.held || this.pendingUp ? 280 : probe ? 950 : stroke ? 1200 : 500);
      if (body) break;
      if (this.held || this.pendingUp) break;
    }
    if (!body) {
      if (key === PTT) {
        // Never send another DOWN, even if only the acknowledgement
        // was lost. A best-effort UP precedes any further LCD reads.
        this.held = this.talking = false;
        this.sentDown = this.pendingUp = flag !== UP;
        this.notice = 'PTT 回执超时，已停止续按，请松开按键。';
        this.draw(this.pixels);
        return null;
      }
      if (this.pttDue || this.held) return null;
      if(this.listening){
        if(stroke)this.status('按键回执丢失，请核对手台显示。',true);
        else if(!this.screenMisses)this.status('屏幕更新延迟，保留收听并重试。',true);
        this.screenMisses=(this.screenMisses||0)+1;
        return null;
      }
      if (stroke) throw Error('按键未收到回执，请核对手台状态再连接。');
      if (probe && this.wireless) {
        const token = new Uint8Array(4);
        new DataView(token.buffer).setUint32(0, this.session.sessionId, true);
        const frequency = await this.session.request(encodeMessage(0x07da, token), 0x07db,
          bytes => bytes.length === 8, {optional:true});
        throw Error(frequency ? '蓝牙已读到频率，屏幕摘要无回复。请更新工作台固件和配套资源。'
          : '蓝牙已握手，读屏和频率均无回复。请断开其他蓝牙应用，核对工作台固件和资源后重连。');
      }
      throw Error('未收到屏幕摘要，请检查工作台固件和配套资源后重连。');
    }
    this.screenMisses=0;
    if (probe) this.canTalk = body[3] === 2;
    const version = key === PTT || (probe && this.canTalk) ? 2 : 1;
    if (body[3] !== version || body.length !== 20) throw Error('手台屏幕摘要版本或长度错误。');
    if (stroke?.key === PTT) {
      if (stroke.held === UP) {
        this.pendingUp = this.sentDown = this.talking = false;
        this.nextKey = performance.now() + 100;
      } else if ([2, 4, 5, 6].includes(body[2])) {
        this.held = this.talking = false;
        this.pendingUp = this.sentDown;
        this.notice = ({
          4: '手台收到 PTT，原厂未进入发射。请检查信道和电池状态。',
          5: 'PTT 未执行，请先结束临时调频、短波或接收音频。',
          6: 'PTT 续按超时，已停止发射。请松开再按。',
        })[body[2]] ?? 'PTT 未执行，请回到主屏，松开其他按键后再试。';
      } else if (body[2] === 3) {
        this.talking = this.held;
      } else if (body[2] === 0) {
        this.talking = false;
        if (stroke.held === KEEP && performance.now() - this.downAt > 800) {
          this.held = false;
          this.pendingUp = true;
          this.notice = '手台未进入发射，请检查当前信道和发射条件。';
        }
      } else throw Error('手台未确认 PTT，请松开按键。');
      return body.subarray(4);
    }
    if (stroke) this.busy = body[2] === 2;
    if (stroke && this.busy) {
      this.queue.length = 0;
      this.status('手台忙，本次按键未执行。', true);
    } else if (body[2]) throw Error('手台拒绝了屏幕请求');
    return body.subarray(4);
  }

  async run() {
    if (this.session.locked) throw Error('手台启用了写频密码，请先在机身核对设置。');
    if (this.session.wired && this.session.installerVersion !== 15)
      throw Error('请安装 8.01.53 工作台固件并补装配套资源。');
    if (this.wireless) await this.pause(150);
    while (!this.closed) {
      if (document.hidden) {
        this.queue.length = 0;
        this.ptt(false);
        if (!this.pendingUp) { await this.pause(200); continue; }
      }
      if((this.session.mirrorChanging || this.session.stoppingAudio || this.session.unconfirmedAudio) && !this.held && !this.pendingUp){await this.pause(40);continue;}
      if(this.frozen && !this.single && !this.held && !this.pendingUp){await this.pause(400);continue;}
      const single=this.single;this.single=false;
      let stroke;
      if (this.pttDue) {
        const op = this.pendingUp ? UP : this.sentDown ? KEEP : DOWN;
        stroke = {key:PTT, held:op};
        if (op === DOWN) {
          this.sentDown = true;
          this.downAt = performance.now();
        }
        this.nextHold = performance.now() + 150;
      } else if (!this.held && performance.now() >= this.nextKey) {
        stroke = this.queue.shift();
      }
      const table = await this.readDirectory(stroke);
      this.session.mirrorTalking = this.held || this.pendingUp;
      // Screen reads continue during permission prompts and audio route setup.
      if (!this.held && !this.startVoice) this.mic?.stop();
      if (this.held && this.talking) this.mic?.gate();
      this.mic?.refresh();
      if (!table) {
        if(this.listening && !this.held && !this.pendingUp && !this.queue.length)
          await this.pause(Math.min(1400,(this.screenMisses||1)*250));
        continue;
      }
      if (this.closed) return;
      if (stroke && stroke.key !== PTT) this.nextKey = performance.now() + (stroke.held ? 1450 : 140);
      const checks = new DataView(table.buffer, table.byteOffset, table.byteLength);
      if (stroke?.key === PTT) this.draw(this.pixels);
      // Keep the USB bus quiet while the PA switches on. KEEP provides
      // fresh digests, so another directory poll during TX is redundant.
      if (this.usb && this.held && !this.talking) {
        if (!this.pttDue) await this.pause(Math.max(1,this.nextHold-performance.now()));
        continue;
      }
      let changed = false;
      for (let page = 0; page < DIRECTORY; page++) {
        const digest = checks.getUint16(2 * page, true);
        if (this.hashes[page] === digest) continue;
        if (this.pttDue || (this.ready && this.queue.length && performance.now() >= this.nextKey)) break;
        const bytes = await this.readPage(page, digest);
        if (!bytes) break;
        if (this.closed) return;
        this.pixels.set(bytes, PAGE_SIZE * page);
        this.hashes[page] = crc16X25(bytes);
        changed = true;
        // Leave air time for 40 ms audio notifications. Resume unchanged
        // pages on the next sweep. Never defer PTT release.
        if(this.listening && !this.held)break;
      }
      this.ready = true;
      if (single || (!stroke && !this.held) || changed || (stroke && stroke.key !== PTT && !this.queue.length && !this.busy)) this.draw(this.pixels);
      if(this.sample && !this.session.mirrorChanging && performance.now()>(this.sampleAt??0) && !stroke && !this.held && !this.pendingUp &&
          !this.retiring && !this.closed && !this.session.mirrorAudio && !this.queue.length){
        this.sampleAt=performance.now()+4200;
        try {await this.sample();} catch { /* A missed meter poll need not stop LCD updates. */ }
      }
      if (!this.pttDue) await this.pause(this.held ? Math.max(1,this.nextHold-performance.now())
        : this.queue.length ? 15 : this.listening ? Math.max(this.session.mirrorAudio.open?1300:500,this.interval||0) : this.interval||100);
    }
  }

  stopPanel() {
    this.startVoice=null;
    this.mic?.dispose();
    this.session.mirrorTalking = false;
    this.closed = true;
    this.held = false;
    this.wake?.();
    this.queue.length = 0;
  }

  async shutdown() {
    this.retiring = true;
    this.queue.length = 0;
    this.ptt(false);
    // Let the panel loop send UP before closing its transport. A missing
    // acknowledgement must not delay disconnect indefinitely.
    for (let n=0; n<20 && !this.session.closed && this.pendingUp; n++)
      await new Promise(resolve=>setTimeout(resolve,40));
    this.stopPanel();
  }
}
