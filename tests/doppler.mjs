// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';
import { armBle } from './arm-ble.mjs';
import { RadioSession } from '../docs/protocol/radio.mjs';
import { lookAngle } from '../docs/core/orbit.mjs';

import { pass,observer,orbit,nominal } from './pass-fixture.mjs';
const [python, archive] = process.argv.slice(2);
for (const variant of ['main','mainDirect']) {
  const fixture=armBle(python,archive,variant,{mtu:variant==='main'?20:244});
  const session=new RadioSession(fixture.transport);
  try {
    await fixture.ready;
    await session.identify();
    const initial=await session.detectLive();
    let hz, steps=0, seconds=0, worst=0;
    for(let now=pass.rise; now<pass.set; now+=1000) {
      const desired=lookAngle(orbit,observer,now,nominal).frequency;
      if (!hz || Math.abs(hz-desired)>=250) {
        const status=await session.tune({hz:desired,side:1,modulation:0,bandwidth:0});
        assert.equal(status.sides[1].rx,desired);
        hz=desired;
        steps++;
      } else if (seconds%13>2) await session.keepTuning(); // skip three heartbeats in a row
      worst=Math.max(worst,Math.abs(hz-desired));
      await fixture.send('hold-rx '+hz+' 100');
      seconds++;
    }
    assert.ok(steps>20 && seconds>300 && worst<250);
    await session.reload();
    const restored=await session.liveStatus();
    assert.equal(restored.control,0);
    assert.deepEqual(restored.sides.map(s=>s.rx), initial.sides.map(s=>s.rx));
    console.log(variant,{seconds,steps,worstHz:worst});
  } finally {
    session.close();
    await fixture.close();
  }
}
