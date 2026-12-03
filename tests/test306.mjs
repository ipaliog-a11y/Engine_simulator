// The v1.0 gate (queue Q12): no scored figure past 10% unnamed.
//
// WHY THIS EXISTS. The finish line (owner, build 474) is every car within 10% of each published figure the
// scoreboard scores, or on a named list with its reason. The other lists each hold one cause (test301-305); this one
// holds every figure past 10% in one place, so a figure no list names cannot slip through. What must hold:
//   · every car's power, torque, boosted low-rpm torque, 0-100 and (ungoverned) top speed, as tools/scoreboard.mjs
//     measures them, is within 10% or on SCORE_KNOWN, which names the list that holds it or its measured reason;
//   · each entry's |error| stays within its cap (the error at build 504, rounded up; caps only shrink);
//   · an entry back within 10% fails until it is taken off: the list only shrinks;
//   · the scoreboard runs without page errors.
import { execFileSync } from 'child_process';
import { readFileSync, mkdtempSync } from 'fs';
import { tmpdir } from 'os';
import { fileURLToPath } from 'url';
import path from 'path';
const repo = fileURLToPath(new URL('..', import.meta.url));
const out = path.join(mkdtempSync(path.join(tmpdir(), 'gate-')), 'sb.json');
const fails = [];
try { execFileSync('node', [path.join(repo, 'tools/scoreboard.mjs'), out], { stdio: 'inherit' }); }
catch (e) { console.log('FAIL: the scoreboard did not run'); process.exit(1); }
const rows = JSON.parse(readFileSync(out, 'utf8'));
// Each entry: "<car> <figure>": [cap in %, why]. Measured at build 504.
const SCORE_KNOWN = {
  "Suzuki Alto Works (HA36S, 2015) t100": [12, "test305 C5_KNOWN"],
  "Toyota Aygo 1.0 (2014) t100": [23, "test301 GAP_KNOWN (C5)"],
  "Ford Fiesta 1.0 EcoBoost 125 (2013) low": [44, "boost 0.14 of 1.2 bar at 1400 rpm: built late on the frame-table turbine (C1; G2 a rule since build 486)"],
  "VW Golf GTI (Mk7, 2013) t100": [12, "front-drive, grip-limited for 3.7 s off the line: C4 on the front axle; not traced further"],
  "Honda S2000 (AP1, 2000) tq": [11, "186 Nm at 7500 rpm against 208 at 7500: the NA breathing gap of C3, on torque; not traced further"],
  "BMW M3 (E46, 2000) tq": [14, "315 Nm at 6800 rpm against 365 at 4900: the NA breathing gap of C3, on torque; not traced further"],
  "Toyota Supra RZ (A80, 1993) tq": [13, "test304 OVER_KNOWN"],
  "Toyota Supra RZ (A80, 1993) low": [14, "test304 OVER_KNOWN"],
  "Nissan Skyline GT-R V-spec (R34, 1999) hp": [43, "test301 GAP_KNOWN (the 280 PS agreement figure)"],
  "Mitsubishi Lancer Evolution IX (2006) low": [12, "test304 OVER_KNOWN"],
  "Audi RS3 Sportback (8V, 2017) low": [48, "boost 0.1 of 1.4 bar at 1700 rpm: built late on the frame-table turbine (C1; G2 a rule since build 486)"],
  "Chevrolet Corvette (C6, LS3, 2008) hp": [18, "C3 (test302 C3_KNOWN)"],
  "Chevrolet Corvette Z06 (C6, 2006) hp": [12, "C3 (test302 C3_KNOWN)"],
  "Chevrolet Corvette Z06 (C6, 2006) t100": [21, "test305 C5_KNOWN"],
  "Ford Mustang GT (2018) t100": [12, "test305 C5_KNOWN"],
  "Dodge Challenger SRT Hellcat (2015) low": [11, "test304 OVER_KNOWN"],
  "Dodge Challenger SRT Hellcat (2015) t100": [18, "test305 C5_KNOWN"],
  "McLaren F1 (1994) t100": [15, "test305 C5_KNOWN"],
  "Porsche 911 Turbo (993, 1995) t100": [14, "test305 C5_KNOWN"],
  "Ford GT (2005) hp": [12, "over, as the NA V8s on C3: the blower is on target (0.50 of 0.55 bar at 3750 rpm), so it is breathing, not boost; not traced further"],
  "Ferrari 458 Italia (2010) tq": [13, "473 Nm at 7400 rpm against 540 at 6000: the NA breathing gap of C3, on torque; not traced further"],
  "Ferrari 812 Superfast (2017) t100": [29, "test305 C5_KNOWN"],
  "Porsche 911 Turbo S (992, 2020) low": [12, "boost 0.98 of 1.3 bar at 2500 rpm: built late on the frame-table turbine (C1; G2 a rule since build 486)"],
  "Porsche 911 Turbo S (992, 2020) t100": [12, "launches on the same late boost (0.98 of 1.30 bar at 2500 rpm, C1); grip-limited 1.1 s"],
  "Lamborghini Huracán STO (2021) hp": [13, "C3 (test302 C3_KNOWN)"],
  "Chevrolet Corvette Z06 (C8, 2023) t100": [18, "test305 C5_KNOWN"],
  "Mazda RX-7 (FD, 1993) hp": [26, "the rotary (test303 ROTARY_KNOWN)"],
  "Mazda RX-7 (FD, 1993) tq": [19, "the rotary (test303 ROTARY_KNOWN)"],
  "Mazda RX-7 (FD, 1993) low": [18, "the rotary (test303 ROTARY_KNOWN); boost on target (0.70 bar)"],
  "Mazda RX-7 (FD, 1993) t100": [15, "test305 C5_KNOWN (the rotary)"],
  "Mazda RX-8 (2004) hp": [42, "the rotary (test303 ROTARY_KNOWN)"],
  "Mazda RX-8 (2004) tq": [28, "the rotary (test303 ROTARY_KNOWN)"],
  "Mazda RX-8 (2004) t100": [38, "test305 C5_KNOWN (the rotary)"],
  "BMW 330d (F30, 2012) tq": [15, "test304 VGT_KNOWN"],
  "BMW 330d (F30, 2012) low": [15, "test304 VGT_KNOWN"],
  "BMW 330d (F30, 2012) t100": [14, "test305 C5_KNOWN"],
  "BMW X5 M (F85, 2015) low": [32, "boost 0.23 of 1.2 bar at 2200 rpm: built late on the frame-table turbine (C1; G2 a rule since build 486)"],
  "Porsche Cayenne Turbo (958.2, 2014) low": [22, "boost 0.25 of 0.9 bar at 2250 rpm: built late on the frame-table turbine (C1; G2 a rule since build 486)"],
  "Lamborghini Urus (2018) low": [49, "boost 0.15 of 1.3 bar at 2250 rpm: built late on the frame-table turbine (C1; G2 a rule since build 486)"],
  "Radical SR3 RSX 1500 (2015) tq": [13, "157 Nm at 8400 rpm against 179 at 7000: the NA breathing gap of C3, on torque; not traced further"],
  "BAC Mono 2.3 (2011) hp": [13, "C3 (test302 C3_KNOWN)"],
  "BAC Mono 2.3 (2011) tq": [16, "C3 (test302 C3_KNOWN): the Cosworth head and cams"],
  "Nissan GT-R (R35, 2017) t100": [19, "four-wheel drive with power −5%, torque −1% and boost on target; grip-limited 1.1 s; not traced further"],
  "Alfa Romeo Giulia Quadrifoglio (2017) low": [45, "boost 0.22 of 1.4 bar at 2500 rpm: built late on the frame-table turbine (C1; G2 a rule since build 486)"],
  "Alfa Romeo Giulia Quadrifoglio (2017) t100": [20, "test305 C5_KNOWN"],
  "Nissan 300ZX Twin Turbo (Z32, 1990) tq": [12, "test304 OVER_KNOWN"],
  "Nissan 300ZX Twin Turbo (Z32, 1990) low": [14, "test304 OVER_KNOWN"],
  "Buick GNX (1987) tq": [30, "test304 OVER_KNOWN"],
  "Buick GNX (1987) low": [31, "test304 OVER_KNOWN"],
  "Ferrari Dino 246 GT (1969) t100": [18, "test305 C5_KNOWN"],
  "Ferrari F40 (1987) low": [39, "boost 0.31 of 1.1 bar at 4000 rpm: built late on the frame-table turbine (C1; G2 a rule since build 486)"],
  "Jaguar E-Type 3.8 FHC (Series 1, 1961) hp": [37, "an SAE gross rating (test305 GROSS)"],
  "Jaguar E-Type 3.8 FHC (Series 1, 1961) top": [16, "an SAE gross rating (test305 GROSS): the model makes 169 hp against the gross 265"],
  "Ford Mustang Fastback 289 (1965) t100": [20, "test305 C5_KNOWN"],
  "Ford Mustang Fastback 289 (1965) top": [23, "a gross rating (test305 GROSS) and a period road test (C5)"],
  "Porsche 911 Carrera RS 2.7 Sport (1973) t100": [20, "test305 C5_KNOWN"],
  "BMW M3 (E30, 1986) tq": [13, "211 Nm at 5000 rpm against 240 at 4750: the NA breathing gap of C3, on torque; not traced further"],
  "Volkswagen Golf GTI (Mk1, 1976) hp": [12, "C3 (test302 C3_KNOWN)"],
  "Lamborghini Countach LP400 (1974) t100": [21, "test305 C5_KNOWN"],
  "Audi Sport quattro (1984) low": [12, "test304 OVER_KNOWN"],
  "Mercedes-Benz 190E 2.3-16 (1984) hp": [12, "C3 (test302 C3_KNOWN)"],
  "Mercedes-Benz 190E 2.3-16 (1984) t100": [18, "test305 C5_KNOWN"],
  "Peugeot 205 GTI 1.9 (1986) top": [11, "power within 4%; drag or the period figure (as C5); not traced further"],
  "Ford Sierra RS Cosworth (1986) tq": [12, "test304 OVER_KNOWN"],
  "Ford Sierra RS Cosworth (1986) low": [13, "test304 OVER_KNOWN"],
  "Lancia Delta HF Integrale Evoluzione (1992) tq": [12, "test304 OVER_KNOWN"],
  "Lotus Elise (S1, 1996) hp": [11, "C3 (test302 C3_KNOWN)"],
  "Honda S660 (2015) low": [12, "boost 0.63 of 0.9 bar at 2600 rpm: built late on the frame-table turbine (C1; G2 a rule since build 486)"],
  "Ford Focus RS (Mk3, 2016) low": [43, "boost 0.19 of 1.4 bar at 2000 rpm: built late on the frame-table turbine (C1; G2 a rule since build 486)"],
  "Honda Civic Type R (EK9, 1997) hp": [13, "C3 (test302 C3_KNOWN)"],
  "BMW M2 Competition (F87, 2018) low": [43, "boost 0.12 of 1.2 bar at 2350 rpm: built late on the frame-table turbine (C1; G2 a rule since build 486)"],
  "BMW M2 Competition (F87, 2018) t100": [20, "test305 C5_KNOWN"],
  "Ariel Atom 3.5 (2013) hp": [14, "C3 (test302 C3_KNOWN)"],
  "Ariel Atom 3.5 (2013) tq": [11, "C3 (test302 C3_KNOWN): the K20's own gap"],
  "Ariel Atom 3.5 (2013) t100": [30, "test305 C5_KNOWN"],
  "Mercedes-AMG C63 (W204, 2008) hp": [19, "C3 (test302 C3_KNOWN)"],
  "Ram 2500 HO Cummins (2019) tq": [21, "test304 VGT_KNOWN"],
  "Ram 2500 HO Cummins (2019) low": [29, "test304 VGT_KNOWN"],
  "Ram 2500 HO Cummins (2019) t100": [14, "test305 C5_KNOWN"],
  "Toyota Hilux 2.8 D-4D (2016) t100": [12, "test305 C5_KNOWN"],
  "Volkswagen Amarok 3.0 V6 TDI (2018) hp": [14, "test304 VGT_KNOWN"],
  "Volkswagen Amarok 3.0 V6 TDI (2018) tq": [16, "test304 VGT_KNOWN"],
  "Volkswagen Amarok 3.0 V6 TDI (2018) low": [32, "test304 VGT_KNOWN"],
  "Volkswagen Amarok 3.0 V6 TDI (2018) t100": [17, "test304 VGT_KNOWN: its engine short at launch (0.57 of 1.50 bar at 1400 rpm)"],
  "Chevrolet Camaro ZL1 (2017) hp": [14, "peak power at 5600 rpm with torque +3% and the blower near target (0.60 of 0.65 bar): top-end breathing, as C3; not traced further"],
  "Chevrolet Camaro ZL1 (2017) t100": [30, "test305 C5_KNOWN"],
  "Tesla Model Y Long Range (2022) t100": [11, "test305 C5_KNOWN"],
  "Tesla Model S Plaid (2021) t100": [12, "grip-limited for 2.5 s on all four: C4 on an electric car (timed less the first foot, build 495)"],
  "Hyundai Ioniq Hybrid (2016) t100": [11, "test305 C5_KNOWN"],
  "Toyota Prius (2016) tq": [15, "121 Nm at 3800 rpm against 142 at 3600: the NA breathing gap of C3, on torque; not traced further"],
  "Nissan Qashqai e-POWER (2022) tq": [18, "206 Nm against 250 on full boost (0.40 of 0.40 bar at 2400 rpm): not the boost; not traced further"],
  "Nissan Qashqai e-POWER (2022) low": [22, "on full boost (0.40 of 0.40 bar at 2400 rpm) and still short: not the boost; not traced further"],
  "BMW 330e (2020) tq": [13, "262 Nm against 300: boost late (0.32 of 0.40 bar at 1350 rpm), as C1"],
  "BMW 330e (2020) low": [22, "boost 0.32 of 0.4 bar at 1350 rpm: built late on the frame-table turbine (C1; G2 a rule since build 486)"],
};
const F = { dHp: 'hp', dTq: 'tq', dLow: 'low', dT100: 't100', dTop: 'top' }, seen = new Set();
const s = x => (x >= 0 ? '+' : '') + x.toFixed(1) + '%';
for (const r of rows) for (const [k, f] of Object.entries(F)) {
  const e = r[k], key = `${r.name} ${f}`, known = SCORE_KNOWN[key];
  if (e == null || !isFinite(e)) continue;
  if (known) seen.add(key);
  if (Math.abs(e) > 10 && !known) fails.push(`${key}: ${s(e)}, past 10% and on no list`);
  else if (known && Math.abs(e) > known[0]) fails.push(`${key}: ${s(e)}, past its cap ${known[0]}%`);
  else if (known && Math.abs(e) <= 10) fails.push(`RESOLVED: ${key} is within 10% (${s(e)}); take it off SCORE_KNOWN`);
  else if (known) console.log(`  KNOWN ${key.padEnd(52)} ${s(e).padStart(7)} (cap ${known[0]}): ${known[1]}`);
}
for (const k of Object.keys(SCORE_KNOWN)) if (!seen.has(k)) fails.push(`SCORE_KNOWN names ${k}, which is not scored`);
console.log(`\n== ${Object.keys(SCORE_KNOWN).length} figures past 10%, each named`);
console.log(fails.length ? '\nFAIL:\n  ' + fails.join('\n  ') : '\nPASS');
process.exit(fails.length ? 1 : 0);
