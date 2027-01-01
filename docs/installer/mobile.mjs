// SPDX-License-Identifier: MIT
import {run,connect,disconnect,connected,slots,installer} from './app.mjs?v=sync114';
const $=id=>document.getElementById(id);
const host=window.K10Installer=window.parent.workbenchInstaller;
if(!host){location.replace('../#slots');throw Error('请从工作台进入槽位管理。');}
const make=(tag,text,cls)=>{
  const el=document.createElement(tag);
  el.textContent=text;
  if(cls)el.className=cls;
  return el;
};
const action=(text,click)=>Object.assign(make('button',text),{onclick:click});
const menu=make('section','','app-tools');
const title=make('h2','应用与资源');
const grid=make('div','','slot-list');
const before=$('connection');
before.insertBefore(grid,$('status'));
menu.append(title,make('p','手台正常开机后从顶部连接 USB，自动核对资源。'));
before.prepend(menu);
$('first').querySelector('h1').textContent='安装主固件';
$('first').querySelector('p').textContent='选择适合手台的版本。首次使用请先备份。';
const steps=make('section','','mobile-steps');
steps.append(make('h3','USB 安装步骤'),make('p','1　手台关机，按住 PTT 开机进入升级模式。'),
  make('p','2　用 USB 数据线连接电脑或手机，核对版本后写入。'),
  make('p','3　正常开机，切到槽位页连接并补装资源。'),
  action('操作视频',()=>$('guide-dialog').showModal()),action('前往槽位',()=>host.action('slots')));
$('first').append(steps);
const link=make('div','','slot-note');
before.append(link);
let prior='',busy=false;
window.setBusy=value=>{
  busy=value;
  host.busy(value);
};
function sync(){
  const active=connected();
  const labels=slots.map(x=>x?.name||'');
  const key=JSON.stringify([active,installer?.version,installer?.resourcesReady,installer?.workbenchConflict,installer?.inventory,labels,$('used').textContent]);
  if(prior===key)return;
  prior=key;
  grid.replaceChildren();
  if(active)for(let i=0;i<16;i++){
    const item=slots[i];
    const b=action(String(i+1).padStart(2,'0'),()=>{
      $('search').value=item?.name||'';
      $('filters').lastElementChild.click();
      $('catalog').scrollIntoView();
    });
    b.disabled=!item;
    b.setAttribute('aria-label','槽 '+(i+1)+(item?' · '+item.name:''));
    if(item){b.className='filled';b.title=item.name;}
    else if(!installer.available(i))b.className='reserved-slot';
    grid.append(b);
  }
  title.textContent=active?'手台应用槽 · '+labels.filter(Boolean).length+' / 16':'应用与资源';
  link.textContent=active?'点亮的槽位可查看已装应用。长按手台 8 键打开应用列表。':'';
  host.link(active,active && [15,17,19,21].includes(installer.version) && installer.resourcesReady && !installer.workbenchConflict);
}
new MutationObserver(sync).observe($('inventory'),{attributes:true,childList:true,subtree:true});
const messages=new MutationObserver(entries=>{
  for(const el of new Set(entries.map(e=>e.target))){
    const text=el.textContent.trim();
    if(text && !text.match(/正在核对.*\d+|已写入 \d+|^\d+ \/ /))host.log(text.slice(0,150));
  }
});
for(const id of ['status','fw-state','transfer-title','transfer-note'])messages.observe($(id),{childList:true});
window.showTab=tab=>{
  if(busy && tab!=='slots')return;
  for(const el of document.querySelectorAll('dialog[open]'))el.close();
  document.body.dataset.tab=tab;
  window.scrollTo(0,0);
  if(tab==='slots')sync();
};
window.connectForSlots=()=>{
  if(!busy && !document.querySelector('dialog[open]'))host.action('connectSlots');
};
window.slotConnection=on=>{
  if(busy || on===connected())return;
  run(on?connect:disconnect);
};
window.serialLost=id=>window.dispatchEvent(new CustomEvent('disconnect',{detail:id}));
window.installerBack=()=>{
  const dialog=document.querySelector('dialog[open]');
  if(dialog && (!busy || dialog.id==='modal'))dialog.close();
  else if(!busy) host.action('mirror');
};
// In a browser, anchor downloads and the native file picker work directly.
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');
  if(a && !a.hasAttribute('download') && !a.getAttribute('href').startsWith('#')){
    a.target='_blank';a.rel='noopener noreferrer';
  }
},true);
window.endSlots=async(keep=false)=>{
  if(busy)return;
  const link=keep&&connected()&&[15,17,19,21].includes(installer.version)&&installer.resourcesReady&&!installer.workbenchConflict
    ?installer.transport.handoff?.():null;
  await disconnect();sync();
  return link;
};
// Keep the selected flash target independent of the connected radio's ABI.
window.showTab(host?.tab()||'slots');
sync();host.action('ready');
function sizeDialogs(){
  const h=Math.floor(visualViewport?.height||innerHeight);
  if(h>0) document.documentElement.style.setProperty('--dialog-height',Math.floor(h*.92)+'px');
}
window.addEventListener('resize',sizeDialogs);
window.visualViewport?.addEventListener('resize',sizeDialogs);
sizeDialogs();
