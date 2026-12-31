// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeFrame,encodeMessage,FrameStreamParser} from '../docs/protocol/frame.mjs';
const profile={direction:'response',wireMode:'plain',responseChecksum:'crc16-x25'};
const frame=(cmd,body)=>encodeFrame(encodeMessage(cmd,body),profile);
import {BrowserAudioSink,RadioAudio} from '../docs/core/audio.mjs';
for(const payload of [165,229]){
const audio=frame(0x07e6,new Uint8Array(payload).fill(17));
for(const [page,length,version] of [[8,20,2],[0,132,1],[6,36,3]]){
  test(audio.length+' B recover LCD response length '+length+' after a truncated ADPCM notification',()=>{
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
for(const [id,len] of [[0x07e1,12],[0x07b1,96],[0x07db,8],[0x07d1,2],[0x07d3,2],[0x07b5,2]]){
  test(audio.length+' B recovers audio/status ACK '+id.toString(16),()=>{
    const ack=frame(id,new Uint8Array(len));
    for(let cut=1;cut<audio.length;cut++){
      const parser=new FrameStreamParser(profile);
      parser.push(audio.slice(0,cut));
      assert.equal(parser.push(ack)[0]?.command,id,'cut '+cut);
    }
  });
}
}
for(const [id,len] of [[0x07b1,96],[0x07d9,132],[0x07d9,36],[0x07d9,20]]){
  test('expired '+(len+12)+' B reply cannot delay the following short control ACK',()=>{
    const data=frame(id,new Uint8Array(len));
    for(const [cmd,size] of [[0x07db,8],[0x07e1,12],[0x07b1,96]]){
      const ack=frame(cmd,new Uint8Array(size));
      for(let cut=1;cut<data.length;cut++){
        const parser=new FrameStreamParser(profile);
        parser.push(data.slice(0,cut));
        parser.expireReply(id);
        assert.equal(parser.push(ack)[0]?.command,cmd,'cut '+cut);
      }
    }
  });
}
test('a timed-out read preserves independent audio in flight and valid pixel data',()=>{
  for(const [cmd,n] of [[0x07e6,229],[0x07d9,132]]){
    const parser=new FrameStreamParser(profile);
    const data=new Uint8Array(n);
    if(cmd===0x07d9)data.set(frame(0x07e1,new Uint8Array(12)),16);
    const packet=frame(cmd,data);
    assert.deepEqual(parser.push(packet.slice(0,56)),[]);
    parser.expireReply(0x07b1);
    assert.equal(parser.push(packet.slice(56))[0]?.command,cmd);
  }
});
test('a broken LCD checksum cannot interrupt a valid audio frame',()=>{
  const nested=frame(0x07d9,new Uint8Array(20));
  nested[11]=2;
  const body=new Uint8Array(165);body.set(nested,24);
  const parser=new FrameStreamParser(profile);
  const frames=parser.push(frame(0x07e6,body));
  assert.deepEqual(frames.map(x=>x.command),[0x07e6]);
});

test('gaps and squelch close preserve buffered samples, explicit stop clears playback',()=>{
  const sink=new BrowserAudioSink();
  let stopped=0;
  sink.context={state:'running',currentTime:1,
    createBuffer:(_,length)=>({getChannelData:()=>new Float32Array(length)}),
    createBufferSource:()=>({connect(){},start(){},stop(){stopped++}})};
  const rx=new RadioAudio({sink});
  rx.start();
  for(const sequence of [0,1,4]){
    const body=new Uint8Array(229);
    body[0]=sequence;
    rx.feed(0x07e6,body);
  }
  rx.feed(0x07e2,new Uint8Array(12));
  assert.equal(rx.lost,2);
  assert.equal(stopped,0);
  rx.stop();
  assert.equal(stopped,3);
});
