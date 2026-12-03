// Q8 (C1 remainder): the VGT diesels and the ECU-limit overs, measured and named (build 497).
//
// WHY THIS EXISTS. The scoreboard (build 474) left two halves of C1 open. Build 497 measured both:
//   · The VGT diesels short at the maker's plateau start. The vane schedule (the widest throat that supplies the
//     compressor at target) is not the cause: at the Amarok's and Land Cruiser's plateau rpm the vanes are already fully
//     shut and still cannot supply it, because the ring is sized from the frame size class (turboSize), not the maker's
//     turbo. With a smaller ring (compExd_mm 50-56 on the Amarok, 44-49 on the LC200) both reach target by 1300-1600
//     rpm. The Ram reaches its 2.28 bar by 1600 rpm and is still short: its 1356 Nm is 25.4 bar BMEP, above the diesel
//     IMEP ceiling (dieselImepLimit; build 199). Sourcing the makers' turbos is a preset build (Q8b).
//   · The ECU-limit overs. tqLimit is the maker's torque where the maker quotes it as a plateau (build 138). None of
//     these engines is quoted as one, and the pre-2000 ones predate torque-based engine management (Bosch ME7, 1998),
//     so no tqLimit is sourced: the overshoot is the model's boost curve, named here.
//   · Build 499 (Q8b) sourced the three VGT diesels' compressor wheels into their presets (compExd_mm) and the LC200's
//     Toyota plateau (tqLimit 650): the LC200 left both lists; the Amarok and 330d stay, short for reasons past the turbo.
//   · Build 513 (E3) replaced the fitted diesel IMEP ceiling with the 200 bar peak-pressure limit: the 330d and the Ram
//     leave VGT_KNOWN; the Ram and the Duramax run over at the passenger-car smoke limit (OVER_KNOWN).
// What must hold:
//   · every factory boosted engine's peak torque within 10% over its rating, or a tqLimit, or on OVER_KNOWN;
//   · every factory VGT engine's torque at the maker's torque rpm within 10% under, or on VGT_KNOWN;
//   · both lists may only shrink: a car back inside 10% fails until it is taken off.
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

const SINGLE = 'maker quotes a single torque peak, no plateau; no tqLimit sourced (build 497)';
const PRE = SINGLE + '; ECU predates torque-based management';
const OVER_KNOWN = {
  'Buick LC2 turbo V6 (GNX)': PRE + ' (1987)',
  'Dodge 6.2 Hellcat (Challenger SRT)': SINGLE + ' (FCA 2014 press kit: 650 lb-ft)',
  'Toyota 2JZ-GTE (Supra A80)': PRE + ' (1993)',
  'Nissan VG30DETT (300ZX Z32)': PRE + ' (1990)',
  'Ford Cosworth YBB 2.0 turbo (Sierra RS)': PRE + ' (1986)',
  'Audi 2.1 20V turbo I5 (Sport quattro)': PRE + ' (1984)',
  'Mitsubishi 4G63T (Lancer Evo IX)': SINGLE + ' (2005; Mitsubishi ECU, unsure whether torque-based)',
  'Lancia 831 2.0 16V turbo (Delta Integrale Evo)': PRE + ' (1991; its tq and tqRpm are unsure)',
  // build 513: under the 200 bar peak-pressure cap both are fuelled to the passenger-car smoke limit (lambda 1.2, Bosch);
  // no source found for a pickup diesel's full-load lambda or its own pressure limit, which the old fitted ceiling hid
  'GM Duramax L5P 6.6 (Silverado HD)': SINGLE + '; at lambda 1.2 and 1.9 bar (unsure) it makes 33 bar IMEP, pmax 180 bar (build 513)',
  'Cummins 6.7 (Ram HD 2019 HO)': SINGLE + '; at lambda 1.2 and the press kit\'s 2.28 bar it makes 36 bar IMEP, pmax 196 bar (build 513)',
};
const VGT_KNOWN = {
  'VW 3.0 V6 TDI (Amarok)': 'boost 0.57 of 1.50 bar at 1400 rpm with the vanes shut: Garrett\'s 60 mm wheel spools late (build 499; the real turbine is 47 mm). Not open-vane back pressure: on boost it makes its rating (build 513)',
};

const r = await page.evaluate(() => {
  const PS = 0.98632, seen = new Set(), out = [];
  for (const p of FACTORY_CARS) {
    const ep = FACTORY_ENGINES.find(x => x.name === p.engine);
    if (!ep || !ep.real || !ep.real.tq || !ep.engine || !ep.engine.intake || ep.engine.intake === 'na' || seen.has(p.engine)) continue;
    seen.add(p.engine);
    loadVehiclePreset(p);
    const c = buildTorqueCurve(), at = x => { const q = c.find(q => q.rpm >= x) || c[c.length - 1]; return q.tq; };
    const rr = ep.real.tqRpm || 0;
    out.push({ name: p.engine, tq: Math.max(...c.map(q => q.tq)), rtq: ep.real.tq, lim: engine.tqLimit || 0, vgt: engine.vgtShut > 0,
      rr, atR: rr ? at(rr) : null, boost: rr ? boostAvail(rr) : null, tgt: rr ? boostTarget(rr) : null });
  }
  return out;
});
await browser.close();

const f = (x, d = 0) => (x == null ? '-' : (+x).toFixed(d)), pc = (a, b) => (a / b - 1) * 100, s = x => (x >= 0 ? '+' : '') + f(x, 1) + '%';
if (!r.length) fails.push('no factory boosted engine found');
for (const c of r) {
  const e = pc(c.tq, c.rtq), over = e >= 10 && !(c.lim > 0), known = OVER_KNOWN[c.name];
  if (over || known) console.log(`over  ${c.name}: peak ${f(c.tq)} / ${f(c.rtq)} Nm (${s(e)})${known ? '   known' : ''}`);
  if (over && !known) fails.push(`${c.name}: peak torque ${s(e)} with no tqLimit, and not on OVER_KNOWN`);
  if (!over && known) fails.push(`RESOLVED: ${c.name} is within 10% (or limited); take it off OVER_KNOWN`);
  if (!c.vgt) continue;
  const g = pc(c.atR, c.rtq), short = c.rr > 0 && g <= -10, vk = VGT_KNOWN[c.name];
  console.log(`vgt   ${c.name}: ${f(c.atR)} / ${f(c.rtq)} Nm at ${c.rr} rpm (${s(g)}), boost ${f(c.boost, 2)} of ${f(c.tgt, 2)} bar${vk ? '   known' : ''}`);
  if (short && !vk) fails.push(`${c.name}: ${s(g)} at ${c.rr} rpm, and not on VGT_KNOWN`);
  if (!short && vk) fails.push(`RESOLVED: ${c.name} is within 10% at ${c.rr} rpm; take it off VGT_KNOWN`);
}
for (const n of [...Object.keys(OVER_KNOWN), ...Object.keys(VGT_KNOWN)]) if (!r.some(c => c.name === n)) fails.push(`a list names ${n}, which is not scored here`);
if (errors.length) console.log('ERRORS:\n  ' + errors.join('\n  '));
if (fails.length) console.log('\nFAIL:\n  ' + fails.join('\n  '));
else console.log('\nOK: every boosted factory engine is within 10% of its torque rating, limited, or named with its reason.');
process.exit(fails.length || errors.length ? 1 : 0);
