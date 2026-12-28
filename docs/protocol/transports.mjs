// SPDX-License-Identifier: MIT
import { bytes, ProtocolError } from './frame.mjs';

const unavailable = name => new ProtocolError(`${name} is unavailable in this browser or context`, 'API_UNAVAILABLE');
const disconnected = () => new ProtocolError('Device transport disconnected', 'DISCONNECTED');
const assertOpen = transport => { if (!transport.opened) throw disconnected(); };
const cancelled = () => new ProtocolError('Connection cancelled', 'CANCELLED');
const signalError = signal => signal?.reason instanceof ProtocolError ? signal.reason : cancelled();
const owners = new WeakMap();

// Invoke the browser chooser immediately, in the originating click/touch task.
// The API has no chooser AbortSignal: ignore a late selection after cancellation.
function waitForBrowser(operation, { signal, onLateValue } = {}) {
  if (signal?.aborted) return Promise.reject(signalError(signal));
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (value, error) => {
      if (settled) return;
      settled = true; signal?.removeEventListener('abort', abort);
      error ? reject(error) : resolve(value);
    };
    const abort = () => finish(null, signalError(signal));
    signal?.addEventListener('abort', abort, { once: true });
    let pending;
    try { pending = operation(); }
    catch (error) { finish(null, error); return; }
    Promise.resolve(pending).then(value => {
      if (settled) { Promise.resolve().then(() => onLateValue?.(value)).catch(() => {}); return; }
      finish(value);
    }, error => finish(null, error));
  });
}

/** Logical close is immediate; unfinished native cleanup keeps its resource owned. */
class ConnectionScope {
  constructor(resource, { signal, timeoutMs = 30000, busyCode = 'CONNECTION_BUSY', retainPendingOpen = false } = {}, cleanup, onStop) {
    if (signal?.aborted) throw signalError(signal);
    if (!Number.isFinite(timeoutMs) || timeoutMs < 1 || timeoutMs > 120000)
      throw new TypeError('Connection timeout must be 1..120000 ms');
    const owner = owners.get(resource);
    if (owner) throw new ProtocolError(owner.active ? 'Device connection is already in use' : 'Device connection is still closing',
      owner.active ? busyCode : 'CONNECTION_CLOSING');
    this.resource = resource; this.cleanup = cleanup; this.onStop = onStop;
    this.finished = new Promise(resolve => { this.finish = resolve; });
    this.retainPendingOpen = retainPendingOpen; this.pendingOpens = 0; this.cleaning = false; this.cleanupAgain = false;
    this.active = true; this.controller = new AbortController(); this.parentSignal = signal;
    owners.set(resource, this);
    this.parentAbort = () => this.close(signalError(signal));
    signal?.addEventListener('abort', this.parentAbort, { once: true });
    this.timer = setTimeout(() => this.close(new ProtocolError('Device connection timed out', 'CONNECTION_TIMEOUT')), timeoutMs);
  }
  guard() { if (!this.active) throw this.error ?? disconnected(); }
  canCleanNative() { const owner = owners.get(this.resource); return !owner || owner === this; }
  releaseOwner() {
    if (!this.active && !this.cleaning && !this.pendingOpens && owners.get(this.resource) === this) {
      owners.delete(this.resource);
      this.finish();
    }
  }
  cleanNative() {
    if (!this.canCleanNative()) return;
    if (this.cleaning) { this.cleanupAgain = true; return; }
    // Late native completion may require another close. Own that cleanup too,
    // so no new open can race an already-issued asynchronous close operation.
    owners.set(this.resource, this); this.cleaning = true;
    const done = () => {
      this.cleaning = false;
      if (this.cleanupAgain) { this.cleanupAgain = false; this.cleanNative(); }
      else this.releaseOwner();
    };
    try {
      const pending = this.cleanup(this);
      if (pending && typeof pending.then === 'function') Promise.resolve(pending).then(done, done);
      else done(); // GATT disconnect is synchronous; BLE can immediately reopen.
    } catch { done(); }
  }
  trackNativeOpen(operation) {
    this.pendingOpens++;
    const done = () => { this.pendingOpens--; this.releaseOwner(); };
    let pending;
    try { pending = operation(); } catch (error) { done(); throw error; }
    return Promise.resolve(pending).then(value => {
      // Serial/USB open can finish after close. Keep its owner until both the
      // native open and its subsequent cleanup settle, without holding the UI.
      if (!this.active) this.cleanNative();
      done(); return value;
    }, error => { done(); throw error; });
  }
  wait(operation, { cleanLate = false } = {}) {
    this.guard();
    const retainOpen = cleanLate && this.retainPendingOpen;
    return waitForBrowser(retainOpen ? () => this.trackNativeOpen(operation) : operation,
      { signal: this.controller.signal, onLateValue: cleanLate && !retainOpen ? () => this.cleanNative() : undefined });
  }
  finishOpening() {
    this.guard(); clearTimeout(this.timer);
    this.parentSignal?.removeEventListener('abort', this.parentAbort);
  }
  close(error = null) {
    if (!this.active) return;
    this.active = false; this.normalClose = error === null; this.error = error ?? disconnected(); clearTimeout(this.timer);
    this.parentSignal?.removeEventListener('abort', this.parentAbort);
    this.controller.abort(this.error); this.onStop?.(this, error);
    // Native close/cancel/abort promises have no portable timeout guarantee.
    // Start best-effort cleanup, but never make cancellation or UI close await it.
    this.cleanNative();
  }
}

