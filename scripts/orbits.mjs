// SPDX-License-Identifier: MIT
// Filter the public SatNOGS data set to our catalogue. No user coordinates.
import {readFile,writeFile} from 'node:fs/promises';
import {SATELLITES,parseOrbit,canTrackEpoch} from '../docs/core/orbit.mjs';
const url='https://db.satnogs.org/api/tle/?format=json';
const raw=process.argv[2] ? await readFile(process.argv[2],'utf8') : await (async()=>{
  const response=await fetch(url,{signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error('SatNOGS HTTP '+response.status);
  return response.text();
})();
const data=JSON.parse(raw), orbits={};
for(const id of new Set(SATELLITES.map(s=>s.id))){
  const row=data.find(d=>Number(d.norad_cat_id)===id);
  if(!row)continue;
  const text=row.tle1+'\n'+row.tle2;
  try{if(canTrackEpoch(parseOrbit(text,id).epoch))orbits[id]=text;}catch{/* Skip invalid records. */}
}
if(!orbits[48274] || !orbits[25544])throw Error('Missing current CSS or ISS data');
await writeFile(new URL('../docs/core/orbits.json',import.meta.url),JSON.stringify({
  source:url,license:'SatNOGS DB · CC BY-SA 4.0 · https://creativecommons.org/licenses/by-sa/4.0/',orbits
},null,2)+'\n');
console.log(Object.keys(orbits).length+' verified orbits');
