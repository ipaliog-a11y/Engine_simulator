// Diesels breathe like diesels (build 516).
//
// WHY THIS EXISTS. A diesel is quality-governed: no throttle on its air, the pedal moves the injection pump's rack.
// Until build 516 a diesel on a fixed mixture (a mechanical pump, or EFI set to manual) ran the slider's AFR at any
// pedal, so the 2.0 Turbo Diesel I4 on 'mech' made 325 Nm at 2500 rpm at 10% and 100% pedal alike; it could also be
// fitted with carburettors, ITBs or anti-lag, kept its fuel on the overrun, and the engine view turned a butterfly.
// What must hold:
//   · a mech-pump diesel's torque rises with pedal, and full pedal is the slider's mixture (unchanged);
//   · carbs, sidedrafts and ITBs are disabled in the form on a diesel, and a carb diesel loaded anyway builds as EFI;
//   · a mech-pump diesel cuts fuel on overrun (canDFCO);
//   · anti-lag is off and disabled on a turbo diesel;
//   · the engine view draws no butterfly on a diesel (EFI or mech), and still does on a petrol engine.
import { chromium } from './pw.mjs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const repo = fileURLToPath(new URL('..', import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.goto(pathToFileURL(path.join(repo, 'index.html')).href, { waitUntil: 'networkidle' });
await page.waitForTimeout(300);
const fails = [];

const r = await page.evaluate(() => {
  const g = id => document.getElementById(id), out = {};
  const load = (nm, patch, formPatch) => {
    applyEngineToForm(Object.assign({}, DEFAULT_ENGINE, PRESETS.find(p => p.name === nm).engine, patch || {}));
    for (const k in formPatch || {}) g(k).value = formPatch[k];   // past syncDesignEnable, as a save could
    buildEngine();
  };
  const tqAt = p => withCiLoad(p, () => brakeTorqueRaw(2500, wotMapAt(2500), false));
  load('2.0 Turbo Diesel I4', { intakeSys: 'mech' });
  out.mech = { sys: engine.intakeSys, mode: engine.afrMode, dfco: engine.canDFCO, tq: [0.1, 0.3, 0.6, 1].map(tqAt) };
  out.wot = brakeTorqueRaw(2500, wotMapAt(2500), false);
  out.optsOff = [...g('edIntakeSys').options].filter(o => o.disabled).map(o => o.value).sort();
  out.coerced = ['carb4', 'sidedraft', 'itb'].map(s => { load('2.0 Turbo Diesel I4', {}, { edIntakeSys: s }); return engine.intakeSys; });
  load('2.0 Turbo Diesel I4', { antilag: true }, { edAntilag: 'yes' });
  const built = engine.antilag; syncDesignEnable();
  out.als = { built, turbo: engine.intake, formOff: g('edAntilag').disabled, form: g('edAntilag').value };
  setTab('engine');
  const bf = (nm, patch) => { load(nm, patch); state.rpm = 2500; state.throttle = 0.3; state.map = 1; state.powerHP = 50; state.blown = false;
    drawEngine(0); return drawIntakeSide.dbg.butterflies; };
  out.bf = { dEfi: bf('2.0 Turbo Diesel I4'), dMech: bf('2.0 Turbo Diesel I4', { intakeSys: 'mech' }), petrol: bf('1.6 Sport NA I4') };
  return out;
});
await browser.close();
console.log(JSON.stringify(r));
const m = r.mech;
if (m.sys !== 'mech' || m.mode !== 'fixed') fails.push(`mech diesel built as ${m.sys}/${m.mode}`);
for (let i = 1; i < m.tq.length; i++) if (!(m.tq[i] > m.tq[i - 1] + 5)) fails.push(`torque does not rise with pedal: ${m.tq.map(t => t.toFixed(0))}`);
if (Math.abs(m.tq[3] - r.wot) > 0.01) fails.push(`full pedal ${m.tq[3]} differs from the WOT curve ${r.wot}`);
if (!m.dfco) fails.push('mech diesel cannot cut fuel on overrun');
if (r.optsOff.join() !== 'carb1,carb2,carb4,itb,sidedraft') fails.push(`disabled intake options on a diesel: ${r.optsOff}`);
if (r.coerced.some(s => s !== 'efi')) fails.push(`carb/ITB diesel built as ${r.coerced}`);
if (r.als.turbo !== 'turbo') fails.push('diesel archetype is not a turbo: the anti-lag check is void');
if (r.als.built || !r.als.formOff || r.als.form !== 'no') fails.push(`anti-lag on a diesel: ${JSON.stringify(r.als)}`);
if (r.bf.dEfi || r.bf.dMech) fails.push(`butterflies drawn on a diesel: ${JSON.stringify(r.bf)}`);
if (!(r.bf.petrol > 0)) fails.push('no butterfly drawn on a petrol engine');
for (const e of errors) fails.push(e);
if (fails.length) { console.log('FAIL\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('PASS');