/** Each adapter has async read(): Uint8Array|null, write(bytes), close(). One reader only. */
export class WebSerialTransport {
  constructor(port, { baudRate = 38400 } = {}) {
    if (!Number.isInteger(baudRate) || baudRate <= 0) throw new TypeError('Invalid baud rate');
    this.port = port; this.baudRate = baudRate; this.kind = 'serial'; this.opened = false;
    this.protocolProfile = Object.freeze({ wireMode: 'xor', responseChecksum: 'placeholder', maxFrameLength: 383 });
  }
  static async request({ serial = globalThis.navigator?.serial, filters, signal, timeoutMs, ...options } = {}) {
    if (typeof serial?.requestPort !== 'function') throw unavailable('Web Serial');
    const port = await waitForBrowser(() => serial.requestPort(filters ? { filters } : {}), { signal });
    const { onRetry, ...settings } = options;
    const transport = new WebSerialTransport(port, settings);
    // Only retry acquisition of the selected port. No handshake, key or
    // write may be replayed by this loop.
    const delays = [0, 350, 850];
    for (const delay of delays) {
      if (delay) {
        onRetry?.();
        await waitForBrowser(() => new Promise(resolve => setTimeout(resolve, delay)), {signal});
      }
      try {
        return await transport.open({signal, timeoutMs});
      } catch (error) {
        if (signal?.aborted) throw signalError(signal);
        const retry = error.code === 'CONNECTION_CLOSING' ||
          (error.name === 'NetworkError' && !transport.scope?.acquired);
        if (!retry || delay === delays.at(-1)) throw error;
      }
    }
  }
  async open(options = {}) {
    if (this.opened) return this;
    const scope = new ConnectionScope(this.port, { ...options, retainPendingOpen: true }, async record => {
      if (!record.acquired) return;
      await Promise.allSettled([record.reader?.cancel(), record.writer?.abort()]);
      try { record.reader?.releaseLock(); } catch { /* Browser may release on removal. */ }
      try { record.writer?.releaseLock(); } catch { /* Browser may release on removal. */ }
      if (record.canCleanNative()) {
        if (record.signaled) {
          try { await this.port.setSignals({ requestToSend: false, dataTerminalReady: false }); }
          catch { /* The data port still needs closing if the line drops. */ }
        }
        await this.port.close();
        record.released = true;
      }
    }, () => { if (this.scope === scope) this.opened = false; });
    this.scope = scope;
    try {
      await scope.wait(async () => {
        await this.port.open({ baudRate: this.baudRate, dataBits: 8, stopBits: 1, parity: 'none', flowControl: 'none', bufferSize: 4096 });
        scope.acquired = true;
      }, { cleanLate: true });
      // Request DTR for compatible adapters. Some drivers do not expose modem
      // controls even though the serial data streams are available.
      try {
        await scope.wait(() => this.port.setSignals({ requestToSend: false, dataTerminalReady: true }));
        scope.signaled = true;
      } catch (error) {
        scope.guard();
        if (error.name !== 'NetworkError') throw error;
      }
      const { readable, writable } = this.port;
      if (!readable || !writable) throw disconnected();
      scope.reader = readable.getReader(); scope.writer = writable.getWriter();
      scope.finishOpening(); this.reader = scope.reader; this.writer = scope.writer; this.opened = true;
      return this;
    } catch (error) { scope.close(error); throw error; }
  }
  async read() {
    assertOpen(this); const scope = this.scope;
    try {
      const { value, done } = await scope.wait(() => scope.reader.read());
      return done ? null : bytes(value).slice();
    } catch (error) {
      if (scope.normalClose && error === scope.error) return null;
      throw error;
    }
  }
  async write(value) { assertOpen(this); const scope = this.scope, data = bytes(value).slice(); await scope.wait(() => scope.writer.write(data)); }
  async close() {
    const scope = this.scope;
    if (!scope) return true;
    scope.close();
    return waitForRelease(scope);
  }
}

