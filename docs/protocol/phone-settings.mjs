// SPDX-License-Identifier: MIT
import {buildWrite, buildHello, COMMAND, parseHelloReply, parseWriteReply} from './frame.mjs';
import {view, visibleText, encodeText} from '../core/encoding.mjs';
import {decodeReport} from './report.mjs';

const SETTINGS=0x13000, SIZE=0x128;
const toggles={dual:12,beep:16,tail:27,gps:39};
const labels={first:0xf8,second:0x108};
const match=(a,b)=>a.length===b.length && a.every((v,i)=>v===b[i]);

export function general(raw) {
  if(raw.length!==SIZE) throw Error('设置数据不完整');
  const values={};
  for(const [key,at] of Object.entries(toggles)) values[key]=raw[at]===1 || (key==='dual' && raw[at]===2);
  for(const [key,at] of Object.entries(labels)) values[key]=visibleText(raw.subarray(at,at+16));
  return values;
}

export function settingsEdits(raw,values) {
  const before=general(raw), changes=[];
  for(const [key,at] of Object.entries(toggles)) {
    if (typeof values[key]!=='boolean') throw Error('设置选项不完整');
    if (values[key]!==before[key]) changes.push([at,Uint8Array.of(Number(values[key]))]);
  }
  for(const [key,at] of Object.entries(labels)) {
    if(values[key]===before[key]) continue;
    if (/[\x00-\x1f\x7f]/.test(values[key])) throw Error('开机文字中含有控制字符');
    try {changes.push([at,encodeText(values[key],16)]);}
    catch {throw Error('开机文字每行最多 16 字节，限 GB2312 中文或英文数字');}
  }
  return changes;
}

async function readArea(session,at,length,progress=()=>{}) {
  const result=new Uint8Array(length);
  for(let i=0;i<length;i+=128) {
    const n=Math.min(length-i,128);
    result.set(await session.readRecord(at+i,n),i);
    progress(i+n,length);
  }
  return result;
}

export function readSettings(session) {
  session.unlocked();
  return session.run(()=>readArea(session,SETTINGS,SIZE));
}

export function saveSettings(session,baseline,values) {
  session.unlocked();
  const changes=settingsEdits(baseline,values);
  return session.run(async()=>{
    if(!match(await readArea(session,SETTINGS,SIZE),baseline)) throw Error('手台设置已改变，请重新读取');
    const next=baseline.slice();
    for(const [at,bytes] of changes) {
      const address=SETTINGS+at;
      const ack=await session.exchange(buildWrite(address,bytes,session.sessionId,session.profile),COMMAND.WRITE_REPLY,
        body=>body.length===4 && view(body).getUint32(0,true)===address);
      parseWriteReply(ack,address);
      if(!match(bytes,await session.readRecord(address,bytes.length))) throw Error('设置回读不一致，请重新读取');
      next.set(bytes,at);
    }
    return next;
  });
}

export function calibration(session,progress) {
  session.unlocked();
  return session.run(()=>readArea(session,0x20000,4096,progress));
}

export function history(session,progress) {
  session.unlocked();
  return session.run(async()=>{
    const logs=await readArea(session,0x26000,16384,progress), fields=view(logs), packets=[];
    for(let i=0;i<logs.length;i+=256) {
      const seq=fields.getUint32(i,true), utc=fields.getUint32(i+4,true);
      if(seq===0xffffffff) continue;
      let end=i+40;
      while(end<i+256 && logs[end]) end++;
      const entry=decodeReport(logs.subarray(i+24,end));
      if(entry) packets.push({...entry,seq,at:utc===0xffffffff?null:utc*1000,origin:'机身'});
    }
    return packets.sort((a,b)=>a.seq-b.seq);
  });
}

export async function syncTime(session,fix) {
  session.unlocked();
  const hello=buildHello(session.sessionId,Math.floor(Date.now()/1000),session.profile);
  if(fix) {
    const {lat,lon,alt}=fix;
    if(!(Math.abs(lat)<=90 && Math.abs(lon)<=180)) throw Error('手机位置无效');
    const ddmm=v=>Math.round(Math.floor(v)*1e6+(v-Math.floor(v))*6e5);
    hello.set([1,lat>=0?78:83,lon>=0?69:87,0],12);
    const dv=view(hello);
    dv.setUint32(16,ddmm(Math.abs(lat)),true);
    dv.setUint32(20,ddmm(Math.abs(lon)),true);
    dv.setUint32(24,Math.max(0,Math.round(alt || 0)),true);
  }
  const reply=await session.request(hello,COMMAND.HELLO_REPLY,undefined,{optional:true,replyMs:2300});
  if(!reply || parseHelloReply(reply).firmware!==session.identity) throw Error('手台未确认同步');
}
