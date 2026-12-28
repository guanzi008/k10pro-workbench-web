// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const flags=process.argv.slice(2);
const publicUrl = flags.find(value => value.startsWith('https://'));
const withoutResponse = flags.includes('--without-response');
const { chromium } = process.env.K10_PLAYWRIGHT
  ? await import(pathToFileURL(process.env.K10_PLAYWRIGHT))
  : await import('playwright');
const webusb = flags.includes('--webusb');
const serial = webusb || flags.includes('--serial');
const impaired = !serial && flags.includes('--impaired');
const root = resolve(process.env.K10_SITE ?? 'docs');
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const path = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  try {
    if (!path.startsWith(root + '/')) throw Error();
    const type = { '.svg':'image/svg+xml','.js':'text/javascript','.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html' }[path.slice(path.lastIndexOf('.'))];
    let body = await readFile(path);
    if (flags.includes('--cached-entry') && pathname === '/') {
      body = body.toString().replaceAll((await readFile(resolve(root, 'version.txt'), 'utf8')).trim(),
        '0000000000000000').replace(/<label class="listen"[^>]*>[\s\S]*?<\/label>/g,'');
    }
    if (flags.includes('--slow-start') && pathname.endsWith('/app.mjs'))
      await new Promise(resolve => setTimeout(resolve, 900));
    res.writeHead(200, type ? { 'Content-Type': type } : {});
    res.end(body);
  } catch {
    if (!res.headersSent) res.writeHead(404);
    res.end();
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

const browser = await chromium.launch({
  executablePath: process.env.K10_CHROMIUM,
  args: ['--no-sandbox'],
});
const errors=[];
try {
  for(const width of [1280,390,320,768,844]){
    const page=await browser.newPage({viewport:{width,height:width===844?390:width<400?844:900},isMobile:width<900,hasTouch:width<900});
    page.setDefaultTimeout(9500);
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    page.on('response',res=>{if(res.status()===404 && new URL(res.url()).hostname==='127.0.0.1')errors.push(res.url())});
    await page.route("https://*.is.autonavi.com/**",r=>r.fulfill({contentType:"image/png",body:Buffer.alloc(0)}));
    await page.route('https://tile.openstreetmap.org/**',r=>r.fulfill({contentType:'image/png',body:Buffer.alloc(0)}));
    await page.route('https://celestrak.org/**',r=>r.fulfill({json:[{
      NORAD_CAT_ID:48274,EPOCH:new Date().toISOString().slice(0,-1),MEAN_MOTION:15.49,
      ECCENTRICITY:.00052,INCLINATION:51.64,RA_OF_ASC_NODE:40,ARG_OF_PERICENTER:14,MEAN_ANOMALY:190,
      BSTAR:.0002,MEAN_MOTION_DOT:.000009,MEAN_MOTION_DDOT:0
    }]}));
    await page.goto(publicUrl??'http://127.0.0.1:'+server.address().port+'/');
    await page.waitForSelector('[data-key="18"]');
    assert(await page.evaluate(()=>document.querySelector('.brand img').naturalWidth>0));
    for(const id of ['mirror','radio','media','map','satellite','settings','channels','slots','fw','updates']){
      const tab=page.locator((['radio','media'].includes(id)?'.subnav':'.radio-nav')+' [data-page='+id+']');
      await tab.click();
      await page.waitForFunction(i=>document.body.dataset.page===i,id);
      if(id==='media'){
        await page.setInputFiles('#sstv-import','tests/K10-Robot36.wav');
        await page.waitForFunction(()=>document.querySelector('#sstv-note').textContent.includes('320 × 240'));
        const download=page.waitForEvent('download');await page.click('#sstv-save');
        assert.match((await download).suggestedFilename(),/\.png$/);
      }
      if(id==='map'){
        await page.click("#rf-pane summary");await page.click("#tnc-pane summary");
        await page.selectOption('#orbit-select','48274');
        await page.waitForFunction(()=>document.querySelector('#map-note').textContent.includes('高度'));
      }
      if(id==='satellite'){
        await page.fill('#sat-lat','39.90');await page.fill('#sat-lon','116.40');
        await page.click('#sat-form [type=submit]');
        await page.waitForSelector('#sat-results');
        assert(await page.isDisabled('#sat-track'));
      }
      if(['slots','fw'].includes(id)){
        const child=await (await page.waitForSelector('#installer')).contentFrame();
        await child.waitForSelector(id==='slots'?'#cards .card':'#fw-main');
        assert(await child.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' installer overflow '+width);
      }
      await page.waitForTimeout(130);
      const extra=await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.clientWidth&&e.getBoundingClientRect().right>innerWidth+2).map(e=>e.id||e.className).slice(0,5));
      if(!(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)))errors.push([width,id,extra]);
      if(process.env.K10_SCREENSHOTS)await page.screenshot({path:resolve(process.env.K10_SCREENSHOTS,width+'-'+id+'.png'),fullPage:true});
    }
    await page.close();console.log(width,'tabs, SSTV and orbit OK',errors);
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}
