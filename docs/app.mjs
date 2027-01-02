// SPDX-License-Identifier: MIT
import { bindHandset } from './handset.mjs';
import { bindStations } from './stations.mjs';
import { bindSettings } from './settings.mjs';
import { RadioSession } from './protocol/radio.mjs';
import {openRadio,defaultUsb,support} from './link.mjs';
import {bindMap} from './map.mjs';
import { bindLivePanel } from './radio-panel.mjs';
import { bindChannels } from './channels-panel.mjs';
import { bindSatellitePanel } from './satellite-panel.mjs';

const el = id => document.getElementById(id);
const mode = el('report-mode');
const passive = el('passive');
const usb = el('usb'), ble = el('ble'), disconnect = el('disconnect');
const radioStatus = el('radio-status'), reportStatus = el('report-status'), reports = el('reports');
let active, opening, disconnecting = false, maintenanceBusy=false, slotLink=false, frameReady=false;
const frame=el('installer'), usbChoice=el('usb-kind');
const installPage=()=>['slots','fw'].includes(document.body.dataset.page);
function warn(message=''){
  el('alerts').hidden=!message;
  el('alerts').textContent=message;
}
for(const item of usbChoice.options)if(item.value!=='auto')item.disabled=!support[item.value];
usbChoice.options[0].text='自动选择 · '+(support[defaultUsb]?(defaultUsb==='usb'?'WebUSB':'Web Serial'):'不可用');
el('capabilities').textContent='浏览器接口　'+['serial','usb','ble'].map((k,i)=>['Web Serial','WebUSB','蓝牙'][i]+(support[k]?' ✓':' ×')).join('　');
const unsupported=!Object.values(support).some(Boolean)
 ? '此浏览器无法直连手台。安卓请使用 Chrome，电脑请使用支持设备接口的 Chrome 或 Edge。可直接使用地图、过境和 WAV 解码。' : '';

let reconnectTask, attempts=0, resumeAudio=false, resumeMonitor=false;
const reconnect=el('reconnect');
try{
  reconnect.checked=localStorage.getItem('k10.reconnect')!=='false';
  const saved=localStorage.getItem('k10.report');
  if(['stock','kiss','nmea'].includes(saved))mode.value=saved;
}catch{}
mode.addEventListener('change',()=>{try{localStorage.setItem('k10.report',mode.value)}catch{}});
reconnect.addEventListener('change',()=>{try{localStorage.setItem('k10.reconnect',String(reconnect.checked))}catch{}});
function cancelReconnect() {
  clearTimeout(reconnectTask);
  reconnectTask=null;
  attempts=0;
  resumeAudio=false;resumeMonitor=false;
}
function retryLink(){
  if(!reconnect.checked || disconnecting || attempts>=12) {
    cancelReconnect();
    updateConnection();
    return;
  }
  attempts++;
  showStatus(radioStatus,'蓝牙已断开，正在重连 '+attempts+' / 12');
  reconnectTask=setTimeout(()=>{reconnectTask=null;void connect('ble',true)},Math.min(15000,attempts*1800));
  updateConnection();
}
reconnect.onchange=()=>{ if(!reconnect.checked){cancelReconnect();updateConnection()} };

const logs=[];
function log(text) {
  const line=new Date().toLocaleTimeString('zh-CN',{hour12:false})+' '+text;
  if(logs[0]===line)return;
  logs.unshift(line);
  if(logs.length>60) logs.length=60;
  el('diagnostics').textContent=logs.join('\n');
  el('log-count').textContent=logs.length;el('last-log').textContent=logs[0]||'';
}
el('log-clear').onclick=()=>{logs.length=0;el('diagnostics').textContent=el('last-log').textContent='';el('log-count').textContent='0'};
el('log-copy').onclick=async()=>{try{await navigator.clipboard.writeText(logs.join('\n'));el('log-copy').textContent='已复制';setTimeout(()=>el('log-copy').textContent='复制',1600)}catch{warn('请选中日志后手动复制。')}};

function showStatus(element, value, isError = false) {
  if(value && (element===radioStatus || isError || element.id==='live-note')) log(value);
  if(element===radioStatus)warn(isError ? value : unsupported);
  if(isError && element===el('live-note') && document.body.dataset.page==='media')warn(value);
  element.textContent = value;
  element.dataset.error = String(isError);
}

