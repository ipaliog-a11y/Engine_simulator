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
// Build 503 (Q6b) adds the rear-drive cars past 10% (C4), measured at build 502: launch grip, not the tyres' peak mu.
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
// C4 (Q6b, build 503): rear-drive cars grip-limited off the line. Not the tyres' peak: the model's sport-tyre stops
// (1.06-1.11 g) agree with C&D's within ~5% (Hellcat 70-0 159 ft, 1.03 g), and a 0.95 g launch would need a rear
// mu of 1.24 (C8 Z06) to 1.55 (Hellcat), a fit. Candidate after v1.0: a sourced low-slip-speed mu term (MF's LMUV).
const LAUNCH = 'C4 launch grip (Q6b): braking matches, the launch would need a fitted rear mu; low-speed mu after v1.0';
// Each entry: [cap, the |error| measured at build 501 (C4: build 502) rounded up; reason].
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
  'Chevrolet Camaro ZL1 (2017)': [30, LAUNCH + '; test61 slow-car'],
  'Ariel Atom 3.5 (2013)': [30, LAUNCH + '; its K20 under its rating too (test302)'],
  'Ferrari 812 Superfast (2017)': [29, LAUNCH + '; test61 slow-car'],
  'Chevrolet Corvette Z06 (C6, 2006)': [21, LAUNCH],
  'Alfa Romeo Giulia Quadrifoglio (2017)': [20, LAUNCH],
  'BMW M2 Competition (F87, 2018)': [20, LAUNCH],
  'Dodge Challenger SRT Hellcat (2015)': [18, LAUNCH],
  'Chevrolet Corvette Z06 (C8, 2023)': [18, LAUNCH + '; timed less the first foot (build 495)'],
  'McLaren F1 (1994)': [15, LAUNCH],
  'Ford Mustang GT (2018)': [12, LAUNCH],
  'BMW 330d (F30, 2012)': [14, LAUNCH + '; its engine short of torque (test304)'],
  'Mazda RX-7 (FD, 1993)': [15, 'the rotary\'s own gap (test303)'],
  'Mazda RX-8 (2004)': [38, 'the rotary\'s own gap (test303); never grip-limited'],
  'Ram 2500 HO Cummins (2019)': [14, 'a rear-drive diesel pickup on eco tyres, grip-limited off the line; not traced further (C4)'],
  'Toyota Hilux 2.8 D-4D (2016)': [12, 'a rear-drive diesel pickup on eco tyres, grip-limited off the line; not traced further (C4)'],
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
