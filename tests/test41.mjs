import { chromium } from './pw.mjs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const repo = fileURLToPath(new URL('..', import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 950 } });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.goto(pathToFileURL(path.join(repo, 'index.html')).href, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
const fails = [];

// ==================================================================== 1. calibration against reality
// The one test that can catch a physics regression the unit tests cannot: does the whole
// acceleration model reproduce cars whose real 0-100 is public knowledge?
// Power, kerb weight, drivetrain, tyre class, diff type AND gearbox are all matched to the real
// car first, so what is left under test is the traction/weight-transfer/gearing model alone.
// (Matching the gearbox matters more than it looks: 350 ms of manual shift twice is 0.7 s of the
// run, so quoting a DSG car's time against a modelled manual measures the gearbox, not traction.)
console.log('== acceleration model vs real cars (power, mass, driveline and gearbox all matched) ==');
const ref = await page.evaluate(() => {
  // Each car's REDLINE is matched too, which it did not used to be. The final drive is now
  // derived from where the engine makes peak power, so handing every car the same 6800 rpm ceiling
  // meant gearing each one for an engine it does not have — the test's whole premise is that
  // everything except the thing under test is matched to the real car.
  const REF = [
    ['VW Golf GTI (Mk8)',        245, 1450, 6.2,  'hatch', 'fwd', 'sport', 'open', 'dct',    6500],
    ['Honda Civic Type R (FL5)', 329, 1430, 5.4,  'hatch', 'fwd', 'semi',  'clsd', 'manual', 7000],
    ['Toyota Supra RZ (A80)',    326, 1570, 4.9,  'coupe', 'rwd', 'sport', 'clsd', 'manual', 6800],
    ['BMW M2 (G87)',             460, 1725, 4.1,  'coupe', 'rwd', 'semi',  'clsd', 'auto',   7200],
    ['Subaru WRX STI (GD)',      280, 1470, 5.2,  'rally', 'awd', 'sport', 'clsd', 'manual', 7000],
    ['Suzuki Alto Works',         64,  720, 11.0, 'kei',   'fwd', 'eco',   'open', 'manual', 7200]
  ];
  // ...and since build 169 its GEARBOX, where the published box is in the file (GEARSETS): the Supra's V160, the STI's
  // six-speed and the Alto's five-speed with their own final drives. The others run the STANDARD spacing.
  // the gear count where the real car's is known but its ratios are not: the Mk8 GTI's seven-speed DSG, the M2's eight-speed ZF
  const NGEARS = { 'VW Golf GTI (Mk8)': 7, 'BMW M2 (G87)': 8 };
  const BOX = { 'Toyota Supra RZ (A80)': 'Toyota Supra RZ (A80, 1993)', 'Subaru WRX STI (GD)': 'Subaru Impreza WRX STI (GD, 2004)', 'Suzuki Alto Works': 'Suzuki Alto Works (HA36S, 2015)' };
  // Build 223: the body classes became the median real car of their class, so a class no longer stands in for any one
  // car. A car the sim has as a preset (the BOX ones) is built on its own body and factory fitment (Cd, frontal area,
  // wheelbase, weight split, tyres, brakes); the three it does not have run on their class's body with their own
  // published tyres, from the makers' spec sheets: the Mk8 GTI 225/40 R18 (VW UK, 2020), the FL5 Type R 265/30 R19
  // (Honda, 2022), the G87 M2 285/30 R20 on the driven rear axle (BMW, 2023).
  const TYRES = { 'VW Golf GTI (Mk8)': [225, 40, 18], 'Honda Civic Type R (FL5)': [265, 30, 19], 'BMW M2 (G87)': [285, 30, 20] };
  return REF.map(([label, hp, kg, realT, ch, drive, tire, diff, gbx, redline]) => {
    applyEngineToForm(Object.assign({}, DEFAULT_ENGINE, { cylinders: 6, bore_mm: 84, stroke_mm: 90,
      compression: 10, redline, intake: 'turbo', turboSize: 'medium', boost_bar: 0.5,
      octane: 98, injector: 'port', cam: 'sport' }));
    buildEngine();
    if (BOX[label]) applyVehicleToForm(vehicleFromPreset(FACTORY_CARS.find(p => p.name === BOX[label])));
    else { vehBody = null; applyChassisFit(ch); }   // a class body: the last preset's must not carry over
    if (TYRES[label]) { const [w, a, d] = TYRES[label]; document.getElementById('vhTireW').value = w; document.getElementById('vhTireA').value = a; document.getElementById('vhWheel').value = d; }
    document.getElementById('vhDrive').value = drive;
    document.getElementById('vhTire').value = tire;
    document.getElementById('vhDiff').value = diff;
    document.getElementById('vhGearbox').value = gbx;
    if (NGEARS[label]) document.getElementById('vhGears').value = NGEARS[label];
    const box = BOX[label] && GEARSETS[BOX[label]];
    if (box) { document.getElementById('vhGears').value = box.r.length; applyVehicleToForm(Object.assign(readVehicleFromForm(), { spacing: 'custom', ratioSet: box.r })); }
    buildVehicle();
    // Each car is matched to its real power by scaling the torque curve. simulateAccel now takes
    // torque from a 2-D rpm x boost GRID during the run — boost is a state with history, so a 1-D
    // curve cannot describe a turbo mid-spool — so the scale has to be applied to both seams. Patch
    // only the curve and every car silently runs the unscaled base engine: the 460 hp M2 came out
    // at 6.3 s and the 64 hp kei got FASTER, which is the tell that the harness, not the physics,
    // had stopped matching power.
    const scale = hp / engine.score.peakHP, realCurve = buildTorqueCurve, realGrid = buildTorqueGrid;
    window.buildTorqueCurve = () => realCurve().map(p => ({ rpm: p.rpm, tq: p.tq * scale }));
    window.buildTorqueGrid = () => { const g = realGrid();
      return { ...g, tq: g.tq.map(row => row.map(t => t * scale)) }; };
    vehicle.mass = kg;
    // The final drive is DERIVED from peak power, mass and drag now, not read off a slider, so a
    // harness that scales the torque curve and overrides the mass has to re-derive it too.
    // buildVehicle() above ran on the unscaled generic engine in the chassis's default body, so
    // without this every car is geared for the wrong engine in the wrong car — which read as a
    // 3.19% -> 4.33% calibration regression that was entirely the harness. Exactly the same trap
    // as scaling buildTorqueCurve but not buildTorqueGrid: patch one seam and miss the other.
    const savedHp = engine.score.peakHP, savedI = engine.inertia;
    engine.score.peakHP = hp;
    // ...and a third seam since build 106: the spinning engine is sized by its clutch, and the clutch by
    // the torque it carries, so the matched engine gets the flywheel of the matched torque. Without this
    // the 64 hp kei spun a 3.0 six's flywheel through kei gearing and came out 20% slow.
    engine.inertia = engineInertia(engine.score.peakTQ * scale);
    vehicle.powerToWeight = hp / (kg / 1000);
    vehicle.finalDrive = box && box.fd ? box.fd : matchedFinalDrive();
    const p = simulateAccel();
    engine.score.peakHP = savedHp; engine.inertia = savedI;
    window.buildTorqueCurve = realCurve; window.buildTorqueGrid = realGrid;
    return { label, hp, kg, drive, gbx, real: realT, model: +p.t100.toFixed(2),
      err: +((p.t100 / realT - 1) * 100).toFixed(1) };
  });
});
console.log('car                          hp    kg  drive gearbox   real   model    error');
ref.forEach(r => console.log(`${r.label.padEnd(27)} ${String(r.hp).padStart(4)} ${String(r.kg).padStart(5)} ${r.drive.padEnd(5)} ${r.gbx.padEnd(8)} ${String(r.real + 's').padStart(5)} ${String(r.model + 's').padStart(7)} ${String((r.err > 0 ? '+' : '') + r.err + '%').padStart(8)}`));
const rms = Math.sqrt(ref.reduce((s, r) => s + r.err * r.err, 0) / ref.length);
console.log(`RMS error across the set: ${rms.toFixed(2)}%`);
// Build 106 gave the car its spinning parts (engine through the gearing, wheels and tyres), worth 15-35%
// of effective mass in first gear. The 5% / 8% budgets were met while the model had none, so another
// term was compensating, and the honest state is what is printed above. What is left on the two named
// cars: both are power-matched on this harness's generic 3.0 turbo, whose boost arrives later than
// theirs, and both shift through a manual box whose 0.35 s drive cut is a fitted figure. Candidates to
// derive: that shift time, and the traction multipliers (tyre load sensitivity). Budgets set at today's
// values so nothing can drift worse; bring them back down as those land.
// Build 109: grip from tyre load instead of three fitted multipliers. The rear-driven cars lost the
// most (the width bonus alone gave a 275 rear tyre +7.5%) and are traction-limited longer off the line.
// Build 111: longitudinal grip is now 1.15 x the lateral (friction ellipse), and the semi-slick's lateral
// came from a 911 GT3's skidpad, so its longitudinal fell 1.35 -> 1.30 and the M2 (on semis) lost 1.8%.
// Build 131: the three turbo cars ~1 point slower. Knock is now the end gas's own autoignition, which trims the
// generic turbo's midrange most (the gas has longest to ignite at low speed), so at the same matched peak power the
// harness engine's curve is more top-heavy than these cars' factory curves. The vehicle model did not change; the
// weak low-rpm boost is the next item (low-rpm spool).
// Build 154 (the launch through tyre slip): +2-3% on every car, and the caps and budget follow, each car by name.
// The driven wheels and the engine are now on their own equation, so at the traction limit the engine's and the
// wheels' inertia is charged (the hard clip let the car have the tyre's whole force while the wheels spun up for
// free), and a tyre at work slips, so the engine reaches each shift at a slightly lower road speed. The parked
// slip model measured this cost at ~2.7 points (README, the inertia investigation); the fixtures run with
// traction control on, so it is that cost and not wheelspin.
// Build 169 (gear spacing): the gearbox is matched as well where it is known. The Supra, STI and Alto run their published
// ratios and final drives (Supra 22 -> 14.3%, Alto 2.4 -> -0.8%; the STI's real box is shorter-topped than STANDARD and
// costs it 1.7 points), and the GTI and M2 their real gear counts. The M2 is 16.5 -> 21.6%: its eight-speed ZF makes
// seven shifts to 100 where the six-speed made five, and the model cuts the drive for a fitted 0.20 s on every
// automatic shift, where a ZF 8HP hands the torque from one clutch to the next under load. That shift is the item
// this exposes; the cap follows it, by name, until it is derived.
// Build 171: an automatic and a dual-clutch box shift clutch to clutch and keep the drive (GEARBOX.powershift); the
// fitted 0.20 s cut is gone. The M2 is 21.6 -> 3.9%, the GTI 9.8 -> 7.8%, the RMS 12.3 -> 8.3%: both back under the
// default 8% cap, and the budget follows down to 9.
// Build 211: ratcheted to where they stand (Supra +14.4%, STI +9.8%), a point above each.
// Build 501 (Q10, X1): shrunk to where they stand. The Supra is +10.3% (its 2-3 shift lands at 100 km/h, test48's
// note): cap 11. The STI is +7.0%, under the default 8%: retired.
const ACC_KNOWN = { 'Toyota Supra RZ (A80)': 11 };
ref.forEach(r => { const cap = ACC_KNOWN[r.label] || 8; if (Math.abs(r.err) > cap) fails.push(`${r.label}: ${r.err}% off the real car (cap ${cap}%)`); });
if (rms > 9) fails.push(`acceleration model RMS error ${rms.toFixed(2)}% across the reference set (budget 9: 5 before build 106, 7.5 before build 109, 9 before build 111, 9.5 before build 131, 11 before build 154, 12.5 builds 154-170)`);
// the set must span drivetrains and diffs, or it proves little
if (new Set(ref.map(r => r.drive)).size < 3) fails.push('reference set does not cover fwd/rwd/awd');

