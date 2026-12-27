// SPDX-License-Identifier: MIT
import {DEFAULT_K8_BLE_PROFILE, WebBluetoothTransport, WebUsbTransport, WebSerialTransport} from './protocol/transports.mjs';
export const support = {
  serial: !!navigator.serial?.requestPort,
  usb: !!navigator.usb?.requestDevice,
  ble: !!navigator.bluetooth?.requestDevice
};
export const defaultUsb = support.usb && (/Android/i.test(navigator.userAgent) || !support.serial) ? 'usb' : 'serial';
export function requestUsb(mode, opts) {
  const kind = mode === 'auto' ? defaultUsb : mode;
  if (!support[kind]) throw Error('当前浏览器没有可用的 '+(kind === 'usb'?'WebUSB':'Web Serial')+' 接口，请更换 USB 接口或浏览器。');
  return (kind === 'usb' ? WebUsbTransport : WebSerialTransport).request({timeoutMs:30000,...opts});
}
let device;
export async function openRadio({transport,reconnect,signal,onRetry}) {
  if (transport === 'serial') return requestUsb(document.querySelector('#usb-kind').value,{signal,onRetry});
  if (reconnect && !device) throw Error('需要重新选择手台');
  const link=await WebBluetoothTransport.request({...DEFAULT_K8_BLE_PROFILE,
    device:reconnect ? device : undefined, signal,timeoutMs:35000,
    writeStrategy:'chunked',mtuPayload:20,interWriteDelayMs:15,allowWriteWithoutResponse:true});
  device=link.device;
  return link;
}
