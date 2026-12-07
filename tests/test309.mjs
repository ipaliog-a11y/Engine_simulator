// HOLD CELL and REPRODUCE FREEZE FRAME land on their cell (build 517).
//
// WHY THIS EXISTS. Both buttons set the pedal to map / mapMax, which ignores the throttle law in mapTarget (the plate's
// area against the engine's draw, which grows with rpm) and, on a diesel, that the fuel-map rows are load, the pedal
// itself. A diesel's full-load row at 1000 rpm settled on row 2; a 1.6 NA's row 0 at 2771 rpm on row 1.3. What must hold:
//   · after HOLD CELL on cells of an NA petrol, a turbo petrol and a diesel, and the bench settling, the live row is
//     within TOL_ROW of the held row and the live column within TOL_COL of the held column;
//   · REPRODUCE FREEZE FRAME settles a petrol on the recorded MAP, within the same share of a row;
//   · no page errors.
// 0.3 of a row or column: the pedal is solved at the cell's rpm, but the brake holds only above its target, at target +
// torque / brakeGain (brakeTorque), so the engine settles a little above the cell (measured +0.03 to +0.2 column) and
// the plate's pressure falls with rpm. Under a third of a cell is still unmistakably that cell.
import { chromium } from './pw.mjs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const repo = fileURLToPath(new URL('..', import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.goto(pathToFileURL(path.join(repo, 'index.html')).href, { waitUntil: 'networkidle' });
await page.evaluate(() => { const t = document.getElementById('titleScreen'); if (t) t.hidden = true; setTab('engine'); });
await page.waitForTimeout(400);
const fails = [], TOL_ROW = 0.3, TOL_COL = 0.3;
const CASES = [['1.6 Sport NA I4', 0, 3], ['1.6 Sport NA I4', 2, 3], ['1.6 Sport NA I4', 4, 5],
  ['2.0 Turbo Hot-Hatch I4', 2, 3], ['2.0 Turbo Hot-Hatch I4', 4, 4],
  ['2.0 Turbo Diesel I4', 5, 0], ['2.0 Turbo Diesel I4', 3, 1], ['2.0 Turbo Diesel I4', 2, 4]];
const res = await page.evaluate(cases => {
  const settle = () => { for (let i = 0; i < 1500; i++) { stepEngine(0.02); updatePhysics(); } };
  const live = () => ({ row: withCiLoad(state.throttle, () => fmRowOf(state.rpm, state.map)),
    col: (state.rpm - 1000) / (engine.redline - 1000) * (FM_COLS - 1), rpm: Math.round(state.rpm), thr: +state.throttle.toFixed(3) });
  const eng = n => { const p = FACTORY_ENGINES.find(e => e.name === n); applyBuild({ engine: Object.assign({}, DEFAULT_ENGINE, p.engine), tune: Object.assign({}, STD_TUNE), name: p.name }); };
  const out = [];
  for (const [n, r, c] of cases) {
    eng(n); setTab('engine'); ecuScreen('maps'); ecu.map = 'fuel';
    selectFmCell(c, r); ecuHold(); settle();
    out.push(Object.assign({ n, r, c }, live()));
  }
  // freeze frame on a petrol: a recorded MAP at an rpm, reproduced
  eng('1.6 Sport NA I4'); setTab('engine');
  obd.codes.P0171 = { status: 'confirmed', clean: 0, newCycle: false, ff: { rpm: 3000, load: 40, map: 0.6, coolant: 90, lam: 1, boost: 0, volt: 13.4 } };
  ecuReproduce('P0171'); settle();
  out.push({ n: 'freeze frame', map: +state.map.toFixed(3), want: 0.6, mapMax: engine.mapMax, rpm: Math.round(state.rpm) });
  return out;
}, CASES);
for (const x of res) {
  console.log(JSON.stringify(x));
  if (x.n === 'freeze frame') {
    const tol = TOL_ROW * (x.mapMax - 0.3) / 5;   // TOL_ROW of a row, in bar
    if (!(Math.abs(x.map - x.want) <= tol)) fails.push(`freeze frame settled at MAP ${x.map}, recorded ${x.want} (±${tol.toFixed(3)})`);
    continue;
  }
  if (!(Math.abs(x.row - x.r) <= TOL_ROW)) fails.push(`${x.n} row ${x.r} col ${x.c}: live row ${x.row.toFixed(2)}`);
  if (!(Math.abs(x.col - x.c) <= TOL_COL)) fails.push(`${x.n} row ${x.r} col ${x.c}: live col ${x.col.toFixed(2)}`);
}
await browser.close();
if (errors.length) fails.push(...errors);
if (fails.length) { console.log('\nFAIL\n' + fails.map(f => '  - ' + f).join('\n')); process.exit(1); }
console.log('\nPASS');
