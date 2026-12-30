// SPDX-License-Identifier: MIT
// Drive the browser UI through WebUSB with a simulated bootloader and ARM CDC endpoints.
import {armBle} from './arm-ble.mjs';
import {readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createServer} from 'node:http';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {release,profiles} from '../docs/installer/release.mjs';
import {decodeFrame,encodeFrame,encodeMessage} from '../docs/installer/protocol/frame.mjs';
import {readModule} from '../docs/installer/client.mjs';
import {identify} from '../docs/installer/boot.mjs';

const root=fileURLToPath(new URL('../docs/installer/',import.meta.url));
const [python, archive]=process.argv.slice(2);
const {chromium}=process.env.K10_PLAYWRIGHT ? await import(pathToFileURL(process.env.K10_PLAYWRIGHT)) : await import('playwright');
const local=path=>readFile(resolve(root,path));
const sha=data=>createHash('sha256').update(data).digest('hex');
for(const [kind,profile] of Object.entries(profiles)){
  for(const res of [profile,profile.control,profile.aprsText,profile.flight,profile.detail,profile.routes,...profile.previousControls||[]]){
    if(res?.asset)assert.equal(sha(await local('resources/'+res.asset+'.bin')),res.asset);
  }
  if(!['main','main49'].includes(kind))continue;
  const {default:catalog}=await import(pathToFileURL(resolve(root,profile.prefix+'catalog.mjs')));
  for(const app of catalog) {
    const data=await local(profile.prefix+'examples/'+app.id+'.k10app');
    assert.equal(sha(data),app.sha);
    assert.equal(readModule(data).abi,profile.abi);
  }
  console.log(kind,catalog.length,'bundled apps verified');
}
const images=new Map();
for(const [key,info] of Object.entries(release)){
  if(key.startsWith('main')){
    const image=await identify(await local('firmware/'+info.cps+'.bin'));
    assert.equal(image.kind,key);
    images.set(key,image.raw);
  }
}
const server=createServer(async(req,res)=>{
  const path=resolve(root,'..','.'+new URL(req.url,'http://localhost').pathname);
  try {
    if(!path.startsWith(resolve(root,"..")+"/"))throw Error();
    const data=await local(path);
    res.writeHead(200,{'content-type':({'js':'application/javascript','mjs':'application/javascript','html':'text/html','css':'text/css',
      'svg':'image/svg+xml','png':'image/png'})[path.split('.').pop()]||'application/octet-stream'});
    res.end(data);
  } catch {res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const fixture=armBle(python,archive,'main',{panel:true,serial:true,legacy:true,mtu:64});
const browser=await chromium.launch({args:['--no-sandbox']});
try{
  const browserPage=await browser.newPage({viewport:{width:360,height:620},isMobile:true});
  const errors=[];
  browserPage.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  let session=0,opened=0,kind,blocks=0,token,rx,boot=false,linked=false;
  const reply=(cmd,data)=>Buffer.from(encodeFrame(encodeMessage(cmd,data),{wireMode:'xor',direction:'response'}));
  await browserPage.exposeFunction('link',(on)=>{linked=on;});
  await browserPage.exposeFunction('io',async(op,id,encoded)=>{
    if(op==='open'||op==='boot'){
      assert.equal(opened,0);opened=++session;
      boot=op==='boot';
      if(boot){
        blocks=0;
        const ready=Buffer.alloc(32);
        ready.write('8.01.10',16);
        rx=reply(0x2c0,ready);
      }
      return String(opened);
    }
    assert.equal(id,opened);
    if(op==='close'){opened=0;return null;}
    if(op==='read'){
      if (!boot)return Buffer.from(await fixture.transport.read()).toString('base64');
      assert(rx);const frame=rx;rx=null;return frame.toString('base64');
    }
    const data=Buffer.from(encoded,'base64');
    if(!boot){assert(data.length<=64);await fixture.transport.write(data);return null;}
    const {command,payload}=decodeFrame(data,{wireMode:'xor'});
    if(command===0x2d8){assert.equal(payload.length,16);return null;}
    assert.equal(command,0x2c1);
    const msg=Buffer.from(payload);
    if(!blocks)token=msg.readUInt32LE();
    assert.equal(msg.readUInt32LE(),token);assert.equal(msg.readUInt16LE(4),blocks);
    assert.equal(msg.readUInt16LE(6),479);
    assert.deepEqual(msg.subarray(12),Buffer.from(images.get(kind).slice(blocks*256,(blocks+1)*256)));
    const ack=Buffer.alloc(8);msg.copy(ack,0,0,6);
    rx=reply(0x2c2,ack);blocks++;
    return null;
  });
  await browserPage.addInitScript(()=>{
    Object.defineProperty(navigator,'serial',{value:undefined});
    let id=0,packet=[];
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

      async transferOut(ep,data){
        check(ep===2 && data.length<=64);
        packet.push(...data);
        if(data.length<64 || document.body.dataset.tab==='slots'){
          await window.io('write',id,btoa(String.fromCharCode(...packet)));packet=[];
        }
        return {status:'ok',bytesWritten:data.length};
      },
      async transferIn(ep,len){
        check(ep===1 && len===64);
        const encoded=await window.io('read',id);
        return {status:'ok',data:new DataView(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)).buffer)};
      },
      async close(){await window.io('close',id);this.opened=false;}
    };
    usb.requestDevice=async()=>{
      id=Number(await window.io(document.body.dataset.tab==='fw'?'boot':'open'));
      packet=[];return device;
    };
    Object.defineProperty(navigator,'usb',{value:usb});
  });
  browserPage.setDefaultTimeout(30000);
  await browserPage.goto('http://127.0.0.1:'+server.address().port+'/index.html#fw');
  const page=await (await browserPage.waitForSelector('#installer')).contentFrame();
  await page.waitForFunction(()=>!!window.showTab);
  const tab=section=>browserPage.click('.radio-nav [data-page="'+section+'"]');
  for(kind of images.keys()){
    await page.selectOption('#fw-version',kind);
    await page.click('#fw-main');
    await page.waitForFunction(()=>document.querySelector('#fw-state').textContent.includes('校验通过'));
    assert(await page.locator('#flasher').evaluate(e=>e.clientHeight>100 && e.scrollWidth<=e.clientWidth+1));
    await page.check('#fw-confirm');
    await page.click('#fw-write');
    await page.waitForFunction(()=>document.querySelector('#fw-write').hidden);
    assert.equal(blocks,479);
    await page.click('#fw-close');
    console.log(kind,blocks,'verified upgrade blocks');
  }
  await tab('slots');
  await browserPage.click((await page.locator('.slot-list button').count())?'#disconnect':'#usb');
  // Protocols 20 and 21 add a 128-page resource. On an empty ARM
  // fixture every nonblank page also needs a write and a readback.
  // Bound the entire run while keeping the per-page stall check below.
  const deadline=Date.now()+420000;
  let lastStatus='',lastChange=Date.now();
  for(;;){
    assert(Date.now()<deadline,'Provisioning timed out: '+lastStatus);
    if(await page.locator('.slot-list button').count())break;
    if(await page.locator('#modal[open]').count())throw Error(await page.innerText('#details'));
    const status=await page.innerText('#status');
    if(lastStatus!==status){
      lastChange=Date.now();
      if(lastStatus.split(' · ')[0]!==status.split(' · ')[0])console.log(status);
      lastStatus=status;
    }
    assert(Date.now()-lastChange<20000,'Installer stalled: '+status);
    await page.waitForTimeout(1000);
  }
  assert.equal(await page.locator('.slot-list button').count(),16);
  assert(await browserPage.evaluate(()=>document.querySelector('#link').textContent.includes('USB')));
  assert.match(await page.innerText('#status'),/资源已就绪/);
  await page.fill('#search','gnsstest');
  await page.click('#cards button.more');
  assert.equal(await page.locator('.bp-tabs button').count(),9);
  await page.click('#buttons button');
  await page.getByRole('button',{name:'安装',exact:true}).click();
  await page.click('#buttons .primary');
  await page.waitForSelector('#transfer-close:visible');
  assert.equal(await page.innerText('#transfer-count'),'100%');
  await page.click('#transfer-close');
  await page.click('.slot-list .filled');
  await page.click('#cards .overwrite');
  await page.waitForSelector('#transfer-close:visible');
  assert.equal(await page.innerText('#transfer-count'),'100%');
  await page.click('#transfer-close');
  await page.click('#cards .danger');
  await page.click('#buttons .danger');
  await page.waitForFunction(()=>document.getElementById('status').textContent.includes('已删除'));
  assert.equal(await page.locator('.slot-list .filled').count(),0);
  assert.equal(await page.inputValue('#search'),'');
  assert.equal(await page.innerText('#filters .active'),'全部');
  assert(await page.locator('#cards button.more').count()>1);
  const original=opened;
  for(let pass=0;pass<3;pass++){
    await tab('mirror');
    await browserPage.waitForFunction(()=>document.querySelector('#keypad [data-key="2"]:enabled'),null,{timeout:20000});
    assert.equal(opened,original);
    await tab('slots');
    const started=Date.now();
    // The ARM fixture checks resources and all 16 slots again. Give that
    // scan the same wall-clock allowance as initial provisioning. A device
    // or protocol error must still fail immediately.
    await page.waitForSelector('.slot-list button, #modal[open]',{timeout:90000});
    assert.equal(await page.locator('#modal[open]').count(),0,await page.locator('#modal').textContent());
    assert.equal(opened,original);
    assert.equal(await page.locator('.slot-list button').count(),16);
    assert.match(await page.innerText('#status'),/资源已就绪/);
    console.log('Returning to slots in',Date.now()-started,'ms');
  }
  console.log('Slots → mirror → slots reused one USB handle');
  await browserPage.click((await page.locator('.slot-list button').count())?'#disconnect':'#usb');
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('已断开'));
  assert.equal(opened,0);
  assert.deepEqual(errors,[]);
  console.log('ARM CDC resource provisioning, 16 slots, preview, install, overwrite, delete, disconnect OK');
}finally{
  await fixture.close();
  await browser.close();
  server.close();
}