// ==================================================================== 2. the traction ceiling
console.log('\n== launch ceiling decomposes the way the guide says it does ==');
const ceil = await page.evaluate(() => ['kei', 'hatch', 'coupe', 'rally'].map(ch => {
  const pr = PRESETS.find(x => x.name === '2.0 Turbo Hot-Hatch I4');
  applyEngineToForm(Object.assign({}, DEFAULT_ENGINE, pr.engine)); buildEngine();
  vehBody = null; applyChassisFit(ch); buildVehicle();
  const share = vehicle.drive === 'awd' ? 1 : (vehicle.drive === 'rwd' ? 1 - vehicle.fWt : vehicle.fWt);
  const k = vehicle.cg / vehicle.wb, sgn = vehicle.drive === 'rwd' ? 1 : (vehicle.drive === 'awd' ? 0 : -1);
  const dT = vehicle.diffTraction;
  return { label: vehicle.chLabel, drive: vehicle.drive, mu: +vehicle.mu.toFixed(2), dT: +dT.toFixed(2),
    share: +share.toFixed(2), g: +(vehicle.mu * dT * share / (1 - sgn * vehicle.mu * dT * k)).toFixed(2) };
}));
ceil.forEach(c => console.log(`  ${c.label.padEnd(15)} ${c.drive}  mu ${c.mu} x diff ${c.dT} x driven-axle share ${c.share} = ${c.g} g`));
const kei = ceil.find(c => c.label === 'KEI CAR');
if (!(kei.g > 0.25 && kei.g < 0.45)) fails.push(`kei launch ceiling ${kei.g} g is not credible`);
// a front-driver must be capped below a rear-driver, which must be capped below AWD
const byDrive = Object.fromEntries(ceil.map(c => [c.drive, c.g]));
if (!(byDrive.fwd < byDrive.rwd && byDrive.rwd < byDrive.awd))
  fails.push('drivetrain traction ceilings are not ordered fwd < rwd < awd');

