// SPDX-License-Identifier: MIT
// Run after companion/scripts/sync-android-installer.mjs. Keep the browser
// USB implementation (including client.mjs for shared commands) and launcher, reuse the same verified data layer.
import {cp,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const src=fileURLToPath(new URL('../../companion/android/app/src/main/assets/installer/',import.meta.url));
const out=fileURLToPath(new URL('../docs/installer/',import.meta.url));
for(const path of ['app.mjs','licenses/NOTICE.txt','acars.mjs','airports.mjs','firmware.mjs','boot.mjs','protocol/frame.mjs','release.mjs',
    'source.mjs','distribution.mjs','distribution-version.mjs','catalog.mjs','8.01.53/catalog.mjs',
    'firmware','resources','examples','8.01.53/examples','8.01.53/compat','lcd','8.01.53/lcd','mobile.css'])
  await cp(resolve(src,path),resolve(out,path),{recursive:true});
const fw=resolve(out,'firmware.mjs');
const original=await readFile(fw,'utf8');
const patched=original.replace('if(writing)return;',`if(writing || dialog.open)return;
    if(!window.K10Installer.canOpen()){document.getElementById('status').textContent='请先断开实时电台。';return;}`);
if(original===patched)throw Error('Check browser USB guard');
await writeFile(fw,patched);
