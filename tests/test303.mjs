// Q7 (F3, C2): the rotaries, measured and named (build 496).
//
// WHY THIS EXISTS. The scoreboard (build 474) found the RX-7 FD and RX-8 far under their ratings with no test holding
// them. Their work per charge is a fitted type factor (ENGINE_TYPE.rotary.imep 0.70, register `typeImep`) and their
// breathing a fitted bell (register `veBell`). Build 496 tried to derive the factor and found that no single factor fits
// a rotary's whole curve: the sweep printed below runs it from 0.70 through 1 - rotaryLost (the only part derived from a
// source, the slow burn, ~0.90, an upper bound because it leaves out the chamber's wall heat and apex-seal leakage)
// to 1.0 (no rotary loss at all). At 0.90 the RX-7 reads +2% power but +9% torque, and the RX-8 −19% power with −3%
// torque; even at 1.0 the RX-8's power stays −7% while its torque goes +10%. The RX-8's shortfall is the shape: its
// power peaks at 7400-7800 rpm (real 8200) because the bell, not the side ports, sets its breathing. What must hold:
//   · every factory rotary within 10% of its rated power and torque, or on ROTARY_KNOWN with its reason;
//   · ROTARY_KNOWN may only shrink: a rotary back within 10% on both fails until it is taken off;
//   · the type-factor sweep is printed, so the measurement can be re-read on every run.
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

const WHY = 'fitted type factor (typeImep 0.70) and VE bell (veBell); no single factor fits the curve (build 496)';
const ROTARY_KNOWN = {
  'Mazda 13B-REW (RX-7 FD)': WHY + '; at 0.90 power fits but torque is +9%',
  'Mazda 13B-MSP Renesis (RX-8)': WHY + '; power peaks at 7400-7800 rpm (real 8200) at any factor: side-port breathing is not modelled',
};

const r = await page.evaluate(() => {
  const PS = 0.98632, seen = new Set(), out = [];
  const peaks = () => { let hp = 0, hr = 0, tq = 0; for (let x = 1000; x <= engine.redline; x += 100) {
    const q = calcAtRpm(x); if (q.powerHP > hp) { hp = q.powerHP; hr = x; } if (q.torque > tq) tq = q.torque; } return [hp, hr, tq]; };
  for (const p of FACTORY_CARS) {
    const ep = FACTORY_ENGINES.find(x => x.name === p.engine);
    if (!ep || !ep.real || !ep.real.hp || !ep.engine || ep.engine.type !== 'rotary' || seen.has(p.engine)) continue;
    seen.add(p.engine);
    loadVehiclePreset(p);
    const k = ep.real.unit === 'PS' ? PS : 1, k0 = engine.typeImep, afr = state.afr, sweep = [];
    state.afr = engine.stoichAFR * 0.86;   // the scoring sweep's best-power mixture
    for (const f of [0.70, 1 - engine.rotaryLost, 1.0]) { engine.typeImep = f; sweep.push([f, ...peaks()]); }
    engine.typeImep = k0; state.afr = afr;
    out.push({ name: p.engine, hp: engine.score.peakHP, tq: engine.score.peakTQ, rhp: ep.real.hp * k, rtq: ep.real.tq,
      rpm: ep.real.hpRpm, sweep });
  }
  return out;
});
await browser.close();

const f = (x, d = 0) => (x == null ? '-' : (+x).toFixed(d)), pc = (a, b) => (a / b - 1) * 100, s = x => (x >= 0 ? '+' : '') + f(x, 1) + '%';
if (!r.length) fails.push('no factory rotary found');
for (const c of r) {
  const eh = pc(c.hp, c.rhp), et = pc(c.tq, c.rtq), off = Math.abs(eh) >= 10 || Math.abs(et) >= 10, known = ROTARY_KNOWN[c.name];
  console.log(`${c.name}: ${f(c.hp)} / ${f(c.rhp)} hp (${s(eh)}), ${f(c.tq)} / ${f(c.rtq)} Nm (${s(et)})${known ? '   known' : ''}`);
  for (const [k, hp, hr, tq] of c.sweep)
    console.log(`   type factor ${f(k, 3)}: ${f(hp)} hp @${hr} (${s(pc(hp, c.rhp))}; rated @${c.rpm}), ${f(tq)} Nm (${s(pc(tq, c.rtq))})`);
  if (off && !known) fails.push(`${c.name}: ${s(eh)} power, ${s(et)} torque, and not on ROTARY_KNOWN`);
  if (!off && known) fails.push(`RESOLVED: ${c.name} is within 10% on both; take it off ROTARY_KNOWN`);
}
for (const n of Object.keys(ROTARY_KNOWN)) if (!r.some(c => c.name === n)) fails.push(`ROTARY_KNOWN names ${n}, which is not scored here`);
if (errors.length) console.log('ERRORS:\n  ' + errors.join('\n  '));
if (fails.length) console.log('\nFAIL:\n  ' + fails.join('\n  '));
else console.log('\nOK: every factory rotary is within 10% of its rating or named on ROTARY_KNOWN with its reason.');
process.exit(fails.length || errors.length ? 1 : 0);
