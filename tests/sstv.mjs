// SPDX-License-Identifier: MIT
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {decodeAudio,PhonePcm,waveFile,pcmBytes} from '../docs/core/audio.mjs';
import {wavePcm} from '../docs/core/phone-sstv.mjs';
import {FrameStreamParser} from '../docs/protocol/frame.mjs';

const folder=resolve(process.env.K10_SITE??'docs');
const input=resolve(process.argv[2]??'../companion/android/app/build');
vm.runInThisContext(await readFile(resolve(folder,'sstv.js'),'utf8'));
const pw=process.env.K10_PLAYWRIGHT?await import(pathToFileURL(process.env.K10_PLAYWRIGHT)):await import('playwright');
import {createServer} from 'node:http';
const server=createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const path=resolve(folder,'.'+(pathname==='/'?'/index.html':pathname));
 if(!path.startsWith(folder+'/'))return res.writeHead(404).end();
 try{
  res.setHeader('content-type',({mjs:'text/javascript',js:'text/javascript',html:'text/html',css:'text/css',svg:'image/svg+xml'})[path.split('.').pop()]||'application/octet-stream');
  res.end(await readFile(path));
 }catch{res.writeHead(404).end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await pw.chromium.launch();
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/#media');
  let count=0;
  for(const variant of ['main','mainDirect'])for(const [kind,mode,name,lines] of [
    ['robot36','classic','Robot 36',240],['robot36','ble','Robot 36',240],['pd120','ble','PD 120',496]
  ]){
    const raw=await readFile(resolve(input,kind+'-'+variant+'-'+mode+'.bin'));
    const parser=new FrameStreamParser({direction:'response',responseChecksum:'crc16-x25'});
    const pcm=new PhonePcm(),chunks=[];
    let received=0,total=0,frames=0;
    const decoder=new globalThis.sstv.PhoneDecoder((title,w,h,n,r,pixels,done)=>{
      if(!done)return;
      assert.equal(name,title);assert.equal(lines,h);assert.equal(n,h);assert.equal(pixels.length,w*h*4);
      received=r;
      for(const row of [25,95,h-85,h-25]){
        const values=[1,3,5,7].map(x=>{
          let sum=0;
          for(let i=-8;i<=8;i++) sum+=pixels[4*(row*w+x*w/8+i)]&255;
          return sum/17;
        });
        if(row>=h/2)values.reverse();
        assert.ok(values.slice(1).every((v,i)=>v-values[i]>28),String(values));
      }
    },false);
    for(let at=0;at<raw.length;at+=17)for(const f of parser.push(raw.subarray(at,at+17))){
      const data=decodeAudio(f.payload);
      assert.equal(data.sequence,frames++%256);
      const samples=pcm.convert(data.samples,data.gap);
      chunks.push(pcmBytes(samples));total+=samples.length;decoder.feed(samples);
    }
    decoder.finish();
    assert.equal(received,lines);
    const buffer=await waveFile(chunks,total).arrayBuffer();
    assert.equal(wavePcm(buffer).length,total);
    await page.setInputFiles('#sstv-import',{name:'test.wav',mimeType:'audio/wav',buffer:Buffer.from(buffer)});
    count++;
    await page.waitForFunction(n=>document.querySelectorAll('#sstv-gallery button').length===n,count,{timeout:22000});
    const info=await page.innerText('#sstv-note');
    assert.ok(info.includes(name) && info.includes('有效 '+lines+' 行'),info);
    assert.equal(await page.locator('#sstv-gallery button').count(),count);
    const file=page.waitForEvent('download');
    await page.click('#sstv-save');
    assert.match((await file).suggestedFilename(),/png$/);
    console.log(variant,mode,frames,info,'live + WAV + PNG');
  }
  await page.setInputFiles('#sstv-import',{name:'bad.wav',mimeType:'audio/wav',buffer:Buffer.alloc(55)});
  await page.waitForFunction(()=>document.querySelector('#sstv-note').dataset.error==='true');
  assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}
