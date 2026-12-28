// SPDX-License-Identifier: MIT
import {MobileBluetooth,uplink} from './protocol/mobile.mjs';
import {networkReport} from './protocol/report.mjs';
import {config,validCall,sms,beacon,eligible,response} from './core/rf.mjs';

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
  const field=n=>el('network-'+n), prefs=['call','radius','host','lat','lon'];
  const full=el('rf-full'), msg=el('rf-status'), info=el('rf-note');
  const get=k=>{try{return localStorage.getItem('k10.'+k)}catch{return null}};
  const put=(k,v)=>{try{if(v==null)localStorage.removeItem('k10.'+k);else localStorage.setItem('k10.'+k,v)}
    catch{status(note,'浏览器无法保存设置。',true)}};
  for(const key of prefs){
    const input=field(key);input.value=get(key)??input.value;
    input.onchange=()=>put(key,input.value);
  }
  // Bind the remembered passcode to the exact server and callsign. Never put
  // it in the URL, page log or exported preferences.
  function loginKey(){return 'login.'+field('host').value+'|'+field('call').value.trim().toUpperCase()}
  function loadLogin(){
    const pass=get(loginKey());
    field('pass').value=pass??'';field('save').checked=!!pass;
    field('gate').checked=get('gate.'+loginKey())==='1';
  }
  function saveLogin(){
    put(loginKey(),field('save').checked&&field('pass').value?field('pass').value:null);
    put('gate.'+loginKey(),field('gate').checked?'1':null);
  }
  loadLogin();
  for(const key of ['call','host'])field(key).addEventListener('input',loadLogin);
  for(const key of ['save','pass','gate'])field(key).onchange=saveLogin;
  function lockNetwork(on){
    online=on;request.textContent=on?'停止订阅':'订阅';
    for(const item of [...prefs,'fix','pass','save','gate'])field(item).disabled=on;
  }
  el('network-form').onsubmit=e=>{
    e.preventDefault();
    if(online){MobileBluetooth.post({action:'aprs-close'});return;}
    const call=field('call').value.toUpperCase().trim(),pass=field('pass').value,gate=field('gate').checked;
    if(!validCall(call)){status(note,'呼号或 SSID 格式不符。',true);return;}
    if((gate&&!pass)||(pass&&!/^\d{1,5}$/.test(pass))){status(note,'请输入数字口令，留空时请关闭转发。',true);return;}
    for(const k of prefs)put(k,field(k).value);
    saveLogin();lockNetwork(true);status(note,'正在连接…');
    MobileBluetooth.post({action:'aprs-connect',call,pass,gate,host:field('host').value,radius:field('radius').valueAsNumber,
      lat:field('lat').valueAsNumber,lon:field('lon').valueAsNumber});
  };
  addEventListener('k10-aprs',({detail})=>{
    if(detail.state){lockNetwork(detail.online);status(note,detail.state);}
    if(detail.line){const packet=networkReport(detail.line);if(packet)display(packet);}
  });
  let owner,cfg,uncertain=false,loading=false,busy=false,last=-Infinity,attempted=false,epoch=0,gated=0;
  const seen=new Map();
  const device=()=>owner?.wired?'USB':owner?.transport.device?.id;
  const key=()=>device()+'|'+cfg?.call;
  const canTx=()=>!uncertain&&owner?.live&&cfg&&panel.safeToEdit()&&!owner.configBusy&&!owner.locked&&!owner.closed&&
    !panel.status()?.control&&!owner.mirrorTalking&&!owner.audioActive;
  function refresh(){
    el('rf-read').disabled=!owner?.live||loading||busy;
    el('rf-send').disabled=el('rf-beacon').disabled=!cfg||busy;
    full.disabled=!cfg||!device();
  }
  function bind(session){
    owner=session;cfg=null;uncertain=false;attempted=false;loading=busy=full.checked=false;epoch++;
    status(msg,session?'等待读取手台配置。':'请连接手台。');
    status(info,'自动回执与同频数字中继。仅处理手台实时收到的报文。');refresh();
  }
  function describe(){
    status(info,full.checked?'全功能已开启 · '+(cfg.autoReply?'由机身自动回复':'自动回执')+' · 同频数字中继 · 手动信标':'自动回执和数字中继已关闭，可手动发送。');
  }
  async function read(){
    const s=owner;
    if(loading||busy||!s?.live)return;
    if(!panel.safeToEdit()||s.configBusy){status(msg,'请先结束镜像、调频或收音，再读取配置。',true);return;}
    attempted=loading=true;cfg=null;full.checked=false;epoch++;refresh();
    try{
      s.unlocked();
      const data=await s.read(0x1e000,104);
      if(owner!==s)return;
      cfg=config(data);
      full.checked=!!device()&&get('full')===key();
      if(!online&&!field('call').value){field('call').value=cfg.call;loadLogin();}
      status(msg,cfg.call+' · '+(cfg.hops.join(',')||'直达'));describe();
    }catch(e){if(owner===s){status(msg,e.message,true);status(info,e.message,true)}}
    finally{if(owner===s){loading=false;refresh()}}
  }
  full.onchange=()=>{
    epoch++;
    if(full.checked&&!confirm('以 '+cfg.call+' 自动回复本台编号短信，按本台呼号或 WIDE1-1 同频中继。重连后自动恢复，不开启定时信标。请确认频率和发射权限。')){
      full.checked=false;return;
    }
    put('full',full.checked?key():null);describe();
  };
  el('rf-read').onclick=read;
  const wanted=()=>get('full')?.startsWith(device()+'|')||el('rf-pane').open||el('tnc-pane').open;
  addEventListener('k10-live',()=>{refresh();if(!attempted&&wanted()&&panel.safeToEdit())void read()});
  for(const id of ['rf-pane','tnc-pane'])el(id).ontoggle=()=>{if(el(id).open&&!cfg)void read()};
  async function send(build,label){
    const s=owner, version=epoch,automatic=!label;
    if(label && s?.live && !canTx() && !busy)await panel.refresh();
    if(owner!==s||version!==epoch)return;
    if(uncertain){status(msg,'上次发射未确认，未重发。请重新连接。',true);return;}
    if(!canTx()||busy){if(label)status(msg,'请先结束镜像、调频或收音，等待手台就绪。',true);return;}
    try{
      const bytes=build();
      if(!bytes)return;
      if(label&&!confirm('使用 '+cfg.call+' 发送'+label+'。请确认频率和发射权限。'))return;
      busy=true;refresh();
      if(automatic)await new Promise(resolve=>setTimeout(resolve,650));
      await s.sendAprs(bytes,()=>s===owner&&version===epoch&&canTx()&&(!automatic||full.checked));
      if(owner===s)status(automatic?info:msg,automatic?'手台已接受回执或中继报文':'手台已接受'+label);
    }catch(e){
      if(owner===s){
        if(e.code==='TIMEOUT')uncertain=true;
        status(automatic?info:msg,uncertain?'发射未确认，未重发。请重新连接。':e.message,true);
      }
    }
    finally{if(owner===s){busy=false;refresh()}}
  }
  el('rf-text').oninput=()=>el('rf-bytes').textContent=new TextEncoder().encode(el('rf-text').value).length;
  el('rf-form').onsubmit=e=>{
    e.preventDefault();
    const to=el('rf-to').value.trim().toUpperCase(),text=el('rf-text').value;
    void send(()=>sms(cfg,to,text,String(Date.now()%100000)),'短信给 '+to+'，内容为“'+text+'”');
  };
  el('rf-beacon').onclick=()=>{
    const g=panel.gps();
    void send(()=>beacon(cfg,g),'位置信标 '+(g?[g.latitude,g.longitude].join(', '):''));
  };
  function received(s,p){
    if(s!==owner||!eligible(p))return;
    const now=Date.now(),id=p.source+'>'+p.destination+':'+p.info;
    for(const [k,t] of seen)if(now-t>30000)seen.delete(k);
    if(seen.has(id))return;
    seen.set(id,now);
    try{if(uplink(p))status(note,'APRS-IS 已验证 · 已转发 '+(++gated)+' 包')}catch{status(note,'网络转发失败。',true)}
    if(!full.checked||!canTx()||busy||now-last<2000)return;
    void send(()=>{const raw=response(cfg,p);if(raw)last=now;return raw});
  }
  return {remember,current,bind,received};
}
