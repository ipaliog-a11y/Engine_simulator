// WHY THIS EXISTS (build 519): a diesel's catalyst is an oxidation catalyst (DOC), and urea SCR (AdBlue) is its NOx
// control. Until build 519 a diesel's "stock cat" cut 90% of NOx and 97% of PM with no source. What must hold:
//   · a DOC alone does not cut NOx: tailpipe NOx is the same with the cat cold and hot, while CO falls;
//   · the DOC burns only the soluble ~25% of the PM, so PM is not cut twice (DOC then DPF);
//   · SCR cuts NOx only when hot: none below its 200 °C dosing limit, ~90% at 450 °C;
//   · AdBlue use follows the NO converted: 60.06 / (2 × 30.01) / 0.325 = 3.08 g per g;
//   · the SCR option is disabled on petrol and a petrol engine never carries it; an engine saved without the field has
//     none; a factory diesel with SCR shows the ADBLUE tile on LIVE;
//   · no page errors.
import { chromium } from './pw.mjs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const repo = fileURLToPath(new URL('..', import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.goto(pathToFileURL(path.join(repo, 'index.html')).href, { waitUntil: 'networkidle' });
const fails = [];

const r = await page.evaluate(() => {
  const out = {};
  const load = (name, over) => {
    const pr = PRESETS.find(x => x.name === name);
    applyEngineToForm(Object.assign({}, DEFAULT_ENGINE, pr.engine, over || {}));
    syncDesignEnable();
    buildEngine();
  };
  const at = tCat => { const lam = 1.8; return calcPipeEmissions(2500, 1.6, lam, 0.004, 0, 90, tCat, false); };
  load('2.0 Turbo Diesel I4', { cat: 'stock' });
  out.savedScr = engine.scr;
  const cold = at(23), hot = at(450);
  out.noxCold = cold.nox; out.noxHot = hot.nox; out.coCold = cold.co; out.coHot = hot.co;
  out.pmRatioDoc = hot.pm / cold.pm;
  load('2.0 Turbo Diesel I4', { cat: 'stock', partFilter: true });
  out.pmRatioDocDpf = at(450).pm / cold.pm;
  load('2.0 Turbo Diesel I4', { cat: 'stock', scr: true });
  out.scrOn = engine.scr;
  const s150 = at(150), s450 = at(450);
  out.noxScr150 = s150.nox; out.def150 = s150.def; out.noxScr450 = s450.nox; out.def450 = s450.def;
  out.defPerNo = s450.def / (hot.nox - s450.nox);
  load('Cummins 6.7 (Ram HD 2019 HO)');
  out.cumminsScr = engine.scr;
  state.rpm = 2000; state.throttle = 0.6; state.coolant = 90; state.tCat = 450; state.fuelCut = false;
  state.ve = computeVE(state.rpm, liveMap());
  updateEnginePhysics(); updateUI();
  const d = document.getElementById('statDEF');
  out.defTileShown = d.style.display !== 'none'; out.defTile = d.querySelector('.value').textContent;
  out.emDEF = state.emDEF;
  load('2.0 Turbo Diesel I4', { fuel: 'gasoline', type: 'petrol4', scr: true });
  out.petrolScr = engine.scr; out.petrolCtlDisabled = document.getElementById('edScr').disabled;
  return out;
});

const near = (a, b, tol) => Math.abs(a - b) <= tol * Math.abs(b);
if (r.savedScr !== false) fails.push('an engine without the scr field must load with no SCR');
if (!near(r.noxHot, r.noxCold, 1e-9)) fails.push(`DOC must not cut NOx: hot ${r.noxHot} vs cold ${r.noxCold}`);
if (!(r.coHot < r.coCold * 0.1)) fails.push(`a hot DOC must oxidise CO: ${r.coHot} vs ${r.coCold}`);
if (!near(r.pmRatioDoc, 1 - 0.25 * 0.97, 0.01)) fails.push(`DOC PM cut should be the SOF share only (~24%): ratio ${r.pmRatioDoc}`);
if (!near(r.pmRatioDocDpf, (1 - 0.25 * 0.97) * 0.04, 0.01)) fails.push(`DOC + DPF should cut PM once each: ratio ${r.pmRatioDocDpf}`);
if (!r.scrOn) fails.push('scr should be on when chosen on a diesel');
if (!near(r.noxScr150, r.noxCold, 1e-9) || r.def150 !== 0) fails.push(`a cold SCR must not dose: NOx ${r.noxScr150}, AdBlue ${r.def150}`);
if (!(r.noxScr450 < r.noxHot * 0.12 && r.noxScr450 > r.noxHot * 0.08)) fails.push(`hot SCR should cut ~90% of NOx: ${r.noxScr450} vs ${r.noxHot}`);
if (!near(r.defPerNo, 60.06 / (2 * 30.01) / 0.325, 1e-6)) fails.push(`AdBlue per g NO converted should be 3.08: ${r.defPerNo}`);
if (!r.cumminsScr) fails.push('the 2019 Ram HD Cummins carries SCR');
if (!r.defTileShown || !(r.emDEF > 0)) fails.push(`ADBLUE tile should show a dose on a hot SCR diesel: shown ${r.defTileShown}, ${r.emDEF} g/s`);
if (r.petrolScr !== false || !r.petrolCtlDisabled) fails.push(`SCR must be off and its control disabled on petrol: ${r.petrolScr}, disabled ${r.petrolCtlDisabled}`);
if (errors.length) fails.push(...errors);

console.log(JSON.stringify(r, null, 2));
await browser.close();
if (fails.length) { console.error('FAILS:\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('test311 PASS');