async function waitForRelease(scope) {
  // Navigation must not race native close. A stalled driver must not trap
  // the UI either. Keep ownership until the actual cleanup has finished.
  let timer;
  try {
    await Promise.race([scope.finished, new Promise(resolve => { timer = setTimeout(resolve, 2200); })]);
    return Boolean(scope.released);
  } finally { clearTimeout(timer); }
}

function usbResult(result, operation, expectedBytes) {
  if (result.status !== 'ok' || (expectedBytes !== undefined && result.bytesWritten !== expectedBytes))
    throw new ProtocolError(`USB ${operation}未完成，请检查数据线并重新连接。`, 'USB_TRANSFER_FAILED', { status: result.status });
  return result;
}

/** Stock descriptor profile only. VID/PID is a filter, not proof of radio model. */
export class WebUsbTransport {
  constructor(device, { baudRate = 38400 } = {}) {
    this.device = device; this.baudRate = baudRate; this.kind = 'usb'; this.opened = false;
    this.protocolProfile = Object.freeze({ wireMode: 'xor', responseChecksum: 'placeholder', maxFrameLength: 383 });
  }
  static async request({ usb = globalThis.navigator?.usb, signal, timeoutMs, ...options } = {}) {
    if (typeof usb?.requestDevice !== 'function') throw unavailable('WebUSB');
    const device = await waitForBrowser(() => usb.requestDevice({ filters: [{ vendorId: 0x36b7, productId: 0x0001 }] }), { signal });
    const transport = new WebUsbTransport(device, options);
    return transport.open({ usb, signal, timeoutMs });
  }
  async open(options = {}) {
    if (this.opened) return this;
    const d = this.device;
    if (d.vendorId !== 0x36b7 || d.productId !== 0x0001)
      throw new ProtocolError('请选择正常开机的 K10 Pro。', 'UNKNOWN_USB_PROFILE');
    const usb = options.usb ?? globalThis.navigator?.usb;
    const removed = event => {
      if (event.device === d) scope.close(new ProtocolError('USB 已拔出，请重新连接手台。', 'DISCONNECTED'));
    };
    const scope = new ConnectionScope(d, { ...options, retainPendingOpen: true }, async record => {
      // close() also releases both claimed interfaces and cancels pending IN.
      // releaseInterface() first could block forever on an idle receiver.
      if (record.acquired && record.canCleanNative()) {
        await d.close();
        record.released = true;
      }
    }, () => {
      usb?.removeEventListener?.('disconnect', removed);
      if (this.scope === scope) this.opened = false;
    });
    this.scope = scope;
    usb?.addEventListener?.('disconnect', removed);
    try {
      await scope.wait(async () => { await d.open(); scope.acquired = true; }, { cleanLate: true });
      if (d.configuration?.configurationValue !== 1) await scope.wait(() => d.selectConfiguration(1));
      const comm = d.configuration.interfaces.find(i => i.interfaceNumber === 0);
      const data = d.configuration.interfaces.find(i => i.interfaceNumber === 1);
      const ca = comm?.alternates.find(a => a.interfaceClass === 2 && a.interfaceSubclass === 2);
      const bulk = (a, direction, number) => a.endpoints.some(e => e.type === 'bulk' &&
        e.direction === direction && e.endpointNumber === number && e.packetSize === 64);
      const da = data?.alternates.find(a => a.interfaceClass === 10 && bulk(a,'in',1) && bulk(a,'out',2));
      if (!ca || !da) throw new ProtocolError('未找到 K10 Pro 数据接口，请正常开机后重连。', 'UNKNOWN_USB_PROFILE');
      for (const [iface, alt] of [[comm, ca], [data, da]]) {
        await scope.wait(() => d.claimInterface(iface.interfaceNumber));
        // No SET_INTERFACE for the only/default alternate. The stock CDC
        // descriptor has no other setting and may stall that request.
        if ((iface.alternate?.alternateSetting ?? 0) !== alt.alternateSetting)
          await scope.wait(() => d.selectAlternateInterface(iface.interfaceNumber, alt.alternateSetting));
      }
      const line = new Uint8Array(7);
      new DataView(line.buffer).setUint32(0, this.baudRate, true);
      line[6] = 8;
      for (const [request, value, body] of [[0x20,0,line], [0x22,1,undefined]]) {
        const result = await scope.wait(() => d.controlTransferOut({
          requestType:'class', recipient:'interface', request, value, index:comm.interfaceNumber,
        }, body));
        // Some revisions ignore virtual modem settings. Only the K10 HELLO
        // and application identity can confirm that the data path works.
        if (result.status !== 'stall') usbResult(result, '控制请求', body?.length);
      }
      scope.finishOpening();
      this.opened = true;
      return this;
    } catch (error) { scope.close(error); throw error; }
  }
  async read() {
    assertOpen(this);
    const scope = this.scope;
    try {
      for (let attempt=0; ; attempt++) {
        try {
          const result = usbResult(await scope.wait(() => this.device.transferIn(1, 64)), '读取');
          return result.data ? bytes(result.data).slice() : new Uint8Array();
        } catch (error) {
          if (attempt>=3 || !await this.recover(scope,'in',error,attempt))
            throw new ProtocolError('USB 读取中断（EP81），请松开 PTT 后重新连接。','USB_READ_FAILED');
          // A partial multi-packet response must not consume the next reply.
          this.onReadGap?.();
        }
      }
    } catch (error) {
      if (scope.normalClose && error === scope.error) return null;
      if (!scope.active) throw scope.error;
      throw error;
    }
  }
  async recover(scope,direction,error,attempt) {
    scope.guard();
    if (this.device.opened===false) return false;
    const stalled=error.details?.status==='stall';
    if (!stalled && error.name!=='NetworkError') return false;
    if (stalled) {
      if (!this.device.clearHalt) return false;
      await scope.wait(()=>this.device.clearHalt(direction,direction==='in'?1:2));
    }
    await scope.wait(()=>new Promise(resolve=>setTimeout(resolve,[18,45,90][attempt])));
    return true;
  }
  async write(value) {
    assertOpen(this);
    const data = bytes(value).slice();
    const scope = this.scope;
    try {
      usbResult(await scope.wait(() => this.device.transferOut(2, data)), '写入', data.length);
    } catch (error) {
      if (await this.recover(scope,'out',error,0))
        throw new ProtocolError('USB 写入中断（EP02）','USB_OUT_INTERRUPTED');
      throw error;
    }
  }
  async close() {
    const scope = this.scope;
    if (!scope) return true;
    scope.close();
    return waitForRelease(scope);
  }
}

