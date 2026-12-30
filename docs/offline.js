// SPDX-License-Identifier: MIT
// Keep a working copy of the UI for a disconnected computer. Radio data,
// external maps and the separately verified release never enter this cache.
const cacheName='k10-workbench-ui-110';
const paths=[
  'index.html','style.css','bench.css','mark.svg','sstv.js',
  'vendor/leaflet/leaflet.js','vendor/leaflet/leaflet.css','vendor/satellite.mjs',
  ...['app','link','map','handset','settings','stations','channels-panel','radio-panel','satellite-panel'].map(n=>n+'.mjs'),
  ...['aprs-frame','coords','rf','audio','encoding','gb2312-table','orbit','phone-sstv','recordings'].map(n=>'core/'+n+'.mjs'),
  ...['frame','live','mirror-audio','mobile','panel','phone-settings','radio','report','transports'].map(n=>'protocol/'+n+'.mjs'),
  ...['index.html','style.css','firmware.css','mobile.css','mark.svg','protocol/frame.mjs',
      'mobile.mjs','device.mjs','source.mjs','distribution.mjs','distribution-version.mjs',
      'app.mjs','boot.mjs','client.mjs','firmware.mjs','migration.mjs','lbj.mjs','acars.mjs','airports.mjs','pager.mjs',
      'release.mjs','catalog.mjs','8.01.53/catalog.mjs'].map(n=>'installer/'+n)
];
const urls=new Set(paths.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})))));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys())
      if(name.startsWith('k10-workbench-ui-') && name!==cacheName)await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  url.search='';url.hash='';
  if(url.href===self.registration.scope)url.pathname+='index.html';
  if(!urls.has(url.href))return;
  event.respondWith((async()=>{
    try{return await fetch(event.request);}
    catch(error){
      const offline=await (await caches.open(cacheName)).match(url.href);
      if(!offline)throw error;
      return offline;
    }
  })());
});
