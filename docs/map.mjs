// SPDX-License-Identifier: MIT
import {SATELLITES,fetchOrbit,canTrackEpoch} from './core/orbit.mjs';
import {eciToGeodetic,gstime,propagate,radiansToDegrees} from './vendor/satellite.mjs';
import {locate} from './protocol/mobile.mjs';

function at(orbit,time){
  const date=new Date(time);
  const position=propagate(orbit.record,date)?.position;
  if(!position || orbit.record.error)return;
  const {latitude,longitude,height}=eciToGeodetic(position,gstime(date));
  return {point:[radiansToDegrees(latitude),radiansToDegrees(longitude)],height};
}
export function groundTrack(orbit,from,to){
  const lines=[];
  for(let time=from;time<=to;time+=30000){
    const point=at(orbit,time)?.point;
    if(!point)continue;
    if(!lines.length || Math.abs(lines.at(-1).at(-1)[1]-point[1])>180)lines.push([]);
    lines.at(-1).push(point);
  }
  return lines;
}
export function bindMap(el,stations,live,navigate){
  const select=el('orbit-select'),note=el('map-note'), L=window.L;
  const entries=[...new Map(SATELLITES.map(s=>[s.id,s])).values()];
  select.add(new Option('仅台站',''));
  for(const item of entries)select.add(new Option(item.name.split(' · ')[0],item.id));
  let view,pins,orbitLayer,controller,sat,phone,orbitInfo,requestFix=false,follow=false;
  const visible=()=>document.body.dataset.page==='map';
  const marker=(point,name,color,group)=>{
    const label=document.createElement('span');label.textContent=name;
    return L.circleMarker(point,{color:'#101823',weight:2,fillColor:color,fillOpacity:1,radius:7})
      .addTo(group).bindTooltip(label,{permanent:true,direction:'top',offset:[0,-8]});
  };
  function update(){
    if(!visible()||!view)return;
    pins.clearLayers();
    const gps=live.gps(),all=stations.current();
    for(const p of all){
      const body=document.createElement('div');body.textContent=p.name+' · '+p.note;
      marker([p.lat,p.lon],p.name,'#f39f49',pins).bindPopup(body);
    }
    if(gps)marker([gps.latitude,gps.longitude],'手台','#79e5b2',pins);
    if(phone)marker(phone,'本机','#498dff',pins);
    if(!select.value)note.textContent='有效台站 '+all.length+' 个 · 可从手台上报或 APRS-IS 获取位置。';
  }
  function draw(){
    if(!visible() || !sat)return;
    const now=Date.now(), pos=at(sat.orbit,now);
    if(!pos)return;
    orbitLayer.clearLayers();
    L.polyline(groundTrack(sat.orbit,now-900000,now+4500000),{color:'#2c60d5',weight:3}).addTo(orbitLayer);
    const pass=orbitInfo?.id===sat.id && orbitInfo.passes.find(p=>p.set>now);
    if(pass)L.polyline(groundTrack(sat.orbit,pass.rise,pass.set),{color:'#f98821',weight:4}).addTo(orbitLayer);
    marker(pos.point,sat.name,'#2a77ff',orbitLayer);
    if(follow){view.setView(pos.point,2);follow=false;}
    note.textContent=sat.name+' · 高度 '+Math.round(pos.height)+' km · 蓝线为地面轨迹'+(pass?'，橙线为下一次过境':'');
  }
  async function choose(){
    controller?.abort();controller=new AbortController();
    const {signal}=controller;
    sat=null;orbitLayer.clearLayers();update();
    const id=Number(select.value);
    if(!id)return;
    note.textContent='正在获取轨道…';
    try{
      const orbit=orbitInfo?.id===id?orbitInfo.orbit:await fetchOrbit(id,signal);
      if(signal.aborted)return;
      if(!canTrackEpoch(orbit.epoch))throw Error('轨道数据已过期，请到过境页导入新数据。');
      sat={id,orbit,name:select.selectedOptions[0].text};follow=true;draw();
    }catch(error){if(!signal.aborted)note.textContent=error.message}
  }
  select.onchange=choose;
  function show(){
    if(!view){
      const g=live.gps();
      view=L.map('map',{worldCopyJump:true}).setView(g?[g.latitude,g.longitude]:[35,105],g?10:4);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,
        attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(view);
      pins=L.layerGroup().addTo(view);orbitLayer=L.layerGroup().addTo(view);
      new ResizeObserver(()=>view.invalidateSize()).observe(el('map'));
    }
    view.invalidateSize();choose();
  }
  addEventListener('k10-page',({detail})=>{if(detail==='map')show();else controller?.abort()});
  addEventListener('stations-change',update);
  addEventListener('k10-live',update);
  addEventListener('k10-orbit',e=>{orbitInfo=e.detail});
  addEventListener('k10-sensors',({detail})=>{
    if(detail.locationError && requestFix){note.textContent=detail.locationError;requestFix=false}
    if(!Number.isFinite(detail.lat)||!Number.isFinite(detail.lon))return;
    phone=[detail.lat,detail.lon];update();
    if(requestFix && visible())view.setView(phone,12);
    requestFix=false;
  });
  el('center').onclick=()=>{requestFix=true;locate()};
  el('to-pass').onclick=()=>{
    const i=SATELLITES.findIndex(s=>s.id===Number(select.value));
    if(i>=0 && SATELLITES[Number(el('sat-select').value)].id!==Number(select.value)){
      el('sat-kind').value='all';el('sat-kind').dispatchEvent(new Event('change'));
      el('sat-select').value=String(i);el('sat-select').dispatchEvent(new Event('change'));
    }
    navigate('satellite');
    if(phone && !el('sat-lat').value){
      el('sat-lat').value=phone[0];el('sat-lon').value=phone[1];
    }else if(live.gps()&&!el('sat-lat').value)el('sat-from-gps').click();
  };
  el('to-map').onclick=()=>{select.value=SATELLITES[Number(el('sat-select').value)].id;navigate('map')};
  setInterval(draw,10000);
  return {fitStations(){const a=stations.current();if(a.length)view.fitBounds(a.map(p=>[p.lat,p.lon]),{maxZoom:13,padding:[32,32]});el('map').scrollIntoView({block:'center'})}};
}