/** Bounded notification queue: overflow fails instead of silently losing framing bytes. */
export class ByteQueue {
  constructor(maxBytes = 32768) { this.maxBytes = maxBytes; this.items = []; this.length = 0; this.waiter = null; this.closed = false; }
  push(value) {
    if (this.closed) return;
    const data = bytes(value).slice(); if (!data.length) return;
    if (this.waiter) { const w = this.waiter; this.waiter = null; w.resolve(data); return; }
    if (this.length + data.length > this.maxBytes) { this.close(new ProtocolError('Transport input overflow', 'INPUT_OVERFLOW')); return; }
    this.items.push(data); this.length += data.length;
  }
  read() {
    if (this.items.length) { const data = this.items.shift(); this.length -= data.length; return Promise.resolve(data); }
    if (this.error) return Promise.reject(this.error);
    if (this.closed) return Promise.resolve(null);
    if (this.waiter) return Promise.reject(new ProtocolError('Only one transport reader is allowed', 'CONCURRENT_READ'));
    return new Promise((resolve, reject) => { this.waiter = { resolve, reject }; });
  }
  close(error = null) {
    this.closed = true; this.error = error; this.items = []; this.length = 0;
    if (this.waiter) { const w = this.waiter; this.waiter = null; error ? w.reject(error) : w.resolve(null); }
  }
}

