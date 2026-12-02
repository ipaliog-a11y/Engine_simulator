// Hybrid economy solve: fast, and the same numbers (build 406).
//
// WHY THIS EXISTS. A hybrid's economy run prices each plan with hybridCycle's energy manager, whose equivalence factor
// is found by ~20-50 passes over the road. Build 406 keeps what a step offers that the charge does not change (shaft
// speeds and torques, machine limits) from the first pass, shares the loss and fuel tables across the run's solves and
// prices the kept plan once. What must hold:
//   · Qashqai e-POWER (series) on Route Napoléon, Prius (power-split) and Ioniq (parallel) on Alpine Pass give the
//     figures build 403 gave (re-locked at build 489) (L/100 km, pack out and in, engine off, over-limit share), to 1e-9;
//   · Qashqai on Napoléon solves in under 15 s (it took ~38 s before; ~3.3 s here).
import { chromium } from './pw.mjs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const repo = fileURLToPath(new URL('..', import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.goto(pathToFileURL(path.join(repo, 'index.html')).href, { waitUntil: 'networkidle' });
const fails = [];
// l100, packOutKWh, packInKWh, engOff, limitShare. Build 403's figures, re-locked at build 489: build 425 (the 2ZR-FXE's
// valves) and the derived-physics builds since moved them (Qashqai 7.585 -> 7.861, Ioniq 9.506 -> 9.674 L/100 km), and
// build 489's power-split ceiling moved the Prius (8.085 -> 8.393 on main, 8.378 here).
const REF = [
  ['Qashqai', 'napoleon', [7.86090755652, 8.46677397043, 8.95227017765, 0.574131876241, 0.335324142213]],
  ['Prius', 'alpine', [8.37774992044, 0.951027204623, 0.950822930721, 0.398844976411, 0.344022672199]],
  ['Ioniq Hybrid', 'alpine', [9.6738195647, 1.34108045467, 1.3345338858, 0.371710341981, 0.0961158517853]],
];
const out = await page.evaluate(REF => REF.map(([car, road]) => {
  loadVehiclePreset(FACTORY_CARS.find(p => p.name.includes(car)));
  const t0 = performance.now(), R = simulateEconomyChallenge(road), ms = performance.now() - t0;
  return { car, road, ms, got: [R.l100, R.packOutKWh, R.packInKWh, R.engOff, R.limitShare] };
}), REF);
const names = ['L/100km', 'pack out', 'pack in', 'engine off', 'over-limit'];
out.forEach((o, i) => {
  console.log(`${o.car} @ ${o.road}: ${Math.round(o.ms)} ms  ` + o.got.map((x, k) => names[k] + ' ' + x.toPrecision(8)).join(', '));
  o.got.forEach((x, k) => { const r = REF[i][2][k]; if (!(Math.abs(x - r) <= 1e-9 * Math.max(1, Math.abs(r)))) fails.push(`${o.car} ${names[k]}: ${x} vs ${r}`); });
});
if (!(out[0].ms < 15000)) fails.push(`Qashqai on Napoléon took ${Math.round(out[0].ms)} ms (limit 15000)`);
await browser.close();
fails.push(...errors);
if (fails.length) { console.log('FAIL\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('PASS');
