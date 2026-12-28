// SPDX-License-Identifier: MIT
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {eligible,config,beacon,response,payload,sms} from '../docs/core/rf.mjs';
import {decodeReport} from '../docs/protocol/report.mjs';
import {decodeAprsPacket} from '../docs/core/aprs-frame.mjs';
import {project,unproject} from '../docs/core/coords.mjs';
const bytes=new Uint8Array(104);
bytes.set([44,1,7],12);bytes.set(Buffer.from('N0TEST'),40);
bytes.set(Buffer.from('APQSK8'),48);bytes.set(Buffer.from('WIDE1-1'),56);
const cfg=config(bytes),other={...cfg,call:'N1ABC'};
test('radio settings, position and UTF-8 SMS with valid FCS inside CPS',()=>{
  const raw=sms(cfg,'N1ABC','测试','15'),wire=payload(raw);
  assert.equal(wire.length,132);
  const packet=decodeAprsPacket(wire.slice(4,4+wire[0]),{fcs:true});
  assert.equal(packet.fcsStatus,'verified');
  assert.equal(packet.source.label,'N0TEST-7');
  assert.equal(decodeReport(raw).message,'测试{15');
  assert.throws(()=>sms(cfg,'N1ABC','长'.repeat(23)));
  assert.throws(()=>config(new Uint8Array(104)));
  assert.equal(decodeReport(beacon(cfg,{latitude:39.9,longitude:116.4})).info,'!3954.00N/11624.00E[');
});
test('ACK is addressed once, digipeating replaces only the next unused hop',()=>{
  const inFrame=decodeReport(sms(other,cfg.call,'测试','15'));
  const ack=decodeReport(response(cfg,inFrame));
  assert.equal(ack.to,other.call);assert.equal(ack.message,'ack15');
  assert.equal(response({...cfg,autoReply:1},inFrame),undefined);
  assert.equal(response(cfg,ack),undefined);
  const packet=decodeReport(sms(other,'N1A','test'));
  const repeat=decodeReport(response(cfg,packet));
  assert.equal(repeat.path[0].label,cfg.call);assert(repeat.path[0].commandOrRepeated);
  assert.equal(response(cfg,repeat),undefined);
  for(const bad of ['TCPIP','NOGATE','RFONLY','TCPXX']){
    assert(!eligible(decodeReport(sms({...other,hops:[bad]},cfg.call,'test'))));
  }
  assert(!eligible({type:'aprs',source:'A',info:'replayed'}));
});
test('domestic map display never changes the original GPS fix',()=>{
  const p=[39.9,116.4],converted=project(p),orig=unproject(converted);
  assert(Math.abs(converted[1]-116.4062)<0.0002);
  assert(Math.abs(orig[0]-p[0])<1e-7 && Math.abs(orig[1]-p[1])<1e-7);
  assert.deepEqual(project(p,false),p);
  assert.deepEqual(project([51,0]),[51,0]);
});
test('WSS forwards only after verification for this login and stops immediately',async()=>{
  const events=new EventTarget();
  globalThis.addEventListener=events.addEventListener.bind(events);
  globalThis.dispatchEvent=events.dispatchEvent.bind(events);
  const sent=[];
  let socket;
  globalThis.WebSocket=class {
    constructor(){socket=this;this.readyState=1}
    send(text){sent.push(text)}
    close(){this.readyState=3;this.onclose?.()}
  };
  const {MobileBluetooth,uplink}=await import('../docs/protocol/mobile.mjs');
  const report=decodeReport(sms(other,'N1ABC','测试'));
  const opts={action:'aprs-connect',host:'wss://example.invalid/',call:'N0TEST-7',pass:'1234',gate:true,radius:10,lat:31,lon:116};
  MobileBluetooth.post(opts);
  try{
    socket.onopen();
    assert.match(sent[0],/^user N0TEST-7 pass 1234 /);
    assert(!uplink(report));
    socket.onmessage({data:'# logresp N0TEST-7 unverified, server local'});
    assert(!uplink(report));
    socket.onmessage({data:'# logresp N1ABC verified, server local'});
    assert(!uplink(report));
    socket.onmessage({data:'# logresp N0TEST-7 verified, server local'});
    assert(uplink(report));
    assert.match(sent[1],/^N1ABC>APQSK8,WIDE1-1,qAO,N0TEST-7::N1ABC    :测试\r\n$/);
    assert(!uplink({...report,info:'test\nmultiline'}));
    MobileBluetooth.post({action:'aprs-close'});
    assert(!uplink(report));
  }finally{MobileBluetooth.post({action:'aprs-close'})}
});