function bleUuid(value, key) {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (typeof value !== 'string' || !uuid.test(value.trim()))
    throw new ProtocolError(`Explicit canonical ${key} required`, 'BLE_PROFILE_REQUIRED');
  return value.trim().toLowerCase();
}

/** Whitelist settings, so UI state, BluetoothDevice handles and passwords cannot be exported. */
export function normalizeBleProfile(profile) {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile))
    throw new ProtocolError('BLE profile must be an object', 'BLE_PROFILE_REQUIRED');
  const result = {};
  for (const key of ['serviceUuid', 'writeUuid', 'notifyUuid']) result[key] = bleUuid(profile[key], key);
  if (!['withResponse', 'withoutResponse'].includes(profile.writeMode))
    throw new ProtocolError('Explicit BLE writeMode required', 'BLE_PROFILE_REQUIRED');
  if (!['plain', 'xor'].includes(profile.wireMode) || !['placeholder', 'crc16-x25', 'crc16-x25-or-placeholder'].includes(profile.responseChecksum))
    throw new ProtocolError('Explicit BLE wireMode and responseChecksum required', 'BLE_PROFILE_REQUIRED');
  const size = profile.mtuPayload ?? 20;
  if (!Number.isInteger(size) || size < 1 || size > 244) throw new ProtocolError('BLE payload size must be 1..244', 'BLE_PROFILE_REQUIRED');
  const writeStrategy = profile.writeStrategy ?? 'chunked', interWriteDelayMs = profile.interWriteDelayMs ?? 0;
  const lengthConvention = profile.lengthConvention ?? 'cps-0.56';
  if (!['chunked', 'whole-frame'].includes(writeStrategy) ||
      (writeStrategy === 'whole-frame' && profile.writeMode !== 'withResponse'))
    throw new ProtocolError('BLE whole-frame writes require withResponse', 'BLE_PROFILE_REQUIRED');
  if (!Number.isInteger(interWriteDelayMs) || interWriteDelayMs < 0 || interWriteDelayMs > 1000)
    throw new ProtocolError('BLE frame delay must be 0..1000 ms', 'BLE_PROFILE_REQUIRED');
  if (!['cps-0.56', 'android-k8'].includes(lengthConvention))
    throw new ProtocolError('Explicit K8 request length convention required', 'BLE_PROFILE_REQUIRED');
  return Object.freeze({ ...result, writeMode: profile.writeMode, wireMode: profile.wireMode,
    responseChecksum: profile.responseChecksum, mtuPayload: size, writeStrategy, interWriteDelayMs, lengthConvention });
}

/** APK 1.1.0-68 AOT call/data flow, not a hardware acceptance claim. See docs/ble-profile.md. */
export const DEFAULT_K8_BLE_PROFILE = normalizeBleProfile({
  serviceUuid: '0000ff12-0000-1000-8000-00805f9b34fb',
  writeUuid: '0000fff2-0000-1000-8000-00805f9b34fb',
  notifyUuid: '0000fff3-0000-1000-8000-00805f9b34fb',
  writeMode: 'withResponse', wireMode: 'plain', responseChecksum: 'crc16-x25-or-placeholder',
  writeStrategy: 'whole-frame', interWriteDelayMs: 120, mtuPayload: 20, lengthConvention: 'android-k8',
});