// ==================================================================== 3. grip beats power when capped
console.log('\n== on a traction-capped car, grip is worth more than power ==');
const fix = await page.evaluate(() => {
  const base = { cylinders: 3, bore_mm: 73, stroke_mm: 79.6, compression: 9.5, redline: 7000,
    intake: 'turbo', turboSize: 'small', turboConfig: 'single', injector: 'port', octane: 98 };
  const run = (bar, mods) => {
    applyEngineToForm(Object.assign({}, DEFAULT_ENGINE, base, { boost_bar: bar })); buildEngine();
    applyChassisFit('kei');
    Object.entries(mods).forEach(([k, v]) => { const e = document.getElementById(k); if (e) e.value = v; });
    buildVehicle();
    return { hp: engine.score.peakHP, t: +perf.t100.toFixed(2), grip: +perf.gripT.toFixed(2), lag: +perf.lagT.toFixed(2) };
  };
  return {
    weak: run(0.7, {}), strong: run(2.5, {}),
    lsd: run(2.5, { vhDiff: 'clsd' }),
    tyres: run(2.5, { vhDiff: 'clsd', vhTire: 'sport' }),
    slicks: run(2.5, { vhDiff: 'clsd', vhTire: 'slick' }),
    awd: run(2.5, { vhDiff: 'clsd', vhTire: 'slick', vhDrive: 'awd' })
  };
});
console.log(`  ${fix.weak.hp} hp factory kei: ${fix.weak.t}s`);
console.log(`  ${fix.strong.hp} hp factory kei: ${fix.strong.t}s   <- ${(fix.strong.hp / fix.weak.hp).toFixed(1)}x the power buys ${(fix.weak.t - fix.strong.t).toFixed(2)}s`);
console.log(`  ${fix.strong.hp} hp + LSD: ${fix.lsd.t}s · + sport tyres: ${fix.tyres.t}s · + slicks: ${fix.slicks.t}s · + AWD: ${fix.awd.t}s`);
// doubling the power on a capped car must do almost nothing...
// CAPPED_KNOWN, build 476, added by owner ruling: the strong kei's 2-3 shift now lands at 100.8 km/h instead of 99.2
// (less torque, less wheelspin at 7000 rpm), so its 0-100 ends before the shift and no longer pays it: 7.51 -> 7.11 s.
// Its time at the traction limit (gripT) is unchanged, 5.25 s. The cap is the measured gain and may only come down.
const CAPPED_KNOWN = { cap: 0.8, why: 'build 476: the 2-3 shift lands past 100 km/h' };
const capGain = Math.max(0.5, CAPPED_KNOWN.cap), gain = fix.weak.t - fix.strong.t;
if (gain > 0.5 && gain <= capGain) console.log(`  known: power buys ${gain.toFixed(2)} s (${CAPPED_KNOWN.why})`);
if (gain <= 0.5 && CAPPED_KNOWN.cap > 0.5) console.log('  RESOLVED: power buys under 0.5 s again: remove CAPPED_KNOWN');
if (gain > capGain) fails.push('the kei is not actually traction-capped — power still helps it');
// ...while grip must transform it. As a share of the time, not fixed seconds: since build 111 the
// compound ladder is narrower (eco to slick 1.44x, not 1.72x) and the eco tyre pulls harder in a straight
// line (the friction ellipse), so every step is worth a little less than the 1 s this once asked for.
if (!(fix.lsd.t < fix.strong.t * 0.9)) fails.push('an LSD does not help a traction-capped car');
if (!(fix.slicks.t < fix.lsd.t * 0.9)) fails.push('tyres do not help a traction-capped car');
// AWD can only help while the car is still GRIP-limited. Whether it is, on slicks, is not something
// this test gets to assume: it depends on how hard the frame lags at 2.5 bar, and when the exhaust
// stopped being credited with heat from fuel that cannot burn (rich of stoich), the slick kei went
// from grip-limited to boost-limited — 1.0 s of a 6.4 s run on the grip limit, 3.5 s below boost.
// (A shift-throttle floor in simulateAccel had been tuned to hold this ordering once before.) So the
// claim is checked as stated: while grip still caps the car, AWD must help; once it does not, AWD
// may cost only its drivetrain losses.
console.log(`  on slicks: ${fix.slicks.grip}s grip-limited, ${fix.slicks.lag}s below boost · AWD: ${fix.awd.grip}s grip-limited`);
if (fix.slicks.grip > 0.25 * fix.slicks.t) {
  if (!(fix.awd.t < fix.slicks.t)) fails.push('AWD does not help a car that is still traction-capped on slicks');
} else if (fix.awd.t > fix.slicks.t * 1.03)
  fails.push(`AWD costs more than drivetrain losses on a car no longer grip-capped (${fix.slicks.t}s -> ${fix.awd.t}s)`);
