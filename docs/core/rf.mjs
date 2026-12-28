// SPDX-License-Identifier: MIT
import {crc16X25} from '../protocol/frame.mjs';
const utf8=new TextEncoder();
export const validCall=s=>/^[A-Z0-9]{1,6}(-([0-9]|1[0-5]))?$/.test(s);
const blocked=h=>!validCall(h)||/^(TCPIP|TCPXX|RFONLY|NOGATE)(-|$)|^QA/i.test(h);
export function config(bytes){
  if(bytes.length<104)throw Error('手台配置不完整');
  function field(i,n){
    let s='';
    for(const b of bytes.slice(i,i+n)){if(!b||b===255)break;s+=String.fromCharCode(b);}
    return s.trim().toUpperCase();
  }
  const id=i=>bytes[i]?'-'+bytes[i]:'';
  const call=field(40,6)+id(14), destination=(bytes[48]===255?'APQSK8':field(48,6))+id(15);
  const path=field(56,48).replaceAll(' ','');
  const hops=path?path.split(','):[];
  const preamble=bytes[12]+256*bytes[13];
  if(!validCall(call)||/^N0CALL(-|$)/.test(call))throw Error('请先设置手台 APRS 呼号');
  if(!validCall(destination)||hops.length>8||hops.some(blocked))throw Error('请检查手台目的地址和路径');
  if(preamble<100||preamble>1000)throw Error('请将手台 APRS 前导设为 100–1000 ms');
  return {call,destination,hops,autoReply:bytes[37]};
}
function address(label,last,used){
  const [name,id]=label.split('-');
  return [...Array.from(name.padEnd(6),x=>x.charCodeAt(0)<<1),0x60|((id||0)<<1)|Number(last)|(used?128:0)];
}
function frame(cfg,info){
  const list=[cfg.destination,cfg.call,...cfg.hops];
  const raw=Uint8Array.from([...list.flatMap((s,i)=>address(s,i===list.length-1,i===0)),3,240,...utf8.encode(info)]);
  if(raw.length>126)throw Error('请缩短正文或中继路径');
  return raw;
}
export function payload(raw){
  if(raw.length<16||raw.length>126)throw Error('射频包长度异常');
  const b=new Uint8Array(132);
  b[0]=raw.length+2;b.set(raw,4);
  new DataView(b.buffer).setUint16(4+raw.length,crc16X25(raw),true);
  return b;
}
export function sms(cfg,to,text,id=''){
  if(!validCall(to))throw Error('请填写对方完整呼号和 SSID');
  if(!text.trim()||/[\x00-\x1f\x7f-\x9f{|~]/.test(text)||utf8.encode(text).length>67)throw Error('正文限 67 字节，不能含控制字符或 { | ~');
  return frame(cfg,':'+to.padEnd(9)+':'+text+(id?'{'+id:''));
}
export function beacon(cfg,g){
  if(!g||!(Math.abs(g.latitude)<=90&&Math.abs(g.longitude)<=180))throw Error('请等待手台定位');
  function coord(x,width,ns){
    const m=Math.round(Math.abs(x)*6000);
    return String(Math.floor(m/6000)).padStart(width,'0')+((m%6000)/100).toFixed(2).padStart(5,'0')+ns[Number(x<0)];
  }
  return frame(cfg,'!'+coord(g.latitude,2,'NS')+'/'+coord(g.longitude,3,'EW')+'[');
}
// Only actual RX frames from the current radio are eligible. No web/history input.
export function eligible(p){
  return p.type==='aprs'&&p.raw?.length>=17&&validCall(p.source)&&validCall(p.destination)&&
    !!p.info&&!/^[}?]/.test(p.info)&&!/[\x00\r\n]/.test(p.info)&&p.path.length<=8&&!p.path.some(h=>blocked(h.label));
}
export function response(cfg,p){
  if(!eligible(p)||p.raw.length>126||p.source===cfg.call||p.path.some(h=>h.label===cfg.call&&h.commandOrRepeated))return;
  const i=p.path.findIndex(h=>!h.commandOrRepeated);
  if(i>=0&&p.path.slice(i).some(h=>h.commandOrRepeated))return;
  if(p.to===cfg.call){
    const id=/\{([a-zA-Z0-9]{1,5})$/.exec(p.message)?.[1];
    if(id&&!cfg.autoReply&&!/^(ack|rej)[a-z0-9]{1,5}/i.test(p.message))return sms(cfg,p.source,'ack'+id);
    return;
  }
  if(i<0||!['WIDE1-1',cfg.call].includes(p.path[i].label))return;
  const raw=p.raw.slice();
  raw.set(address(cfg.call,i===p.path.length-1,true),14+i*7);
  return raw;
}
