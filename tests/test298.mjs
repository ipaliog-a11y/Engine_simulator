// Variable compression, Nissan VC-T (build 480).
//
// WHY THIS EXISTS. The KR15DDT runs 14:1 at light load and down to 8:1 under boost (Nissan); the model held it at a
// fixed 12:1. The VC-T part picks, at each point, the highest ratio whose end gas survives best-torque spark. What
// must hold:
//   · the part is off by default, so a custom build's ratio is its own at every point;
//   · on the KR15DDT preset the ratio is 14 at light load and lower at full boost, never below 8;
//   · a diesel cannot fit it (the form disables it and the build clears it).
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
  const out = { def: engine.vcr, defCr: crAt(3000, 1.0), defComp: engine.compression };
  const p = HYB_ENGINE_PRESETS.find(x => x.name.includes('KR15DDT'));
  applyEngineToForm(Object.assign({}, DEFAULT_ENGINE, p.engine)); buildEngine();
  out.vcr = engine.vcr;
  out.light = crAt(2000, 0.5);
  out.wot = [2000, 3000, 4000, 5000].map(n => crAt(n, wotMapAt(n)));
  const d = document.getElementById('edType');
  d.value = 'diesel'; d.dispatchEvent(new Event('change')); buildEngine();
  out.diesel = { vcr: engine.vcr, dis: document.getElementById('edVcr').disabled };
  return out;
});
console.log('== default: vcr ' + r.def + ', ratio at 3000 rpm WOT ' + r.defCr + ' (compression ' + r.defComp + ') ==');
console.log('== KR15DDT: light load ' + r.light.toFixed(2) + ':1; full boost at 2000-5000 rpm ' + r.wot.map(c => c.toFixed(2)).join(' / ') + ' ==');
console.log('== diesel: vcr ' + r.diesel.vcr + ', field disabled ' + r.diesel.dis + ' ==');
if (r.def !== false) fails.push('VC-T is on by default');
if (r.defCr !== r.defComp) fails.push('with VC-T off the ratio is not the build\'s own');
if (!r.vcr) fails.push('the KR15DDT preset does not carry VC-T');
if (Math.abs(r.light - 14) > 1e-9) fails.push('KR15DDT at light load is ' + r.light + ':1, not 14');
if (!r.wot.some(c => c < 13.5)) fails.push('KR15DDT never lowers its ratio at full boost');
if (r.wot.some(c => c < 8 - 1e-6 || c > 14 + 1e-9)) fails.push('KR15DDT ratio leaves 8-14:1');
if (r.diesel.vcr || !r.diesel.dis) fails.push('a diesel keeps VC-T');

await browser.close();
for (const e of errors) fails.push(e);
if (fails.length) { console.log('FAIL:\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('PASS');