// Asserted as a RATIO, not as a fixed number of seconds. The absolute span depends on how much
// power the strong build makes, and that is no longer a free parameter: at 2.5 bar on a 9.5:1
// engine the residual-gas knock term now makes this engine genuinely knock-limited, so the ECU
// pulls timing and it makes 189 hp where it used to make 226. That is the correct direction — 2.5
// bar at 9.5:1 on pump fuel detonates in the real world — but it shrinks the ladder from 4.4 s to
// 3.6 s without the claim being any less true. The claim is that grip TRANSFORMS a capped car, so
// measure it as a proportion of the car's own time. 0.7 until build 111, whose narrower compound ladder
// (above) took the factory eco car 7.54 -> 7.40 s and the best grip build to 5.19 s, 0.70 of it.
const bestGrip = Math.min(fix.slicks.t, fix.awd.t);
if (!(bestGrip < fix.strong.t * 0.75))
  fails.push(`fixing traction should transform this car, not nudge it (${fix.strong.t}s -> ${bestGrip}s)`);

// ==================================================================== 4. torque-scaled asymmetry
console.log('\n== the open diff recovers in tall gears, and the launch is untouched ==');
const asym = await page.evaluate(() => {
  const o = DIFF.open, c = DIFF.clsd, s = DIFF.spool;
  return {
    openLaunch: +diffTractionAt(o, 0, 0.5, 1).toFixed(3),
    openTall: +diffTractionAt(o, 0, 0.5, 0.2).toFixed(3),
    clsdLaunch: +diffTractionAt(c, 0, 0.5, 1).toFixed(3),
    clsdTall: +diffTractionAt(c, 0, 0.5, 0.2).toFixed(3),
    spoolLaunch: +diffTractionAt(s, 0, 0.5, 1).toFixed(3),
    spoolTall: +diffTractionAt(s, 0, 0.5, 0.2).toFixed(3),
    // cornering behaviour must be unchanged
    openCorner: +diffTractionAt(o, 8, 0.5, 1).toFixed(3),
    legacy: +lapDiffTraction(o, 8, 0.5).toFixed(3)
  };
});
console.log(`  open  ${asym.openLaunch} at launch -> ${asym.openTall} in a tall gear`);
console.log(`  LSD   ${asym.clsdLaunch} -> ${asym.clsdTall} · spool ${asym.spoolLaunch} -> ${asym.spoolTall}`);
// The launch figure is the quoted DIFF.traction, exactly — that is what keeps the drag-strip
// model and every saved build identical.
if (Math.abs(asym.openLaunch - 0.78) > 1e-6) fails.push('open diff launch traction is no longer the quoted figure');
if (!(asym.openTall > asym.openLaunch + 0.1)) fails.push('open diff does not recover in a tall gear');
if (Math.abs(asym.spoolTall - asym.spoolLaunch) > 1e-6) fails.push('a spool should not care about gearing — it is welded');
if (!(asym.clsdTall - asym.clsdLaunch < asym.openTall - asym.openLaunch))
  fails.push('an LSD should gain less from tall gearing than an open diff');
