// SPDX-License-Identifier: MIT
import { formatMHz, parseMHz } from './core/encoding.mjs';
import { channelSettings, decodeChannel } from './protocol/radio.mjs';
import { MobileBluetooth } from './protocol/mobile.mjs';

const editable = ['name', 'frequency', 'offset', 'direction', 'modulation', 'bandwidth', 'power', 'squelch', 'aprs'];

function csvCell(value) {
  // Protect names that spreadsheet apps could interpret as formulas.
  const cell = String(value);
  return '"' + (/^[\s]*[=+\-@]/u.test(cell) ? "'" : '') + cell.replaceAll('"', '""') + '"';
}

export function channelCsv(rows) {
  const columns = ['信道', '名称', '接收频率 MHz', 'APRS 接收'];
  return '\ufeff' + [columns, ...rows.map(row =>
    [row.number, row.name, formatMHz(row.frequency), row.aprs ? '开' : '关'])].map(line =>
    line.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export function bindChannels(el, showStatus, canSave = () => true, pendingAudioStop = () => null) {
  const read = el('read-channels'), status = el('channel-status'), dialog = el('channel-editor');
  const extra=el('edit-step') ? ['step','busyLock','reverse','rxTone','txTone'] : [];
  if (extra.length) for (const [i,k] of [1,1.5,2,2.5,5,6.25,8.33,9,10,12.5,15,20,25].entries())
    el('edit-step').add(new Option(String(k),String(i)));
  const fields = new Map([...editable,...extra].map(field => [field, el(`edit-${field}`)]));
  let session, rows = [], editing, reading = false, saving = false;

  function render() {
    el('channel-table').hidden = el('channel-actions').hidden = !rows.length;
    const table = el('channel-rows');
    table.replaceChildren();
    const filter = el('channel-filter').value.trim().toLowerCase();
    for (const row of rows) {
      if (filter && ![row.number, row.name, formatMHz(row.frequency)].some(text => String(text).toLowerCase().includes(filter))) continue;
      const tr = table.insertRow();
      for (const value of [row.number, row.name || '—', formatMHz(row.frequency), row.aprs ? '开启' : '关闭'])
        tr.insertCell().textContent = value;
      const edit = document.createElement('button');
      edit.className = 'secondary';
      edit.type = 'button';
      edit.textContent = '编辑';
      edit.setAttribute('aria-label', `编辑信道 ${row.number}`);
      edit.addEventListener('click', () => openEditor(row));
      tr.insertCell().append(edit);
    }
    if (rows.length && table.rows.length === 0) {
      const empty = table.insertRow().insertCell();
      empty.colSpan = 5;
      empty.textContent = '没有符合筛选条件的信道';
    }
  }

  function bind(next) {
    session = next;
    editing = null;
    reading = saving = false;
    if (dialog.open) dialog.close();
    rows = [];
    el('channel-filter').value = '';
    render();
    read.disabled = !next?.identity || next.locked;
    if(el('channel-add'))el('channel-add').disabled=read.disabled;
    status.textContent = next?.locked ? '手台设有密码，请用写频工具授权。' :
      '连接后读取指定范围的信道。';
  }

  function openEditor(row) {
    if (!session || !session.identity || session.locked || saving) return;
    const before = channelSettings(row.raw);
    for(const [name,index] of [['rxTone',10],['txTone',11]]) {
      const raw=new DataView(row.raw.buffer,row.raw.byteOffset);
      before[name]=row.raw[index]===1 ? String(raw.getUint32(index*4,true)/10) : '';
      if (extra.length) el('edit-'+name).placeholder= [2,3].includes(row.raw[index])?'保留 DCS':'关闭';
    }
    editing = { row, before, session };
    el('edit-title').textContent = `编辑信道 ${row.number}`;
    for (const [name, input] of fields) {
      for (const option of input.querySelectorAll('option[data-raw]')) option.remove();
      if (input.tagName === 'SELECT' && ![...input.options].some(o => Number(o.value) === before[name])) {
        const option = new Option(`保留原值 ${before[name]}`, String(before[name]));
        option.dataset.raw = 'true';
        input.add(option);
      }
      input.value = name === 'frequency' || name === 'offset' ? formatMHz(before[name]) : before[name];
      input.disabled = false;
    }
    showStatus(el('edit-status'), '');
    el('edit-save').disabled = el('edit-cancel').disabled = false;
    if(row.empty){
      el('edit-title').textContent='新建信道 '+row.number;
      el('edit-frequency').value='';
    }
    dialog.showModal();
    const body=dialog.querySelector('.editor-body');
    if(body)body.scrollTop=0;
  }

  if(el('channel-add')) el('channel-add').onclick=async()=>{
    const owner=session;
    if(!owner || reading || saving || owner.configBusy || !canSave()) {showStatus(status,'请先结束其他操作。',true);return;}
    reading=read.disabled=owner.configBusy=true;
    try {
      const row=await owner.freeChannel();
      if(session===owner) openEditor(row);
    } catch(e) {if(session===owner)showStatus(status,e.message,true);}
    finally{owner.configBusy=false;if(session===owner)reading=read.disabled=false;}
  };
  el('channel-form').addEventListener('submit', async event => {
    event.preventDefault();
    const current = session;
    if (!current?.identity || current.locked || reading) return;
    const first=el('first').valueAsNumber, count=el('count').valueAsNumber;
    // SSTV finalizes the local WAV before the radio acknowledges audio OFF.
    // Wait only for that in-flight stop, without holding the config lock.
    const stop = pendingAudioStop();
    if (stop) {
      reading = read.disabled = true;
      showStatus(status,'正在等待手台关闭收音…');
      try {
        await stop;
      } catch (error) {
        if (session === current) showStatus(status,error.message,true);
        return;
      } finally {
        if (session === current) {reading=false; read.disabled=current.closed;}
      }
      if (session !== current || current.closed || current.locked || document.body.dataset.page !== 'channels') return;
      if (current.unconfirmedAudio) {
        showStatus(status,'手台尚未确认关闭收音，请先重试关闭。',true);
        return;
      }
      if (first!==el('first').valueAsNumber || count!==el('count').valueAsNumber) {
        showStatus(status,'信道范围已更改，请重新读取。');
        return;
      }
    }
    if (!canSave() || current.configBusy) {showStatus(status,'请先退出调频、收音或设置读写。',true);return;}
    reading = read.disabled = current.configBusy = true;
    showStatus(status, '正在读取…');
    try {
      const result = await current.channels(first, count, (done, total) => {
        if (session === current) showStatus(status, `读取 ${done} / ${total}`);
      });
      if (session !== current) return;
      rows = result;
      render();
      showStatus(status, rows.length ? `已读取 ${rows.length} 个信道` : '该范围内没有已保存的信道');
    } catch (error) {
      if (session === current) showStatus(status, error.message, true);
    } finally {
      current.configBusy=false;
      if (session === current) { reading = false; read.disabled = current.closed; }
    }
  });
  el('channel-filter').addEventListener('input', render);
  el('channel-export').addEventListener('click', async () => {
    const blob = new Blob([channelCsv(rows)], { type: 'text/csv;charset=utf-8' });
    try {
      if (MobileBluetooth.available) await MobileBluetooth.withFile('save-media', blob, 'K10-Channels.csv');
      else {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'K10-Channels.csv';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      }
    } catch (error) { showStatus(status, error.message, true); }
  });

  dialog.addEventListener('cancel', event => { if (saving) event.preventDefault(); });
  el('edit-cancel').addEventListener('click', () => dialog.close());
  el('edit-channel-form').addEventListener('submit', async event => {
    event.preventDefault();
    const target = editing;
    if (!target || saving) return;
    if (!canSave() || target.session.configBusy) {
      showStatus(el('edit-status'), '请先结束实时调频、接收音频或短波收听。', true);
      return;
    }
    saving = target.session.configBusy = true;
    el('edit-save').disabled = el('edit-cancel').disabled = true;
    for (const input of fields.values()) input.disabled = true;
    showStatus(el('edit-status'), '正在核对原信道…');
    try {
      const changes = {};
      for (const [name, input] of fields) {
        if (name==='rxTone' || name==='txTone') {
          const value=input.value.trim();
          if (!value || value===target.before[name]) continue;
          if (!/^\d{1,3}(?:\.\d)?$/.test(value)) throw Error('亚音最多保留一位小数');
          changes[name]=Math.round(Number(value)*10);
          continue;
        }
        const value = name === 'name' ? input.value : (name === 'frequency' || name === 'offset') ?
          parseMHz(input.value) : input.type === 'number' ? input.valueAsNumber : Number(input.value);
        if (value !== target.before[name]) changes[name] = value;
      }
      const result = await target.session.saveChannel(target.row, changes);
      if (editing !== target || session !== target.session) return;
      const updated = { ...decodeChannel(result.record,target.row.number), raw:result.record, attribute:result.attribute };
      if(target.row.empty) {
        rows.push(updated);
        rows.sort((a,b)=>a.number-b.number);
        el('channel-filter').value='';
      }
      rows = rows.map(row => row.number === updated.number ? updated : row);
      render();
      dialog.close();
      showStatus(status, result.reloaded ? '信道已写入，手台已重新载入。' :
        result.saved ? result.reloadError ? `信道已写入。重新载入失败 · ${result.reloadError}` :
          '信道已写入并回读。切换手台信道后载入设置。' : '信道没有需要写入的改动。');
    } catch (error) {
      if (editing === target) showStatus(el('edit-status'), error.message, true);
    } finally {
      target.session.configBusy=false;
      if(session!==target.session)return;
      saving = false;
      el('edit-save').disabled = el('edit-cancel').disabled = false;
      for (const input of fields.values()) input.disabled = false;
    }
  });
  return { bind };
}
