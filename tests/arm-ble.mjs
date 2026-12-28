// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { RadioSession } from '../docs/protocol/radio.mjs';
import { ByteQueue, DEFAULT_K8_BLE_PROFILE } from '../docs/protocol/transports.mjs';
import { decodeAudio, RadioAudio } from '../docs/core/audio.mjs';

export function armBle(python, archive, variant, { legacy = false, noSi=false, install = false, mtu = 20, panel = false, serial = false } = {}) {
  const queue = new ByteQueue();
  const fixture = fileURLToPath(new URL('./arm-ble.py', import.meta.url));
  const child = spawn(python, [fixture, archive, variant, ...(noSi?['--no-si']:[]), ...(legacy ? ['--legacy'] : []),
    ...(install ? ['--install'] : []), ...(panel ? ['--panel'] : []), ...(serial ? ['--serial'] : [])],
    {stdio: ['pipe', 'pipe', 'inherit']});
  const exited = once(child, 'exit');
  const lines = createInterface({input: child.stdout});
  const ready = install ? new Promise((resolve, reject) => {
    lines.once('line', line => line === '# ready' ? resolve() : reject(Error(line)));
    child.once('error', reject);
    child.once('exit', code => reject(Error('ARM initialization exited '+code)));
  }) : Promise.resolve();
  child.on('error', error => queue.close(error));
  child.on('exit', () => queue.close());
  child.stdin.on('error', error => queue.close(error));
  lines.on('line', line => {
    if (line === '-' || line === '# ready') return;
    const bytes = Buffer.from(line, 'hex');
    for (let at = 0; at < bytes.length; at += 17) queue.push(bytes.subarray(at, at + 17));
  });
  const send = value => new Promise((resolve, reject) => child.stdin.write(value + '\n',
    error => error ? reject(error) : resolve()));
  async function write(bytes) {
    for (let at = 0; at < bytes.length; at += mtu) {
      await send(Buffer.from(bytes.subarray(at, at + mtu)).toString('hex'));
    }
  }
  return {
    transport: {
      kind: 'ble', payloadSize:mtu, protocolProfile: DEFAULT_K8_BLE_PROFILE, read: () => queue.read(),
      write,
      close: () => child.stdin.end(),
    },
    send,
    ready,
    async close() {
      child.stdin.end();
      assert.equal((await exited)[0], 0);
      lines.close();
    },
  };
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const [python, archive, flag] = process.argv.slice(2);
  if (!python || !archive) throw Error('node tests/arm-ble.mjs <python-with-unicorn> <archive>');
  for (const variant of ['main', 'mainDirect', 'legacy']) {
    const legacy = variant === 'legacy';
    const fixture = armBle(python, archive, legacy ? 'main' : variant, { legacy, install: !legacy && flag === '--install' });
    let captured, resolveRecording;
    const recording = new Promise(resolve => { resolveRecording = resolve; });
    const recorder = new RadioAudio({ sink: { push() {}, clear() {} }, onRecording: resolveRecording });
    const session = new RadioSession(fixture.transport, {
      onAudio: (command, data) => {
        recorder.feed(command, data);
        if (command === 0x07e6) captured = decodeAudio(data);
      },
    });
    try {
      await fixture.ready;
      assert.equal(await session.identify(), '8.01.53');
      const status = await session.detectLive();
      if (variant === 'legacy') {
        assert.equal(status, null);
        assert.equal((await session.channels(1, 1))[0].name, '本地中继');
        console.log('8.01.53 without workbench resources: status probe preserves the stock connection');
        continue;
      }
      assert.equal(status.sides[0].name, '本地中继');
      assert.ok(Math.abs(status.gps.position.latitude - 31.205555) < .00001);
      assert.equal(status.gps.position.altitude, 19);
      await session.tune({hz: 145525000, side: 1, modulation: 0, bandwidth: 1});
      await session.keepTuning();
      assert.equal((await session.liveStatus()).sides[1].rx, 145525000);
      await session.reload();
      assert.equal((await session.liveStatus()).sides[1].rx, status.sides[1].rx);

      const [row] = await session.channels(1, 1);
      const saved = await session.saveChannel(row, { name: 'A一二三四五六七B', aprs: 1 });
      assert.equal(saved.saved, true);
      assert.deepEqual(saved.record.subarray(40, 61), row.raw.subarray(40, 61));
      await assert.rejects(session.saveChannel(row, { name: '过期基线' }), { code: 'STALE_CHANNEL' });
      await fixture.send('settle');
      assert.equal((await session.channels(1, 1))[0].name, 'A一二三四五六七B');
      assert.equal((await session.shortwave('query')).present, true);
      const sw = await session.shortwave('tune', { hz: 7100140, mode: 2, bfo: 40, volume: 25 });
      assert.equal(sw.hz, 7100140);
      assert.equal(sw.volume, 25);
      assert.equal((await session.shortwave('stop')).active, false);

      recorder.autoRecord = true;
      recorder.start();
      assert.equal((await session.receiveAudio(true)).enabled, true);
      await fixture.send('audio');
      let timer;
      const wave = await Promise.race([recording, new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error('no audio captured')), 3500);
      })]).finally(() => clearTimeout(timer));
      assert.equal(wave.seconds, .12);
      assert.equal(wave.blob.size, 44 + 3 * 640);
      assert.ok(captured?.samples.some(value => value > 4000));
      assert.equal((await session.receiveAudio(false)).enabled, false);
      console.log(`${variant}: live A/B + GPS, CPS save + readback, Si4732, ADPCM + WAV`);
    } finally {
      session.close();
      await fixture.close();
    }
  }
}