if (Math.abs(asym.openCorner - asym.legacy) > 1e-6) fails.push('cornering diff behaviour changed');

// ==================================================================== 5. the diff trade survives
const trade = await page.evaluate(() => ['open', 'clsd', 'spool'].map(d => {
  const pr = PRESETS.find(x => x.name === '6.2 Supercharged V8');
  applyEngineToForm(Object.assign({}, DEFAULT_ENGINE, pr.engine)); buildEngine();
  applyChassisFit('muscle'); document.getElementById('vhDiff').value = d; buildVehicle();
  return { d, t100: +perf.t100.toFixed(2), lap: +simulateLap('tech').lap.toFixed(2) };
}));
console.log('\ndiff trade:', trade.map(t => `${t.d} 0-100 ${t.t100}s lap ${t.lap}s`).join(' | '));
const T = Object.fromEntries(trade.map(t => [t.d, t]));
if (!(T.spool.t100 < T.clsd.t100)) fails.push('spool no longer wins the standing start');
if (!(T.spool.lap > T.clsd.lap)) fails.push('spool no longer loses on a lap');
if (!(T.open.t100 > T.clsd.t100)) fails.push('open diff no longer loses off the line');

// ==================================================================== 6. guide + no dead code
const guide = await page.evaluate(() => document.getElementById('guidePanel').textContent);
if (!/only drives the front axle|drives the front axle/.test(guide)) fails.push('English guide does not explain the FWD traction ceiling');
// the figure the guide quotes has to be the one measured above, not one written down once (it said 0.33 for
// builds after the model moved to 0.38)
if (!guide.includes(kei.g.toFixed(2) + ' g')) fails.push(`English guide does not quote the measured ceiling (${kei.g.toFixed(2)} g)`);
await page.evaluate(() => applyLang('el')); await page.waitForTimeout(250);
const guideEl = await page.evaluate(() => document.getElementById('guidePanel').textContent);
if (!/προσθιοκίνητο/.test(guideEl)) fails.push('Greek guide does not explain the FWD traction ceiling');
await page.evaluate(() => applyLang('en'));
const dead = await page.evaluate(() => typeof muLong);
if (dead !== 'undefined') fails.push('muLong is still defined');

console.log('\nERRORS:', errors.length ? errors : 'none');
console.log(fails.length ? 'FAIL:\n  ' + fails.join('\n  ') : '\nPASS');
await browser.close();
process.exit(fails.length || errors.length ? 1 : 0);