const livePanel = bindLivePanel(el, showStatus);
const handset=bindHandset(el,showStatus,livePanel,log);
const channelsPanel = bindChannels(el, showStatus, livePanel.safeToEdit, livePanel.pendingAudioStop);
const satellitePanel = bindSatellitePanel(el, showStatus, livePanel);

const stations=bindStations(el,livePanel,displayReport,showStatus);
const settingsPanel=bindSettings(el,showStatus,livePanel,displayReport);
const map=bindMap(el,stations,livePanel,navigate);
window.workbenchInstaller={
  mode:()=>usbChoice.value, tab:()=>document.body.dataset.page,
  canOpen:()=>installPage() && !active && !opening && !disconnecting && !reconnectTask,
  async slots(){
    if(!active?.wired)return null;
    const owner=active;
    if(!owner.identity || owner.configBusy || owner.audioActive || owner.mirrorAudio || owner.stoppingAudio ||
        owner.unconfirmedAudio || owner.mirrorTalking || livePanel.status()?.control)throw Error('请等待握手完成并结束收音、调频或短波。');
    await handset.shutdown();
    await owner.tail;
    if(owner!==active || owner.closed)throw Error('USB 已断开');
    owner.configBusy=true;
    return {
      get opened(){return !owner.closed && active===owner},
      async exchange(body) {
        if(!this.opened || !owner.configBusy)throw Error('USB 已断开');
        return owner.slotCommand(body);
      },
      async close(){owner.configBusy=false;}
    };
  },
  log, link(on){slotLink=on;updateConnection()},
  busy(on){maintenanceBusy=on;updateConnection()},
  action(action){
    if(action==='reloading'){frameReady=false;return;}
    if(action==='ready'){frameReady=true;updateConnection();void autoSlots();return;}
    if(['slots','mirror','fw'].includes(action))void navigate(action);
  }
};
async function autoSlots(){
  if(document.body.dataset.page!=='slots' || !active?.wired || !active.identity || !frameReady || maintenanceBusy || slotLink)return;
  await handset.shutdown();
  if(document.body.dataset.page==='slots' && active?.wired && !maintenanceBusy && !slotLink)frame.contentWindow.slotConnection?.(true);
}
function updateConnection() {
  const connected=!!active && !opening;
  const pending=!!opening || !!reconnectTask;
  const busy=maintenanceBusy || disconnecting;
  const installer=installPage();
  const state=maintenanceBusy?'传输中':pending?'正在连接':slotLink?'已连接 · USB':
    connected?'已连接 · '+(active.wired?'USB':'蓝牙'):'未连接';
  el('link').textContent=state;
  el('link').title=active?.identity||'';
  document.body.dataset.link = pending || maintenanceBusy ? 'pending' : connected || slotLink ? 'on' : 'off';
  document.querySelector('.connect-actions').hidden=Boolean(active||pending||slotLink);
  usb.disabled=busy || (installer && !frameReady) || (!support.usb && !support.serial);
  ble.disabled=busy || !support.ble;
  ble.title=support.ble?'选择手台':'此浏览器未开放蓝牙接口';
  disconnect.hidden=!active && !pending && !slotLink;
  disconnect.disabled=busy;
  disconnect.textContent=pending?'取消连接':'断开连接';
  usbChoice.disabled=mode.disabled=passive.disabled=!!active||pending||slotLink||busy;
  for(const b of document.querySelectorAll('[data-page],#setup'))b.disabled=busy;
  if(installer && (active&&!active.wired || pending))warn('安装应用需要有线 USB。请先从顶部断开蓝牙，再选择 USB。');
  else if(installer && !support.usb && !support.serial)warn('此浏览器未开放 USB 接口。可预览和下载应用，写入请使用 USB 直连。');
}

function bindConnection(session) {
  livePanel.bind(session);
  stations.bind(session);
  handset.bind(session);
  channelsPanel.bind(session);
  satellitePanel.bind(session);
  settingsPanel.bind(session);
}

function clearConnection() {
  opening?.abort();
  opening = null;
  if(slotLink && active?.wired)void frame.contentWindow.endSlots?.();
  const old = active;
  active = null;
  old?.close();
  bindConnection(null);
  updateConnection();
}

function filterReport(entry) {
  const filter = el('report-filter').value;
  entry.hidden = filter !== 'all' && entry.dataset[filter] !== 'true';
}

