// SPDX-License-Identifier: MIT
import { parseOrbit, predictPasses } from '../docs/core/orbit.mjs';

// Synthetic ISS elements shared with the UTC and horizon calculation test.
const elements = {
  NORAD_CAT_ID: 25544, EPOCH: '2026-12-26T00:00:00.000', MEAN_MOTION: 15.49,
  ECCENTRICITY: .00052, INCLINATION: 51.64, RA_OF_ASC_NODE: 40,
  ARG_OF_PERICENTER: 14, MEAN_ANOMALY: 190, BSTAR: .0002, MEAN_MOTION_DOT: .000009, MEAN_MOTION_DDOT: 0,
};
const orbit = parseOrbit(JSON.stringify([elements]),25544);
const observer = {lat:31.2, lon:121.5, alt:12};
const nominal = 437800000;
const pass = predictPasses(orbit,observer,Date.parse(elements.EPOCH+'Z'),nominal)
  .sort((a,b)=>b.peak-a.peak)[0];
export {elements,pass,observer,orbit,nominal};
