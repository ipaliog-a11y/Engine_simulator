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
  // all three re-locked build 504 (Q12): Prius -0.1% to +0.3%, Ioniq -0.5% to +0.3%, Qashqai +0.03% to +0.08%; traced to build 500's latCamberIn in the lap solver (derived)
  ['Qashqai', 'napoleon', [7.8634708021434765, 8.469066781753495, 8.954963550249415, 0.5745671580317673, 0.335601232479648]],
  ['Prius', 'alpine', [8.369317815566973, 0.9537179229256306, 0.9526854769380616, 0.3998607050485937, 0.34390470974658]],
  ['Ioniq Hybrid', 'alpine', [9.694985434105417, 1.3347807754465857, 1.3381513383883863, 0.37017312712241746, 0.09612189415836755]],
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
