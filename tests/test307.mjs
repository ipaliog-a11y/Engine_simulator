// L2: Laguna Seca laps ~8% slow, measured and named (build 510); L3 refines the line (build 513): now ~5-6%.
//
// WHY THIS EXISTS. Build 498 found the model 7-8% slow at Laguna Seca against Motor Trend's laps (secondhand copies:
// 720S 89.78 s, 2018; 458 Italia 96.22 s, 2011). Build 510 measured where the time goes (720S, of +7.4 s):
//   · the racing line, solved on nodes 25 m apart (optimiseLine), cannot shape a hairpin and keeps the centreline's
//     ~0.5 m point scatter: denoising the midline to 1 m and nodes 15 m apart give back 3.4 s (93.8 s). A finer line is
//     quicker on every circuit (tech -3%, Lime Rock -2%, Brands -1.2%), so it is a solver resolution gap, not the data;
//     smoothing within the source's stated 0.25 m relative accuracy gives back only 0.45 s;
//   · the T1 crest (kv) 0.1 s; drag -20% nothing (T1's 45° over 400 m caps the straight at 229 km/h); power to the
//     rating under 0.4 s;
//   · ~4 s left that nothing in the lap lane explains (tyres on the test cars, the driver, a secondhand figure).
// Build 513 (L3) refines the line coarse-to-fine down to the circuit's own 5 m samples, each move kept only if quicker:
// 720S 97.15 -> 94.85 s, 458 103.73 -> 101.08 s. The caps were re-locked to that build.
// What must hold:
//   · each car's lap within its cap on LAGUNA_KNOWN (today's error, which may only shrink);
//   · a car more than 1 point under its cap fails until its cap is lowered (a fix re-locks the list).
import { chromium } from './pw.mjs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const repo = fileURLToPath(new URL('..', import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.goto(pathToFileURL(path.join(repo, 'index.html')).href, { waitUntil: 'networkidle' });
await page.waitForTimeout(300);
const fails = [];

// name prefix → [published lap (s), cap (% slow)]
const LAGUNA_KNOWN = { 'McLaren 720S': [89.78, 5.7], 'Ferrari 458': [96.22, 5.1] };
const R = await page.evaluate(names => names.map(n => {
  loadVehiclePreset(FACTORY_CARS.find(x => x.name.startsWith(n)));
  return { n, lap: simulateLap('laguna').lap };
}), Object.keys(LAGUNA_KNOWN));
for (const { n, lap } of R) {
  const [real, cap] = LAGUNA_KNOWN[n], err = (lap / real - 1) * 100;
  console.log(`${n.padEnd(14)} ${lap.toFixed(2)} s vs ${real} s  ${err >= 0 ? '+' : ''}${err.toFixed(1)}%  (cap ${cap}%)`);
  if (!(err <= cap)) fails.push(`${n}: ${err.toFixed(1)}% over its cap ${cap}%`);
  if (err < cap - 1) fails.push(`${n}: ${err.toFixed(1)}%, more than 1 point under its cap: lower LAGUNA_KNOWN`);
}
await browser.close();
for (const e of errors) fails.push(e);
if (fails.length) { console.log('FAIL\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('PASS');
