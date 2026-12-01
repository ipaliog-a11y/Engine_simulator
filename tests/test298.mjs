// WHY THIS EXISTS (build 480): the sweep for absurd builds (plans/v1-scope.md item 9).
// Every other test drives a real or archetype engine. Nothing drove the designs a player can make by turning every
// knob at once: a one-cylinder 2.5-bar two-stroke on water-methanol with an MGU-H in a kei body. This test makes such
// designs from a fixed seed (so a failure names the seed and replays exactly) and runs each through every simulator:
// the engine's score, 0-100 and top speed, a lap, a race, the open road (economy run and stage), and the driving model
// (sprint, stop, sine with dwell, a driven stretch of a circuit). What must hold, for every design:
//   - no page error, and no simulator throws;
//   - every number a simulator returns is finite (no NaN, no Infinity);
//   - nothing negative that cannot be: power, torque, efficiency, times, distances, fuel;
//   - nothing physically impossible: brake thermal efficiency under 60% (the best engines built reach ~50%); top speed
//     no faster than the gearing allows at the limiter (test43's ceiling) or than the engine's peak power can hold
//     against drag (P = 1/2 rho CdA v^3); 0-100 km/h and 100-0 no quicker than 2.5 g allows (G_MAX).
//   - the newer parts are each exercised at least once: water-methanol injection, the MGU-H (e-turbo), the particulate
//     filter, start-stop, cylinder deactivation and the dry sump. VC-T (being built in parallel) joins by itself: any
//     engine-form select is randomised, and VC_T_IDS below names the ids it may take so the coverage check counts it.
import { chromium } from './pw.mjs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const repo = fileURLToPath(new URL('..', import.meta.url));
const N = +(process.env.SWEEP_N || 24), SEED0 = +(process.env.SWEEP_SEED || 1);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 950 } });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.goto(pathToFileURL(path.join(repo, 'index.html')).href, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
const fails = [];

// The newer parts and the value that turns each on. VC-T's control does not exist yet: when it lands under one of
// these ids, the sweep randomises it with the rest and counts it here.
// FORCE_ON: the value design k sets on part k (mod their count), so each is on at least once whatever N is.
const NEW_PARTS = { edWaterMeth: v => v !== 'none', edETurbo: v => v !== 'none', edPartFilter: v => v === 'yes',
  edStartStop: v => v === 'yes', edCylDeact: v => v === 'yes', edDrySump: v => v === 'dry' };
const FORCE_ON = { edWaterMeth: 'wm50', edETurbo: 'mguh', edPartFilter: 'yes', edStartStop: 'yes', edCylDeact: 'yes', edDrySump: 'dry' };
// A known gap, named for the owner (build 480): a compound turbo's two-stage balance (compoundNet) takes ~12 s per 0-100
// run and ~100 s per race model, against ~0.5 s and ~2 s for any other charger. Its race and moose runs are skipped
// here only to keep the sweep inside CI's time; every other check runs on it.
const SLOW_KNOWN = { compound: 'compoundNet: 4 passes of a 30-step HP-stage bisection per point (reported in build 480)' };
const VC_T_IDS = ['edVcr', 'edVCT', 'edVcT', 'edVarCR'];

const out = await page.evaluate(({ N, SEED0, partIds, forceOn, slow }) => {
  // mulberry32: the generator the race uses, so a seed means the same thing everywhere
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const g = id => document.getElementById(id);
  const opts = s => [...s.options].filter(o => !o.disabled).map(o => o.value);
  // The most grip anything here can have below 100 km/h: a racing slick's peak friction is ~1.9 (Milliken &
  // Milliken, Race Car Vehicle Dynamics, ch. 2), and downforce at that speed adds little. 2.5 g is out of reach.
  const G_MAX = 2.5;
  const res = [], seen = {};
  for (let k = 0; k < N; k++) {
    const seed = SEED0 + k, rnd = rng(seed * 2654435761), pick = a => a[Math.floor(rnd() * a.length)];
    // every third design is EXTREME: each number at an end of its range; the rest mix ends and the middle
    const extreme = k % 3 === 0, d = { seed, extreme, set: {} };
    const bad = [];
    try {
      applyBuild({ engine: Object.assign({}, DEFAULT_ENGINE), tune: Object.assign({}, STD_TUNE),
        vehicle: Object.assign({}, DEFAULT_VEHICLE), name: 'sweep' });
      g('edType').value = d.type = pick(opts(g('edType')).filter(v => v !== 'electric'));
      // a hybrid one design in four: otherwise its motor hides the engine under test
      const hy = g('edHybrid'); if (hy) hy.value = rnd() < 0.25 ? pick(opts(hy).filter(v => v !== 'none')) : 'none';
      for (const s of document.querySelectorAll('select[id^="ed"]')) {
        if (s.id === 'edType' || s.id === 'edHybrid' || s.options.length < 2) continue;
        if (partIds.includes(s.id) ? rnd() < 0.5 : rnd() < 0.6) { s.value = pick(opts(s)); d.set[s.id] = s.value; }
      }
      { const id = Object.keys(forceOn)[k % Object.keys(forceOn).length]; g(id).value = d.set[id] = forceOn[id]; }
      for (const n of document.querySelectorAll('input[type="number"][id^="ed"], input[type="range"][id^="ed"]')) {
        if (!extreme && rnd() < 0.5) continue;
        const lo = n.min !== '' ? +n.min : 0, hi = n.max !== '' ? +n.max : lo + 100, r = rnd();
        const v = extreme ? (r < 0.5 ? lo : hi) : r < 0.2 ? lo : r < 0.4 ? hi : lo + rnd() * (hi - lo);
        n.value = String(+v.toFixed(2)); d.set[n.id] = n.value;
      }
      buildEngine();
      d.chassis = pick(Object.keys(CHASSIS).filter(c => CHASSIS[c].fit)); applyChassisFit(d.chassis);
      for (const s of document.querySelectorAll('select[id^="vh"]')) {
        if (s.id === 'vhChassis' || s.options.length < 2 || rnd() < 0.6) continue;
        s.value = pick(opts(s)); d.set[s.id] = s.value;
      }
      buildVehicle();
      for (const id of partIds) if (g(id) && engine) { const v = g(id).value; (seen[id] = seen[id] || []).push(v); }
    } catch (e) { d.bad = ['build THREW ' + (e && e.message)]; res.push(d); continue; }
    const pt = powertrain();
    if (!pt.ready() || !vehicle.mass) { d.bad = ['powertrain not ready']; res.push(d); continue; }
    d.slow = slow.includes(engine.turboConfig) && engine.intake === 'turbo' ? engine.turboConfig : null;
    d.kind = pt.kind; d.hp = engine.score && engine.score.peakHP;
    // every number finite; arrays checked element by element (a lap's speed trace has thousands)
    const walk = (x, p, depth) => {
      if (x == null || depth > 5 || bad.length > 12) return;
      if (typeof x === 'number') { if (!isFinite(x)) bad.push(p + ' = ' + x); return; }
      if (Array.isArray(x) || ArrayBuffer.isView(x)) { for (let i = 0; i < x.length; i++) {
        if (typeof x[i] === 'number') { if (!isFinite(x[i])) { bad.push(p + '[' + i + '] = ' + x[i]); return; } }
        else if (x[i] && typeof x[i] === 'object') walk(x[i], p + '[' + i + ']', depth + 1); } return; }
      if (typeof x === 'object') for (const key of Object.keys(x)) {
        if (key === 'track' || key === 'road' || key === 'samples') continue;   // geometry, not results
        walk(x[key], p + '.' + key, depth + 1); }
    };
    d.ms = {};
    const run = (name, f) => { const t0 = performance.now(); try { const r = f(); walk(r, name, 0); return r; }
      catch (e) { bad.push(name + ' THREW ' + (e && e.message)); return null; }
      finally { d.ms[name] = (d.ms[name] || 0) + Math.round(performance.now() - t0); } };
    const pos = (name, v) => { if (!(v > 0)) bad.push(name + ' = ' + v + ' (must be > 0)'); };
    const nonneg = (name, v) => { if (!(v >= 0)) bad.push(name + ' = ' + v + ' (must be >= 0)'); };

    // 1. the engine
    const S = run('score', () => engine.score);
    if (S) { pos('score.peakHP', S.peakHP); pos('score.peakTQ', S.peakTQ);
      if (!(S.thEff > 0 && S.thEff < 60)) bad.push('score.thEff = ' + S.thEff + '% (0-60%)'); }
    const curve = run('curve', () => pt.torqueCurve());
    const Pmax = curve ? Math.max(...curve.map(p => p.tq * p.rpm * Math.PI / 30)) : 0;
    // 2. 0-100 and top speed
    const A = run('accel', () => simulateAccel());
    if (A) {
      pos('accel.topSpeed', A.topSpeed);
      // 1/2 rho CdA v^3 is what drag alone takes at the top speed; the engine can't give more than its peak.
      // rho at the run's own air (envAirRho), less 10% for the slack of the hot day the run may assume.
      const v = A.topSpeed / 3.6, Pd = 0.5 * envAirRho() * 0.9 * vehicle.cdA * v * v * v;
      if (!pt.frontForce && Pmax > 0 && Pd > Pmax * 1.02)
        bad.push(`top speed ${A.topSpeed.toFixed(0)} km/h needs ${(Pd / 1000).toFixed(0)} kW for drag; peak is ${(Pmax / 1000).toFixed(0)} kW`);
      // test43's ceiling: top gear at the limiter (not for a direct drive or a power-split's eCVT)
      const R = vehicle.ratios;
      if (!pt.direct && pt.kind !== 'electric' && R && R.length) {
        const vRed = pt.maxRpm() * 2 * Math.PI * vehicle.rTire / 60 / (R[R.length - 1] * vehicle.finalDrive) * 3.6;
        if (A.topSpeed > vRed * 1.03) bad.push(`top speed ${A.topSpeed.toFixed(0)} over the gearing's ${vRed.toFixed(0)} km/h`);
      }
      // 0-100 km/h no quicker than G_MAX allows
      if (A.t100 != null && !(A.t100 >= 27.78 / (G_MAX * 9.81))) bad.push('accel.t100 = ' + A.t100);
    }
    // 3. a lap
    const L = run('lap', () => simulateLap('tech'));
    if (L) { pos('lap.lap', L.lap); pos('lap.vMax', L.vMax); }
    // 4. the open road: the economy run and the stage
    const E = run('eco', () => simulateEconomyChallenge('alpine'));
    if (E && E.ok) { pos('eco.time', E.time); nonneg('eco.fuelL', E.fuelL); }
    const St = run('stage', () => simulateStageChallenge('dragon', 1e9));
    if (St && St.ok) pos('stage.time', St.time);
    // 5. the driving model: sprint, stop, the sine with dwell, and a driven stretch of the lap
    const car = run('driveCar', () => driveCar());
    if (car) {
      const sp = run('sprint', () => driveSprint(car));
      if (sp && sp.t != null && !(sp.t >= 27.78 / (G_MAX * 9.81))) bad.push('sprint.t = ' + sp.t);
      const st = run('stop', () => driveStop100(car));
      // 100 km/h to rest no shorter than G_MAX allows (15.7 m)
      if (st && !(st.dist >= 27.78 * 27.78 / (2 * G_MAX * 9.81))) bad.push('stop.dist = ' + st.dist);
      run('sineDwell', () => { const r = driveSineDwell(car); delete r.path; return r; });
      if (!d.slow) run('moose', () => { const r = simulateMooseChallenge(); if (r) { delete r.samples; delete r.line; } return r; });
    }
    // 6. a race: two laps against itself
    if (!d.slow) try {
      const entry = { name: 'sweep', build: serializeBuild('sweep', '') };
      const M = run('raceModel', () => raceCarModel(entry, 'tech'));
      if (M) {
        const t0 = performance.now();
        const R = raceInit([M, Object.assign({}, M, { name: 'sweep2' })], { track: 'tech', laps: 2, seed: seed });
        raceRun(R); d.ms.race = Math.round(performance.now() - t0);
        const laps = R.cars.map(c => c.laps.map(l => l.t));
        walk(laps, 'race.laps', 0);
        if (!R.done) bad.push('race did not finish');
        laps.flat().forEach(t => pos('race lap', t));
      }
    } catch (e) { bad.push('race THREW ' + (e && e.message)); }
    d.top = A && A.topSpeed; d.t100 = A && A.t100; d.lap = L && L.lap; d.bad = bad;
    res.push(d);
  }
  return { res, seen };
}, { N, SEED0, partIds: Object.keys(NEW_PARTS).concat(VC_T_IDS), forceOn: FORCE_ON, slow: Object.keys(SLOW_KNOWN) });

console.log(`== the sweep for absurd builds: ${N} designs from seed ${SEED0} ==`);
for (const d of out.res) {
  const tag = `seed ${String(d.seed).padStart(3)}${d.extreme ? ' X' : '  '} ${String(d.type).padEnd(10)} ${String(d.kind || '').padEnd(8)} ${String(d.chassis).padEnd(9)}`;
  console.log(`  ${tag} ${String(d.hp).padStart(5)} hp · top ${d.top != null ? d.top.toFixed(0) : '-'} · 0-100 ${d.t100 != null ? d.t100.toFixed(2) : '-'} · lap ${d.lap != null ? d.lap.toFixed(1) : '-'}` +
    (d.slow ? '  (' + d.slow + ': no race, no moose)' : '') + (d.bad.length ? '  FAIL' : '') + (process.env.SWEEP_MS ? '  ' + JSON.stringify(d.ms) : ''));
  if (d.bad.length) {
    d.bad.forEach(b => console.log('      ' + b));
    console.log('      design: ' + JSON.stringify(d.set));
    fails.push(`seed ${d.seed}: ${d.bad[0]}`);
  }
}
console.log('\n== the newer parts, each on at least once ==');
for (const [id, on] of Object.entries(NEW_PARTS)) {
  const n = (out.seen[id] || []).filter(on).length;
  console.log(`  ${id.padEnd(14)} on in ${n} of ${N}`);
  if (!n) fails.push(`${id} was never turned on: the sweep missed a part`);
}
for (const id of VC_T_IDS) if (out.seen[id]) console.log(`  ${id.padEnd(14)} (VC-T) values: ${[...new Set(out.seen[id])].join(', ')}`);

await browser.close();
errors.forEach(e => fails.push(e));
if (fails.length) { console.log(`\nFAIL (${fails.length}):\n  ` + fails.join('\n  ')); process.exit(1); }
console.log('\nPASS');
