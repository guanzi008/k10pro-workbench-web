// SPDX-License-Identifier: MIT
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.K10_PLAYWRIGHT?pathToFileURL(process.env.K10_PLAYWRIGHT):'playwright');
const root=resolve('docs');
const server=createServer(async(req,res)=>{
  let name=new URL(req.url,'http://localhost').pathname;
  const file=resolve(root,name==='/'?'index.html':'.'+name);
  try{
    if(!file.startsWith(root+'/'))throw Error();
    const data=await readFile(file);
    res.writeHead(200,{'content-type':({css:'text/css',html:'text/html',mjs:'application/javascript',js:'application/javascript',png:'image/png',svg:'image/svg+xml'})[file.split('.').pop()]||'application/octet-stream'});
    res.end(data);
  }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const remote=process.argv[2];
const url=remote??'http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({args:['--no-sandbox']});
try{
  const c=await browser.newContext({viewport:{width:360,height:740},isMobile:true});
  const page=await c.newPage();
  if(!remote){
    // Supply the local unpublished data set for this online/offline transition.
    await c.route('https://k10.mm.md/distribution**',async route=>{
      if(!await page.evaluate(()=>navigator.onLine))return route.abort();
      const path=new URL(route.request().url()).pathname;
      if(!/^\/distribution(?:\/[a-f0-9]{64})?\.json$/.test(path))return route.abort();
      await route.fulfill({body:await readFile('../web/docs'+path),contentType:'application/json',
                           headers:{'Access-Control-Allow-Origin':'*'}});
    });
  }
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(22000);
  async function open(expected){
    await page.goto(url+'#fw');
    const frame=await (await page.waitForSelector('#installer')).contentFrame();
    await frame.waitForSelector('#fw-main:enabled');
    const text=await frame.textContent('#release-source');
    assert.ok(text.startsWith(expected),text);
    for(const kind of ['mainWorkbench','mainWorkbenchDirect','main49']){
      await frame.selectOption('#fw-version',kind);
      await frame.click('#fw-main');
      await frame.waitForFunction(()=>document.getElementById('fw-state').textContent.includes('校验通过'));
      console.log(text,kind,(await frame.textContent('#fw-hash')).slice(0,12));
      await frame.click('#fw-close');
    }
    await page.click('.radio-nav [data-page="slots"]');
    assert.equal(await frame.locator('#cards .card').count(),34);
    await frame.fill('#search','acars');
    await frame.click('#cards button.more');
    await frame.locator('.acars-tools').getByText('起降',{exact:true}).click();
    assert.match(await frame.innerText('.acars-tools'),/上海浦东/);
    await frame.click('#buttons button');
    await frame.fill('#search','gnsstest');
    await frame.click('#cards button.more');
    await frame.waitForFunction(()=>document.querySelector('#details img')?.naturalWidth>0);
    await frame.click('#buttons button');
    const download=page.waitForEvent('download');
    await frame.getByRole('button',{name:'下载',exact:true}).click();
    assert((await download).suggestedFilename().endsWith('8.01.49.k10app'));
  }
  const uiVersion=await readFile(resolve(root,'index.html'),'utf8');
  const version=uiVersion.match(/<small>([0-9.]+)<\/small>/)[1];
  const cacheName='k10-workbench-ui-'+uiVersion.match(/src=".\/app\.mjs\?v=(\d+)"/)[1];
  await open('在线');
  await page.evaluate(async()=>{
    if(!navigator.serviceWorker.controller)await navigator.serviceWorker.register('./offline.js');
    await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('offline worker timeout')),18000))]);
  });
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  assert.ok((await page.evaluate(()=>caches.keys())).includes(cacheName),cacheName);
  await c.setOffline(true);
  await page.goto('about:blank');
  await open('缓存');
  assert.equal(await page.textContent('.brand small'),version);
  assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}
