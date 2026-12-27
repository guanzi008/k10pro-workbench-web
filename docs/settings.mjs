// SPDX-License-Identifier: MIT
import {calibration, general, history, readSettings, saveSettings, syncTime} from './protocol/phone-settings.mjs';
import {MobileBluetooth} from './protocol/mobile.mjs';

export function bindSettings(el, status, panel, receive) {
  let radio, baseline, location, busy=false;
  const note=el('settings-note'), fields=el('settings-fields');
  const buttons=document.querySelectorAll('[data-cps]');
  const update=()=>{
    fields.disabled=!baseline || busy;
    for(const button of buttons)
      button.disabled=busy || !radio?.identity || radio.locked || (button.id==='settings-write' && !baseline);
  };
  async function perform(fn) {
    const target=radio;
    if(!target || busy) return;
    if(!panel.safeToEdit()) {status(note,'请先退出收音、短波或临时调频。',true);return;}
    busy=target.configBusy=true;
    update();
    const report=(msg,bad=false)=>{if(target===radio)status(note,msg,bad)};
    report('正在与手台通信…');
    try {await fn(target,report);}
    catch(e) {report(e.message,true);}
    finally {target.configBusy=false;if(target===radio){busy=false;update();}}
  }
  el('settings-read').onclick=()=>perform(async(r,report)=>{
    const raw=await readSettings(r);
    if(r!==radio) return;
    baseline=raw;
    for(const [name,value] of Object.entries(general(raw))) {
      const control=el('setting-'+name);
      if(typeof value==='boolean') control.checked=value;
      else control.value=value;
    }
    report('已读取设置。修改后点「写入并回读」。');
  });
  el('settings-write').onclick=()=>perform(async(r,report)=>{
    const values={};
    for(const name of Object.keys(general(baseline))) {
      const control=el('setting-'+name);
      values[name]=control.type==='checkbox'?control.checked:control.value;
    }
    const saved=await saveSettings(r,baseline,values);
    if(r===radio) baseline=saved;
    report('设置已写入并回读。部分选项需手台重新开机载入。');
  });
  el('calibration-backup').onclick=()=>perform(async(r,report)=>{
    const bytes=await calibration(r,(done,total)=>report('读取校准数据 '+done+' / '+total));
    if(r!==radio) return;
    await MobileBluetooth.withFile('save-media',new Blob([bytes]),'K10-calibration-'+Date.now()+'.bin');
    report('校准数据共 4096 字节，已打开分享菜单。');
  });
  el('history-read').onclick=()=>perform(async(r,report)=>{
    const entries=await history(r,(done,total)=>report('读取 APRS 记录 '+Math.round(done*100/total)+'%'));
    if(r!==radio)return;
    for(const item of entries) receive(item);
    report('已读取 '+entries.length+' 条机身记录。');
  });
  addEventListener('k10-sensors',({detail:d})=>{
    if(Number.isFinite(d.lat) && Number.isFinite(d.lon)) location={...d,time:Date.now()};
  });
  el('time-sync').onclick=()=>perform(async(r,report)=>{
    const fix=el('time-location').checked;
    if(fix && (!location || Date.now()-location.time>300000)) throw Error('请先在卫星页点「手机定位」，再同步位置。');
    await syncTime(r,fix?location:null);
    report(fix?'已同步时钟和手机位置。':'已同步时钟。');
  });
  update();
  return {bind(next) {
    radio=next;busy=false;baseline=null;
    el('time-location').checked=false;
    for(const id of ['first','second']) el('setting-'+id).value='';
    status(note,next?.identity?'点「读取设置」获取手台当前配置。':'连接手台后可用。');
    update();
  }};
}
