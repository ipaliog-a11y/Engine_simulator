// The scoreboard's R1 (queue item Q10): the 0-100 gap on period and economy cars, and the gross ratings, as named lists.
//
// WHY THIS EXISTS. The scoreboard (build 474, C5) found the model quicker to 100 km/h than the quoted figure on older
// and economy cars, by over 10%. No test held them: only the scoreboard tool printed them. What must hold:
//   · each car past 10% is named in C5_KNOWN with its reason, and its |error| stays within its cap (caps only shrink;
//     a car back within 10% prints RESOLVED, to be removed);
//   · the two SAE-gross ratings (E-Type, Mustang 289) stay flagged gross on their engines, so test115 does not score
//     a gross figure as a net one;
//   · no page errors.
// The Aygo's own gap is named in test301 (Q9).
import { chromium } from './pw.mjs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const repo = fileURLToPath(new URL('..', import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
const errors = [], fails = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto(pathToFileURL(path.join(repo, 'index.html')).href, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
const PERIOD = 'a period road test on period tyres, against the model\'s modern compounds and perfect shifts';
const MODERN = 'the maker\'s figure; the model shifts perfectly and launches without hesitation (C5, not traced further)';
// Each entry: [cap, the |error| measured at build 500 rounded up; reason].
const C5_KNOWN = {
  'Lamborghini Countach LP400 (1974)': [21, PERIOD],
  'Ford Mustang Fastback 289 (1965)': [20, PERIOD + '; its power is a gross rating as well'],
  'Porsche 911 Carrera RS 2.7 Sport (1973)': [20, PERIOD],
  'Ferrari Dino 246 GT (1969)': [18, PERIOD],
  'Mercedes-Benz 190E 2.3-16 (1984)': [18, PERIOD],
  'Porsche 911 Turbo (993, 1995)': [14, PERIOD + '; a four-wheel-drive launch on a viscous centre'],
  'Suzuki Alto Works (HA36S, 2015)': [12, MODERN],
  'Tesla Model Y Long Range (2022)': [11, MODERN],
  'Hyundai Ioniq Hybrid (2016)': [11, MODERN + '; test103 holds its own time'],
};
const GROSS = ['Jaguar E-Type 3.8 FHC (Series 1, 1961)', 'Ford Mustang Fastback 289 (1965)'];
const r = await page.evaluate(([names, gross]) => {
  const out = {};
  for (const name of [...names, ...gross]) {
    const p = FACTORY_CARS.find(c => c.name === name);
    if (!p) { out[name] = { missing: true }; continue; }
    const ep = FACTORY_ENGINES.find(x => x.name === p.engine);
    const o = { gross: !!(ep && ep.real && ep.real.gross) };
    if (names.includes(name)) { loadVehiclePreset(p); o.t100 = t100AsQuoted(simulateAccel() || {}, p.real); o.real = p.real.t100; }
    out[name] = o;
  }
  return out;
}, [Object.keys(C5_KNOWN), GROSS]);
await browser.close();
for (const [name, [cap, why]] of Object.entries(C5_KNOWN)) {
  const c = r[name];
  if (c.missing) { fails.push(`${name}: no such preset`); continue; }
  const err = 100 * (c.t100 - c.real) / c.real;
  console.log(`${name.padEnd(42)} ${c.t100.toFixed(2)} s against ${c.real} s (${err.toFixed(1)}%): ${why}`);
  if (!(Math.abs(err) <= cap)) fails.push(`${name}: 0-100 ${err.toFixed(1)}% is past its named cap of ${cap}%`);
  if (Math.abs(err) <= 10) console.log(`   RESOLVED: ${name} is within 10% — remove it from C5_KNOWN`);
}
for (const name of GROSS) {
  if (r[name].missing) fails.push(`${name}: no such preset`);
  else if (!r[name].gross) fails.push(`${name}: its engine's rating is no longer flagged gross`);
}
if (errors.length) fails.push('page errors: ' + errors.join(' | '));
if (fails.length) { console.log('\nFAIL\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('\nPASS');