function displayReport(report) {
  stations.remember(report);
  const entry = document.createElement('li');
  const title = document.createElement('strong');
  const receivedAt = report.at ? new Date(report.at).toLocaleString('zh-CN',{hour12:false}) : new Date().toLocaleTimeString('zh-CN',{hour12:false});
  title.textContent = `${report.origin || ''} ${receivedAt} · ${report.type === 'gps' ? '手台定位' : report.source}`;
  entry.append(title);
  entry.dataset.message = String(Boolean(report.message));
  entry.dataset.position = String(Number.isFinite(report.latitude) && Number.isFinite(report.longitude));
  filterReport(entry);
  if (report.message || report.info) {
    const line = document.createElement('span');
    line.textContent = report.message || report.info;
    entry.append(line);
  }
  if (Number.isFinite(report.latitude) && Number.isFinite(report.longitude)) {
    const { latitude, longitude } = report;
    const lat = latitude.toFixed(6), lon = longitude.toFixed(6);
    const link = document.createElement('a');
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.href = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}`;
    link.textContent = `${lat}, ${lon} · 地图 ↗`;
    entry.append(link);
  }
  if (Number.isFinite(report.altitude)) {
    const altitude = document.createElement('span');
    altitude.textContent = `海拔 ${report.altitude.toFixed(1)} m`;
    entry.append(altitude);
  }
  reports.prepend(entry);
  if (reports.children.length > 100) reports.lastElementChild.remove();
  el('clear').disabled = false;
  reportStatus.textContent = report.origin ? '最新记录 · '+report.origin : '正在接收手台上报';
}

async function connect(transportKind,retrying=false,existing=null) {
  if(!retrying) cancelReconnect();
  const wired = transportKind === 'serial';
  if (active || opening || disconnecting || slotLink || maintenanceBusy) return;
  const operation = new AbortController();
  opening = operation;
  updateConnection();
  showStatus(radioStatus, wired?'正在打开 USB…':'选择手台并连接…');
  try {
    const options = { transport: transportKind, reconnect:retrying, signal: operation.signal, timeoutMs: 12000 };
    const transport = existing ?? await openRadio({...options,onRetry:()=>log('USB 暂时被占用，正在重试')});
    log(wired ? "USB 已打开，正在握手" : "FFF3 已订阅，正在连接手台");
    if (opening !== operation) { await transport.close(); return; }
    const session = new RadioSession(transport, {
      mode: wired ? 'stock' : mode.value,
      onLog: text => { if(active===session)log(text); },
      onReport: report => { if (active === session) {displayReport(report);stations.received(session,report);} },
      onAudio: (command, data) => { if (active === session) livePanel.onAudio(command, data); },
      onDisconnect: error => {
        if (active !== session) return;
        const retry = !wired && !disconnecting && (retrying || opening !== operation);
        if(retry){
          resumeAudio=resumeAudio || session.audioActive;
          resumeMonitor=resumeMonitor || !!(session.mirrorAudio?.active && !session.mirrorChanging && !document.hidden);
        }
        if (opening === operation && session.identity) opening = null;
        else if (opening === operation) {
          clearConnection();
          showStatus(radioStatus, error.message || '连接已断开', true);
          if(retry)retryLink();
          return;
        }
        clearConnection();
        showStatus(radioStatus, error.message || '连接已断开', true);
        reportStatus.textContent = '连接后接收手台上报。';
        if(retry)retryLink();
      },
    });
    active = session;
    if (!wired && passive.checked) {
      showStatus(radioStatus, '已连接蓝牙 · 仅接收上报');
    } else {
      const firmware = await session.identify();
      if (active !== session) return;
      showStatus(radioStatus, `已连接 · ${firmware} · ${wired ? 'USB' : '蓝牙'}`);
    }
    session.recoverMirror=!!(retrying&&resumeMonitor);
    session.resumeMonitor=retrying && resumeMonitor && document.body.dataset.page==='mirror' && !document.hidden;
    bindConnection(session);
    if (session.identity) livePanel.startPolling(retrying && resumeAudio);
    if(wired)void autoSlots();
    cancelReconnect();
    reportStatus.textContent = wired ? '等待手台 APRS 数据' : `等待 ${mode.selectedOptions[0].textContent} 数据`;
  } catch (error) {
    if (opening === operation) {
      clearConnection();
      const message = error.name === 'NotFoundError' ? '已取消连接'
        : error.message;
      showStatus(radioStatus, message, error.name !== 'NotFoundError');
      if(retrying)retryLink();
    }
  } finally {
    if (opening === operation) opening = null;
    updateConnection();
  }
}

ble.addEventListener('click', () => connect('ble'));
usb.addEventListener('click',()=>{
  if(document.body.dataset.page==='slots')frame.contentWindow.slotConnection?.(true);
  else if(document.body.dataset.page==='fw')frame.contentDocument?.getElementById('fw-main')?.click();
  else void connect('serial');
});
disconnect.addEventListener('click', async () => {
  if(disconnecting || maintenanceBusy)return;
  if(slotLink){await frame.contentWindow.endSlots();if(!active)return;}
  cancelReconnect();
  disconnecting = true;
  updateConnection();
  try {
    if (!opening) {
      await handset.shutdown();
      const wasTracking = satellitePanel.shutdown();
      await livePanel.shutdown(wasTracking);
    }
  } catch { /* The radio also restores its state on link loss. */ }
  finally {
    disconnecting = false;
    clearConnection();
    showStatus(radioStatus, '已断开');updateConnection();
    reportStatus.textContent = '蓝牙连接后接收手台上报。';
  }
});
el('clear').addEventListener('click', () => {
  reports.replaceChildren();
  el('clear').disabled = true;
});

el('report-filter').addEventListener('change', () => [...reports.children].forEach(filterReport));
globalThis.addEventListener('pagehide', ()=>{ cancelReconnect();clearConnection(); });

const pages=[...document.querySelectorAll('[data-page]')];
async function navigate(name) {
  if (name === 'mirror' && document.body.dataset.page === 'satellite' && satellitePanel.tracking()) name = 'radio';
  if(!pages.some(b=>b.dataset.page===name) || maintenanceBusy || disconnecting)return;
  if(installPage() && frameReady && frame.contentDocument.querySelector('#flasher[open]')){
    frame.contentDocument.querySelector('#fw-close').click();
  }
  let carried;
  if(installPage() && !['slots','fw'].includes(name) && slotLink){
    disconnecting=true;updateConnection();
    try{carried=await frame.contentWindow.endSlots(true);}
    catch(e){warn(e.message);return;}
    finally{disconnecting=false;updateConnection();}
  }
  if(!frame.hidden && frameReady && !['slots','fw'].includes(name)) frame.contentWindow.showTab?.('slots');
  if(name!=='mirror'){resumeMonitor=false;if(active)active.resumeMonitor=false;}
  const main=['radio','media'].includes(name)?'mirror':name;
  document.body.dataset.page=name;
  if(carried)void connect('serial',false,carried);
  for(const button of pages)button.setAttribute('aria-pressed',String(button.dataset.page===(button.closest('.radio-nav')?main:name)));
  for(const section of document.querySelectorAll('[data-view]'))section.classList.toggle('elsewhere',section.dataset.view!==name);
  el('alerts').hidden=true;warn(unsupported);
  document.querySelector('.subline').hidden=main!=='mirror';
  frame.hidden=!installPage();
  if(installPage()){
    if(!frame.hasAttribute('src'))frame.src='./installer/index.html?edition=workbench&v=115';
    else if(frameReady){frame.contentWindow.showTab?.(name);if(name==="slots")void autoSlots();}
  }
  updateConnection();
  if(location.hash!=='#'+name)history.replaceState(null,'','#'+name);
  window.scrollTo(0,0);
  window.dispatchEvent(new CustomEvent('k10-page',{detail:name}));
}
for(const button of pages)button.onclick=()=>navigate(button.dataset.page);
el('setup').onclick=()=>navigate('settings');
el('show-media').onclick=()=>navigate('media');
el('station-map').addEventListener('click',()=>map.fitStations());
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    resumeMonitor=false;
    if(active)active.resumeMonitor=false;
    dispatchEvent(new Event('k10-background'));
  }
});
const initial=location.hash.slice(1);
bindConnection(null);
navigate(pages.some(b=>b.dataset.page===initial)?initial:'mirror');

// Navigation and the installer still work when service workers are unavailable.
if ('serviceWorker' in navigator && location.protocol==='https:')
  navigator.serviceWorker.register('./offline.js').catch(()=>{});