const BLE_PROFILE_FORMAT = 'uv-k10pro-ble-profile';
const BLE_MODEL = 'UV-K10-PRO-K8';

/** A connection configuration is portable; it does not certify the attached radio's model. */
export function serializeBleProfile(profile) {
  return JSON.stringify({ format: BLE_PROFILE_FORMAT, version: 1, model: BLE_MODEL,
    profile: normalizeBleProfile(profile) }, null, 2) + '\n';
}

export function parseBleProfile(text) {
  if (typeof text !== 'string' || text.length > 16384 || new TextEncoder().encode(text).length > 16384)
    throw new ProtocolError('BLE profile must be a JSON file no larger than 16 KiB', 'INVALID_BLE_PROFILE_FILE');
  let document;
  try { document = JSON.parse(text.replace(/^\uFEFF/, '')); }
  catch { throw new ProtocolError('Invalid BLE profile JSON', 'INVALID_BLE_PROFILE_FILE'); }
  if (!document || document.format !== BLE_PROFILE_FORMAT || document.version !== 1 || document.model !== BLE_MODEL)
    throw new ProtocolError('BLE profile format, version or radio model does not match UV-K10 Pro / K8', 'INVALID_BLE_PROFILE_FILE');
  return normalizeBleProfile(document.profile);
}

const GATT_PROPERTIES = Object.freeze(['broadcast', 'read', 'writeWithoutResponse', 'write',
  'notify', 'indicate', 'authenticatedSignedWrites', 'reliableWrite', 'writableAuxiliaries']);

/** Inspect exactly the user-supplied service; never probe candidate UUIDs or send K8 commands. */
export async function discoverBleCharacteristics({ serviceUuid, bluetooth = globalThis.navigator?.bluetooth,
  device: grantedDevice, signal, timeoutMs } = {}) {
  serviceUuid = bleUuid(serviceUuid, 'serviceUuid');
  if (!grantedDevice && typeof bluetooth?.requestDevice !== 'function') throw unavailable('Web Bluetooth');
  // A peripheral need not advertise every service. The chooser is still explicit,
  // and optionalServices grants access only to this one supplied service.
  const device = grantedDevice ?? await waitForBrowser(() => bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: [serviceUuid] }), { signal });
  if (!device?.gatt) throw new ProtocolError('Selected Bluetooth device has no GATT server', 'BLE_GATT_UNAVAILABLE');
  if (device.gatt.connected)
    throw new ProtocolError('Disconnect the active Bluetooth session before inspecting its service', 'BLE_DISCOVERY_BUSY');
  const scope = new ConnectionScope(device, { signal, timeoutMs, busyCode: 'BLE_CONNECTION_BUSY' }, record => {
    if (record.canCleanNative()) device.gatt.disconnect();
  });
  try {
    const server = await scope.wait(() => device.gatt.connect(), { cleanLate: true });
    const service = await scope.wait(() => server.getPrimaryService(serviceUuid));
    const characteristics = await scope.wait(() => service.getCharacteristics());
    return { device, serviceUuid, characteristics: characteristics.map(characteristic => ({
      uuid: bleUuid(characteristic.uuid, 'characteristic UUID'),
      properties: Object.fromEntries(GATT_PROPERTIES.map(key => [key, characteristic.properties?.[key] === true])),
    })) };
  } finally {
    // No notification subscription, characteristic read, HELLO, or data write is
    // performed here. Reconnection must acquire fresh service/characteristic objects.
    scope.close();
  }
}

