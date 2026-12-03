// The register of fitted numbers (build 259).
//
// WHY THIS EXISTS. v1.0 is "every number derived, not fitted", and until build 259 nothing listed what was still
// fitted, so the finish could not be called. plans/fitted-register.json is that list. What must hold:
//   · every entry still points at its number in src/js (an entry whose number is gone must be deleted);
//   · the open entries and the files awaiting an audit only shrink: lower OPEN and AUDIT here when one goes;
//   · a number may be kept as a rule only by the owner's decision: RULES is the signed-off list.
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
const repo = fileURLToPath(new URL('..', import.meta.url));
const OPEN = 0,    // 0 since build 501 (Q10): EV_RATIO, AERO_FRONT/REAR and AERO_FLOOR kept as rules until after v1.0. 3 since build 476: catRampTop retired by the valves' derived pumping work (valvePumpMEP). 4 since build 420: SPRING_STEP/BAR_STEP/DAMPER_STEP retired by the SPRINGS, BARS & DAMPERS part, TYRE_KZ by Rhyne's stiffness (build 418). 6 since build 363: phase E's four (DIFF_ASYM0, KVCAP, TYRE_SLIP, TYRE_CC) kept as rules until after v1.0. 10 since build 332: THROAT_RATIO signed off as a rule. 11 since build 319: phase B's last 10 (all but B2 and B6) signed off as rules until after v1.0. 21 since build 316: phase C's last 12 signed off as rules until after v1.0. 33 since build 314: MOTOR.statorShape retired, the stator diameter a part. 34 since build 302: SAT_K (magnet motors), the field-weakening constants and the iron's 80/20 retired by the circuit solved under load. 37 since build 299: RACE.pitLoss retired by the pit lane's length. 38 since build 295: TYRE_RACE and the TIRE_TYPE windows signed off as rules until after v1.0. 40 since build 294: TURBO_CONFIG retired (a compound's two stages). 41 since build 292: FLUX_KM retired by the magnets as geometry. Before: 42 since build 284: electric.js audited, its 15 fitted numbers listed (phase C). Before: 27 since build 278: DRIVE_DRIVER signed off as a rule. Before: 27 since build 266 (TYRE_CC); 28 since build 269: DRIVE_DRIVER, the stepped car's driver, awaiting sign-off as a rule
      AUDIT = 10, RULES = ['RACE_DRIVERS', 'part costs', 'DRIVE_DRIVER', 'TYRE_RACE', 'TIRE_TYPE windows', 'RACE racecraft',
        // build 316, owner's sign-off: phase C simplified, these kept until after v1.0
        'HYB_RACE.margin', 'EV_RACE', 'MOTOR.mech', 'MOTOR_COOLING', 'RETENTION.vTip', 'INVERTER', 'ACTIVE_TO_MOTOR',
        'IM.leakage', 'CHEM.cells', 'PACK.overheads', 'PACK.thermal', 'EV_BMS',
        // build 319, owner's sign-off: phase B simplified, these kept until after v1.0 (B2 and B6 stay open)
        'CAM.ampMul', 'CAM.loWiden', 'CAM.idleRpm', 'TURB_WHEEL', 'SC_TYPE', 'VANE_R2/VANE_H', 'plenum volume', 'veBell',
        'typeImep', 'INTAKE_SYS metering and idle',
        // build 332, owner's sign-off: no maker publishes a port throat
        'THROAT_RATIO',
        // build 363, owner's sign-off: phase E's four wait for driving-sim J, after v1.0
        'DIFF_ASYM0', 'KVCAP', 'TYRE_SLIP', 'TYRE_CC',
        // build 501 (Q10), ruled under the owner's delegation (plans/v1-autopilot.md, v1-decisions.md): no source for the rest
        'EV_RATIO', 'AERO_FRONT/REAR', 'AERO_FLOOR',
        // build 505 (Q12), the same delegation: unsourced constants from builds 467-471 found by the gate's audit
        'WET_SUMP', 'TIP_LIMIT', 'E_TURBO.baseFrac',
        // build 506 (Q12b), owner's ruling (2026-12-03): derived from Porsche's qualitative claim until a measured W/K is sourced
        'PACK_COOLING.liquid_hev'];   // DRIVE_DRIVER: owner's sign-off, build 278
const reg = JSON.parse(readFileSync(path.join(repo, 'plans/fitted-register.json'), 'utf8'));
const fails = [];
for (const e of reg.entries) {
  let src = '';
  try { src = readFileSync(path.join(repo, 'src/js', e.file), 'utf8'); } catch { fails.push(`${e.id}: no file ${e.file}`); continue; }
  if (!src.includes(e.match)) fails.push(`${e.id}: "${e.match}" is gone from ${e.file}; delete the entry and lower OPEN`);
  if (!e.standsFor || !e.retiredBy) fails.push(`${e.id}: needs standsFor and retiredBy`);
  if (e.state === 'rule' && !RULES.includes(e.id)) fails.push(`${e.id}: kept as a rule without the owner's sign-off`);
  if (e.state !== 'rule' && e.state !== 'open') fails.push(`${e.id}: state ${e.state}`);
}
const open = reg.entries.filter(e => e.state === 'open').length;
if (open !== OPEN) fails.push(`open entries ${open}, the test holds ${OPEN} (the list may only shrink; lower OPEN with it)`);
if (reg.audit.length !== AUDIT) fails.push(`files awaiting audit ${reg.audit.length}, the test holds ${AUDIT}`);
const byPhase = {};
for (const e of reg.entries) (byPhase[e.phase] ||= []).push(e.id);
console.log(`fitted numbers: ${open} open, ${reg.entries.length - open} kept as rules, ${reg.audit.length} files to audit`);
for (const p of Object.keys(byPhase).sort()) console.log(`  phase ${p}: ${byPhase[p].join(', ')}`);
if (fails.length) { console.log('\nFAIL\n' + fails.map(f => '  - ' + f).join('\n')); process.exit(1); }
console.log('\nPASS');
