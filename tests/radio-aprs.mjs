// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';
import {armBle} from './arm-ble.mjs';
import {RadioSession} from '../docs/protocol/radio.mjs';
import {config,payload,sms} from '../docs/core/rf.mjs';
const [python,archive]=process.argv.slice(2);
for(const variant of ['main','mainDirect'])for(const serial of [false,true]){
  const board=armBle(python,archive,variant,{panel:true,serial,mtu:serial?64:20});
  if(serial)Object.assign(board.transport,{kind:'usb',protocolProfile:{wireMode:'xor',responseChecksum:'placeholder'}});
  const session=new RadioSession(board.transport);
  try{
    await session.identify();
    await session.detectLive();
    const cfg=config(await session.read(0x1e000,104));
    const raw=sms(cfg,'N1ABC','测试','15'),data=payload(raw);
    await board.send('settle');
    await assert.rejects(session.sendAprs(raw,()=>false),/状态已变化/);
    await session.sendAprs(raw,()=>true);
    await board.send('tx-check '+Buffer.from(data.slice(4,4+data[0])).toString('hex'));
    assert.equal((await session.liveStatus()).sides[0].rx,435000000);
    console.log(variant,serial?'USB':'BLE','0x02dd → TX input incl. FCS → 0x02de → live status OK');
  }finally{session.close();await board.close()}
}
const board=armBle(python,archive,'main',{panel:true,noSi:true});
const session=new RadioSession(board.transport);
try{
  await session.identify();await session.detectLive();
  const missing=await session.shortwave('query');
  assert(missing.available && !missing.present && !missing.active);
  console.log('Si4732 not fitted: stock detection and negative query OK');
}finally{session.close();await board.close()}