function checkBleCharacteristics(tx, rx, profile) {
  const writeProperty = profile.writeMode === 'withResponse' ? 'write' : 'writeWithoutResponse';
  const writeMethod = profile.writeMode === 'withResponse' ? 'writeValueWithResponse' : 'writeValueWithoutResponse';
  if (tx?.properties?.[writeProperty] !== true || typeof tx?.[writeMethod] !== 'function')
    throw new ProtocolError(`Selected BLE characteristic does not support ${profile.writeMode}`, 'BLE_CHARACTERISTIC_MISMATCH');
  if (!(rx?.properties?.notify === true || rx?.properties?.indicate === true) || typeof rx?.startNotifications !== 'function')
    throw new ProtocolError('Selected BLE receive characteristic does not support notifications or indications', 'BLE_CHARACTERISTIC_MISMATCH');
}

/** Model-scoped APK preset or explicit profile; GATT properties are rechecked on connection. */
export class WebBluetoothTransport {
  constructor(device, profile, { allowWriteWithoutResponse = false } = {}) {
    this.profile = normalizeBleProfile(profile); this.device = device; this.kind = 'ble'; this.opened = false;
    this.allowWriteWithoutResponse = allowWriteWithoutResponse;
    this.protocolProfile = Object.freeze({ wireMode: this.profile.wireMode, responseChecksum: this.profile.responseChecksum,
      lengthConvention: this.profile.lengthConvention, maxFrameLength: 199 });
    this.queue = new ByteQueue(); this.writeSequence = Promise.resolve(); this.connectionGeneration = 0;
  }
  static async request({ bluetooth = globalThis.navigator?.bluetooth, device: grantedDevice, signal, timeoutMs,
    allowWriteWithoutResponse, ...input } = {}) {
    const profile = normalizeBleProfile(input); if (!grantedDevice && typeof bluetooth?.requestDevice !== 'function') throw unavailable('Web Bluetooth');
    // The official K8 App scans without service filters. A GATT service need
    // not appear in advertisements; grant only this explicit service, then
    // check its exact characteristics instead of guessing other services.
    const device = grantedDevice ?? await waitForBrowser(() => bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: [profile.serviceUuid] }), { signal });
    const transport = new WebBluetoothTransport(device, profile, { allowWriteWithoutResponse });
    await transport.open({ signal, timeoutMs }); return transport;
  }
  async open({ signal, timeoutMs } = {}) {
    if (this.opened) return this;
    if (!this.device?.gatt) throw new ProtocolError('Selected Bluetooth device has no GATT server', 'BLE_GATT_UNAVAILABLE');
    if (this.device.gatt.connected)
      throw new ProtocolError('Disconnect the active GATT connection before opening another session', 'BLE_CONNECTION_BUSY');
    const generation = this.connectionGeneration + 1, queue = new ByteQueue();
    const scope = new ConnectionScope(this.device, { signal, timeoutMs, busyCode: 'BLE_CONNECTION_BUSY' }, record => {
      record.rx?.removeEventListener('characteristicvaluechanged', record.notify);
      this.device.removeEventListener('gattserverdisconnected', record.disconnected);
      if (record.canCleanNative()) this.device.gatt.disconnect();
    }, (record, error) => {
      queue.close(error);
      if (this.scope === record) { this.connectionGeneration++; this.opened = false; }
    });
    this.scope = scope; this.connectionGeneration = generation; this.queue = queue;
    // A stalled promise from an old browser connection must not hold the new queue.
    this.writeSequence = Promise.resolve();
    scope.disconnected = () => {
      // A browser may deliver an older queued disconnect event after reconnect.
      if (!this.device.gatt.connected) scope.close(disconnected());
    };
    this.device.addEventListener('gattserverdisconnected', scope.disconnected);
    try {
      const server = await scope.wait(() => this.device.gatt.connect(), { cleanLate: true });
      const service = await scope.wait(() => server.getPrimaryService(this.profile.serviceUuid));
      scope.tx = await scope.wait(() => service.getCharacteristic(this.profile.writeUuid));
      scope.rx = this.profile.writeUuid === this.profile.notifyUuid ? scope.tx
        : await scope.wait(() => service.getCharacteristic(this.profile.notifyUuid));
      const fallback = this.allowWriteWithoutResponse && this.profile.writeMode === 'withResponse' &&
        this.profile.writeStrategy === 'chunked' && !scope.tx.properties.write && scope.tx.properties.writeWithoutResponse;
      scope.writeMode = fallback ? 'withoutResponse' : this.profile.writeMode;
      checkBleCharacteristics(scope.tx, scope.rx, { writeMode: scope.writeMode });
      scope.notify = event => {
        if (scope.active && this.scope === scope && generation === this.connectionGeneration) queue.push(event.target.value);
      };
      scope.rx.addEventListener('characteristicvaluechanged', scope.notify);
      await scope.wait(() => scope.rx.startNotifications());
      if (!this.device.gatt.connected || queue.closed) throw disconnected();
      scope.finishOpening(); this.server = server; this.tx = scope.tx; this.rx = scope.rx;
      this.opened = true; return this;
    } catch (error) { scope.close(error); throw error; }
  }
  async read() { return this.queue.read(); }
  async refreshNotifications() {
    // Called inside RadioSession's command queue, after the last write.
    // Never let a late promise operate on a replacement connection.
    assertOpen(this);
    const scope=this.scope;
    const timer=setTimeout(()=>scope.close(new ProtocolError('FFF3 重新订阅超时','TIMEOUT')),2400);
    try {
      if (scope.rx.stopNotifications) await scope.wait(()=>scope.rx.stopNotifications());
      await scope.wait(()=>scope.rx.startNotifications());
      scope.guard();
    } catch(error) {
      scope.close(error);
      throw error;
    } finally { clearTimeout(timer); }
  }
  async write(value, {audioControl=false}={}) {
    assertOpen(this); const data = bytes(value).slice();
    if (this.profile.writeStrategy === 'whole-frame' && data.length > 512)
      throw new ProtocolError('BLE characteristic values cannot exceed 512 bytes', 'FRAME_TOO_LONG');
    // Replies can arrive before the platform write promise completes. Preserve
    // frame ordering and the APK's post-frame pacing across that race.
    const generation = this.connectionGeneration, scope = this.scope;
    const operation = this.writeSequence.then(() => this._write(data, generation, scope, audioControl));
    this.writeSequence = operation.catch(() => {}); return operation;
  }
  async _write(data, generation, scope, audioControl) {
    const checkConnection = () => {
      assertOpen(this);
      if (generation !== this.connectionGeneration || this.scope !== scope) throw disconnected();
      scope.guard();
    };
    checkConnection(); if (!data.length) return;
    const { mtuPayload, writeStrategy, interWriteDelayMs } = this.profile;
    try {
      if (writeStrategy === 'whole-frame') {
        // Web Bluetooth has no requestMtu/allowLongWrite control. Hand the whole
        // value to the browser; do not retry failed long writes as byte chunks.
        await scope.wait(() => scope.tx.writeValueWithResponse(data));
      } else {
        for (let i = 0; i < data.length; i += mtuPayload) {
          checkConnection(); const chunk = data.slice(i, i + mtuPayload);
          if (scope.writeMode === 'withResponse') {
            await scope.wait(() => scope.tx.writeValueWithResponse(chunk));
          } else {
            await scope.wait(() => scope.tx.writeValueWithoutResponse(chunk));
            if (i + mtuPayload < data.length) {
              await scope.wait(() => new Promise(resolve => setTimeout(resolve, 12)));
            }
          }
        }
      }
      checkConnection();
      if (interWriteDelayMs) await scope.wait(() => new Promise(resolve => setTimeout(resolve, interWriteDelayMs)));
      checkConnection();
    } catch (error) {
      // OFF and its read-only verification fit in one ATT write. If the
      // promise rejected while GATT is still connected, let the caller
      // reconcile the radio state instead of closing the subscription.
      if(audioControl && scope.active && this.device.gatt.connected &&
          data.length<=this.profile.mtuPayload && ['NetworkError','OperationError'].includes(error.name)){
        throw new ProtocolError('蓝牙音频控制写入未确认','AUDIO_WRITE_PENDING');
      }
      // A failed value write may have had a partial effect. Do not continue a
      // queued stream after it, or silently change framing/packet boundaries.
      if (this.scope === scope) scope.close(error);
      throw error;
    }
  }
  async close() { this.scope?.close(); }
}
