// Q5 (F2, C3): naturally aspirated power off the rating, measured and named (build 493).
//
// WHY THIS EXISTS. The scoreboard (build 474) found NA engines both over their ratings (LS3, M156, LS7, 190E) and under
// them (the VTEC Hondas, Atom, Huracán STO, BAC Mono). Four PRs (#435-#438) looked for one missing high-rpm loss and
// none closed both sides. Build 493 measured why: at their rated rpm the model gives the over and under engines alike a
// BMEP of 11.1-12.6 bar, while their real figures span 9.7 (C63) to 14.4 bar (BAC Mono), at similar inlet Mach index and
// piston speed. Across all 47 engines the model's BMEP moves ~0.56 bar per bar of the real one (printed below).
// The spread is each engine's own breathing hardware (cam timing, ports, runners), which the presets carry only as a
// cam class; engines on the same inputs get the same power whatever their ratings (Huracán LP610-4 602 hp and STO
// 631 hp). What must hold:
//   · every factory NA four-stroke piston engine on a net rating is within 10% of it, or on C3_KNOWN with its reason;
//   · C3_KNOWN may only shrink: an engine back within 10% fails until it is taken off;
//   · the model's and the real BMEP at the rated rpm are printed, so the spread can be read off each run.
import { chromium } from './pw.mjs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const repo = fileURLToPath(new URL('..', import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.goto(pathToFileURL(path.join(repo, 'index.html')).href, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
const fails = [];

// Each entry: the reason it is off. Over: low specific output for its size (ratings 70-81 hp/L), the model's uniform
// BMEP lands above them. Under: high specific output (116-123 hp/L), from breathing the presets do not describe.
// Q5b (build 494) measured whether a cam card (ENGINE_CAMS) closes them: swept 230-320 deg seat to seat, the unders stay
// 10-21% under (B16B, K20A, STO, Mono), so their gap is not cam timing; the only card found for the overs (M156, forum
// figures, no separation) moves it from +18% to +28%; the LS3 and LS7 already carry their GM cards. None was shipped.
const OVER = 'over: the uniform BMEP lands above a low-output rating; a cam card does not close it (builds 493, 494)';
const UNDER = 'under: no cam card from 230 to 320 deg brings it within 10%; the gap is not cam timing (builds 493, 494)';
const C3_KNOWN = {
  'GM LS3 (Corvette C6)': OVER,
  'GM LS7 (Corvette Z06 C6)': OVER,
  'Mercedes-AMG M156 6.2 V8 (C63 W204)': OVER + '; the same 6.2 makes 571 PS at 6800 rpm in the SLS (M159)',
  'Mercedes M102 2.3-16 (190E)': OVER + '; no factory cam card found (only a forum 109 deg separation)',
  'Honda K20A tuned (Ariel Atom 3.5)': UNDER + '; no factory high-cam card found, and the model has one cam',
  'Honda B16B (Civic Type R EK9)': UNDER + '; no factory high-cam card found, and the model has one cam',
  'Lamborghini 5.2 V10 (Huracán STO)': UNDER + '; same inputs as the LP610-4, rated 5% higher',
  'Ford Duratec 2.3 Cosworth (BAC Mono)': UNDER + '; Cosworth race head and cams',
  'VW EA827 1.6 K-Jetronic (Golf GTI Mk1)': 'under: K-Jetronic and its intake are not modelled; the curve peaks 500 rpm early',
  'Rover K-series 1.8 (Elise S1)': 'under: the curve collapses past 5000 rpm (51 hp at its 7000 limiter); a separate fault, not cam timing (left open by Q5b)',
};

const r = await page.evaluate(() => {
  const PS = 0.98632, seen = new Set(), out = [];
  for (const p of FACTORY_CARS) {
    const ep = FACTORY_ENGINES.find(x => x.name === p.engine);
    if (!ep || !ep.real || !ep.engine || seen.has(p.engine)) continue;
    const e0 = ep.engine;
    if ((e0.intake || 'na') !== 'na' || ep.real.gross || !ep.real.hp) continue;
    seen.add(p.engine);
    loadVehiclePreset(p);
    if (engine.ports || engine.type === 'rotary') continue;   // rotaries: Q7; two-strokes ported
    const rhp = ep.real.hp * (ep.real.unit === 'PS' ? PS : 1), rpm = ep.real.hpRpm, Vd = engine.displacement_L / 1000;
    const q = rpm ? calcAtRpm(rpm) : null;
    const realB = rpm ? rhp * 745.7 / (rpm * 2 * Math.PI / 60) * engine.strokeDiv / (1e5 * Vd) : null;
    out.push({ name: p.engine, hp: engine.score.peakHP, rhp, rpm, bmep: q && q.bmep, realB, hpL: rhp / engine.displacement_L });
  }
  return out;
});
await browser.close();

const f = (x, d = 0) => (x == null ? '-' : (+x).toFixed(d));
console.log(`${'engine'.padEnd(44)}   hp / rating     err   hp/L  BMEP model / real at rated rpm`);
const mB = [], rB = [];
for (const c of r) {
  const err = (c.hp / c.rhp - 1) * 100, known = C3_KNOWN[c.name];
  if (c.bmep != null) { mB.push(c.bmep); rB.push(c.realB); }
  console.log(`${c.name.slice(0, 44).padEnd(44)} ${f(c.hp).padStart(4)} / ${f(c.rhp).padStart(4)}  ${(err >= 0 ? '+' : '') + f(err, 1)}%`.padEnd(70) +
    `${f(c.hpL).padStart(4)}   ${f(c.bmep, 2)} / ${f(c.realB, 2)} @${c.rpm || '-'}${known ? '   known' : ''}`);
  if (Math.abs(err) >= 10 && !known) fails.push(`${c.name}: ${f(err, 1)}% off its rating and not on C3_KNOWN`);
  if (Math.abs(err) < 10 && known) fails.push(`RESOLVED: ${c.name} is within 10% (${f(err, 1)}%); take it off C3_KNOWN`);
}
for (const n of Object.keys(C3_KNOWN)) if (!r.some(c => c.name === n)) fails.push(`C3_KNOWN names ${n}, which is not scored here`);
const span = a => `${f(Math.min(...a), 1)}-${f(Math.max(...a), 1)}`, mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const mr = mean(rB), mm = mean(mB), slope = rB.reduce((s, x, i) => s + (x - mr) * (mB[i] - mm), 0) / rB.reduce((s, x) => s + (x - mr) ** 2, 0);
console.log(`\n== ${r.length} NA engines; BMEP at the rated rpm: model ${span(mB)} bar, real ${span(rB)} bar; slope of model on real ${f(slope, 2)} (1 = the real spread); known ${Object.keys(C3_KNOWN).length} ==`);
if (errors.length) console.log('ERRORS:\n  ' + errors.join('\n  '));
if (fails.length) console.log('\nFAIL:\n  ' + fails.join('\n  '));
else console.log('\nOK: every NA engine is within 10% of its rating or named on C3_KNOWN with its reason.');
process.exit(fails.length || errors.length ? 1 : 0);
