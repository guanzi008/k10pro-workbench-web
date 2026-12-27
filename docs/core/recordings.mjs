// SPDX-License-Identifier: MIT
const LIMIT = 12;

export function openRecordings(name='k10-workbench-audio') {
  return new Promise(resolve => {
    if (!globalThis.indexedDB) { resolve(null); return; }
    const request = globalThis.indexedDB.open(name, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('clips', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = request.onblocked = () => resolve(null);
  }).catch(() => null);
}

export async function recentRecordings(db) {
  if (!db) return [];
  return new Promise(resolve => {
    const recent = [];
    const cursor = db.transaction('clips').objectStore('clips').openCursor(null, 'prev');
    cursor.onsuccess = () => {
      if (!cursor.result || recent.length === LIMIT) { resolve(recent); return; }
      recent.push(cursor.result.value);
      cursor.result.continue();
    };
    cursor.onerror = () => resolve([]);
  }).catch(() => []);
}

export function storeRecording(db, recording) {
  if (!db) return Promise.reject(new Error('录音已保留在当前会话，可立即保存 WAV。'));
  return new Promise((resolve, reject) => {
    const tx = db.transaction('clips', 'readwrite'), store = tx.objectStore('clips');
    store.put(recording);
    const cursor = store.openCursor(null, 'prev');
    let count = 0;
    cursor.onsuccess = () => {
      if (!cursor.result) return;
      if (++count > LIMIT) cursor.result.delete();
      cursor.result.continue();
    };
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(new Error('录音已保留在当前会话，可立即保存 WAV。'));
  });
}

export function deleteRecording(db, id) {
  if (!db) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('clips', 'readwrite');
    tx.objectStore('clips').delete(id);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(new Error('未能删除已保存的录音'));
  });
}
