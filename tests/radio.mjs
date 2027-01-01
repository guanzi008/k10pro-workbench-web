// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { armBle } from './arm-ble.mjs';
import { XOR_KEY } from '../docs/protocol/frame.mjs';

const [python, archive, variant = 'main', ...flags] = process.argv.slice(2);
const publicUrl = flags.find(value => value.startsWith('https://'));
const withoutResponse = flags.includes('--without-response');
if (!python || !archive) throw Error('node tests/radio.mjs <python-with-unicorn> <archive>');
const { chromium } = process.env.K10_PLAYWRIGHT
  ? await import(pathToFileURL(process.env.K10_PLAYWRIGHT))
  : await import('playwright');
const webusb = flags.includes('--webusb');
const serial = webusb || flags.includes('--serial');
const listenStress=flags.includes('--listen-stress');
const lostStart=flags.includes('--lost-start');
const lostStop=flags.includes('--lost-stop');
const noStopAck=flags.includes('--no-stop-ack');
const stopLoss=flags.includes('--stop-loss');
const liveLoss=flags.includes('--live-loss');
const silentNotify=flags.includes('--silent-notify');
let dropStatus=false;
let refreshOnTune = false;
let dropTune=flags.includes('--tune-loss'), tunes=0;
let delaySstvStop=false,delayedStop=false;
const shortOnly=flags.includes('--short-only');
const bleLoss=flags.includes('--ble-loss');
let shortRequests=0, lostFrames=0, dropLong=shortOnly, longRequests=0;
let loseNextStop=false,discardStops=0,blockedAudioAcks=0;
let blackhole=false;
const replay=flags.includes('--audio-wire');
const dropProbe=flags.includes('--lost-probe');
let pendingDropProbe=false,missedChecks=0,screenRecovered=false;
let dropStop=false,dropStart=lostStart,streaming=false,startCount=0,stopCount=0,hellos=0,droppedStop=0,packets=0;
const impaired = !serial && flags.includes('--impaired');
const root = resolve(process.env.K10_SITE ?? 'docs');
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const path = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  try {
    if (!path.startsWith(root + '/')) throw Error();
    const type = { '.svg':'image/svg+xml','.js':'text/javascript','.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html' }[path.slice(path.lastIndexOf('.'))];
    let body = await readFile(path);
    if (flags.includes('--cached-entry') && pathname === '/') {
      body = body.toString().replaceAll((await readFile(resolve(root, 'version.txt'), 'utf8')).trim(),
        '0000000000000000').replace(/<label class="listen"[^>]*>[\s\S]*?<\/label>/g,'');
    }
    if (flags.includes('--slow-start') && pathname.endsWith('/app.mjs'))
      await new Promise(resolve => setTimeout(resolve, 900));
    res.writeHead(200, type ? { 'Content-Type': type } : {});
    res.end(body);
  } catch {
    if (!res.headersSent) res.writeHead(404);
    res.end();
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

const browser = await chromium.launch({
  executablePath: process.env.K10_CHROMIUM,
  args: ['--no-sandbox'],
});
const page = await browser.newPage(serial && !webusb && variant === 'main'
  ? {viewport: {width:1366, height:768}}
  : {viewport: {width:390, height:844}, isMobile:true, hasTouch:true});
const fixture = armBle(python, archive, variant, { install: flags.includes('--install'), panel: true, serial });
const faults = [];
let writes = 0, retired = false, dropWrite = 0;
let dropHello = !serial, dropPage = !serial;
let dropDirectories = impaired ? 2 : 0, fragments = 0, clock;
let dropTail = false;
let dropPTT = false, presses = 0;
page.on('pageerror', error => faults.push(error.message));

const play = (async () => {
  try {
    for (;;) {
      const chunk = await fixture.transport.read();
      if (!chunk || retired) return;
      if (dropHello && chunk[0] === 0xab && chunk[4] === 0xbd) {
        dropHello = false;
        continue;
      }
      if (chunk[0] === 0xab && chunk[1] === 0xcd) {
        dropTail = blackhole;
        if (!serial && chunk[4] === 0xd1 && chunk[5] === 7) {
          tunes++;
          if (refreshOnTune) {
            refreshOnTune = false;
            await page.evaluate(() => document.querySelector('#refresh-live').click());
          }
          if (dropTune) { dropTune=false; dropTail=true; }
        }
        if(dropStatus && chunk[4]===0xb1){
          // Forward one fragment of the status frame. A subsequent short
          // reply must survive the unfinished 108-byte message.
          await page.evaluate(bytes=>window.queueRadio(bytes),[...chunk]);
          dropTail=true;
        }
        if(!serial && pendingDropProbe && chunk[4]===0xb1){
          missedChecks++;pendingDropProbe=false;dropTail=true;
        }
        if(!serial && chunk[4]===0xe1){
          if(blockedAudioAcks>0){blockedAudioAcks--;dropTail=true;}
          if(pendingDropProbe && chunk[9]===1){missedChecks++;pendingDropProbe=false;dropTail=true;}
          if(dropStart && chunk[9]===1){dropStart=false;dropTail=true;console.log('dropped START ACK');}
          if(dropStop && chunk[9]===0){droppedStop++;dropStop=false;dropTail=true;console.log('dropped STOP ACK');}
        }
        if(streaming && chunk[4]===0xe6)packets++;
        if(!serial && chunk[4]===0xe6 && chunk[2]===233 && dropLong){
          // Only the leading fragment reaches the browser.
          await page.evaluate(bytes=>window.queueRadio(bytes),[...chunk]);
          dropTail=true;lostFrames++;
        }
        if(streaming && chunk[4]===0xd9 && chunk[9]===8 && !dropDirectories)screenRecovered=true;
        // The ARM model skips busy waits. Model the UART turnaround on
        // the browser side, including a lost write acknowledgement.
        if (!serial && chunk[4] === 0xd9) await new Promise(resolve => setTimeout(resolve, 30));
        if (dropPTT && chunk[4] === 0xd9 && chunk[11] === 2) {
          dropPTT = false;
          dropTail = true;
        }
        if (chunk[4] === 0xd9 && chunk[9] === 8 && dropDirectories) {
          --dropDirectories;
          dropTail = true;
        }
        if (chunk[4] === 0xd9 && chunk[11] === 3) fragments++;
        if (impaired && chunk[4] === 0xd9 && chunk[2] === 136) {
          dropPage = false;
          dropTail = true;
          await page.evaluate(bytes => globalThis.queueRadio(bytes), [...chunk]);
        }
      }
      if (dropTail) continue;
      if (dropPage && chunk[0] === 0xab && chunk[4] === 0xd9 && chunk[9] === 0) {
        dropPage = false;
        continue;
      }
      await page.evaluate(bytes => {
        if(window.waitCapture){
          if(bytes[0]===171 && bytes[1]===205)window.controlTail=bytes[2]+256*bytes[3]+8;
          window.controlTail=Math.max(0,(window.controlTail||0)-bytes.length);
        }
        globalThis.queueRadio(bytes);
      }, [...chunk]);
    }
  } catch (error) { if (!retired) faults.push(error.message); }
})();
await page.exposeFunction('writeRadio', async data => {
  assert.ok(data.length <= (serial ? 64 : 20));
  writes++;
  if(delaySstvStop && serial && data[0]===171 && data[1]===205 &&
     (data[4]^XOR_KEY[0])===0xe0 && (data[5]^XOR_KEY[1])===7 && (data[8]^XOR_KEY[4])===0){
    delaySstvStop=false;
    delayedStop=true;
    await new Promise(resolve=>setTimeout(resolve,650));
  }
  if(!serial && data[0]===171 && data[1]===205){
    if(data[4]===0xbc)hellos++;
    if(data[4]===0xe0 && data[8]===1){
      startCount++;
      if(data[9]&0x40)longRequests++;else shortRequests++;
    }
    if(data[4]===0xe0 && data[8]===0){
      stopCount++;
      if(loseNextStop || discardStops>0){
        loseNextStop=false;
        if(discardStops>0)discardStops--;
        console.log('FFF2 accepted STOP but the UART never received it');
        return;
      }
    }
  }
  if (!serial && data.length === 20 && data[4] === 0xd8 && data[14] === 21 && data[15] === 0x51)
    presses++;
  if (dropWrite && --dropWrite === 0) {
    await fixture.send('disconnect');
    throw Error('GATT link lost during a partial request');
  }
  await fixture.send(Buffer.from(data).toString('hex'));
});
await page.addInitScript(({withoutResponse, serial, webusb, usbFaults}) => {
  if (webusb) {
    const check = ok => {if (!ok) throw Error('错误的 WebUSB 调用')};
    const usb = new EventTarget();
    globalThis.serialTest={choosers:0, opens:0, closes:0, claims:[], requests:[]};
    Object.assign(serialTest,{hello:0,down:0,up:0,tx:false,quarters:0,full:0,inFaults:0});
    let next;
    const packets=[];
    const device = {
      vendorId:0x36b7,productId:1,
      configuration: null,
      async open(){serialTest.opens++;this.opened=true;},
      async selectConfiguration(n) {
        check(n===1);
        this.configuration={configurationValue:1,interfaces:[
          {interfaceNumber:0,alternates:[{interfaceClass:2,interfaceSubclass:2,alternateSetting:0}]},
          {interfaceNumber:1,alternates:[{interfaceClass:10,alternateSetting:0,endpoints:[
            {type:'bulk',direction:'in',endpointNumber:1,packetSize:64},
            {type:'bulk',direction:'out',endpointNumber:2,packetSize:64},
          ]}]}
        ]};
      },
      async claimInterface(n){
        if(serialTest.blocked) throw new DOMException('busy','NetworkError');
        serialTest.claims.push(n);
      },
      async controlTransferOut(setup,bytes) {
        check(setup.index===0 && setup.requestType==='class' && setup.recipient==='interface');
        if(setup.request===32)check(String(bytes)==='0,150,0,0,0,0,8');
        else check(setup.request===34 && setup.value===1);
        serialTest.requests.push(setup.request);
        return {status:'ok',bytesWritten:bytes?.length??0};
      },
      async transferOut(endpoint, data) {
        check(endpoint===2 && this.opened && data.length<=64);
        const cmd=(data[4]^0x16)|((data[5]^0x6c)<<8);
        if (usbFaults && cmd===0x2bc && ++serialTest.hello<=2)
          throw new DOMException('A transfer error has occurred.','NetworkError');
        if (usbFaults && cmd===0x7d8) {
          const key=data[14]^0xd5, flag=data[15]^0x40, page=data[13]^0x35;
          if (key===21 && flag===0x51) {
            serialTest.down++;
            serialTest.tx=true;
            if(serialTest.failDown){
              serialTest.failDown=false;
              serialTest.drop=true;
              await globalThis.writeRadio([...data]);
              throw new DOMException('A transfer error has occurred.','NetworkError');
            }
          }
          if(key===21 && flag===0x53) {
            serialTest.tx=false;
            if(++serialTest.up===1) throw new DOMException('A transfer error has occurred.','NetworkError');
          }
          if(page<8 && serialTest.tx) {
            if(flag>=0x80)serialTest.quarters++;else serialTest.full++;
          }
        }
        await globalThis.writeRadio([...data]);
        return {status:'ok',bytesWritten:data.length};
      },
      async transferIn(endpoint, length){
        check(endpoint===1 && length===64 && this.opened && !next);
        const arr=packets.shift() ?? await new Promise(resolve=>{next=resolve;});
        if (usbFaults && serialTest.tx && !serialTest.inFaults) {
          serialTest.inFaults++;
          packets.unshift(arr);
          throw new DOMException('A transfer error has occurred.','NetworkError');
        }
        const data=Uint8Array.from([0,...arr,0]);
        return {status:'ok',data:new DataView(data.buffer,1,arr.length)};
      },
      async close(){
        this.opened=false;
        next?.([]);next=null;packets.length=0;
        await new Promise(resolve=>setTimeout(resolve,250));
        serialTest.closes++;
      },
    };
    usb.requestDevice=async options=>{
      check(options.filters.length===1 && options.filters[0].vendorId===0x36b7 && options.filters[0].productId===1);
      serialTest.choosers++;return device;
    };
    globalThis.queueRadio=data=>{
      if(!device.opened)return;
      if(serialTest.drop){serialTest.drop=false;return;}
      if(!next)packets.push(data);else{const resolve=next;next=null;resolve(data);}
    };
    Object.defineProperty(navigator,'serial',{value:undefined});
    Object.defineProperty(navigator,'usb',{value:usb});
    return;
  }
  if (serial) {
    let controller;
    globalThis.serialTest = {choosers:0, opens:0, closes:0, failures:2};
    const port = {
      async open() {
        serialTest.opens++;
        if (serialTest.failures-- > 0)
          throw new DOMException("Failed to execute 'open' on 'SerialPort': Failed to open serial port.", 'NetworkError');
        this.readable = new ReadableStream({start(c) { controller = c; }, cancel() { controller = null; }});
        this.writable = new WritableStream({write(bytes) { return globalThis.writeRadio([...bytes]); }});
      },
      async setSignals() { throw new DOMException('No control lines', 'NetworkError'); },
      async close() {
        await new Promise(resolve => setTimeout(resolve, 300));
        serialTest.closes++;
        controller = null;
      },
    };
    globalThis.queueRadio = data => controller?.enqueue(Uint8Array.from(data));
    Object.defineProperty(navigator, 'serial', {value: {requestPort: async () => { serialTest.choosers++; return port; }}});
    return;
  }
  const rx = new EventTarget(), tx = {};
  rx.properties = { notify:true };
  tx.properties = withoutResponse ? { writeWithoutResponse:true } : { write:true };
  window.subscriptions=window.unsubscribeCount=0;
  rx.startNotifications = async () => {
    window.subscriptions++;
    if(window.hangSubscription){window.hangSubscription=false;return new Promise(()=>{});}
    if(!window.staySilent)window.silent=false;
  };
  rx.stopNotifications = async () => {window.unsubscribeCount++;window.silent=true;};
  const method = withoutResponse ? 'writeValueWithoutResponse' : 'writeValueWithResponse';
  tx[method] = data => {
    if(window.failStop && data[4]===0xe0 && data[8]===0){
      window.failStop=false;
      return Promise.reject(new DOMException('Write failed','NetworkError'));
    }
    return globalThis.writeRadio([...new Uint8Array(data)]);
  };
  globalThis.queueRadio = value => {
    if(window.silent)return;
    rx.value = new DataView(Uint8Array.from(value).buffer);
    rx.dispatchEvent(new Event('characteristicvaluechanged'));
  };
  const device = new EventTarget();
  device.id="simulated-UV-K10Pro-53";
  device.gatt = {
    connected:false,
    async connect() { this.connected = true; return this; },
    disconnect() { this.connected = false; device.dispatchEvent(new Event('gattserverdisconnected')); },
    async getPrimaryService() { return { getCharacteristic: async uuid => uuid.startsWith('0000fff2') ? tx : rx }; },
  };
  globalThis.dropGatt=()=>device.gatt.disconnect();
  Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => device } });
}, {withoutResponse, serial, webusb, usbFaults:flags.includes('--usb-faults')});
try {
  await fixture.ready;
  page.setDefaultTimeout(20000);
  await page.goto(publicUrl ?? 'http://127.0.0.1:'+server.address().port+'/');
  await page.waitForSelector('button[data-key="18"]');
  await page.click(serial?'#usb':'#ble');
  await page.waitForSelector('#keypad [data-key="2"]:enabled');
  await page.waitForFunction(()=>document.querySelector('#telemetry').textContent.includes('7.60 V'));
  await page.waitForTimeout(500);
  if(process.env.K10_SCREENSHOTS)await page.screenshot({path:resolve(process.env.K10_SCREENSHOTS,'live-'+(webusb?'otg':serial?'desktop':'ble')+'.png'),fullPage:true});
  const ptt=page.locator('[data-key="18"]');
  await ptt.scrollIntoViewIfNeeded();
  const box=await ptt.boundingBox();
  clock=setInterval(()=>void fixture.send('ticks 2'),75);
  for(const action of ['release','blur']){
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();
    await page.waitForFunction(()=>document.querySelector('#keypad').dataset.tx==='true',null,{timeout:6000});
    await page.waitForTimeout(480);
    await fixture.send('ptt-started');
    if(action==='blur')await page.evaluate(()=>dispatchEvent(new Event('blur')));
    await page.mouse.up();
    await page.waitForFunction(()=>document.querySelector('#keypad').dataset.tx==='false');
    await page.waitForTimeout(480);
    await fixture.send('ptt-released');
  }
  clearInterval(clock);
  console.log('PTT, release and focus loss OK');
  if(silentNotify){
    const before=hellos;
    await page.check('#phone-audio');
    await page.waitForFunction(()=>document.querySelector('#mirror-audio-note').textContent.includes('等待信号'));
    await fixture.send('uart-fault');
    await fixture.send('adc-stall');
    await page.waitForFunction(()=>document.querySelector('#diagnostics').textContent.includes('手台未采集音频'));
    await page.evaluate(()=>{window.silent=true;});
    await page.waitForFunction(()=>document.querySelector('#diagnostics').textContent.includes('FFF3 已恢复'));
    assert(await page.isChecked('#phone-audio'));
    assert.equal(startCount,1);
    assert.equal(stopCount,0);
    await page.uncheck('#phone-audio');
    await page.waitForSelector('#phone-audio:enabled');
    await fixture.send('phone-stopped');
    await fixture.send('adc-release');
    assert.match(await page.textContent('#diagnostics'),/收听结束 · 接收 0 帧/);
    assert.equal(hellos,before);
    assert.equal(await page.evaluate(()=>window.subscriptions),2);
    console.log('idle mirror 0 frames, ADC hang and RX DMA disabled, STOP without disconnect OK');
  }
  await page.check('#phone-audio');
  await page.waitForFunction(()=>document.querySelector('#mirror-audio-note').textContent.includes('等待信号'));
  await fixture.send('audio-open');await fixture.send('phone-muted');
  if(!serial)await fixture.send('audio-compact');
  if(shortOnly){
    assert.equal(longRequests,1);
    dropStatus=flags.includes('--short-status');
    for(let i=0;i<6;i++)await fixture.send('audio-next');
    const until=Date.now()+8000;
    while(!shortRequests && Date.now()<until)await page.waitForTimeout(100);
    assert.equal(shortRequests,1);
    assert.equal(lostFrames,6);
    assert.equal(stopCount,0);
    if(dropStatus){
      assert.match(await page.textContent('#diagnostics'),/已读到收音状态/);
      assert.equal(await page.evaluate(()=>window.subscriptions),1);
      dropStatus=false;
      console.log('short control read confirmed capture despite lost 07B1');
    }
    await fixture.send('audio-short');
    await fixture.send('phone-muted');
    console.log('BLE 241 B truncated -> 177 B on the same carrier, PA6 still muted');
  }
  if(bleLoss){
    await fixture.send('audio-next');
    await page.waitForFunction(()=>document.querySelector('#mirror-audio-note').textContent.includes('1 帧'));
    dropLong=true;
    for(let i=0;i<2;i++)await fixture.send('audio-next');
    const until=Date.now()+2500;
    while(lostFrames<2 && Date.now()<until)await page.waitForTimeout(40);
    dropLong=false;
  }
  if(!replay)await fixture.send('audio-next');
  const initialHellos=hellos;
  if(listenStress){
    streaming=true;dropDirectories=3;
    if(replay){
      // Feed a saved ARM ADC/ADPCM capture at its native rate while the ARM instance
      // services live LCD/control traffic. Do not interleave partial replies.
      const capture=await readFile(process.env.K10_CAPTURE);
      const width=capture[2]+8;
      assert.equal(width,shortOnly?177:241);
      assert.equal(capture.length%width,0);
      await page.evaluate(bytes=>{
        const signal=Uint8Array.from(bytes),width=signal[2]+8;
        window.waitCapture=new Promise(resolve=>{
          let at=0;
          const timer=setInterval(()=>{
            if(window.controlTail)return;
            const frame=signal.subarray(at,at+width);
            for(let n=0;n<frame.length;n+=20)window.queueRadio(frame.subarray(n,n+20));
            at+=width;
            if(at===signal.length){clearInterval(timer);resolve();}
          },width===241?70:40);
        });
      },[...capture]);
      await page.evaluate(()=>window.waitCapture);
      packets=capture.length/width;
    }else{
      // Unicorn may take longer than the on-air 40 ms. Wait for each
      // generated frame to keep the serial input queue bounded.
      for(let i=0;i<175;i++){
        const at=Date.now(),before=packets;
        await fixture.send('audio-next');
        while(packets===before && Date.now()-at<2000 && !stopCount)await page.waitForTimeout(5);
        if(stopCount)break;
        assert(packets>before,'ARM frame did not arrive');
        if(Date.now()-at<40)await page.waitForTimeout(40-(Date.now()-at));
      }
    }
    // BLE reserves the link for active RX. After carrier quiet, allow
    // three unanswered directory reads, then require a new successful one.
    if(!serial)assert(dropDirectories>0,'screen traffic competed with continuous RX');
    const deadline=Date.now()+12500;
    while(!screenRecovered && Date.now()<deadline)await page.waitForTimeout(100);
    streaming=false;
    assert(screenRecovered,'LCD did not recover after RX');
    const note=await page.textContent('#mirror-audio-note');
    console.log('monitor',note);
    assert.match(note,/缺失 0/);
    assert(Number(note.match(/(\d+) 帧/)[1])>=packets-10);
    const diagnostics=await page.textContent('#diagnostics');
    console.log({packets,hellos,initialHellos,startCount,stopCount,dropDirectories});
    assert.equal(stopCount,0,'screen timeout stopped active listening');
    assert.equal(hellos,initialHellos,'listening caused a reconnect');
    assert.equal(startCount,shortOnly?2:1,'duplicate start');
    assert(packets>=170);
    assert(!diagnostics.includes('正在重连'));
    assert.equal(dropDirectories,0);
    assert(await page.isChecked('#phone-audio'));
  }
  await page.waitForFunction(()=>document.querySelector('#mirror-audio-note').textContent.includes('正在收听'));
  if(bleLoss){
    await page.waitForFunction(()=>document.querySelector('#mirror-audio-note').textContent.includes('缺失 2'));
    assert.equal(lostFrames,2);
    assert.equal(stopCount,0);
    console.log('two truncated notifications survived');
  }
  if(!stopLoss && !noStopAck)await fixture.send('audio-close');
  if(listenStress){
    await page.waitForFunction(n=>document.querySelector('#mirror-audio-note').textContent.includes(n+' 帧'),packets);
    console.log('final audio counts',await page.textContent('#mirror-audio-note'));
  }
  if(stopLoss)loseNextStop=true;
  if(flags.includes('--reconnect-listen')){
    await fixture.send('disconnect');
    await page.evaluate(()=>window.dropGatt());
    await page.waitForFunction(()=>document.querySelector('#diagnostics').textContent.includes('正在重连'));
    await fixture.send('reconnect');
    await page.waitForFunction(()=>document.querySelector('#mirror-audio-note').textContent.includes('等待信号'),null,{timeout:15000});
    assert.equal(startCount,2);
    await fixture.send('audio-short');
    assert.equal(hellos,initialHellos+1);
    assert(await page.isChecked('#phone-audio'));
    await fixture.send('audio-open');await fixture.send('phone-muted');await fixture.send('audio-next');
    await page.waitForFunction(()=>document.querySelector('#mirror-audio-note').textContent.includes('正在收听'));
    await fixture.send('audio-close');
    console.log('real disconnect reconnected and recovered mirror audio');
  }
  if(dropProbe){
    pendingDropProbe=true;
    await page.waitForTimeout(7600);
    assert.equal(missedChecks,1);
    assert(await page.isChecked('#phone-audio'));
    assert.equal(stopCount,0);
    console.log('idle probe lost, still connected');
  }
  if(noStopAck){
    // Withhold incoming notifications, including every ACK for STOP.
    // The firmware must still regain its speaker through lease expiry.
    blackhole=true;
    discardStops=10;
    await page.uncheck('#phone-audio');
    await page.waitForTimeout(3600);
    assert.equal(await page.getAttribute('body','data-link'),'on');
    const last=writes;
    await fixture.send('expire-monitor');
    await page.waitForTimeout(2600);
    assert.equal(writes,last,'sent a lease renewal during mute recovery');
    blackhole=false;discardStops=0;
    await page.waitForSelector('#phone-audio:enabled',{timeout:11000});
    assert.equal(hellos,initialHellos);
    assert(!await page.isChecked('#phone-audio'));
    await fixture.send('speaker-restored');
    await fixture.send('audio-close');
    console.log('all STOP commands and replies lost: speaker restored without closing GATT');
  }else{
    if(lostStop)dropStop=true;
    if(flags.includes('--write-failure'))await page.evaluate(()=>{window.failStop=true});
    await page.uncheck('#phone-audio');
    await page.waitForSelector('#phone-audio:enabled',{timeout:12000});
    assert.equal(await page.getAttribute('body','data-link'),'on');
    assert.equal(hellos,initialHellos+(flags.includes('--reconnect-listen')?1:0));
    if(stopLoss){
      assert(stopCount>=2);
      await fixture.send('speaker-restored');await fixture.send('audio-close');
    }
    await fixture.send('phone-stopped');
    if(lostStop){assert.equal(droppedStop,1);assert.equal(hellos,initialHellos);assert.equal(stopCount,1);}
    if(lostStart)assert(!dropStart);
    if(listenStress||lostStop||lostStart)assert(!await page.isChecked('#phone-audio'));
  }
  console.log('phone audio and radio mute OK');
  const before=await page.locator('#screen').evaluate(c=>c.toDataURL());
  await page.click('#keypad [data-key="2"]');
  await page.waitForTimeout(320);await fixture.send('wait-key');
  await page.waitForFunction(b=>document.querySelector('#screen').toDataURL()!==b,before);
  await page.click('#keypad [data-key="14"]');
  await page.waitForTimeout(320);await fixture.send('wait-side');
  await page.waitForTimeout(650);
  await page.click('#pause');
  assert.equal(await page.locator('#pause').textContent(),'继续');
  await page.click('#one');
  await page.click('#pause');
  const file=page.waitForEvent('download');
  await page.click('#save-screen');
  assert.match((await file).suggestedFilename(),/png$/);
  console.log('LCD, battery, MENU, EXIT, pause, snapshot and PNG OK');
  await page.click('[data-page="radio"]');
  await page.waitForTimeout(800);
  await fixture.send('settle');
  await page.waitForFunction(()=>document.querySelector('#vfo-a').textContent.includes('435.000'));
  if(flags.includes('--features')){
    await page.click('#shortwave-panel summary');
    await page.waitForFunction(()=>document.querySelector('#sw-note').textContent.includes('就绪'),null,{timeout:6000});
    for(const [id,expected] of [['sw-am','AM 7.100'],['sw-usb','USB 14.270']]){
      await page.click('#'+id);
      await page.click('#sw-form [type=submit]');
      await page.waitForFunction(t=>document.querySelector('#sw-note').textContent.includes(t),expected,{timeout:9500});
    }
    await page.click('#sw-close');
    await page.waitForFunction(()=>document.querySelector('#sw-note').textContent.includes('就绪'));
    await page.click('[data-page="map"]');
    await page.selectOption('#map-source','osm');
    await page.selectOption('#map-source','amap');
    await page.click('#rf-pane summary');
    await page.waitForFunction(()=>document.querySelector('#rf-status').textContent.includes('N0TEST-7'),null,{timeout:7000});
    await page.fill('#rf-to','N1ABC');
    await page.fill('#rf-text','测试');
    assert.equal(await page.textContent('#rf-bytes'),'6');
    let confirmed=false;
    page.once('dialog',dialog=>{confirmed=dialog.message().includes('N1ABC');return dialog.dismiss()});
    await page.click('#rf-send');
    await page.waitForTimeout(1200);
    assert(confirmed,await page.textContent('#rf-status'));
    await page.click('#tnc-pane summary');
    await page.fill('#network-call','N0TEST-7');
    await page.fill('#network-pass','12345');
    await page.check('#network-save');
    await page.fill('#network-host','wss://example.invalid/');
    assert.equal(await page.inputValue('#network-pass'),'');
    await page.fill('#network-host','wss://ametx.com:8888/');
    assert.equal(await page.inputValue('#network-pass'),'12345');
    await page.uncheck('#network-save');
    page.once('dialog',dialog=>dialog.accept());
    await page.check('#rf-full');
    await page.uncheck('#rf-full');
    await page.click('.radio-nav [data-page="mirror"]');
    await page.click('[data-page="radio"]');
    console.log('Si4732 AM/USB/exit, map sources, APRS config, SMS cancel, TNC settings OK');
  }
  if(silentNotify){
    const starts=startCount, stops=stopCount;
    dropStatus=true;
    await page.click('#refresh-live');
    await page.waitForFunction(()=>document.querySelector('#diagnostics').textContent.includes('频率回读正常'));
    assert.match(await page.textContent('#diagnostics'),/频率回读正常.*FFF3 收到 17 B/);
    assert.equal(await page.evaluate(()=>window.subscriptions),2);
    dropStatus=false;
    await page.waitForFunction(()=>document.querySelector('#live-note').textContent.includes('实时状态已恢复'));
    await page.evaluate(()=>{window.silent=true;});
    await page.click('#refresh-live');
    await page.waitForFunction(()=>window.subscriptions===3 &&
      document.querySelector('#diagnostics').textContent.split('FFF3 已恢复').length===3);
    assert.equal(await page.evaluate(()=>window.unsubscribeCount),2);
    assert.equal(hellos,initialHellos);
    assert.equal(startCount,starts);
    assert.equal(stopCount,stops);
    assert.equal(await page.getAttribute('body','data-link'),'on');
    console.log('short frequency reply preserved GATT, silent FFF3 recovered in place without replaying audio OK');
  }
  if(flags.includes('--silent-start')){
    const before=startCount;
    blockedAudioAcks=2;
    await page.click('#audio-power');
    await page.waitForSelector('#audio-power:enabled');
    assert.match(await page.textContent('#audio-power'),/关闭接收音频/);
    assert.match(await page.textContent('#diagnostics'),/实时状态已确认收音开启/);
    assert.equal(startCount,before+1);
    await fixture.send('audio-open');
    await fixture.send('audio-next');
    await page.waitForFunction(()=>document.querySelector('#audio-counts').textContent.includes('正在接收'));
    await page.evaluate(()=>{window.silent=true;});
    await page.click('#audio-power');
    await page.waitForSelector('#audio-power:enabled');
    assert.match(await page.textContent('#audio-power'),/开启接收音频/);
    await fixture.send('phone-stopped');
    await fixture.send('audio-close');
    assert.equal(await page.evaluate(()=>window.subscriptions),2);
    assert.equal(hellos,initialHellos);
    console.log('both audio ACKs missing at start, silent FFF3 at stop, no duplicate START or reconnect OK');
  }
  if(flags.includes('--stale-gatt')){
    const before=startCount, stops=stopCount;
    await page.evaluate(hung=>{window.silent=true;window.staySilent=true;window.hangSubscription=hung;},flags.includes('--hang-cccd'));
    await page.click('#refresh-live');
    await page.waitForFunction(()=>document.querySelector('#diagnostics').textContent.includes('正在重连'));
    await page.evaluate(()=>{window.staySilent=false;});
    await fixture.send('disconnect');await fixture.send('reconnect');
    await page.waitForFunction(()=>document.querySelector('#vfo-a').textContent.includes('435.000') &&
      document.body.dataset.link==='on' && document.querySelector('#live-note').textContent.includes('工作台固件已连接'));
    assert.equal(hellos,initialHellos+1);
    assert.equal(startCount,before);
    assert.equal(stopCount,stops);
    assert.equal(await page.evaluate(()=>window.subscriptions),3);
    console.log('unrecoverable session reconnected once, no controls replayed');
  }
  if(flags.includes('--live-short')){
    assert.equal(longRequests,1);
    await page.click('#audio-power');await page.waitForSelector('#audio-power:enabled');
    await fixture.send('audio-open');await fixture.send('audio-compact');
    dropLong=true;
    for(let n=0;n<6;n++)await fixture.send('audio-next');
    const until=Date.now()+12000;
    while(!shortRequests && Date.now()<until)await page.waitForTimeout(100);
    assert.equal(shortRequests,1);assert.equal(lostFrames,6);
    await fixture.send('audio-short');await fixture.send('audio-next');
    await page.waitForFunction(()=>document.querySelector('#audio-counts').textContent.includes('177 B'));
    await page.click('#audio-power');await page.waitForSelector('#audio-power:enabled');
    await fixture.send('phone-stopped');await fixture.send('audio-close');
    assert.equal(hellos,initialHellos);
    console.log('real-time 241 B to 177 B and stop OK');
  }
  if(liveLoss){
    for(const fault of ['lost-command','lost-responses','write-failure','normal']){
      await page.click('#audio-power');
      await page.waitForSelector('#audio-power:enabled');
      assert.match(await page.textContent('#audio-power'),/关闭接收音频/);
      await fixture.send('audio-open');
      for(let n=0;n<4;n++)await fixture.send('audio-next');
      await page.waitForFunction(()=>document.querySelector('#audio-counts').textContent.includes('正在接收'));
      if(fault==='lost-command')loseNextStop=true;
      if(fault==='write-failure')await page.evaluate(()=>{window.failStop=true});
      if(fault==='lost-responses')blockedAudioAcks=6;
      await page.click('#audio-power');
      await page.waitForFunction(()=>document.querySelector('#audio-power').textContent.includes('开启接收音频') &&
        !document.querySelector('#audio-power').disabled,null,{timeout:11000});
      blockedAudioAcks=0;
      await fixture.send('phone-stopped');await fixture.send('audio-close');
      assert.equal(await page.getAttribute('body','data-link'),'on');
      assert.equal(hellos,initialHellos);
      console.log('stopped live RX',fault,'and GATT stayed up');
    }
  }
  if (!serial && flags.includes('--offline-pass')) {
    await fixture.send('pass-on');
    await page.click('#refresh-live');
    await page.waitForFunction(()=>document.querySelector('#tune-frequency').disabled);
    for(const id of ['audio-power','receive-sstv','vfo-a','vfo-b','tune-side'])
      assert(await page.isDisabled('#'+id),id);
    assert(await page.isDisabled('#tune-form [type=submit]'));
    await fixture.send('pass-off');
    await page.click('#refresh-live');
    await page.waitForFunction(()=>!document.querySelector('#tune-frequency').disabled);
    assert(await page.isEnabled('#audio-power'));
    console.log('Offline task protected, controls restored after stop OK');
  }
  await page.selectOption('#tune-side','1');
  await page.fill('#tune-frequency','145.52500');
  await page.click('#tune-form [type=submit]');
  await page.waitForFunction(()=>document.querySelector('#vfo-b').textContent.includes('145.525'));
  if (flags.includes('--tune-loss')) {
    assert.equal(dropTune,false);
    assert.equal(tunes,1);
    await page.evaluate(()=>{for(let i=0;i<8;i++)document.querySelector('[data-step="1"]').click()});
    await page.waitForFunction(()=>document.querySelector('#vfo-b').textContent.includes('145.625'));
    assert.equal(tunes,3);
    console.log('Lost Tune ACK recovered by readback, eight steps coalesced to two writes OK');
  }
  await page.click('#restore-tune');
  await page.waitForFunction(()=>document.querySelector('#vfo-b').textContent.includes('145.375'));
  if (flags.includes('--doppler')) {
    // Start from a live stream, so an FM pass must actually turn the
    // radio's audio path off rather than simply blanking the player.
    await page.evaluate(()=>document.querySelector('#audio-power').click());
    await page.waitForFunction(()=>document.querySelector('#audio-power').textContent.includes('关闭接收音频') &&
      !document.querySelector('#audio-power').disabled);
    const beforeFm = startCount;
    const {elements, pass} = await import('./pass-fixture.mjs');
    await page.click('[data-page="satellite"]');
    await page.selectOption('#sat-select','1');
    await page.fill('#sat-lat','31.2');
    await page.fill('#sat-lon','121.5');
    await page.setInputFiles('#sat-orbit-file',{
      name:'orbit.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify([elements]))
    });
    await page.waitForFunction(()=>document.querySelector('#sat-note').textContent.includes('已导入'));
    await page.evaluate(t=>{window.realNow=Date.now; Date.now=()=>t;},pass.rise+120000);
    await page.click('#sat-form [type=submit]');
    await page.click('#sat-track:enabled');
    await page.waitForFunction(()=>document.querySelector('#sat-note').textContent.includes('跟踪接收'));
    const first=await page.textContent('#sat-note');
    await fixture.send('phone-stopped');
    assert(await page.isDisabled('#audio-power'));
    assert(await page.isDisabled('#receive-sstv'));
    await page.click('.radio-nav [data-page="mirror"]');
    await page.waitForFunction(()=>document.body.dataset.page==='radio');
    refreshOnTune = !serial;
    await page.evaluate(t=>{Date.now=()=>t;},pass.set-90000);
    await page.waitForFunction(old=>document.querySelector('#sat-note').textContent!==old &&
      document.querySelector('#sat-note').textContent.includes('跟踪接收'),first);
    assert.equal(refreshOnTune, false);
    await fixture.send('phone-stopped');
    assert.equal(startCount,beforeFm);
    console.log('FM pass stopped the old stream and kept radio audio upload off');
    const second = await page.textContent('#sat-note');
    assert.equal(await page.inputValue('#tune-frequency'), second.match(/[0-9]+[.][0-9]+/)[0]);
    assert.equal(await page.textContent('#sat-track'),'停止跟踪');
    await page.click('[data-page="satellite"]');
    await page.click('#sat-track');
    await page.evaluate(()=>{Date.now=window.realNow;});
    await page.click('.radio-nav [data-page="mirror"]');
    await page.click('.subnav [data-page="radio"]');
    await page.waitForFunction(()=>document.querySelector('#vfo-b').textContent.includes('145.375'));
    assert(await page.isEnabled('#audio-power'));
    assert(await page.isEnabled('#receive-sstv'));
    console.log('Satellite to radio, second Doppler target and explicit restore OK');
  }
  await page.click('.subnav [data-page="media"]');
  await page.click('#receive-sstv');
  await page.waitForFunction(()=>document.querySelector('#receive-sstv').textContent.includes('停止接收')&&!document.querySelector('#receive-sstv').disabled);
  await fixture.send('audio-open');
  for(let n=0;n<15;n++){await fixture.send('audio-next');await page.waitForTimeout(41)}
  await fixture.send('audio-close');
  await page.waitForFunction(()=>document.querySelector('#receive-note').textContent.includes('15 帧'));
  delaySstvStop=serial && flags.includes('--slow-sstv-stop');
  if(delaySstvStop)await page.evaluate(()=>{
    const status=document.querySelector('#channel-status');
    new MutationObserver(()=>{if(status.textContent.includes('正在等待手台关闭收音'))window.waitedForStop=true;})
      .observe(status,{childList:true});
  });
  await page.click('#receive-sstv');
  await page.waitForSelector('#recordings li audio');
  console.log('B VFO retune, restore, radio RX, WAV and SSTV start/stop OK');
  await page.click('[data-page="channels"]');
  await page.fill('#count','2');
  await page.click('#read-channels');
  if(serial && flags.includes('--slow-sstv-stop')){
    await page.waitForFunction(()=>window.waitedForStop,null,{timeout:3000});
    assert(delayedStop);
    console.log('Waiting for delayed SSTV OFF before reading channels OK');
  }
  await page.waitForSelector('#channel-rows tr button');
  await page.locator('#channel-rows tr button').first().click();
  await page.fill('#edit-name','八字中文频道测试');
  await page.click('#edit-save');
  await page.waitForFunction(()=>document.querySelector('#channel-rows').textContent.includes('八字中文频道测试'));
  console.log('16-byte name write and readback OK');
  await page.click('[data-page="settings"]');
  await page.click('#settings-read');
  await page.waitForSelector('#settings-fields:enabled');
  await page.click('#disconnect');
  await page.waitForFunction(()=>document.body.dataset.link==='off');
  assert.deepEqual(faults,[]);
  console.log(webusb?'WebUSB':serial?'Web Serial':'Web Bluetooth',variant,'OK');
} catch(e){
  console.error(faults, await page.evaluate(()=>['radio-status','live-note','screen-note','channel-status','edit-status','settings-note','diagnostics'].map(i=>document.getElementById(i)?.textContent)));
  throw e;
}finally{
  clearInterval(clock);retired=true;await fixture.close();await play;await browser.close();server.close();
}
