// SPDX-License-Identifier: MIT
// Browser services shared by the workbench panels. Device I/O lives in link.mjs.
import {openRecordings,storeRecording} from '../core/recordings.mjs';
const photos=openRecordings('k10-workbench-sstv');
let ws, timer, stopMotion;
const emit=(name,detail)=>dispatchEvent(new CustomEvent(name,{detail}));
const sensor=d=>emit('k10-sensors',d);
export function locate(){
  if(!navigator.geolocation)return sensor({locationError:'当前浏览器不提供定位'});
  navigator.geolocation.getCurrentPosition(({coords:c})=>sensor({lat:c.latitude,lon:c.longitude,alt:c.altitude??0,accuracy:c.accuracy}),
    ()=>sensor({locationError:'定位不可用，请允许位置权限或手动填写经纬度。'}),{enableHighAccuracy:true,timeout:12000,maximumAge:60000});
}
let generation=0;
async function pointing({enabled,rear}){
  const token=++generation;
  stopMotion?.();
  if(!enabled)return;
  const api=window.DeviceOrientationEvent;
  const fail=()=>sensor({motionError:'无法获取方向，请允许传感器权限或参考方位与仰角。'});
  if(!api)return fail();
  try{
    if(api.requestPermission && await api.requestPermission()!=='granted')return fail();
  }catch{return fail();}
  if(generation!==token)return;
  const wait=setTimeout(fail,5000);
  function move(e){
    const ios=Number.isFinite(e.webkitCompassHeading);
    if(!ios && (!e.absolute || !Number.isFinite(e.alpha)))return;
    if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
    const R=Math.PI/180, b=e.beta*R, g=e.gamma*R;
    const a=(ios?-e.webkitCompassHeading:e.alpha)*R;
    // Rotate the display top (+Y) or rear lens (-Z) into east/north/up.
    const turn=(screen.orientation?.angle??window.orientation??0)*R;
    const x=rear?0:Math.sin(turn), y=rear?0:Math.cos(turn), z=rear?-1:0;
    const east=x*Math.cos(g)+z*Math.sin(g), up=z*Math.cos(g)-x*Math.sin(g);
    const north=y*Math.cos(b)-up*Math.sin(b), vertical=y*Math.sin(b)+up*Math.cos(b);
    clearTimeout(wait);
    sensor({azimuth:(Math.atan2(east,north)/R-a/R+360)%360,
      elevation:Math.asin(Math.max(-1,Math.min(1,vertical)))/R,uncalibrated:e.webkitCompassAccuracy<0});
  }
  addEventListener('deviceorientationabsolute',move);addEventListener('deviceorientation',move);
  stopMotion=()=>{clearTimeout(wait);removeEventListener('deviceorientationabsolute',move);removeEventListener('deviceorientation',move);};
}
function stop(text='已停止订阅'){
  clearTimeout(timer); const current=ws; ws=null; current?.close();
  emit('k10-aprs',{state:text,online:false});
}
function subscribe({host,call,lat,lon,radius}){
  try{
    const url=new URL(host);
    if(url.protocol!=='wss:' || ![lat,lon,radius].every(Number.isFinite))throw Error();
    const socket=ws=new WebSocket(url);
    socket.binaryType='arraybuffer';
    timer=setTimeout(()=>stop('APRS-IS 连接超时，请检查服务器。'),15000);
    let login=false;
    socket.onmessage=({data})=>{
      if(socket!==ws)return;
      const text=typeof data==='string'?data:new TextDecoder().decode(data);
      if(!login){
        login=true;
        socket.send('user '+call+' pass -1 vers K10Web 1.0 filter r/'+lat+'/'+lon+'/'+radius+'\r\n');
      }
      for(const line of text.split(/\r?\n/)){
        if(!line)continue;
        if(line.startsWith('#')){
          if(/logresp/i.test(line)){
            clearTimeout(timer);emit('k10-aprs',{state:'APRS-IS 已连接 · 只接收',online:true});
          }
        }else { clearTimeout(timer);emit('k10-aprs',{line}); }
      }
    };
    socket.onclose=()=>{if(socket===ws)stop('APRS-IS 连接已关闭，请核对 WSS 服务器。')};
  }catch{stop('请输入支持 APRS-IS 的 wss:// 服务器地址。');}
}
addEventListener('pagehide',()=>{stop();pointing({enabled:false})});
export const MobileBluetooth={
  platform:'web', available:false,
  post(options){
    switch(options.action){
      case 'phone-fix':return locate();
      case 'pointing':return pointing(options);
      case 'aprs-connect':return subscribe(options);
      case 'aprs-close':return stop();
    }
  },
  async withFile(action,blob,name){
    if(action==='archive-png')return storeRecording(await photos,{id:name,blob,name});
    const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
};
