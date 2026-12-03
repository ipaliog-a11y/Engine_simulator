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
//   · the model's and the real BMEP at the rated rpm are printed, so the spread can be read off each run;
//   · E1 (build 508): no missing high-rpm breathing loss closes an over. A loss that grows with mean piston speed and
//     with Taylor's inlet Mach index (both at the rated rpm) cuts every engine at or above an over's Sp and Z at least as
//     much as the over; for each over, the cut that brings it to +10% must push some engine now inside 10% past -10%.
//     If an over on the OVER reason ever has no such engine, that reason is stale and this fails. The LS7 is the one
//     exception (a 1.5% cut would do, unsourced: a fit to one engine). The cam unders (Atom, EK9, STO, Mono) already
//     fill at VE 1.00-1.06 with Z 0.43-0.52, near Taylor's 0.5 knee, so any further loss moves them away.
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
const OVER = 'over: the uniform BMEP lands above a low-output rating; a cam card does not close it (builds 493, 494); no loss rising with piston speed and inlet Mach closes it without pushing an engine inside 10% out (build 508)';
const UNDER = 'under: no cam card from 230 to 320 deg brings it within 10%; the gap is not cam timing (builds 493, 494)';
const C3_KNOWN = {
  'GM LS3 (Corvette C6)': OVER,
  'GM LS7 (Corvette Z06 C6)': 'over: a cam card does not close it (builds 493, 494); a loss rising with piston speed and inlet Mach of 1.5% at its rated rpm would, with none sourced (a fit to one engine, build 508)',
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
    const q = rpm ? calcAtRpm(rpm) : null, Sp = rpm ? 2 * engine.stroke_mm / 1000 * rpm / 60 : null, Z = rpm ? inletMachZ(rpm, 313) : null;
    const realB = rpm ? rhp * 745.7 / (rpm * 2 * Math.PI / 60) * engine.strokeDiv / (1e5 * Vd) : null;
    out.push({ name: p.engine, hp: engine.score.peakHP, rhp, rpm, bmep: q && q.bmep, realB, Sp, Z, ve: q && q.ve, hpL: rhp / engine.displacement_L });
  }
  return out;
});
await browser.close();

const f = (x, d = 0) => (x == null ? '-' : (+x).toFixed(d));
const span = (a, d = 1) => `${f(Math.min(...a), d)}-${f(Math.max(...a), d)}`;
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
// E1: the monotone-loss check over each over (Sp, Z at the rated rpm; T 313 K, the fill's plenum).
console.log('\n== E1: a loss rising with Sp and Z, cut to bring each over to +10% ==');
for (const o of r.filter(c => c.hp / c.rhp >= 1.1 && c.Sp != null)) {
  const cut = 1.1 * o.rhp / o.hp;
  const out = r.filter(c => c !== o && c.Sp != null && c.Sp >= o.Sp && c.Z >= o.Z && Math.abs(c.hp / c.rhp - 1) < 0.1 && c.hp / c.rhp * cut < 0.9);
  console.log(`  ${o.name.slice(0, 34).padEnd(34)} Sp ${f(o.Sp, 1)} Z ${f(o.Z, 2)} cut ${f(cut, 3)} -> pushed past -10%: ${out.map(c => `${c.name.slice(0, 26)} ${f((c.hp / c.rhp * cut - 1) * 100, 1)}%`).join('; ') || 'none'}`);
  if (!out.length && C3_KNOWN[o.name] && C3_KNOWN[o.name].startsWith(OVER)) fails.push(`${o.name}: a loss rising with Sp and Z could close it without pushing another engine out; C3_KNOWN's reason is stale`);
}
const un = r.filter(c => c.hp / c.rhp <= 0.9 && c.ve != null);
console.log(`  unders: VE ${span(un.map(c => c.ve), 2)}, Z ${un.map(c => f(c.Z, 2)).join(' ')}`);
for (const n of Object.keys(C3_KNOWN)) if (!r.some(c => c.name === n)) fails.push(`C3_KNOWN names ${n}, which is not scored here`);
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const mr = mean(rB), mm = mean(mB), slope = rB.reduce((s, x, i) => s + (x - mr) * (mB[i] - mm), 0) / rB.reduce((s, x) => s + (x - mr) ** 2, 0);
console.log(`\n== ${r.length} NA engines; BMEP at the rated rpm: model ${span(mB)} bar, real ${span(rB)} bar; slope of model on real ${f(slope, 2)} (1 = the real spread); known ${Object.keys(C3_KNOWN).length} ==`);
if (errors.length) console.log('ERRORS:\n  ' + errors.join('\n  '));
if (fails.length) console.log('\nFAIL:\n  ' + fails.join('\n  '));
else console.log('\nOK: every NA engine is within 10% of its rating or named on C3_KNOWN with its reason.');
process.exit(fails.length || errors.length ? 1 : 0);
