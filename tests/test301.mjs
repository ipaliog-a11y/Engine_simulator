// Governed top speeds, the R34's rating and the Aygo's 0-100, sourced (queue item Q9).
//
// WHY THIS EXISTS. The scoreboard (build 474, C3, C5, C6) scored five governed top speeds as drag-limited, the R34's
// 280 PS agreement figure as a rating, and an unchecked Aygo 0-100. What must hold:
//   · the S660, Beat and Cappuccino (kei, 140 km/h voluntary limit), the 370Z (EU 250 km/h) and the GR86 (225 km/h)
//     are marked limited, and each loads with its governor at its quoted top speed, which the model then reaches
//     and does not pass;
//   · the R34's 276 hp carries 'hp' in its engine's unsure list (an agreement figure, no maker net rating);
//   · the Aygo keeps the maker's 14.2 s (manual) and 160 km/h;
//   · the gaps these figures leave open are named in GAP_KNOWN, with their reasons, and may only shrink.
import { chromium } from './pw.mjs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const repo = fileURLToPath(new URL('..', import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto(pathToFileURL(path.join(repo, 'index.html')).href, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
const fails = [];
const GOV = { 'Honda S660 (2015)': 140, 'Honda Beat (1991)': 140, 'Suzuki Cappuccino (EA11R, 1991)': 140,
  'Nissan 370Z (Z34, 2009)': 250, 'Toyota GR86 (2022)': 225 };
const R34 = 'Nissan Skyline GT-R V-spec (R34, 1999)', AYGO = 'Toyota Aygo 1.0 (2014)';
// Named gaps (Q9). Each is the model's or the world's, not the data's; the cap is the |error| today, rounded up.
const GAP_KNOWN = {
  [R34 + ' hp']: [45, 'the only maker figure is the JDM 280 PS agreement cap; no sourced net or crank rating exists'],
  [AYGO + ' t100']: [26, 'C5: the model runs 0-100 quicker than the maker on economy and period cars (modern tyres, perfect shifts)'],
};
const r = await page.evaluate(([gov, r34, aygo]) => {
  const out = {};
  for (const name of [...Object.keys(gov), r34, aygo]) {
    const p = FACTORY_CARS.find(c => c.name === name);
    if (!p) { out[name] = { missing: true }; continue; }
    loadVehiclePreset(p);
    const ep = FACTORY_ENGINES.find(x => x.name === p.engine), a = simulateAccel() || {};
    out[name] = { real: p.real, gov: vehicle.governor, top: a.topSpeed, t100: a.t100, hp: engine.score.peakHP,
      rhp: ep && ep.real ? ep.real.hp : null, unsure: (ep && ep.unsure) || [] };
  }
  return out;
}, [GOV, R34, AYGO]);
await browser.close();
const pc = (m, x) => 100 * (m - x) / x, f = (x, d = 0) => x == null ? '-' : x.toFixed(d);
const gap = (key, err) => {
  const k = GAP_KNOWN[key];
  if (!k) return false;
  console.log(`   known: ${key} ${f(err)}% (${k[1]})`);
  if (Math.abs(err) > k[0]) fails.push(`${key}: ${f(err)}% is past its named cap of ${k[0]}%`);
  return true;
};
for (const [name, top] of Object.entries(GOV)) {
  const c = r[name];
  if (c.missing) { fails.push(`${name}: no such preset`); continue; }
  console.log(`${name.padEnd(36)} quoted ${top} gov ${c.gov} model ${f(c.top)} km/h`);
  if (!c.real.limited || c.real.top !== top) fails.push(`${name}: not marked governed at ${top} km/h`);
  if (c.gov !== top) fails.push(`${name}: loads with governor ${c.gov}, not ${top}`);
  if (!(c.top <= top + 1)) fails.push(`${name}: the model passes its governor (${f(c.top)} km/h)`);
  if (!(c.top >= top - 3)) fails.push(`${name}: the model does not reach its governed ${top} km/h (${f(c.top)})`);
}
const s = r[R34], eh = pc(s.hp, s.rhp);
console.log(`${R34.padEnd(36)} model ${f(s.hp)} hp against the 280 PS agreement ${s.rhp} hp (${f(eh)}%)`);
if (!s.unsure.includes('hp')) fails.push(`${R34}: its rating is not marked unsure`);
if (Math.abs(eh) > 10 && !gap(R34 + ' hp', eh)) fails.push(`${R34}: power ${f(eh)}% off, not named`);
const y = r[AYGO], et = pc(y.t100, y.real.t100);
console.log(`${AYGO.padEnd(36)} model ${f(y.t100, 2)} s against the maker's ${y.real.t100} s (${f(et)}%)`);
if (y.real.t100 !== 14.2 || y.real.top !== 160) fails.push(`${AYGO}: not the maker's 14.2 s / 160 km/h`);
if (Math.abs(et) > 10 && !gap(AYGO + ' t100', et)) fails.push(`${AYGO}: 0-100 ${f(et)}% off, not named`);
for (const k of Object.keys(GAP_KNOWN)) {
  const err = k.endsWith(' hp') ? eh : et;
  if (Math.abs(err) <= 10) console.log(`   RESOLVED: ${k} is within 10% — remove it from GAP_KNOWN`);
}
if (errors.length) fails.push('page errors: ' + errors.join(' | '));
if (fails.length) { console.log('\nFAIL\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('\nPASS');
