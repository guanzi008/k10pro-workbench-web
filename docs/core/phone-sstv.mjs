// SPDX-License-Identifier: MIT
// The bundled Kotlin/JS module is the Android decoder, with no server dependency.
export function wavePcm(buffer) {
  if (buffer.byteLength < 44 || buffer.byteLength > 10_000_000) throw Error('WAV 文件大小不符');
  const dv = new DataView(buffer), u16 = at => dv.getUint16(at,true), u32 = at => dv.getUint32(at,true);
  const id = pos => String.fromCharCode(...new Uint8Array(buffer,pos,4));
  const end = u32(4)+8;
  if (id(0)!=='RIFF' || id(8)!=='WAVE' || end>buffer.byteLength) throw Error('不是完整的 WAV 文件');
  let rate, samples;
  for (let pos=12; pos+8<=end;) {
    const tag=id(pos), n=u32(pos+4), at=pos+8;
    if (at+n>end) throw Error('WAV 数据已截断');
    if (tag==='fmt ') {
      if (n<16 || u16(at)!==1 || u16(at+2)!==1 || u16(at+12)!==2 || u16(at+14)!==16)
        throw Error('只支持 16 位单声道 PCM WAV');
      rate=u32(at+4);
    }
    if (tag==='data' && n && n%2===0) samples=new Int16Array(buffer,at,n/2);
    pos=at+n+(n&1);
  }
  if (!samples || !(rate>=8000 && rate<=48000)) throw Error('需要 8–48 kHz 音频数据');
  if (rate===8000) return samples;
  const pcm = new Int16Array(Math.floor(samples.length*8000/rate));
  // Band-limit before reducing the sample rate. Precompute 80 fractional phases.
  const taps=48, cutoff=6400/rate;
  const bank=Array.from({length:80},(_,phase)=>{
    const coeff=Array.from({length:2*taps+1},(_,n)=>{
      const x=n-taps-phase/80;
      return (x===0?cutoff:Math.sin(x*Math.PI*cutoff)/(x*Math.PI))*(.5+.5*Math.cos(Math.PI*x/taps));
    });
    const gain=coeff.reduce((a,b)=>a+b);
    return coeff.map(c=>c/gain);
  });
  for (let i=0;i<pcm.length;i++) {
    const at=Math.round(i*rate/100), start=Math.floor(at/80)-taps, coeff=bank[at%80];
    let val=0;
    for (let k=Math.max(0,-start); k<Math.min(coeff.length,samples.length-start); k++)
      val+=samples[start+k]*coeff[k];
    pcm[i]=Math.max(-32768,Math.min(32767,Math.round(val)));
  }
  return pcm;
}

