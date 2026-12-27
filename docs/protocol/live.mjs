// SPDX-License-Identifier: MIT
import { encodeMessage, ProtocolError } from './frame.mjs';
import { visibleText, view } from '../core/encoding.mjs';

export const LIVE = Object.freeze({
  STATUS: 0x07b0, KEEP: 0x07b4, TUNE: 0x07d0, RELOAD: 0x07d2, SHORTWAVE: 0x07d6,
  AUDIO: 0x07e0, AUDIO_STATUS: 0x07e2, AUDIO_FRAME: 0x07e6,
});

function coordinate(value, direction, longitude) {
  const positive = longitude ? 69 : 78, negative = longitude ? 87 : 83;
  const maximum = longitude ? 180 : 90;
  const degrees = Math.floor(value / 1e6), minutes = value % 1e6;
  if (degrees > maximum || (degrees === maximum && minutes) || minutes >= 600000 ||
      (direction !== positive && direction !== negative)) return null;
  return (degrees + minutes / 600000) * (direction === negative ? -1 : 1);
}

export function parseLiveStatus(data) {
  if (data.length !== 96 || data[0] !== 1 || data[1] > 1 || data[10] > 1)
    throw new ProtocolError('手台实时状态格式不符', 'BAD_STATUS');
  const fields = view(data), gpsFlags = data[3];
  const dimension = (gpsFlags >> 2) & 3;
  const latitude = coordinate(fields.getUint32(20, true), data[16], false);
  const longitude = coordinate(fields.getUint32(24, true), data[17], true);
  const gps = { enabled: Boolean(gpsFlags & 1), heard: Boolean(gpsFlags & 2), dimension, position: null };
  if (gps.enabled && gps.heard && dimension >= 2 && latitude !== null && longitude !== null) {
    gps.position = { latitude, longitude, altitude: dimension === 3 ? fields.getInt32(28, true) : null };
  }
  const preview = offset => {
    const field=data.subarray(offset,offset+10);
    let i=0;
    while(i<field.length && field[i] && field[i]!==255) {
      if(field[i]>=0xa1 && field[i]<=0xf7) {
        if(i+1===field.length) break;
        if(field[i+1]>=0xa1 && field[i+1]<=0xfe)i++;
      }
      i++;
    }
    return visibleText(field.subarray(0,i));
  };
  const sides = [32, 64].map(offset => {
    const flags = data[offset + 15], reverse = Boolean(flags & 2), vfo = Boolean(flags & 1);
    const toHz = pos => fields.getUint32(pos, true) * 10;
    return {
      rx: toHz(offset + (reverse ? 4 : 0)), tx: toHz(offset + (reverse ? 0 : 4)),
      channel: vfo ? null : fields.getUint16(offset + 8, true) + 1,
      name: preview(offset+16),
      modulation: data[offset + 10], bandwidth: data[offset + 11], power: data[offset + 12],
      squelch: data[offset + 13], aprs: data[offset + 14] === 1, reverse,
    };
  });
  return {
    selected: data[1], receiving: data[10], reportMode: data[2], control: data[11],
    battery: fields.getUint16(4, true), rssi: fields.getUint16(6, true), noise: data[8], glitch: data[9],
    centivolts: data[90] === 0xb7 ? fields.getUint16(92, true) : null,
    longAudio: data[58]===0x40, capturing:data[60]===1, frameBytes:data[61], attempted:fields.getUint16(62,true),
    canPauseReport: data[95] === 0x38 && data[59] === 0x80,
    audio: Boolean(gpsFlags & 16), gps, sides,
  };
}

function range(value, min, max, message) {
  if (!Number.isInteger(value) || value < min || value > max) throw new RangeError(message);
}

export function buildTune({ hz, side, modulation = 255, bandwidth = 255, squelch = null }) {
  range(hz, 10, 0xffffffff, '接收频率超出范围');
  if (hz % 10) throw new RangeError('接收频率须为 10 Hz 的整数倍');
  if (side !== 255) range(side, 0, 1, '请选择 A 或 B 侧');
  if (modulation !== 255) range(modulation, 0, 3, '解调方式无效');
  if (bandwidth !== 255) range(bandwidth, 0, 1, '带宽无效');
  if (squelch !== null) range(squelch, 0, 9, '静噪范围为 0 至 9');
  const data = new Uint8Array(16), fields = view(data);
  fields.setUint32(0, hz, true);
  fields.setUint16(10, 65535, true);
  data.set([squelch === null ? 0 : (squelch + 1) << 4, side, modulation, bandwidth], 12);
  return encodeMessage(LIVE.TUNE, data);
}

export function checkLiveAck({ payload }) {
  if (payload.length !== 2) throw new ProtocolError('实时控制回执长度不符', 'BAD_STATUS');
  if (payload[0]) throw new ProtocolError(
    ({ 1: '手台拒绝该参数', 2: '手台忙，请回到主屏并检查接收设置' })[payload[0]] ?? '手台拒绝了操作',
    payload[0] === 2 ? 'RADIO_BUSY' : 'COMMAND_REJECTED');
}

export function buildShortwave({ hz, mode, bfo = 0, bandwidth = 255, agc = 255, volume = 255 }) {
  range(mode, 1, 3, '短波模式无效');
  range(hz, mode === 1 ? 150000 : 1800000, 30000000, '短波频率超出范围');
  if (mode === 1 && hz % 1000) throw new RangeError('AM 频率须为 1 kHz 的整数倍');
  range(bfo, -15880, 15880, 'BFO 频偏超出范围');
  if (bandwidth !== 255) range(bandwidth, 0, mode === 1 ? 6 : 5, '滤波带宽无效');
  if (agc !== 255) range(agc, 0, 37, 'AGC 档位无效');
  if (volume !== 255) range(volume, 0, 63, '音量范围为 0 至 63');
  const data = new Uint8Array(12), fields = view(data);
  data.set([1, mode]);
  fields.setUint32(2, hz, true);
  fields.setInt16(6, bfo, true);
  data.set([bandwidth, agc, volume, 0], 8);
  return encodeMessage(LIVE.SHORTWAVE, data);
}

export function parseShortwave({ payload }) {
  if (payload.length !== 16) throw new ProtocolError('短波状态长度不符', 'BAD_STATUS');
  const fields = view(payload);
  if (payload[0] > 1) throw new ProtocolError(
    ['','', '短波参数无效', '手台忙，请退出其他接收功能', '短波芯片调谐回读失败', '该短波选项不可用'][payload[0]] ??
      '手台拒绝短波操作', payload[0] === 3 ? 'RADIO_BUSY' : 'COMMAND_REJECTED');
  return {
    present: payload[14] === 1, available: true, active: Boolean(payload[1]), mode: payload[2], bandwidth: payload[3],
    hz: fields.getUint32(4, true), bfo: fields.getInt16(8, true), agc: payload[10], volume: payload[11],
    rssi: payload[12], snr: payload[13],
  };
}

export function parseAudioControl({ payload }) {
  if (payload.length !== 12) throw new ProtocolError('音频控制回执长度不符', 'BAD_STATUS');
  if (payload[0]) throw new ProtocolError('接收音频不可用，请检查手台的原厂上报模式及当前应用', 'RADIO_BUSY');
  const fields = view(payload);
  return { enabled: Boolean(payload[1]), open: Boolean(payload[2]),
    dropped: fields.getUint16(5, true), sent: fields.getUint16(7, true) };
}
