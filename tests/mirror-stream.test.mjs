// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeFrame,encodeMessage,FrameStreamParser} from '../docs/protocol/frame.mjs';
const profile={direction:'response',wireMode:'plain',responseChecksum:'crc16-x25'};
const frame=(cmd,body)=>encodeFrame(encodeMessage(cmd,body),profile);
const audio=frame(0x07e6,new Uint8Array(165).fill(17));
for(const [page,length,version] of [[8,20,2],[0,132,1],[6,36,3]]){
  test('recover LCD response length '+length+' after a truncated ADPCM notification',()=>{
    const data=new Uint8Array(length);
    data.set([193,page,0,version]);
    const panel=frame(0x07d9,data);
    for(let cut=1;cut<audio.length;cut++){
      const parser=new FrameStreamParser(profile);
      const received=[];
      for(const part of [audio.slice(0,cut),panel,audio]){
        for(let i=0;i<part.length;i+=20)received.push(...parser.push(part.slice(i,i+20)));
        if(part===panel)assert.equal(received[0]?.command,0x07d9,'cut '+cut);
      }
      assert.deepEqual(received.map(x=>x.command),[0x07d9,0x07e6]);
      assert.deepEqual(received[0].payload,data);
    }
  });
}
test('a broken LCD checksum cannot interrupt a valid audio frame',()=>{
  const nested=frame(0x07d9,new Uint8Array(20));
  nested[11]=2;
  const body=new Uint8Array(165);body.set(nested,24);
  const parser=new FrameStreamParser(profile);
  const frames=parser.push(frame(0x07e6,body));
  assert.deepEqual(frames.map(x=>x.command),[0x07e6]);
});
