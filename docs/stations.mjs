// SPDX-License-Identifier: MIT
import {MobileBluetooth} from './protocol/mobile.mjs';
import {networkReport} from './protocol/report.mjs';

export function bindStations(el, panel, display, status) {
  const pins=new Map(), button=el('station-map'), note=el('network-state'), request=el('network-action');
  let online=false;
  const current=()=>{
    const age=Number(el('station-age').value)*60000;
    return [...pins.values()].filter(p=>!age || Date.now()-p.time<=age);
  };
  function update(){
    const count=current().length;
    dispatchEvent(new Event('stations-change'));
    button.disabled=count===0;
    button.textContent='台站地图'+(count?' · '+count:'');
  }
  function remember(report) {
    const {latitude:lat,longitude:lon}=report;
    if(!Number.isFinite(lat)||!Number.isFinite(lon)) return;
    const name=report.source || '手台', time=report.at??Date.now();
    if(pins.get(name)?.time>time) return;
    pins.delete(name);
    pins.set(name,{lat,lon,name,time,note:(report.origin || '手台')+' · '+new Date(time).toLocaleString('zh-CN')});
    if(pins.size>300) pins.delete(pins.keys().next().value);
    update();
  }
  setInterval(update,15000);
  el('station-age').onchange=update;
  el('clear').addEventListener('click',()=>{pins.clear();update()});
  el('network-fix').onclick=()=>{
    const pos=panel.gps();
    if(!pos) {status(note,'手台没有有效定位。',true);return;}
    el('network-lat').value=pos.latitude.toFixed(5);
    el('network-lon').value=pos.longitude.toFixed(5);
  };
  el('network-form').onsubmit=e=>{
    e.preventDefault();
    if(online){MobileBluetooth.post({action:'aprs-close'});return;}
    const call=el('network-call').value.toUpperCase().trim();
    if(!/^[A-Z0-9]{1,6}(?:-(?:[0-9]|1[0-5]))?$/.test(call)) {status(note,'呼号或 SSID 格式不符。',true);return;}
    online=true;request.textContent='停止订阅';
    status(note,'正在连接…');
    MobileBluetooth.post({action:'aprs-connect',call,host:el('network-host').value,radius:el('network-radius').valueAsNumber,
      lat:el('network-lat').valueAsNumber,lon:el('network-lon').valueAsNumber});
  };
  addEventListener('k10-aprs',({detail})=>{
    if(detail.state) {online=detail.online;request.textContent=online?'停止订阅':'订阅';status(note,detail.state);}
    if(detail.line){const packet=networkReport(detail.line);if(packet)display(packet);}
  });
  return {remember,current};
}