import {openRecordings,recentRecordings} from './recordings.mjs';
export function phoneSstv(el, showStatus, mobile) {
  const card=el('sstv-card'), result=el('sstv-result'), canvas=el('sstv-canvas');
  const note=el('sstv-note'), toggle=el('audio-sstv'), save=el('sstv-save'), gallery=el('sstv-gallery');
  card.hidden=false;
  card.append(result,gallery);
  el('sstv-option').hidden=false;
  let live, idle, job=0, offline=false, images=0, selected;
  const status=(text,error=false)=>{result.hidden=false;showStatus(note,text,error)};
  const show=(image,label,done)=>{
    canvas.hidden=false;
    if(canvas.width!==image.width || canvas.height!==image.height) {
      canvas.width=image.width;
      canvas.height=image.height;
    }
    canvas.getContext('2d').putImageData(image,0,0);
    status(label);
    save.hidden=!done;
  };
  const preview=(name,w,h,lines,received,rgba,done)=>{
    const image=new ImageData(new Uint8ClampedArray(rgba.buffer,rgba.byteOffset,rgba.length),w,h);
    const label=name+' · '+(done? w+' × '+h+' · 有效 '+received+' 行' : lines+' / '+h+' 行');
    show(image,label,done);
    if (!done) return;
    images++;
    const thumb=document.createElement('button');
    thumb.className='secondary';
    thumb.textContent=name+' · '+new Date().toLocaleTimeString('zh-CN',{hour12:false});
    const copy=new ImageData(new Uint8ClampedArray(image.data),w,h);
    thumb.onclick=()=>{selected=copy;show(copy,label,true)};
    gallery.prepend(thumb);
    if(gallery.children.length>12) gallery.lastElementChild.remove();
    selected=copy;
    canvas.toBlob(blob=>{
      if(blob) mobile.withFile('archive-png',blob,'K10-SSTV-'+Date.now()+'.png')
        .catch(()=>status('自动保存失败，请点「保存图像」导出。',true));
    },'image/png');
  };
  save.onclick=()=>{
    if(!selected) return;
    const image=document.createElement('canvas');
    image.width=selected.width; image.height=selected.height;
    image.getContext('2d').putImageData(selected,0,0);
    image.toBlob(blob=>{ if(blob) mobile.withFile('save-media',blob,'K10-SSTV-'+Date.now()+'.png')
      .catch(e=>status(e.message,true)); });
  };
  void openRecordings('k10-workbench-sstv').then(recentRecordings).then(items=>{
    for(const item of items){
      if(gallery.children.length>=12)break;
      const thumb=document.createElement('button');
      thumb.className='secondary';
      thumb.textContent=new Date(Number(item.name.slice(9,-4))).toLocaleString('zh-CN');
      thumb.onclick=async()=>{
        const bmp=await createImageBitmap(item.blob);
        const tmp=document.createElement('canvas'); tmp.width=bmp.width;tmp.height=bmp.height;
        const ctx=tmp.getContext('2d');ctx.drawImage(bmp,0,0);bmp.close();
        selected=ctx.getImageData(0,0,tmp.width,tmp.height);show(selected,thumb.textContent,true);
      };
      gallery.append(thumb);
    }
  });
  const decoder=()=>new globalThis.sstv.PhoneDecoder(preview,el('sstv-modes').value==='sat');
  function finish() {
    clearTimeout(idle);
    live?.finish();
    live=null;
  }
  function feed(pcm) {
    if(!toggle.checked || offline) return;
    if(!live) live=decoder();
    live.feed(pcm);
    clearTimeout(idle);
    idle=setTimeout(finish,2200);
  }
  function cancel() {
    job++;
    offline=false;
    el('sstv-cancel').hidden=true;
    status('已停止解码');
  }
  async function decode(file) {
    if(!file) return;
    if(file.size>10_000_000) {status('文件超过 10 MB',true);return;}
    if(toggle.checked && live) {status('请先停止实时 SSTV 再导入录音。',true);return;}
    const token=++job;
    offline=true;el('sstv-cancel').hidden=false;
    status('正在读取录音…');
    card.scrollIntoView({block:'start'});
    try {
      const buffer=await file.arrayBuffer();
      if(job!==token) return;
      const pcm=wavePcm(buffer), engine=decoder(), start=images;
      for(let pos=0;pos<pcm.length;pos+=8000) {
        if(job!==token) return;
        engine.feed(pcm.subarray(pos,pos+8000));
        if(pos%32000===0) await new Promise(resolve=>setTimeout(resolve,0));
      }
      if(job!==token) return;
      engine.finish();
      if(images===start) status('未识别到 SSTV 图像，请检查录音和模式。', true);
    } catch(e) { if(job===token) status(e.message,true); }
    finally { if(job===token) { offline=false; el('sstv-cancel').hidden=true; } }
  }
  toggle.onchange=()=>{
    if(!toggle.checked) finish();
    else { if(offline) cancel(); status('等待 SSTV 信号，监听可关闭。'); }
  };
  el('sstv-cancel').onclick=cancel;
  el('sstv-modes').onchange=()=>{if(offline)cancel();finish()};
  return {feed,finish,decode};
}
