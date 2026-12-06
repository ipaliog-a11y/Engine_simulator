// Taking the catalyst off leaves the lambda sensor (build 518).
//
// WHY THIS EXISTS. A decat engine lost its lambda sensor, and with it its closed-loop fuel trim, though the control
// sensor sits ahead of the catalyst on a real car. What must hold:
//   · a decat EFI petrol (port injection) keeps a narrowband sensor, and its loop runs and swings about lambda 1;
//   · a carburettor engine and a diesel on mechanical injection have no sensor (no ECU to read one), catalyst or not;
//   · an EFI diesel has a wideband one.
import { chromium } from './pw.mjs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const repo = fileURLToPath(new URL('..', import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.goto(pathToFileURL(path.join(repo, 'index.html')).href, { waitUntil: 'networkidle' });
const fails = [];

const r = await page.evaluate(() => {
  const build = (base, over) => applyBuild({ engine: Object.assign({}, base.engine, over), tune: Object.assign({}, STD_TUNE),
    vehicle: Object.assign({}, DEFAULT_VEHICLE), name: 'decat' });
  const petrol = FACTORY_ENGINES.find(p => /4A-GE/.test(p.name)), diesel = FACTORY_ENGINES.find(p => p.engine.type === 'diesel');
  const o = {};
  build(petrol, { cat: 'none', intakeSys: 'efi', injector: 'port', afrMode: 'auto' }); o.decat = engine.lambdaSensor;
  obdReset(); o2Loop = { live: false, on: true, trim: 0, t: 0, hist: [], seen: 1, side: 0 };
  state.throttle = 0.3; state.load = 0.8; state.coolant = 90;
  const dt = 1 / 60, lam = [];
  let active = false;
  for (let i = 0; i < 60 * 12; i++) {
    stepEngine(dt); o2LoopStep(dt); o2Loop.live = true; try { updatePhysics(); } finally { o2Loop.live = false; }
    obdStep(dt); state.coolant = 90;
    if (o2LoopActive()) active = true;
    if (i >= 60 * 6) lam.push(state.afr / engine.stoichAFR);
  }
  o.active = active; o.lo = Math.min(...lam); o.hi = Math.max(...lam);
  build(petrol, { cat: 'stock', intakeSys: 'carb2' }); o.carb = engine.lambdaSensor;
  build(petrol, { cat: 'none', intakeSys: 'carb2' }); o.carbDecat = engine.lambdaSensor;
  build(diesel, { intakeSys: 'mech' }); o.mechDiesel = engine.lambdaSensor;
  build(diesel, { intakeSys: 'efi' }); o.efiDiesel = engine.lambdaSensor;
  return o;
});

console.log(`== decat EFI petrol: ${r.decat}, loop ${r.active ? 'closed' : 'open'}, lambda ${r.lo.toFixed(3)}..${r.hi.toFixed(3)} ==`);
console.log(`== carburettor: ${r.carb} (decat ${r.carbDecat}); mechanical diesel: ${r.mechDiesel}; EFI diesel: ${r.efiDiesel} ==`);
if (r.decat !== 'narrow') fails.push('a decat EFI petrol lost its lambda sensor');
if (!r.active || !(r.lo < 1 && r.hi > 1 && r.hi - r.lo < 0.1)) fails.push('a decat EFI petrol does not run closed loop about lambda 1');
if (r.carb !== 'none' || r.carbDecat !== 'none') fails.push('a carburettor engine has a lambda sensor');
if (r.mechDiesel !== 'none') fails.push('a diesel on mechanical injection has a lambda sensor');
if (r.efiDiesel !== 'wide') fails.push('an EFI diesel has no wideband sensor');

if (errors.length) console.log('ERRORS:\n  ' + errors.join('\n  '));
if (fails.length) console.log('\nFAIL:\n  ' + fails.join('\n  '));
else console.log('\nOK: the control sensor stays with the ECU, not the catalyst.');
await browser.close();
process.exit(fails.length || errors.length ? 1 : 0);
