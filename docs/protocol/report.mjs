// SPDX-License-Identifier: MIT
import { decodeAprsPacket } from '../core/aprs-frame.mjs';

const FEND = 0xc0, FESC = 0xdb, TFEND = 0xdc, TFESC = 0xdd;
const MAX_AX25 = 253;

function text(bytes) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes).trim(); }
  catch { return new TextDecoder('gb18030').decode(bytes).trim(); }
}

function decimalPosition(value, hemisphere, latitude) {
  const places = latitude ? 2 : 3;
  const cardinal = latitude ? ['N', 'S'] : ['E', 'W'];
  if (!cardinal.includes(hemisphere) || !new RegExp(`^\\d{${places + 2}}(?:\\.\\d+)?$`).test(value)) return null;
  const degrees = Number(value.slice(0, places)), minutes = Number(value.slice(places));
  const result = degrees + minutes / 60;
  return minutes < 60 && result <= (latitude ? 90 : 180) ? (hemisphere === cardinal[1] ? -result : result) : null;
}

function parseNmea(line) {
  const match = /^\$([\x20-\x7e]+)\*([0-9a-f]{2})$/i.exec(line);
  if (!match || Array.from(match[1]).reduce((sum, char) => sum ^ char.charCodeAt(0), 0) !== parseInt(match[2], 16)) return null;
  const fields = match[1].split(','), type = fields[0].slice(2);
  const gga = type === 'GGA';
  if ((!gga && type !== 'RMC') || (gga ? !(Number(fields[6]) > 0) : fields[2] !== 'A')) return null;
  const latitude = decimalPosition(fields[gga ? 2 : 3], fields[gga ? 3 : 4], true);
  const longitude = decimalPosition(fields[gga ? 4 : 5], fields[gga ? 5 : 6], false);
  if (latitude === null || longitude === null) return null;
  const altitude = gga && /^-?\d+(?:\.\d+)?$/.test(fields[9]) && fields[10] === 'M' ? Number(fields[9]) : null;
  return { type: 'gps', latitude, longitude, altitude, utc: /^\d{6}(?:\.\d+)?$/.test(fields[1]) ? fields[1].slice(0, 6) : null };
}

function aprsPosition(info) {
  const start = ['!', '='].includes(info[0]) ? 1 : ['/', '@'].includes(info[0]) ? 8 : info[0] === ';' ? 18 : -1;
  if (start < 0) return {};
  const value = info.slice(start);
  if (value[4] === '.' && value[14] === '.') {
    const latitude = decimalPosition(value.slice(0, 7), value[7], true);
    const longitude = decimalPosition(value.slice(9, 17), value[17], false);
    return latitude !== null && longitude !== null ? { latitude, longitude } : {};
  }
  // Base-91 compressed APRS position. The symbol table precedes 4 digits per axis.
  const chars = Array.from(value.slice(1, 9), c => c.charCodeAt(0) - 33);
  if (!/^[\/\\A-Za-j]$/.test(value[0] ?? '') || chars.length !== 8 || chars.some(n => n < 0 || n > 90)) return {};
  const axis = values => values.reduce((acc, n) => 91 * acc + n, 0);
  const latitude = 90 - axis(chars.slice(0, 4)) / 380926;
  const longitude = -180 + axis(chars.slice(4)) / 190463;
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : {};
}

export function decodeReport(frame) {
  const packet = decodeAprsPacket(frame);
  if (!packet.valid || packet.control !== 3 || packet.pid !== 0xf0) return null;
  const info = text(packet.informationBytes);
  const altitude = /\/A=(\d{6})/.exec(info);
  return { type: 'aprs', source: packet.source.label, destination: packet.destination.label,
    raw:packet.raw, path:packet.path, to:packet.message?.addressee,
    info, message: packet.message ? text(packet.informationBytes.subarray(11)) : null,
    altitude: altitude ? Number(altitude[1]) * 0.3048 : null, ...aprsPosition(info) };
}

export function stockReport(payload) {
  if (payload.length < 4) return null;
  const length = payload[0] | payload[1] << 8;
  if (length < 16 || length > 236 || 4 + length > payload.length) return null;
  return decodeReport(payload.subarray(4, 4 + length));
}

/** Feed one report mode per BLE session. GATT notification boundaries are arbitrary. */
export class ReportStream {
  constructor(mode, emit) {
    this.mode = mode;
    this.emit = emit;
    this.active = false;
    this.escaped = false;
    this.pending = [];
  }

  push(data) {
    for (const octet of data) {
      if (this.mode === 'kiss') this.kissByte(octet);
      if (this.mode === 'nmea') this.nmeaByte(octet);
    }
  }

  kissByte(octet) {
    if (octet === FEND) {
      if (this.active && !this.escaped && this.pending[0] === 0) {
        const report = decodeReport(Uint8Array.from(this.pending.slice(1)));
        if (report) this.emit(report);
      }
      this.active = true;
      this.escaped = false;
      this.pending = [];
    } else if (this.active) {
      if (this.escaped) {
        if (octet === TFEND || octet === TFESC) this.pending.push(octet === TFEND ? FEND : FESC);
        else this.active = false;
        this.escaped = false;
      } else if (octet === FESC) this.escaped = true;
      else this.pending.push(octet);
      if (this.pending.length > MAX_AX25 + 1) this.active = false;
    }
  }

  nmeaByte(octet) {
    if (octet === 0x24) {
      this.active = true;
      this.pending = [octet];
    } else if (this.active && (octet === 10 || octet === 13)) {
      const report = parseNmea(String.fromCharCode(...this.pending));
      this.active = false;
      if (report) this.emit(report);
    } else if (this.active && octet >= 0x20 && octet <= 0x7e && this.pending.length < 120) {
      this.pending.push(octet);
    } else this.active = false;
  }
}

export function networkReport(line) {
  if(typeof line!=='string' || line.length>1024 || /[\r\n\0]/.test(line)) return null;
  const m=/^([a-z0-9]{1,6}(?:-\d{1,2})?)>([^,:]+)[^:]*:(.+)$/i.exec(line);
  if(!m) return null;
  const [,source,destination,info]=m;
  const a=/\/A=(\d{6})/.exec(info);
  return { type:'aprs', origin:'网络', source,destination,info,
    message:info[0]===':' && info[10]===':'?info.slice(11):null,
    altitude:a ? Number(a[1])*.3048:null, ...aprsPosition(info) };
}
