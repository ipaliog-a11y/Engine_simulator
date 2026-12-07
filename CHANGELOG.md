# Changelog

All notable changes to Pixel Powertrain.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Versions are `MAJOR.MINOR`, and every commit carries a unique **build number** — a counter in the
file that only ever goes up, bumped by `tools/stamp.mjs` and enforced by `--check`.

It was originally the repository's commit count, which broke on the first squash-merge: three
stamped commits collapse into one, so `main`'s count came out *below* the number already written
into the file and `--check` failed on a repository that was perfectly correct. A count that can
shrink cannot carry a number that must never repeat.

This file starts at v0.6. Entries before it were reconstructed from the merged pull requests, so
they are accurate about *what* shipped but not about the day it shipped.

---

## [Unreleased]

### A diesel's catalyst is an oxidation catalyst, and urea SCR (AdBlue) is its NOx control (build 237)

- A diesel's STOCK CAT used to remove 90% of its NOx and 97% of its PM, with no source; with a DPF fitted the soot was
  cut twice. It is now a diesel oxidation catalyst (DOC): CO and HC as before, no NOx (lean exhaust, ~10% O2), and of
  the PM only the soluble organic share, ~25% (Majewski & Khair 2006; DieselNet: a DOC cuts PM 20-30%).
- New diesel-only option NOx SCR (DESIGN, next to the particulate filter; disabled on petrol): urea SCR converts 90%
  of the NOx when hot (Cu-zeolite, Johnson SAE 2009-01-0121), half at 225 C, and does not dose below 200 C (Koebel et al.
  2000). AdBlue use is derived from the NO converted: 4NO+4NH3+O2, two NH3 per urea, 32.5% urea (ISO 22241) gives
  3.08 g per g. LIVE shows it on an ADBLUE tile (L/h); the WLTP cycle result carries L per 1000 km. Cost +$600
  (probable, ICCT 2012). Saves without the field load with no SCR.
- Presets: SCR on for the Duramax L5P and the 2019 Ram HD Cummins (both on DEF since 2011 / 2013) and the Euro 6
  Amarok V6 (probable). Off for the Golf Mk7 and F30 330d (Europe: NOx storage catalyst, not modelled) and the 2015
  Land Cruiser 200 and 2016 Hilux (no AdBlue in those markets); all marked unsure.
- Fingerprint: identical (5323 values; it records no emissions). A probe of every preset at 1800 and 2500 rpm with a
  400 C brick: petrol, rotary and two-stroke identical; diesel CO and HC unchanged; NOx -3% (Duramax, now SCR) to
  +870% (diesels without SCR lose the unsourced 90% cut); PM x22.8 on every diesel (the DOC's 24% instead of 97%).
- Left open: no diesel preset carries a DPF, though the real cars do, so their hot tailpipe PM is now the DOC's
  ~76% of engine-out (it was 3%); no NOx storage catalyst (LNT); the SCR brick shares the DOC's
  temperature and has no high-temperature fall-off or NH3 slip.

### Taking the catalyst off leaves the lambda sensor (build 237)

- A decat engine lost its lambda sensor, and so its closed-loop fuel trim and its P0171/P0172 codes. On a real car the
  control sensor sits ahead of the catalyst and stays; only the downstream one, which monitors the catalyst, goes with
  it (P0420 already covers that). Source: Bosch Automotive Handbook, lambda closed-loop control.
- The rule is now: no ECU (carburettor, mechanical injection) none; diesel or direct injection wideband; port injection
  narrowband, catalyst or not. A diesel on mechanical injection had a wideband sensor with nothing to read it; it has
  none now.
- Guide (emissions page) updated; its Greek is now stale on that sentence (Greek paused). test207's "no catalyst" case
  becomes "mechanical injection"; test310 is new.

### The ECU's HOLD CELL and REPRODUCE FREEZE FRAME land on their cell (build 237)

- Both buttons set the pedal to MAP / mapMax, which ignored the throttle law (the plate against the engine's draw,
  which grows with rpm) and, on a diesel, that the fuel-map rows are load, the pedal itself. A diesel's full-load cell
  at 1000 rpm settled on row 2; a 1.6 NA's row 0 at 2771 rpm on row 1.3, its row 2 on row 3.1.
- A spark engine's pedal now inverts mapTarget's law by bisection, with the boost the live loop settles to at that
  pedal (the turbo shaft run to rest). A diesel's pedal is the row's load; a freeze frame now records the pedal too.
  Settled rows on an NA, a turbo petrol and a diesel are within 0.04 of the held row (test309). Physics unchanged.
- Left open: the brake holds a little above its target rpm (target + torque / brakeGain), so the column sits 0.03–0.2
  high.

### Diesels breathe like diesels (build 517)

- **The pedal works on a fixed-mixture diesel.** On a mechanical pump (or EFI set to manual) the AFR slider was run at
  any pedal: the 2.0 Turbo Diesel I4 on MECH INJECTION made the same ~325 Nm at 2500 rpm at 10% and 100% pedal. The
  slider is now the full-rack mixture and the pedal moves the rack: fuel per stroke goes with rack travel at unchanged
  air, so λ = slider / pedal (Heywood §1.5, the same law the AUTO map uses below its 45% row), still floored by the
  smoke limit. Now −10, 65, 203, 361 Nm at 10/30/60/100% (at full boost); full pedal is unchanged.
- **Only EFI or a mechanical pump on a diesel.** Carbs, sidedrafts and ITBs are disabled in the form for a diesel and
  coerced to EFI at build, so a save cannot load a carb diesel (it lost 42 hp to a venturi it would never have).
- **Every diesel cuts fuel on overrun** (the governor pulls the rack), mech pump included: no carb-style overrun crackle.
- **No anti-lag on a diesel** (no spark to retard, no throttle to bypass): disabled in the form, off at build.
- **The engine view draws no throttle butterfly on a diesel**, and labels the pedal PEDAL (FUEL).
- Left open: a mech-pump diesel is still built with port injection (`!sys.di` sets `injector='port'` after the diesel's
  'direct'); it should stay direct. Not changed here, as it moves a mech diesel's numbers.

### The lap solver drives out of a corner only as hard as the front tyres allow (build 516)

- L7. Driving off takes load off the front axle (m·a·h/L), but the solver found the drive out of a corner at the
  front's static load, so it planned up to ~4.5% more front side force than the tyres have (M3 E46 on tech: front use
  up to 1.045 after the apex). The drive is now capped where the front still makes its side force m·ay·b/L (steady yaw,
  RCVD ch. 5), from the existing per-axle grip; no new constant. On tech the front stays at or under its grip.
- Moves laps only: 202 laps −0.13 to +0.91% (mean +0.13%), nearly all on tech; race lapNom/qual 0 to +0.23%.
- test170: Model 3 +10.41 → +10.52% from the solver; cap 10.5 → 10.6 by the owner's ruling. FK8 +5.0 → +4.9%,
  STI +6.0 → +5.6%.
- Left open: L3's refined line is still not followable with this limit (test170 STI +7.9%, GT3 +11.7%, Model 3
  +15.6%; test206 leaves tech at point 319). The stepped car's front gives less than the solver's in that corner (L8).

### The stepped driver steers on the tyre's own curve, at each tyre's real load (build 515)

- L6. On a steady circle the stepped car cornered 1–13% under the lap solver; the cause was the driver, not the car
  (with no driver, the two agree within ±2%). Its steering feed-forward assumed a linear tyre (`v²κ/(g·cc)`); it now
  inverts the brush tyre the car runs (Pacejka ch. 3): slip x = 1−(1−u)^⅓ for a share u of the grip. And it caps at
  each axle's peak slip at the load its wheels carry (driveTyre's own load laws), not at the reference load: the loaded
  outer front peaks at 12–13°, not 9.3°. Steady circle now −2.9…+2.1% from the solver on five cars (was −1.4…−13%).
  No constant added or tuned. Left out: the tyre-drag feed-forward (RCVD ch. 2), which waits for tread heat (L1).
- test170 (lap vs solver / m off / deg): MX-5 +3.1→+3.4 / 3.4 / 21, FK8 +4.8→+5.0 / 6.6→4.0, STI +5.7→+6.0 /
  6.3→3.5, GT3 +12.0→+8.7 / 8.3→4.5 / 32→21, Model 3 +11.3→+10.4 / 7.2→5.1 / 29→24. Lists shrink: `BETA_KNOWN`
  emptied, `OFF_KNOWN` FK8 4.1, GT3 4.6, Model 3 5.2 (STI off), `LAP_KNOWN` GT3 8.8, Model 3 10.5. Owner's ruling:
  the STI cap rises 5.8 → 6.1% (it reads +6.03%; tyre heat, +3.6% with heat held). The rest is heat (L1): with it held
  every car is within 5%, 4 m and 25°.
- The skid pad, spiral and figure-8 searches now find the true edge (`edgeSearch`): held speed is not monotone in the
  target, so after bisecting they try 1 km/h on and keep searching if it holds. Skid pad g: Model 3 0.771→0.734, GT3
  0.939→1.014, FK8 0.729→0.760, MX-5 0.778→0.796; spiral Model 3 0.80→0.80, MX-5 0.78→0.75; figure-8 bend Model 3
  1.00→1.03, MX-5 0.90→0.91.
- Fingerprint and scoreboard identical to main (the lap solver is untouched). test206: the M3 now stays within 1.8 m
  on tech (was 4.4 m).

### Diesels: the fitted IMEP ceiling gives way to the peak-pressure limit (build 514)

- E3. A diesel's IMEP was held near 24 bar by a fitted tanh ("production diesels top out at 22-24 bar BMEP"), which
  production engines refute: Cummins 6.7 HO 25.4, Audi 4.0 TDI 28.6, BMW B57 quad-turbo 31.9 bar BMEP (makers' torque
  and displacement). The cap is now the 200 bar peak-cylinder-pressure limit already in the model (Bosch, Heywood):
  past it the ECU takes fuel out until the cycle's peak sits at the limit. The smoke limit (lambda 1.2) stays as it was.
- Five diesels close on their ratings: 330d torque −14% → +2% (0–100 +13% → +8%), Amarok power −14% → 0%,
  torque −16% → +2% (0–100 +17% → +1%), Hilux 0–100 +11% → +7%, Golf TDI and LC200 within 2-4%. The 330d leaves
  test304's `VGT_KNOWN`: its gap was this ceiling, not open-vane back pressure.
- The two pickups go over: Ram torque −20% → +22%, power −4% → +19%; Duramax torque −8% → +31%, power −5% → +11%.
  At lambda 1.2 they make 33-36 bar IMEP under 200 bar. No source was found for a pickup diesel's full-load lambda or
  its own pressure limit; the old ceiling was hiding that gap. Both are on test304's `OVER_KNOWN` and test306.
- Left open: the Amarok still makes 376 of 550 Nm at 1400 rpm (boost 0.57 of 1.50 bar, vanes shut): the 60 mm
  wheel spools late (build 499), not open-vane back pressure. No turbo-map or paper source for open-vane back
  pressure was needed or found. Boost tapers were not re-solved.
- Scoreboard mean |error|: power 6.9 → 6.8%, torque 6.1 → 6.2%, 0–100 8.7 → 8.5%; cars past 10%: power 17 → 18,
  torque 20 → 19, 0–100 30 → 26. The fingerprint moves only the seven diesel cars, the two diesel archetypes and the
  Golf TDI's Spa lap and race.
- test47's turbodiesel BMEP band grounded at 32 bar (was 26, the old ceiling's claim; B57 31.9 bar): the 2.0 TDI
  archetype reads 26.2.
- test305's `C5_KNOWN` drops the 330d, Ram and Hilux, now inside 10% on 0–100.

### The powerslide driver eases off past the bend's grip speed: the Model Y clears again (build 513)

- Queue item C3. The Model Y left the S-route powerslide (test231's `MODEL_Y_KNOWN`) on every one of its 30 plans. It
  held full throttle through corner 1, from 10 to 17 m/s on R 20 m, where the steady-circle limit v²/R = μg gives
  13.6 m/s, so both axles slid and it ploughed ~10 m wide. Build 449 drove the same way and passed at 10.1 m of the 12 m
  half width; build 450's tread heat and camber only tipped it over. Neither the tyre nor the test was the fault.
- The drift driver capped throttle only before the slide built, and at 1.12 × the grip speed, a factor with no source.
  It now eases off whenever it is faster than √(μgR), at any slide angle. Reading the tyres' grip now
  (`driveGripNow`, as builds 500 and 504 did) was tried and does not close it.
- What moved (all 100 presets, AUTO): Model Y, Model S Plaid, Huracán LP610-4 and 992 Turbo S OFF → CLEAR; Diablo VT,
  Murciélago, Urus and Sport quattro OFF → NO_SLIDE; Land Cruiser 200 and Amarok NO_SLIDE → FADE. No car lost a CLEAR;
  the 993 Turbo still does not clear. Drift scores move for most CLEAR cars (e.g. F40 260 → 172, 812 177 → 283,
  Silverado 115 → 53, RS3 70 → 47); no test locks one. Fingerprint and scoreboard identical (they do not run the drift
  challenge). `MODEL_Y_KNOWN` is empty.
- Left open: the throttle's easing gain (0.30 per m/s) is the driver's existing one, not derived.

### GR Yaris and Huracán centre couplings as clutches with the maker's limit (build 512)

- Neither car has a centre differential: each drives one axle and sends the other torque through an electronically
  controlled multi-plate coupling. Build 457 had modelled them as a split with a bias band (GR Yaris 40:60 ± 35%,
  Huracán 30:70 ± 35%; the band widths were unsourced). They are now `lock` couplings with the maker's limit, as the
  GT-R and Focus RS: GR Yaris front-driven, rear at most 70% (Toyota: Sport 30:70); Huracán rear-driven, front at most
  50% (Lamborghini press kit; BorgWarner GenV coupling).
- What moved: only these two cars' Tech laps, by 0.04% or less (GR Yaris 74.62 → 74.59 s, Huracán 70.36 → 70.37 s).
  0–100, top speed and the scoreboard are identical.
- Left open: the coupling's torque capacity in N m is not published for either car, so the limit is the maker's share,
  not a clutch capacity. test198 now expects the two `lock` limits.

### The rotaries' work factor: no sourced loss split, they stay named (build 511)

- E2 asked for a sourced derivation of the rotary's type factor (`typeImep` 0.70, fitted). Only its slow burn is
  sourced (1 − rotaryLost, about 0.90, build 496). The rest would be the chamber's wall heat and apex/side-seal
  leakage. Searched: Roberts, Norman, Ekchian & Heywood (SAE 860613), Norman's MIT thesis (1983), Danieli et al.
  (SAE 780416), recent surface-to-volume papers (SAE 2025-01-8357, 2025-24-0011). They model these losses, but none
  gave a measured split we could read, and no Mazda figure for the 13B or Renesis turned up.
- Even with a source, the factor is not the lever. Both losses lower it below 0.90, and at 0.90 the RX-8 is already at
  −19% power (−2.8% torque). Its curve shape, side-port breathing in the fitted `veBell`, is the gap.
- No change in physics. The RX-7 FD and RX-8 stay on test303's `ROTARY_KNOWN`. Fingerprint and scoreboard are identical
  to `main`.

### Laguna Seca laps measured: the line's resolution, named (build 510)

- **No physics or preset changed**; the fingerprint is identical by construction (no `src/js` change). New test307
  holds the two Motor Trend laps on `LAGUNA_KNOWN` (caps at today's error, which may only shrink): 720S 97.15 s
  against 89.78 s (+8.2%), 458 Italia 103.73 s against 96.22 s (+7.8%).
- Where the 720S's 7.4 s goes. The racing line is solved on nodes 25 m apart, which cannot shape a hairpin (T11's
  apex runs at a 14 m radius, tighter than its 17 m centreline) and keeps the midline's ~0.5 m point scatter. Midline
  denoised to 1 m and nodes 15 m apart give back 3.4 s (93.8 s, +4.4%; 458 99.9 s, +3.9%). Smoothing within
  track-atlas's stated 0.25 m relative accuracy gives back only 0.45 s, so the midline stays as it is.
- The line's resolution is not Laguna's: 15 m nodes are quicker on every circuit tried (tech −3%, Lime Rock −2%,
  Brands −1.2%, Silverstone −0.6%, Spa 0). But 10 m nodes are slower than 15 m, so the optimiser does not converge
  there, and picking a spacing would be a fit. Left open: a monotone coarse-to-fine refinement would move every lap
  on every circuit, so it waits for the owner (post-v1 queue).
- Not the cause: the T1 crest (0.1 s), drag (−20%: nothing, because T1's 45° over 400 m caps the straight at
  229 km/h), power raised to the rating (under 0.4 s). About 4 s stays unexplained in the lap lane (the test cars'
  tyres, the driver, a secondhand figure).
### The launch gap stays named: no measured sliding-speed grip for a sport tyre (build 509)

- C1 asked for a low-sliding-speed grip term (the Magic Formula's LMUV) to close the 0–100 launch gap on test305,
  only with a measured source for a sport tyre. None was found: the rig sets in reach are touring tyres (Sensors 2018,
  205/65R15, a vehicle-speed factor from locked wheels), and Persson's rubber-friction curves are lab rubber, not a tyre.
- A touring-tyre speed factor would lift launch grip over braking grip by roughly 5–10%; the gap needs 12–40% (build
  503). So even borrowed it would not close C4, and it would be a fit. No number moves; test305's C4 list stands.
- A comment beside `TYRE_MU_X` records the missing term and why.
### Naturally aspirated power at high rpm: no missing breathing loss closes it, now checked (build 508)

- E1 asked for the high-rpm breathing loss behind the NA engines over their ratings (LS3 +17%, M156 +18%, LS7 +12%,
  190E +12%). Measured at each over's rated rpm: a loss that grows with mean piston speed and Taylor's inlet Mach
  index cuts every engine at or above that speed and Mach index at least as much. The cut that brings the LS3 to +10%
  pushes ten engines now inside 10% out (MX-5 NA, 911 GT3, McLaren F1, 458, Huracán LP610-4, 812, Radical, GR86,
  MX-5 ND, 918); the M156's pushes the Huracán LP610-4 to −15%; the 190E's the S2000, Integra R and 918.
- The unders (Atom, EK9, Huracán STO, BAC Mono) already fill at VE 1.00–1.06 with the Mach index at 0.43–0.52, about
  Taylor's 0.5 knee, so any added loss moves them further off. A loss is the wrong sign for them.
- Left open: the LS7 alone would close with a 1.5% loss at its rated rpm, but no source gives one; shipping it would
  be a fit to one engine. All ten stay on test302's `C3_KNOWN`; test302 now prints this check and fails if an over's
  reason stops holding. No physics changed; the fingerprint and the scoreboard are identical.

### Version 1.0, and a README that describes it (build 507)

- The version goes from 0.8 to 1.0 (`tools/stamp.mjs`, the page's header, `README.md`); `package.json` and its lock
  carry 1.0.0. `main` met the v1.0 finish line at build 506 (`plans/v1-scoreboard.md`). The owner tags the release.
- README: the opening now says what the app is at v1.0 (piston, rotary, electric and hybrid powertrains; car, 0–100,
  36 circuits and a race; 100 factory cars, each within 10% of its published figures or named). The stale "new in
  v0.3" and "in progress" headings went, and "Next: v1.0" became the v1.0 section, pointing at the scoreboard, the
  rulings log and the post-v1.0 queue.
- No physics change: the fingerprint is identical to `main`'s.

### A plug-in's race heat from its own lap, and the 918's pack on its own chilled circuit (build 506)

- The race's hybrid heat step (build 446) assumed deploy on 40% of the lap at 2.5× its mean, and regen on 25%, with no source. It now takes the depleting lap's own power at the car's point on the line, and works out the pack's I²R and the motor's losses there, as the single lap's heat does. At a share x the deploy is cut in proportion, as the charge balance cuts it.
- That made the 918 hotter, not cooler: 9.0 kW of pack heat at full deploy on 'tech' against 13.6 W/K of cooling (Pesaran's EV figure, 2 W/K/kWh). Owner's ruling (2026-12-03): a separate cooling class, HYBRID LIQUID CIRCUIT, 132 W/K/kWh. It is derived from Porsche's statement that the 918's own liquid circuit holds the pack near 30 °C (best 20–40 °C), held at 40 °C under the model's racing heat. Marked probable, and listed as a rule in `plans/fitted-register.json` until a measured figure is found. Only the 918 takes it; the EV liquid figure is unchanged.
- 918, 30 laps: 'tech' 2033.40 → 2032.05 s, charge left 7.4 MJ → 21 kJ (pack peak 66 → 36 °C); Spa 5003.35 → 4996.75 s, 12.7 MJ → 21 kJ, qualifying 160.07 → 157.28 s (its pack no longer derates on the lap). test113's `LONG_RACE_KNOWN` is retired.
- 330e, 30 laps on 'tech': 2403.85 → 2408.65 s, 0.9 → 5.5 MJ left (pack peak 54 → 56 °C), from the derivation alone; BMW states no dedicated liquid circuit, so it keeps the EV figure. Spa unchanged. No EV moves.
- Left open: the hybrid cells' resistance (liHEV, ~4.3 mΩ per 5.8 Ah cell) stays; the sources found (an AC 1 kHz figure, a forum FAQ) do not justify a change.

### The v1.0 gate: every figure past 10% named, the full suite brought back, the finish line reported (build 505)

- **Named lists.** New test306 runs the scoreboard and holds `SCORE_KNOWN`: all 94 figures past 10% (on 64
  cars), each with a cap and either the list that holds it (test301–305) or its measured reason. 32 were on no list,
  among them the five 0–100 cars build 503 left: Golf GTI Mk7 +11% (front-drive, grip-limited 3.7 s), 992 Turbo S +12%
  (0.98 of 1.30 bar at 2500 rpm), GT-R +18% (not traced), Amarok +17% (its engine), Plaid +11% (launch grip); and 11
  petrol turbos' low-rpm torque, boost built late (RS3 0.10 of 1.40 bar at 1700 rpm, Urus 0.15 of 1.30, ...).
- **Register.** The wet-sump pan (468), `TIP_LIMIT` (467) and the electric turbo's corner speed (471) are
  unsourced; kept as rules until after v1.0, each with what retires it (39 rules, 0 open). The race heat duty factors
  (446) go to Q12b, which derives or sources them.
- **Load-order leak (build 491).** A lap's result carried the circuit's cache of up to 13 earlier cars' racing lines,
  so its hash depended on what ran before. It no longer does; lap times are unchanged.
- **Full suite.** 23 of 279 tests failed on `main`. Two passed alone (machine load). Fixed: a P2 hybrid's slipping K0
  clutch pulled the shaft the wrong way (build 452; SPORT read −11 kW, a restart −65 Nm); live nitrous read during an
  engine build made the exhaust sizing NaN (build 451); seven tests now press GO / START CHALLENGE (build 436).
  Re-locked, each traced to its build: the 2ZR 90 → 89 hp and S14 218 → 211 Nm floors (441, 476), the MX-5's elk best
  68 → 66 km/h (450), three hybrids' eco runs (500), the Trabant's low-end step (501), the LIVE fold, the head card's
  advanced fields, the OIL P lamp, the car prices. Named with a cap: the Model Y slides off the powerslide course
  since build 450's tyre (the drift run has ESP off). The Model 3's dry FMVSS 126 runs (test174, test175), red on
  `main` for the same reason, pass after Q12c's ESP fix (build 504). The raised-CG Land Cruiser test now uses 1.3 m,
  because at 1.1 m the car slides before it tips.
- **Sweep.** test300 passes: nothing NaN, negative or impossible.
- **Scoreboard** (`plans/v1-scoreboard.md`, rewritten): against build 474, power 6.5 → 6.9% mean |error| (17 over),
  torque 6.4 → 6.1% (20), low-rpm torque 16.5 → 14.9% (24), 0–100 9.1 → 8.7% (30), top speed 5.1 → 3.7% (3). Its
  finish-line report: pending Q12b (race heat) and Q12c (ESP), which the owner ruled are fixed before v1.0; on
  everything else met, subject to the rulings made under the delegation. The fingerprint moves only 205 lap-record hashes; no figure.
### The stability control reads the grip the tyres have now (build 504)

- The ESP judged whether a tyre was past its peak slip on the surface's grip alone. Since build 450 the stepped car's
  tyres also lose grip to tread heat, wear and camber, so the ESP's peak angle sat too high and it braked late. It now
  takes the same grip the driver reads (`driveGripNow`, build 500).
- FMVSS 126 sine-with-dwell on wet grass (test238), Model 3: 0.3550 → 0.3074 of the peak yaw 1 s after (limit < 0.35).
  `ESP_WET_KNOWN` retired.
- Fingerprint and scoreboard identical: no preset figure moved.

### Launch grip measured: not the tyres' peak, closed as a named gap (build 503)

- Queue item Q6b asked for a sourced raise of the sport and semi-slick tyres' longitudinal peak mu, to bring the rear-drive cars' launch (0.67–0.90 g) up to the ~0.95 g their 0–100 times need. No tyre figure changed.
- The model's sport-tyre stops are 1.06–1.11 g, within ~5% of Car and Driver's (Hellcat: 70–0 in 159 ft, 1.03 g). A 0.95 g launch would need a rear-tyre mu of 1.24 (C8 Z06) to 1.55 (Hellcat), which would put those stops near 1.4 g. That would be a fit.
- The measured Magic Formula sets found are for touring tyres. They put longitudinal grip 18–22% above lateral, against the model's 15%, and would close only about a sixth of the gap.
- Left open: the rear-drive cars past 10% on 0–100 are named on test305 with caps (ZL1 +30%, 812 +29%, Hellcat +18% and eleven more). A sourced low-speed mu term is listed as a post-v1.0 item. The front- and four-wheel-drive cars past 10% (Golf GTI, 992 Turbo S, GT-R, Amarok, Plaid) are still unlisted.

### Ten tests red on `main` traced to their builds and brought back (build 502)

- No code changed: each test was traced (by bisection) to the build that broke it. The fingerprint is identical to `main`'s.
- **test30, 32, 38, 62, 85, 244:** build 436 made the TRACK and CHALLENGES tabs open on a setup screen, and the lap
  or challenge runs only on GO / START CHALLENGE. The tests clicked the tab and read an empty grid. They now press the button.
- **test70:** build 450 added the bicycle model's understeer term to the lap's steering (`delta = wb/R + Kus*ay`,
  Gillespie). The circle check now expects that (0.80°, measured 0.76–0.79°) instead of the bare 0.94°.
- **test178:** build 456 made a stalled wing lose lift toward 0.55 CLmax and gain wake drag (Abbott & von Doenhoff,
  Hoerner) instead of holding CLmax. The check now asks for that.
- **Named gap, test113 `LONG_RACE_KNOWN` (918):** build 446's race heat step puts the deploy on 40% of the lap at 2.5×
  its mean, and the regen on 25%. Those duty factors are unsourced. With them the 918's pack passes 50 °C by lap 15,
  `packDerate` cuts its deploy to 0 by lap 24, and 7.4 of 18.4 MJ is left unspent over 30 laps. The entry applies
  only while the derate is what leaves the charge.
- **Named budget, test238 `ESP_WET_KNOWN` (Model 3 0.356):** since build 450 put the camber grip loss and tread heat
  into `stepCar`, the sine with dwell on wet grass reads 0.3550 against FMVSS 126's 0.35 (0.06 before). Neither change
  alone explains it. The ESP's thresholds predate that tyre. Left open for a stepped-car build.
### Named lists signed off, the register's last three open entries ruled, and the editor's redline range fixed (build 501)

- **Redline range.** The editor's per-type redline range (`redMin`/`redMax`) now widens to admit every factory
  engine of that type. It had been clamping two cars' own redlines: the Radical's 10,500 rpm down to 9,500, and the
  Trabant's 4,500 rpm up to 5,500. Trabant: power 30 → 27 hp (real 26), 0–100 21.2 → 24.7 s (24), top speed +18% →
  +10%. Radical: 0–100 3.35 → 3.37 s (3.2), torque −11.2% → −12.3%. test130's `RAD_KNOWN` is now empty. No other car
  moves (fingerprint).
- **test198 was red on `main`.** It wanted `lock` for the GR Yaris, STI, Evo IX and Huracán, but build 457
  deliberately gave those four their sourced centre couplings (DCCD, ACD, GR-FOUR, Haldex V) as `fric` and never
  updated the test. The test now expects `fric`. The width of each clutch's bias band is marked probable.
- **X1.** test41's `ACC_KNOWN`: the Supra's cap goes from 16 to 11 (it is at +10.3%), and the STI comes off the list
  (+7.0%, under the default 8%). test48's `T100_KNOWN`: the Supra comes off (+7%). The Dino had already left test115's
  `RATING_KNOWN`.
- **R1.** A new test, test305, names the cars that reach 100 km/h more than 10% quicker in the model than in the
  published figure. Six are period cars timed in period road tests on period tyres; three are modern (Alto Works,
  Model Y, Ioniq). Each has a cap set to its current error, and caps only shrink. The test also checks that the
  E-Type and Mustang 289 still carry the `gross` flag, so their SAE-gross ratings are not scored as net. The ECU-limit
  cars that make more power than their rating were already named in test304 (build 497).
- **R2.** `GAP_KNOWN` (test96), `SPOOL_KNOWN` (56), `AERO_KNOWN` (116), `SPA_LIGHT_KNOWN` (76) and `LIFT_KNOWN` (204)
  are signed off as they stand. Each already gives its reason in its test, so none of the tests changed.
- **Register.** `EV_RATIO`, `AERO_FRONT/REAR` and `AERO_FLOOR` are kept as rules until after v1.0 (test166 `OPEN`
  3 → 0). 58 of the 108 engines have no sourced exhaust valve. No maker publishes the lift of a splitter, a lip or a
  floor.
- Scoreboard, mean |err|: power 7.0 → 6.9%, 0–100 8.8 → 8.7%, top speed 3.8 → 3.7%. Cars over 10%: power 18 → 17,
  0–100 31 → 30, top speed 4 → 3.

### The test driver reads the tyres' own grip, and the lap counts the inside tyre's camber (build 500)

- Build 450 gave the stepped car tread heat, wear and each wheel's camber grip loss; the test driver kept planning on
  the lap solver's full-grip speeds, and in test170 four of five cars left the line (the 911 GT3 at 7.7 s, 87° sideways).
- **The driver** (`driveGripNow`, `src/js/drive-model.js`) reads each axle's grip now against what the solver planned
  on, takes each planned speed by its root (v² = μgR; a stop's v² = 2μgd), puts its peak slip angles on that grip,
  and keeps slowing while the rear is past its peak.
- **The lap solver** (`latCamberIn`, `src/js/tyres-brakes-driveline.js`) now counts the inside tyre's camber as
  `stepCar` does: the roll leans it with the body, which against the turn is its static camber reversed, so negative
  static camber costs it twice (Milliken & Milliken RCVD ch. 2, the same 1.5%/deg law). Laps across the fingerprint
  move −0.01 to +0.88% (213 laps; S2000 +0.6%); race and qualifying figures under 0.6%. No scoreboard figure reads it.
- test170: no car leaves the line; the slide is still caught. Left open, on named lists with the measured figures:
  the tread overheats in slides (GT3 rear 133 °C, Model 3 119 °C), which the solver doesn't plan for: GT3 +12.0%,
  32°, Model 3 +11.3%, 29° (with the heat held, +4.3% and +3.4%); and the lean in transients and heave, which the
  solver's steady law doesn't plan for: FK8 6.6 m, STI 6.3 m (+5.7%), GT3 8.3 m, Model 3 7.2 m off the line.
- test116: the Radical's cornering at 180 km/h falls 1.933 → 1.896 g (Radical claims 2 g) with the inside tyre's camber;
  its known gap is re-locked 0.068 → 0.105, traced to this build. Ten other lap tests (30, 32, 38, 62, 70, 85, 113,
  178, 238, 244) fail on `main` too, with the same failures; they are left to their own items.
### The VGT diesels' own turbos: Land Cruiser 200 on its rating, Amarok and 330d named (build 499)

- **Sourced compressor wheels** (`compExd_mm`, all marked `unsure`): Amarok 3.0 V6 TDI 60 mm (Garrett GTD2060V spec
  sheet, 47/60 mm), 330d N57 60 mm (Garrett GTB2260VK, rebuilders' OE-pattern wheels 44.5/60.4 mm), Land Cruiser 200
  48 mm (IHI VB22/VB23, a VB23 listing gives 37.2/48.0 mm). The LC200 also takes Toyota's quoted plateau as
  `tqLimit` 650 Nm (1600–2800 rpm, GoAuto 2007; aggregators say 1600–2600).
- **Land Cruiser 200**: peak 726 → 650 Nm (real 650), power 295 → 260 hp (272), torque at 1600 rpm 421 → 654 Nm,
  0–100 7.8 → 8.6 s (8.7). It leaves both of test304's lists.
- **Amarok and 330d stay on `VGT_KNOWN`, and get worse.** The smaller ring spools much earlier (1500 rpm: 292 → 435 Nm),
  but at equal boost it makes ~11% less torque (Amarok 2500 rpm, 1.36 bar: 517 → 459 Nm): the model's vane ring scaled
  to the 60 mm wheel holds too much exhaust back pressure fully open. Amarok 215 → 193 hp (−14%), 518 → 464 Nm (−16%);
  330d 244 → 230 hp, 521 → 481 Nm (−14%), 0–100 6.15 → 6.34 s (5.6). The Amarok's real turbine wheel (47 mm) is
  smaller still, so it is not the wheel: the open vane throat is a physics gap, left for a boost-model build.
- Scoreboard: mean |err| hp 6.9 → 7.0%, torque 6.1 → 6.1%, low-rpm torque 16.1 → 14.9%, 0–100 8.8 → 8.8%. Only these
  three cars move in the fingerprint.

### Lap times and elk-test speeds ruled out of the v1.0 scoreboard, with the reasons (build 498)

- **Lap time is not scored in v1.0.** No like-for-like published figure could be sourced for a preset. The
  Nordschleife here is a 20.26 km GPX trace (published times use 20.832 or 20.6 km); the VIR here is the 5.26 km Full
  Course (Car and Driver's Lightning Lap uses the 6.6 km Grand Course). Laguna Seca matches (3.60 km) and Motor Trend
  publishes Best Driver's Car laps there, but its pages are paywalled and the aggregators refuse automated reads, so
  only secondhand copies were found.
- What those copies show, for whoever picks this up: the model is 7-8% slow at Laguna Seca. McLaren 720S 97.0 s
  against 89.78 s (MT, 2018); Ferrari 458 103.4 s against 96.22 s (MT, 2011, a forum copy).
- **Elk-test speeds are not scored in v1.0.** The four cars test173 runs have no published speed for their variant
  (the one km77 found, 74 km/h, is the FL5 Civic, not the FK8). They go on test173's new `MOOSE_UNSOURCED_KNOWN`,
  which may only shrink. Other presets: km77's 83 km/h Model 3 and Model Y are Long Range/Performance cars, not the
  presets' variants; the GR Yaris's km77 speed is only in a video. The model gives 70-71 km/h for those three.
- No physics or preset changed; the fingerprint is identical.
### Boosted torque off the rating (C1): the VGT diesels and the ECU-limit overs measured and named (build 497)

- **No physics or preset changed**; the fingerprint is identical by construction (no `src/js` change). New test304
  holds both named lists, which may only shrink.
- **VGT diesels.** The vane schedule is not the cause. At the Amarok's and Land Cruiser 200's plateau rpm the vanes are
  already fully shut and still short of target (Amarok 0.12 of 1.50 bar at 1300 rpm), because the ring is sized from
  the frame size class, not the maker's turbo. A smaller ring reaches target by 1300–1600 rpm (Amarok compExd 50–56 mm,
  LC200 44–49 mm), so the fix is the makers' turbo sizes, sourced: a preset build, added as Q8b. The Ram holds its full
  2.28 bar from 1600 rpm and is still −24%: its 1356 Nm is 25.4 bar BMEP, above the diesel IMEP ceiling (build 199).
- **ECU-limit overs.** No `tqLimit` shipped. Build 138's rule sets one only where the maker quotes a torque plateau; all
  eight are quoted at a single peak (the Hellcat's 650 lb-ft in FCA's 2014 press kit), and six predate torque-based
  engine management. GNX +32%, Supra +14%, 300ZX +13%, Sierra RS +13%, Sport quattro +12%, Evo IX +11%, Hellcat +10%
  go on test304's `OVER_KNOWN`. The ZL1 is now +5% and needs nothing. The test also found the Delta Integrale
  (+13%, single peak, 1991) and the Land Cruiser 200 (+13% at 2500 rpm, once its ring spools); both named. The 330d
  (−14% at 2000 rpm, 0.95 of 1.50 bar) is named with the diesels.
- Left open: the overshoot is the boost curve's shape on these engines (their boost is mostly `unsure`); the Ram's
  shortfall is the diesel IMEP ceiling.

### The rotaries measured: no honest type factor fits, RX-7 and RX-8 named (build 496)

- Q7 tried to derive the rotary's work factor (`ENGINE_TYPE.rotary.imep` 0.70, fitted). Only one part of it has a
  source: the slow burn (Vorraro et al., SAE 2022-01-0591), which the model already computes as `rotaryLost` (~0.10),
  giving 0.90. That leaves out the Wankel chamber's wall heat and apex-seal leakage, so 0.90 is an upper bound.
- No single factor fits the curve. At 0.90 the RX-7 FD reads 260 hp (+2%) and 320 Nm (+9%), the RX-8 188 hp (−19%)
  and 205 Nm (−3%). At 1.0 (no rotary loss at all) the RX-8 is still −7% on power while +10% on torque: its power
  peaks at 7400–7800 rpm against the rated 8200, because a fitted VE bell, not the side ports, sets its breathing.
- So nothing in the physics changed (fingerprint identical). The RX-7 FD (−25% power, −18% torque) and RX-8 (−41%,
  −27%) go on `ROTARY_KNOWN` in the new test303, which prints the sweep and may only shrink. The register's `typeImep`
  entry now names what retiring it needs: chamber wall heat, seal leakage, side-port timing and area in place of
  `veBell`, and a rotary friction model (friction.js's old curve gives 1.67 bar at 8000 rpm, unsourced).

### 0-100 timed the way each car's figure was: a rollout flag for the Plaid and the C8 Z06 (build 495)

- A car's published 0-100 is now met by the model's run timed the same way. Makers' 0-100 km/h figures start from
  standstill, as the model does. Tesla's and GM's US-style figures start the clock after the first foot (the drag-strip
  "1 ft rollout"). Sources: Wikipedia, "Rollout (drag racing)"; EV Database says Tesla's 2.1 s Plaid figure has the
  rollout subtracted; Car and Driver measured a 0.2 s rollout on the C8 Z06.
- New sourced preset flag `real.rollout`, on those two cars only. The new `t100AsQuoted()` takes the model's own time
  over that foot off a flagged car (0.23-0.37 s across the cars; 0.275 s on the Z06). test61 and
  `tools/scoreboard.mjs` compare through it.
- C8 Z06: +27% becomes +17% against GM's 2.8 s, and leaves test61's slow-car known list. Plaid: +22% becomes about +11%.
  The simulation itself moves nothing (identical fingerprint).
- Left open: the rest of the 0-100 gap on powerful rear-drive cars is launch grip (0.67-0.90 g against about 1 g
  measured; trap speeds match MT and C&D), queued as Q6b. Other cars whose figure may be a US 0-60 claim (ZL1,
  Hellcat, C6 Z06, Mustang GT) are not flagged until a source says so.
### Engines off their NA rating: cam timing measured, not the cause (build 494)

- Q5b set out to source cam cards (`ENGINE_CAMS`) for the ten engines on test302's `C3_KNOWN`. First it measured how far
  a card can move them: swept from 230 to 320 degrees seat to seat, the under-rated engines stay 10–21% under (B16B
  −11 to −17%, Atom's K20A −13 to −18%, Huracán STO −11 to −16%, BAC Mono −10 to −21%). Their gap is not cam timing.
- The only card found for an over-rated engine, the M156's (215° at 0.050 in, 11.9 mm, from Web Cams via an MBWorld post;
  forum figures, no lobe separation), takes the C63 from +18% to +28%. Not shipped. The LS3 and LS7 already carry GM's cards.
- No factory card was found for the B16B or K20A high cams, the M102, the Huracán or the Cosworth Duratec. The model has
  one cam profile, so a VTEC high cam could only go in as the whole cam anyway.
- No preset changed, so the fingerprint and scoreboard are unchanged. `C3_KNOWN` keeps all ten, with the reasons updated.
  Left open: the spread in BMEP at rated rpm (build 493) is somewhere other than the cam (ports, runners, combustion).

### Naturally aspirated power off the rating: measured, and named until the engines' breathing is sourced (build 493)

- Q5 (C3, G1) looked for the high-rpm loss behind the NA engines over their ratings (LS3 +17%, C63 +18%, LS7 +12%,
  190E +12%) and under them (Atom −14%, Huracán STO −13%, BAC Mono −13%, EK9 −12%). The measurement says there is no
  single missing term: at their rated rpm the model gives both groups a BMEP of 11.1–12.6 bar, while their real figures
  span 9.7 (C63) to 14.4 bar (BAC Mono), at similar inlet Mach index and piston speed. Across the 47 NA engines the
  model's BMEP moves ~0.56 bar per bar of the real one. The spread is each engine's own cams, ports and runners, which
  the presets carry only as a cam class: the Huracán LP610-4 and STO share their inputs and make the same 552 hp against
  ratings of 602 and 631, and the C63's 6.2 makes 571 PS in the SLS (M159) at the same 6800 rpm.
- Tried from the stalled PRs: #438's compressible intake valve (Heywood C.8–C.9) takes 1–3% off every NA engine's
  top end, the unders as much as the overs (C63 −2.9 points, BAC Mono −2.0, Atom −0.9). Its runner compliance
  (x·tan x = AL/V) brings the C63 to +12% but drops the BAC Mono to −18% and the Aygo, MX-5 ND and GR86 to −10 to
  −12%. Neither is shipped.
  #435–#437 (exhaust back pressure, scavenging) are exhaust-side and do not touch the spread.
- New test302 names the ten engines past 10% on `C3_KNOWN`, each with its reason; it may only shrink. The S2000 sits
  at −10.0% and is off the list. No physics changed: the fingerprint is identical. Left for Q5b (a preset data build,
  outside the engine lane): sourced cam timing (and VTEC's high cam) for the listed engines, then re-measure. The
  Trabant (+15%, ported two-stroke) and the rotaries (Q7) are outside test302.

### The piston-speed limit is the fastest production engine's published figure (build 492)

- `PISTON_SPEED_LIMIT` goes from 25 m/s (the owner's choice in build 219) to **26.9 m/s**, the figure Audi publishes
  for its 5.2 FSI V10 at its 8,700 rpm limit (Audi MediaCenter, "The fastest production Audi ever – the new Audi R8:
  engine", 2015). At 25, the presets' own redlines put the Huracán (26.3 m/s), Murciélago LP640 (25.2) and BAC Mono
  (25.1) past it, so they took PISTON SPEED wear free-revving at their own limiter (test145, red since build 451).
- test145: 93 of 93 real engines now free-rev 120 s without wear (was 89). The Mono's blank wear cause went with it.
- The same constant drives the design reliability index: an engine between 25 and 26.9 m/s at its redline no longer
  pays 7 points per m/s. Fingerprint identical (5331 values); scoreboard unchanged.
- Guide (Wear page, and "road engines sit at 15–27 m/s"), README and test130 say 26.9.
- Left open: test130's radiator check was already red on `main`: the editor's per-type redline range clamps the Radical
  (10,500 → 9,500 rpm) and the Trabant (4,500 → 5,500), so their radiator ratings no longer match. Out of this build's
  lane; named in `RAD_KNOWN` in test130.

### Governed top speeds, the R34's rating and the Aygo's 0–100, sourced (build 495)

- **Five top speeds marked governed** (queue Q9, scoreboard D1): the S660, Beat and Cappuccino (Japan's voluntary
  140 km/h kei limit), the 370Z (Europe's 250 km/h limit) and the GR86 (225 km/h; governed by derivation: the 200 PS
  GT86 was quoted at the same 140 mph, where drag alone would give the GR86 ~5% more). They now load with their
  governor and are not scored as drag-limited. The Cappuccino's top goes 150 → 140 km/h (encycarpedia: 87 mph).
  Scoreboard top speed: mean |error| 4.8% → 3.8%, cars over 10% 9 → 4. Nothing else moved; lap times are identical.
- **R34 GT-R rating** (D2): Nissan only ever quoted the 280 PS agreement figure, and no sourced crank dyno exists, so
  276 hp stays, marked unsure, and the model's +42% is a named gap in test301.
- **Aygo 0–100** (D3): 14.2 s is Toyota UK's 2014 launch figure for the manual (the x-shift is 15.5 s), so the data
  stands; the model's −22% is C5's gap, named in test301.
- Left open: no JAMA document for the kei limit (Wikipedia's summary only), and Toyota does not say "limited" for the
  GR86, so both tops stay in `unsure`.
### The guide and README brought up to the code at build 489 (build 490)

`plans/v1-scope.md` item 10, autopilot Q4 (supersedes PR #449). Docs only: no physics or preset changed, so the fingerprint is identical.

- **Guide, new text** for builds 441–485 on the page each belongs to, at LV1, LV2 and LV3 where it was missing:
  peak cylinder pressure, pre-ignition, crevice loss and the ECU's boost cut (Compression & knock, with VC-T's real-life
  line); the diesel's common rail, pilot and glow plugs, its unthrottled bench and the two-stroke's expansion chamber
  (Engine types); crank smoothness, balance shaft and torsional damper (Crank & firing order); oil pressure, wet and
  dry sump, blow-by, piston rings and engine braking at the limiter (Friction; Gearing); silencer back-pressure and the
  particulate filter (Back-pressure); the electric turbo and MGU-H (Turbo lag); the blowers' adiabatic efficiency
  (Superchargers); the factory water-to-air engines (Intercoolers); catalyst light-off and WLTP cold-start g/km
  (Emissions); altitude (Elevation; Aero); wing stall, bump-stop downforce and ride height (Aero); pack cooling,
  inverter heat, the two-speed EV gearbox and MHEV/P3/P4 hybrids (electric pages); the five newer series and the
  timed-race countdown (Championship); the track view's scale and effects (The racing line); the race map's
  zoom, pan and pinch at every level (build 488).
- **Wear table** gains pre-ignition, over-pressure, low oil pressure / starvation, piston speed / apex seal and
  torsional resonance, and the turbo's own health.
- **Stale text corrected**: "the silencer's back-pressure is not modelled" (it is, since build 454), "a turbo cannot
  fail" (build 467), "crank torsional resonance is not modelled" (build 473), "no catalyst brick temperature / no g/km
  accounting" (build 463), "an aero car's ride height is not modelled" (the stepped car's is, build 456), the
  low-tension ring line (build 472), and a code comment in `parts.js` that still had the catalyst ramp in place
  (retired in build 476).
- **README**: an engine-systems paragraph (builds 461–484), the newer wear causes, the build-452 hybrid and EV
  options, the guide's size (72 pages in 10 sections), the turbine A/R ruling (build 486), boosted low-rpm torque as
  measured in build 474, test60's limiter list as it stands (23), the Prius's WLTP figure after build 489 (4.44 → 4.46 L/100 km), the suite size (273), and the Dino line removed
  (`RATING_KNOWN` is empty).
- **Left open**: the new guide text has no Greek (paused, AGENTS.md §0), so in Greek the edited blocks show their
  older translation, without the added sentences. A stale comment in `parts.js` (the catalyst ramp, retired in build
  476) is left for a code build: this one stays in the documentation lane.
### `main` green: the Prius charges its pack on the WLTP cycle again, and five stale locks are ruled (build 489)

Supersedes PR #448 (its fixes, plus the rulings it left open; `plans/v1-autopilot.md` Q1).

- **Prius WLTP 6.28 → 4.46 L/100 km** (maker 4.14; build 450 gave 4.51). Build 451's cooled-EGR dilution moved the
  2ZR-FXE's best operating line to 90–98% of full-load torque. `psOol` builds the line up to 98%, but the cycle's
  power-split candidates were refused above `FUEL_CYCLE.reserve` (90%, a gearbox's torque in hand), so every engine
  candidate was dropped and the pack could not be charged. Both now use the line's own ceiling (`PS_OOL_TQ`, 0.98).
  Fingerprint: only the Prius's WLTP cycle moves; the scoreboard is identical.
- **test51** presses GO before reading `lapResult` (the TRACK tab runs a lap only on GO). No check changed.
- **Re-locks, each traced to derived physics:** test117 floors Ioniq 4.75 → 4.88 (builds 441, 476) and Qashqai
  5.66 → 5.70 (441); test136 Plaid continuous 750 → 749 kW (446), 0–100 2.525 → 2.570 s and 0–60 2.435 → 2.480 s
  (446, 450); test250 re-locked from build 403's figures (moved by 425 and since; the Prius on Alpine Pass also by this
  build, 8.393 → 8.378 L/100 km).
- **Named gap:** test42's `I18N_PAUSED_KNOWN` holds CRANKING, COASTING DOWN, STOPPED — PRESS STARTER (build 442),
  untranslated while Greek is paused. It may only shrink.
- **Still red, on purpose:** test145 (B2, `PISTON_SPEED_LIMIT`) and test170 (B1, tyre-temperature grip in the driver)
  are queue items Q2 and Q3.

### Fix zoom-out blackout, keep zoom-out on the car, and enable pan/pinch at every zoom level (build 488)

- **Zoom-out blackout fixed (`car-stacks.js`, `track-scene-v2.js`)**: `_getProceduralStackRec` omitted `img`, so zooming
  out past `CAR_STACK_LIVE_SCALE_MIN` (`5.5`) passed `undefined` to `_bakeCarAtlasCanvas2D` and threw `TypeError` on
  `drawImage`, leaving the canvas black. Added `img: stripCanvas` and a fallback guard in `_bakeOverviewAtlas`, bumped
  the Mode B tile guard to `30`, and gated Mode B props on `paintedTiles` so overview fallback never double-draws props.
- **Stay on the car when zooming out (`track-view.js`, `race-tab.js`)**: removed the `sceneBlend(..., sceneOverview)`
  override on `z < 1` and lowered `TRACK_ZMIN` to `0.15`, so scrolling or pinching out zooms smoothly around the car /
  cursor instead of flying to the track center. Explicit `OVERVIEW` mode still fits the whole circuit.
- **Unrestricted scroll/pinch zoom & click/drag pan (`track-view.js`)**: removed the `z > 1` pan lock and `z <= 1`
  pan reset so click-and-drag pan, mouse-wheel zoom, and two-finger pinch-zoom + pinch-pan work at every zoom level
  (including zoomed out and Overview), with `touch-action: none` on active track/race canvases.

### The sweep for absurd builds: random and extreme designs through every simulator (build 487)

- **What**: `tests/test300.mjs` (v1 scope item 9) builds 24 designs from a fixed seed by setting each engine and vehicle
  control at random, every third design with each number at an end of its range. Each design runs through the engine
  score, 0–100 and top speed, a lap, a 2-lap race, the alpine economy run and a stage, and the driving model (sprint,
  stop, sine with dwell, moose test). It checks that every number is finite, that nothing which can't be negative is,
  thermal efficiency under 60%, top speed within the gearing at the limiter and within peak power against drag, and
  0–100 and 100–0 no quicker than 2.5 g (a slick's peak friction is ~1.9). Each design also turns one newer part on in
  turn (water-methanol, MGU-H, particulate filter, start-stop, cylinder deactivation, dry sump, VC-T from build 484),
  so all seven are always covered. Any part added later is randomised with the rest by itself. About 3–5 minutes.
- **Result**: 72 designs (seeds 1–72) pass. No NaN, Infinity, negative or impossible number in any simulator, so no
  physics change in this build.
- **Left open, for the owner's ruling** (not folded in: both touch shared solvers):
  - **The compound turbo is slow.** Any compound design takes ~12 s per 0–100 run and ~100 s per race model, against
    ~0.5 s and ~2 s for any other charger. No preset uses one. `compoundNet` runs 4 passes of a 30-step bisection of
    the HP stage per grid point. It is the turbo code item 6 is working in. The sweep skips only those designs' race
    and moose runs (`SLOW_KNOWN`); every other check still runs on them.
  - **A car that can't climb crawls instead of stopping.** The lap solver floors speed at 1 m/s
    (`Math.sqrt(Math.max(1, …))` in `src/js/racing-line-lap.js`). Seed 31, a power-split hybrid with a 0.42 L engine
    held at 1000 rpm and no electric-only power, laps the technical circuit in 211 s by crawling up its 13% climb at
    exactly 1 m/s. The real answer is that it can't climb at all. Saying so (a lap of "no time") reaches the lap, race
    and championship screens.
### Turbine A/R matching (G2) closed as a rule: measured, no derived sizing beats the frame table (build 486)

- **Residual-gas knock was already in**: the end-gas integral starts from the fresh charge mixed with the residual
  (`endGasTraceAt`), and the rotary and two-stroke carry `residualKnockPorted`. Nothing added.
- **The `stock` A/R from rated exhaust flow was measured and rejected** (main at build 479). Boost threshold (50%
  boost) against `tests/proto/housing.mjs`'s 8 anchors: the frame table today **689 rpm RMS** (petrol 789). Sized
  free-floating at rated power (the loosest throat holding target boost, the only rule with no constant): **1659**,
  every petrol throat running to 3x, because the turbines have power to spare at rated. Sized to an exhaust-over-intake
  pressure at rated, petrol RMS: 1.3 → 930, 1.5 → 1098, 1.8 → 1321, 2.0 → 1420, all worse.
- **The real cars pull the other way**: at 1.5, scoreboard C1's 90%-boost point against the maker's plateau start
  goes 688 → 636 rpm RMS on 8 cars (723 → 311 without the F40, which goes 4350 → 2400 against 4000). That target is the
  design-intent constant builds 76, 89 and 91 already ruled a choice, and it moves every fixed-geometry turbo car, so
  the owner ruled B (size to a **sourced** p3/p2), with A as the fallback. **No measured production figure was found**:
  the only one, SAE 2018-01-0161 (SwRI/EPA, Fig. 32-33), is a GT-Power *simulation* of a small VNT on a 1.6 L GDI, p3/p2
  ~1.6-1.8 at 4500-5000 rpm, which on the archetypes would read ~1100-1300 rpm RMS against 789. So it falls back to A:
  **the frame table stays**.
- **Left open**: C1 (boosted low-rpm torque short, 17 cars). Next suspects: the diesels' VGT schedule, and sourced
  `tqLimit`s. `tests/proto/housing.mjs` crashed on the old single `ar`; it reads `engine.turbineAR` now. No physics
  or preset changed: fingerprint identical.

### Time-of-day lighting pools, deterministic camera feel, and close-zoom race proximity arrows (build 485)

- **Time-of-day lighting polish**: added additive radial light pools on the asphalt beneath visible `floodlight` towers at night (warm sodium/halogen) and sunset (subtle amber) after ground pre-darkening in `src/js/track-scene-v2.js`, replaced the flat sunset wash with a vertical golden-orange → amber → cool twilight gradient, and lengthened live car ground shadows at sunset (`4.6, 3.0` vs `2.2, 1.6`) in `src/js/car-stacks.js`.
- **Deterministic camera feel**: added deterministic `trauma²` micro-shake driven by accumulated camera time and `_pseudoNoise` (heavy braking `brk > 0.65`, corner load `|latG| > 1.25`, or gravel/off-track; strictly zero when paused or `prefers-reduced-motion: reduce`), critically-damped speed-adaptive zoom breathing (up to −7% at high speed, +2.5% in slow hairpins), and corner apex look-ahead bias (`car.curv`) in `sceneFollow` and `sceneChaseV2` (`car` forwarded from `src/js/track-scene.js`).
- **Close-zoom race proximity arrows**: pinned crisp 8-bit directional chevrons in each rival's slot color along the viewport safe edge in `scenePaintV2` when `cars.length > 1` and `cam.scale >= 10` for off-screen rivals within 85 m. Pure Canvas 2D with zero physics changes.

### Variable compression (Nissan VC-T) on the KR15DDT, and as an optional part (build 484)

`plans/v1-scope.md` item 7 (E8).

- **What changed**: a new ENGINE option, VARIABLE COMPRESSION (multi-link, VC-T). It is off by default. With it on,
  the set compression is the top ratio. At each operating point the ECU uses the highest ratio whose end gas survives
  best-torque spark, solved on the model's own knock trace (`crAt`, `engine-physics.js`). Only where even the lowest
  ratio knocks does it retard the spark.
- **Not fitted**: Nissan publishes the range, 14:1 for efficiency to 8:1 for torque (Kiga, Moteki & Kojima, MTZ
  10/2017; TRID 1560784), but no ratio-against-load table. The model follows the rule that schedule serves, not a copied
  curve. The lowest ratio comes from the clearance volume: 14 → 8 adds 0.066 Vd above the piston, and a custom build
  gets the same added volume below its own ratio (11:1 → 6.9:1).
- **KR15DDT (Qashqai e-POWER)**: it was fixed at 12:1 and is now 14:1 with VC-T. 'compression' is off its `unsure`
  list. At full boost it runs 9.8:1 at 2000 rpm, 11.9 at 3000 rpm, 13.6 at 4000 rpm and 14 at 5000 rpm. Engine power
  is 147 → 152 hp (real 155.6), WLTP 5.77 → 5.70 L/100 km (Nissan 5.3). 0–100 km/h is 7.24 → 7.20 s.
- **Fingerprint**: only the Qashqai e-POWER moves (18 values). Every other car is identical.
- **Still open**: the residual in the VE, the wall heat, the trapped fraction and the spark-phasing work are still read
  at the top ratio. The part has no added mass or cost, because no sourced figure was found. At 5000 rpm on 0.4 bar the
  model finds no knock at 14:1, so the KR15DDT never reaches 8:1 on its stock boost.

### Zero-alloc multi-phase 2D racing VFX, persistent skidmarks, and diagonal rain (build 483)

- **Zero-alloc ring buffers & persistent skidmarks**: replaced per-frame array allocations and `Math.random()` in `src/js/track-scene-v2.js` with pre-allocated fixed-size ring buffers (`_particles` pool of 320, `_skids` pool of 480, `_carVfx` pool of 24) and a deterministic `_mulberry32` RNG. Heavy braking (`brk > 0.55`) and high corner slip (`|slip| > 0.11`) now lay twin rear-wheel skidmarks directly on the asphalt under cars, fading over ~7 s and freezing cleanly when paused.
- **Layered 3-tone pixel puffs & car VFX cues**: upgraded particles to 3-tone expanding 8-bit pixel puffs (dark rim, mid body, top-left highlight) for tire smoke, speed-scaled wet rooster-tail spray (`wet > 0.10`), and tan gravel dust (`offTrack` / `surface === 'gravel'`). Added brief orange/yellow exhaust pops behind the rear diffuser on gear upshifts (`gear` passed from `src/js/track-view.js`, stable entrant `id` from `src/js/race-tab.js`) and brake overrun, plus warm cherry-red brake-rotor glints at night/sunset.
- **True diagonal rain**: upgraded `drawRain` in `src/js/track-scene.js` to a pre-allocated seeded non-lattice drop table across 3 depth layers whose travel velocity `(-vx, +vy)` matches each streak's diagonal slant `(-dx, +dy)`, batched per layer and frozen when paused. Pure Canvas 2D with zero physics changes.

### Motorsport prop kit, braking boards, floodlight towers, and truss start gantry (build 482)

- **Braking boards, floodlight towers, & marshal posts**: baked 3D sprite-stacked atlases in `src/js/track-scene-v2.js` for `150 / 100 / 50` m braking boards (3/2/1 bold bars for distance legibility, placed on the outer approach before heavy corners with `|curv| > 0.028`), tall `floodlight` towers with night emissive lamp heads along the pit straight and key bends, and orange/white `marshal` booths near sharp apexes with an animated waving flag (green in dry conditions, yellow when wet/raining), all checked clear of track segments.
- **Outer Armco barriers & truss start/finish gantry**: baked continuous metallic Armco W-beam rails with steel support posts along the outer edge of corner gravel traps in `_getOrBakeWorldTile`, and upgraded the start/finish overhead gantry in `scenePaintV2` to a pixel-art Pratt/Warren truss bridge with 5 race start light pods and night/sunset emissive glow. Pure Canvas 2D with zero physics changes.

### Track surface materiality, corner gravel traps, and per-track biomes (build 481)

- **Per-track biomes & turf detail**: `_getOrBakeWorldTile` now derives deterministic biome palettes from `trk.label`
  (dark Eifel forest for Nordschleife, warm southern turf for Cape Speedway, crisp stadium turf for Riverside GP,
  and club greens for Ashdown Park / default), with cross-mowed turf bands, infield variation patches, pixel grain,
  and a pit service tarmac apron behind the pit building area near station 0.
- **Corner gravel traps & clipped asphalt materiality**: painted raked outer gravel traps (`w/2 + 2.8 m` to `8.4 m`
  on bends with `|curv| > 0.026`, matching `SCENE_TRAP`), deterministic asphalt aggregate speckles, apex-following
  rubber groove, twin braking-zone rubber tracks approaching heavy corners, off-line corner marbles, staggered
  starting grid boxes behind the start/finish line, subtle grade shading where `p.z` is present, and wet specular
  puddles when `wet > 0.12`. Everything bakes once per `120 m` tile with zero per-frame or physics impact.

### Crisp 1:1 track rendering, physics-driven car dynamics, and procedural 3D fallback (build 480)

- **Higher-res Mode B rendering & 1:1 car-to-track scale**: raised Mode B's internal buffer cap from `480` to `960 px`
  on desktop (`560 px` on phones `<= 640 px`) and world tiles from `4` to `6 px/m` (`120 m` tiles, LRU 20). Set
  close/mid `visualBoost` to `1.00×` (true physical scale against the 7.6–14 m track widths) and brought default close
  camera scales to `18.5` (Track / single-car Race) and `13.0` (Race pack) so the 22–26 slice car strips draw at
  ~75–90 crisp pixels instead of ~24–36.
- **Physics-driven car motion & overtake heading**: piped solved `latG`, `longG`, `speed`, and corner slip into
  `car-stacks.js` for subtle slice-stack body roll, brake dive/accel squat, and yaw slip (lights stay synced to the
  rolled/pitched body). In Race mode, passing cars now rotate their nose and front wheels into the lateral pass
  velocity (`dPassF`) instead of sliding sideways.
- **Procedural 3D fallback**: unsheeted, custom, and EV cars now render with a cached 10-slice procedural voxel stack
  sized from `CAR_DIMS` + car paint instead of flat 2D rectangles.
- **Plan & physics**: saved the 5-build roadmap in `plans/track-graphics-upgrade.md`. No physics or solver code changed.

### The exhaust's pumping work read at the engine's load, and an untouched VE cell kept exact (build 479)

- **What changed**: build 476 traced the exhaust stroke's work from the full-load cycle and charged it at every
  throttle. At part load the gas blows down from a lower pressure, so far less is left to push out (MX-5 NA at
  5000 rpm: 0.12 bar at 0.3 bar manifold, 0.44 at full load). Every pressure in the trace scales together, so the
  work at manifold pressure `map` and exhaust pressure `pEx` is `pEx` times the 1-atm trace's at `map/pEx`. That is
  now tabulated per speed over 9 ratios (`EX_X`, `exhaustStrokeMEP`, `valvePumpMEP`). Nothing fitted.
- **Why**: the lap-average BSFC rose 6–13% at build 476 (MX-5 326 → 367 g/kWh, past test78's 360). It also
  broke the Prius lap's engine stops (test181) and the small-turbo-frame penalty (test40). All three pass again.
- **At full throttle too**: an NA engine's exhaust sits above its 1-bar charge (x = 0.8–0.9 at the redline), so its
  exhaust work falls 25–35% there (LS3 at 6600 rpm: 1.04 → 0.71 bar). A supercharged engine's rises (x > 1).
  Fingerprint: peak power −4.3% (Hellcat) to +6.9% (GTI Mk7). Scoreboard: power mean error 7.2 → 6.9% (over 10%:
  19 → 17), torque 6.2 → 6.1%, 0–100 8.9 → 9.0%, top speed 4.7 → 4.8%. MX-5 NA −9 → −4%, GTI Mk7 −8 → −2%,
  GTI Mk1 −15 → −12%, LS3 +14 → +17%.
- **VE table**: editing a cell snapped the derived VE to a whole percent, so an untouched breakpoint burned
  AFR 12.64 for 12.60 (test187). A cell now moves by exactly the points asked.
- **Owner's rulings** (each named in its test as "build 479 (owner's ruling)"; no tolerance widened):
  - test60: the RS3, LS3, 458 and 750S peak at their limiter again, because their full-throttle exhaust work fell.
    They join the 'limiter' list, with that reason.
  - test263/268: with the catalyst ramp gone (build 476) the charge is ~2% larger, so the RS3 reaches 142.9 bar
    (limit 140) and the Cummins 6.7 HO reaches 203.2 (limit 200). Named gaps, capped at those values: the limits
    are generic handbook values and no per-engine rating is published.
  - test93: with its governor off the EA288 now peaks at 4500 rpm, not its 4800 limit: the valves' pumping work
    turning power over, as build 476 intended. The check is now that the peak moves past the governed one.
  - test103: the Ioniq on ECO runs 0–60 mph in 9.28 s (MotorWeek 9.6, −3.3%) but 0–100 km/h in 9.79 s (Hyundai's
    10.8, −9.4%). The two references disagree by ~0.7 s. Named gap, capped at 9.79 s.
  - test143: the fixed 25 m/s piston-speed wear limit (build 451) sits below the Huracán's (26.2 m/s at its 8500 rpm
    redline), the Murciélago's (25.2) and the BAC Mono's (25.1). No cited production limit was found, so the four
    are named gaps at their measured health until one is. Fixed timing at 40° wears the engine by OVER-PRESSURE,
    which outranks DETONATION as the one cause shown; either now counts.
- **Still open**:
  - A diesel's part load is less fuel at the same manifold pressure. The full-fuel trace does not lower its exhaust
    work for that.

### Water-to-air intercoolers on the cars whose makers fit them (build 478)

`plans/v1-scope.md` item 4 (`v1-finish` 7). Eight factory engines now carry the water-to-air part of build 429 in place
of their air-to-air class, each with its source in `ENGINE_W2A` (`engine-options-presets.js`):

- Maker's own: GM LT4 (Camaro ZL1), Dodge Hellcat, Ford GT 5.4, BMW S63 (X5 M F85), VW EA288 2.0 TDI (Golf 150).
- Probable (`unsure`): BMW S55 (M2 Competition) and B48 (330e) from parts listings, Alfa 690T (Giulia QV) from Wikipedia.
- Left out: the Nissan KR15DDT (Qashqai e-POWER); only an enthusiast page says its cooler is water-to-air.
- Against the published figures (`v1-scoreboard.md` method), before → after:

  | Car | Power | Torque | Low-rpm torque | 0–100 |
  |---|---|---|---|---|
  | Hellcat | +5% → −1% | +18% → +10% | +20% → +12% | +17% → +17% |
  | Ford GT | +9% → +14% | +5% → +9% | +6% → +9% | 0% → 0% |
  | Golf TDI 150 | −2% → −3% | +2% → +2% | −2% → −1% | +4% → +4% |
  | X5 M | −5% → −10% | −1% → −2% | −33% → −31% | +2% → +5% |
  | Giulia QV | −3% → −7% | −1% → −2% | −46% → −45% | +18% → +19% |
  | M2 Competition | −4% → −8% | −2% → +1% | −44% → −43% | +18% → +19% |
  | Camaro ZL1 | −8% → −11% | +10% → +4% | +12% → +6% | +30% → +30% |
  | 330e | −9% → −10% | −12% → −13% | −22% → −21% | −2% → −2% |

  The eight's mean error: power 5.6 → 8.0%, torque 6.3 → 5.3%, low-rpm torque 23.2 → 21.1%, 0–100 11.4 → 12.2%. All
  cars: power 6.7 → 6.9%, torque 6.3 → 6.2%. Laps move under 1%.
- Left open: no maker publishes the core, pump or radiator sizes, so all eight take the starting part (300 × 200 ×
  100 mm core, 20 L/min, 600 × 300 mm radiator), sized for a 2.3 L four. It cools less at a big engine's rated flow,
  which is why most of the eight lose power at the top. Per-engine sizes would need measured parts.
- test60: the Hellcat joins the `limiter` list (owner's ruling). Its top is flat, 715 hp at 6100 and 6200 rpm (real
  707 at 6000), the same missing top-end fade as the others; it was already a step short (752 / 750).
- The test is test297 (test296 was taken by build 477).

### Two-way link between suspension parts designer and calculator (build 477)

- **Designer → Calculator**: added `CALCULATOR…` (`#psCalc`) in `PARTS` → `SPRINGS, BARS & DAMPERS` to open the Suspension Calculator with the unsaved draft's motion ratio, spring rate, bound damping, and rebound damping for both axles; `FROM THE CAR` (`#susReset`) clears the draft and reloads from the car.
- **Calculator → Designer**: added `TO DESIGNER` (`#susApply`) in the Suspension Calculator to convert the active corner's spring rate, motion ratio, and bound/rebound damping into coil wire diameter, active coils, motion ratio, bound damping, and rebound/bound ratio on that axle in `PARTS` → `SPRINGS, BARS & DAMPERS`, leaving the anti-roll bar and the other axle unchanged.

### The valves' pumping work: power turns over before the limiter (build 476)

- **What changed**: the model charged the throttle's vacuum and the mean back-pressure of the pipes and turbine, but
  not the valves. Pushing the exhaust out through the exhaust valve keeps the cylinder above the manifold's pressure, and
  drawing the charge in through the intake valve keeps it below the plenum's. Both grow with the square of the gas speed,
  so with rpm. Now the exhaust stroke is traced from valve opening as a cylinder emptying through a nozzle (filling and
  emptying, Heywood §14.2; the gas state at EVO from the cycle trace), and the intake stroke's work is taken from the
  integrated intake stroke (`intakeFill`). Nothing fitted (`exhaustStrokeMEP`, `valvePumpMEP`). LS3 at 6600 rpm:
  1.35 bar; ~0.2 bar at 3000.
- **Charged whole**: Heywood's 0.8 × fuel-air efficiency is on gross indicated work, compression and expansion only
  (§5.8; Problem 5.20), so none of it was already in the model. Check: mechanical efficiency at rated speed now ~77%
  (MX-5 NA, EK9), against Heywood's "75 percent at maximum rated speed" (§2.5).
- **A fitted number retired**: the catalyst's VE ramp to the redline (`catRampTop`, up to 5%), which build 322 found
  stood in for "a loss growing with flow". This is that loss, so the ramp is gone and the register's open entries go
  4 → 3. (v1-scope item 5 is partly done by this; the brick and silencer stay as `backPressureBar` has them.)
- **What moved** (fingerprint, 3481 values): peak power −10.8% to +6.2%. LS3 +22 → +14%, LS7 +16 → +9%, Hellcat
  +8 → +5%, C63 +20 → +16%, Mustang 289 +16 → +3%, Dino +9 → +4%; RS3 +1 → −2%, Coyote +3 → 0%. Small low-revving
  engines fall most: MX-5 NA +1 → −9%, Golf GTI Mk1 −6 → −16%, GTI Mk7 +2 → −8%. Scoreboard: power mean error 6.5 →
  7.0% (16 cars over 10%, as before), torque 6.4 → 6.3%, 0–100 9.1 → 8.8%, top speed 5.1 → 4.7%. test60 RMS power
  9.9 → 9.8%, torque 8.9 → 8.7%.
- **Known gaps shrunk**: test60's 'limiter' list 32 → 22 (RS3, LS3, Hellcat, BAC Mono, 750S, 370Z, GT-R, F40,
  Mustang 289, GR86 left it). `RATING_KNOWN` (Dino) and both `AT_LIMITER_KNOWN` lists (tests 44, 46) are empty.
- **Known gaps added by owner ruling (build 476)**:
  - test53 `BSFC_KNOWN` (cap 227): the 2.0 turbo diesel burns 226 g/kWh at 2000 rpm (219 before; real 200–215). The
    intake share includes the runner's damping (`Q_INTAKE`) as work, kept as derived.
  - test61 `KNOWN`: the Golf GTI Mk7 is 'short' of its 250 km/h governor, its EA888 now −8% on power.
  - test41 `CAPPED_KNOWN` (cap 0.8 s): the strong kei's 2–3 shift lands at 100.8 km/h instead of 99.2, so its 0–100
    no longer pays it (7.51 → 7.11 s; time at the traction limit unchanged).
  - The Hellcat's 'slow-car' entry in test61 is retired.
- **Left open**: the Coyote still peaks at its 7500 limiter (459 hp, real 460 at 7000), with 21 others. The
  high-revving engines stay under (EK9 −13%, S2000 −10%, Huracán STO −13%, BAC Mono −13%): the high-rpm gain they miss
  (scoreboard C3 under) is not found here. Their friction is the suspect: ~2.5 bar at 8200 rpm on the 1980s reference
  ring pack and oil (friction.js), not checked. The small low-revving engines now under point the same way at their
  own speeds. No exhaust lift is carried per engine, so the exhaust valve has the intake's L/D, duration and
  discharge coefficient.

### Engine braking at the limiter (build 475)

- **What changed**: past the rev limiter in top gear the fuel is cut, and the lap solver, the open-road (eco) solver
  and the 0–100 / top-speed run gave the drive as **zero**, a free wheel. Now the engine, still in gear, drags the car
  with its own overrun torque at the limiter: the same `overrunTable` (friction and pumping against a closed throttle,
  `brakeTorqueRaw` with the fuel cut) that the braking zones have used since build 149, through the gearing and the
  driveline. Nothing fitted. The dyno and the driving model already did this.
- **Why**: on a descent past the top-gear redline speed only the air held the car back. A Golf GTI Mk1 (34.7 Nm of
  drag at the limiter) now slows 0.56 m/s² harder 5% past it; on a 2 km 20% descent the open-road solver tops out at
  197.6 km/h (limiter 196.6) instead of 204.1.
- **What moved** (fingerprint, 186 of 5331 values): only lap times, by −0.005% to +0.024% (F40 +0.024%, Atom
  +0.020%, RX-8 +0.011%), where a car touches its top-gear limiter; the E46 race's fuel per lap +0.33%. 0–100, top
  speed and the dyno are unchanged, and `tools/scoreboard.mjs` is identical (0–100 mean error 9.1%, top speed 5.1%).
- **Left open**: mid-shift and with the clutch slipping there is no drag (clutch open). The README's "known gaps"
  line for this is removed.

### The v1.0 scoreboard, measured (build 474)

- **No physics change**: the fingerprint is identical (5331 values). New read-only `tools/scoreboard.mjs` loads all
  100 factory cars as a player would and compares them with their presets' published figures. The table, the causes
  and a close / fix / rule proposal per known gap are in `plans/v1-scoreboard.md`, for the owner to rule on.
- **Mean error**: power 6.5% (16 of 97 cars over 10%), torque 6.4% (19 over), 0–100 9.1% (32 of 100 over), top speed
  5.1% (10 of 72 ungoverned over). Mass is an input and matches exactly. In all, 66 cars miss by more than 10% on at
  least one figure.
- **Boosted low-rpm torque (G4 step 1)**: 16.5% mean over 46 engines. RS3 −48% and 1.0 EcoBoost −44% at their makers'
  plateau start, about where they were before build 425; 14 engines are over 20% short, 18 over 10%. This feeds G2.
- **Found, held by no test**: the rotaries read −29% (RX-7) and −44% (RX-8) on power, as they have since build 99 (the
  fitted IMEP factor). The kei cars and the 370Z run past governors the data does not mark. The R34 is rated at its
  280 PS agreement figure.
- **Known gaps**: the Dino has left `RATING_KNOWN`'s band and the Supra has left `T100_KNOWN`'s; both can close.
  **test145 and test170 fail on `main`**. test145 fails from build 451 (free-revving engines trip wear limits). test170 fails from build 441, and since builds 449–462 the stepped car leaves the line. Nothing was fixed here; see the proposal.
- Left open: lap times (no preset carries a published one) and per-car moose figures. Both need a data build.

### Crank torsional limit (build 473)

- **Derived crank first torsional natural frequency (`computeCrankTorsional`, `deriveTorsional`)**: computes crank-throw torsional stiffness $K$ (Carter / BICERA equivalent-length formula using steel $G = 79.3\text{ GPa}$ and empirical journal-to-bore ratios $D_m = 0.65 B$, $D_p = 0.56 B$ from `friction.js`), throw inertia $J$ (crankpin, webs, conrod rotating end, and $\frac{1}{2} m_\text{rec} r^2$ per Taylor vol. 2 ch. 9), and Holzer fixed-free first torsional mode $f_{n1}$ (`crankTorsionalHz`), checked against 4-stroke ($k = 0.5, 1, 1.5, \dots$) and 2-stroke ($k = 1, 2, \dots$) firing-order harmonics in the operating rev range. Plan E12 in `plans/engine-systems.md`.
- **Opt-in `CRANK DAMPER` on `BLOCK` (`crankDamper`)**: defaults to `STOCK (ELASTOMER)` (`'stock'`, $\zeta = 0.08$, 0 kg, \$0) so all existing presets keep their exact dyno/lap numbers and suffer no unexpected wear; `NONE (SOLID PULLEY)` (`'none'`, $\zeta = 0.015$, −1.5 kg, −\$120) leaves firing-order resonances undamped and adds `TORSIONAL RESONANCE` wear in `stepWear()` plus a fault in `diagnoseEngine()`, while `FLUID / RACE DAMPER` (`'fluid'`, $\zeta = 0.18$, +1.5 kg, +\$450) suppresses high-order and long-stroke resonance wear.
- **Checks**: added `tests/test294.mjs` (`294`, `287`, `276` pass).

### Piston ring blow-by & ring sealing (build 472)

- **Derived ring-gap blow-by, crankcase pressure & oil consumption (`blowbyOrificeKgS`, `blowbyAt`, `blowbyTrappedFactor`)**: compressible orifice flow through the piston ring end gap ($\dot{m} = C_d A_{\text{gap}} \Psi p_1 / \sqrt{R T_{\text{crev}}}$ choked or subsonic Saint-Venant, Heywood §13.3 / Namazian & Heywood SAE 820088) gives ~0.78% of intake air flow on a healthy stock 1.6 L I4 at 6000 rpm WOT (`trap = 1.0`, existing healthy/stock power & torque unchanged). As `engineHealth` wears, widened ring gaps raise blow-by, crankcase pressure (PCV vacuum vs breather orifice), oil consumption, and trapped-mass torque loss.
- **Opt-in `PISTON RINGS` on `BLOCK` (`STOCK RINGS` default, `GAPLESS / RACE`, `LOW-TENSION`) & LIVE/dyno telemetry**: gapless rings cut blow-by (0.25×) and oil carryover (0.65×) at +5% ring boundary friction (+\$280); low-tension rings cut ring boundary friction by 25% (Patton/Heywood SAE 890836) at 1.35× blow-by and 1.30× oil use (+\$180). Surfaced in `#statBlowby`, `diagnoseEngine()`, and the dyno summary.
- **Checks**: added `tests/test293.mjs` (`293`, `276`, `288` pass).

### Electric turbo / MGU-H (build 471)

- **Opt-in `ELECTRIC TURBO` on AIR & BOOST**: defaults to `NONE` (`eTurbo: 'none'`) so existing engines and presets stay unchanged; `E-TURBO (48 V)` (6 kW, 88% eff, +4.5 kg, +$1,600, Garrett E-Turbo ref) and `MGU-H (HV)` (90 kW, 92% eff, +7.0 kg, +$6,500, FIA F1 2014–25 ref). Plan E5 in `plans/engine-systems.md`.
- **Spool assist & exhaust recovery (`advanceShaft`, `stepBoost`, `stepElectrical`, `stepHybridBench`)**: off-boost under throttle (`rawB < boostTarget`), motor torque capped by $T_{\max} = P_{\max}/(0.35\,\omega_{\max})$ spins up the turbo shaft faster while drawing electrical power (`state.eTurboW < 0`); at full load on boost, surplus turbine power above compressor + bearing demand generates electrical power into the 12 V/48 V bus or hybrid pack (`state.eTurboW > 0`). Added `tests/test292.mjs`.

### Diesel common rail & glow plugs (build 470)

- **Opt-in `COMMON RAIL` (1600 / 2000 / 2500 bar) & `PILOT INJECTION` (`PILOT + MAIN SPLIT`) on `FUEL & SPARK`** (CI diesel only, default `STOCK (UNIT / VE)` and `NONE` so existing diesel presets do not move): higher rail pressure ($\dot{m} \propto \sqrt{\Delta p}$, $p_{\text{ref}} = 1350\text{ bar}$, Bosch Automotive Handbook) shortens mixing-controlled burn (`dieselBurnTimeFactor`) and ignition delay (`dieselIgnDelayFactor`), cuts combustion noise (`dieselCombNoiseDbDelta`, up to −5.6 dB with 2500 bar + pilot split), and shifts the NOx/PM trade-off (finer atomization cuts PM while higher peak flame temperature raises NOx; pilot split softens the premixed spike for −12% NOx / +8% PM), at a derived CP3/CP4 pump FMEP (`mechFrictionMEP`), +4 kg mass, and +\$600–\$1,400 (+\$250 pilot split).
- **Opt-in `GLOW PLUGS` (`CERAMIC / RAPID GLOW`, default `NONE`)**: models ambient-dependent preheat time (`glowPreheatTime`, 2.0 s at 23 °C to 7.1 s at −20 °C) and 12 V electrical draw (`GLOW_W_PER_CYL = 120` W/cyl, Bosch Handbook) recharged via the alternator on WLTP cold start (`engineCycle`), while reducing cold-start unburned HC (+1 kg, +\$120 + \$35/cyl).
- **Checks**: added `tests/test291.mjs` (`291`, `276`, `284` pass).

### Particulate filter (DPF / GPF) with Darcy back-pressure & regeneration (build 469)

- **Opt-in `PARTICULATE FILTER` on EXHAUST**: defaults to `NONE` (`partFilter: false`) so existing engines and presets are unchanged; fitting `DPF / GPF` adds wall-flow substrate mass (`2.0 + 1.5·Vd` kg) and cost ($800 CI / $450 SI). Plan E10 in `plans/engine-systems.md`.
- **Trapping & Darcy-flow back-pressure**: cuts tailpipe PM by 96% (`PF_TRAP_EFF`, Majewski & Khair 2006) and accumulates `state.pfSootG`; `partFilterDpPa()` in `backPressureBar()` models porous wall and soot-cake Darcy flow (Konstandopoulos et al., SAE 2000-01-1016).
- **Passive & active regeneration**: soot oxidizes via Arrhenius kinetics around 550–600 °C (Stanmore et al. 2001); reaching 6 g/L triggers active regen (`state.pfRegen`, `#statPF` `REGEN` indicator, +8% post-injection fuel penalty until 0.5 g/L). Added `tests/test290.mjs`.

### Wet vs dry sump lubrication & lateral-g oil starvation (build 468)

- **Wet-sump pickup starvation (`stepSumpStarve`, `oilPressureBar`, `stepWear`, `lapSumpReport`)**: oil surface tilt
  $\tan\theta = |a_y|/g$ uncovers a baffled street wet-sump pickup above `WET_SUMP_G_THRESH` ($1.05\text{ g}$,
  $h_0/b \approx 95/90\text{ mm}$). Sustained cornering ($\tau_{\text{drain}} = 1.2\text{ s}$) drops gallery oil
  pressure and charges `OIL STARVATION` bearing wear.
- **Optional `LUBRICATION` (`WET SUMP (STOCK)` vs `DRY SUMP`) on BLOCK**: defaults to wet sump (0 g dyno,
  straight-line, and preset numbers unchanged); disabled on 2-strokes. Dry sump eliminates lateral-g starvation at a
  derived scavenge-pump drag ($P = \dot{V}\cdot\Delta p/\eta$, $3.0 + 1.5\,(N/6000)\text{ kPa}$ FMEP), $+8\text{ kg}$
  mass, and $+\$2,200$ build cost.
- **Checks**: added `tests/test289.mjs` (`289` and `276` pass).

### Turbo as a breakable part (build 467)

- **Independent turbo cartridge health**: sustained compressor overspeed past `TIP_LIMIT` (520 m/s) or compressor surge now degrades `state.turboHealth` (`TURBO OVERSPEED` / `TURBO SURGE`) independently of `state.engineHealth`.
- **Failure & recovery**: when `turboHealth` hits 0, `state.turboBlown` trips, `boostActual` / `boostAvail()` collapse to 0 (atmospheric) while the engine block stays intact, OBD logs `P0299`, and the LIVE bench (`#statTurbo`, `#status`) and Dyno diagnostics report `TURBO FAILED` until `BUILD & DYNO` or `RESET`.
- **README & test**: updated the turbo failure known limit in `README.md`, and added `tests/test288.mjs` (`test288`, `test272`, `test277` pass).

### Engine balance, NVH smoothness & optional balance shaft (build 466)

- **Derived primary & secondary balance (`computeEngineBalance`, `deriveBalance`)**: computes 1st- and 2nd-order shaking
  forces ($F_1, F_2$) and rocking couples ($M_1, M_2$) from layout (`inline`, `v`, `boxer`), cylinder count, crankpin
  phasing, bank angle, $\lambda = r/L = 1/\text{ROD\_RATIO}$, and reciprocating mass (~$0.55\,(B/86)^{2.5}$ kg/cyl, +25%
  CI), with crankshaft counterweights cancelling forward-rotating primary vectors (Taylor vol. 2, ch. 8).
- **NVH smoothness (0–100)**: reports smoothness and unbalanced force/couple on the BLOCK card, design summary, and
  dyno result (I6/F6/V12/V8/Rotary = 100/100; 1.6 I4 = 73/100 with 4475 N secondary force at 5000 rpm; I3 = 91/100,
  V6-90 = 86/100).
- **Optional BALANCE SHAFT on BLOCK**: defaults to `NONE` (existing engines/presets unchanged); disabled on inherently
  balanced layouts. Fitting it cancels the dominant unbalanced force/couple (I4 $F_2 \to 0$, smoothness 73 → 100/100) at
  a derived bearing/drive friction cost (`mechFrictionMEP`: +0.058 bar at 5000 rpm on 1.6 I4), +2.5–4.5 kg mass, and
  +$350–$550 cost. Plan E11 in `plans/engine-systems.md`.

### Start-stop for non-hybrid cars (build 465)

- **START-STOP** opt-in on Cooling & Electrical (`NO` / `YES (12 V AGM)`), defaulting to `NO` so existing engines and
  presets are unchanged; disabled on hybrids (which already stop via the traction pack).
- **WLTP & Eco Run**: shuts the engine off at standstill once warm (`Tc >= 50 °C`), cutting idle fuel and emissions to
  zero, and recharges the derived 12 V starter crank energy (0.5 kW/L SI, 1.0 kW/L CI, 60% starter efficiency, 0.5 s
  Bosch warm crank, 55% alternator, 90% AGM acceptance) on the next driving seconds. Adds +6 kg and $350 when fitted.
  Plan E4 in `plans/engine-systems.md`.

### Cylinder deactivation on HEAD & VALVES (build 464)

- **CYLINDER DEACTIVATION** on the HEAD & VALVES card (`NONE`, `HALF CYLINDERS (ACT / AFM)`). Defaults to `NONE`, so
  existing engines and presets are unchanged; disabled on <4 or odd cylinders, diesels, two-strokes, and rotaries.
- When warm (coolant ≥ 60 °C) in the VW ACT / GM AFM light-load window (1100–4000 rpm, MAP ≤ 0.75 bar<sub>abs</sub> at sea
  level), half the cylinders close their valves: zero fuel/air flow, zero gas-exchange pumping (`pumpingMEP`), and
  halved valvetrain and gas-ring friction (`mechFrictionMEP`). Adds +0.5 kg/cyl actuator mass and $(450 + 50·cyl) cost.
- On the 5.0 V8 NA Muscle, peak power is unchanged (391 hp / 508 Nm), WLTP drops 10.55 → 9.70 L/100 km (−8.0%), and
  steady 22 m/s Eco Run fuel drops −16.3%. Plan E3 in `plans/engine-systems.md`.

### Catalyst light-off and cold-start emissions (build 463)

- **Catalyst brick thermal model (`state.tCat`)**: cordierite monolith substrate (~950 J/(kg·K), 0.5 kg/L brick) heats
  from exhaust gas temperature (EGT) and exhaust mass flow in `AUTO THERMAL` mode and cools toward ambient when off.
- **Physical light-off curve**: ~0% conversion below light-off, ramping smoothly around T50 = 275 °C (published
  three-way catalyst 250–300 °C) to full conversion when hot; steady-state hot conversion (450 °C) is unchanged.
- **WLTP cold-start emissions**: `engineCycle()` starts the catalyst at the 23 °C soak, crosses light-off in the Low
  phase, and reports cold-phase vs hot-phase CO, HC, and NOx (g/km). Added a `CATALYST` (`°C COLD`/`LIT`) tile on LIVE.

### Water / methanol injection on AIR & BOOST (build 462)

- **WATER / METH INJ** on the AIR & BOOST card (`NONE`, `WATER (H2O)`, `50/50 WATER-METH`). Defaults to `NONE`, so
  existing engines and presets are unchanged.
- Evaporative charge cooling reduces `effIAT` under boost (from latent heat of water 2257 kJ/kg, methanol 1100 kJ/kg,
  air $c_p$ 1.005 kJ/(kg·K), and BMW M4 GTS Bosch WaterBoost flow ~1.2% of air mass, ~21.6 °C drop for water; ~20.0 °C
  plus methanol 109 RON octane blending for 50/50).
- Cooler charge and higher octane raise knock margin, allowing the ECU to advance timing and hold more boost. Includes
  5 L tank + pump mass (+7.5–8 kg), build cost ($850–$950), 10 A pump alternator load, live tank depletion, and
  **REFILL WMI** in the live bench's MORE menu. Plan E2 in `plans/engine-systems.md`.

### Altitude on the TRACK tab, and the live engine breathes it (build 461)

- **ALTITUDE m** (0-3000) beside AIR °C sets the shared ISO 2533 atmosphere that build 456 added but nothing could set.
  It moves the lap, 0-100, WLTP and the live bench together. At 2250 m the air is 0.761 atm.
- The live engine (`mapTarget`) and the lap's steady manifold (`steadyMapAt`) now draw ambient air, not a fixed 1 atm,
  matching `buildTorqueGrid`. At sea level `pAmbAtm()` is exactly 1, so nothing moves by default.
- The scorecard's rating (`wotMapAt`) stays at one standard atmosphere, as a rated figure is corrected to standard air.
- Left open: a turbo's boost adds to ambient as gauge pressure, so it does not yet hold absolute boost at altitude by
  spinning harder (the compressor's pressure-ratio and speed limit decide that). Plan E1 in the engine-systems plan.

### README's known limits brought up to date (build 460)

- The list still described build ~150–300. Re-checked each entry against the code and the tests' named gaps.
- Corrected: turbo overspeed now wears the engine out (build 451); the TRACK lap's "never spins" is scoped to the
  lap, since the stepped car has yaw and ESP (builds 319–389); the stepped car's rotor fade (build 450) noted; the
  suite count (56 → 255 tests).
- Added named gaps from the tests: test60's limiter engines (RS3, LS3, Coyote, BAC Mono, 4A-GE, F140), test41,
  test48, test76, test96, test115, test116, test170, test204.
- Left open: the RS3 and EcoBoost low-rpm torque figures date from builds 133–136 and were not re-measured
  (preset checks are paused); the README now says so. Documentation only; no code or numbers moved.

### Vehicle and engine designer fixes, setup safety warnings, and layout validation (build 459)

- **Vehicle Designer & challenge UI fixes**: fixed the ballast summary in `vcdSummary` (`+g('vhBallast') > 0`), updated `updateGearingLabel()` to show the actual `vehicle.finalDrive` instead of a dummy lerp, added hybrid front-axle motor force (`pt.frontForce(v)`) to the `vcdForce` drive-force curve, and fixed circuit challenge budget bars in `renderChallenge()` to use total car cost (`ev.cost`) instead of engine-only cost (`m.cost`).
- **AWD diff selector & Vehicle Designer safety warnings**: added `#vhAwdMode` to the `CHASSIS & DRIVE` card (synced with Track, Race, and Challenge AWD selectors), and added setup safety warnings for rotor-in-wheel clearance, rollover hazard (`track/(2·CG) < μ`), tyre load-rating overload, rear-before-front brake lockup (`zc < 0.80 g`), 200–0 brake fade, and high-speed aero spring bottoming.
- **Engine Designer validation, disabled states & readouts**: blocked invalid cylinder/layout combinations (odd 1/3/5-cyl V/Boxer and 12-cyl Inline) in `syncDesignEnable()`, synced rotary `edEcc` max to `Math.floor(bore / 5)`, disabled `edCompWheel`/`edHousing` when a custom `turboPart` is active and `edTaperPct` when `edTaperRpm === 0`, surfaced `turboLoad`, spool RPM (`boostHalfRpm()`), `compEff`, and peak EGT readouts in Engine Designer, and accounted for `engine.icPart` in `computeCost()` and `updateDesignSummary()`.
- **Regression test**: added `tests/test279.mjs`. Zero physics or preset changes.

### Canvas/HUD layout fixes, challenge replay controls, and GPX track deletion (build 458)

- Fixed canvas and HUD layout glitches: shifted the logged-pull legend below wrapped challenge verdicts in `drawDyno` (`src/js/dyno-ui.js`), spaced shift lights away from the `THR` bar and relocated the labeled hot-brake indicator clear of the G-meter in `drawReplayHud` (`src/js/track-view.js`), removed stray fixed-coordinate debug rectangles and switched OHV vs OHC cutaway selection to `e.valvetrain` in `src/js/engine-view.js`, and added the red `wheel in air` entry to the suspension step legend (`src/js/susp-window.js`).
- Fixed `src/js/track-scene-v2.js`: paused particle spawning and integration while track/race replay is paused, switched `fillRibbon` to `'nonzero'` so figure-8 / self-crossing GPX tracks do not punch holes at intersections, and kept 3D props and night grading consistent on the 20-tile overview fallback.
- Added Play/Pause (`#btnChalPlay`) and time scrub (`#chalReplayScrub`) controls for dynamic challenge replays, fixed EV tachometer redline (`engine.motor.nMax`) and added a handbrake bar in `drawDriftHud`, distinguished `no-clear`/`no-hold`/`no-run` verdicts from `"This challenge is not ready yet."`, updated stale Moose (48 lines) and Drift AWD handbrake copy (`src/js/chal-view.js`), and surfaced `r.err` tooltips on failed ranking rows (`src/js/chal-rank.js`).
- Added a `DELETE GPX TRACK` button (`#btnDeleteGpx`) in `#trackSetup` to remove user-imported GPX circuits from `TRACKS` and `localStorage` (`pes.tracks`) (`src/js/fullscreen-track.js`, `src/shell.html`).
- Added `tests/test281.mjs` covering challenge replay controls, failure verdicts, ranking error tooltips, EV drift tach redline, wheel-in-air legend, valvetrain cutaway, GPX deletion, and paused particles.

### EV and hybrid bench telemetry, garage detail, and designer UI parity (build 457)

- **EV LIVE bench & dyno (`src/js/electric-ui.js`):** Added a live pack temperature (`state.tB`) bar with thermal warning (`>= 50 °C`) on the bench canvas and `#readout`, scaled the rotor/magnet temperature bar ceiling dynamically from `m.mag.Tmax` (`rotorTempBarMax`, so Ferrite's 250 °C limit is not clipped at 200 °C), labelled induction motors `IM MOTOR` / `IM ` instead of hardcoded `PM MOTOR` / `PM `, and clamped the EV dyno `KNEE` marker inside chart bounds (skipping off-chart draw when `s.knee > redline`).
- **Hybrid LIVE bench (`src/js/hybrid-bench.js`, `src/shell.html`):** Added live motor temperatures (`H.mT`: winding, core, rotor °C) and thermal derate warnings in `#hyTemp`, coloured `#hySocFill` and `.hy-soc-win` from `hybTune().socLo` / `socHi` instead of hardcoded 35%–85% (fixing false warnings on PHEVs such as the 330e), showed `FRONT EV` in `drawHybridFlow` and `#hyReadout` when a front motor is fitted (e.g. 918 Spyder), and showed P2 clutch state as `CRANKING` / `OPEN` until `H.engOn && H.fired`.
- **EV Garage detail & Designer (`src/js/saves-garage.js`, `src/js/ev-designer.js`):** Updated `garageDetail()` so saved EVs display motor type, drive layout, inverter, battery chemistry/kWh/voltage, and peak kW instead of falling back to `ENGINE_TYPE.petrol4`, enabled `evdComputeSlow` continuous kW / peak hold preview for hybrid motors, and included `evFrontOD` in `evdFrontOnly`.
- Added `tests/test280.mjs` covering all EV/Hybrid bench, Garage detail, and EV Designer parity behaviours. Zero physics or preset changes.

### Dynamic aero (ride-height, pitch, stall) and ambient altitude/wind environment (build 456)

- Added post-stall lift drop toward ~0.55 `WING_CLMAX` (Abbott & von Doenhoff NACA 4412; Katz ch. 3) and separated wake drag `cdStall` (Hoerner ch. 3) in `wingAero` (`src/js/tyres-brakes-driveline.js`), and coupled live `s.heave` (ground-effect suction up to 95% bump travel, then choke/stall) and `s.pitch` (forward aero balance shift ~1.8/rad + attitude drag; Katz ch. 5 & 8) into `driveAeroAt` / `stepCar` (`src/js/drive-model.js`).
- Added axle suspension bump-stop downforce capping and `aeroBottomed` flagging (`aeroDownforce`, `aeroBumpCapF/R = 2 * ks * bump`; Milliken & Milliken RCVD ch. 16) in `src/js/tyres-brakes-driveline.js`, `src/js/vehicle-accel.js`, `src/js/racing-line-lap.js`, and `src/js/eco-run.js`.
- Added global ISO 2533 International Standard Atmosphere altitude/barometric pressure (`ENV`, `pAmbBar`, `pAmbAtm`, `airRho`, anchored at `alt_m = 0, tempC = 20 °C -> 1.20 kg/m³`) and headwind (`envWind`) across `engine-constants-boost.js`, `vehicle-spec.js`, `vehicle-accel.js`, `drive-model.js`, `racing-line-lap.js`, `fuel-cycle.js`, and `eco-run.js`.
- Included aerodynamic downforce (`N = m*G*cosT + F_df`) in rolling resistance across `vehicle-spec.js`, `vehicle-accel.js`, `racing-line-lap.js`, `fuel-cycle.js`, and `eco-run.js`.
- Added `tests/test275.mjs` covering post-stall wing drag/lift, dynamic ride-height/pitch aero, suspension bottoming, ISA altitude & headwind scaling, and downforce rolling resistance.

### Surface Build 441 and EV diagnostics across LIVE, OBD, ECU, Guided Build, and Reports (build 455)

- **LIVE bench & Dyno result (`src/shell.html`, `src/js/dyno-ui.js`):** Added live `PEAK PMAX` (bar), `PRE-IGNITION` integral, and conditional `OIL PRESSURE` tiles plus status-bar warnings and `#lampOilP` activation; added `state.blown` and `state.wearCause` to `renderDynoResult()`'s memo key so `#dynoDiag` never goes stale.
- **OBD & ECU Computer (`src/js/obd.js`, `src/js/ecu-computer.js`):** Added fault codes `P0326` (pre-ignition), `P0330` (cylinder over-pressure), `P0196` (oil over-temp), `P0524` (low oil pressure), and `P0234` (ECU boost cut) with `pMax`/`preIgn`/`oil`/`oilP` freeze-frame fields; updated `ecuRenderDiag()` to show code titles, statuses, and freeze frames; fixed `#ecuLedEgt` in AUTO mode by comparing `egtEnrichLambda()` against pre-EGT base lambda; added `cylPmax`, `preIgn`, `egt`, `oil`, `oilP`, and `boostActual` scope channels.
- **Guided Build (`src/js/guided-build.js`):** Added Build 441 (`icdPreIgn`, `icdPmaxOver`) and EV (`evdCompute` battery/rim/frequency) limits to `gwLimit()` and `gfLimit()`.
- **Reports (`src/js/reports.js`, `src/js/electric-ui.js`):** Included custom `engine.icPart` in `reportSpecRows()`, rendered `diagnoseEngine()` findings on Dyno PNG/PDF sheets, added Build 436 track conditions (`weather`, `air`, `tyre`) to Hot Lap reports, fixed EV specs in `lapVehicleRows()`, and implemented full EV Dyno PNG/PDF export.

### 2-stroke expansion chamber, unthrottled diesel, silencer back-pressure, and oil pressure (build 454)

- Added a 2-stroke tuned expansion-chamber resonant stuffing-wave model (`twoStrokePipeGain` in `src/js/gas-dynamics.js`, wired into `calcVE` and `deriveGasDynamics`; Blair SAE R-161 ch. 4): sport/race pipes tune `primL` to return a positive plugging wave before exhaust port close (~170° duration), while stock cast/box exhausts (`sigma >= 0.35`) return zero.
- Implemented unthrottled quality-governed CI diesel operation on the LIVE bench (`mapTarget`, `pumpingMEP`, `withCiLoad`, `mappedAFR`, `stepEngineOnce`, `updateEnginePhysics`, `buildEngineCore`): intake stays at atmospheric + boost (`>= 1.0 bar`) with no intake throttle-plate vacuum pumping loss, and part-load torque is governed by fuel quantity (leaning out toward idle λ ~ 5–15, Heywood §1.5, §13.3).
- Added exhaust silencer back-pressure (`silencerDp` and `EXHAUST_SILENCER` `K` loss factors in `src/js/parts.js`: `baffled` 4.2, `chambered` 2.2, `absorptive` 0.35, `straight` 0; Idelchik §11, Munjal ch. 2), wired into `backPressureBar()` and `exhaustReport()`, and exposed the `baffled` option in `src/shell.html` and `src/js/parts-art-3d.js`.
- Added a derived oil-pressure model (`oilPressureBar` in `src/js/engine-physics.js`, `state.oilP` in `src/js/app-state.js`; Bosch Automotive Handbook + Sandoval & Heywood SAE 2003-01-0725 Vogel viscosity for SAE 10W-30) with spring relief-valve ceiling (4.8–5.2 bar), 0 bar on premix 2-strokes, and `LOW OIL PRESSURE` bearing wear in `stepWear()`.
- Added `tests/test276.mjs` covering all four models.

### Championship completion, timed-race countdown, and cross-mode audio (build 453)

- Added five championship series (`kei_cup`, `muscle_cup`, `touring_cup`, `proto_cup`, `hybrid_cup`) covering the previously unreachable `kei_cup`, `muscle`, `touring`, `proto`, and `hyb_cup` classes, unlocked by default in `champCareer()`.
- Added player team class eligibility checks (`champSeatDescriptor`, `champSeatEligible`, `champCheckTeamEligibility`) enforced in `champNewSeason()` and surfaced via `#champEligNote` on the CHAMP hub, along with track preview redraws on `#champSeries` change, `"WATCH REPLAY"` wired to `raceUI.run`, and Instant Season progress bar updates across rounds.
- Wired `S.economy.tyres` dry/wet set consumption across stints and distinguished `CAREER` mode progression (persisting credits to `pes.champ.career`, scaling season tyre allocations, and charging `CHAMP.tyreSetCost` for extra sets) from sandbox seasons.
- Replaced `LAP X/est` with a remaining countdown clock (`MM:SS` / `HH:MM:SS` via `fmtRaceClock` / `raceStatusClock`) in `#raceHead`, `#raceTopInfo`, and the race canvas header when `cfg.durationSec > 0`.
- Extended cross-mode audio (`src/js/sound.js`, `src/js/skidpad-run.js`): recorded per-wheel slip angles `alpha` and `mu` in `skidpad-run.js`, wired `motorSoundState` and `soundSource`/`screechSlide` to Drift, Skidpad, Spiral, Figure 8, and the focused car on the Race tab, and restricted hybrid bench-off muting to `vizMode === 'dyno'` so Hybrids remain audible in Drift and Race replays.
- Added `tests/test278.mjs` covering the new series, class eligibility, tyre consumption and career economy, WATCH REPLAY, timed-race countdown, and cross-mode audio.

### EV and hybrid architecture expansion (cooling, inverter thermal, 2-speed EV, MHEV/P4) (build 452)

- Added battery pack cooling options (`PACK_COOLING` in `src/js/electric.js`: `liquid` 2.0 W/K/kWh default, `air_forced` 0.8, `air_passive` 0.35; Pesaran NREL/CP-540-31018) and ambient/starting pack temperature (`evAmbT`, `-10..45 °C`, default `25 °C`), and extended `evPackGain` (`src/js/electric-car.js`) down to `-15 °C` so cold-weather Arrhenius impedance rise genuinely derates cold packs.
- Added an inverter thermal node (`temp.inv` stepped from `L.inv` in `motorHeatStep`, derating Si IGBT above 105 °C and SiC MOSFET above 125 °C; Infineon HybridPACK Drive / Wolfspeed XM3) and live MG1 thermal node tracking (`psMg1Step`, `H.mg1T`) in `src/js/power-split.js` and `src/js/hybrid-bench.js`.
- Added optional 2-speed EV gearbox (`EV_REDUCTION_2SPD`, `[1.93, 1.0]`, Porsche Taycan ratio), exposed `evFrontFd` for multi-motor pure EVs (`parts[1].k` per-axle ratio), exposed `evMaker` regen calibration selector in `src/shell.html`, and added independent dual-rear EV torque-vectoring yaw assist (`evRearTorqueVector`, `v.dualRearTV`).
- Made power-split geometry (`psRho`, `psK2`, `psBusV`) configurable per build (defaulting to Prius `30/78`, `65/17`, `600 V`), added 48V MHEV (P0/P1, no pure-EV drive), P3 (post-gearbox), and P4 (electric-axle AWD) hybrid topologies in `src/js/hybrid.js`, and modelled P2 K0 clutch engagement slip heat (`k0SlipW`, `k0SlipJ`, `k0Temp`) during ICE crank-to-sync in `src/js/hybrid-bench.js`.
- Added `tests/test273.mjs` covering cold pack derating, passive-air vs liquid heating, inverter & MG1 thermal nodes, 2-speed EV shift, `evMaker`/`evFrontFd`/dual-rear TV, configurable power-split, MHEV/P3/P4 builds, P2 K0 slip heat, and stock EV/hybrid preset health.

### ICE knock sensitivity, mechanical/turbo limits, and nitrous accounting (build 451)

- Wired coolant-coupled wall temperature (`wallTempK = 360 + clamp(coolant, 50, 140)`, anchored at 450 K at 90 °C; Heywood §12.4), cooled EGR charge dilution (`egrRate`), and bore-scaled SI flame-travel burn duration (`siBurnDeg = 50 * (bore / 82.55)^0.35`, ASTM CFR 3.25-in reference; Heywood §9.3) into `endGasTraceAt()` (`src/js/engine-physics.js`) and `wallTrace()` (`src/js/gas-dynamics.js`), with coolant/nitrous keys added to `_knockCache` and isolated in build-time tables.
- Added live inertial wear in `stepWear()` above `PISTON_SPEED_LIMIT` (25 m/s, Heywood §2.2) and rotary apex-seal sliding speed `APEX_SPEED_LIMIT` (36 m/s, Yamamoto/Mazda), and unified `ROD_RATIO = 3.2` (`ROD_STROKE = 1.6`) across `gas-dynamics.js` and `engine-physics.js`.
- Added centrifugal compressor surge-line detection (`compSurgeFlowFrac` / `isCompSurge`, Watson & Janota ch. 3) and shaft overspeed tracking (`TIP_LIMIT = 520 m/s`) in `advanceShaft()` / `stepBoost()` / `stepWear()`, added standstill/low-speed intercooler face velocity (`IC_FACE_V_IDLE = 2.0 m/s`, `icFaceVel()`) while keeping nominal `IC_FACE_V = 11 m/s` on dyno sweeps, and updated stale `previewTurbo()` shaft-inertia text in `src/js/parts.js`.
- Accounted for active nitrous fuel enrichment (`nitrousFuelKgS()`) in `meteredFuelKgS()` and `computeEmissions()`, and added nitrous cylinder heat release and exhaust temperature rise to `endGasTraceAt()`, `ciPortedPmax()`, and `exhaustGasT()`.
- Added homogeneous SI flammability misfire roll-off (`mixtureMisfireFrac()`, `lambda < 0.72` or `lambda > 1.20`; Heywood §9.4.3) in `sparkMixture()` and wired it into `obdMisfire()` (`src/js/obd.js`) so extreme lean/rich mixtures flag `P0300`.
- Added `tests/test272.mjs` covering all five areas.

### Driving sim tyre/brake/converter parity and lap aids integration (build 450)

- Added per-wheel tread temperature (`s.tyreT`), wear (`s.tyreW`), smoke intensity (`s.smoke`), wet grip scaling (`car.wet`), and lateral camber grip loss (`latCamberF`, Milliken & Milliken RCVD ch. 2) to `driveTyre` and `stepCar` (`src/js/drive-model.js`), initialized warm and dry by default to preserve existing dry-test baselines.
- Wired per-wheel rotor temperature (`s.brakeT`) and thermal fade (Limpert ch. 3), knee-point proportioning valve (`brakeValveRear`, Limpert ch. 7 / UN ECE R13-H) when `abs === false`, and reverse gear (`s.gear === -1`) into `stepCar`.
- Modelled hydrodynamic automatic torque converter slip and torque multiplication below stall (`GEARBOX.auto.stall` / `.mult`, Bosch Automotive Handbook; Gillespie ch. 2) in `stepCar` instead of stepping automatics as a dry clutch.
- Wired `vehicle.aids.abs` (knee-point proportioning when off), `tc`, `esp`, and `centreCoupling(vehicle)` (`awdTractionCap`, Milliken & Milliken RCVD ch. 18) into `simulateLapCore` (`src/js/racing-line-lap.js`) and `simulateAccelRun` (`src/js/vehicle-accel.js`), added bicycle-model slip-angle understeer/oversteer (`Kus * ay`) to the lap steering trace, and added optional `wet` grip scaling to `simulateBraking`.

### Wheel-lift load conservation, solid-axle roll, aero ceiling, and eco-run fixes (build 449)

- Clamped per-wheel and per-axle normal loads to `[0, N]` on wheel lift in `axleLatCap` (`src/js/tyres-brakes-driveline.js`), `simulateBraking`, and `simulateAccelRun` (`src/js/vehicle-accel.js`) so stoppies, wheelies, and inside-wheel lift conserve total vertical load instead of creating phantom normal force above `Wtot`.
- Kept solid-axle roll center height at `min(rTire, cg * 0.75)` (`src/js/vehicle-accel.js`, Milliken & Milliken RCVD ch. 17) so low-CG solid-axle builds retain a positive roll moment arm and non-zero roll gradient while stock-height solid-axle cars keep `rc = rTire`.
- Bounded cornering speed ceilings in `simulateLapCore` (`src/js/racing-line-lap.js`) and `ecoMinTime` (`src/js/eco-run.js`) by the four tyres' ETRTO load rating `Nmax`, preventing extreme-downforce featherweight builds from jumping to `VMAX` in corners while straights remain unaffected.
- Updated `ecoFuelRule`, `ecoFuelKg`, `ecoCostTable`, and `ecoDP` (`src/js/eco-run.js`) to compute reflected engine rotational inertia `meff` from the active gear rather than 1st gear at all speeds, and updated `ecoMinTime` braking to include aero downforce (`N/m`) and `TYRE_MU_X` without applying straight-line `dCorner` differential scrub.
- Added `tests/test269.mjs` covering all four fixes.

### Race wet/mandatory-stop strategy and EV/hybrid challenge physics (build 448)

- Passed actual starting wetness (`cfg.weather`) and rain compound into `racePractice()` (`src/js/race.js`) so wet/damp pit strategy computes tyre life and lap times on wet asphalt rather than dry `w = 0`.
- Included `cfg.minStops` in `racePlan()` (`sMin = Math.max(sFuel, sTyre, sMand)`) so AI cars schedule mandatory stops instead of taking +30 s penalties, and added opportunistic VSC pit stops in `raceCross()` when inside the planned pit window.
- Kept a reduced aerodynamic slipstream/dirty-air wake active alongside `RACE.spray` in wet weather (`w > 0.2`), and floored ICE race fuel burn at `M.idleGs` (matching `COMBUSTION.fuelRate`) so slow traffic does not drop fuel burn to zero.
- Filtered out `init: 'kick'` plans for clutchless EVs (`car.ev`) in `driftPlans()` and stopped `driftDriver()` from sending `clutch: 1` for EVs (`src/js/drift-run.js`).
- Extended `mooseCoastPedals()` to neutralize regen for P2 hybrids (`car.el != null`) as well as EVs/power-split/series, and preserved the sign of `s.rollV` relative to tipping direction (`-tip.side * s.rollV`) on 2-wheel lift onset (`src/js/moose-run.js`).
- Added a 2-wheel-lift rigid-body tip-over check (`ROLLOVER`, NHTSA SSF) to `skidRun()` (`src/js/skidpad-run.js`) so high-CG vehicles cannot hold steady-state lateral g above their Static Stability Factor.
- Added `tests/test270.mjs` covering all of the above.

### Supercharger adiabatic efficiency and diesel/ported peak cylinder pressure (build 447)

- Added blower-type adiabatic efficiency `scAdiabaticEff(scType, pr, rpmFrac)` (`src/js/engine-constants-boost.js`) for Roots (Heywood §6.8.2 Eq. 6.36 backflow law with clearance roll-off above PR 2.0), twin-screw (internal-compression peak around PR 2.0), and centrifugal (speed- and PR-dependent radial wheel map), wired into `deriveCharge()` (`src/js/engine-build.js`) and `compOutletT()` (`src/js/engine-view.js`) so superchargers no longer fall back to the turbo wheel map.
- Added an off-boost supercharger bypass parasitic drag floor (`SC_BYPASS_FRAC = 0.15`, Eaton TVS bypass measurements) in `pumpFrictionMEP()` (`src/js/engine-physics.js`) so belt-driven blowers keep positive parasitic drag when `map <= 1.0`.
- Added closed-cycle peak cylinder pressure `ciPortedPmax(rpm, map, adv)` (`src/js/engine-physics.js`) using Dual / Limited-Pressure polytropic compression and constant-volume burn rise for CI diesels (`PMAX_LIMIT_CI = 200` bar) and ported SI engines (2-stroke and rotary, `PMAX_LIMIT_SI = 140` bar), replacing the `pMax: 0` stub in `cylTraceAt()`.
- Added `tests/test268.mjs` covering supercharger adiabatic efficiency, off-boost drag, stock and extreme diesel `pMax` diagnostics/wear, and ported engine `pMax`.

### EV and hybrid thermal, regen, and P2 cranking parity (build 446)

- Added `packChargePower` (`src/js/electric.js`) to cap regenerative charging by cell upper voltage (`vMax`) and temperature-derated charge C-rate, and updated `packDraw` / `packDrawClamped` to reject/clamp charging past `vMax`; wired `packChargePower` into `evRegenTable` (`src/js/electric-car.js`) and `hybRegenTable` (`src/js/hybrid.js`), and integrated live SOC across the lap in `evLapHeat`.
- Added pack thermal tracking (`state.tB`) with live hot-pack derating and negative regen torque testing on the EV LIVE bench (`src/js/electric-ui.js`).
- Fixed the P2 hybrid full-throttle engine-start cranking deadlock and wired live motor/pack thermal derating into the hybrid bench (`src/js/hybrid-bench.js`).
- Added hybrid lap (`hybLapHeat` in `src/js/hybrid.js`) and race (`hybRaceHeatStep` in `src/js/hybrid-race.js`) motor and pack thermal stepping and derating under sustained high-C draw.
- Distinguished aluminium vs. copper rotor cage resistivity and mass in induction motors, added magnet eddy-current loss to NdFeB `rotorIronLoss` (`src/js/electric.js`), and applied 97% bidirectional DC-DC boost converter efficiency (`psBoostEta`, ORNL/TM-2010/253) when boosting pack voltage in power-split hybrids (`src/js/power-split.js`, `src/js/hybrid.js`).
- Added `tests/test271.mjs` covering regen tapering, EV/hybrid bench thermal and regen, P2 cranking, hybrid lap/race thermal derating, and IM/PM/power-split refinements.

### EV and hybrid NaN guards and race pack-overload fix (build 445)

- Guarded PM motors whose rotor bridge leakage exceeds magnet flux (`Am * Br <= leak`, e.g. small rotor with 12-pole Ferrite) in `magnetCircuit`, `statorFrom`, `dqSetup`, `dqBinv`, `dqSolve`, `tMagOf`, and `motorBaseW` (`src/js/electric.js`), keeping zero-flux builds finite (zero torque, finite geometry and losses) without moving healthy presets.
- Floored induction-motor saturation `imSat` at `0.15` (`src/js/electric.js`) so extreme electric loading cannot invert torque or divide by zero in `imCurrents`, and guarded zero-power motors (`Imax <= ImR` or zero-flux PM) in `scoreMotor`, `motorContinuousKW`, `motorOperatingPoint` (`src/js/electric-ui.js`), and `evRaceFFNow` (`src/js/electric-race.js`).
- Added `packDrawClamped` (`src/js/electric.js`) and wired it into `evRaceModel`, `evRaceHeatStep` (`src/js/electric-race.js`), `evLapHeat` (`src/js/electric-car.js`), `evCycle` (`src/js/electric-cycle.js`), and `stepElectric` (`src/js/electric-ui.js`) so pack-power overload clamps to the max-power current instead of falling back to `heat = 0` (fixing EV race pack cooling and free-energy recharge on overload).
- Guarded `packBuild` (`kWh <= 0` or `series <= 0`), `hybMachineFrom` (`T2 <= 0` and capped `stack`/`amps` iterations in `src/js/power-split.js`), `hybridBuild` (`Pr + Pf <= 0` in `src/js/hybrid.js`), and the hybrid BSFC map (`best.b === Infinity` and dynamic torque Y-axis step in `src/js/hybrid-views.js`); merged the duplicate `unsure` key in the Porsche 918 Spyder preset (`src/js/electric-presets.js`).
- Added `tests/test264.mjs` covering all guards, pack-overload race/lap/cycle heat accounting, and healthy EV/hybrid presets.

### Race and championship critical bug fixes (build 444)

- Fixed factory `'p:<idx>'` team cars being silently dropped from championship grids in `champNewSeason()` (`src/js/championship.js`), and assigned a valid `classTag` to player team entries so they appear in single- and multi-class standings.
- Fixed championship economy prize payout in `champApplyRaceToSeason()` (`src/js/championship.js`) to award `CHAMP.prize` only for the player's team entrant(s) rather than every finisher on the grid (~51.5k credits/round).
- Guarded timed races with `cfg.laps === 0` and `durationSec > 0` in `raceInit()`, `racePlan()`, `raceRecord()`, `raceStepOnce()`, and `raceCross()` (`src/js/race.js`) so recording buffers and lap/cutoff estimates remain finite and positive instead of creating a zero-length `Float32Array(NaN)`.
- Fixed blue-flag ignore penalties (`src/js/race.js`) to check the lapping car's forward gap (`by._ahead === c && by._gap < RACE.follow * 2`) rather than the lapped car's forward gap, and reset `R.mistakeN = 0` when VSC triggers so subsequent mistakes do not immediately re-trigger VSC on every incident.
- Updated `raceStandings()` (`src/js/race-tab.js`) to sort finished cars and compute gaps using penalty-adjusted `finishT` (matching `raceResults()` and the finish banner), preserved `0°C` air temperature in `raceConfig()`/`drawRace()`, and guarded `TRACKS[R.cfg.track]` lookups against missing circuit packs.
- Added `tests/test267.mjs` covering all six fixes.

### Vehicle, suspension, GPX, and audio crash/NaN guards (build 443)

- Clamped `vehicle.fWt` after ballast to `[0.15, 0.85]` and floored `brakeValveRear` and `simulateBraking` axle brake forces at `>= 0` (`src/js/vehicle-accel.js`), preventing extreme front ballast from producing negative rear brake force or cooling rear rotors below ambient. Removed the `vRedline` fallback when drag exceeds drive force at every speed (reporting `0` instead), and returned `timedOut: v > 0.15` from `simulateBraking` when hitting the 25 s cap.
- Added div-by-zero and sign guards in `driveSineDwell` (`1 + Kus*v^2 >= 0.1`), `stepCar` (`dt <= 0`), `vcdDrawAids` (`xm <= 0`), `fitGearbox` (`< 3` gears), `hybridCycle` (`km === 0` / `tT === 0`), and `gwNice` / `drawGearForce` (`fMax <= 0`).
- Guarded zero-damping resonance (`cb = cr = 0`) in `scFreq` and capped `yMax` in `drawSuspFreq` (`src/js/susp-window.js`) so the tick loop cannot hang on `Infinity` or `NaN`.
- Replaced unbounded `while (dh > Math.PI)` / `while (da > Math.PI)` angle-wrapping loops in `src/js/drift-run.js` and `src/js/skidpad-run.js` with finite-checked modular wrapping.
- Hardened GPX track import (`src/js/tracks-gpx.js`): `parseGPX` now accepts `lon`-before-`lat` and single quotes, validates finite lat/lon bounds, and interpolates missing `<ele>` tags; `gpxToTrack` rejects stationary/short traces, smooths elevation, caps resampled output at `4000` points, and replaces spread `Math.min/max` calls with loops; `catmullClosed` bounds `k < cum.length - 2`.
- Guarded WebAudio `setTargetAtTime` calls (`setParam`), `soundDrive` (non-finite AFR/RPM/MAP and `e.redline`), `motorTorqueSplit` (`Tpk <= 0`), `motorSoundState`, and worklet `Gas.c`/`Gas.dyn`/`Gas.rate` (`E <= 0`, `T <= 0`) in `src/js/sound.js`.
- Added regression test `tests/test266.mjs`.

### ICE NaN guards, live-state isolation, and cache/reset fixes (build 442)

- Floored net dyno `torque`/`powerKW`/`powerHP` at `>= 0` after subtracting `electricalDragTorque(rpm)` in `calcAtRpm()` (`src/js/engine-physics.js`) and guarded `peakTQ === 0` / `peakHP === 0` in `scoreEngine()` (`src/js/share-scoring.js`), fixing negative dyno torque and `NaN` scores on small engines with heavy alternators.
- Isolated `buildKnockLimit()` (`src/js/engine-constants-boost.js`) and `peakCylLoads()` (`src/js/engine-physics.js`) by saving and restoring `state.iat`, `state.afr`, and `state.nitrousActive` at nominal build conditions so live bench state no longer leaks into `knockLimTable`, `peakPmax`, `peakPreIgn`, or Designer previews.
- Floored `m`, `pc`, `T`, and `Tu` strictly `> 0` before `Math.pow(..., 0.8)` / `Math.pow(..., -0.55)` in `intakeFill()`, `wallTrace()` (`src/js/gas-dynamics.js`), and `endGasTraceAt()` (`src/js/engine-physics.js`).
- Enforced `compExd_mm >= 30` when non-zero (`src/js/engine-build.js`, `src/js/engine-constants-boost.js`) and clamped the air-filter/carb pressure-drop multiplier to `>= 0.05` in `computeVE()` (`src/js/engine-physics.js`).
- Added PI anti-windup clamping on `o2Loop.int` and reset `o2Loop` on open-loop transitions and `obdReset()` (`src/js/obd.js`); refreshed `peakPmax`/`peakPreIgn` in `rederiveBreathing()` (`src/js/parts.js`); invalidated hidden preset overrides `edSpringRpm`/`edRadHp` when displacement, redline, or boost are edited (`src/js/engine-build.js`).
- Fixed `drawCompMap` cache key to use `buildRev` instead of coercing `e.score` to `"[object Object]"` (`src/js/engine-view.js`); fixed LIVE `RESET` to restore `engine.stoichAFR`, refill nitrous, clear `#btnNitrous`, and reset EV `state.soc`/`state.mT` (`src/js/controls-boot.js`); flashed `Invalid or corrupted share link` on `#b=` decode failure (`src/js/share-scoring.js`).
- Added regression test `tests/test265.mjs`.

### High-CR and boost limits: peak cylinder pressure, pre-ignition, crevice loss, and ECU boost-cut diagnostics (build 441)

- Raised `ENGINE_TYPE.petrol4.crMax` from `14` to `18` (`src/js/fuels-engine-types.js`) and synced `#edCR` and `#edRedline` HTML `min`/`max` bounds to the active engine type in `syncDesignEnable()` (`src/js/engine-build.js`), removing the silent clamp at 14:1 that froze power on high-CR petrol builds like a turbocharged Ferrari 812 (13.6:1 stock).
- Derived peak cylinder pressure (`pMax`, bar) and compression-only pre-ignition (`Ipre`, Livengood–Wu integral accumulated before spark) directly from the existing closed-cycle end-gas trace (`endGasTraceAt` in `src/js/engine-physics.js`; `wallTrace` in `src/js/gas-dynamics.js`). Modern turbo DI petrols sit under the 140 bar structural ceiling (`PMAX_LIMIT_SI`, Bosch Automotive Handbook / Heywood: Ferrari 812 NA 77.8 bar, 992 Turbo S 114.9 bar, Audi RS3 8V 139.8 bar), while a 15:1 turbocharged Ferrari 812 reaches 148–163+ bar, drops design reliability (`src/js/share-scoring.js`), flags `PEAK CYLINDER PRESSURE`, and takes live `OVER-PRESSURE` wear in `stepWear()` even on knock-proof E85. Pre-ignition (`Ipre >= 1.0`) flags `PRE-IGNITION`, penalises reliability, and triggers rapid `PRE-IGNITION` wear that spark retard cannot cure.
- Added high-CR top-land crevice trapping (`creviceEta`, Heywood §6.4 / Namazian & Heywood SAE 820088, anchored at `COMB_INEFF_SI = 0.035` at CR 10:1) to `sparkGrossImep()`, rolling SI brake efficiency over at extreme compression alongside Woschni wall heat and ring gas-load friction.
- Surfaced active ECU knock boost cuts (`knockBoostCutInfo()` / `knockLimTable`), peak cylinder pressure, and pre-ignition in `diagnoseEngine()` (`src/js/dyno-ui.js`) and the Engine Designer limits/warnings (`src/js/engine-designer.js`).
- Added `tests/test263.mjs` covering CR UI bounds, peak pressure diagnostics/wear on E85, pre-ignition, ECU boost-cut reporting, crevice loss ordering, and zero false positives on stock presets.

### AWD centre-differential modes, handbrake centre-clutch disconnect, and pre-run TC/ESP toggles (build 440)

- Added real factory AWD centre-diff specs in `CENTRE_DIFF` (`src/js/tyres-brakes-driveline.js`): Subaru Impreza WRX STI DCCD (`35:65` planetary + clutch), Mitsubishi Lancer Evo IX ACD (`50:50` + hydraulic clutch), Toyota GR Yaris GR-FOUR (`40:60` + clutch), and Lamborghini Huracán LP610-4 (`30:70` Haldex V), plus selectable **AWD DIFF** modes (`AUTO`, `SPORT 30:70`, `OPEN 40:60`, `LOCK 50:50`) via `centreCoupling`.
- Opened electronic AWD centre clutches on `u.handbrake` in `stepCar` (`src/js/drive-model.js`), matching real-world STI DCCD / Evo ACD / GR-FOUR / Focus RS behaviour, and held RWD/AWD handbrake initiation in `driftDriver` until body slip reaches 72% of target once per corner. Subaru Impreza WRX STI, Mitsubishi Evo IX, GR Yaris, Focus RS, Nissan GT-R (R35), and Lamborghini Huracán all now `CLEAR` the S-route powerslide while viscous AWD (993 Turbo) remains `NO_SLIDE`.
- Added synced pre-run **TC**, **ESP**, and **AWD DIFF** selectors to all three Drive setup panels (`Track`, `Race`, `Challenges`) in `src/shell.html`, `src/js/controls-boot.js`, `src/js/chal-view.js`, and `src/js/vehicle-spec.js`. Powerslide defaults TC/ESP to `OFF` and respects explicit `ON` overrides.
- Updated `tests/test231.mjs`, `src/html/guide.html`, and `README.md`.

### Active powerslide driver, corner anticipation, mid-S acceleration, and composite drift scoring (build 439)

- Upgraded `driftDriver` (`src/js/drift-run.js`) to a coupled active drift controller (Hindiyeh 2013; Velenis AVEC 2010): velocity-vector path tracking and proportional countersteer on $(\beta - \beta_{\text{des}})$ with yaw-rate damping using full steering lock, freeing throttle to sustain rear saturation and corner speed instead of cutting out mid-bend.
- Added pre-corner anticipation (~0.35 s before each bend), corner-exit β tapering, and a live mid-S transition that unwinds corner 1's slip with active countersteer and then accelerates back to entry pace across the 34 m mid-straight (replacing the old 10% throttle cap). Kept the S-course geometry (`R = 20 m`, `DRIFT_MID = 34 m`, `±12 m`).
- Expanded searched entry speeds to 36–65 km/h (`DRIFT_ENTRY_OPTS` 35–70 km/h) and target angles to 11.5–23°; replaced "first CLEAR wins" with a composite drift score (`mean corner speed × sin(mean sustained β) × 10`, discounted for >48° near-spin spikes) in `driftBest`, `chal-view.js`, and `RANK CARS` (`run-challenges.js`).
- On the BMW M2 Competition, entry speed rose from 32 to ~47–50 km/h, mean corner speed from ~45 to ~52 km/h, mid-straight throttle from 0.04 to ~0.47, and sustained angles to ~42–46° across both bends.
- Updated `tests/test219.mjs` and `tests/test231.mjs` (including clicking `#btnChalSolve` for the Challenges setup view), `src/html/guide.html`, and `README.md`.

### Hybrid live slice-stacked cars, critically damped Follow/Chase cameras, and curb-aligned Mode B tiles (build 438)

- Upgraded `src/js/car-stacks.js` to a hybrid renderer: continuous floating-point live slice stacking at close/mid zoom (`cam.scale >= 5.5`) for 0° angular stepping, pre-dilated single 1px outer silhouette, and continuous Z-interleaved Ackermann front-wheel steering, plus a lazy 64-heading 1-blit atlas at far overview zoom (with a zero-`getImageData` Canvas 2D fallback for `file://`). Kept all 32 existing sprite-stacked cars synced.
- Upgraded `src/js/track-scene-v2.js` with critically damped springs for both Chase (`sceneChaseV2`, delegated from `sceneChase`) and locked north-up Follow (`sceneFollow`) cameras.
- Exposed `CHASE` / `FOLLOW` / `OVERVIEW` camera mode selectors (`#trackCamMode`, `#raceCamMode`) in Test Track and Race, synced with the `MAP` button.
- Aligned Mode B world tiles with variable-width track ribbons and physics kerb zones (`KERB_W = 0.8 m` outside the asphalt edge, forwarded via `sceneBind`).

### Gas engine sound fixes, physics detail and faster calibration (build 437)

- **Fixed high-RPM misfires in the GAS sound model** (`src/js/sound.js`): the 3° spark trigger window was smaller than a crank step above 5,000 rpm at `simHz = 10 kHz`, dropping ~50% of firings at 10,000 rpm. Scaling the window with `rpm * 6 * dt` restores 100/100 firings at 12,000 rpm across four-strokes, two-strokes and rotaries.
- **Rebalanced `GasChannel` and low-RPM levelling**: replaced the zero-mean ring-modulated noise + unnormalised `sampleRate` derivative with a sample-rate-invariant mix of tonal exhaust pressure (`ac`), modest turbulent noise (`18%`), and a 400 Hz-normalised derivative (`35%`), preserving low-end rumble (44.1/48 kHz RMS ratio `0.989`). Scaled the AGC release to at least two firing periods (min 60 ms) to stop intra-cycle pumping at idle.
- **Added real build geometry, fresh-charge reversion and hot exhaust delays**: `Gas` now tracks fresh-charge fraction for natural cam-overlap reversion and idle lope (Heywood §9.4), uses real exhaust valve diameter/count, fuel `stoich`/`LHV`, VVT `camAdv`, turbine collector restriction, hot exhaust sound speed (~528 m/s vs 343 m/s), and `exhSigma` unequal-length primary spread.
- **Cut calibration mute and CPU overhead**: `calibrateGas` now steps all six speeds in a single `OfflineAudioContext` with caching (0.1 ms on hit), caches the worklet Blob URL, keeps playing during recalibration, checks build identity instead of per-frame `JSON.stringify`, and strips dead `Math.cbrt` and 2D `py` math from the 40 kHz fluid loop.
- **Updated `tests/test84.mjs`** to cover high-RPM ignition, overlap fresh-charge reversion, hot exhaust speed / UEL primary spread, `GasChannel` sample-rate invariance and calibration caching.

### Drive landing pages, Track conditions, and ECU removal from Drive (build 436)

- **Removed the ECU laptop from Drive tabs.** `ecuWants()` now restricts `#ecuComputer` and `#btnEcu` to `LIVE` and `DYNO` (`src/js/ecu-computer.js`), removing the non-functional ECU panel from `TRACK`, `RACE`, `CHAMP`, and `CHALLENGES`.
- **Added landing pages with live previews to all four Drive sub-tabs:**
  - **TRACK** opens on `#trackSetup` with an overview map preview (showing live weather), circuit/condition selectors, and `START LAP` instead of immediately running the car; `CHANGE TRACK` returns to setup.
  - **RACE** draws a live overview map preview of the selected circuit and weather during setup instead of blank text.
  - **CHAMP** renders `drawChamp()` in the main loop, previewing the selected series' opening circuit and calendar (or the active season's next round).
  - **CHALLENGES** opens in setup with a route map preview for road challenges (`buildRoad`) and a top-down course layout preview for closed-course tests (moose, powerslide, skid pad, spiral, figure 8); `START CHALLENGE` solves and `CHANGE CHALLENGE` returns to setup.
- **Added Track conditions to TRACK** (`WEATHER`: Dry / Damp / Wet, `AIR °C`: 5–35 °C, `TYRES`: Own / Inters / Full Wet), reusing Race's wet-grip and hydroplaning physics (`raceWetKeep` + `raceCompound` + `withRaceTrim`) and ideal-gas air density + brake ambient temperature in `simulateLapCore`. Default dry 22 °C laps are unchanged (Riverside GP dry 68.83 s → damp 72.00 s → wet 81.23 s; wet Monza GT3/Z06 slicks 193.51 s → full wets 155.29 s; 5 °C vs 35 °C peak front brakes 273.5 °C vs 307.5 °C).
- Updated `tests/test74.mjs` and `tests/test75.mjs` for the Track landing page, and added `tests/test262.mjs`.

### Fourteen more sprite-stacked cars (Batches 2 & 3 complete + Huracan, build 435)

- **Added 14 verified sprite-stacked car strips** (`assets/cars/stacks/*.png` + `*.check.png`, synced to `CAR_STACKS`
  in `src/js/car-stacks.js`), bringing the total to **32 / 100** (Batches 1–3 complete):
  - Batch 2 complete (3 new): Audi RS3 Sportback (8V, 2017), Chevrolet Corvette (C6, LS3, 2008), Chevrolet Corvette Z06
    (C6, 2006).
  - Batch 3 complete (10 new): Dodge Challenger SRT Hellcat (2015), Ferrari F355 Berlinetta (1994), Lamborghini Diablo
    VT (1993), McLaren F1 (1994), Porsche 911 Turbo (993, 1995), Ferrari Enzo (2002), Porsche Carrera GT (2004), Ford GT
    (2005), Lamborghini Murciélago LP640 (2006), Ferrari 458 Italia (2010).
  - Batch 4 started (1 new): Lamborghini Huracán LP610-4 (2014).
- Updated `assets/cars/stacks/prompts.json` status (`32 sliced, 68 pending`). Remaining 68 cars continue on the fallback
  renderer until sliced.

### 3D-to-8-bit preview on the parts designer (build 434)

- **Added a live `280 × 156` Z-buffered 3D-to-8-bit preview to the Parts Designer** (`src/js/parts-art-3d.js`, reusing `Pix3D` from `src/js/engine-art-3d.js` with `prismX`, `helixY`, `gearZ`, `plinth` and partial-arc `cylinder` helpers). All 13 ready part types (exhaust, intake manifold, air filter, camshaft, intercooler air/water-to-air, cylinder head, turbocharger, rear/front wings, clutch-plate LSD, brake balance & rotor/caliper, front/rear tyre pressure, and springs/bars/dampers) build directly from their editor dimensions in millimetres, with exhaust, intake and camshaft matching the active engine's cylinder/bank count.
- **Added one shared `#partPreview3d` canvas and `#partViewBar`** in `#partsPanel` (`3/4`, `FRONT`, `SIDE`, `TOP`, `X-RAY` cutaway, suspension `FRONT`/`REAR AXLE` toggle, plus horizontal drag-to-orbit), stepped at ~24 fps only while the `PARTS` tab is open. No physics numbers changed.
- **Added `tests/test261.mjs`** covering all 13 part kinds in normal and `X-RAY` mode, the 4 camera views, live dimension updates, suspension axle toggling and phone-width layout.

### Real-engine 3D-to-8-bit preview on the engine designer (build 433)

- **Replaced the flat `150 × 78` schematic sprite with a `280 × 156` Z-buffered 3D-to-8-bit renderer** (`src/js/engine-art-3d.js`, wired through `src/js/sprites.js` and `src/js/electric-ui.js`). Every layout (inline, V, boxer, rotary, electric drive) is built in real millimetres from bore, stroke, cylinder/rotor count and motor dimensions under one camera, so pulleys, cam sprockets, belts, flywheel, manifold-mounted turbos, crossflow/in-valley induction and headers foreshorten consistently with cel-shading, Bayer dithering and 1 px outlines.
- **Added interactive angle and cutaway controls** (`3/4 EXH`, `3/4 INT`, `FRONT`, `SIDE`, `X-RAY`, plus horizontal drag-to-orbit on `#enginePreview`), throttled live motion to ~24 fps and kept the same `PixBuf` interface for saved garage thumbnails. No physics numbers changed.
- **Updated `tests/test64.mjs`** to measure the I4 vs I6 pixel span across the shaded sprite instead of one flat hex on row 55, and added `tests/test260.mjs` for camera views, `X-RAY`, EV motor coverage and phone-width layout.

### Fourteen more sprite-stacked cars (Batch 1 complete + 6 from Batch 2, build 432)

- **Added 14 verified sprite-stacked car strips** (`assets/cars/stacks/*.png` + `*.check.png`, synced to `CAR_STACKS`
  in `src/js/car-stacks.js`), bringing the total to **18 / 100**:
  - Batch 1 complete (8 new): Suzuki Alto Works (HA36S, 2015), Toyota Aygo 1.0 (2014), Fiat 500 TwinAir 85 (2011),
    Ford Fiesta 1.0 EcoBoost 125 (2013), VW Golf GTI (Mk7, 2013), Honda Civic Type R (FK8, 2017), Mazda MX-5 1.6 (NA,
    1989), Toyota Corolla Levin GT-APEX (AE86).
  - Batch 2 partial (6 new): BMW M3 (E46, 2000), Toyota Supra RZ (A80, 1993), Nissan Skyline GT-R V-spec (R34, 1999),
    Subaru Impreza WRX STI (GD, 2004), Mitsubishi Lancer Evolution IX (2006), Ford Mustang GT (2018).
- **Fixed `tools/generate-stack-prompts.mjs`** fallback for cars with partial `CAR_DIMS` entries so `prompts.json`
  status tracking (`18 sliced, 82 pending`) runs cleanly. Remaining 82 cars stay on the fallback renderer until sliced.

### Sprite-stacked cars and Mode B tiled track renderer (build 431)

- **Sprite-stacked 3D cars (`src/js/car-stacks.js`).** Loads pre-sliced horizontal strip PNGs from `assets/cars/stacks/`
  and lazily bakes a 64-heading + 3-steer-pose (`-28° / 0° / +28°`) atlas (24-car LRU cap), with a pure Canvas 2D
  fallback baker so `file://` opens without canvas-taint errors. Ships the first four sliced cars (`Toyota GR Yaris
  (2020)`, `Honda S2000 (AP1, 2000)`, `Porsche 911 GT3 (991.2, 2017)`, `Ferrari F40 (1987)`) plus the batch slicing
  pipeline (`tools/generate-stack-prompts.mjs`, `tools/slice-cars.mjs`, `assets/cars/stacks/prompts.json`); unsheeted
  and custom cars fall back seamlessly to legacy `drawCar`.
- **Mode B tiled track renderer and 3D props (`src/js/track-scene-v2.js`).** Caches 160 m × 160 m world tiles at
  4 px/m (24-tile LRU cap), places depth-sorted 3D voxel-stacked trees, tire walls, grandstands, pit buildings and a
  start/finish gantry, batches tire smoke and wet spray particles, supports day/sunset/night lighting with twin
  headlamp beams and brake/taillight washes, and adds a locked north-up follow camera (`sceneFollow`).
- **Wired through `_sceneBridge` in `src/js/track-scene.js`** and updated `src/js/track-view.js` and `src/js/race-tab.js`
  to pass car preset names, proportional braking and steering angle. Remaining ~96 cars stay on the fallback renderer
  until sliced in subsequent batches.

### The ECU's closed fuel loop, the catalyst's oxygen storage and the Bosch lambda sensors (build 430)

- **The live bench now runs a closed loop.** The ECU reads its sensor late (one engine cycle, then the gas to the
  sensor, then the element) and corrects. With a narrowband sensor it jumps and ramps its trim, so lambda swings about 1
  and the voltage flips between ~100 and ~900 mV, as on a real car: 4A-GE at part load, lambda 0.993-1.013 at 2.5 Hz;
  idle about 2 Hz. With a wideband sensor a PI settles on the map's target with no swing. Before, the tile sat at 450 mV.
- **The catalyst stores oxygen** (ceria, five slices along the brick, Brandt, Wang & Grizzle 2000). Under the swing,
  cruise CO is +7% over a steady lambda 1, HC and NOx within 1%; without the store it was 4-5x.
- **Narrowband: Bosch LSF 4.2.** Its voltage lags 150 ms falling and 76 ms rising, from the sheet's switching times
  (600-300 mV < 125 ms, 300-600 mV < 60 ms; Bosch sensors catalogue 2022). The model gives 52 mV at lambda 1.10 (sheet
  50 +/- 30).
- **Wideband: Bosch LSU 4.9.** The tile shows lambda and the pump current in mA, from the sheet's Ip table, and reads
  HEATING for the first 11.25 s, the sheet's heater ramp (8.5 to 13 V at most 0.4 V/s).
- **Nothing else moves:** the loop and the store run on the live bench only. The fingerprint is identical to main.
- **Left open:** the narrowband reads 895 mV at lambda 0.97 against the sheet's 800 +/- 55 (a real electrode is not at
  full equilibrium rich; not tuned). Its slower fall makes the loop run ~0.3% lean, which real ECUs offset with a rich
  bias; there is no published value, so none is added. The trim's 1% jump and 5%/s ramp, the pipe volume, the exhaust
  temperature ratio and the store's ~0.42 g O2 per litre are probable values, marked in the code. The LSU 4.9's
  response time is not on its sheet (100 ms used). P0171/P0172 still judge the steady mixture, not the trim.
  test207's wideband runs now last 12 s, past the heater's ready time.

### Water-to-air intercoolers, the model (build 429)

- An intercooler part can now be **cooled by a coolant loop** (PARTS, INTERCOOLER: COOLED BY, or START FROM WATER-TO-AIR):
  the core, a pump's flow, the coolant in the loop and a front radiator's face and depth.
- The core's charge side is the air-to-air core's (Manglik & Bergles offset-strip fins); its coolant side plain tubes,
  laminar Nu 7.54 (Shah & London) or Gnielinski. The radiator's air side is the air-to-air core's louvred fins (Chang &
  Wang). Each exchanger's effectiveness from its NTU (cross-flow, both unmixed, Kays & London). Coolant: 50% glycol
  (ASHRAE, probable); tube sizes and the metal's share probable.
- Settled, the loop gives back (a/Cc)/(1 + a/b − a/Cw). A dyno pull takes the loop at the air's temperature (its time
  constant is ~40 s); a lap walks it in time (a preparation lap, then the timed one) and scales the drive by the
  charge's density. The starting part on the Focus RS: 0.70 cold, 0.45 settled at the redline flow; on the first circuit
  the loop reaches 35 °C in 20 °C air and takes up to 4% of the drive.
- No preset moves (that is build 7): the fingerprint is identical. Air-to-air cores are unchanged.
- Left open: turbulator inserts in the coolant tubes (a maker's core often has them; plain tubes make pump flow matter
  little); the radiator sees ambient air, not air pre-heated by others in the stack; a supercharger's part-throttle
  bypass; knock follows the dyno's charge temperature, not the soaked one.

### Three more real engines get their own valves (build 428)

`plans/v1-finish.md`, group 1, valves batch 3 of 4 (register `EV_RATIO`). 49 of 93 engines are now sourced.

- **Sources:** Honda's S07B page gives the S07A's valves (intake 24.5 mm; exhaust 20.5, the S07B's 20.0 plus the 0.5 it
  lost). Marked `unsure`: the Radical RPE 1500, on Kibblewhite's stock-size Hayabusa valves (33 / 27.5 mm), taken as its
  head; the F355's F129B, on Supertech's stock-size 355 valves (three intakes 26.5 mm, two exhausts 28.5 mm), which a
  FerrariChat post swaps.
- **All 3 ship** on the owner's rule; none held back.

  | engine | peak hp, rule → own (published) | peak torque Nm |
  |---|---|---|
  | Radical RPE 1500 (SR3 RSX) | 203 → 207 (210), +2.0% | 166 → 167 (179) |
  | Ferrari F129B (F355) | 385 → 386 (375), +0.3% | 350 → 350 (363) |
  | Honda S07A (S660) | 68 → 68 (64), 0% | 102 → 102 (104) |

  Mean error of the 3 against published figures: power 4.1% → 3.5%, torque 4.3% → 4.1%.
- **Fingerprint:** only these three cars move (0–100 at most +0.03 s, the S660), plus lap hashes on 'tech' (the shared
  racing-line cache).
- **test176** now also fails if `ENGINE_VALVES` lists fewer than 49 engines.
- **Left on the ratio** (no usable source found, or sources disagree): Suzuki K6A, F6A; Fiat TwinAir; Honda E07A;
  Nissan KR15DDT; VW 3.0 V6 TDI (stock-size EA897 intakes of 27.5 mm against the workshop manual's 28.7 mm for the
  earlier 3.0 TDI); Audi 2.1 20V; Lamborghini LP400 3.9, Diablo 5.7, Murciélago 6.5, Urus 4.0 TT (one paper, not opened,
  gives the EA824's 33.85 / 28 mm); BMW S70/2; Ferrari Dino 135, F120A, Colombo 4.4, F140B, F140; Porsche Carrera GT
  5.7, 992 Turbo 3.7, Cayenne 4.8 TT, GT4 4.0, 918 4.6. Most exotic heads have no published sizes and no stock-size
  replacement listing; parts sites that might (design911) refuse automated reads.

### The four V8s on their own cams and valves (build 427)

- The LS3 and LS7 run on their makers' cam cards in place of their class's cam (`ENGINE_CAMS`): LS3 204° at 0.050",
  0.551" on a 1.7 rocker, separation 117° (Summit Racing; Engine Tech's catalogue says 116°); LS7 211° at 0.050",
  0.593" on a 1.8 rocker, 121° (GM 12638426). The 0.050" duration is found on the model's own sin² lift law, giving
  274.5° and 283.1° seat to seat. The card travels with the engine like its valves and moves only the engines carrying one.
- The LS3 (55.0/40.4 mm), Coyote (37.7/32 mm) and LT4 (54.1/40.39 mm) take their real valves, held back until now. The
  LT4 becomes a two-valve head, as GM builds it (it ran as four valves a cylinder).
- Peak power against the published figure, before → after: LS3 +7.9 → +22.1%, LS7 +15.6 → +17.0%, Coyote −1.7 →
  +3.7%, LT4 −6.6 → −7.4%; mean 8.0 → 12.6%. Torque: LS3 +5.4 → +2.8%, LS7 +8.2 → +6.1%, Coyote −7.6 → −7.4%,
  LT4 +7.8 → +8.1%; mean 7.3 → 6.1%. Shipped on the owner's rule: sourced values ship whichever way they move.
- Known gaps (owner): test60 `KNOWN` gains the LS3 and Coyote ('limiter'). Both peak at their limiters because the model
  has no top-end fade, as with the Hellcat, LS7, RS3 and BAC Mono.
- Still open: the LS3 and LS7 stay over 10% because of that missing fade, not their cams; the owner adds a top-end-fade
  build as plan item 5b. No full cam card was found for the Coyote (14 mm lift and 260/263° advertised, but no 0.050" figure,
  no separation, both cams phased) or the LT4 (189/223° at 0.050", 0.492/0.551", no separation). No stock runner
  length or plenum volume was found for any of the four. All four keep an unsourced `exhaust:'sport'`, and the Coyote
  an unsourced variable runner (its Gen 3 manifold has charge-motion valves, not two lengths).
### No picture strip under the menus, a two-row top menu and a compact challenge card on phones (build 426)

- The picture strip under the BUILD / TEST / DRIVE bar (workshop, garage, pit) is gone in every mode. The title screen keeps its pictures.
- On a phone (≤900 px wide) the top strip is two short rows: engine | car, then FILE · GUIDE · OPTIONS · MENU. The ENGINE and CAR labels are dropped there, and MENU no longer runs off the right edge.
- On a phone the challenge result shows three smaller tiles to a row instead of two: 12 tiles take 4 rows, not 6.
- `test240` now checks that the strip stays gone, instead of checking its pictures.

### Sixteen more real engines get their own valves (build 425)

`plans/v1-finish.md`, group 1, valves batch 2 of 4 (register `EV_RATIO`). 43 of 93 engines are now sourced.

- **Sources:** the LT6 (GM, via The Drive and Corvsport) and the Cummins 6.7 (MAHLE's OE-referenced exhaust valve). Stock-size replacement valves (std) for the Audi 2.5 TFSI, BMW B48, Lancia 831 and Ferrari F136. Marked `unsure`: Ford GT 5.4, 993 Turbo, 3.5 EcoBoost, Duratec 2.3 (Cosworth's head taken as stock), Duramax L5P, 2ZR-FXE, S63, both Huracán V10s (exhaust from a +1 mm part) and 1VD-FTV.
- **All 16 ship** on the owner's rule; none held back.

  | engine | peak hp, rule → own (published) | peak torque Nm |
  |---|---|---|
  | BMW B48 (330e) | 190 → 175 (182), −7.9% | 262 → 263 |
  | Ford Duratec 2.3 (BAC Mono) | 253 → 263 (280), +4.0% | 247 → 249 |
  | Lamborghini 5.2 V10 (Huracán LP610-4) | 547 → 565 (602), +3.3% | 546 → 545 |
  | Lamborghini 5.2 V10 (Huracán STO) | 547 → 565 (631), +3.3% | 546 → 545 |
  | Ford 5.4 SC (Ford GT) | 511 → 526 (550), +2.9% | 651 → 649 |
  | Audi 2.5 TFSI (RS3 8V) | 387 → 397 (394), +2.6% | 482 → 473 |
  | Cummins 6.7 (Ram HD) | 404 → 413 (400), +2.2% | 1098 → 1099 |
  | Ferrari F136 (458) | 526 → 536 (562), +1.9% | 475 → 478 |
  | BMW S63 (X5 M F85) | 558 → 552 (575), −1.1% | 746 → 744 |
  | GM LT6 (Z06 C8) | 619 → 626 (670), +1.1% | 574 → 578 |
  | Lancia 831 (Integrale Evo) | 204 → 206 (210), +1.0% | 327 → 326 |
  | Porsche M64/60 (993 Turbo) | 425 → 421 (408), −0.9% | 564 → 566 |
  | the other four (1VD-FTV, 3.5 EcoBoost, L5P, 2ZR-FXE) | within ±0.3% | within ±0.5% |

  Mean error of the 16 against published figures: power 5.8% → 4.8%, torque 7.9% → 7.9%.
- **Fingerprint:** only these 16 engines' cars move (0–100 at most −0.18 s, the Ram), plus lap hashes on 'tech' (the shared racing-line cache). The Prius's and 330e's fuel cycles move with their engines.
- **test176** now also fails if `ENGINE_VALVES` lists fewer than 43 engines.
- **Two known gaps added on the owner's ruling** (test60 `KNOWN`, shrink-only): the Audi 2.5 TFSI (RS3) and the Duratec 2.3 (BAC Mono) now peak at their limiters, 397 hp at 7000 rpm (published 394 at 5850) and 263 hp at 8000 (published 280 at 7700). It is the model's missing top-end fade, the same as the Hellcat and LS7 group.
- **test93 (owner's ruling):** the governor-off check now runs on the EA288, a diesel still on the ratio, which peaks at its 4800 rpm limit. With its own valves the ungoverned Cummins rolls off at 3300 of 3500 rpm, and the 1GD-FTV at 4100 of 4500. The check itself is unchanged.
- **Left on the ratio** (no usable source, or sources disagree): Toyota 1GD-FTV, 1KR-FE; Ford 1.0 EcoBoost, Cosworth YB; Jaguar XK 3.8; VW EA827 1.6, EA288; BMW N57; Alfa 690T; McLaren M840T; Porsche 4.0 GT3; Renault M5Pt; Suzuki K14C; Hyundai Kappa 1.6. The LS3, LT4 and Coyote stay held back for plan item 5.

### Each real circuit's pit-lane length (build 424)

- 20 of the 32 real circuits now race with their own pit lane, from pit-in to pit-out, in place of 400 m. Each is
  cited beside its value in `src/js/race.js`. The sources are SRO and WEC briefings and TSL timing maps, pitpass,
  and US tracks' published pit-road lengths. 13 are marked unsure (`RACE_PIT_LANE_UNSURE`).
- The lanes run from Brands Hatch's 275 m to the Indianapolis pit lane's 690 m. Bahrain moves from 426 to 441 m (WEC
  briefing). Spa takes F1's 653 m by the owner's ruling, because the game's Spa is the F1 layout. SRO's endurance
  lane there, 994 m, would have cost a 911 GT3 30.4 s a stop, over `test182`'s 30 s limit, which stays.
- Across every circuit a stop now costs a Civic Type R or a 911 GT3 11.2–31.4 s (was 11–19 s). The most is the 911 at
  the Indianapolis oval, whose 690 m lane is past `test182`'s 30 s sanity limit; that test checks only Spa, Albert
  Park and Ashdown. The guide's figure is updated. No race result in the fingerprint moves,
  because its three-lap Spa race makes no stop. I found no real pit-loss figure to check against.
- Open: 12 circuits have no source and keep 400 m: Shanghai, Mexico, Interlagos, Yas Marina, Hockenheim, Red Bull
  Ring, Sochi, Moscow, Oschersleben, Norisring, VIR and Road Atlanta. FIA event notes draw the lane but give no
  length. Seven values (Spa's alternative, Le Mans, Bahrain, Hungaroring, Catalunya, Silverstone, Brands Hatch) come
  from briefings that refuse automated download, read only as a search index quotes them. Zandvoort's 385 m is from
  2020, before its 2024 extension.

### Five more overhang splits from the makers' own sheets (build 423)

- Front and rear overhangs now come from the maker's sheet for five cars, each adding up with its wheelbase to the
  car's length: Toyota Aygo 675/440 mm and GR86 860/830 mm (Toyota UK tech specs), Land Cruiser 200 930/1170 mm
  (Toyota UK V8 press kit, 2008, same length and wheelbase), Hyundai Ioniq Hybrid 880/890 mm (Hyundai France press
  information, 2016), Toyota Prius 950/889 mm (Toyota USA product information, preliminary, 2015). Each is cited
  beside the value (`ovSrc`). Overhangs read from the side view: 78 → 73 (test171's budget lowered to match).
- Still open: 73 cars. VW, Porsche, Ferrari, Lamborghini, Honda, Mazda, Suzuki, Ford, GM, Stellantis and Nissan
  press data list length and wheelbase but no overhangs. BMW Canada's product guides list them for the X5 M
  (906/1055) and M2 (on 4894 and 4476 mm North-American bodies, 14-15 mm longer than ours), so where the extra
  length sits is unknown and they were not used.

### Tyre sizes from the makers' sheets, and the two missing widths (build 422)

Group 7, build 14 of `plans/v1-finish.md` (`NO_WIDTH_KNOWN` closes).

- **Tyre sizes** (`CAR_DIMS`): 20 of the 26 cars that had no published size now carry one, with its source in a new
  `tySrc`. Six come from the maker or the maker's catalogue and lose `unsure`: Alto Works (Suzuki sheet), AE86
  (185/70R13, Toyota catalogue), S2000 (front 205/55R16, Honda factsheet), Murciélago LP640 (Lamborghini press
  release), 911 Carrera RS 2.7 (185/70R15 and 215/60R15, Porsche media kit), Beat (155/65R13 and 165/60R14, Honda
  catalogue). Fourteen are probable (fitment databases, dealers, period road tests) and stay `unsure`.
- **Widths**: Radical SR3 RSX 1.799 m (dealer ad, topspeed.com), Ram 2500 2.019 m (autopadre.com, without mirrors).
  Both are probable (`wSrc`, `unsure` w). `NO_WIDTH_KNOWN` is empty, and `test171`'s unsure budget goes from 37 to 33.
- **Presets**: six cars' fits follow the sourced size: AE86, Diablo VT (17-inch, 335/35 rear), BAC Mono (205/45R17,
  255/40R17), 911 RS 2.7, Beat (14-inch rear), Atom 3.5 (225/45R16 rear).
- **Derived tables follow**: the light-roadster class's most common wheel is now 16-inch, not 15-inch (its six real
  cars, `tools/class-medians.mjs`; no recorded number moves). `CAR_PRICE` was rerun with `tools/car-prices.mjs`: the
  Diablo VT is −100, the BAC Mono +100 and the 911 RS −50.
- **What moved** (fingerprint against build 421): only those six cars. 0–100 moves −1.0% to +1.1%, top speed −0.4% to
  +4.8%, tech laps −1.0% to +1.2%. The mean error of their 12 real figures (0–100, top speed) goes from 7.66% to
  8.44%. The owner ruled that the sourced sizes ship.
- **Named gap**: the Beat's top speed goes from 157 to 165 km/h (real 140), because its sourced rear tyre is 14-inch,
  not 13-inch. 0–100 gets worse on the AE86, Diablo VT, BAC Mono, Beat and Atom (by 0.6–1.4 points), and better on the
  911 RS.
- **Left open**: Aygo, Golf TDI Mk7, Land Cruiser 200, Golf GTI Mk1 and Amarok (no source reached). E-Type and
  Mustang 1965 came on cross-ply sizes (6.40-15, 6.95-14) that the size format can't hold. The Radical runs slicks
  (200/580-15, 265/605-16).

### test72 opens DRIVE before it taps RACE on a phone (build 421)

- `test72` failed on `main`: its phone pass tapped RACE while TEST was the open section. Since build 394 the bar shows only the open section's tabs on every screen, so RACE (under DRIVE) is hidden there. That was on purpose; the app is fine.
- The test now opens DRIVE first, as a person would. No change to the app; fingerprint identical.

### Springs, anti-roll bars and dampers are a part, their rates from their dimensions (build 420)

`plans/v1-finish.md` build 12; retires `SPRING_STEP/BAR_STEP/DAMPER_STEP` from the fitted register (4 open, from 6).

- **A new part, SPRINGS, BARS & DAMPERS** (PARTS tab, fitted from the VEHICLE tab), in place of the six SOFT −2 … STIFF +2 steps. Per axle:
  - coil spring: wire, mean coil diameter, active coils; k = G d⁴ / (8 D³ n), G 77.2 GPa (chrome-silicon wire, Shigley table 10-5);
  - anti-roll bar: diameter, arm, length; roll stiffness (G π d⁴/32 / L)(MR t / a)², G 79.3 GPa (Shigley table A-5; Milliken, RCVD ch. 16);
  - damper: its bound slope (N·s/m, a dyno's figure) and rebound over bound, which the stepped car now reads (build 364's 3:1 when unfitted);
  - motion ratios for the spring/damper and the bar: each at the wheel by MR².
- **Unfitted cars keep the kit's rates**, so nothing moves: no preset carries a published spring, bar or damper rate, and none carries the part. START FROM writes the kit's rates on this car as a part (a 100 mm coil of 8 coils, a 1000 mm bar on 200 mm arms, motion ratio 1, the wire and bar sized to the rate): fitted as it starts, it moves nothing (≤ 6e-6). These starting dimensions are not any real car's.
- **Cost:** the part replaces both axles' springs, bars and dampers, $2000 (the old per-axle step prices).
- **Saves:** a build saved with steps or the old ROLL BALANCE now loads on the kit.
- **Tests updated in the open:** `test85`, `test95`, `test127` and `test128` fit the part (the kit's, scaled to the old steps) where they set steps; the same behaviours hold, the numbers unchanged. `test127`'s part costs $2000, not one axle's $350; `test95`'s old save loads on the kit, not as a front bar; the Greek checks of the removed selects are dropped (Greek paused). `test157` checks the new select. `test166`: OPEN 6 → 4, also dropping `TYRE_KZ`, which build 418 retired but left in the register (test166 failed on `main`).
- **New `test256`:** the formulas, motion ratios, the stepped car's rebound ratio, SAVE & FIT, the kit's part moving nothing.
- **Left open:** hollow bars, the bar arms' bending and the bushes' give, progressive and preloaded springs, the damper's valve itself (shims and blow-off: its curve is taken as straight), and a separate damper motion ratio.

### Seventeen more real engines get their own valves (build 419)

`plans/v1-finish.md`, group 1, valves batch 1 of 4 (register `EV_RATIO`). Each engine's intake and exhaust valve sizes are now taken from a source in place of the packing rule and 0.83 of the intake. That makes 27 of 93 engines sourced.

- **Sources:** BMW S62 (BMW training manual), Hellcat (Dodge Garage), Viper 8.4 (Chrysler press kit), Rover K 1.8 (Freelander workshop manual), Ford 289 (CarTech) and Ford 2.3 EcoBoost (Ford Performance plus stock-size valves). K20A, C30A, VR38DETT, VG30DETT and XU9JA come from stock-size replacement valves (std). B16B, VQ37VHR, EA888, M156, Buick LC2 and M102 are marked `unsure`.
- **Owner's ruling:** a sourced valve is used whichever way it moves the engine, and none is held back for its result. The Rover K and the 289 move more than 5%, both toward their published power.

  | engine | peak hp, rule → own (published) | peak torque Nm |
  |---|---|---|
  | Rover K 1.8 (Elise S1) | 137 → 112 (118), −18.2% | 167 → 167 |
  | Ford 289 (Mustang 1965) | 286 → 261 (225), −8.7% | 408 → 412 |
  | VW EA888 (Golf GTI Mk7) | 217 → 225 (220), +3.7% | 348 → 348 |
  | Dodge Hellcat | 692 → 717 (707), +3.6% | 997 → 998 |
  | Dodge Viper 8.4 | 626 → 647 (600), +3.4% | 788 → 789 |
  | Ford 2.3 EcoBoost | 346 → 335 (350), −3.2% | 494 → 495 |
  | Nissan VQ37VHR | 341 → 332 (332), −2.6% | 378 → 378 |
  | Honda K20A | 205 → 210 (245), +2.4% | 185 → 186 |
  | Nissan VR38DETT | 546 → 543 (565), −0.5% | 666 → 673 |
  | the other eight | within ±1% | within ±1% |

  Mean error of the 17 against published figures: power 8.2% → 7.1%, torque 7.9% → 8.0%.
- **Two known gaps added on the owner's ruling** (named lists, shrink-only). test60 `KNOWN`: the Hellcat's 'limiter', the same missing top-end fade as the LS7 group; it peaks at 6200 rpm against the published 6000. test76: the Golf GTI Mk7 at 711 °C at Spa, which fails if it runs any hotter; the extra 8 hp from its EA888 valves causes it. The 710 °C line stays for every other light car.
- **test176** now uses the GR Yaris (G16E, still on the rule) as its example of an unlisted engine, since the Golf Mk7 is now sourced.
- **Left on the ratio**, because no usable source was found or the sources disagree: Toyota FA24D, 4A-GE, G16E; Mazda Skyactiv-G 2.0, B6-ZE; BMW S55; Porsche 911/83.

### Tyre pressure sets the tyre's stiffness, load capacity and grip (build 418)

Group 2, build 11 of `plans/v1-finish.md` (register `TYRE_KZ`).

- **Stiffness**: build 216's single 250 kN/m (for a 205/55R16, scaled by √(width × diameter)) is replaced by Rhyne's
  relation, kt = 0.0274 p √(0.7 w D) + 3.38 daN/mm, with p in bar and w, D in mm (Rhyne, *Tire Sci. Tech.* 33(3), 2005).
  It is taken as quoted with its units in Redrouthu & Das, Chalmers MSc thesis 2014:24. The 0.7 footprint share of
  the section width is the thesis's own assumption (PROBABLE). A 205/55R16 at 230 kPa goes from 250 to 224 kN/m, and
  the E46 M3 from 268/285 to 237/250 kN/m. With the pressure part fitted, the stiffness follows the set pressure.
- **Load capacity**: ETRTO's load formula is linear in (p + P0) (Malinverni, ETRTO, 2015). P0 = 44.5 kPa is the
  least-squares fit to ETRTO's standard-load table (Standards Manual 2005, LI 62–125 at 22–36 psi; 0.7% rms, 2.2% at
  worst). The load index is the load at 250 kPa, with no gain above that. The PARTS preview shows what each axle carries.
- **Grip**: each axle's reference load for load sensitivity (`FzRef`, `FzRefF`) moves with that capacity, measured
  from the 230 kPa placard pressure the compounds stand for. On the E46 M3 at 300/200 kPa: front ×1.073, rear ×0.891,
  and 0–100 goes from 5.600 to 5.655 s.
- **What moved** (fingerprint, 452 values): only the road's load swing. 0–100, 100–0 and skid-pad run on a smooth road,
  and no preset carries pressures, so none of them moved. Laps on the tech circuit moved −0.21% to +0.10% (Renesis
  archetype −0.21%, Land Cruiser −0.13%). Spa moved ≤0.02%. Race laps moved ±0.4%.
- **Left open**: the friction's own pressure term (Magic Formula 6.1's ppy3/ppy4) and the cornering stiffness's are
  not modelled. Measurements show them tyre-dependent with no general sign (Schmeitz, Besselink & Jansen, VSD 43,
  2005). An XL tyre's load table (290 kPa) is not used. Rhyne's original paper was paywalled: its constants come
  from the thesis's text and code.

Tests: test193 (updated); test168 now averages the wheel loads over a crest or dip across the second second, because a single instant read the bounce's phase (with the softer tyre it read 1.56 against a 1.55 limit; averaged, main and this build both read 1.47; bands unchanged). 96 lap, brake, drive and tyre tests rerun.

### The floor and splitter wait until after v1.0, as named gaps (build 417)

- Plan build 10 (`AERO_FLOOR`, the splitter) stopped before any change: the ground-effect measurements it was to be
  derived from (Zhang, Toet & Zerihan; Ruhrmann & Zhang 2003) could not be reached, and no preset's floor length,
  diffuser angle, ride height or splitter size is sourced. A model would have had to choose them.
- The owner ruled: the floor and splitter come back after v1.0 with the driving sim's ride height in motion (group 3).
  `AERO_FLOOR`, the splitter row and the Radical SR3's fitted `body.aero` 1.09 (its diffuser only, since build 415)
  stay named gaps at v1.0. This answers the plan's question 4. No numbers move.

### Five more cars' overhang splits are sourced, not read from the side view (build 416)

- The front/rear overhang split of the BMW M3 (E46), Golf 2.0 TDI (Mk7), BMW 330d (F30), 911 Carrera RS 2.7 and
  BMW 330e now comes from auto-data.net: the page of another version of the same body, with the same length and
  wheelbase (cited as `ovSrc` in `CAR_DIMS`). Splits read from the side view: 83 → 78 (`test171`'s budget shrinks).
- Before → after front overhang (m): M3 0.881 → 0.774, Golf 0.777 → 0.855, 330d 0.871 → 0.776, RS 2.7 0.788 → 0.884,
  330e 0.892 → 0.799. They move only the moose run's cones: 330d 77 → 75 km/h, RS 2.7 72 → 73; none has a published
  moose figure. The fingerprint is identical, so no error against a real car moves.
- Left open (78 cars): auto-data.net (every page in each car's generation) and conceptcarz give no overhangs for
  them. Only makers' dimension drawings (press kits, workshop manuals) remain: plan build 13, second part.

### The kit wing is a wing part, from its span, chord, angle and camber (build 415)

- The FRONT and REAR AERO kit WING no longer carries a fitted ClA (0.60 / 0.75 times the class's aero factor) and ΔCd
  (0.028 / 0.035). It is the lifting-line wing of build 291 (`wingAero`). Its dimensions come from the car's own wing,
  else its class's, else the PARTS page's starting wing, which is as wide as the track (`kitWing`). The designer starts
  from the same wing.
- Rear wings written for the three kit cars, all PROBABLE:
  - Huracán STO: 1600 × 350 mm, measured from photos.
  - Radical SR3: 1555 × 283 + 130 mm, from a used-parts listing of a Radical wing.
  - TRACK PROTOTYPE class: an LMP2-sized 1600 × 450 mm wing.
  - Every angle and camber is the designer's starting value, unsourced. The front wings are the starting wing.
- What moved (fingerprint against build 414); nothing else changed:
  - STO: ClA 1.20 → 0.97 m², top speed 305.4 → 307.2 km/h (real 310), tech lap +0.42%.
  - Radical: top speed 236.0 → 236.5 km/h (real 240), tech lap +0.80%.
  - Both top-speed errors shrink. Other cars' lap hashes change only through the track's line cache; their times are
    unchanged.
- **Known gaps, by the owner's ruling (`test116`, `AERO_KNOWN`, shrink-only):**
  - Radical: 1.93 g at 180 km/h against Radical's 2 g.
  - STO: about 361 kg at 280 km/h against Lamborghini's 420 kg at the wing's high setting (Lamborghini's range is
    324–420 kg). Reaching either figure would mean picking the unsourced angle.
  - The Radical's `body.aero` 1.09, fitted in build 201 to reach 2 g, now scales only its diffuser. It is kept until
    the floor build (plan build 10), where the diffuser becomes a part; changing it now would move the floor too.
- Left open: the splitter and the rear lip stay table rows (`AERO_FRONT/REAR`), for build 10. A two-element wing is
  modelled as one element with the 1.5 stall.

### The scope shows the signals you pick, the O2 sensor's voltage among them (build 414)

- The ECU laptop's scope (build 409) gets a row of buttons under it: pick up to four signals, one lane each. The default is still engine speed, manifold pressure, lambda and knock risk.
- New on combustion cars: **O2 SENSOR (mV)**, the zirconia cell's voltage from the Nernst model already in `obd.js` (`lambdaSensorMv`), so the step at lambda 1 shows beside the lambda it comes from; also throttle, torque, power and coolant. Electric cars have their own list: pack voltage, current, winding temperature and charge by default, plus motor speed, torque and power.
- The choice is kept per kind of car in `localStorage` (`pes.scopeCh`). Interface only: the fingerprint is identical.
- Guide (LIVE page) and README say so. New text is English only (Greek paused).

### The 13B's late boost is a named gap until after v1.0; the v1.0 plan runs (build 413)

- `test56` failed on `main`: the 13B reaches 90% boost at 3175 rpm against a real FD's ~3000. It was 2975 until build
  290 gave each turbo of a sequential pair its own wheel, an intended change. The owner ruled it a named gap until
  after v1.0: `SPOOL_KNOWN` (3175 rpm) in the test, which fails if the gap grows. No numbers move.
- `plans/v1-finish.md` records the owner's answers: its builds run autonomously, and a scope-signal build runs
  alongside. Its four open questions stay open.

### The guided build's finish screen: the build beside the car it started from (build 412)

- Build 3 of `plans/guided-build.md`. FINISH and SKIP TO FINISH now open a finish screen instead of the VEHICLE tab:
  power, torque, 0–100, top speed, weight, price (engine plus car) and reliability, factory against yours, with the
  change, and the goal's row lit (QUICKEST: 0–100, LIGHTEST: weight, CHEAPEST: price).
- The figures are the scorecard's, `perf`'s and the car's after BUILD, not new estimates. One line names the limit the
  build sits on, in the lit card's own verdict: knock or valve float (ENGINE), else tyre rating or grip (VEHICLE).
- DRIVE IT opens the VEHICLE tab; BACK TO STEPS returns; START OVER reloads the factory car at step 1. README and the
  guide's opening line say so. Fingerprint identical.
- Left open: an EV's motor current density (no threshold in the motor code), and a knock bar inside a step.

### The guided build's goal hints: each step says what the next value down and up do to the goal (build 411)

- Build 2 of `plans/guided-build.md`. Under each field of a SHAPE IT step, one line per neighbour (5% of the range, or
  the nearest real-example tick if closer; for a choice, the options either side): the change in the goal from the
  third question (QUICKEST: power and torque, or the 0–100 on a car step; LIGHTEST: mass; CHEAPEST: price), toward
  or away from it, and the limit that value meets (valve float, knock, tyre rating, grip-bound launch, the rotor rim,
  the battery). It gives a direction, never a best value.
- Worked out by the cards' own previews (`icdCompute`, `evdCompute`, the car rebuilt as the VEHICLE tab builds it),
  with the form, engine, car and run put back after each. `icdCompute` now also returns the engine mass the car
  takes, for LIGHTEST. Measured: engine steps 0.2–1.0 s, car steps up to ~4 s behind a "…" mark, cancelled when a
  field moves. Fingerprint identical.
- Left open: fields that enable others (fuel, intake, motor kind, hybrid layout...) get no hint; a diesel names
  reliability instead of knock (knock is 0 for compression ignition); no current-density limit on the EV side, as
  the motor code has none to name.

### Six tests that failed on main, put right or reported (build 410)

- **test36** (the lap-target card was empty): build 341 added a second global `renderChallenge` (CHALLENGES tab) that
  replaced the build-challenge card's. It is now `renderRunChallenge`; a language change re-renders both. `test232`
  calls the new name.
- **test49** (vane blockage NaN): build 288 gave `vanePitchR(exd, k)` the turbine wheel's fraction `k`; the test still
  called it with one argument. It now passes `engine.turbK`.
- **test64** (no car sprite on the map): build 273 replaced the top-down map with the chase view, which paints the car
  inside a closure. The test now gives the car a unique livery and checks the track view painted it.
- **test92** (GEAR RATIOS button not visible): since build 247 the vehicle page shows one design card at a time. The
  test opens the gearbox card first.
- **test125** passes on main now; **test42** fails only for the three untranslated driving-sim strings (Greek paused).
- **Left open, needs the owner — test56:** the 13B reaches 90% boost at 3175 rpm against a real FD's ~3000. It was
  2975 until build 290 (each turbo of a sequential pair its own, its own bearings and charge fill), an intended physics
  change. Closing it would move the fingerprint.
- Fingerprint identical (5208 values).
### One car picture, a still cutaway, and a scope with values (build 409)

- **VEHICLE shows only the car profile.** Build 391 brought back the drawn car (the BAY lift view) that build 224 had
  removed, and its CSS (`display:block`) beat `hidden`, so it always sat under the profile. The BAY button and canvas
  are gone; test251 fails if a second car picture appears.
- **The engine cutaway no longer turns.** Build 392 leaned it with torque and rocked it with valve overlap, which read
  as the drawing spinning as you rev. The rotation is removed; the knock flash, blow-off, nitrous and soot flags stay.
- **The F1 scope is readable.** Each channel has its own lane with its name, unit and present value in its colour
  (rpm, manifold pressure in bar, lambda, knock risk in %; on an electric drive pack V, A, winding °C, charge %), a
  scale (top, middle, bottom) on the right, and a time axis in seconds before NOW. It is drawn at the screen's pixel
  density, so the text stays sharp at 390 px.
- UI only: the fingerprint is identical.

### The guided build's walk-through: SHAPE IT sets the car's values one decision at a time (build 408)

- **SHAPE IT** beside BUILD THIS CAR loads the matched car and walks through its design, one step per decision, in the
  plan's order (`plans/guided-build.md`, build 1 of 3): cylinders, bore and stroke, fuel, compression and air, boost,
  head, redline, breathing, then body, mass, gearing and tyres. An EV gets its motor, winding, inverter, battery and
  motors steps; a hybrid adds its layout, motor and pack after the engine. BACK, NEXT, SKIP TO FINISH and ADVANCED
  (closes on that field's card) on every step.
- Each step moves the cards' own inputs (with their real-engine ticks and help line), so previews, coupled fields and
  BUILD work as on the cards. A step whose fields are all disabled drops out: BOOST on an NA engine (it comes back when
  the intake changes), FUEL on a diesel, HEAD on a rotary or two-stroke. FINISH builds the engine only if an engine
  field moved, so skipping every step leaves the factory car as it loaded. A car with FIXED timing keeps it, and the
  fuel and compression steps say so. Fingerprint identical.
- `CAR_PRICE` regenerated (`tools/car-prices.mjs`): 7 prices were already stale on `main` and failed `test188`. They
  were stale at build 356 itself, the build that last wrote the list (no later build moved them; checked at 356, 363,
  390, 400, 401, 402). Old → new: F-150 Raptor 44,350 → 44,550 (+0.5%); Tesla Model 3 RWD 33,150 → 33,547 (+1.2%);
  Model Y LR 46,674 → 47,070 (+0.8%); Model S Plaid 76,613 → 76,604; Ioniq Hybrid 35,320 → 35,321; Qashqai e-POWER
  31,912 → 32,313 (+1.3%); BMW 330e 37,773 → 37,774. None moves more than 1.3%.
- Left open: goal hints (build 2) and the finish screen (build 3); FINISH opens the VEHICLE tab for now.
### The plan from here to the v1.0 gate; the driving sim's heat, wear and aero move after v1.0 (build 407)

- New `plans/v1-finish.md`: about 20 builds for the groups still open in the roadmap's leftovers. Engine: valves
  for the 83 unsourced engines in four batches, the four V8s over 10%, water-to-air intercoolers (model, then per
  car), the catalyst's back pressure. Vehicle parts: wing, splitter and floor, tyre pressure, spring, bar and damper
  rates. Data: overhangs, tyre sizes, pit lanes. One review of the known-gap lists, then the gate.
- Owner's decision: driving-sim H′ and I (tyre heat and wear in time, brake fade, aero by ride height) move after
  v1.0, with phase J (decision 23 changed in `plans/road-to-v1.md`). Group 2's aero ships as static numbers.
- Owner's decision: the 992 Turbo S's "500 Nm to the front" stays out (noted in `plans/small-physics.md`).
- Left open: four questions for the owner at the end of the new plan (the finish line's wording, `catRampTop` if no
  source, unsourced valves at v1.0, static aero enough).
### Hybrid economy runs solve 2-12x faster, with the same numbers (build 406)

- A hybrid's economy run took up to 38 s (Qashqai e-POWER on Route Napoléon) and froze the page. The time went to
  `hybridCycle`'s ~20-50 passes per plan, each re-deriving every step's shaft torques, machine limits and MG1 power
  (`motorMaxTorque`, `psMg1Elec`, `hybTune`) and re-pricing motor losses through a Map keyed by large doubles.
- Now the charge-independent part of each step is worked out on the first pass and kept; fuel and the pre-pack-loss
  power are kept per candidate while the oil temperature and the 1% charge bucket hold; the loss and fuel tables are
  shared across one run's solves (same car); pack heat is `packDraw`'s formula written out; the kept plan is priced once.
  Same arithmetic in the same order: all 30 hybrid × road results (L/100 km, pack in/out, engine off, over-limit,
  time) identical to 12 significant figures; fingerprint identical.
- Solve times (before → after): Qashqai Napoléon 38.4 → 3.3 s, Prius Highland 29.0 → 2.7 s, Prius Napoléon
  22.6 → 2.9 s, Ioniq Napoléon 17.0 → 5.0 s, 330e Highland 15.8 → 6.2 s, 918 Napoléon 22.2 → 9.7 s.
- Left open: parallel hybrids (918, 330e, Ioniq) stay above 3 s on the long roads. What remains is filling motor losses
  per charge level (the inverter's loss reads the bus voltage, so levels cannot share) and the eco driver's min-time
  solves (~2.4 s on the 918, shared with every car). Moving the solve off the main thread would end the freeze.
- Test 250: the three drive types' figures equal build 403's to 1e-9; Qashqai on Napoléon under 15 s.

### A limited-slip diff can lock differently on the coast than under power (build 405)

- The stepped car's clutch-plate LSD now has a coast lock beside its drive lock (the two ramp angles), set per preset
  where the maker publishes both. Only one preset's own unit has them: the 718 Cayman GT4 manual, 22% under power and
  27% on overrun (Porsche Newsroom, 2020). It was 37% both ways. Its stepped 0–100 is unchanged (4.06 s); its
  ISO 9816 lift-off goes from x0.960 to x0.980 curvature (still slightly wide). Every other preset stays a 2-way at
  37%; the fingerprint is identical.
- The Mustang GT gap in `LIFT_KNOWN` stays open: the preset is the Performance Pack car, whose diff is a Torsen
  (Ford: 3.73 Torsen with the manual), not a clutch pack. A Torsen also biases on the coast, and Ford publishes no
  bias ratio, so no coast ramp closes it. Its reason in test204 now says so.
- Left open: the 911 GT3 (991.2) preset is the PDK car, whose rear lock is electronic (Porsche's 30/37 is the
  manual's); the ND MX-5's asymmetric LSD is the 2024 car's, with no ratios published; no other drive/coast figures
  were found for a preset's factory unit.

### All-wheel-drive clutches pass at most their maker's published share (build 404)

- The stepped car's centre clutch now honours a published limit: the GT-R R35 and R34 drive the rear and send the front
  at most 50% (Nissan, ATTESA E-TS "0:100 up to 50:50"); the Focus RS drives the front and sends the rear at most 70%
  (Ford). The other clutches still close on the first slip. Centre types were already sourced (build 320).
- Stepped 0–100 (aids off): R35 3.275 s and R34 4.805 s unchanged (the limit doesn't bind on a launch); Focus RS
  4.915 → 4.955 s (+0.8%; Ford 4.7). The fingerprint is identical: it records the quasi-static solvers only.
- Left open, for the owner: the 992 Turbo S's "up to 500 Nm to the front wheels" (Porsche). Taken as 500 N m on the
  propshaft it slows the stepped 0–100 from 2.87 to 3.24 s (+12.7%; Porsche 2.7), and where the 500 is measured isn't
  published. No limit is published for Haldex, xDrive, the Cayenne's PTM, ACD, DCCD, GR-FOUR, Quadra-Trac or the 4A.
- LSD coast ramps are the next build; `LIFT_KNOWN` is unchanged.

### Your own GPX road for the economy run (build 403)

- **IMPORT GPX ROAD** on the CHALLENGES tab reads a GPX file in the browser (no upload, no library) and adds it as
  **My Road Economy**. Track points (else route points) become metres leg by leg, are resampled every 10 m, the plan
  lightly smoothed (two 1-2-1 passes) and the height averaged over ±50 m, so GPS jitter reads neither as bends nor as
  grade; `buildRoad` then derives radius, grade and crest curvature as for the built-in roads. Kept at `pes.userRoad`.
- **Speed limit**: GPX carries none, so 90 km/h is assumed (the usual rural limit in Italy, Spain and Greece; France
  80, Germany 100), settable 30–130 km/h. It caps the economy run's min-time and every planned speed. The built-in
  roads carry no limit, so their numbers do not move.
- Bad files are refused with a message (no points, under 0.5 km, over 200 km). Test 247 imports an inline sample
  (3 km, 100 m bend, 5% climb with ±1 m height jitter): 2.999 km, tightest radius 93 m, mean grade 5.00%, steepest 6.3%.
- Left open: one user road at a time; no fixed-time stage on it (no reference target); a file without elevation
  is run flat; width is modelled at 7.5 m.

### The 100–0 stop brakes per axle, with ABS or a proportioning valve (build 402)

Step 9 of `plans/small-physics.md`.
- `simulateBraking` (the 100–0 and 0–200–0) now brakes each axle as the lap has since build 150: braking moves load
  forward (m a h/L), downforce splits by the aero balance, each axle's tyres grip at their own load, and each axle's
  brakes give their share (`brakeFrontShare`), fading with their own rotors. With ABS (every preset) each axle is held
  at the lesser of its grip and its brakes; ABS's EBD stands in for the valve (Bosch Automotive Handbook). Until now
  the stop pooled four tyres' grip at a quarter of the load each, whatever the brakes' split.
- Without ABS the stop is where the first axle reaches its grip, through a knee-point proportioning valve
  (`brakeValveRear`; Limpert, *Brake Design and Safety*; Breuer & Bill, *Brake Technology Handbook*): two chords of the
  ideal split meeting it at 0.4 g and at R13-H's 0.8 g. The 0.4 g knee is ours (it makes the larger gap least).
- Every preset's 100–0 is 0 to +4.5% longer (median +2.4%), from the tyres' load sensitivity: the loaded fronts grip
  less per newton. Front-heavy small cars move most (Fiat 500 TwinAir 39.1 → 40.8 m), the Model Y not at all. The one
  published figure in the code, the E46 M3's ~38.6 m (161 ft from 70 mph), goes 35.7 → 36.6 m (error −7.5% → −5.1%).
- Fingerprint identical (it records no 100–0; the lap and race don't call this stop).
- Left open: presets carry no published 100–0, so the mean error is over one car; the valve's knee is not a maker's.
### A hybrid's engine start and stop are paid from its pack, and the lap replay plays them (build 401)

Step 11 of `plans/small-physics.md`.
- **Bench:** a start's crank energy comes from the pack (MG1's, or a P2 motor's through its clutch, with losses) and a stop's comes back. On a power-split, MG2 cancels the ring's reaction to MG1 (kr of its crank torque), so the shaft feels none of it. Prius bench start draws 1.16 kJ, stop from 876 rpm returns 0.77 kJ (was 0 both).
- **`hybStartStop`** integrates the start (rest to idle) and stop at 2 ms: Prius 1.14 kJ in 0.17 s, 0.72 kJ back from idle; Qashqai e-POWER 0.88 kJ in 0.06 s, 0.31 kJ back.
- **Lap:** each power-split or series start costs the pack its draw less the stop's return from idle. Prius tech lap 88.96 → 89.60 s (+0.71%), Qashqai e-POWER +0.01%; P2s (Ioniq, 330e, 918) do not stop on a lap and do not move.
- **Lap balance:** a lap whose deploy does not settle in twelve rounds now bisects the share between none and the last tried, keeping the largest that settles. The Prius's deploy over its share is not monotonic near 5%, and with its starts' ~8 kJ no share there balances; it settles at 0 (motor regenerating, not deploying). Laps that settled before are unchanged.
- **Replay sound:** a start is spun up unfuelled from rest to idle, a stop runs down unfuelled from the speed it ran at; a restart before the run-down ends refires at once.
- Left open: `hybridCycle` (WLTC, economy roads) has no start cost: its per-second choice has no memory of the engine's state, and ~0.4 kJ net a start is under its 0.5%-of-pack tolerance; WLTC and economy figures do not move. The lap's fuel and time still fire at once; its engine speeds above idle carry no inertia.

### The economy run plans its own speed: a distance DP, and honest fuel at full load (build 400)

- Engine cars and EVs on the economy roads now get their speed plan from a dynamic programme over distance (`ecoDP`,
  `eco-run.js`): ~50 m stages, speed on a 0.5 m/s grid, least fuel (or pack energy) + λ × time, λ bisected until the
  finish meets the target, under the fastest run's speeds and with braking up to 4 m/s². It finds pulse-and-glide
  where it pays: on a flat 5 km at 3 × its fastest time the MX-5 swings 67–76 km/h and uses 6% less than a steady
  speed (Li, Li, Wang & Peng, ACC 2011); the Model 3 holds a steady speed and coasts to the line. The eco driver
  (build 352) is now the fallback when the DP finds no plan for the target. Hybrids keep the eco driver (left open).
- `ecoFuelKg` had two holes, closed here because the DP used them: a demand past the fuel map's full load cost
  3 × idle fuel (the map has no fuel past its own full load), and every glide was free and drag-free. Now the first is
  charged pro rata at full-load BSFC, and a glide gentler than the weakest engine braking is in neutral at idle fuel.
  The old eco driver's Alpine climb priced at ~200% engine efficiency; it is now ~31%.
- What moved (Alpine and the Dragon, 190 engine and EV runs): the pricing fix alone raises the eco driver's figures
  by a median of 68%, and the DP then saves 9–32% (median 20%) against the eco driver on the same pricing. Across the
  six roads and all 570 engine and EV runs, before → after: engine cars −28% to +211% (median +24%; the largest rises
  are fast turbo cars on Alpine, e.g. GT-R 9.1 → 28.3 L/100 km); EVs −32% to −8% (median −25%). The 30 hybrid runs
  are unchanged. Finish time is 99.3–100% of the target. Per car: the PR's table.
- Solve time (uncontended, the slowest roads): engine cars are faster than before (MX-5 Napoléon 2.7 → 1.2 s,
  Hellcat 3.4 → 1.4 s, because the four capped eco solves no longer run); EVs up to +0.6 s (Model 3 Highland
  1.2 → 1.7 s). The slowest economy solves are still the hybrids' (build 383's path, unchanged here): the Qashqai e-POWER on
  Napoléon takes ~32 s.
- Left open: no DP for hybrids (the ECMS would make the state two-dimensional); nothing finer than a 50 m stage;
  WLTC keeps its old full-load fallback and overrun rule (`fuel-cycle.js`), so the WLTC figures do not move.
  Fingerprint identical (5208 values).


### Spiral skid pad and a figure 8 (build 399)

- **Spiral Skid Pad** (`spiral`): one counter-clockwise turn of an Archimedean spiral, from 12 m out to the skid pad's own radius (30.48 m). The line's speed is sqrt(ay × ρ), with ρ the local radius of curvature, so the car is asked to go faster as the bend opens. ay is searched. On an MX-5 the held run is 36 → 58 km/h, 0.86 g at the exit; 1 km/h faster it runs wide.
- **Figure 8** (`fig8`): Bernoulli's lemniscate, one loop each way. Curvature is zero at the crossing and tightest at the outer bends, set to half the skid pad's radius (15.24 m). The score is the highest constant speed that stays in the 1 m lane. An MX-5 holds 43 km/h (0.95 g at the bend, 0.55 g averaged over the whole figure, because the crossing is straight).
- Same driver and the same 1 m lane as the skid pad. The speed loop still sits a little under a rising target, so the spiral's exit g is under the g it was asked. TIGHT is left of the line (toward the centre on the spiral); WIDE is right.

### The lap instruments show the shift and the brakes (build 398)

- The track replay draws eight shift lights over the rev counter: green, then amber, then red and cyan at the last two as the engine nears the redline. Reduced motion keeps the last two red.
- A rotor hotter than 450 C, which the lap already records, lights a mark beside those lights.
- The guide's LIVE page and the README now describe the four sections and the ECU laptop.

### The bench shows heat, knock and a pull (build 397)

- The exhaust manifold colour follows the gas temperature already computed for that rpm and load: dull at low power, towards yellow as it climbs from 500 C to 1100 C.
- The cutaway leans with torque and rocks a little with cam overlap. A knock or misfire warning flashes. A blow-off puff, a nitrous plume and soot are drawn from the same flags the sim already sets. Reduced motion holds the warning still and skips the lean.
- RUN PULL on the dyno opens the throttle and walks the brake from idle to redline. The power curve itself is unchanged.

### Each section and each card has its own bay (build 396)

- BUILD shows the workshop, an electric build shows the service bay, TEST shows the garage and DRIVE shows the pit, as a strip under the section bar.
- The engine preview's corner lamp follows the open card: block, head, air, flow, fuel, cooling, or the high-voltage bay.
- VEHICLE can show the showroom photo or the car on a lift. The lift's lamp follows the open vehicle card.

### An ECU laptop on the bench (build 395)

- LIVE and DYNO now carry a tuning laptop. F1 is a rolling scope (rpm, manifold pressure, lambda and knock on an engine; pack voltage, current, winding temperature and charge on an electric drive). FREEZE holds the trace.
- F2 puts the fuel, spark and VE tables on the bench. The running cell stays outlined. −5, −1, +1 and +5 step the selected cell, and HOLD CELL sets the dyno brake from that cell's rpm. OPEN ECU MAPS on the fuel card comes straight here. On BUILD the tables stay where they were.
- F3 lists the same faults as the check-engine lamp, plus the engine diagnosis, and REPRODUCE FREEZE FRAME puts a stored code's coolant, load and throttle back on the sliders.
- F4 shows the live torque and power against the logged pull, or the speed, rpm and lateral g of a recorded lap.
- On a phone the laptop is a drawer opened with ECU, so the throttle and the brake stay on screen.

### BUILD, TEST and DRIVE stay apart on a phone and a wide screen (build 394)

- The tab bar followed BUILD, then DRIVE, then TEST. It now follows the work: BUILD (engine, vehicle, parts, garage), TEST (live, dyno), DRIVE (track, race, championship, challenges), then GUIDE and OPTIONS.
- The four-section bar is on every screen. On a tall window it sits under the engine and car strip. On a short or narrow window, including a phone turned sideways, it stays fixed at the bottom with one row of that section's tabs.
- SAVE, LOAD, SAVE FILE, OPEN FILE and SHARE moved to FILE on that strip. DYNO's MORE menu keeps the bench controls.
- The engine form scrolls with the page. On a wide monitor the cutaway stops at 560px tall so the bench controls stay on screen.
- A short pixel curtain marks a change of section. It stays still when the system asks for reduced motion.

### The extra title-menu page is gone (build 393)

- The page added in the previous build, its pictures, its menu item and its test are removed.

### Fifty more title-screen rooms (build 391)

- The menu still opens on the original four workshops, then cycles through **50 new pixel-art rooms** (54 in all). Each one is a different car in a different place: coastal boathouse, desert station, snow shed, night alley, barn, harbour, rooftop, forest service park, hangar, and the rest in `assets/landing/README.md`.
- Same isometric style as the first four, 1920×1072 WebP. About 11 MB together.
- Only the room on view, the next room, and during the fade the room before, keep a decoded picture. The others stay unloaded.
- Left open: a few signs still carry a word the generator invented. Automatic cleanup also marked bodywork, so they were left. They are not maker logos. The original four still have their logos mosaicked by hand.

### Off the track: gravel and grass roll against the car, bends get gravel traps, the ESP reads the surface (build 390)

- The stepped car's wheels on soft ground now roll against it (`DRIVE_SOIL`, `driveRollF`). Gravel: Bekker's sinkage of
  a rigid wheel (Wong, *Theory of Ground Vehicles*, ch. 2), with Wong's dry sand (Table 2.3) as a stand-in for trap
  gravel (PROBABLE: no Bekker values for gravel were found). An M3's wheel sinks 86 mm and rolls against 0.27 of its
  load, against 0.30 measured for car tyres on sand (Wong, Table 1.1). Grass: 0.08 (Wong, medium-hard soil).
- `driveSurface` puts gravel where the circuit's picture draws a trap: outside a bend sharper than 33 m radius,
  3.15–8.4 m past the edge (`SCENE_TRAP`, with the picture's curvature now shared as `sceneCurv`). The grip there is
  gravel's (0.35/0.65), as before.
- The ESP's yaw limit and the slip angles it judges "past the peak" now scale with the grip under the wheels. On wet
  grass, a sine with dwell at 6.5× from 60 km/h: the Model 3 with ESP yaws at 6% of its peak 1 s after (on build 389:
  89%, so the ESP did nothing). With ESP off: 98%.
- Nothing in the app drives the stepped car on a surface yet, so the fingerprint is identical. In test206's driven lap
  of 'tech' on its surface, the lap went from 77.86 to 77.90 s (4.8 s with a wheel on grass).
- Left open: a painted kerb's grip and ribs, the picture's narrow gravel verge along the edge (grass here), wet ground's
  own rolling resistance, and a tyre's stiffness on soft ground.

### The VE table's mixture is read at its own exhaust, to convergence (build 389)

Step 14 of `plans/small-physics.md`.
- With a hand-tuned VE table the burned mixture is target × real VE / table VE, and the real VE's scavenging and
  residual terms read the exhaust temperature, which reads the mixture. Build 305 read that VE at the *target's*
  exhaust (one pass). Now `veMeteredAFR` iterates from the target until a step moves λ by under 1e-6 (`VE_LOOP_TOL`),
  and `computeVE` reads the burned λ inside the loop; `veLoopLast` keeps the iteration count.
- Default build, 4543 rpm / 1.1 bar: table 15 points low, 3 iterations, AFR 14.9313 → 14.9301; 15 points high,
  3 iterations. The engine's VE now equals the one its mixture was metered at (to 1e-5).
- Fingerprint identical (5208 values): an untouched table burns the target, so no preset moves; mean error against
  published power unchanged. `test187` updated.
- Left open: inside the loop the spark retard behind the exhaust temperature still reads the target mixture's knock.

### Real circuits stop sticking on an old service-worker cache (build 388)

- Returning visitors still saw 22 circuits after build 386 shipped 32: `sw.js` served
  `tracks/real-circuits.js` cache-first under `pixel-engine-sim-v5`, which never changed.
- Cache bumped to `v6` (activate drops the stale store). That file is network-first like the
  page; fonts and icons stay cache-first. `test237` locks it.
- Immediate workaround without this build: hard-refresh the Pages site, or clear site data for it.


### Championship seasons on top of RACE (build 387)

Post-v1.0 game layer from `plans/championship.md`: classes, calendars, points, teams, light economy, VSC and endurance hooks.
- **CHAMP tab**: series (Pixel GT, Hot Hatch Cup, Sports Trophy, EV Series, Enduro Cup, Open Weekend), round-by-round or instant season, career unlocks, standings and history in `pes.champ.*`.
- **Classes** filter factory cars by chassis / category / published power; optional soft BoP ballast (kg steps toward class median power/mass).
- **Points** Top-8 table with optional fastest-lap point; constructor table when a team is entered; multi-class standings on Open Weekend.
- **Economy** (selected cups): entry fee and finish prizes in credits; tyre-set counters per entrant.
- **Race hooks**: virtual safety car after enough mistakes, blue-flag ignore time penalty, timed races with minimum pit stops (Enduro Cup).
- `test236` checks eligibility, points, seeds, persistence and a short championship round. Physics fingerprint of a lone race is unchanged when VSC/duration are off.

### Next 100 factory cars shortlisted (research batch 2)

- `research/vehicles-batch-2/`: locked shortlist of 100 nameplates across existing picker categories (no new category, no `src/` presets yet).
- `queue.json` + `validate.mjs` + `tests/test235.mjs`: 100 unique ids/names, chassis/cat checks, no collision with current `FACTORY_CARS`.
- Wave-1 stubs under `research/vehicles/<id>/NOTES.md` for the first ten high-data combustion targets (R32 GT-R, Silvia S15, Golf R, i30 N, Alpine A110, GT350, Macan Turbo, Stelvio QF, FC RX-7, Escort Cosworth).
- Full `vehicle.json` research and factory presets stay for later sessions (same gate as batch 1).

### Ten more measured real circuits (build 386)

- **+10 real circuits** (22 → 32): Moscow Raceway, Oschersleben and the Norisring from the remaining TUM
  CSVs (OSM bbox or circuit relation for geo; DEM heights as before); Daytona road course, Lime Rock,
  Laguna Seca, VIR, Indianapolis road course, Le Mans and Road Atlanta from track-atlas measured edges
  (width = distance to left + right edge; already WGS84, no rigid fit).
- Importer: OSM `type=circuit` relations; atlas `.surface.geojson` path. `test65` covers all 32.
- Left open: Sebring / Watkins Glen / Long Beach (atlas seen-both edge coverage too low).

### Vehicle-profile-art skill for factory showroom pictures (build 385)

- New Cursor skill at `.cursor/skills/vehicle-profile-art/`: when a new factory car needs its
  960×640 pixel-art side view, build the coastal-road prompt (S2000 style reference), generate,
  post-process to PNG+WebP, and wire `CAR_ART` + both manifests.
- Scripts: `build-prompt.mjs`, `postprocess.mjs` (classic 1152×864 crop or centre 3:2, nearest-neighbour
  to 960×640), `validate-art.mjs`. Pairs with `import-vehicle` (that skill now points here for art).
- `test234` checks the skill files and runs the three scripts against a temp frame and the S2000.

### Rich mixtures cool the exhaust; the ECU enriches to hold the turbine at 950 °C (build 384)

Step 13 of `plans/small-physics.md`, build 311's follow-up, on the owner's decisions.
- **Rich cools the exhaust** (`exhaustGasT`): the gas heated is now the air and all the fuel supplied (it was the fuel
  burned), and the excess fuel's evaporation comes out of it (Heywood App. D: gasoline 350 kJ/kg, methanol 1103, E85
  ~756; PROBABLE). The release stays capped at stoichiometric. λ 1 → 0.78 on the 993 Turbo at 80% redline: 1211 → 1164 °C
  (~45 K; the extra work alone gave ~25 K). λ ≥ 1 is unchanged to the bit.
- **The turbine inlet** (`turbineInletT`, new): the port's gas cooled along a 0.30 m runner to a ~700 °C manifold wall,
  Caton & Heywood's port correlation carried on (all PROBABLE). 80–110 K cooler than the port at full load.
- **The ECU holds 950 °C there by enriching only** (`egtEnrichLambda`, to λ 0.78): AUTO turbo petrol ECUs on their
  factory maps. No boost cut (owner's decision).
- **What moved** (fingerprint against build 378: 2413 values; every car, by little). Peak power −1.6 to +0.2% (Alto
  Works 64 → 63 hp; Golf GTI, Civic Type R, Supra, Integra −1 hp), peak torque −0.2 to +0.3%, port EGT 0 to −25 K
  (NA cars ~−14 K), 0–100 −0.15 to +0.4%, tech lap −0.14 to +0.05%. Hybrid cycles: Prius 4.462 → 4.448 l/100 km.
  Turbo archetypes 2.0 and 2.5 −1 hp. Mean error against the 92 engines' published power −0.74 → −0.77% (mean absolute
  6.48 → 6.52%).
- **Known-gap floors lowered** (owner's decision; the cooling is real physics, these engines already read too cool, a
  missing heat term): test46 1.6 Sport NA I4 815 → 805 °C and Renesis 840 → 830 °C; test47 Renesis 840 → 830 °C and
  500cc 2-stroke 760 → 750 °C. `test233` (new) checks the cooling, the inlet and the enrichment.
- Left open: **the boost cut**. About 15 hot turbo presets stay over 950 °C at the turbine inlet at λ 0.78 (993 Turbo
  ~1100 °C, R34 ~1030 °C); lowering their boost waits until EGT's load factor (map/mapMax) is replaced by a derived one,
  since it, not the mixture, would do the cooling. Also open: the turbine's shaft balance still reads λ 1; rich products'
  higher cp is not counted (errs warm).

### Hybrids on the economy roads run their own energy manager (build 383)

- A hybrid on an economy challenge was priced as a plain engine (`ecoFuelKg`). Now `ecoHybrid` (`eco-run.js`) runs the
  WLTC's charge-sustaining ECMS (`hybridCycle`, `fuel-cycle.js`) on the road's speed profile with its grade: electric
  only, engine with load-point shifting, regen within the motor's and pack's limits (the `hybRegenTable` rule). It
  starts warm at the tune's target charge and ends where it started (within 0.5% of the pack), or is charge-corrected
  as on WLTC. The result shows fuel, pack energy out and back in, engine-off time and time over the hybrid's limits.
- Alpine Pass at 125%, before → after (L/100 km): Ioniq 6.03 → 9.50, Prius 3.13 → 8.08, Qashqai e-POWER 2.31 → 10.77,
  330e 5.17 → 15.42, 918 Spyder 14.37 → 25.43. The old figures were low: where a climb needed more than the engine alone
  gives, the engine path fell back to "full load at 1100 rpm" fuel and charged the rest of the power to nobody.
- Engine cars and EVs do not move; the fingerprint is identical (5208 values; WLTC hybrid cycles included: the road path
  is behind a `prof` argument, and its 10 rpm × 1 Nm memo is off on WLTC).
- Open: the speed profile is still the engine's eco driver, not hybrid-aware. Where a climb asks more than MG1/MG2
  (power-split, at speed) or engine + motor allow, the engine is charged for the power on its best line anyway
  (`limitShare`: Prius 36%, e-POWER 37%, 330e 15%, 918 12%, Ioniq 7% of the run). Plug-ins run charge-sustaining.
  WLTC itself still uses the old flat-out fallback on its hardest steps (most on the Prius), left so WLTC does not move.
- Against owner reports: at 200% pace (63 km/h) the Prius and Ioniq read 6.4 L/100 km on Alpine Pass; Prius owners
  report 4.5–4.8 for whole mountain trips at the limits and 5.6 on a near-all-uphill stretch. Alpine is one-way and
  climbing, so no descent pays it back; not a like-for-like figure.

### A handbrake for the stepped car and the drift challenge (build 382)

- `stepCar` takes `u.handbrake` (0–1): brake torque on the rear wheels only, which the ABS does not ease (a lever on the
  rear calipers or a drum-in-hat sits outside it). Its force, `hbCap`, is the rear service brake's (PROBABLE: no maker
  publishes a lever-brake torque), never under the UN ECE R13-H / FMVSS 135 parking floor of holding the laden car on a
  20% grade (0.196 m g). Without `u.handbrake` nothing moves: the fingerprint is identical.
- The S-Route Powerslide gains METHOD HANDBRAKE for RWD and FWD (Velenis et al., CDC 2011, handbrake cornering). RWD:
  clutch down and lever up at turn-in until the rear passes its peak, then power holds the slide. FWD: the lever holds
  the rears sliding while β is short of the target, with part throttle on the fronts. AUTO tries it last, so every car
  that CLEARed before CLEARs on the same plan. A rear locked by the lever counts as past its peak.
- Civic Type R: NO_SLIDE before, now CLEAR on AUTO by the handbrake (β 11.6° / 11.5°, 32 km/h). Power-over still
  NO_SLIDE. MX-5 and Mustang also CLEAR on HANDBRAKE.
- Left open: AWD has no handbrake (the lever on a coupled centre brakes the fronts too; a rally car's hydraulic lever
  opens the centre first, not modelled), so it falls back to power-over. The tyre screech in the replay keys on slip
  angle and does not yet hear a lever-locked rear.

### Grip by camber in the stepped car: tried, left named until after v1.0 (build 381)

- Small-physics step 6 tried the lap's camber law (`latCamberF`) in the stepped car, now that the stability control judges by yaw rate. It still takes `test170`'s test driver past `OFF_KNOWN`: by each axle's outside wheel, as the lap has it, the 911 GT3 runs 11.8 m off the line and 41° sideways, the Model 3 9.5 m and 38°, the Civic 7.9 m, the WRX 6.6 m (caps 4–4.8 m); by each wheel's own lean the GT3 leaves the line.
- By the owner's decision it is not shipped and `OFF_KNOWN` is not widened: the gap is named in `drive-model.js` (THE CAMBER) and in the plan, until after v1.0. It waits on a driver that judges the car's own grip. No numbers move.

### The stability control judges a spin by the yaw rate (build 380)

- Plan small-physics step 5. `stepCar`'s ESP now compares the yaw rate with the steady single-track reference, lagged
  by the model's equivalent delay B/C − m v a/(Cr L) (Abe, *Vehicle Handling Dynamics*, ch. 3; van Zanten, SAE
  2000-01-1633), and brakes the outer front wheel for Izz × excess / espTau while the rear tyres are past their peak
  slip angle (espBeta). Before, it braked by how far the rear slip angle was past espBeta.
- An electric car's regeneration is cut while the ESP catches a spin (Bosch's drag-torque control, MSR). The regen
  braking the lifted-off rear held the Model 3 sliding after the steering ended.
- FMVSS 126 at the final run (270° of hand wheel), Model 3: yaw 0.10 / 0.01 of its peak at 1 / 1.75 s, 3.10 m across
  (limits 0.35 / 0.20 / 1.83 m; was 0.46 at 1 s). `test174` now asserts all three there.
- Share of a hot lap ('tech') with ESP braking a wheel: MX-5 2.0% (3.6% before), 911 GT3 4.6% (8.9%), Model 3 4.7%
  (11.8%), Civic Type R 5.8% (7.7%). Yaw alone with the lag, without the rear-past-peak gate, gave 23–35%.
- `test175` failed on `main`: the card's sine with dwell ran at 6.5×, where the Model 3 no longer spins with ESP off
  (since build 354's tyres). The card now runs the final run (`driveSineDwell` with no multiple), where ESP off spins
  and ESP on passes.
- Fingerprint identical (stepCar only). Left open: the limit reading the surface (step 7); MSR for engine cars.

### AWD power-over on the S-route powerslide (build 379)

- AWD cars take the RWD power-over path. Whether the rear slides depends on the centre coupling `stepCar` already models.
  The result and the DRIVE cell now show the coupling and its front:rear split (e.g. AWD · CLUTCH 50:50). The info note,
  guide and README say why a coupling can stop power-over.
- Fixed: a single-speed car (an EV) was put in gear 2, which it lacks, and never drove (STALL, β 0°). Now the Model Y
  CLEARs (β 10°/10°) and the Model 3 RWD CLEARs (15°/13°).
- The viscous, rear-driven cars (993 Turbo, Diablo VT, Murciélago) stay NO_SLIDE: the coupling sends torque forward as
  the rear slips.
- Left open: the Model S Plaid goes OFF; the Qashqai e-POWER (FWD) STALLs; the handbrake waits for a `stepCar` input
  (next, after the stability-control build). Fingerprint identical; drift results are not in it.

### A sourced regen cap per maker (build 378)

Step 12b of `plans/small-physics.md`, the owner's decision on build 366's finding.
- **The rule:** `EV_REGEN_RULES` (`src/js/electric.js`) caps `evRegenTable` after the motor and pack limits, which stay:
  a deceleration and a regen kW limit per maker, named by the drive's `evMaker` (a hidden field, set on the factory drives). Tesla 0.21 g lift-off (SAE 2020-01-0883),
  77 kW (Model 3, InsideEVs: probable; the Model Y takes it, probable) and 90 kW (Plaid, evkx.net: probable); Hyundai
  E-GMP 0.4 g blended; VW MEB 0.3 g; no source: 0.3 g and the pack's limit. Friction brakes do the rest. LOW halves it
  (Tesla Low −0.11 g, same source).
- **Against the figures:** at 20 km/h 6.7 / 7.1 / 14.1 → 2.06 m/s² (Model 3 / Y / Plaid; measured 2.1); most regen
  power 90 / 78 / 150 → 77 / 77 / 90 kW. `test221` now fails if any lands more than 10% off.
- **What moved:** economy run (Alpine) energy +1.5% / +1.0% / +9.2% (Plaid's regen 6.31 → 3.05 kWh); lap time
  −0.0000004% / +0.0009% / +0.000002%. WLTC, 0–100, top speed, ICE cars and hybrids (`hybRegenTable`) do not move.
- `test216`'s skidpad held speed with a fixed +0.15 throttle bias that assumed the old regen in an EV's one-pedal
  map (0.87 → 0.81 g with the cap); it now holds speed closed-loop (PI), where main and this build both give 0.86 g.
  Band unchanged (0.83–0.90).
- Left open: a garage-built EV takes the default; E-GMP and MEB have no preset to check against.
### Import-vehicle skill for researching real-car presets (build 377)

- New Cursor skill at `.cursor/skills/import-vehicle/`: when asked to import a real car (e.g. Ferrari F50),
  research sourced body/engine numbers, write presets, run accuracy bands (±25% power, ±35% matched 0–100 and top),
  fix honest input errors only, and report unachievable gaps with suggested actions.
- Includes schema/checklist/gap-report references, a JSON template, `validate-research.mjs`, and
  `check-accuracy.mjs`. Derive-do-not-fit is hard-coded; physics constants are never tuned to pass.
- `test230` checks the skill files and runs both scripts against the existing Ferrari F40.

### Power assistance, steering friction and the scrub radius in the stepped car (build 376)

- Plan small-physics step 4. `stepCar` now gives `s.handTorque` (Nm), what the driver holds at the hand wheel: the
  column load `-s.steerTorque` through a boost curve (a 1 Nm threshold, then a gain of 8 parking falling to 1.5 at
  speed, a 60 Nm ceiling; the shape after Pfeffer & Harrer, *Steering Handbook*; every number PROBABLE), plus 1.5 Nm
  of Coulomb friction (PROBABLE) against a turning wheel. A held wheel near the centre needs nothing: the dead band.
- On an FK8 at 80 km/h the assist takes 58–70% of a 4–14 Nm load (test229); at a 20 Nm load it takes 84% parking.
- The column load now includes each front tyre's longitudinal force on the scrub radius (equal forces cancel). No
  preset gives one, so every car takes 10 mm (Reimpell: −20 to +20 mm on passenger cars; PROBABLE); `scrubRadius`
  in a preset overrides it.
- Nothing reads the hand torque yet (for force feedback later), so the fingerprint is identical.
- Left open: a scrub radius by suspension type (no source gives one per type), a hydraulic or EPS curve per car, and
  torque steer (no preset gives shaft angles).

### A compound turbo's split off its design point (build 375)

- Each stage of a compound now balances on its own map: the LP shaft is the state, the HP stage settles where its
  own turbine supplies its compressor (at the LP outlet's pressure and temperature), and above target the gate leaves
  the HP stage only what the LP one does not make (Watson & Janota; Serrano et al., SAE 2008-01-0790). Until now the
  shafts were tied at the equal design split.
- On the Golf GTI's frame (large, 2.5 bar) the LP stage makes 14-16% of the ratio (in log terms) while spooling, 24%
  at 4000 rpm and 54-63% at 6000 rpm to the redline; the target holds once reached. The exhaust pressure solve uses the
  same split, with the LP wheel held to its tip limit.
- A compound now comes on boost as the frame alone does (1502 rpm on the Golf at 2.5 bar, was 1719): the HP stage no
  longer carries the LP shaft's inertia. Peak 311 hp (was 318). test179 updated to say so; test227 checks the split.
- Fingerprint identical (no preset is a compound).
- Open: the HP shaft's own inertia and bearing drag (it settles at once), an LP gate, and the LP turbine's sizing
  (scaled by D^2 from the HP housing, it can make the whole ratio itself at high flow). The guide's Greek for the
  changed limit line is stale (Greek paused).

### Camber and toe by heave and pitch in the stepped car (build 374)

Step 3 of `plans/small-physics.md`. Only `stepCar` changes; the fingerprint is identical.

- **Each wheel's camber and toe follow its own travel**, not only the axle's roll: the same curves by type (camber 1/fvsa a metre, the top inwards in bump; toe the roll steer's own, rs/(t/2), out at the front in bump). 20 mm of heave: strut −0.38°, wishbone −0.72°, M3 multi-link rear −0.57°; front toe 0.08° out. A solid axle or twist beam keeps its wheels' camber and toe in parallel travel. Reimpell, *The Automotive Chassis*, ch. 3; PROBABLE (`test228`, new).
- **The ESP's understeer reference reads the full roll**: its roll-steer share goes by each axle's roll on its springs with the tyres' give, worked out apart and matched by the stepped car within 0.2 %, no longer by the springs alone.
- **Tests updated in the open:** `test196`'s braking pitch (in neutral) now expects the springs' pitch less the anti-dive share, as `test223` works it out: it had failed since build 369, when the links began to carry part of the pitch (M3 −1.09° against the old −1.53°). `test201`'s outside camber adds the wheel's heave. `test203` at rest: a trace of bump steer as the body settles (under 0.001°, each axle's pair equal and opposite) instead of exactly none.
- **Left open, named gap (owner's decision):** the weight's own roll moment as the body leans (m g h_arm sin φ). It adds 9–10 % steady roll, but pushed `test170` past its caps (911 GT3 5.9 m against 4.9, Model 3 4.1 m); it lands together with the lap's `rollGrad`, which leaves it out too. Also open: the curves' own change with travel (linear here).
### The lap's torque and the race's energy price at the pack's own temperature (build 373)

Step 10 of `plans/small-physics.md`, build 346's follow-up.
- **The lap:** its torque curve stays the rated one (pack at 25 °C), and the lap's heat walk now scales the drive by the
  pack's power at its temperature over 25 °C (`evPackGain`). Warmer cells have less resistance, so where the pack's
  power is the limit the drive gives a little more: a Model Y up to +1.4% at 45 °C.
- **The race:** the pace grid keeps the cells' heat (at 25 °C, half charge) apart in its price; each step the race
  swaps it for the heat at the pack's own temperature and charge. 150 kW from a Model Y at 45 °C: 0.4% less energy.
- Fingerprint against `main`: only the three Teslas' lap times move, by −0.003 to +0.001% (Model Y 77.859 → 77.857 s).
  No top speed, ICE car or hybrid moves. `test226` (new) checks it.
- Left open: hybrids walk no pack temperature in the lap or the race, so nothing to read; the race's pace grid speeds
  and the motor bench stay at 25 °C.

### test174: ESP is judged at FMVSS 126's final run, where the Model 3 still spins (build 372)

- test174 failed since build 354: on its premium touring tyres the Model 3 no longer spins at 6.5 times the 0.3 g
  steering (116 deg of hand wheel) without ESP (yaw 0.01 of its peak 1 s on), so ESP had nothing to correct. That is
  the car changing as intended, not a bug.
- The ESP off/on comparison now runs at the rule's own final run (FMVSS 126 S7.9.4: the greater of 6.5 times or 270 deg).
  There ESP off spins (yaw 0.91 of its peak, 83 deg sideways) and ESP on holds it to 0.46 and 36 deg. The test now also
  asks that ESP off spins there. The pass checks at 5 and 6.5 times are unchanged.
- Left open: at 270 deg, ESP on still has yaw 0.46 of its peak 1 s on, past the rule's 0.35. The ESP is not tuned to
  pass there. That needs its own build.

### Tyre screech on the lap replay and the moose replay (build 371)

- The moose replay now screeches (with SOUND ON) by the powerslide's own test: while either axle is past the rear
  tyre's peak slip angle, atan(3μ/C), louder with v·sin α. On the MX-5 it sounds for 45 of 355 samples, never at the start.
- The lap replay records no slip angle (the lap solver is a quasi-steady speed profile with no yaw state), so it uses the
  closest derived quantity, each axle's use of its grip: where the limit binds (corner, traction, or a brake point at
  full use) the tyre sits at its peak, and the screech is v·sin α_peak; below the limit it is silent. On the MX-5
  it sounds on 275 of 442 points, all 223 corner points, no power points.
- Same synth path as build 362; no physics changed; fingerprint identical.
- Left open: the lap never goes past the peak, so the track screech marks the limit, not a slide; Greek paused.

### Rank several cars on a challenge (build 370)

- The CHALLENGES tab gets **RANK CARS**: add cars (this build, garage builds, factory cars; 12 at most) and press
  RANK. Each runs the selected challenge with the settings on screen, through that challenge's own solver, and the
  table lists them passes first, then by the challenge's own score: economy by energy drawn (fuel L × density × LHV
  from `FUELS`, or pack kWh × 3.6, in MJ, so engine cars and EVs share one scale), stage by time, moose by clear
  speed, skid pad by steady g, powerslide by peak β.
- Cars run one at a time; the page yields between cars, with a progress bar and CANCEL (heard before the next car).
- A challenge registers its score in `RUN_CHALLENGE_SCORES[kind]` (or `score` on its entry), so a new challenge
  needs no change to the ranking. No solver changed: the fingerprint is identical.
- Open: one car's solve still blocks the page while it runs (up to ~3 s for the powerslide's search); moving it off
  the main thread would need the solvers split into a Worker.

### Anti-dive and anti-squat in the stepped car (build 369)

Step 2 of `plans/small-physics.md`. Only `stepCar` changes; the fingerprint is identical.

- **The links carry part of the pitch.** Each tyre's longitudinal force reaches the body through its side-view swing arm with a vertical part (Fx e − T)/d, T the torque reacting on the body (drive through half-shafts, inboard brakes; a live axle's drive and outboard brakes react on the upright). The springs carry the transfer less that, and the front and rear parts together heave the body (jacking). Milliken & Milliken, *RCVD*, ch. 17.
- **Arms by type** (`SUSP_GEO` `svF`/`svR`, instant centre height and length; PROBABLE, Reimpell, *The Automotive Chassis*, ch. 3): strut 0.15/3.0 m front, wishbone and multi-link 0.20/2.5; rear strut 0.40/2.5, wishbone 0.45/2.5, multi-link 0.50/2.0, solid 0.35/2.5, twist beam its pivot 0.32/0.55. Brakes outboard unless a car sets `inboardF`/`inboardR` (none does).
- **Effect:** braking at ~0.45 g in neutral the M3 E46 pitches 0.90° (1.22° without the links), the MX-5 1.34° (1.75°): anti-dive 27 % and 23 %, both within 0.1 % of a reference worked out apart from `stepCar` (`test223`, new). Under power the M3's rear rises 2 mm (anti-squat) and its pitch falls 20 %; a front-driven strut car pitches more (its half-shafts' torque gives pro-lift).
- **Known gap, approved by the owner:** `test170`'s `OFF_KNOWN` caps raised, Civic Type R FK8 4.6 → 4.8 m and 911 GT3 (991.2) 4.8 → 4.9 m. The stepped lap's furthest off the line moved ~0.2 m (4.6 → 4.8, 4.7 → 4.9): its driver follows the lap's planned speeds without judging the car's own grip, and the links' pitch share moves the load in transients.
- **Left open:** the arm's change with travel, inboard brakes on presets that have them, the arms by the kit.

### Skid pad challenge on the CHALLENGES page (build 368)

- New challenge `skidpad` (`src/js/skidpad-run.js`): the stepped car (`stepCar`, `driveDriver`) round a 200 ft
  (60.96 m) circle, the pad Motor Trend and Road & Track report skidpad g on (Car and Driver uses 300 ft). The target
  speed is bisected until the car can no longer stay within 1 m of the line; the score is the magazines' figure,
  v²/(g·R) from the held lap's time, with the body's mean ay beside it and how it fails 1 km/h faster
  (WIDE / TIGHT / SPIN). Top-down replay of the judged lap with the powerslide's dashboard.
- First figures (lap g): MX-5 NA 0.82, Model 3 0.82, Civic Type R FK8 0.76, 911 GT3 0.98; every one fails WIDE
  one step up. Against the free references: Model 3 0.82 vs Car and Driver's 0.86 (their 300 ft pad), F-150 Raptor
  0.89 vs C&D's ~0.72 (the all-terrain tyre gap named in build 354).
- Left open: the driver's speed loop is proportional, so it settles just under its target (the lap time decides
  the score); ESC stays at each car's default; the 1 m lane is this game's, not a standard.
- Fingerprint (lap, 0–100, dyno): identical.

### A rain tyre's own wet grip (build 367)

- A rain compound's rubber now grips the wet better than a road tyre's, not only its grooves: the EU tyre label's
  wet grip index (Regulation (EU) 2020/740, ISO 23671), a road tyre taken at class B's middle (G 1.47) and the
  inter and full wet at class A's floor (1.55), both probable. Standing still on a properly wet track a rain tyre
  keeps 0.749 of its dry grip, a road tyre 0.71 as before.
- Only wet races move; dry laps, 0–100 and the dyno are unchanged. Open: each road compound by its own class, and a
  race rain tyre's real figure above class A (no label grades it).

### Regen power against measured EVs, researched (build 366)

- Research only; no number moves. `evRegenTable` (motor torque capped by the pack's charge power) against published
  regen: at 20 km/h the presets regenerate 6.7 (Model 3), 7.1 (Model Y) and 14.1 m/s² (Plaid) against ~2.1 measured
  on a Model 3 (SAE 2020-01-0883) and 2.5–4 on mainstream EVs (field study; E-GMP up to 0.4 g blended, MEB 0.3 g).
  The power cap is 90 kW (Model 3) and 150 kW (Plaid) against ~77 and ~90 kW published (probable sources).
- Left open, for the owner: the limit real cars hit is the maker's calibration, not the motor or the pack. A fix is a
  sourced rule per maker and moves every EV (the economy run most), so it is not made here. Findings and sources in
  `plans/vehicle-challenges.md`; `test221` prints the comparison and checks the gap stays named.

### A green baseline: test136 re-locked, test145 passes (build 365)

Step 0 of `plans/small-physics.md`. No physics changed; the fingerprint is identical.

- **test136** (the Teslas' locked motor figures) was failing since build 314. Run at each build, the moves come from
  three merged builds, each intended and each in its own entry: 314 (Model 3 stator 226 → 225 mm, MotorXP) moved the
  torque, knee, motor mass and peak hold (Model 3 424 → 426 Nm, 6627 → 6604 rpm, 55.18 → 54.66 kg, 37 → 29 s);
  315 (jacket cooling) the continuous power (Model 3 259 → 282 kW, Model Y 316 → 336, Plaid 708 → 750); 354
  (premium touring tyres) the Model 3's 0-100 (6.18 → 5.90 s). Re-locked to today's values, with the builds named
  in the test. The hybrids, the tail motor and the Wh/km had not moved past the lock.
- **test145** passes on `main` (7 min): builds 336 and 337 had already fixed what failed at build ~320.
- Left open, not physics: test42, test64 and test125 still fail on `main` (see the plan).
### Bump stops, droop, and bound and rebound damping in the stepped car (build 364)

Step 1 of `plans/small-physics.md`. Only `stepCar` changes; the fingerprint is identical.

- **Each wheel's travel ends.** Up to the bump rubber and down to full droop by the axle's type (`SUSP_GEO`: strut 70/80 mm, wishbone and multi-link 80/90, twist beam 85/95, solid axle 100/110; PROBABLE, Reimpell, *The Automotive Chassis*, ch. 5). Past bump a progressive rubber, F = kb x / (1 − x/25 mm), kb the wheel rate (PROBABLE); at its solid height and at full droop the wheel is stopped on the body, so a lifted wheel hangs from it.
- **Bound and rebound apart:** rebound 3× bound (passenger dampers ~3:1, Dixon, *The Shock Absorber Handbook*; PROBABLE), their mean the kit's damper, so the lap's quarter car is unchanged.
- **`test220`** (new): a 200 mm step reaches the rubber and stops at its travel (M3 95 mm, MX-5 105 mm); a 300 mm hole leaves the wheel hanging at full droop off the road for 140–160 ms, never past it.
- **`test205` updated, in the open:** a wheel falling into a 60 mm dip now falls against the rebound damping, so it is off the road 49–53 ms (44–47 before); its reference quarter car now uses the rebound damping too (51–55 ms).
- **Left open:** travel by the kit (a lowered car keeps its type's), the damper's blow-off, the tyre's own damping.

### v0.8, and the leftovers to v1.0 grouped (build 363)

- The title reads v0.8, reached at build 338 (handling phase G); the owner tags it.
- Owner's decisions: phase E's four open fitted numbers (`DIFF_ASYM0`, `KVCAP`, `TYRE_SLIP`, `TYRE_CC`) are rules until
  after v1.0, since they retire only when the lap, 0–100 and race run on the stepped car (driving-sim J, after the
  graphics engine). Water-to-air intercoolers, driving-sim H′ and I, the challenges and the guided build that sets
  values are before v1.0. The register now holds 6 open, 33 rules.
- `plans/road-to-v1.md` gets a grouped list of everything left before v1.0 (decisions 21–24).
- `test166` had failed on `main` since build 353: the moose driver's change moved `DRIVE_DRIVER`'s text. Its match is
  repointed; no number moves.
- `plans/small-physics.md`: the smaller physics leftovers planned in about 16 builds, starting with a green
  baseline (`test136`'s Model 3 motor figures are off their locks on `main`).
- Left open: the finish line's wording (owner still deciding).

### Sound on the S-route powerslide, with tyre screech (build 362)

- The powerslide replay now plays the engine (with SOUND ON): its recorded revs and throttle, on the engine's steady
  manifold pressure, through the same synth as the lap replay.
- New tyre screech for the length of the slide: on while either axle is past the slip angle of peak force (the same
  test the run uses to count the slide), louder with sliding speed (v sin α, full at 6 m/s). It is noise through two
  resonant band-passes near 1 and 2 kHz; the ~1 kHz squeal band is a probable figure, not measured here. On the
  MX-5 it sounds for 102 of 437 replay samples, and never on the approach.
- Left open: no screech on the track replay or the moose test yet; the Greek for the OPTIONS sound note is not updated.

### Dashboard on the S-route powerslide (build 361)

- The S-route replay now has the track view's analog dashboard in its lower-right corner: rev counter with gear,
  speedometer, throttle and brake bars, g-meter and steering wheel, all read from the replayed run.
- Left out on purpose: the power strip and the brake/tyre temperature cells, which the drift run does not model.
- Replay samples now also record rpm, gear, brake and the body's accelerations; no numbers move.

### Powerslide driver settings and a challenge info button (build 360)

- The explanation under each challenge result moved into an **i** button beside the Challenges heading.
- Powerslide gets **ENTRY** (BEST, or 30–50 km/h) and **METHOD** (AUTO, POWER-OVER, CLUTCH KICK, **FLICK**). The flick
  lifts and steers away, then sharply in, each phase lasting half the body's natural period (π·tauLoad) so the roll
  rebound arrives at turn-in; steer is the line's plus the front peak slip angle. FWD may flick (it lifts to rotate,
  power to straighten).
- At 40 km/h the MX-5 CLEARs with each method; the Civic Type R stays NO_SLIDE with each, flick included. Worst
  search: Civic on AUTO, 24 plans, about 2.7 s.

### Powerslide course and driver fixed (build 359)

- **The S-course had two gaps.** The straights after each corner were drawn at x = 0 and from x = 2R, so at R = 20 m the
  line jumped 28.9 m and 20.9 m; the car drove across them still scored as "in the corner". Now continuous (largest
  step 0.5 m), and the slide, β and countersteer scores count only the corners.
- **Countersteer had the wrong sign**: past the target slip it steered further into the slide. It now steers out.
- **The clutch kick no longer sets engine speed by hand** (it had reset the engine to 88% of redline every step, energy
  from nowhere). With the pedal down the engine revs itself through `stepCar`, then the clutch is dumped. Each corner
  has its own kick budget.
- **OFF now uses the body's swept corners** (length and width turned by the heading error, from the CG), not the front
  axle ± half track. A run that stays on the road but stops or times out is now **STALL**, not OFF.
- **The search is lighter**: a run times out at 3× the course at entry speed (was 60 s), and FWD searches its 12
  distinct plans, not 108. Worst case for the MX-5, all 108 plans: 3.6 s.
- Result: MX-5 and Mustang CLEAR (β 13.7/14.2° and 16.7/16.5°), Civic Type R NO_SLIDE. test219 now requires both RWD
  cars CLEAR and a continuous course. README and the Challenges guide page now describe the challenge.

### S-route powerslide challenge (build 358)

- New Challenges entry **S-Route Powerslide**: point-to-point S (straight, left 90°, short straight, right 90°,
  straight) on a 24 m-wide pad. The stepped car runs with ESP and TC off; the driver follows a drift line and holds
  body slip with throttle and countersteer (power-over, clutch kick if needed). Sources: Hindiyeh 2013, Velenis AVEC
  2010 — see `plans/drift-challenge.md`.
- Outcomes: **CLEAR** (sustained slide in both corners), **FADE** (only one), **NO_SLIDE** (finished without the rear
  past its peak — typical FWD without a handbrake), **OFF**, **SPIN**. Top-down replay with β readout.
- Checked: MX-5 and Mustang CLEAR; Civic Type R NO_SLIDE. Left open: handbrake, loose surfaces, FWD/AWD techniques.

### Moose run: tap the diagram to see the car from above, with its yaw axis, understeer and oversteer (build 357)

- A tap on the moose run's lower diagram switches between the front axle and the car seen from above, nose up, to true
  scale and angles: the yaw axis z through the CG with the yaw rate r, the pivot (the point on the centre line with no
  sideways velocity, x = −vy/r), each tyre's direction of travel and side force, the body slip angle β and the steer δ.
- Balance from the slip angles (Gillespie ch. 6): UNDERSTEER when αF > αR, OVERSTEER when αF < αR, NEUTRAL inside a
  0.5° display band, TRANSITION while front and rear slip opposite ways (swinging between lanes, where neither term
  applies). Two arcs ahead compare the car's path (r/V) with neutral steer (δ/L).
- Display only: the replay samples now also carry yaw rate, body velocity, steer and slip angles. No score moves.

### Moose replay: slow motion, a longer run-up and run-out (build 356)

- REPLAY on the moose run: 1×, 0.5× or 0.25× of real time (changing it restarts the replay).
- The replay starts 25 m before the first cones (was 10 m) and runs on to 100 m, 20 m past where the run is judged
  (70 m), so the car is seen settling after the exit. The score is unchanged: nothing after 70 m is judged
  (MX-5 still 68 km/h, test214).
- Fix: since build 353 the moose run's wheels started at rest instead of rolling at road speed (a merge left
  `s.w=…` inside a comment). Now set again, as before build 353.
- This is the replay work from the branch left unmerged after build 352, carried onto current `main`.

### Challenges: route maps zoom and scroll; the moose view shows the car's width on the road (build 355)

- Route maps (economy and stage challenges) now zoom with the mouse wheel or a pinch, scroll by dragging, and return to the fitted map on a double-click, like the track map. Hover still reads the point under the cursor at any zoom.
- Moose test, top-down strip: it now frames the course (−15 to 75 m) instead of 200 m, fills the three cone lanes as road, and draws the band the car's body sweeps (its full width along the path it drove) with the car as a true-size rectangle turned by its heading. The header gives the car's width and the three lane widths. No physics changed.

### Premium touring tyres for the Teslas and the Qashqai; the Raptor on street (build 354)

- New tyre class, PREMIUM TOURING: street's grip (μ 0.95), eco's rolling resistance (0.010), W-rated. Eco is now
  kept for slow, light, non-performance cars. The Model 3, Model Y and Qashqai e-POWER move to it: their factory
  tyres (Michelin Primacy 4; Continental ProContact RX / Hankook Ventus S1 evo3 ev; probable, from parts listings)
  grip like street tyres but roll like eco ones. Plain `street` raised the Teslas' Wh/km 9% past Tesla's figures and
  the Qashqai's WLTP fuel past its record. The F-150 Raptor moves to street.
- What that moved: Model 3 skidpad 0.80 → 0.86 g (Car and Driver 0.86), moose 71 → 73 km/h (TV 72), 0-100
  6.18 → 5.90 s (Tesla 6.1); Model Y moose 71 → 72; Qashqai 0-100 7.27 → 7.21 s (Nissan 7.9); Tech lap −1.7 to
  −2.2% on all four. Wh/km and WLTP are unchanged.
- Left open: the Raptor's skidpad was already high on eco (0.88 g against Car and Driver's ~0.72 on its BFGoodrich
  KO2s) and is 0.96 g on street. An all-terrain class is what it needs.
- test136 fails on `main` as well (locked motor figures); that is not this build.

### Moose test: the driver turns in sooner and uses the lanes' width (build 353)

- The moose driver tried twelve lines through the lanes' centres and bisected each line's speed. A Model 3 cleared
  only 56 km/h, at 0.63 g against its own skidpad grip of 0.80 g; Teknikens Värld cleared it at 72. The lines finished
  the move as the nose reached lane 2, the car lagged them by about 1 m, and its rear swung into lane 2's far cone.
- Now the driver picks from 48 plans: move across by x 20–28 m, use 0, 1/2 or 0.85 of each lane's spare width on
  the side that shortens the move, and track at the lap driver's gain (1.5/s) or a tighter one (2.5/s). The speed is
  raised 1 km/h at a time, as in the real test, until three speeds in a row clear with no plan (bisection assumed the
  clear speed rises smoothly with the plan; it doesn't).
- Best clear speed before → after: Model 3 56 → 71 (TV 72), Model Y 55 → 71, MX-5 NA 63 → 68, 911 GT3 67 → 79,
  Civic Type R 71 → 74, F-150 Raptor 65 → 72. Peak ay is now the car's skidpad grip (Model 3 0.81 g).
- Left open: the last 1 km/h on the Model 3 comes from its tyres. The `eco` tyre gives 0.80 g on the skidpad, while
  Car and Driver measured 0.86 g.
- A Land Cruiser with its CG raised to 1.1 m still rolls in 44 of 48 plans at 72 km/h, but the driver now finds a
  line that only clips a cone. So test214 checks the rollover at 77 km/h (km77's speed), where every plan rolls.
- A solve takes about 2 s instead of 1.

### Challenges: eco driver, fixed-time stages, moose failure modes and labelled diagram (build 352)

- **Eco driver** on the economy runs. From eco-driving research: accelerate at the engine's min-BSFC gear and torque
  (pulse-and-glide, Li et al. ACC 2011), shift up early (Saerens, via Linköping MSc), slow on fuel-cut engine braking;
  an EV accelerates at its motor's best efficiency and slows on regen. Blends 0/5/20/100% back toward the car's own
  limits, each capped to hit the target; the cheapest is kept (100% is build 341's plain cap, so it can only win).
  MX-5 Alpine 1.37 → 1.19 L, Hellcat Alpine 3.67 → 3.18 L, Model 3 Alpine 8.05 → 7.40 kWh, Dragon 2.25 → 1.85 kWh.
  The grid shows peak accel/decel, mean rpm on power, top gear and the blend used.
- **Fixed-time stages** on all six roads: one set time per road for every car (Golf GTI Mk7 min-time + 2%, rounded up
  to 5 s); slower is a **DNF**. The challenge list is grouped by kind.
- **Moose diagram** redrawn: the front axle from behind, to scale, true roll and camber; every arrow labelled in kN on
  one scale (W, m·ay(front) = −ΣFy, Fz and Fy per tyre). The replay starts 10 m before the cones.
- **Moose failure modes and fixed speeds.** ENTRY: best clear (ISO 3888-2 raises the speed until a cone falls), or
  72 km/h (Teknikens Värld's pass mark) or 77 km/h (km77's reference). Outcome CLEAR / CONE / SPIN (turned past 90°) /
  ROLLOVER: after a two-wheel lift the car tips as a rigid body about its outer tyres from the body's roll rate, and
  rolls when the CG passes over them (atan(t/2h)). Stock cars: no rollover or spin; the X5 M lifts two wheels at
  110 km/h. A Land Cruiser with its CG raised to 1.1 m (t/2h 0.74) rolls at 72 km/h. Best mode also says how it fails
  one step up.
- **Known gap:** stock cars clear 55–68 km/h, ~10 km/h under the magazines' typical 68–84 km/h, so at 72/77 every one
  fails by a cone. Not tuned; the driver line, steering rate and tyre peak grip are the suspects.
- **Docs**: README section, guide page *Challenges* (LV1–3 with picture), plan updated.
- Left open: regen strength vs measured EVs (research reminder in `plans/vehicle-challenges.md`; the Model 3 reaches
  ~6–7 m/s² total slowing vs ~2.5 m/s² regen in a field study); a true optimal plan (pulse-and-glide on the flat);
  hybrids on the engine path; per-car economy targets (a Plaid must run 389 s on Alpine, hence 1042 Wh/km). The long
  roads now take ~2–4 s to solve on the tab (Napoleon, Plaid). Greek for the new text is paused.

### Moose frontal diagram matches the free-body sketch (build 351)

- Challenges moose canvas redrawn as the owner’s front-view sketch: yellow body outline (rolls), blue wheel rectangles, red springs, cyan arrows for roll, CG lateral force (ay), Fz under each tyre and Fy at the contact patch. Live values still drive the motion.
- Left open: labels on each arrow; rear-axle view toggle.

### The app is renamed Pixel Powertrain, with a split-piston icon (build 350)

- The owner's decision (plans/road-to-v1.md, decision 19): the name is now **Pixel Powertrain** in the page title, the
  title screen, the header and version line, OPTIONS > ABOUT, the PNG reports, the share text, the web manifest, README
  and LICENSE. Past CHANGELOG entries and the GitHub repository keep the old name.
- New icon, the owner's draft B: a split piston, fuel half with a flame and electric half in cyan with a spark.
  `favicon.svg` is replaced and `assets/icon-192.png` / `icon-512.png` are redrawn from it (pixelated scaling). The
  service worker's cache name moves to v5 so installed copies pick the new icons up.
- Unchanged on purpose: the `pes.` storage keys and the save and share formats, so existing saves and links still load.
  `tools/stamp.mjs` reads either name on the version line, so it still finds the number on older `main` builds.

### A hybrid's engine is spun up before it fires, and runs down when it stops (build 349)

Step C of `plans/hybrid-electric/gas-sound-hybrid.md`, on the bench (DYNO tab). Replaces the stale build 298 PR (#244), ported to today's main.
- **Starting**, the engine is turned unfuelled until it fires: J dw/dt = Tc + Tf, Tf its motoring loss (`brakeTorqueRaw`, fuel cut), Tc a power-split's MG1 or a series hybrid's generator at full torque (at the crank T/ks, its rotor adding J/ks²), or what a P2's motor is not giving the shaft. It fires at idle (a P2 at the shaft's speed). It was at idle at once, fuelled.
- **Stopping**, the fuel is cut and the engine runs down instead of falling at a flat 4000 rpm/s: a P2's coasts on its friction, a power-split's or series hybrid's MG1 brakes it at full torque. The sound is heard until it is at rest (it muted at half idle).
- **The sound's speed returns to 0 when the engine is muted**, so a restart rises from rest.
- Left open: the crank's ~1 kJ is not drawn from the pack nor the stop's returned; MG2's cancelling of MG1's reaction on the ring is not modelled; the lap replay has no spin-up or run-down. Bench and sound only.

### The owner's decisions before v0.8, written into the plans (build 348)
- Docs only; no simulator number moves.
- v0.8 is reached at build 338 (handling phase G done). The known gaps of builds 329 (Mustang GT, `test204`) and 333 (FK8, `test170`) are approved.
- Before v1.0: the LS7, LS3, LT4 and Coyote's excess over their published power, and water-to-air intercoolers. The real-car scoreboard runs at the v1.0 gate.
- Suspension geometry stays by type for v1.0; a car takes its own only where it is published, never fitted.
- The app is to be renamed Pixel Powertrain, with a piston icon; the rename is its own build.

### Moose: EVs coast through the exit (build 347)

- After entry, throttle=0 on an EV is full regen. Model Y / 3 / Plaid scrubbed to a stop before the exit (~x 40–55) and still scored clear because exit cones were never reached.
- EV “throttle released” is now a coast (pedal that zeros motor torque). A clear run must also pass x ≥ 61 (exit gate).
- Also clears leftover CHANGELOG conflict markers from the 345/346 merge on main.

### The pack's resistance follows its temperature in the lap, the race and the WLTP cycle (build 346)

- Until now the lap, the race and the WLTP cycle all used the pack's resistance at 25 °C, even though they track the pack's
  temperature. Now the cells' I²R heat uses `packR` at the pack's own temperature: in the lap and the race as the pack
  heats from its 30 °C coolant, and in the cycle at the 23 °C the car is soaked at and tested at (UNECE GTR 15, Annex 6).
  The race's power limit at low charge (`evBmsPower`) reads the same temperature.
- With 100 kW drawn from a Model Y, the cells make 4.58 kW of heat at 25 °C, 4.30 kW at 45 °C and 8.85 kW at 0 °C. Its WLTP
  figure is 139.7 Wh/km at 23 °C, and a cycle run at 0 °C costs 141.3 Wh/km. A warm pack heats less, so the lap and the
  race reach the 50 °C cut a little later.
- Fingerprint against `main`: only the three Teslas' WLTP figures move, by +0.01 to +0.03% (Model Y 139.64 → 139.67 Wh/km),
  because 23 °C is a little colder than 25 °C. No lap, race, power or 0-100 figure moves: the factory packs stay below 50 °C.
- Electric work now has an order, written in `plans/road-to-v1.md`. The bench readouts were already done in build 285; this
  build is the first item. Next is a cell's sag and recovery as one RC pair.
- Left open: the lap's torque curve (`driveTorqueRated`), the race's pace-grid energy price and the motor bench still read
  25 °C. `test136` already fails on `main` (motor locks from build 224), which is unrelated.

### Challenges: moose avoidance (build 345)

- New CHALLENGES kind **Moose Avoidance** (ISO 3888-2): highest entry speed with no cone touched, same cone geometry and search as `test173`, via `stepCar`.
- Score grid: entry km/h, peak ay, peak β, lane widths. Canvas: top-down cones plus a frontal replay (body roll, wheel travel, Fz bars, Fy arrows, speed/ay/roll).
- Pace control hides on this kind. Frontal samples are recorded on the winning run only.
- Left open: skill track, skid-pad, multi-car ranking.

### Challenges: pace select and route hover (build 344)

- Pace control on CHALLENGES: **125% / 150% / 200%** of the car’s min-time (`chalPaceFactor`). Hover the open-road ribbon for distance, speed and incline at that point.
- Left open: hybrid economy path; lift-coast DP.

### Challenges: five real open roads (build 343)

- Five open `ROADS` from OSM routing (OSRM) + ASTER elevation: Tail of the Dragon (~18.9 km vs 18 km published), Big Sur mid-coast (~37.5 vs 38.1 km cut; full highway 114.6 km), Route Napoléon Digne→Grasse (~110 vs 116 km stage; full 314 km), Highland A85 Oban→Lochearnhead (~90.5 vs 91.6 km), Targa Piccolo open Cerda→Buonfornello (~57.6 vs 60 km of 72 km). Alpine Pass kept. Width modelled. Matching economy entries in `RUN_CHALLENGES`.
- Left open: speed-cap economy (not lift-coast DP); width not surveyed.

### Challenges economy: electric Wh/km and kWh (build 342)

- Mountain Economy accepts EVs: pack energy along the open-road profile (`motorLosses`, `packDraw`, regen), same stack as
  WLTP `evCycle`, with grade. Score is **kWh** and **Wh/km** (plus regen kWh). ICE litres path unchanged.
- UI shows one target time (not time and target together — the speed-cap solve matches them). Head and grid switch units by powertrain.
- Left open: hybrids on this challenge; lift-coast DP.

### Challenges page: mountain economy run (build 341)

- New Drive tab **CHALLENGES** (not TRACK): registry of solved vehicle tests. First kind is Mountain Economy on an
  open Alpine Pass road (~17 km, turns, climb, crest, descent). Target time is 1.25× the car’s own min-time
  (eco-rally: use the allotted time); score is litres / L/100 km. Fuel from the same `engineFuelAt` map as WLTP (warm oil).
- Open-path geometry (`catmullOpen` / `buildRoad`) is separate from closed circuits. A speed cap hits the target —
  named gap: not yet optimal lift-coast DP. (A pure “finish by T” limit would pick flat-out: hard braking is fuel-cut.)
  ENGINE career challenges are unchanged.
- Left open: skill / moose / skid-pad kinds, multi-car ranking, DP eco, open GPX, hybrid energy (EV done in 342).

### A plan for the guided build that sets values (build 340)

- `plans/guided-build.md` proposes the walk-through over the design cards: the ordered steps for piston NA, turbo,
  diesel, rotary, EV and hybrid cars, the field, limits and help for each, how the coupled fields are handled, what a
  goal hint computes and what it costs, the finish screen, and three builds with their tests.
- It ends with seven questions for the owner, each with a recommendation. No code changes; `plans/road-to-v1.md` links to it.

### The right column is back where it belongs, and the footer moves to OPTIONS > ABOUT (build 339)

- Since build 312 the PARTS page's brake block was missing its closing tag. The browser then nested the right column
  inside the left panel and dropped the footer into the right column, so every tab showed an empty column on the right
  with the footer text in it, and ENGINE CONTROLS, the lap dashboard and PERFORMANCE fell below the canvas. It also put the
  tyre-pressure designer inside the hidden brake block. Closing the tag fixes all of it.
- LIVE and DYNO now show ENGINE CONTROLS on the right again, and TRACK shows its lap-timing dashboard there.
- VEHICLE takes the whole width, because it has its own figures beside the car. Its PERFORMANCE panel sits below it.
- The footer is gone. Its text, with the build number, is now under a new OPTIONS > ABOUT section, which also covers the
  physics approach, offline use, the licence and a link to the source.
- Left open: `test125` already failed on `main` (folded LIVE OUTPUT is about 20% of its height, not the third it expects).
  It is unrelated to this change.

### Test 40 follows the compound turbo and the charge-heating floor (build 338)
- Test only; no simulator number moves. Two assertions were stale after builds 291 and 294.
- Charge heating: at 2.5 bar the medium frame is also just over its rating (load 1.04), so small and medium both sit on the compressor-efficiency floor (387 C). The small frame is now compared with the large one (201 C).
- Flow: a compound is two stages in series, so its rating (73.9 lb/min) is the larger LP wheel's: above a single (55.7), below a twin pair (111.3). The test said it must beat the pair.

### A factory engine holds its rated power, and the lambda sensor reads (build 337)

Two changes the owner asked for together, so one build carries both.

- **Cooling: a design point in place of the fitted rises.** The coolant's rise (34 °C) and the oil's (8 + 30 °C over it) were fitted, and put a factory engine at its own rated power past both wear lines. Now the radiator rejects heat in proportion to the coolant's rise over the air through it (the IAT slider), and a factory one holds the coolant at 112 °C at rated power in 49 °C air (120 °F, the ambient radiators are designed for: Toromont/Caterpillar). The thermostat throttles it below that, fully open 10 °C above its temperature (Stant: 15–20 °F). The oil sits 9 °C over the coolant at rated power: its 121 °C continuous limit (MIL-L-2104, US Army report ADA282838) at the same design point.
- **Oil wear starts at 151 °C, was 132 °C.** ASTM's Sequence IIIH test holds the sump at 151 °C for 90 hours and the engine finishes; 132 °C had no source. The OIL lamp is amber above 121 °C and red above 151 °C, and the oil slider reaches 170 °C.
- **Result (`test145`, 93 real engines, 120 s at peak power, 25 °C air):** none takes wear, was 26. Oil 96 °C median, 105 °C highest; the LS7's coolant 95 °C (was 116). `FULL_LOAD_KNOWN` is empty, and the test now also fails if an engine passes 121 °C of oil at its own rated power. A hotter day, a smaller radiator or more power than the radiator was sized for still run hotter.
- **Lambda sensor on the LIVE panel.** An engine with a catalyst and an ECU has one. Port injection: narrowband, shown as its Nernst voltage (derived from the exhaust's oxygen: 956 mV at λ 0.9, 450 at 1, 52 at 1.1) with RICH or LEAN. Direct injection and diesels: wideband, shown as λ (0.65 to air, Bosch LSU). No catalyst, or a carburettor: NO SENSOR. Of the factory engines 51 are narrowband, 41 wideband, 16 have none.
- **Fault when the tune is wrong.** A narrowband ECU can only hold λ 1, so a mixture set more than 3% off it at part load on a warm engine (the AFR slider, a hand-edited fuel map) stores P0171 (lean) or the new P0172 (rich), and the tile turns amber. A wideband engine may run lean; its fault is the mixture missing the map's target by 3% (a wrong VE table). No factory engine on its own map stores either (`test207`).
- **Moved.** Bench temperatures and wear only; no dyno, lap or race figure reads them. The fingerprint was not run.
- **Left open, and probable.** The 112 °C top-tank limit is the model's own OVERHEAT line, not a maker's figure, and the oil's 9 °C is the gap between two limits, not a measured rise. Still fitted: airflow from engine rpm (no dyno fan setting), the oil cooler's 0.6, the wear rates. The 3% is a game rule (a real ECU sets these codes when its fuel trim runs out, past 20–25%), and "direct injection means wideband" is a rule, not a per-engine fact: a designer choice of sensor would be its own build. No closed-loop trim: the sensor reports the mixture, it does not correct it. Greek is paused: the new strings and the changed guide lines are English only.

### A free-revving engine makes its heat again on a slow screen (build 336)

- **What was wrong.** Since build 327 the bench splits a slow frame into several steps. On the limiter the steps burn
  and cut in turn, and the cooling model read only the frame's last one. With an even count every frame ended at the
  redline, where the fuel reads as cut, so a free-revving engine made no heat at all: the oil sat at 96 C and the coolant
  at the thermostat (4A-GE at 20 frames a second). `test145` failed on `main` for it (13 engines "no hotter at full load").
- **The fix.** `stepEngine` keeps the mean burned share of the frame's steps (`state.burnFrac`), and the fuel the cooling
  system sees is the metered fuel times that share, at the redline too. The 4A-GE free-revving is back to 102.2 C of oil
  (102.0 before build 327). At 60 frames, where a frame is one step, the average is what it was.
- **Known gap, 11 engines wider.** `test145` steps at 20 frames a second, where the brake was unstable before build 327
  and bounced engines between the limiter and the load, so they read cool. Held steady, 11 more engines pass 132 C of oil
  at sustained peak power (GR Yaris, S2000, M3 E46, GT3 991.2, RS3, Hellcat, F355, 330d, Cummins 6.7, Sport quattro,
  C63). Build 324 at 60 frames already wore the five checked (GR Yaris, M3, Hellcat, 330d, C63). They join
  `FULL_LOAD_KNOWN` (15 to 26): it is the same gap, the lumped model's fitted temperature rises.
- **Moved.** No dyno, lap or race figure: none of them steps the bench.
- **Left open.** Deriving a factory cooling system's design point, which would empty that list.

### The LS7 takes its real valves (build 335)

Phase B, step 2, on the owner's ruling: build 330 held the LS7 back because its real valves push it past 10% over its published power.

- **`ENGINE_VALVES`:** GM LS7, 55.88 / 40.89 mm (GM, via Corvette Action Center: titanium intake 2.20 in, sodium exhaust 1.61 in), in place of the packing rule's 52.4 mm.
- **What moved (fingerprint):** the Corvette Z06 (C6) only: 536 → 584 hp against 505 published (+6.1% → +15.6%); 0–100 4.46 → 4.47 s (traction-limited); tech lap 71.81 → 71.79 s. Other cars change only their lap hash (the shared racing-line cache, build 287).
- **`test145` fails on `main` as well**, with the same 25 failures before and after (12 engines newly wear at full load, past `FULL_LOAD_KNOWN`; 13 run no hotter at full load than free-revving); the LS7's coolant at full load goes 114 → 116 °C.
- **Named gap:** the valves are GM's, so the excess lies elsewhere, most likely the cam or the intake (the LS3, held back in build 287, shows the same pattern). The LS3, LT4 and Coyote stay on the rule.

### The surface under each wheel of the stepped car (build 334)

Phase G, step 7 (`plans/driving-sim.md`). Only the stepped car changes, and only when a surface is given to it: the lap, 0–100, dyno and race do not read it, and `stepCar` without one does exactly what it did.

- **Kerbs and bumps are the lap's own.** `driveSurface(lap, gd, wet)` turns a circuit into plain data and `driveRoadAt` gives the height and grip under each wheel from where the car is: the 5 cm FIA kerbs of build 217 outside the track's edge, and ISO 8608's road at the roughness the lap already takes for the circuit (build 216), as 48 waves over the standard's band (0.011–2.83 cycle/m). A rear wheel meets what the front wheel of its side met.
- **Grip by surface, as a share of the tyre's own on dry asphalt** (`DRIVE_SURFACE`): wet asphalt 0.77, gravel 0.54 (Noon, *Engineering Analysis of Vehicular Accidents*, 1994: 0.50 and 0.35 against dry asphalt's 0.65, locked-wheel stops); dry grass 0.57 and wet grass 0.34 (Cenek, Jamieson & McLarin, Opus Central Laboratories NZ: a car locked from 40 km/h on rye-grass, 0.37 dry and 0.22 wet). Beyond a kerb, or the edge where there is none, it is grass.
- **`test206`**, on the M3 E46: the bumps' RMS height is 3.83 mm against the spectrum's 3.81; onto a kerb, the left front's load jumps 6696 N (tyre rate × height: 6697) and the rear's follows 96 ms later (wheelbase over speed: 95); a locked stop from 40 km/h takes 1.75× as far on dry grass and 2.94× on wet (measured shares: 1.76 and 2.95); with the left wheels on grass the car turns towards the asphalt. A lap of `tech` driven on its surface takes 77.85 s against 77.61 s smooth.
- **Probable, and marked so:** that the measured share holds for any tyre. The M3 stops from 40 km/h in 6.4 m on asphalt and 11.1 m on grass; Cenek's car, on its own tyres, took 17 m on grass.
- **Left open:** rolling resistance on grass and gravel (so a car coasting on grass does not slow more), a painted kerb's grip and its ribs, the bumps of grass, aquaplaning, a gravel trap (no circuit here has its run-off drawn: everything off the track is grass). The stability control still takes dry asphalt for its limit. Nothing in the interface shows the surface yet; it waits for the driving view.
### Each wheel moves up and down on its own in the stepped car (build 333)

Phase G, step 6 (`plans/driving-sim.md`). Only `stepCar` changes; the lap, 0–100, dyno and race do not read it.

- **Each corner is a quarter car.** The wheel sits between its tyre and its spring, with the unsprung mass already weighed from its parts, the wheel rate, the damper and the tyre's vertical rate (`quarterCar`, build 216/262). The tyre's load is now its own deflection, and it is zero once the wheel has left the road. The body heaves as well as rolls and pitches, and the anti-roll bar passes one wheel's bump to the other.
- **The road's height under each wheel is an input** (`u.road.z`, four heights). The surface itself (kerbs, roughness, grip) is G7.
- **`test205`**, on the M3 E46, Civic FK8 and MX-5: the road falling 60 mm under one front wheel leaves it off the road for 44–47 ms, the time a quarter car worked out apart from `stepCar` gives (45–47 ms); the wheel hop is 11.4–13.5 Hz (quarter car 11.6–13.8); the four loads add up to the weight.
- **No smaller step is needed.** At 0.5 ms the time off the road is the same within 0.5 ms, so the plan's second build (substeps) is dropped.
- **What moved, and the tests updated for it, in the open:**
  - The body now rolls on its tyres as well as its springs: 5.0–5.5 deg/g to the road, against the lap's 4.3–4.9 on the springs alone, which `test196` still holds within 2%. The outside front's camber follows (M3 1.39° against the lap's 0.98°); `test201` now expects the tyres' share.
  - Pitch stiffness is the springs on the tyres with the body free to heave, no longer the springs about a fixed centre.
  - **Sine with dwell, Model 3, ESP off, 6.5×:** it spun on `main` (yaw 0.82 of its peak 1 s after) and now recovers (0.18), at the same 15° sideways. `test174` asked that it fail there; it now asks that ESP on leaves it less sideways (12° against 15°) and with less yaw (0.14 against 0.18).
  - **Known gap `OFF_KNOWN` (`test170`), for the owner to approve:** the Civic FK8 strays 4.5 m from the line (4.3 m on `main`), so its cap goes from 4.4 to 4.6 m. The 911 GT3 improves from 5.0 to 4.7 m and its cap comes down from 5.1 to 4.8 m. Flying laps move by under 0.1 s.
- **Left open:** bump stops and the droop limit (the springs are linear without end), the tyre's own damping, bound and rebound damping apart, anti-dive and anti-squat, jacking, and camber and toe by heave and pitch. The ESP's understeer reference and the roll steer's share in it still use the roll on the springs alone.
### The port throat kept as a rule (build 332)

Owner's decision, phase B, step 2. No physics changed: only the register, its test and a code comment.

- **`THROAT_RATIO` (0.85) is signed off as a rule.** No maker publishes a factory port's throat diameter, so it cannot be sourced the way the valves were (builds 287, 330, 331). Heywood (ch. 5) puts intake throats at 0.8–0.9 of the valve, and the flow coefficient's 0.42 plateau (Taylor) is taken on this same 0.85.
- **After v1.0:** the throat from the valve and its seat (the valve less twice the seat width and overhang, on a 45° seat), per engine where a factory service manual gives the seat width.
- **Register:** 11 → 10 open (`tests/test166.mjs`). B2's `EV_RATIO` stays open while real engines still lack sourced valves.

### Five more real engines get their own valves (build 330)

Phase B, step 2 (`plans/road-to-v1.md`), done the way build 287 did it: one sourced engine at a time, so only that engine's cars move.

- **Added to `ENGINE_VALVES`** (intake / exhaust, mm): Chrysler 6.4 Hemi 54.36 / 41.91 (Dodge Garage's Gen III HEMI reference, 2.14 / 1.65 in); BMW S14 37 / 32; Honda B18C 33 / 28; Nissan RB26DETT 34.6 / 30.15; Honda K20C1 35 / 29. The last four are standard-size replacement valves (TRW, SuperTech, Ferrea, Brian Crower, Manley, GSC, Skunk2), marked (std).
- **What moved (fingerprint, 5 cars; the others only change their lap hash, the shared racing-line cache build 287 named):**

  | car | hp, rule → own (published) | 0–100 | tech lap |
  |---|---|---|---|
  | Jeep Grand Cherokee SRT | 474 → 510 (470): +0.9% → +8.5% | 4.73 → 4.64 s | 72.71 → 72.50 s |
  | Honda Integra Type R | 178 → 182 (200): −11.0% → −9.0% | 6.68 → 6.69 s | 75.77 → 75.72 s |
  | Honda Civic Type R FK8 | 300 → 303 (316): −5.1% → −4.1% | 6.01 → 6.00 s | 76.25 → 76.25 s |
  | BMW M3 E30 | 212 → 213 (197): +7.4% → +8.0% | 5.99 → 6.00 s | 75.09 → 75.10 s |
  | Nissan Skyline R34 | 386 → 388 (276): +39.9% → +40.6% | 4.63 → 4.63 s | 73.45 → 73.44 s |

  Peak power moved +0.5% to +7.6%. Mean error of the five 12.9% → 14.0%, worse, almost all from the Hemi, where the rule had happened to sit closer. The R34's 276 hp is Japan's gentlemen's-agreement figure; its gap is not the valves'.
- **Held back, their sizes in the code beside the table:** GM LS7 (GM: 2.20 / 1.61 in) would go from +8.3% to +15.6% over its 505 hp, the LS3's pattern (build 287): its cam and intake want a review first. GM LT4 (GM parts: 2.13 / 1.59 in): its preset gives no valve count, so it runs as a four-valve head; that wants fixing first, apart from this build.
- **`test176`** now checks that every listed engine reaches the engine of that name with its sizes, so a misspelt key cannot leave it on the rule unnoticed.
- **Left open:** `THROAT_RATIO` (0.85) cannot be retired by sourcing. No maker publishes a factory port's throat diameter for any of the 93 real engines; only aftermarket flow-bench figures for ported heads exist. It stays open in the register, and wants the owner's sign-off as a rule (Heywood ch. 5: throats at 0.8–0.9 of the valve). `EV_RATIO` and the packing rule stay for the ~80 engines still without sourced valves, including the LS3, LS7, LT4 and Coyote held back.

### Lift-off and braking in a turn, checked (build 329)

Phase G8 of `plans/driving-sim.md`: a test only (`test204`), no physics changed; the lap, 0–100, dyno and race fingerprint is identical.

- **ISO 9816 (throttle off in a turn, 40 m, 4 m/s²) and ISO 7975 (braking in a turn, 100 m, 5 m/s², brakes for 3 and 5 m/s²)** on five cars, steering and gear held, read 1 s after. The conditions are the standards' commonly quoted ones (probable: the texts are paywalled).
- **Lift-off, path curvature after/before:** MX-5 ×1.051 (tightens), Civic FK8 ×1.009 and Golf GTI ×1.029 (keep the line), WRX STI ×1.017, **Mustang GT ×0.990 (runs wide)**.
- **Braking:** every car tightens: at 3 m/s² from ×1.25 (Mustang) to ×2.89 (MX-5), at 5 m/s² from ×1.68 (FK8) to ×3.81 (MX-5).
- **New named gap, `LIFT_KNOWN` in `test204`, for the owner to approve:** the Mustang GT. Its friction diff is modelled 2-way (`diffCoupling`: the same locking on the coast as on drive), so engine braking holds its rear wheels to one speed and the line opens. With an open diff it tightens (×1.058). A 1.5-way or 1-way ramp would lock less on the coast; no ramp angles are published for it. The 911 GT3 (not in the five) does the same: ×0.947, ×1.041 open.

### Roll steer and compliance steer in the stepped car (build 328)

Phase G5 of `plans/driving-sim.md`. Nothing in the app reads `stepCar` yet; the lap, 0–100, dyno and race fingerprint is identical (5208 values).

- **Each wheel now steers a little** by the body's roll and by its own side force (`s.toe`). The figures are the middles of the measured ranges in "Summary of typical vehicle parameter measurements" (ResearchGate 329552571), the same for every car: roll steer front 0.05, rear 0.035 deg/deg (understeer); compliance steer front 0.19 deg/kN (understeer), rear −0.10 deg/kN (oversteer). `vehicle.rollSteerF/R` and `compSteerF/R` override them.
- **ISO 4138, constant radius (40 m), Civic Type R:** understeer 1.63 deg/g with no front compliance, 2.42 at the default, 3.31 at twice it; `car.Kus` (now including the toe) rises by the same steps. The summary's fleet measures 0.7–8.2 deg/g.
- **The test driver** steers for the front wheels' own angle on the road, adding back the toe it reads from the state.
- **`test170`'s known gaps grow, on the owner's ruling:** the FK8 strays 4.3 m off the line (4.0 before) and the 911 GT3 5.0 m (3.9). The driver takes the lap's speeds and doesn't judge the car's own grip; the gap closes with that driver. Lap times move under 0.3%.
- **Left open:** ESP still judges a spin by the rear slip angle. Judged by the yaw rate alone, it braked the MX-5 on 30% of a hot lap (31% without the toe) and the Mustang on 26% (28%), the MX-5's lap 93.0 s against 83.1 s; the likely cause is the reference's phase lead in transients (Bosch's own reference has a lag). No figures by suspension type were found published; aligning-torque compliance steer (front 0.4–1.6 deg/100 Nm in the same summary) and bump steer are not modelled.

Tests: test203 (new), test170 (updated); 168, 173, 174, 175, 190, 196–199, 201.

### The bench holds its speed at any frame rate (build 327)

- **What was wrong.** On LIVE and DYNO the RPM jumped constantly on a slow screen. The dyno brake pulls `brakeGain` Nm
  per rpm over its hold target, and the bench took one explicit step per frame. That step is stable only while
  `brakeGain·(30/π)/inertia·dt` stays under 2: above ~32 frames a second for a Corvette, 40 for the RS3, 59 for an MX-5.
  At 30 frames the RS3 swung 660 rpm and the MX-5 1700; at 20 frames 1790 and 3260. At 60 frames all were steady, which
  is why no test saw it.
- **The fix.** `stepEngine` now splits a frame into steps no longer than `inertia/(brakeGain·30/π)`, which take the
  overshoot out exactly once. The RS3 holds 4710.1 rpm and the MX-5 4813.6 rpm at 60, 30 and 20 frames (`test202`).
- **Why DIAGNOSIS and the fault codes showed nothing.** It was the bench's arithmetic, not the engine: both read the
  engine's physics, which was sound.
- **Moved.** No dyno, lap or race figure: the fingerprint does not step the bench. A transient on the bench at 60 frames
  now rings less on engines whose figure was above 1 (all of them, 1.1-2.0).
- **Left open.** The electric and hybrid benches (`stepMotorBench`, `stepHybridBench`) take their own steps and were not
  checked for the same fault.
### Camber and camber thrust in the stepped car (build 326)

- Phase G4 of `plans/driving-sim.md`, on the suspension types the lap already uses (owner's ruling on decision 3).
  `stepCar`'s tyres stood upright. Each wheel now leans by its static camber plus the body's roll, less what its
  suspension type recovers (`SUSP_GEO`), shown as `s.camber`. On a skidpad the outside front's camber matches the
  lap's figure within 2% (M3 1.25°, Civic FK8 0.52° against 0.51°, MX-5 0.99°).
- A leaning tyre pushes towards its lean. The stiffness comes from the brush model's own geometry: the cornering
  stiffness × a/(3R), a being the contact half-length that G2 already uses. That is 0.027 of the load per degree on
  a road tyre. It builds over the relaxation length, so a car at rest gets none. Marked probable: the brush model has
  no carcass, and I found no measured camber stiffness for a radial road tyre to check it against.
- **Left open, named:** the grip by camber. The lap's rule (`latCamberF`), applied in the stepped car, cost 1–6% of
  the skidpad grip. The test driver, who drives at the lap's speeds, then strayed up to 7.8 m from the line, and the
  Model 3 reached 31° sideways (`test170`). It waits for a driver that judges the car's own grip. Also left open:
  camber from heave and pitch, and camber's own aligning moment.
- **Known gap opened, in the open:** with the thrust, the Civic FK8 strays 4.05 m from the line in `test170` (3.9 m
  on `main`, limit 4 m). It is added to `OFF_KNOWN` at 4.1 m, as build 318 did for the same car.
- G3 is closed as done: build 317 delivered it (`driveBody`, `test196`).

### A factory exhaust's silencer, chosen apart from its header (build 325)

- **New field `engine.silencer`** (ENGINE tab, SILENCER, under EXHAUST): chambered, straight-through or none. Until now a
  factory exhaust's class set both its header and its silencer, so every preset with an equal-length header
  (`exhaust:'race'`) had a straight pipe, though each is a road car that passed drive-by noise rules.
- **23 real presets with `exhaust:'race'`** (S2000, M3 E46, GT3/GT4, F355, F40, McLaren F1, Enzo, Carrera GT, Murciélago,
  458, Huracán, 812, Viper, LT6, Integra/Civic Type R, Atom, BAC Mono, Radical, RD350LC, 918) now carry a straight-through
  silencer. No source in the presets says which kind, so each marks `silencer` unsure. The archetypes are unchanged.
- **AS THE HEADER** (the field unset) keeps the old mapping (stock → chambered, sport → straight-through, race → none), so
  older saved builds and share links load and sound as before. A designed exhaust part keeps its own silencer.
- The silencer still changes the sound only. Its back-pressure stays unmodelled (phase B6, waiting for measured data).
  The fingerprint is identical: it records no sound numbers.

### The catalyst and silencer, derived, read below a measured exhaust: held (build 324)

Phase B, step 6, second build: an investigation only. No physics ships; the code is build 322's, so the fingerprint is
unchanged. `catRampTop` stays open.

Built and measured, then held with the owner's agreement:
- **The cat as a brick**: 400 cpsi / 6.5 mil cordierite, its volume equal to the displacement (Concawe's test cars carry
  ~1–1.9×; patents US 11377993 and family prefer ≥1; unsure), 150 mm long; laminar flow in square cells (Shah & London,
  Darcy fRe 56.9, Hagenbach 1.43), channel entry and exit, and the cones. At the power peak it drops 7–10 kPa
  (NA) where the fitted plug gave 22–32 kPa.
- **The silencer as an equivalent pipe loss** (Watanabe et al., Honda R&D Technical Review 13-1): a chambered box as two
  Borda–Carnot expansions and contractions, 3 velocity heads (1–5 kPa); straight-through, its tube's friction; none, 0.
- **With `catRampTop` removed**, against the 98 real engines: power −1.4 → +4.9% signed, abs 6.7 → 9.0%, within 10%
  82 → 67; torque −2.5 → +0.6%. With Munjal, Vijayasree & Chaitanya's measured ~16 heads for one perforated cross-flow
  element as the chambered silencer: +4.1%, 70 within 10%.
- **It fails a measured figure.** A stock system reads 4–8 psi (0.28–0.55 bar) at full throttle (test46's source);
  the derived system gives 0.197 bar (today 0.334). Five real engines would peak at the limiter (test60) and a
  wastegated turbo's exhaust would sit below its boost (test58).

So the textbook element losses read too low on real systems: the loss the ramp stands in for is not found at those
values. Left open: measured back-pressure of factory silencers and whole systems (for example Neihguk, Munjal et al.,
SAE 2017, a production muffler measured on a vehicle across flow and temperature), and the gas temperature at the
silencer, which the model takes at the port.

What a search for measured silencer data found (none of it a primary measurement of a factory silencer):
- **The share points at the silencer, not the cat.** A ScienceDirect topic page (not verified: it refuses automated
  reads) gives modern car mufflers ~16 kPa, the cat ~30% of a system's loss, and muffler plus resonator 50–60% after a
  turbo. On a stock system of 28–55 kPa that is 8–16 kPa for the cat (derived: 7–10, about right) and 14–33 kPa for the
  silencer (derived: 1–5). In this model's velocity heads (1.2–1.8 kPa) the silencer would be ~10–20 heads, not 3.
- **Measured per-element losses span 1 to 16 heads by design**: under 1 for a three-pass double-reversal muffler
  (Munjal & Krishna, SAE 2013-26-0106), ~16 for one perforated cross-flow element at 7% porosity (Munjal, Vijayasree &
  Chaitanya, IJEMS 20, 2013; the head's reference pipe not confirmed).
- **The source that would settle it** is Neihguk, Munjal, Ram & Prasad, SAE Int. J. Veh. Dyn. 1(2), 2017: a production
  2.2 L muffler's back-pressure measured on the vehicle across flow and temperature. It is behind SAE's paywall.
- The 4–8 psi band test46 holds is itself a repair site's figure (AA1Car), and a trade article gives ~6 psi as the
  full-throttle limit; neither has data behind it.

Also found: the factory exhaust classes map a road car's `race` header
to no silencer (the map in `parts.js`), which is wrong for road-legal cars once the silencer carries a loss. test49
fails on `main` too (NaN vane blockage); unrelated to this build.

### The steering torque at the hand wheel in the stepped car (build 323)

- Phase G2 of `plans/driving-sim.md`. `stepCar` now gives `s.steerTorque` (Nm): each front tyre's side force acting
  behind the steering axis, Mz = −Fy·(t + n), through the steering ratio. Nothing else reads it yet, so the
  fingerprint is identical.
- The pneumatic trail t is the brush model's own closed form (Pacejka ch. 3), using the same model the tyre forces
  already use: a/3 at no slip and nothing in a full slide. So the torque peaks well before the side force does, and the steering
  goes light at the limit. The contact half-length a comes from the tyre's deflection under load, using the quarter car's
  existing tyre rate (≈0.10 m and t ≈ 33 mm at 4 kN on a 205/55R16; probable).
- Caster trail n = r·tan(caster). No preset has a caster angle from an alignment sheet yet, so every car takes 5°
  (road cars run 3–7°, Reimpell; probable). A preset can set `caster` in degrees once one is found.
- On an 80 km/h steer ramp, the unassisted torque peaks at 15 Nm (GR Yaris), 17 Nm (Civic FK8) and 8 Nm (MX-5 NA),
  at about half the steer where the front side force peaks (test199).
- Left open: power assistance (this is the column load before assist), steering friction, the scrub-radius moment of
  the drive force, and torque steer from unequal driveshafts. No preset gives shaft angles or a scrub radius, so torque
  steer is not modelled.

### What the catalyst's double count was hiding: the silencer (build 322)

Phase B, step 6, first of two builds: the investigation. No physics changes; the fingerprint is identical to build 321's.

The stock catalyst is counted twice: once as a plug in the exhaust back-pressure, and again as `catRampTop`, a fitted
loss of up to 5% of the charge ramped to the redline. Removing the ramp alone (build 244 tried it) lifts nearly every
engine 5–6%. Measured now against 93 real engines' rated power and torque:

| | Today | Ramp removed | Ramp removed, +~14 kPa back-pressure (diagnostic only) |
|---|---|---|---|
| Power, mean signed error | −1.4% | +3.6% | +0.9% |
| Power, mean absolute error | 6.7% | 8.1% | 6.8% |
| Within 10% | 77 | 66 | 77 |
| Torque, mean signed error | −2.1% | +0.5% | −0.8% |

- **What it hides is a loss that grows with flow.** Without the ramp, torque lands (naturally aspirated −5.1 → −1.5%)
  and only peak power runs high, so the ramp has been standing in for a missing top-end loss, while costing the
  midrange torque it should not.
- **That loss is the silencer.** `parts.js` already says its back-pressure is not modelled: the exhaust after the
  collector is pipe friction and the cat, ~2–9 kPa on a naturally aspirated engine besides the cat. Doubling the cat's
  plug (mean 15 → 29 kPa at the power peak) as a stand-in for a silencer brings the errors back, as above. That run is
  a diagnosis, not a fix, and is not shipped.
- **The cat's own plug is fitted too, and likely too high.** It is 17.5 velocity heads at the tailpipe speed for a
  stock cat (`restrict × 350`). A 400 cpsi, 6.5 mil brick of 118 mm × 150 mm on a 2.0 L engine at its peak, as laminar
  flow in square channels (Shah and London), drops about 5–7 kPa; the model gives ~22 kPa.

Left open, for the second build, which needs all three together:
- the cat as a part (cell density, wall, brick volume and length), its drop from laminar channel flow plus entry and
  exit losses, replacing `restrict × 350`;
- the silencer's back-pressure as an equivalent pipe loss per silencer type (Watanabe et al., Honda R&D Technical
  Review 13-1, 2001, model a silencer that way to ±2% of engine output), with a sourced loss coefficient;
- then `catRampTop` retired. The brick's size per engine still needs a source (one example: Concawe report 20/6's
  0.875 L engine carries 0.65 + 1.03 dm³ of catalyst).

### The stepped car's all-wheel drive by each car's own centre coupling (build 321)

- **What changed.** All-wheel-drive cars locked their two axles together off the brakes. Each sourced preset now has its own centre coupling (`CENTRE_DIFF`, `centreCoupling`):

  | centre | cars | source |
  |---|---|---|
  | Torsen T-3, 40:60, lock 0.25 | Land Cruiser 200, Amarok V6, Urus | Toyota technical FAQ; VW Australia; Lamborghini's launch figures. Lock from a Torsen T-3 sheet's "20–30%" (probable) |
  | epicyclic 47:53 with a viscous coupling | Delta Integrale Evo | Hagerty; evo |
  | open, 50:50 | Sport quattro | Audi media; its driver's lock isn't modelled |
  | rear-driven, a viscous coupling to the front | 993 Turbo, Diablo VT, Murciélago | probable |

- **Every other all-wheel-drive car** keeps the rule it had: an electronically controlled clutch, closed on the first slip and open under the brakes. That covers Haldex, xDrive, PTM, ATTESA, ACD, DCCD in auto, GR-FOUR, Quadra-Trac, the Raptor's 4A and the Focus RS. No maker publishes these clutches' control maps, so this is marked probable.
- **The mechanical centres also work under the brakes.** Under an unequal split, the engine sees the split-weighted mean of the wheel speeds (Willis) and each wheel takes its share of the torque.
- **The viscous rate** reuses the axle coupling's 110 N m s on the propshaft, so it is c × final drive² at the wheels. Probable: no maker publishes the plates.
- **The new test (test198)** checks each preset's type. On a GR Yaris launch, the axles part by 0.00 km/h locked, 0.04 with a Torsen, 0.33 with a viscous coupling and 5.7 open.
- **Other moves.** 0–100 km/h in the stepped car: Diablo VT 4.61 → 5.13 s, 993 Turbo 4.24 → 4.37 s, Sport quattro 4.49 → 4.58 s. The others are within 0.02 s. Fingerprint identical.
- **Left open:**
  - the centre coupling's own torque capacity, and any electronic map;
  - the Sport quattro's and Land Cruiser's driver locks;
  - the Land Cruiser 200 and the Amarok take 15 s and over 20 s to 100 km/h in the stepped car, the same as before this build. Not looked into.

### The anti-lock holds a wheel at the tyre's peak slip (build 320)

- **What changed.** ABS now releases a wheel's brake once its slip passes 1.0 × the tyre's peak slip (`absSlip`), not 1.3. The 1.3 had no source (build 264). The code's own citation, the Bosch Automotive Handbook, says the controller holds slip about the peak of the friction curve. This is the default on the DRIVER AIDS card too; a player can still set 1–3.
- **Closes build 318's known gap in test170.** The light inside wheel no longer runs past its peak on trail-braking:

  | car | off the line, before → after | limit |
  |---|---|---|
  | Civic FK8 | 4.1 → 3.9 m | 4 m |
  | 911 GT3 | 4.3 → 3.6 m | 4 m |

  `OFF_KNOWN` is now empty. Lap times move by 0.1 s or less.
- **Other moves.** Mustang GT stop from 100 km/h: 34.6 → 34.0 m. Fingerprint identical: the lap solver doesn't use the aids.
- **Opened in test174.** With its ESP loosened to 1.5 × espBeta, the Model 3 no longer recovers in the sine with dwell at 6.5 ×: yaw is 0.89 of its peak 1 s after the steering ends, against 0.16 before. The factory ESP still passes FMVSS 126 at 5 × and 6.5 ×.
  - Why: lifted off, the inner rear wheel slips under regeneration, and the ABS, which eases the regen, now holds that wheel at its peak slip and uses up the rear's side grip.
  - Real electric cars cut regeneration when the ABS acts; the model only scales it. That needs a source, so it's left for its own build.
  - Until then, the check asks only that the loosened ESP lets the car slide further.
### Phase B simplified: 10 of its fitted numbers kept as rules until after v1.0 (build 319)

Owner's decision: of phase B (`plans/road-to-v1.md`, the combustion-engine parts), only two steps stay as builds.

- **Still to build:** B2, each real car's own valves and ports (`THROAT_RATIO`, `EV_RATIO`); B6, the catalytic converter, whose loss is counted twice today (`catRampTop`). These two are the next builds.
- **Signed off as rules** (`plans/fitted-register.json`: 21 → 11 open): B1's idle per cam grade (`CAM.idleRpm`; build 260's attempt failed), B3's `TURB_WHEEL`, `SC_TYPE` and the vane ring (`VANE_R2/VANE_H`), B5's plenum volume and `INTAKE_SYS`, and B7's rotary and two-stroke breathing (`CAM.ampMul`, `CAM.loWiden`, `veBell`, `typeImep`). Each keeps the part that would retire it, now marked "after v1.0".
- **B4** (water-to-air and twin intercoolers per car) also waits until after v1.0.
- **Nothing moves:** no code changed; `tests/test166.mjs` now holds 11 open entries and the 10 new rules.

### The stepped car's axle differentials, each by its own law (build 318)

- **What changed.** `stepCar` coupled an axle's two wheels with a fitted `lock × 300 × Δω`. Each type now has its own law (`diffCoupling`), applied per driven axle after the wheels move:
  - open: no coupling;
  - clutch-plate LSD: a friction pack, holding up to preload + lock × axle input torque, the same on drive and coast;
  - viscous coupling: c × Δω, taken implicitly;
  - spool: always together.
- **Factory clutch-plate LSD:** preload 60 N m (probable), lock 0.37, from Porsche's published 37% overrun locking ratio for the manual 911 GT3 (991.2). A designed diff uses its own preload and lock.
- **Viscous rate** c = 110 N m s, from silicone shear: US 5,597,369's 24 plate pairs and 60,000 cSt fluid; the gap and plate radii are probable. Fluid thinning, heating and the hump are left out.
- **The new test (test197):** Civic FK8, full throttle in third on a 40 m circle at 70 km/h. Inside front wheel: open 203 km/h, viscous 84, clutch-plate 79, spool 79 (the spool's two wheels are equal).
- **Fingerprint:** identical. Only `stepCar` changed.
- **Known gap, in test170.** The test driver now runs wider:

  | car | off the line, before → after | limit |
  |---|---|---|
  | Civic FK8 | 2.8 → 4.1 m | 4 m |
  | 911 GT3 | 1.9 → 4.3 m | 4 m |

  - Why: an honest LSD lets the two wheels part under the brakes, because outboard brakes don't act through the ramps. On trail-braking, the light inside wheel runs to the anti-lock's limit (1.3 × peak slip, unsourced), and the tail steps out.
  - What didn't fix it: driver rules that ease the brake by slip, yaw rate or the friction circle, and rear select-low ABS.
  - What does: `absSlip` 1.0 (Bosch: slip held about the peak) brings both cars under 4 m. That is left for its own build.
  - Until then, test170 allows each of the two cars its build-318 distance (`OFF_KNOWN`).
- **Left open:** the four-wheel-drive centre diff, which needs each preset's type sourced. The FK8's real diff is a helical (gear-type) LSD; it gets the clutch-plate figures for now.

### The body rolls and pitches in the stepped car (build 317)

- Phase G3 of `plans/driving-sim.md`. `stepCar` moved the weight with a first-order lag at the ride frequency, so the
  car didn't lean or dive. Roll and pitch are now two damped states (`driveBody`), on the stiffness and dampers the
  lap already derives (`rollStiffness`, `quarterCar`). Whatever goes through the roll centres arrives at once, and the
  rest goes through the springs and dampers as the body moves.
- Steady, it gives the lap's own figures: roll gradient within 0.5% (M3 E46 4.52 deg/g, Civic FK8 4.34 against 4.32,
  MX-5 4.92), the front share of the transfer equal to `lltdF`, and pitch in braking equal to m·ax·h/Kp. On a step of
  the wheel the body now overshoots: 5-16% past its steady roll, and 14-31% with the roll damping halved.
- New inputs, both marked probable: roll inertia from NHTSA's measured inertias (Heydinger et al., SAE 1999-01-1336:
  roll radius of gyration 0.39 of the track), and pitch inertia m·a·b (dynamic index 1, Gillespie ch. 5).
- **Test changed, in the open:** with ESP off, the Model 3 now recovers from FMVSS 126's sine with dwell at 5× (10°
  sideways; on `main` it spun, 53°). It still spins at 6.5× (82°). With roll, the rear's load transfer builds through the
  body at 1.6 Hz instead of a lag. `test174` now asks for the spin at 6.5×.
- Left open: anti-dive and anti-squat (all pitch goes through the springs, so it is large: about 2° at 0.5 g), the
  weight's own roll moment as the body leans (left out by the lap's `rollGrad` too), and the tyres' vertical give.
- G1 (the differentials as parts) waits for this. Its honest road-car LSD frees the wheels under the brakes, and the
  test driver then loses the line on trail-braking (`test170`).

### Phase C simplified: its last 12 fitted numbers kept as rules until after v1.0 (build 316)

Owner's decision: close phase C of `plans/road-to-v1.md` (the electric and hybrid audit) now, without the 7-10 builds it had left.

- **Signed off as rules** (`plans/fitted-register.json`: 33 → 21 open): the motor's friction and windage (`MOTOR.mech`),
  the rest of `MOTOR_COOLING` (oil spray, slot, air fins, coolant temperatures), the pack's heat (`PACK.thermal`),
  the cells (`CHEM.cells`), the pack's overheads, `INVERTER`, `RETENTION.vTip`, `ACTIVE_TO_MOTOR`, `EV_BMS`,
  `IM.leakage`, and the EV and hybrid race controllers (`EV_RACE`, `HYB_RACE.margin`).
- **Nothing moves:** no code changed; each entry keeps the part that would retire it, now marked "after v1.0".
- **Left open:** the 10 files never read for fitted numbers (the register's `audit`: electric-car, hybrid,
  power-split, friction, sound and others) also wait until after v1.0, so v1.0's finish line does not cover them yet.

### The motor's cooling from heat-transfer correlations (build 315)

Phase C step 3 of `plans/road-to-v1.md`, the motor's cooling first (owner's choice). `MOTOR_COOLING` narrowed, still open.

- **Water jacket:** was 1200 W/m²K over the stator. Now a helical channel in the housing (10 × 6 mm, 3 mm ribs, 8 L/min
  of 50/50 glycol at 65 °C; size and flow PROBABLE): Gnielinski gives Re 12,500 and a 6,400 W/m²K film, the ribs act as fins.
- **Stator-housing contact:** was 2e-4 m²K/W. Now 0.01 mm of air (3.3e-4), measured under a cast aluminium housing
  (Staton, Boglietti & Cavagnino, IEEE TEC 2005). It now dominates: the core-to-coolant path is 2.2× the old one.
- **Air gap:** was 100 W/m²K. Now Becker & Kaye's Taylor-Couette Nusselt number with the speed: 43 W/m²K at rest,
  ~125 at 10,000 rpm on the Model 3's gap.
- **Spray and slot** keep the jacket (all three shared the 1200 before), so better cooling still runs cooler (test96).
- **What moved:** no lap time, 0-100, cycle or dyno. The fingerprint moves only the three Teslas' drive score and lap
  hash (the motor's temperatures along the lap). Continuous power: Model 3 253 → 282 kW, Model Y 314 → 336, Plaid 699 → 750, Prius 49 → 61, Qashqai 144 → 180,
  Ioniq 69 → 114, 330e 98 → 107, 918 103 → 132. Peak hold: Qashqai 148 → 278 s, Prius 105 → 125 s, Model Y 82 → 102 s.
- **Open:** oil spray's and slot cooling's coefficients (no measured source found yet), air cooling's fins, the coolant
  temperatures, the jacket's channel per real motor; `MOTOR.mech` and `PACK.thermal` are the next builds.

### The motor's stator diameter as a part (build 314)

Phase C of `plans/road-to-v1.md`: `MOTOR.statorShape` retired (`plans/fitted-register.json`: 34 → 33 open).

- **STATOR DIAMETER** (advanced, ROTOR & STATOR card; the front motor has its own). Until now every stator was the
  bore over 0.67. The teeth and yoke still take what the flux needs (build 293); the slot gets what is left, so a
  wider stator holds more copper: Model 3 rotor at 210 / 225 / 260 mm gives 9.7 / 4.0 / 1.5 mOhm and 47 / 55 / 75 kg.
  The card shows the copper's current density at full current (Model 3 33 A/mm², the Ioniq's 10).
- **Why not Pyrhönen's Table 6.2, as the plan said:** its densities (4-6.5 A/mm², 35-65 kA/m) are continuous ratings
  for industrial machines; the presets run 10-40 A/mm² at peak, so the table would have made every motor several
  times too big. The owner chose the diameter as a part instead.
- **Presets:** the Model 3 takes MotorXP's 225 mm (was 226); the Model Y and Plaid magnet motors share it (PROBABLE).
  The others are unpublished and keep the old rule's value, rounded (Model Y front 210, hybrids 226-301; `unsure`).
  Everything moved by 0.2% or less (fingerprint, electric and hybrid cars: Plaid 1065 → 1064 hp, Prius cycle
  4.45 → 4.46 L/100 km).
- **Left open:** a design saved before this build is filled with the bore over 0.67 (`OD_FILL`), in the build
  and the form. The hybrids' real stator diameters want sources. The guide shows liquid cooling's
  10-30 A/mm² (Hendershot & Miller) but nothing enforces it. Heat is limited by the thermal model.

Tests: test194 (new); test166 (open count), test149 (one help line changed, its Greek updated).
### Tyre pressure as a part (build 313)

Phase D of `plans/road-to-v1.md`: the tyre's pressure, the first of its two builds (the part; `TYRE_KZ` goes next).

- **The PARTS tab sets TYRE PRESSURE**: cold pressures front and rear (80-350 kPa), fitted from the VEHICLE tab's new
  TYRE PRESSURE choice. Unfitted, every car stands for 230 kPa cold (`TYRE_P_REF`, a mid-size car's placard; PROBABLE).
- **What it sets**: the tyre's vertical stiffness in proportion to the pressure (the pressure term of Rhyne's relation,
  2005), so the wheel hop and the road's load swing; the rolling resistance as pressure^-0.4 (SAE J2452's form, Grover
  1998; PROBABLE), the axles by their load; in the race, the aquaplaning speed (Horne) from the lower axle's pressure,
  hot at the compound's working temperature (constant-volume gas law), in place of the compound's listed pressure.
  E46 M3 at 300/200 kPa: stiffness 268 -> 349 kN/m front, 285 -> 248 rear; Crr 0.0130 -> 0.0127; 0-100 5.600 -> 5.595 s.
- **No factory car moved**: fitted at 230/230 it changes nothing, and no preset carries one (fingerprint identical,
  5208 values).
- **Left open:** grip and the tyre's rated load (`tyreRatedKg`) do not read the pressure; the contact patch's size and
  the carcass's own stiffness with no air (Rhyne's constant) are not modelled. Next: retire `TYRE_KZ`'s one pressure.

Tests: test193 (new); test120 lists the new kind.
### Brake balance as a part (build 312)

Phase D of `plans/road-to-v1.md`: brake bias, the last of the wings-and-bias step.

- **The PARTS tab designs a BRAKE BALANCE**: a balance bar (share of the pedal to the front), the front and rear master
  cylinder bores, and the rear caliper (pistons a side, their diameter) and rotor. Fitted from the VEHICLE tab's new
  BRAKE BALANCE select, it replaces the rear brakes each car has sized to the R13-H line; the front calipers and rotor
  stay the brake kit's.
- **Each line's pressure is the bar over its bore**: p = 2 × bar share × (19.05 / bore)² × 100 bar, so a 50/50 bar on
  two 0.75 in cylinders is the single cylinder's 100 bar (0.75 in the common race size: PROBABLE). The front share is
  then the hydraulics' own, f / (f + r). Starting from the car's own brakes gives its current share (E46 M3: 66.58%).
- **The lock order shows**: with no ABS the front reaches its grip at μ fW / (fH − μ h/L) and the rear at
  μ (1 − fW) / (1 + μ h/L − fH); the preview says which locks first, warns below R13-H's 0.8 g, and draws the classic
  front-against-rear braking diagram.
- **What it moves**: the share and the brake force feed the lap's per-axle braking, the rotors' heat split and the
  driving model. With ABS and brakes stronger than the tyres (the M3's 1.67 g against ~1.2 g of grip) each axle is held
  at its grip, so the lap does not move; with brakes short of grip it does (at 1.0 g of capacity, 30% front costs the
  M3 0.26 s on Mixed). The pedal box adds $800 (race catalogues, $500–900: PROBABLE).
- **No factory car moved**: fingerprint identical (5208 values).
- **Left open:** the straight 100–0 stop still pools the four tyres' grip (it does not read the share); a proportioning
  valve (the road car's knee-point valve) is not modelled; the driver's pedal force is the fixed 100 bar push. There is
  no fitted table to retire after this part: the factory rear is sized by one rule (R13-H) for every car.

Tests: test192 (new), test120 (the part kinds).

### Spark retard heats the exhaust; past its furthest retard the ECU enriches, then lowers the boost (build 311)

- The work a retarded spark does not do now goes down the exhaust (energy balance in `exhaustHeatFrac`, at the torque
  path's own phasing loss). Before, EGT did not depend on spark at all. On the 2.0 turbo at 4000 rpm, 15° of retard
  takes EGT from 1051 to 1133 °C; the TwinAir at 1500 rpm (16.5° knock retard) runs 974 °C, was 887 °C. The exhaust the
  knock model reads (residual gas, back pressure) is read at the spark being tried.
- An AUTO ECU whose end gas still knocks at its furthest retard (burn centred ~45° ATDC) now enriches, to λ 0.78 at most
  (the factory curve's own floor), then lowers the boost until it no longer knocks (`knockLimitBoost`, solved per engine
  like the torque limit). Only on its own derived spark table and factory fuel map; FIXED timing or an edited table gets
  no knock control, as before. No preset reaches the furthest retard, so this acts on player builds only.
- Fingerprint: no preset's peak power, torque or 0–100 moves. The hotter exhaust moves back pressure and residual gas
  slightly: 673 values by at most 0.13% (Prius cycle fuel 4.459 → 4.453 l/100 km; TwinAir 0–60 mph 9.520 → 9.525 s).
- Left open: rich mixtures do not cool the exhaust in this model (the release is capped at stoichiometric), so the
  retard floor is not limited by exhaust temperature; doing that would cut boost on presets whose modelled EGT is already
  over 950 °C at best spark. The turbine's shaft balance and the catalyst check still read the exhaust at best-torque
  spark. An NA engine past its floor still only knocks (no load cut). The boost limit is solved at the bench's intake air.
### The differential as a part (build 310)

Phase D of `plans/road-to-v1.md`: the differential, the first of its two builds (the part; the table it stands beside
goes next).

- **The PARTS tab designs a DIFFERENTIAL**: a clutch-plate (ramp) LSD with its preload, ramp angle, friction faces a
  side, plate mean radius and ramp radius. Fitted from the VEHICLE tab's DIFFERENTIAL (under MY PARTS), it takes the
  factory diff's place.
- **Its lock is the ramp's statics**: the drive through the cross-shafts' V-notches squeezes the plates, so the torque
  held between the wheels is preload + L × drive, L = 2 × faces × μ × plate radius × cot(ramp) ÷ ramp radius, bias
  (1+L)/(1−L) (Milliken & Milliken, RCVD). μ 0.10 for plates in LSD oil (PROBABLE). The starting diff (60 N m, 45°,
  3 faces a side, 40/40 mm) locks 60%, bias 4.0.
- **What it puts down follows**: the light wheel holds its share, the heavy one at most the locking torque more, so the
  usable share is (open share + preload ÷ axle grip) ÷ (1 − L), at most 1. With no lock it is the open diff exactly.
- **No factory car moved**: no preset carries a designed diff (fingerprint below).
- **Left open:** the wheels' load asymmetry (`DIFF_ASYM0`, `DIFF_CAMBER`), the factory table's traction, scrub and lock,
  and the stepped car's coupling gain stay fitted; the part's scrub in a corner is the table's, read across at its lock.
  A coast ramp (1.5- and 2-way) is not modelled: nothing yet reads the lock off the throttle. Next: retire the table.
- **Found for the next build:** the table's clutch-plate LSD (lock 0.80) keeps 85% of the axle's grip at 1.2 g on the
  E46 M3, where the starting design (lock 0.60, bias 4) keeps about 15%: the table's lock is far more generous than its
  ramp could give. Retiring it will move every car with a factory LSD.

Tests: test190 (new).
### The check-engine lamp: OBD-II fault codes on the bench (build 309)

The FAULT lamp under LIVE OUTPUT was a placeholder since build 254. It is now the check-engine lamp (`src/js/obd.js`).

- **Six generic codes (SAE J2012)**, each set by a condition the simulation already has, at a threshold it already uses:
  P0324 knock past what the ECU's retard holds (`KNOCK_TARGET`), P0217 coolant over 112 °C (the wear model's OVERHEAT),
  P0171 λ > 1.05 under boost (its LEAN/BOOST), P0300 misfire (spark lost past the dwell limit on a weak 12 V, or valve
  float), P0420 a warm engine with no working catalyst, P0562 the 12 V side under 11.6 V.
- **OBD-II lamp rules (CARB 13 CCR 1968.2)**: seen once, a code is pending (amber); seen again in the next drive cycle (the
  next STARTER after at least 20 s of running), it is confirmed (red). A misfire over 10% flashes the lamp at once. Three
  clean cycles put it out and keep the code as history. Each code keeps a freeze frame. Click the lamp for the list;
  CLEAR CODES, RESET or a rebuild erase it.
- **Moves no number**: diagnostics only read the state. The fingerprint is identical.
- **Left open**: the hold times and the misfire rates (2% to set, 10% to flash) are game rules; real ones are set per
  engine by its maker. No limp mode yet, no codes in races or laps, none for an EV or the hybrid's electric side, and no
  boost codes (P0234/P0299), which need a boost target the ECU can miss. Greek for the new text is paused.

### A guided build for the learner: three questions give a real car, each part explained (build 308)

Phase G, last build. GUIDED BUILD, the title menu's sixth item, asks what kind of car, what budget and what matters
most (the quickest, the lightest or the cheapest), and offers the real car that answers them, with up to three others.

- **Each part explained**: the engine's size and type, its induction, the driven wheels, gearbox, tyres, brakes,
  suspension and mass, each with a line on why a car like this has it and the tab where it can be changed.
- **BUILD THIS CAR** loads it with its own engine exactly as the FACTORY CAR picker does, on the VEHICLE tab, where every
  part stays open on its card. No number in the sim moves (it only loads existing presets).
- **The budget is the sim's own build price** (engine.cost + vehicle.cost), $12,250 (Trabant) to $129,133 (918 Spyder).
  Pricing a car means working out its engine, about 1 s each, so `tools/car-prices.mjs` writes the list to
  `src/js/car-prices.js` (the owner's choice over pricing live); `tests/test188.mjs` re-prices all 100 cars and fails
  if the list is stale. Re-run the tool after any change to a cost or a preset.
- "Quickest" and "lightest" read the maker's published 0–100 and curb mass; a car without one ranks last.
- Open: it picks among the real cars rather than composing a car from parts; the new strings have no Greek
  (translations paused), so `test123` expects GUIDED BUILD in English on the Greek menu.

### Electric and hybrid sound is quieter and stops with no torque; POWER OFF switches the whole car off (build 307)

- The motor's voice was too loud and shrill, and whined even at zero throttle: the inverter's PWM tone (10–16 kHz) played
  whenever a magnet motor was fitted, standing still included. It now grows with the current and stops with no torque
  asked, as an inverter blocks its pulses then. A magnet motor standing with no torque is silent (was a steady whine).
- The stator-mode boost around 2.4 kHz is at most 2× (was 4×), the PWM level 0.03 (was 0.05), a magnet motor's slotting
  with no torque 12% of full (was 35%), and the overall level 0.20 (was 0.35). These levels are chosen by ear, as before.
- POWER OFF / STARTER on an electric car or a hybrid now switch the whole car off and on (READY). Off: the motor gives no
  torque, a hybrid's engine stops and the controller cannot restart it, nothing charges or draws, nothing is heard. Before,
  they were disabled on an EV, and on a hybrid only stopped the engine (which AUTO could start again). Guide updated.
- Tests: test114 (silent at no torque, no PWM tone, not heard when off), test162 (EV and hybrid power off and on).
### The front wing as a part (build 306)

Phase D of `plans/road-to-v1.md`: the front wing, the same way as build 291's rear wing.

- **The PARTS tab designs a FRONT WING**: span, chord, angle, camber, end plates and its height over the road, in the
  rear wing's editor. Fitted from the VEHICLE tab's FRONT AERO (under MY PARTS), it takes the kit's place, on the
  front axle; the rear's kit or wing stays.
- **The road under it is derived**: its induced drag is the free wing's times φ = (16h/b)²/(1 + (16h/b)²)
  (Wieselsberger 1921; McCormick, ch. 9), so it works at AR/φ. The starting wing (1.51 × 0.25 m, 6°, 6% camber,
  100 mm plates) at 100 mm works as AR 12.9 against 6.8 in free air: ClA 0.41 → 0.46, CdA 0.026 → 0.019, 87 kg of
  downforce at 200 km/h. At 400 mm it is within 2% of the free wing.
- **No factory car moved**: no preset carries a designed wing (fingerprint below).
- **Left open:** the chord-wise ground effect, the venturi under a wing within a tenth of its chord of the road that
  adds suction and then stalls it (Zerihan & Zhang 2000), is not modelled, so a very low wing reads short; the
  bumper's flow is not either. The splitter stays a kit (`AERO_FRONT`), as do the kit cars' wings, until written as
  parts; brake bias is next.

Tests: test178 (front wing added), test120 (part kinds).

### The ECU's VE table is editable: its estimate of the air, used only to meter fuel (build 305)

Phase G, second build. With the fuel map on AUTO, a load × rpm grid of volumetric efficiency now sits under the spark map,
on the same breakpoints. As the owner decided, it is the ECU's *estimate*: the engine's real VE stays derived from its
cam, ports, runners and plenum and is never edited.

- **Fuel is metered by it.** The ECU injects (estimated air) ÷ (target AFR), the engine burns its real air, so the
  burned AFR = target AFR × real VE ÷ table VE. The fuel map stays the target. Power, exhaust temperature, knock, fuel
  flow and emissions all follow from the existing mixture models; no new constant.
- **Untouched, it moves no number**: it opens filled with the derived VE and the engine reads no table (fingerprint
  identical to build 304). On the default engine at 4543 rpm, +0.1 bar (real VE 97%, target AFR 12.6, 166.9 Nm): a cell
  at 82% burns AFR 14.9 and makes 160.5 Nm; at 112%, AFR 10.9 and 143.6 Nm. Cells more than 5% off target are red.
- Once a table is edited the engine reads it interpolated, so between breakpoints it carries the table's own error, as
  a real ECU's does: at most 1.4% off target on the default engine (6800 rpm, 0.4 bar).
- RESET MAP returns the derived table exactly; a hand-tuned table is saved with the build; diesels (quantity-metered)
  and MANUAL mixture show none.
- Open: the real VE's exhaust-scavenging term reads the exhaust temperature at the *target* mixture, not the burned
  one (the loop is closed once); no closed-loop λ trim corrects a wrong cell at part load, as a narrowband O₂ sensor
  would; the new interface strings have no Greek (translations paused).

### The ECU's spark map is editable (build 304)

Phase G, first build. With the ignition on AUTO, a load × rpm grid of spark advance now sits beside the fuel map, on the
same breakpoints.

- **It opens filled with what the model derives**: best-torque advance, or the knock limit where the end gas will not
  survive it. While no cell is edited the engine reads that derivation directly, so an untouched table moves no number
  (fingerprint identical to build 303, 5208 values).
- **An edited cell is the advance the engine runs**, interpolated between cells, with no knock control. The physics
  answers it: on the default engine at 4500 rpm and full load, 10° of retard drops torque from 166.9 to 156.0 Nm, and
  advancing it to 42° from the derived 26.5° raises the knock index to 49 against its limit of 40. Knocking cells are shown in red.
- RESET MAP returns the derived table exactly. A hand-tuned table is saved with the build, and a build loaded without
  one runs the derived table. Diesels show no spark map.
- Decided with the owner for the next build: the VE table will be the ECU's *estimate* of VE, used only to meter fuel,
  alongside the existing fuel map (the λ target). The burned λ will be the target λ × true VE ÷ table VE.
- Open: the new interface strings have no Greek (translations paused).

### Wet grip comes from the water film and the tread (build 303)

Phase F, step 3: `wetKeep`, a share of dry grip fitted per compound, is gone. The owner chose Horne's hydroplaning speed
with the tread's grooves over Gallaway's speed equation, which barely reads the tread (to the power 0.06).

- **The water.** The film's depth comes from Gallaway et al. (FHWA-RD-79-31, 1979): the rain, the circuit's width as the
  drainage path, a 0.6 mm texture and a 2% cross fall (both PROBABLE). A properly wet race's 10 mm/h (a weather rule)
  gives 0.22 mm on a 12 m track. A damp track's water stays in the texture.
- **The grip.** A wet road leaves 0.71 of dry grip at low speed (Wong, Table 1.3: 0.5–0.7 wet against 0.8–0.9 dry).
  Faster, the water lifts (v/Vp)² of the load (Horne, NASA TN D-2056: Vp = 6.35√p km/h), on the share of the patch
  its grooves cannot clear (film over film plus groove volume). Afloat, 15.8% is left (Fwa). Each compound's tread
  depth, void and pressure are in `RACE_TREAD` (PROBABLE, from makers' listings).
- **What moved (the race only; the lap, 0–100 and dyno are untouched).** Over a Spa lap, a share of dry grip: sport
  0.66 → 0.65, semi 0.52 → 0.53, slick 0.36 → 0.29, full wet 0.82 → 0.61–0.64. A road car's own tyres now about match a
  full wet, so the Civic, MX-5 and GT3 (on semis) start a wet race on their own tyres; a slick car still calls wets.
  `test71`'s wet start is now "the compound its own lap reads best", and a wet lap on the short circuit is 19–32% slower
  (was 9–22%).
- Open: a rain tyre's compound has no wet advantage of its own (only its grooves); the lap's grip is averaged over
  the dry lap's speeds, not re-solved; the tread depths, voids, pressures, texture and cross fall want sources.

### The motor's saturation, field weakening and iron loss come from its circuit under load (build 302)

Phase C, steps 1 and 2 finished together (the owner's choice): `SAT_K`, `V_DROP`, `CPSR`, the 0.7 field-weakening
current and the iron's 80/20 split were constants set on the Model 3. They are gone (`plans/fitted-register.json`: 37 → 34 open).

- **The circuit under load.** Build 292's magnetic circuit is now solved slice by slice round a pole, with the stator's
  current in it: the gap and a tooth on M270-35A's curve, the yoke on its own flux, the magnets' line, and the pole piece
  over the V carrying the q-axis flux across (its depth from the V's angle, 20° to the surface, read off MotorXP's
  section: PROBABLE). Out come the torque, ψd and ψq, and the teeth's, yoke's and gap's flux. Slot leakage and
  end-winding leakage (Pyrhönen 4.3, λw 0.3, PROBABLE) add to the voltage.
- **What follows from it:** saturation (torque per amp falls 5% from a quarter to full current on the Model 3);
  reluctance torque (the best angle leans 29° to −d, 461 Nm against 398 on the q-axis at 953 A); the knee where full
  current meets Vdc/√3; field weakening to the voltage above it, and the power past it is the motor's own.
- **Iron per part:** the teeth and the yoke each at their own peak flux at the point, and the rotor's loss from the
  slot ripple sweeping its surface (Carter's β, Pyrhönen 3.1.2), heating the rotor, not the core.
- **An induction motor** keeps its saturation point (`IM_SAT_K`, moved into its own `IM.leakage` entry) and its 3× range:
  its cage cancels the torque current in the main path, so the slice model does not apply.
- **Re-matched (unpublished values, as builds 292-293 did):** Model 3 950 → 850 A (422 Nm, Tesla 420), Model Y rear
  700 → 640 A (328, 326); turns Ioniq 33 → 30 (168 Nm, 170), Prius MG2 103 → 92 (163, 163), Qashqai 26 → 23 (325,
  330), 330e 55 → 50 (263, 265).
- **What moved:** WLTP Model 3 119.7 → 117.6 Wh/km, Model Y 141.4 → 139.6, Plaid 165.7 → 160.2; Ioniq 4.80 → 4.74 L/100 km,
  Qashqai 5.76 → 5.65; 0-100 Model Y 4.52 → 4.48 s. Model 3 peak hold 19 → 37 s, continuous 266 → 259 kW. Plaid
  1441 → 1519 Nm (unpublished, not re-matched). The 918's front motor now stops pulling where its voltage runs out
  (14,000 rpm), so its declutch speed and matched reduction follow its own top speed (`motorTopRpm`).
- **Named gaps, left open:** the Model 3 makes 481 Nm at its measured 953 A against MotorXP's 430 (+12%; it was 444):
  the rotor's hub and ribs taken as ideal iron and the V's angle are the likeliest causes. Past the knee the power
  rises: the Leaf peaks at 113 kW (80 rated), the hybrids' motors at 114 / 70 / 195 / 108 kW against 32 / 53 / 140 / 80
  (the packs cap them in the car). The Leaf's best between 5000 and 9000 rpm is 95.4% (ORNL >97%). The Prius burns
  4.29 → 4.46 L/100 km (Toyota 4.14): its MG2 runs far past its knee at speed, where the derived weakening takes more
  current and the teeth keep their peak flux. Each is a cap in `test96`, `test117` and `test119` that may only shrink.
- **Tests:** `test184` (new); `test96`, `test98` (the default motor's winding peaks 151 °C on the short lap, cut 0.8%),
  `test112`, `test117`, `test119`, `test136` and `test139` re-locked in the open; `test166` 37 → 34. The guide's motor
  physics page describes the solved circuit (its Greek is stale; Greek is paused). `test145` fails on `main` too.
- **Left for the owner to decide (beyond the register):** a fast-charge curve; the pack's temperature in the lap, cycle
  and race; a cell's sag and recovery; ageing; an inverter junction temperature; wound-rotor, reluctance and axial-flux
  motors; and bench readouts the model already computes (loss split, C-rate, sag, an induction motor's slip).
### The help shows a value at its lowest and highest real example (build 301)

Redoes #206 (build 251) on today's code; #206 was too far behind to merge.
- Press **?** on BORE, STROKE or COMPRESSION and the help draws the cylinder twice to one scale, at the lowest and the
  highest value a factory engine uses (the slider's first and last ticks), with both power curves on one pair of axes.
  REDLINE shows the curves alone, since its cylinder would look the same.
- On the VEHICLE tab, WHEEL DIA, TYRE WIDTH and TYRE ASPECT draw the tyre's section at both ends of the real range, to
  scale, with its diameter and sidewall.
- Nothing is drawn by hand: each side is the form's own preview with only that field changed, and the form, the live
  engine and the state are put back afterwards (`plans/designer-diagrams-in-code.md`; the icon brief, not yet started,
  is `plans/designer-art-brief.md`).
- Left open: a rotary has no cylinder to draw, so its fields show no comparison. Tyre width and aspect change only the
  drawing, not the car (their grip effect needs the car rebuilt). Front tyre width is left out: the section drawn is
  the rear tyre's.

### Diagnosis notes vs faults — factory cars are not all lumpy (build 300)

Redoes #201 (build 249) on today's `main`. Build 248's diagnosis marked most factory cars "NOT RUNNING SMOOTH" because race-cam lope and a peaky band were warnings, and because `engine.lumpiness` folds diesel clatter into the same number the sound uses.

- **Faults** (valve float, knock past the ECU, damage) still mark it not smooth. **Warnings** are an unfair cell (cold oil, overheat, as-tuned under best-power, low voltage). **Notes** cover design character: race-cam lope, a clearly peaky band (< 25% of redline, was 35%), weak low-end (< 40, was 55), piston speed, cooling, petrol VGT, emissions, reliability, an EV's short peak hold.
- **Lope is cam overlap only** (≥ 50°). Diesels are no longer flagged as lumpy idle. A GT3 that lopes shows DIAGNOSIS — NOTES, not NOT RUNNING SMOOTH.
- test158 now sweeps the 100 factory cars: 0 not smooth, 0 diesels with lope, 25 race-cam notes. Nothing the simulators produce moved; this only reads them.

### The pit lane costs what its length and limit take from each car (build 299)

Phase F, step 4 of `plans/road-to-v1.md`, the pit lane; `RACE.pitLoss` (one 20 s for every car and circuit) is retired.
- **The loss is derived** (`racePitLoss`): the lane at its 60 km/h limit, half before the box and half after, against the
  car's own solved speed over the same stretch, plus braking into the lane at the tyre's grip and the stop and launch at
  the box from the car's own standing start. A Civic Type R or a 911 GT3 loses 11-19 s (Spa 11-13 s, where the lane's
  entry half crosses the Bus Stop chicane; the Nordschleife 19 s).
- **The lane's length** is 400 m, the middle of the published lanes (281-426 m), except where a circuit's own figure is
  found: Albert Park 281 m, Bahrain 426 m (both probable, secondary sources). No table of every circuit is published,
  and the figures that are differ by where they measure from (Interlagos: 380 m and 1140 m).
- The strategy, the wet-tyre call and the race log read the car's own loss. The 60 km/h limit, the crew's 6 s and
  2.5 L/s stay rules.
- Open: each real circuit's lane length; the lane's own line (it runs beside the track, not on it).
- Fingerprint: only the race moves. `tests/test182.mjs` checks the derivation.

Tests: test182 (new); 71, 79, 166, 51, 73.

### The track and race picture keeps its frame rate when zoomed out (build 298)

No physics changed; only how the picture is painted (`track-scene.js`).
- **Why it dropped frames:** zoomed out, the whole circuit is in view, and all of it (about 1000 strokes and 700 fills)
  was painted again every frame, though only the cars move.
- **The still part is kept.** When the camera does not move (fully zoomed out, or paused), the ground, road and
  scenery are painted once and copied; only the cars and the weather are drawn each frame. On an emulated phone
  (4x slower CPU) a frame fully zoomed out went from about 66 ms to about 28 ms, the same as zoomed in.
- **Less detail where it is under a pixel.** Below 3 px per metre the rail posts, the trees' glow and trunk and the
  single tyres of a stack are not drawn. The lap's coloured line is one stroke per run of a colour (442 strokes to
  about 85). Part-way zoomed out a frame went from about 70 ms to about 55 ms.
- **Open:** part-way zoomed out the camera still moves, so nothing can be kept, and it is still the slowest view.
  The times are from a desktop browser slowed down, not a phone. No fingerprint was run: nothing a result reads changed.

### A power-split or series hybrid's engine is heard where the lap runs it (build 297)

- **The lap replay played the wrong engine.** On the TRACK tab a Prius's or an e-POWER's engine sounded on its full-load line whenever the throttle was open, and idled off it, while the lap's fuel had it on its best line at the power it actually gave (the shaft's power less the pack's), and stopped off the power. The sound now reads the same engine power as the fuel (`psEnginePower`, shared), so the two agree: on the Prius's lap the engine runs at 379 of 442 points and is silent at the other 63, at the best line's speed exactly.
- **Its load moves.** The replay records a 1 bar manifold for a direct drive, so the sound's load was flat. It is now the share of full-load torque the engine makes at that speed (`steadyMapAt`'s law): 0.20-0.94 bar round the lap.
- Both sound models (SYNTH and GAS) follow it, and the guide's ENGINE SOUND text says so. Nothing the simulators produce moved: the fingerprint is identical, and the lap's fuel is the same to the last bit.
- Left open, in `plans/hybrid-electric/gas-sound-hybrid.md`: an engine start or stop has no spin-up or run-down (C); a P2's lap has no electric stretches to be silent in, because the lap model has none yet.

### A hybrid's engine on the bench is heard at its own throttle (build 296)

Step B of `plans/hybrid-electric/gas-sound-hybrid.md` (the plan arrives with step A, PR #241).
- **The sound reads the engine's throttle, not the pedal.** In AUTO, HOLD and CHARGE the ECU sets the engine's throttle
  (`H.thrE`); the sound read the pedal, so an engine charging with the pedal up was heard as on a lift: the turbo's whine
  unloaded, the overrun's crackle and the blow-off armed. It now reads `H.thrE` through `withEngThr`, as the bench's
  engine physics already did. On the 330e in CHARGE, pedal up: the sound hears 0.23 (was 0), the whine 4x louder.
- SPORT and ENGINE are unchanged (the engine's throttle is the pedal). Sound only; the fingerprint is identical.
- **Left open:** steps C–E (start and stop spin-up, each mode checked, the worklet idle while muted).

Tests: test180 (new); 114, 74.

### The tow and dirty air come from the cars' own aero (build 295)

Phase F of `plans/road-to-v1.md`, the wake; the plan for the phase is reworked with it.
- **The tow** is the drag a following car loses, from the PATH platoon tests (Zabat et al. 1995, figure 9: 0.76 of its
  drag one length back, 0.84 at two, none past ten), turned into speed through the car's own drag and power. At 70 m/s
  an M3 gains 3.2% 10 m behind (was ~2%), 0.4% at 40 m.
- **Dirty air** is the downforce lost behind a 2017-21 Formula 1 car (44% at 10 m, 35% at 20 m), turned into corner
  speed through the car's own downforce: a 911 GT3 loses 1.4% one length back at 50 m/s, a car with no downforce
  nothing. It was 1.5% for every car.
- Kept as rules (owner's decision): the racecraft numbers and a 1.5% spray loss in the wet. The tyre's heat, grip window
  and wear wait until after v1.0: a derived heat model took a Civic's tyre to 329 C, because where the slip heat goes
  needs the share of the patch truly touching the road, which no source gives.
- Open: the pit lane's loss (next build); the car ahead's own saving within a length; the wake in braking. The downforce
  figures are a single-seater's, as no closed car's are published.
- Fingerprint: only the race moves; laps of the four-car race -0.3% to +0.2%. `tests/test79.mjs` checks the tow and
  that a winged car loses more in dirty air.
### A compound turbo is two stages in series (build 294)

Phase B, step 3 of `plans/road-to-v1.md`: `TURBO_CONFIG`'s last multiple (a compound's 2.30 of one wheel's flow) is retired.
- **The frame is the high-pressure stage, fed by a low-pressure turbo** sized for it: the two split the target's pressure
  ratio equally and choke at the same mass flow (Watson & Janota), so the LP wheel is (s / sqrt(T1/T0))^(1/2) of the
  frame's, s = sqrt(PR). The choke flow is the LP wheel's; its turbine and housing scale with it.
- **The exhaust runs through both turbines**: the LP nozzle sets the pressure between them, the HP nozzle (pulses
  included) the manifold's; the gate bypasses the HP turbine. The shafts are tied by the equal split, so the inertia is
  both cartridges' (the HP one referred to the LP shaft) and so are the bearings.
- **What it does** (Golf GTI's frame at 2.5 bar): 318 hp against the single's 245, exhaust 4.2 bar at 5500 rpm against 7.2,
  full boost from 1720 rpm against 1500. At 1 bar the compound is worse (189 hp against 211): two turbines in the way.
- **Left open:** the stages hold the equal split off the design point too (a real LP stage lags its HP one); the LP turbine
  has no gate and sees no pulses; a compound runs its housing, not a vane ring. `TURB_WHEEL` per real car is next.
- No preset is a compound; the fingerprint is identical.

Tests: test179 (new), test166 (updated); 177, 168, 172, 51, 73.

### The motor's stator is drawn from the flux it carries (build 293)

Phase C, step 2 of `plans/road-to-v1.md`, first part: the stator's slots stop being a fixed share of the stator.
- **The teeth and yoke are sized from the magnets' flux.** Each tooth is as wide as carries the air gap's peak field at 2.0 T, and the yoke is as deep as carries half a pole's flux at 1.5 T. The slot is what is left between the bore and the yoke. The densities are the top of the permitted ranges in Pyrhönen, *Design of Rotating Electrical Machines* (2nd ed.), Table 6.1: salient-pole synchronous, the column the book pairs magnet motors with. An induction motor takes the asynchronous column (2.1 T and 1.7 T). `SLOT_SHARE` and `TOOTH_BAND` are gone. A saturated tooth's field allows for the flux that runs down the slot beside it (apparent against real tooth flux density, Pyrhönen 3.5).
- **Against the Model 3's teardown:** the tooth comes out 4.24 mm wide (about 4.4 measured off MotorXP's drawing). The phase resistance is 3.86 mΩ (measured 4.75; it was 3.08). The back-EMF is 43.5 V/krpm, 3.6% over the measured 42, where build 292 had 41.8. The yoke is about 4 mm deeper than the real one (21.1 against 17.7 mm), because the Model 3 runs its yoke above the table's range, at about 1.85 T.
- **Presets re-matched to their published torque,** by what they were matched with before, since neither is published. The Teslas' inverter currents: Model 3 1000 → 950 A (422 Nm, Tesla 420), Model Y rear 720 → 700 A (324 Nm, Tesla 326). The hybrids' turns: Ioniq 28 → 33 (170 Nm, Hyundai 170), Prius 95 → 103 (163, Toyota 163), Qashqai 24 → 26 (326, Nissan 330), 330e 46 → 55 (263, BMW 265). The pancake hybrid motors lost the most flux: their deep slots put a long saturated tooth in the magnets' circuit.
- **What moved, against `main`** (147 values, electric and hybrid cars only): 0-100 within 0.05 s (Prius 11.35 → 11.30 s, Toyota 10.6); WLTP: Model 3 119.6 → 119.7 Wh/km, Plaid 166.3 → 165.7, the hybrids 0.3-1.1% less fuel. Bigger, on the scorecard: the peak hold, because the winding has less copper and heats faster: Model 3 52 → 19 s, Model Y 114 → 72 s, Plaid 19 → 12 s. Continuous power: Model 3 291 → 266 kW, Plaid 808 → 745 kW. The 2012 Leaf's efficiency peak moves to 97.4% at 7000 rpm, inside ORNL's 5000-9000 rpm island, and its knee to 2805 rpm (Nissan 2730).
- **Not done, and why.** `SAT_K` was not set again on the Model 3's 430 Nm: that would tune a constant to a test, and it cost the induction motors efficiency. So the Model 3 makes 444 Nm at 953 A, and `test96` allows 5% (was 3%). The outside diameter is still the bore over 0.67 (`MOTOR.statorShape`, narrowed). With it, a 4-pole magnet rotor needs a yoke that leaves its slots shallow, about 7 mm on a 156 mm rotor: a designer would grow the stator instead. Table 6.2's current densities would set that, in a later build. The iron loss still uses one density, 1.5 T, not the teeth's 2.0 and the yoke's 1.5 (`MOTOR.ironShare`): reading them would take most of the iron's heat into a rotor that the 80/20 split keeps cool. The register stays at 41 open entries.
- **Tests:** `test136` re-locked (old → new in its header). `test146`'s locked resistance 3.083 → 3.860 mΩ. `test96`: back-EMF and torque within 5%, and the peak hold asks a water jacket to last at least as long as air, not longer: the winding reaches 180 °C in about 25 s, before its heat gets through the core to the coolant. `test100` compares the induction motor with a 6-pole magnet motor of the same size, as magnet motors are built, not a 4-pole one (see above). `test117` floors tightened. `test149` expected the phone's results bar at the screen's bottom edge, which has not been true since build 261 put the section bar there. It now checks that the bar sits on the section bar. It floats 7 px above it, because the CSS reserves 58 px for a bar that measures 51 (left as found).

### The motor's magnets are real bars, and their flux is worked out (build 292)

Phase C, step 1 of `plans/road-to-v1.md`, done together with the start of step 2 (the steel's magnetisation curve), as the owner chose.
- **The air gap's flux is derived.** `FLUX_KM` (0.85 of the magnets' remanence, set from the Model 3's measured back-EMF) is gone. Each pole is now a V of two magnet bars. Their flux runs through a magnetic circuit: the magnet as a straight line (recoil permeability 1.05 for NdFeB, 1.1 for ferrite), the air gap with Carter's factor, saturated steel bridges, and the stator's teeth and yoke on M270-35A's typical magnetisation curve (EN 10106 grade table), with the yoke integrated along its sinusoidal flux.
- **Checked against the measurement it used to be set from:** the Model 3's back-EMF comes out at 41.8 V/krpm (measured 42, MotorXP) and its torque at 953 A at 426 Nm (430). Its magnets are MotorXP's teardown sizes: 33 × 6.5 mm bars, two a pole, in 21.5 mm segments down the stack.
- **New on MAGNETS & TOP SPEED (advanced):** MAGNET THICKNESS (mm) and MAGNET WIDTH (% of the pole), defaulting to the Model 3's 6.5 mm and 84%. The magnets' mass comes from these sizes, where it was 6% of the rotor's volume (2.2× for ferrite): the Model 3's is 2.5 kg, and ferrite is now its own density (4900 kg/m³).
- **What moved** (fingerprint, 142 values, electric and hybrid cars only; no combustion car moved): Model 3 424 → 422 Nm, 119.6 → 119.0 Wh/km, motor 56.1 → 55.2 kg; Model Y 541 → 538 Nm, 0-100 4.55 → 4.56 s; Plaid 1408 → 1428 Nm, 166.3 → 165.0 Wh/km. The hybrids' 0-100 times are 0.005-0.05 s quicker (Prius 11.35 → 11.30 s, Toyota 10.6), and on the WLTP cycle they burn 0.6-0.9% less (Prius 4.33 → 4.29 L/100 km, Qashqai 5.80 → 5.77; `test117`'s floors tightened to match). At the same turns the hybrids' motors gained 3-6% torque. The three whose torque is published were re-matched by their turns, which are not published: Prius MG2 100 → 95 turns (164 Nm, Toyota 163), Qashqai 26 → 24 (330, Nissan 330), 330e 48 → 46 (263, BMW 265). Ioniq 166 → 171 Nm (Hyundai 170). A ferrite rotor of the default size gives 14% less flux than before.
- **Left open, and why.** The bridges' widths (1 mm, and 2 mm at the V's root) and the slot opening (2 mm) are usual sizes, marked PROBABLE: the teardown's drawing is too coarse to read them. The stator's proportions are still fixed (`MOTOR.statorShape`): they give the Model 3 a yoke about 3 mm thinner than its own, so its yoke reads 2.0 T against about 1.9. That is step 2's next build, which sizes the teeth and yoke from the flux. `SAT_K`, `V_DROP` and `CPSR` stay. The iron loss still uses one flux density, not the teeth's and yoke's own. A magnet is never checked for demagnetisation. The guide's Greek for the motor's physics page is now stale (Greek is paused).
- **Tests:** 96, 97, 100-114, 117, 119, 136-140, 142, 146, 147, 149, 150, 152, 157, 159, 162, 164, 166, 172, 176, 51, 73 run. `test136` and `test139` re-locked, with old and new numbers in their headers. `test136`'s tail motor has 55 turns, not 40: its thin yoke now saturates, which pushed its knee past a sixth of its top speed. `test96` checks the Leaf's ~97% island at 5000-9000 rpm, not where the single best point falls: the map is flat there, and the best now lies at 3000 rpm by 0.01 point. `test166` holds 41 open entries. `test149` fails on `main` as well (the phone's results bar sits 58 px off the bottom).

### The rear wing as a part (build 291)

Phase D of `plans/road-to-v1.md` begins: the first part of the car rather than the engine.

- **The PARTS tab designs a rear wing**: span, chord, angle, camber and end-plate height. Fitted from the VEHICLE
  tab's REAR AERO (under MY PARTS), it takes the kit's place, and fits any car, electric ones included.
- **Its numbers are derived, not fitted.** Lifting-line theory (Anderson): lift slope 2π/(1 + 2/AR); camber as
  2f/c of angle (thin aerofoil); induced drag CL²/(πAR). End plates raise the working AR by 1 + 1.9 h/b (Hoerner &
  Borst). Profile drag is turbulent skin friction on both faces with a 12% section's form factor (Hoerner), at
  180 km/h. Lift is held at 1.5 past the stall (NACA 4412, Abbott & von Doenhoff; probable at a car wing's Reynolds
  number), and the preview flags it. Downforce lands on the rear axle.
- **What it gives:** a 1.52 × 0.25 m wing at 8°, 6% camber, 150 mm plates, on the M3 E46: ClA 0.49, CdA 0.033, about
  23 kg of downforce at 100 km/h and 92 kg at 200; 86% of its drag is induced. The kit wing it replaces is
  ClA 0.75, CdA 0.035 × the frontal area, scaled by the class.
- **No factory car moved**: fingerprint identical to `main`, 5212 values.
- **Left open:** the wing is in clean air (the body ahead of it, its overhang behind the axle and what it does to the
  body's own lift are not modelled); `AERO_FRONT/REAR` stay in the register until the front wing and splitter are
  parts and each kit car's wing is written as one. Brake bias is the next half of this step. `test64` and `test125`
  fail on `main` as well.

Tests: test178 (new), test120 (updated); 121, 124, 159, 163, 177, 122, 73, 51.

### Each turbo of a pair is its own, and the shaft's inertia is both wheels' (build 290)

Phase B, step 3 of `plans/road-to-v1.md`, the second build: `TURBO_CONFIG`'s twin and sequential multiples are retired.
- **A twin or sequential pair is two turbos**, each its own wheel, turbine and shaft. The pair chokes at two wheels' flow
  (it was 1.85 and 1.55 of one), and each shaft carries its own bearings and half of the charge fill. A twin's two wheels
  were spun by one turbo's power, so it spooled at half the rate. The spool and width multiples, read only by the
  logistic fallback, are gone; the cost sheet's "50% boost @" now reads the solved boost.
- **The shaft's inertia is both wheels'** (it scaled with the compressor alone). The measured GT2871R group (3.2e-5 kg m²;
  71 mm compressor, 53.9 mm turbine, Garrett 743347-2) is split by material, aluminium 2.71 against Inconel 713C 7.91
  g/cm³, with the wheels taken as alike in shape: 41% is the turbine. A factory turbo's 0.90 turbine wheel makes its
  shaft about 1.5x heavier than before; a designed turbo's bigger turbine wheel now costs transient.
- **What moved** (fingerprint, 1312 of 5212 values, all turbo cars): peak power on twins and sequentials, RX-7 172 → 181 hp,
  993 Turbo 416 → 425, 750S 701 → 713, Supra 310 → 313, others ±2 hp. 0-100 from -0.68 s (RX-7, 6.91 → 6.24) to +0.05 s
  (13B archetype); most within ±0.03 s. Laps within -0.30 s (RX-7) to +0.03 s.
- **Left open:** a compound is still one frame with 2.30 of its flow (its two stages want designing apart), so
  `TURBO_CONFIG` stays in the register for it. The inertia split assumes the wheels alike in shape; a turbine wheel's
  heavier hub would put more in it.

- **test168** read the boost one second after a lift; the heavier shaft holds the target about 0.4 s longer (the STI:
  0.63 bar at 1 s, 0.33 at 2 s, against 0.50 and 0.18 before), so it now reads at two seconds. `test40` and `test64` fail
  on `main` as well.

Tests: test177, test168 (updated); 172, 176, 120, 166, 73, 51, 23, 28, 40, 41, 48, 54, 57, 58, 64, 69, 81, 82, 88.

### The stepped car's hybrid engine stops and starts (build 289)

Phase E, step 3, from build 277's "left open": a P2 hybrid in `stepCar` ran its engine all the time.
- **A P2's engine now stops** (Ioniq, 330e, 918): its clutch opens and the motor drives the gearbox alone, taking all of
  the torque the pedal asks, with no engine drag off the pedal. It starts again when the pedal asks more than the
  motor's share, past EV UP TO, or with the charge 10 points under its target. The rule is the LIVE bench's AUTO
  controller (`HYB_BENCH`: 35% of what the motor and pack give, or the tune's EV POWER; a plug-in with charge to spare,
  all of it; stops at 0.7 of that; 2 s between a start and a stop), so no new number.
- **What it does:** the Ioniq at a steady 50 km/h from 60% runs electric 57% of the time and ends at 61.8% (the engine
  charges while it runs); from 37% the engine never stops and the charge climbs to 45.5%. Flat out it never stops, so
  the 0-100s are unchanged (Ioniq 9.35 s, 918 3.23 s). At rest off the pedal it is off.
- **Left open:** starting is instant and costs the pack nothing (the motor turning the engine up is not stepped); the
  pedal's demand is taken at idle speed from rest, where the bench takes the shaft's (nothing); a power-split's engine
  still runs at its steady curve's speed. Only `drive-model.js` changed and the fingerprint does not record `stepCar`, so no
  recorded number can move; it was not run.

Tests: test172 (updated); 168, 169, 170, 173, 174, 175.

### The turbocharger as a part (build 288)

Phase B, step 3 of `plans/road-to-v1.md`: the first of two builds. It does not retire a fitted number yet; it gives the turbo's wheels and housing somewhere to go.

- **The PARTS tab designs a turbocharger**: the compressor's exducer, the turbine wheel and the housing's A/R. Fitted from the ENGINE tab's TURBO SIZE list, it takes the place of the frame's wheel, the COMPRESSOR WHEEL field, TURB_WHEEL's 0.90 and the TIGHT / STOCK / LOOSE housing. How many turbos, the VGT, the boost and the wastegate stay on the ENGINE tab.
- **It feeds the shaft model what the frames fed it.** The compressor sets the choke flow, the map, the speed the wheel lets go at and the inertia; the turbine wheel sets its tip speed and the radius the throat sits at; the A/R sets the throat. On the Golf GTI Mk7: a 0.45 → 0.9 housing opens the throat from 4.1 to 9.5 cm² and brings 95% boost from 1700 to 2150 rpm; a 50 → 70 mm compressor chokes at 28 → 54 lb/min. On a VGT the vanes set the throat and the A/R does nothing.
- **No factory car moved.** A factory turbo written down as a part gives the same engine (Golf, Supra's sequential pair with its own 58 mm wheel, GT-R twin, a VGT diesel, each frame: torque within 1e-14 of itself). Fingerprint identical to `main`, 5212 values.
- **Left open:** the shaft's inertia still scales with the compressor alone, so a bigger turbine wheel costs nothing in transient, and in the steady solve its faster tip brings boost sooner (40 → 56 mm on the Golf: 1700 → 1500 rpm). Twin, sequential and compound layouts keep `TURBO_CONFIG`'s choke multiples (1.85, 1.55, 2.30 of one wheel); each turbo its own wheel and shaft is the next build. Found on the way, on `main` as well: a part's preview of an engine with an ECU torque limit differs from the build by up to 4 Nm on the plateau (Golf GTI, any kind of part).

Tests: test177 (new); 176, 120, 166, 73, 51.

### Five real engines get their makers' valves (build 287)

The first batch of retiring the head's fitted numbers the slow way: one sourced engine at a time, so nothing else moves.

- **A real engine can carry its own valve sizes** (`ENGINE_VALVES` in `src/js/engine-options-presets.js`, each with its source), in place of the valve's share of the bore and of 0.83 for the exhaust. They belong to that bore and valve count: change either on the ENGINE tab and the rule sizes the valves again. They travel with a saved build.
- **Five engines have them:** BMW S54 35 / 30.5 mm (BMW's training manual), Honda F20C 36 / 31, Toyota 2JZ-GTE 33.5 / 29, Mitsubishi 4G63T 34 / 30.5, Subaru EJ257 36 / 32 (the last four from standard-size replacement valves, marked as such).
- **What moved, peak power against the published figure:** M3 E46 323 → 329 hp (-5.8% → -4.1%); S2000 207 → 215 (-13.7% → -10.4%); WRX STI 276 → 270 (-6.8% → -8.8%); Evo IX 284 → 285 (-0.7% → -0.3%); Supra 310, unchanged. Mean error 6.0% → 5.3%. Torque moves by 1 Nm at most, 0-100 by 0.04 s at most. Every other car is identical.
- **Held back, two engines whose real valves make the car worse.** The Corvette's LS3 (GM: 55.0 / 40.4 mm; the rule gives 51.6) is already 7.9% over its 430 hp and would be 19.3% over. The Mustang's Coyote (Ford: 37.7 / 32 mm) would go from 452 to 477 hp against 460 and still be gaining power at its 7500 rpm limiter, where the real engine peaks at 7000 (`test60` caught it). Both want their cam and intake reviewed against the maker's sheet first. Their sizes are in the code beside the table.
- **Left open:** 80 or so engines still take the rule, so `THROAT_RATIO` and `EV_RATIO` stay in the register. The S2000 is still 10.4% under. In the fingerprint, cars that follow a changed car show a changed lap hash with the same lap time: the hashed lap record holds a shared cache of racing lines whose keys include the earlier cars' figures. `test42`, `test61`, `test92` and `test125` fail on `main` as well.

Tests: test176 (updated), and every test that names one of the cars (60 run).

### The head's exhaust valve is its own (build 286)

Phase B, step 2, second build. It does not retire the head's fitted numbers; it finishes the part so that sourced valve sizes have somewhere to go.

- **A designed head sets its exhaust valve** (PARTS → CYLINDER HEAD, EXHAUST VALVE, 12 to 65 mm), where it was always 0.83 of the intake (`EV_RATIO`). It is the bore of the exhaust port, so it sets the heat the gas leaves there (Caton & Heywood's port correlation, already in use): a wider port takes less. The preview shows the valve against the intake and the exhaust gas temperature at peak power.
- **No factory car moved** (fingerprint identical to `main`, 5212 values). A head saved in build 283 has no exhaust valve written down and takes 0.83 of its intake, so it is the head it was.
- **Not retired, and why.** `THROAT_RATIO` (0.85), `EV_RATIO` (0.83) and the valve's share of the bore still stand for every factory head. Deleting them needs each real car's own valve sizes from its maker (most are published), or your sign-off to keep them as rules. The register says so. The three spring steps stay too: they are the ENGINE tab's choices, sized by the maker's redline.
- **Left open:** the exhaust valve's size does not change how the cylinder empties (the blowdown and the pumping loop do not read it), and the valves are still not checked against the bore.

Tests: test176 (updated); 166, 120, 159, 73, 51.

### The motor bench shows where the losses go and what the pack is doing (build 285)

No physics changed: the bench only shows numbers the model already worked out.
- **LOSSES,** one stacked bar under the bench's instruments: copper, cage (an induction motor's), iron, friction and
  inverter, in kW each. On the default drive flat out at 9200 rpm: copper 5.4, inverter 3.5, iron 0.8, friction 0.2.
- **PACK:** its current as a C-rate, the volts its resistance drops (sag), and the heat that makes. The same run:
  4.1C, 47 V, 40 kW. The pack makes four times the heat of the motor and inverter together, which the bench never showed.
- **SLIP,** induction motors only: the cage's loss as a share of the power crossing the air gap, as a percentage and
  a frequency, with the magnetising current (1.3%, 6.0 Hz, 122 A at 9200 rpm).
- `tests/test97.mjs` checks that the split adds up, with the shaft's power, to what the pack gives.
- **Open:** the pack's temperature is still not stepped on the bench, so its heat is shown but warms nothing. No
  fingerprint was run: only `electric-ui.js` changed, and it stores readings without changing a result. Greek is paused.

### Phase C begins: the electric drive's fitted numbers are listed (build 284)

No physics changed; `index.html` differs only in its build number.
- **`electric.js` is audited.** Every number in the motor, inverter and battery model was sorted into derived, cited or
  fitted. 15 fitted groups are now in `plans/fitted-register.json` under phase C, each with what it stands for and what
  retires it. The register goes from 27 open entries to 42, and from 11 files awaiting an audit to 10. The open list
  grows here on purpose: this is the audit finding them, not new fitted numbers.
- **The largest:** three constants set from one motor, the Tesla Model 3's (`FLUX_KM`, `SAT_K`, `V_DROP`), and used for
  every motor; the constant-power range (`CPSR`); the stator's fixed proportions; every heat transfer coefficient in
  `MOTOR_COOLING`; friction and windage; the cell tables in `CHEM`, which are typical figures, not named cells; the
  low-charge power cut (`EV_BMS`).
- **Left as they are (cited or textbook):** the copper and aluminium standards, the Steinmetz split from the M270-35A
  sheet, Dowell's AC resistance, the magnets' grades, the charge-transfer share of a cell's resistance.
- **Found, not fixed:** the pack's heat capacity is 900 J/kgK in the code and "~1000" in its comment. It is in the
  register (`PACK.thermal`) for the build that cites it.
- **`plans/road-to-v1.md`** has the order the 15 would retire in, and what the electric side could grow into after.
- **Open:** the other 10 files (`electric-car.js`, `electric-cycle.js`, `ev-designer.js`, the hybrid four,
  `corners-thermal.js`, `friction.js`, `sound.js`).

Working toward **v1.0 — every number derived, not fitted.**

### The cylinder head as a part (build 283)

Phase B, step 2 of `plans/road-to-v1.md`: the first of two builds. It is the work of the old pull request #203 (stamped build 250, never merged), brought onto today's code beside the intercooler part.

- **The PARTS tab designs a cylinder head**: the intake valve's diameter, the port's throat as a share of the valve, and the springs' seat load and rate. The number of valves, the valvetrain and the valve material stay on the ENGINE tab. A head is fitted from the ENGINE tab's VALVE SPRINGS list, now called HEAD & SPRINGS.
- **It feeds the physics the factory heads always fed.** The valve sets the inlet Mach index and the valve's weight. The throat sets the flow at full lift and the plateau of Taylor's flow coefficient: 0.42 on a 0.85 throat, taken as a discharge coefficient of 0.58 on the throat's own area. The springs set where the valve floats. On the M3 E46: a valve of 31 → 37 mm lowers the Mach index at the redline from 0.66 to 0.46 and brings float from 9190 down to 7640 rpm; a seat load of 220 → 400 N moves float from 7850 to 9260 rpm.
- **A designed head's springs are hardware.** They stay as designed, where the maker's springs are re-sized for the factory cam and the redline (build 234).
- **No factory car moved.** A factory head written down as a part gives the same engine (torque within 5e-12 %, float identical). Fingerprint identical to `main`, 5212 values.
- **A part's preview now starts as a build does.** Since build 260 the exhaust is sized from the engine's filling, and a preview sized it from the filling of the head it replaced: the M3's pipe came out 0.04 mm wider in the preview than once fitted. The cam, intake, filter, exhaust and intercooler previews take the same correction; their tests pass unchanged.
- **Left open:** a designed valve is not checked against the bore (the preview warns when it is bigger than the factory packing); the springs are not checked for coil bind; spring load adds nothing to friction, because the friction model (Patton, Sandoval) has no spring-load term. The next build retires `THROAT_RATIO`, `EV_RATIO`, the packing ratios and the three spring steps. `test125` fails on `main` as well (the folded LIVE OUTPUT is 21% of its height, not a third).

Tests: test176 (new), test120 (six kinds); 121, 124, 158, 159, 163, 51, 73, 156, 157.

### The driver aids as a card: ECU: DRIVER AIDS (build 282)

Phase E, step 4, second pass: the second of two builds. The player can now set what build 281 made tunable, and see what it does.

- **A new card on the VEHICLE tab, ECU: DRIVER AIDS**, with eight fields: ABS on or off and the slip it releases at, front and rear (1 to 3 x the tyre's peak slip); TRACTION CONTROL (moved here from CHASSIS & DRIVE) and its slip target (0.5 to 3 x); STABILITY CONTROL (ESP), how far the rear may slide before it works (1 to 3 x the slip angle the tyres peak at), and its engine cut. They are saved with the car (`vehicle.aids`). A factory car loads the defaults, with ESP where it has traction control.
- **The card's picture is the car in a test, from above:** FMVSS 126's sine with dwell at 80 km/h, green as set and red with ESP off, with three figures under it: how far sideways the car went and whether it passed, the stop from 100 km/h (and whether a wheel locked), and the standing start with the most the tyres slipped. Model 3: 12 degrees and a pass, 84 degrees and a spin with ESP off, 17 degrees with 1.5 x the slide allowed; 39.6 m, 44.5 m with a wheel locked without ABS; tyre slip 24%, 42% with the traction control at twice the peak.
- **The three tests are functions of the stepped car** (`driveSineDwell`, `driveStop100`, `driveSprint` in `src/js/drive-model.js`), so a game can call them too. They run only while the card's picture is on screen, once per change.
- **Changed from what was agreed:** the sine with dwell stands in for the ISO lane change and the skidpad. It is the test stability controls are approved on, it needs one run where the lane change needs a search over lines and speeds, and a steady skidpad does not wake any of the three systems.
- **Left open:** the lap and the 0-100 do not read these settings (they hold the tyre at its peak), and the card says so. The rates (ABS release and reapply, the traction control's gain, the ESP's band and response time) are in `car.aids` but have no fields. There is no SPORT preset for ESP: slide 1.5 with the engine cut off is one. The guide has no page for the card yet (Greek is paused, and a guide block needs its Greek).

Tests: test175 (new), test157 (eight cards).

### ABS, traction control and stability control as a tune of the stepped car (build 281)

Phase E, step 4 of `plans/road-to-v1.md`, second pass: the first of two builds. The driver aids were fixed numbers inside `stepCar`, and there was no stability control. Nothing in the app reads this yet; the card that edits it is the next build.

- **The aids are a calibration the car carries** (`car.aids`; `vehicle.aids` overrides any of `DRIVE_AIDS`). ABS: on or off, the slip it releases at per axle (1.3 x the tyre's peak), how fast it releases and reapplies. Traction control: on or off, its slip target (the peak), how hard it closes the throttle. The defaults are the numbers `stepCar` already used, so a car with no tune brakes and launches as before.
- **Stability control is new** (after Bosch's VDC, SAE 950759). Against a spin: once the rear tyres slip past `espBeta` (by default the angle they peak at, 8 to 9.6 degrees), the outer front wheel is braked. Against a push: when the car turns less than the wheel asks (the car's own single-track model, capped by its grip) with the front tyres past their peak, the inner rear is braked. The throttle closes while it works (`espCut`).
- **Checked on the US rule for these systems, FMVSS 126's sine with dwell** (80 km/h, 0.7 Hz): the Model 3 spins with ESP off (53 and 84 degrees sideways) and passes with it on (yaw gone within a second, 10 and 12 degrees). With 1.5 x the slip allowed it slides to 17 degrees and still recovers.
- **What a setting moves:** Mustang GT from 100 km/h 34.5 m, 39.0 m with no ABS, 37.1 m with ABS released at 3 x the peak slip. Its 0-100: 5.52 s with no traction control, 5.41 at twice the peak slip, 5.28 at the peak.
- **What ESP costs on a lap** (the stepped car's driver, against ESP off): MX-5 +1.1%, Civic Type R +1.0%, WRX STI +1.5%, 911 GT3 +1.4%, Model 3 +2.8%, with the most sideways moment cut from 12 to 16 degrees to about 11. `test170`'s laps are now driven with ESP off, as a hot lap is, and `test168`'s power-in-a-corner check turns it off with the traction control.
- **Left open:** no preset says whether a car had ABS or ESP. ABS is taken as fitted to all, and ESP wherever traction control is. `espBand` (3 deg/s), `espTau` (0.2 s) and `espVmin` (4 m/s) are a calibration with no published source. A first version that judged a spin by the yaw rate alone braked the rear-drivers on a fifth of a lap, because the stepped car has no roll steer or compliance (named open in build 277) and so turns with less lock than its single-track model expects; the slip angle, which the model knows, is used instead. The MX-5 with ESP fitted by hand passes the rule at 6.5 x but not at 5 x (45% of the peak yaw after 1 s, against 35%).

Tests: test174 (new), test168, test170 (updated).
### The track and race picture: a steady car, a shadow under it, the whole circuit, readable on a phone (build 280)

Four faults the owner found in the chase view of TRACK and RACE. Drawing only: no solver number moves.

- **The car jerked in corners.** It was placed on straight pieces between the solver's points, about 5 m apart, so its heading jumped at each point (up to 6.9° in one frame on Riverside GP) and the picture, which turns with the car, jumped with it. The car now follows a smooth curve through the same points (never more than 0.06 m from them): its heading turns 0.8° a frame at most. The camera turns with the road ahead (the chord from 8 m behind to 22 m ahead) and not with the car's nose, so the car is seen to turn in.
- **In a race, a car moving off the line to pass jumped 2.4 m sideways in one frame.** It now moves over about a second. Race cars also show brake lights when they slow by more than 3 m/s², and the camera leans in corners as it does on TRACK.
- **The car looked as if it floated,** because its shadow was cast 4 m to one side, as a tree's is. The shadow now lies under the car, a little down-sun.
- **The whole circuit is back.** Zooming out past 1× lifts the camera off the car until, at 0.4×, the whole circuit is shown north up, fitted to the space the panels leave. A MAP button beside the replay controls (TRACK and RACE) goes there and back. Distance boards are not drawn from that height.
- **The instruments were too small on a phone:** the 640-wide drawing was squeezed into about 360 pixels, so 6-pixel text came out near 3. On a phone TRACK now draws on a grid of the screen's own width, 520 high, with the lap's figures wrapped under it; the race page's grid follows the screen too (it was held at 560). The instruments give way to the map when zoomed right out.
- **Left open:** the Greek of the guide's zoom paragraph does not have the new sentence (Greek is paused). On a phone a long race message at the foot of the map can run off the edge. `test42` fails on `main` as well, for three untranslated starter messages.

Tests: test51, test75 (updated); 72, 73.
### The stepped car's pack: a plug-in sets off full, and the pack's own power limit (build 279)

Four follow-ups to build 275's hybrid in `stepCar`, three of them from its own "left open". Nothing in the app reads
`stepCar` yet.

- **A plug-in starts on a full pack** (the charge window's HIGH), as it does in the race; build 275 started it at its
  target. The 918 sets off at 95% and is at 85.7% after 15 s flat out.
- **The motors' help is cut to what the pack can give at its charge**: the lower of its rate and the power at its
  cut-off voltage (`packMaxPower`'s law), each motor its share. The curve was already cut to that at the rated 60%;
  lower in the window the cells' voltage is lower. Near the low the 918's pack carries 92% of the motor's full help
  from mid revs up; the Ioniq's motor never reaches its pack's limit, so nothing changes for it. A power-split's or
  a series hybrid's help follows the pack's power against the rated one.
- **The front axle motor's losses are its own**, read at its speed and torque from a table of the motor
  (`motorLosses`), not the full-help loss scaled by its share of the force.
- **The gearbox's axle is remembered** (`vehicle.driveMech`): a front-drive hybrid given a front motor keeps its
  engine on the front wheels in `stepCar`; build 275 sent every such car's engine to the rear. A loaded car now writes
  its own axle, where it used to give back whatever the page showed before.
- **The 918's gearbox turns the rear axle** (`fit.drive:'rwd'`), as its comment and Porsche describe it. The front
  motor still makes the car all-wheel drive to every solver. Taken off, the car is rear-drive (it was all four).
- **Now:** 0-100 Ioniq 9.35 s (solver 9.55), Prius 11.33 (11.35), 918 3.23 (2.49).
- **What moved:** nothing: the fingerprint is identical to `main`'s (5212 values).
- **Left open:** an electric car's pack has no such limit yet (its battery management's law only); a saved build with
  a front motor does not remember the gearbox's axle (it reads as the rear); the rest of build 275's list.

Tests: test172 (updated: a plug-in's starting charge, the pack's limit, the front motor's losses), test112, test168.

### The stepped car's driver is kept as a rule (build 278)

- **`DRIVE_DRIVER` is signed off by the owner as a rule.** Its four settings (how far ahead the driver reads the road, how hard it pulls back to the line and to the plan's speed, how far past the tyre's peak it steers) are a driver's manner, not the car's physics, like `RACE_DRIVERS`. The register has 27 open entries, was 28. No number moves.
- The stepped car's lap times against the solver (+1.6 to +3.6%) are this driver's, not the car's limit.

Tests: test166 (updated).

### The stepped car through a lane change; phase E's steps are all in (build 277)

Phase E, step 5 of `plans/road-to-v1.md` asked for a lane change with sensible numbers. A test only; no source changes.

- **The manoeuvre is ISO 3888-2's double lane change** (the "moose test"), with the cones set by each car's own width and overhangs (`CAR_DIMS`, build 272), the throttle released at the entry, in top gear. `driveDriver` takes the car through; the result is the best of twelve smooth lines, as a test driver finds a line over several runs.
- **Highest entry speed with no cone touched:** MX-5 63 km/h, Civic Type R 70, 911 GT3 75, F-150 Raptor 69, at 0.82 to 0.97 of the tyres' grip and 4 to 9 degrees sideways. Magazines publish 65 to 85 km/h for road cars. Each car touches a cone 8 km/h faster.
- **Phase E's six steps are now all in their first form** (builds 263–277). What it leaves open, by name: the stepped car has no tyre or brake heat, camber or roll steer, bumps or kerbs; a hybrid's engine does not stop and a power-split's engine speed is not stepped; every all-wheel-drive car has a locked centre; the driver gives away 2–4% of a lap; nothing stops a tall car rolling over (the Raptor's 69 km/h is its tyres' alone); 83 overhangs and 26 tyre sizes in `CAR_DIMS` still want the maker's sheet. `DRIVE_DRIVER` waits for the owner's sign-off as a rule. The lap solver does not read the stepped car yet, so `DIFF_ASYM0`, `KVCAP` and the launch's slip curve stay in the register.

Tests: test173 (new).

### The stepped car launches as the solver does, and all-wheel drive turns its axles together (build 276)

Phase E, step 3 of `plans/road-to-v1.md`: the standing start, which ran 11–25% slower than the 0-100 solver on the powerful cars. Three causes, none of them a number to tune. Nothing in the app reads it yet.

- **All-wheel drive split its torque evenly,** so under acceleration the unloaded front tyres spun first and the rear's grip went unused. The two axles now turn together (a locked centre differential, or a clutch pack closed on the first slip): each step moves exactly the torque that keeps their speeds equal. It is open under the brakes. This is what the solver assumes when it counts the whole weight as driven. GT-R 4.25 s to 3.97, RS3 4.24 to 3.99, before the two points below.
- **The car started from idle,** and spent a quarter of a second revving before it moved; the solver starts with the engine held at its launch speed. `driveLaunch(car)` gives a car on the line that way, a turbo lit for the solver's 1.2 s. `driveState(car)` is still the car at rest at idle.
- **The launch speed was the torque peak, capped at 60% of the limiter,** which held a GT-R at 2400 rpm with its turbos unlit. It is now the speed the solver found quickest (`car.launchRpm`), as a launch control is set.
- **Result, 0-100 against the solver:** MX-5 8.26 s (8.49), Golf GTI Mk1 8.09 (8.48), Mustang GT 5.28 (5.12), 911 GT3 3.61 (3.39), WRX STI 5.44 (5.26); by hand also GT-R 3.26 (3.40), RS3 3.49 (3.81), F40 3.88 (3.79), Civic Type R 6.11 (6.01). `test168`'s tolerance is tightened from 20% to 10%.
- **Left open:** no preset says what centre differential a car has, so every all-wheel-drive car gets the locked one. `driveCar()` now runs the 0-100 solver once for the launch speed (up to half a second on a turbo car). The Model 3 is 15% quicker than the solver, which takes an open differential's traction loss from `DIFF_ASYM0`, a fitted number the stepped car does not have. The Model 3's lap is at 4.0 m off the line, on the test's limit.

Tests: test168 (updated), test170, test172.

### The stepped car's pack is a state: a hybrid's controller, an electric car's charge (build 275)

Phase E, step 3 of `plans/road-to-v1.md`, its second half. `stepCar` drove a hybrid on the engine's and the motor's torque added up, from a pack that never emptied. Nothing in the app reads it yet.

- **The charge is a state** (`s.soc`), and the car carries its electric side as plain data (`car.el`): the motor's part of the full-load curve, its regeneration, its losses over speed and torque, the pack's energy, voltage and resistance, and the tune's CHARGE window.
- **The controller, in time.** The engine gives all of the torque the pedal asks that it can and the motor the rest (the lap's rule). The motor's help fades over the last 10 points of charge above the window's low, and its regeneration over the last 10 under the high. With LOAD-POINT SHIFTING on, the engine works harder or easier to bring the charge to its target (the bench controller's law); the wheels feel no difference.
- **Result:** Ioniq 0-100 9.38 s (solver 9.55), 9.95 from an empty window; Prius 11.30 (11.35), 21.8 empty. A minute at 100 km/h takes the Ioniq from 37% to 51% and holds 60% at 62%. Fifteen seconds flat out takes the Prius from 60% to 49.5%; ten off the pedal give 3.4 points back.
- **Three faults put right on the way:** a power-split or series hybrid was stepped as a clutch car with no idle and stalled at rest (it is now driven as its traction motor, like an electric car); an electric car did not regenerate off the pedal; the 918's front motor was missing and its engine's torque was spread over four wheels (the front motor now pulls the front wheels, 1200 N each at 54 km/h, and the engine drives the rear).
- **Regeneration is eased when the anti-lock system works,** as electric cars do: without it the Model 3 ran 4.2 m off the line braking into corners.
- **An electric car's energy adds up:** over 15 s flat out the Model 3's pack gives 3.20 MJ for 2.58 MJ of motion, air and rolling (20% lost in the motor, the pack and the driveline).
- **Left open:** a hybrid's engine does not stop (no electric-only driving) and a power-split's engine speed is not stepped (its curve is the steady one); no motor or pack heat; the front motor's losses are scaled by its share of the force; a plug-in starts at its target charge, not full. The 918 reaches 100 km/h in 3.18 s against the solver's 2.49, and the Model 3 in 5.28 against 6.18: the launch, next build.

Tests: test172 (new), test168, test170.

### The stepped car's turbo spins up in time (build 274)

Phase E, step 3 of `plans/road-to-v1.md`. `stepCar` took a turbo engine's settled boost at every instant, so lag cost nothing. Nothing in the app reads it yet.

- **The shaft is a state.** `driveCar()` now carries a turbo as tables read once off the engine (`car.turbo`): the shaft's net power, the boost the wheel supports and the compressor's efficiency over engine speed, shaft speed and throttle, with the torque over engine speed and boost. `stepCar` steps the shaft's energy and the boost from them, the same balance as the bench's `advanceShaft`, with no engine code. A car is still plain data (about 65 kB more for a turbo car).
- **Against the engine's own shaft** (WRX STI, Civic Type R; flat, a lift, flat, half throttle at 2500, 4000 and 5500 rpm): 90% of the boost at the same time within 3%, and 0.02 bar apart on average.
- **A standing start** from a cold shaft: WRX STI 5.84 s, lit on the line for 1.2 s (as the solver starts) 5.73; Civic Type R 6.50 and 6.36.
- **Through a shift** a dual-clutch, sequential or automatic keeps the throttle open and a manual lifts to 0.35, the lap's own two rules.
- **Left open:** at half throttle high in the revs the tables read up to 0.2 bar off the engine's shaft (Civic, 5500 rpm); the standing start is still 9–25% slower than the solver on the powerful cars (the launch, not the turbo); a hybrid's controller; all-wheel drive split evenly; a lane change.

Tests: test168 (updated: its plain-data check now accepts a part that is an object of plain values), test170.

### The chase view is back, with what was wrong in it put right (build 273)

Build 270 put a pitched camera behind the car on TRACK and RACE; build 271 took it out. This is that view again, for testing, with the faults found in review fixed. The lap and the race are the same numbers as before.

- The scene kept wiping the scale the page draws through, so on a sharp screen or a phone it filled a corner and the title, clock and instruments were half size. It now paints a layer at most 480 pixels wide and copies it up unsmoothed: everything sits where it should, and the picture keeps the page's chunky pixels.
- It was slow enough to fail two tests (62 and 72). The per-frame blur, the blurred light shafts and the second grass pass are gone, and the textures are baked at the size they are drawn (128 px tiles). The view adds about 130 KB to the page; in build 270 it added about 530 KB.
- A drag slides the picture the way the pointer moves and zoom holds the point under the cursor. Picking a car in the timing tower puts the camera behind it at the normal zoom, and a drag no longer lets go of it. With no car to sit behind, the whole circuit is shown.
- The whole-circuit map is not drawn while a car is on screen: the limit colours are seen only on the road near the car, and the slowest-corner marker and the two-second trail are gone.
- Left open: there is no night (its code is in the scene, unused). The textures are photographic rather than drawn in the palette, and their source is not recorded. `docs/track.png` still shows the old map. The guide's Greek for the zoom paragraph still describes the map (Greek is paused).

### Every real car's body is recorded for a 3D model (build 272)

Phase E, step 6 of `plans/road-to-v1.md`. A 3D car needs each preset's length, width, height, overhangs, tracks,
wheel and tyre size. The length and height lived in the side-profile table with no source per car; the width, the
rear overhang and the front tyre of a staggered car were nowhere. Nothing in the app reads the new table yet.

- **`CAR_DIMS`** (`src/js/car-dimensions.js`): for each of the 100 real cars, its length, width, height and the
  tyre on each axle, with the page it was read from. 94 are the car's own page on auto-data.net; the Dino 246, Honda
  Beat, E-Type, Sierra RS Cosworth, Ariel Atom and Radical come from their English Wikipedia spec box.
- **`carDims(preset)`** gives one car's whole body as plain data: those figures, the preset's wheelbase and tracks,
  both overhangs, each tyre's width, rim and diameter.
- **Overhangs are published for 17 cars.** For the other 83 the split of (length − wheelbase) is still the side
  profile's reading, and `carDims` says so (`unsure: overhang`).
- **37 entries carry an unsure figure,** named per car. 26 are tyres: the page does not list the size the preset is
  fitted with, so the size is built from the fit. The rest are a sibling body's width or height (Alto Works, AE86,
  190E 2.3-16, GNX, BAC Mono, Trabant), or a page that disagrees with what the app already carries.
- **Checked** in `test171`: every car has an entry and a source, the overhangs and wheelbase add up to the length,
  the body is wider than its tracks, each tyre is a real size. The unsure counts are budgets that may only shrink.
- **Nothing moves:** the fingerprint is identical to build 271.
- **Found on the way, not changed here** (each would move a picture or a lap, so each needs its own build):
  - The side profile's length is off for the Ferrari F40 (4.430 m, the page says 4.358), the Huracán
    STO (4.459, page 4.549), the Model S Plaid (4.970, page 5.021), the Corvette C6 Z06 (4.435, page 4.460) and
    the Ariel Atom 3.5 (3.520 is the Atom 4's; the 3.5 is 3.410).
  - The F-150 Raptor's wheelbase in the preset is the plain SuperCrew's 3.683 m; the Raptor's page gives 3.708.
    The Supra A80's page gives 2.500 m against the preset's 2.550 (2.550 is the figure usually published; the page looks wrong).
  - The Silverado 2500HD's page (crew cab, standard bed) gives a 4.037 m wheelbase against the preset's 4.080.
- **Left open:** no width for the Radical SR3 RSX (Wikipedia gives only a range over the SR3s) or the Ram 2500 (its
  page gives it only with mirrors); no length for the two-seat 300ZX (the page is the 2+2's, so the profile's stays).
  Mirrors, ground clearance and the roof line are not recorded. The 26 tyre sizes built from the fit want the
  maker's sheet, and so do the 83 overhangs.

Tests: test171 (new). Tests: 122
### The chase view is taken back (build 271)

Build 270 replaced the flat circuit with a pitched camera behind the car. That picture is out again. TRACK and RACE draw the whole circuit as they did before 270. The lap and the race are unchanged.

### The race and the hotlap use the chase view (build 270)

TRACK and RACE showed the whole circuit as a flat ribbon. They now look down the road the way the draft did: a pitched camera behind the car, with the ground, the walls and the weather painted on. The lap and the race are the same numbers as before.

- The camera sits behind the car. Twenty metres ahead covers less of the screen than twenty metres to the side. Scroll still zooms that view; a drag still slides it. In a race with no car selected, the camera sits further back so the cars around the leader stay in frame.
- Grass, asphalt and gravel are painted in world space, so they stay put when the car moves. Tight corners get a green runoff, a deeper gravel trap, sausage blocks and the red-and-white kerb. An armco, trees, distance boards, tyre stacks and an orange flag dress the outside. None of that is surveyed, and the car does not ride it.
- The solved lap's limit is still drawn on the racing line, in the same colours. The instruments, the clock and the timing tower are unchanged.
- Wet, damp, rain and a drying line follow the race weather. Rain, spray and a darker road come with them. A dry hotlap stays dry.
- Left open: there is no night. The textures are baked into the page so it still opens from a file and a saved picture is not blocked.

### A driver for the stepped car: round the racing line, with opposite lock (build 269)

Build 264 tried to drive the stepped car round a circuit and the rear-drivers spun at the first fast corner. With
the tyre's stiffness measured (266, 267) and the road's height under the car (268), this driver holds them.

- **`driveDriver(car, s, line, d)`** returns the wheel and pedals that take the car round a line; **`driveLine(lap)`**
  turns a solved lap into that line as plain data (position, the solver's speed, the road's height). Both sit beside
  `stepCar` for a game to use.
- **The wheel points the front tyres, not the car:** at where the front axle is travelling, plus the slip angle the
  corner needs. A tail that steps out is met with opposite lock with no extra rule; with the rear tyres past their
  peak the front's slip is taken off too, so the nose stops pulling in. (The steering law's two terms are Stanley's:
  Hoffmann et al., 2007.)
- **The pedals follow the force the plan asks,** so a corner is held on part throttle. In this build's trials a
  driver correcting the speed alone coasted on the engine's drag at the limit and spun the MX-5; the GT3 also
  needed the front's slip taken off.
- **Result, circuit TECH, flying lap against the lap solver:** MX-5 +2.4%, Civic Type R +3.4%, WRX STI +3.5%,
  911 GT3 +3.6%, Tesla Model 3 +1.8%; never more than 2.8 m off the line or 14 degrees sideways. On MIXED five more
  (Fiat 500, F40, Viper, 458, Mustang) ran +2.2 to +2.8% in a trial by hand, not in the test. Thrown into a spin on a circle at 0.84 of its
  grip, the MX-5 is caught with a quarter of opposite lock and is back on line, at 97% of its speed, within 4 s.
- **What moved:** nothing in the app; two functions were added and no solver calls them. Fingerprint not re-run.
- **Named in the register:** `DRIVE_DRIVER`, the driver's four settings (28 open, was 27). They are a driver's
  manner, not the car's physics; proposed to the owner as a rule, like `RACE_DRIVERS`.
- **Left open:** the 2-4% the driver gives away (it follows the solver's speeds, it does not look for the limit, and
  the stepped car has no kerbs, bumps or camber gain); up to 2.8 m off the line over crests; a lane change test; a
  hybrid's controller in `stepCar`. Phase E's step 5 is otherwise met; next is step 6, the body's dimensions.

### The stepped car feels the road's grade, crests and dips (build 268)

`stepCar` drove on a flat road. Build 264 found that this was one of the two reasons its driver could not hold the
lap solver's speeds: the circuits have crests and dips that load and unload the tyres.

- **`stepCar` takes the road under the car**, `road: {sinT, kv}`: the grade along the car and the road's vertical
  curvature, the same two quantities the lap reads from the circuit. The weight presses with the cosine of the
  grade and pulls the car back by g sin(theta); a crest or a dip changes the wheel loads by m v² kv.
- **Past 1 g of crest the wheels carry nothing.** The lap caps this term at 0.6 of the weight (`KVCAP`, in the
  register); the stepped car needs no cap.
- **Checked** in `test168`: a 5% fall adds 0.47 m/s² to a coasting car (g × 0.05 is 0.49; the turning wheels'
  inertia and the extra air drag take the rest); a half-g crest and dip move the wheel loads to 0.51 and 1.49 of their flat-road value.
- **Nothing else moves:** the fingerprint is identical to build 267 (5212 values).
- **Left open:** banking, bumps and kerbs; a car in the air keeps its attitude. A caller must supply the road: the
  driver that follows a circuit and feeds it (with countersteer) is the next build.

### A tyre's cornering stiffness falls as it is loaded harder (build 267)

Build 266 gave each compound one cornering stiffness per unit load, whatever the load. A real tyre's falls as the
load rises, which is how load moved across an axle (by a bar, a spring, a high centre of gravity) changes a car's
balance below the limit.

- **The curve is the measured road tyre's own** (the 205/60R15 Magic Formula file of build 266, its PKY2 2.03):
  against its value at the reference load, the stiffness per unit load is 1.12 at two thirds of that load and 0.87
  at four thirds. Milliken's race tyre (RCVD fig. 2.9), with its middle load taken as the reference, gives 1.09 and
  0.80.
- **The stepped car** uses it per wheel. **The lap's cornering drag** uses it at the mean wheel load.
- **What moved:** laps −0.37% to +0.26%, mean −0.03% (BMW M3 E46 74.94 to 74.97 s); race fuel per lap −0.45 to
  +0.20%. Nothing else. Not checked against published lap times (paused).
- **Left open:** the reference load is taken as 60% of the tyre's rated load, where a Magic Formula file's nominal
  load is usually near two thirds (the file's own was not confirmed). The lap ignores the load moved across an
  axle when it prices cornering drag. `TYRE_CC` stays in the register for the unsourced sport, semi-slick and drag
  values. Next for the stepped car: the road's height, then a driver that countersteers.

### A tyre's cornering stiffness comes from its compound, from measured tyres (build 266)

Every tyre had one cornering stiffness, 0.2 of its load per degree of slip (a textbook's round figure). The stepped
car's tyre therefore gave its most grip only at about 14 degrees of slip, and build 264's driver found the car soft
at the limit.

- **Road tyres (eco, street): 0.28 per degree,** from a measured 205/60R15 91V at 2.2 bar (its Magic Formula 5.2
  file). Its side force now peaks near 10 degrees; production tyres peak at 6 to 10.
- **Race slick: 0.54,** from Milliken's measured race tyre (RCVD fig. 2.9: peak 1.08 of the load at 6.0 degrees).
- **Sport 0.32 and semi-slick 0.42 are not sourced:** set between the two measured tyres by grip. The drag radial
  stays at 0.2. These are a new entry in the register, `TYRE_CC` (27 open, was 26).
- **What moved:** only lap times, through cornering drag, which a stiffer tyre has less of. Laps −1.14% to +0.12%,
  mean −0.35% (BMW M3 E46 75.20 to 74.94 s); race fuel per lap −1.3 to −2.3%. Power, acceleration and top speed
  are unchanged. Not checked against published lap times (real-car checks are paused).
- **Left open:** the stiffness per unit load falls as the load rises (the race tyre: 0.59, 0.54, 0.43 at 900, 1350,
  1800 lbf), and the model holds one number per tyre. The road-tyre file's nominal load was not confirmed (the page
  refused the download; the two coefficients came from a search extract: probable). The guide's Greek for the
  cornering-drag line is not updated (Greek is paused). Next for the stepped car: the road's height, then a driver
  that countersteers.

### The engine can stall, stop and be started (build 265)

Until now the bench held the engine at its idle speed whatever happened, and STARTER and POWER OFF did nothing on a
combustion engine.

- **Firing.** An engine burns only with the ignition on and above the speed it can draw and compress a charge at
  (200 rpm, what a starter is specified to reach; probable). From rest it needs one whole cycle at that speed first.
- **POWER OFF** cuts the ignition: no fuel, and the engine coasts to rest on its own friction and pumping (a 1.6 from
  idle in 0.4 s). Switched off, nothing drains the battery.
- **STARTER** cranks it with a starter motor sized by the engine (0.5 kW a litre petrol, 1 kW a litre diesel: Bosch
  Automotive Handbook; probable), torque falling in a line to nothing at 300 rpm. A 1.6 cranks at ~216 rpm drawing
  ~83 A and fires in 0.6 s. A battery under a fifth of its charge cannot crank; a blown engine does not start.
- **Idle is held by an idle valve,** not a floor: it adds the air that holds the idle speed, up to what a bypass can
  pass (0.45 bar of manifold pressure; probable). The alternator charges nothing below firing speed.
- **The stepped car stalls too** (`stepCar`): dump the clutch in fourth at idle and the engine stops; the starter with
  the clutch down restarts it, and a rolling car bump-starts. The automatic clutch never lets it stall.
- **A rebuilt engine goes on the bench running;** RESET restarts a stopped one.
- **MAX POWER holds an engine that peaks at its limiter 1% under it.** Aimed at the limiter itself, it bounced off
  the fuel cut (a 1.6 between 7012 and 7200 rpm), and since build 260 `test52` caught the low side of the bounce.
- **Nothing else moves:** the dyno, 0-100, laps and races never run the engine below idle.
- **Left open:** on LIVE the dyno brake only resists above its hold speed, so load alone cannot stall the engine
  there; the idle speed itself is still the cam grade's fitted number (next build); cold starts, a flooded engine
  and the coast-down's compression kick are not modelled.

- **Found on the way, not from this build:** `test145` fails on `main` since before build 259 (the RX-7 wears
  free-revving; the GR Yaris, Civic Type R FK8 and Hellcat newly wear at full load). It fails the same way at build
  258, so it predates this work; it needs its own build.

Tests: test169 (new), test162 (updated: the buttons now work). Tests: 52 164 165 168

### The stepped car matches its revs on a shift (build 264)

Phase E, a small step on build 263's `stepCar`. Nothing in the app reads it yet.

- **Rev matching.** With the automatic clutch the engine is brought to the coming gear's speed before the clutch
  takes up (the blip on a downshift), so a downshift under braking no longer jolts the driven tyres.
- **Tried and not kept: a lap by a line-following driver.** A pure-pursuit driver holding the lap solver's speeds
  round the test circuit lapped the WRX STI in 82.3–83.7 s against the solver's 75.3 (+9 to +11%), and slid the
  rear-drive cars off at the first fast corner, even at 94% of the speeds. Two causes: the circuit's crests and dips
  load the tyres and the stepped car's road is flat; and with the lap's cornering stiffness the brush tyre peaks at
  13.7° of slip where a road tyre peaks at 6–8°. `plans/road-to-v1.md` (phase E, step 5) has what comes next.

Tests: 168

### The car stepped in time: four wheels, a driver's inputs, one step (build 263)

Phase E of `plans/road-to-v1.md`, first build: the base a driving game can stand on. Nothing in the app reads it yet,
so no number on any screen moves.

- **`stepCar(car, state, inputs, dt)`** (`src/js/drive-model.js`): the car one step later, from the steering wheel,
  the pedals and the gear. Three freedoms of the body (forward, sideways, yaw), four wheels that each spin on their
  own, loads that shift under acceleration and cornering through the car's own roll stiffness, the engine with its
  inertia behind a clutch that slips and locks, the gearbox's shift time, the differential's lock, brakes from the
  hydraulics, ABS and traction control where fitted, drag and downforce.
- **One tyre model, derived:** the brush model (Fiala; Pacejka ch. 3), fed with the lap's own inputs (grip with its
  load sensitivity, the cornering stiffness, the slip peak). Drive, braking and cornering share one slip vector, so
  combined slip needs no rule of its own.
- **A car is plain data.** `driveCar()` returns numbers and arrays only, and `stepCar` reads nothing but its
  arguments: a separate game app can load this one file and a car's JSON (owner's decision 10).
- **Against the solvers beside it:** 0-100 MX-5 8.21 s (solver 8.49), Golf GTI Mk1 8.11 (8.48), WRX STI 5.52 (5.26),
  Mustang GT 5.68 (5.12), 911 GT3 3.89 (3.39); a stop from 100 km/h at 0.97–1.02 of the tyres' braking grip
  (MX-5 37.7 m, GT3 29.5 m); a 40 m skidpad at 0.81–0.93 of their lateral grip.
- **What the lap could not do, and this does:** lifting mid-corner tightens the line; full power swings a Mustang's
  tail round and pushes a Civic Type R wide; without ABS the wheels lock and an MX-5 stops in 43.0 m against 37.9.
- **Speed:** 20 s of driving steps in about 25 ms.
- **Left open, named in the file:** the turbo's shaft in time (boost is the settled curve's), tyre and brake
  temperatures, camber and roll steer, bumps and kerbs, a hybrid's controller; all-wheel drive is split evenly; the
  two powerful rear-drivers launch 11–15% slower than the solver. The lap's own fitted pieces this model will
  replace (`DIFF_ASYM0`, `KVCAP`, the launch-only slip curve) stay in the register until the lap reads it.

Tests: test168 (new).

### A corner's unsprung mass is its own parts, weighed (build 262)

Phase D of `plans/road-to-v1.md`: `UNSPRUNG_SHARE` (12% of the corner's mass, every car) is retired.

- **What is weighed:** the tyre and wheel (the masses the wheels' inertia already uses, at that axle's width), the
  brake model's own rotor (a carbon-ceramic one is light), the caliper (sliding iron ~4.5 kg, fixed alloy ~3 kg, a
  truck's ~7 kg: catalogue weights, probable), the upright, hub and bearing (9 kg on a 350 kg corner, in proportion:
  teardown weights, probable), half the links, spring and damper, and half a driven corner's shaft. A solid axle is
  unsprung whole (a Ford 8.8 in axle ~80 kg, probable); half a twist beam hangs on the body.
- **What it gives:** MX-5 NA 32 kg a corner (13%), Golf GTI Mk1 34 front / 29 rear, 911 GT3 50 / 62, Mustang GT 57 / 58,
  F-150 Raptor 81 / 92 on its solid axle. Wheel hop 11–14 Hz, as road cars have. Bigger wheels and brakes now cost
  grip over bumps; light ones give it back.
- **What moved:** laps only, through the tyres' load swing over the road: −0.06% (Viper) to +0.13% (Ariel Atom) round
  the test circuit, mean +0.01%. No 0-100, top speed or power moves.
- **Register:** 26 open.

Tests: test166 (updated). Tests: 127 129

### Four sections in place of ten tabs on a phone (build 261)

Owner's decisions 12 and 13 (phone and desktop alike; declutter). No physics changes.

- **BUILD · TEST · DRIVE · MORE.** The ten tabs are four sections: BUILD (engine, vehicle, parts, garage), TEST (live,
  dyno), DRIVE (track, race), MORE (guide, options). On a phone held upright a bar of the four, each with a pixel icon,
  sits at the foot of the screen as an app's does, and the tabs are one strip, four to a screen, that slides to the
  open section and stays at the top while the page scrolls. A section opens on the tab last used in it. The bar keeps clear of a phone's home
  indicator (safe-area inset), and the full-screen TRACK and RACE pages stop above it.
- **Desktop** keeps the ten tabs in one row, with a gap between sections.
- **The header on a phone** is one line of title and one of subtitle; it took three.
- **Left open:** the LIVE cutaway's labels are too small to read on a phone (the canvas is drawn for 640 px and scaled
  down); it needs a phone drawing of its own.

Tests: test167 (new). Tests: 73 51

### The engine's airflow estimates read its own filling, and the manifold answers by its volume (build 260)

Phase B of `plans/road-to-v1.md`: two fitted numbers off the valved engines.

- **`CAM.ampMul` no longer acts on a valved engine.** The exhaust port's flow, a blowdown's mass and the compressor's
  demand were estimated from a flat 0.95 filling times a cam grade's bonus (+4% SPORT, +8% RACE). They now read the
  engine's own integrated intake stroke at that speed (`refFill`). Rotary and two-stroke engines keep the old
  reference until their ports are geometry.
- **What moved:** 41 boosted cars; naturally aspirated power is unchanged. Peak power −5.4% (Civic Type R FK8) to +8.6%
  (Ram 2500 Cummins), most within ±2%; 0-100 −4.9% to +3.6%. Not yet scored against the makers' figures (the check
  runs at the end of the phase); the Cummins was already over its rating and is now further over.
- **Manifold pressure on LIVE follows the manifold's volume** (`mapRateK`): K = VE·Vd·(N/60)·(charges per rev) / V,
  the filling-and-emptying model (Heywood 7.6.2). Behind one throttle V is the plenum and the runners; with a throttle
  per cylinder (ITB, sidedraft, mechanical injection) it is one runner, so those engines answer at once. A 911 GT3
  reads 8 /s at 3000 rpm and 2.7 /s at idle, where every engine had 9 /s times a factor per system. Only the LIVE
  bench reads it; no lap or 0-100 moves.
- **Left open:** the plenum is taken as the engine's displacement (to become the intake part's own figure). Idle speed
  from valve overlap was tried (Fox, Cheng & Heywood's residual correlation with a 30% dilution limit) and not kept: it
  gave 1400 rpm on a SPORT cam and no stable idle on RACE, because the model idles at 0.15 bar where real engines
  hold 0.3–0.4. The register records it.
- **Register:** `MAP_K` becomes "plenum volume"; one number found on the way and added (the induction systems'
  metering and idle); 27 open.

Tests: test166 (updated).

### A register of what is still fitted, and the road to v1.0 (build 259)

Phase A of `plans/road-to-v1.md`. No physics changes; no number moves.

- **`plans/road-to-v1.md`:** the route to v1.0 in phases A to H, with the owner's decisions (every drivetrain, each
  car within 10%, a four-wheel car stepped in time as the base of a later driving game, phone and desktop alike).
- **`plans/fitted-register.json`:** 26 fitted numbers still in the code, each with what it stands in for and the part
  that retires it; 2 kept as game rules (drivers' characters, part costs); 11 files not yet audited (electric,
  hybrid, thermal, friction).
- **README:** the roadmap's finished working queue (builds 70 to 258) moved to `plans/v1-history.md`, unchanged.

Tests: test166 (new; the register only shrinks).

### Emission tile colors on LIVE (build 258)

- **Each species tile** (CO₂, CO, HC, NOx, PM) turns amber then red: pollutants by g/kg fuel on the same denoms as the emit score (40 / 25 / 20 / 8); CO₂ by g/kWh when making power (900 / 1200).
- **Guide wiki** (`gp-emissions`) and README say so. Greek paused.

Tests: test165 (new).

### Derived pipe emissions on LIVE (build 257)

Tailpipe rates from the engine's design, tune and live operating point, not dimensionless analyser indices.

- **Major species from fuel atoms:** each fuel carries H/C and O/C (Heywood CH1.87 / CH1.80; methanol CH3OH; E85 volume blend). CO₂, H₂O, O₂, N₂ and rich CO/H₂ follow λ with a water-gas constant K = 3.5 (Heywood §4.9).
- **CO / HC / NOx / PM as g/s:** the prior λ and temperature trends, scaled by live fuel mass (NOx and diesel PM anchors 15 and 4 g/kg fuel). The cat still cleans in its λ window; oxidised CO/HC add to CO₂.
- **LIVE analyser:** CLEAN / OK / DIRTY plus CO₂, CO, HC, NOx and (diesel) PM in g/s. Hidden on a pure EV. Scorecard `emit` still uses the 0–100 rating (now from g/kg indices).
- **Wear:** diesel OVER-FUEL uses PM g/kg (>2.5) instead of the old index threshold.
- **Left open:** dyno emission columns, Zeldovich NOx, cat brick temperature / O₂ storage, g/km cycles. Challenge emit targets may need a later look if scores shift.

Tests: test164 (new).

### An intercooler's effectiveness from its fins, and its pressure drop on the compressor (build 256)

Item 4 of `plans/parts-design-space.md`, step 2: `INTERCOOLER.eff` (0.62 small, 0.82 large) is retired.

- **Effectiveness from the core.** Each side's film coefficient is a measured j-factor: the charge passages'
  offset-strip fins by Manglik & Bergles (1995), the cooling side's louvred fins by Chang & Wang (1997), over each
  side's surface with its fins' efficiency; cross-flow, both fluids unmixed (Incropera), the cooling air's own capacity
  counted. Cooling air: **11 m/s through the face for every car** (owner's decision): a radiator's face velocity at
  freeway speed, ~25 mph (US patent 6818254; probable). The Golf GTI's large core reads 0.97 at peak power (0.94 at
  full flow at the redline, 0.99 at half of it); the small core about 0.62 at the Golf's flow.
- **The drop is made up by the compressor.** The wastegate holds the manifold at target, so the wheel delivers target
  plus the core's and the pipe's drop: hotter charge, more turbine work, and a supercharger's drive pays for it too.
  Golf GTI: 5.1 kPa through the core at peak power, 8.9 kPa core and pipe at 5000 rpm.
- **A factory core is sized for its engine** (owner's decision; one rule for every car, as the factory air filter is):
  its listed size, or taller when the engine's full flow passes Garrett's rating for that end (its 600 hp
  610×203×89 mm core, 0.50 kg/s by Garrett's airflow rule; probable). Without it a 550 hp V8 pushed 0.5 kg/s through a
  Golf's core: the Ford GT lost 20%, the Hellcat 9%.
- **What moved:** 43 boosted cars (and the e-POWER's engine). Peak power −12.2% (Ford GT, small core at 0.44) to +7.5%
  (Civic Type R); most small turbo cars +2 to +4%, the big supercharged V8s −4 to −5%, the RX-7 −7.5% (its small core
  falls to 0.52). Mean 0-100 error against the real figures on these cars **7.76% → 8.24% (worse)**: most small turbo
  cars were already quicker than their real figures, and a cooler charge makes them quicker still. Not tuned back.
  **The owner accepted this drift for release** (2026-11-09): it is to be fixed in future updates, by the physics that
  is missing (per-car twin and water-to-air cores, parked; whatever else makes the small turbo cars quick), never by
  tuning values back.
- **Left open:** the big-flow cars that really use two cores or a water-to-air one (Ford GT, Hellcat, ZL1, 720S/750S,
  GT-R) are on one air-to-air core; the cooling air does not follow car speed; Chang & Wang's correlation is
  extrapolated to 75-80 mm deep cores (its data run shallower); the drop's density is taken at 313 K.

Tests: test163 (step-2 checks added); test40 now reads its charge-heating checks at the compressor's outlet, before
the core: a derived large core gives back nearly all the rise on its small fixtures, so the charge after it barely
moves with boost. That is the core's physics, and the compression heating the test is about is unchanged.

### The intercooler as a part (build 255)

Item 4 of `plans/parts-design-space.md`, step 1.

- **The PARTS tab designs an intercooler**: the core's width (the charge's path), height and depth, its cooling fins
  per inch, and the charge pipe's length. It feeds the charge path the same numbers the two factory cores always fed:
  the volume to fill (pipe plus the core's charge side, 40% of its gross volume), which sets spool, and the
  effectiveness. The effectiveness keeps build 136's NTU law, with each side's conductance scaled by the core's own
  surfaces: the charge side by w·(h·d)^0.2 (area, and speed through the end), the cooling side by w·h·d·fpi.
- **The factory cores as dimensions**: SMALL 250×150×80 mm, LARGE 600×250×75 mm, 14 fpi (typical cores, probable).
  Written down as a part, each is that core exactly (0 difference in torque, effectiveness and volume on three turbo
  cars). On the Golf GTI Mk7, a large core 400 → 600 → 800 mm wide reads 0.79 → 0.86 → 0.93 at peak power.
- **Pressure drop (new), shown only**: the charge passages' offset-strip fins by Manglik & Bergles (1995), the tanks'
  Kc + Ke ≈ 1 (Kays & London), the pipe by Blasius. The Golf's large core reads 5.8 kPa plus 7.3 kPa in its pipe at peak
  power; design practice is 1–2 psi (7–14 kPa) at full flow.
- **No factory car moved**: the factory path is unchanged and fingerprint identical.
- **Left open, the next build:** the effectiveness is still anchored to the factory cores' quoted 0.62 and 0.82
  (`INTERCOOLER.eff`), interpolated on log volume between them, and the pressure drop is not yet taken off the boost.
  Both go together, for every intercooled car. One core carries a twin-turbo's whole flow. Greek is paused.

Tests: test163 (new); test120 now lists the part kinds as built (it still expected four, without the cam of build 249).
### Dashboard lamps and starter/power stubs on LIVE and DYNO (build 254)

Telltales under LIVE OUTPUT, and Starter / Power Off above the throttle — UI only; no physics change.

- **Lamps:** COOL and OIL follow the existing overheat / cold-oil / hot-oil cuts (same as the status line and
  canvas bars). BATT lights on low 12&nbsp;V (or low pack SOC on an EV). On a hybrid, HYB shows the drive mode
  and warns when the engine is off. OIL P and FAULT stay dim stubs: oil pressure and fault codes are not
  modeled yet.
- **STARTER / POWER OFF:** on a hybrid they set and clear `engOn` (the same flag drive mode already uses). On
  a plain ICE they flash that start-stop is not modeled yet and leave rpm alone. On a pure EV they are
  disabled.
- **Guide** (`gp-driving`) mentions the lamps and the stubs. Greek for the new strings is paused.
- **Left open:** oil-pressure model, OBD/DTC fault codes, and ICE cranking / start-stop physics (the buttons
  are ready for them).

Tests: test162 (new). Fingerprint unchanged (UI only).

### Real cars' own tracks and CG height, batch 3 (build 253)

Item 3 of `plans/parts-design-space.md`, step 2, last batch: the remaining categories and the earlier gaps.

- **27 cars** get their published tracks and overall height, or the height alone where their tracks were already
  listed or not published (auto-data.net, each car's own page): the Turbo Performance, American V8, Supercar, Diesel,
  SUV and two-stroke cars, and the MX-5 ND, Civic Type R FK8, Evo IX, RS3 8V and Silverado HD left open before.
  **85 of 92 real cars now carry their own CG** (0.388 × height) and 81 their own tracks.
- **What moved:** 580 fingerprint values, all on these 27 cars. 0-100 −0.10 s (Silverado HD) to +0.05 s; laps of
  'tech' −0.37% (Urus) to +1.60% (Silverado HD, the tallest: CG 0.79 m). Mean 0-100 error against the real figures on
  these cars **9.55% → 9.51%**. 7 other cars change only their lap hash (the racing-line cache, as before).
- **Unsure:** sibling-trim figures for the Land Cruiser, Ram 2500, Hilux (2.4 page) and Delta Integrale (16V Evo);
  the Mustang's height is the hardtop's; disputed heights for the Cayenne and Grand Cherokee; the Trabant's is the
  601 generation's. Batch 3 was checked against one source only.
- **Left open (7 cars on their class's CG):** no verified figures for the Ferrari Dino 246, Buick GNX and Sierra RS
  Cosworth, nor the F-150 Raptor (the only page found was the plain F-150's, a narrower truck); the roofless Atom,
  Mono and SR3 for good. The classes' own CG and track stay hand-set.

Tests: test161 (`NO_H_BUDGET` 34 → 7; the CG ceiling 0.75 → 0.85 m: NHTSA measured F-250s at 0.744–0.757 m on
1.83–1.87 m roofs, and the 2.03 m Silverado HD is 0.79 m).

### Real cars' own tracks and CG height, batch 2 (build 252)

Item 3 of `plans/parts-design-space.md`, step 2, second batch: the NA Sports, Kei & City and Compact Turbo cars.

- **20 cars get their published front and rear tracks and their overall height** (auto-data.net, each car's own
  page, checked against Wikipedia), so their CG is 0.388 × height (build 251's NHTSA rule) and their load transfer
  uses their own tracks. The Honda Beat gets its height only (no published track). A new body field carries the
  tracks (`tf`, `tr`) of a car whose suspension `SUSP_REAL` does not list, so no car's geometry changes.
- **What moved:** 548 fingerprint values, all on these 20 cars. 0-100 −0.06 s (911 RS 2.7, C63) to
  +0.06 s (Swift Sport); laps of 'tech' −0.87% (Beat) to +1.34% (911 RS 2.7). Mean 0-100 error against the real figures on these
  cars **7.77% → 7.69%**. 23 other cars change only their lap hash (the circuit's racing-line cache, as in build 251).
- **Unsure** (marked on the preset): a sibling trim's figures for the Integra Type R DC2, 911 Carrera RS 2.7 and
  E-Type 3.8; ranges or disputed figures for the 370Z, Swift Sport, Golf GTI Mk1, 205 GTI and M5 E39.
- **Left open:** no figures yet for the MX-5 ND, no track for the Ariel Atom (its CG stays its class's, it has no
  roof). Batch 3: Turbo Performance, American V8, Supercar, Diesel, SUV, pickup, two-stroke and track cars.

Tests: test161 (`NO_H_BUDGET` 54 → 34); test115 compares a preset's body with the research pack's without the fields
sourced after it (tf, tr, h).

### A real car's CG height from its overall height, batch 1 (build 251)

Item 3 of `plans/parts-design-space.md`, step 2, first batch: retiring the class CG height the real cars carried.

- **The rule.** Makers almost never publish a CG height; they always publish the overall height. NHTSA measured both on
  330 light vehicles weighed unladen (SAE 1999-01-1336, Heydinger et al.). CG / roof height has a median of **0.388**
  (sd 0.017; cars 0.391, trucks, SUVs and vans 0.385), and the paper finds it "does not discriminate between vehicle
  classes or mass". So a real car with a published height `h` now has CG = 0.388 h (`CG_ROOF_RATIO`). The method and
  the script are in `research/cg-height/`.
- **Batch 1: the 38 cars that already had published tracks** get their overall height (Wikipedia spec boxes; where
  only a range over trims is given, its lowest, marked unsure). CGs move from the class's 0.44–0.52 m to 0.429 m
  (Diablo VT) – 0.582 m (Alto Works); most rise 0.02–0.06 m (the hand-set class figures sat low).
- **What moved:** 920 fingerprint values, all on these 38 cars. 0-100: −0.12 s (Hellcat) to +0.05 s; laps of 'tech'
  −0.15% to +0.93% (the tall city cars slow most). Mean 0-100 error against the real figures **10.10% → 9.77%**. 15
  other cars show a changed lap hash with identical lap times: the hash includes the circuit's cache of the last ~13
  cars' racing lines, not a change to those cars.
- **Left open:** no verified height yet for the Civic Type R FK8, Lancer Evo IX, RS3 8V and Silverado 2500HD (class CG
  kept). The 50 cars without published tracks come in later batches, by category. The roofless Atom, Mono and SR3 keep
  their class CG for good: their published height is a roll hoop's. The classes' own CG stays hand-set.

Tests: test161 (new; `NO_H_BUDGET` 54 may only shrink); test160 now sets the exact CG when it writes the factory's
numbers as DESIGNED (the form shows them to 1 mm).

### The chassis numbers as a part (build 250)

Item 3 of `plans/parts-design-space.md`, step 1: the part itself.

- **A CHASSIS NUMBERS card on the VEHICLE tab**: wheelbase, front and rear track, CG height and the static front weight
  share. On FACTORY it shows the car's own (a real car's wheelbase, published tracks and split with this engine; the
  class's CG). Change any of them and the chassis is DESIGNED: the numbers take the factory's place in the same load
  transfer, roll, brake balance and diff traction. On the M3 E46, CG 0.36 → 0.60 m rolls 2.8 → 5.2 deg/g and laps the
  mixed circuit 66.4 → 67.9 s; a rear track 0.15 m wider rolls 4.0 → 3.6 deg/g and, on the same springs, takes more of
  the roll (an axle's roll stiffness grows as its track squared).
- **Ballast**: kg, where it sits along the car (its front axle's share) and its height. It is mass on the scales, and it
  moves the split and the CG by its mass against the car's (mass-weighted means; no fitted number).
- A designed chassis or ballast is not the factory fit; REFIT FACTORY SPEC and a new chassis put the factory's back.
  Both travel with a saved build and a share link.
- **No factory car moved.** The factory's numbers written down as DESIGNED give the same lap, 0-100 and load transfer,
  exactly, on a Golf GTI, an M3 and the SPORTS COUPE class. Fingerprint identical.
- **Left open:** a longer wheelbase or a wider track adds no mass, frontal area or cost here, and the car's picture keeps
  the factory wheelbase. A designed split is the car's own as built, so a later engine swap moves the FACTORY split but
  not a designed one. Step 2 (the next build) retires the class-median CG height and track the real cars still carry,
  for each car's own sourced figures. Greek for the new text is paused (owner's decision).

Tests: test160 (new).

### The camshaft as a part, and a plan for the parts to come (build 249)

- **A plan** (`plans/parts-design-space.md`): which parts to open to design next, in what order, and the rule the owner
  set for them: values stay honest. A part's numbers come from a real car's published spec or one rule applied to every
  car, never tuned to win back a figure. Each part comes in two builds: the part itself, which moves no factory car, then
  the retirement of the fitted number it stood beside, which reports what moved.
- **The PARTS tab designs a camshaft**: duration (seat to seat), valve lift in mm, lobe separation, lobe profile
  (GENTLE, STREET or RACE, the three grinds the factory cams use) and the VVT phaser's range. It feeds the same physics
  the four factory cams always fed: the integrated intake stroke (where the intake closes), the overlap, trapping, valve
  float and friction. On the M3 E46 a sport cam stretched from 236 to 276 degrees fills best at 6300 → 6800 rpm, and
  more lift (7 → 10 mm) or a harder lobe floats the valves sooner (8900 → 8000 rpm).
- **A designed cam runs on the maker's springs.** A factory engine's springs are sized for its factory cam; a designed
  cam keeps the springs of the factory cam its class is, so a wilder cam floats sooner instead of bringing its own.
- **No factory car moved.** The cam's share of the build and the charge path were split into `deriveCam` and
  `deriveCharge` so the preview can re-run them; a factory cam written down as a part gives the same engine (within
  1e-6 of torque, from rounding the lift). Fingerprint identical.
- **Left open, the next build:** what the factory cams still carry as fitted grades (`CAM.ampMul` in the airflow
  estimates, `idleRpm`, `loWiden`) a designed cam takes from the factory cam nearest in duration and separation. The
  exhaust lobe is taken as the same as the intake's. Greek for the new text is paused (owner's decision).

### A diagnosis under the dyno curve (build 248)

The DYNO tab already showed peaks, the grade and the rpm table. It did not say what to change when the engine was not
running smoothly — the engineer had to read the scorecard marks and guess.

- **`diagnoseEngine()`** reads the build's specs, the scorecard and the as-tuned pull (and the live bench when it is
  already hurting). Findings reuse the same limits as WHAT HOLDS IT BACK and the reliability index: valve float before
  the redline, knock past `KNOCK_TARGET`, lumpy idle from overlap, a peaky band, weak low-end, piston speed above
  25 m/s, under-cooling, petrol VGT heat, an as-tuned pull well under best-power, plus cold oil / overheat / low
  voltage on the cell. Each finding names a fix.
- **On the DYNO result sheet**, a DIAGNOSIS block lists them (or says the pull is smooth). An electric drive gets the
  same block for short peak hold, low pack charge and a hot winding.
- **Guide and README** mention it. No physics change; fingerprint unchanged. Greek for the new strings is paused
  (owner decision); the guide's Greek for `dynoResult` is still the pre-diagnosis text.

Tests: test158 (new).

### The vehicle's design as cards, like the engine's (build 247)

Builds 238 and 239 put the electric drive and the combustion engine in cards. The VEHICLE tab, about thirty fields in
four grids of bare values, now gets the same treatment, on the same code (`src/js/design-cards.js`).

- **Six cards.** CHASSIS & DRIVE (chassis, drivetrain, differential, traction control, speed limiter), GEARBOX (type,
  speeds, spacing, the GEARING slider, GEAR RATIOS…), WHEELS & TYRES (compound, speed rating, wheel, width, aspect,
  front width), AERO & WEIGHT, BRAKES & STEERING, and SUSPENSION (kit, geometry, springs, bars, dampers, the
  SUSPENSION CALCULATOR… and G-G DIAGRAM… buttons). Every field keeps its id, so saves, presets and the physics read
  them as before.
- **The same help as the engine's.** A slider whose ticks are the 100 factory cars, a ? on every input (what it is,
  what it trades, which real cars use each choice, a link to its guide page), and the effect of each change beside it.
  BASIC hides 8 finer settings (front tyre width, steering ratio, the six spring, bar and damper steps).
- **WHAT YOUR CAR DOES**: 0–100, top speed, 400 m, weight, grip, cost, and a graph of the drive force in the best gear
  against drag and rolling resistance over road speed, which cross at the top speed, with the driven tyres' grip
  dotted. **WHAT HOLDS IT BACK** names what stops the car: the tyres' speed rating (with a ▲ on the rating and in the
  menu when the car outruns it), the limiter, or grip at the launch. On a phone it is a bar at the bottom.
- **A picture**: the tyre in section, to scale.
- **Nothing is new physics.** The form was already live: each field rebuilds the car on input. The cards read the car
  and its run as `buildVehicle` leaves them, so the side panel's figures are PERFORMANCE's. The fingerprint is
  identical to build 246's.

Left open:

- The GEARING slider's label shows the slider's nominal final drive (4.90 to 2.60), while the car runs the one matched
  to its engine; the GEARBOX card's summary shows the one it runs. They have differed since the matching was added.
- test28 opens the GEARBOX card before choosing a gearbox, because a Playwright click needs the field on screen.

Tests: test157 (new); test28 (updated as above).

### A hybrid's 12 V comes from its pack through a DC-DC converter, not an alternator (build 246)

The combustion physics charged every engine for an alternator: a constant belt drag (0.035 bar of friction for the
120 A one) and the torque to make the 12 V current. A hybrid has no alternator. The Prius, the Ioniq, the Qashqai
e-POWER, the 330e and the 918 all run their 12 V side off the traction pack through a DC-DC converter. The hybrid's own
code already took that load from the pack (300 W in the drive cycle, 14 V on the LIVE bench), so a hybrid paid for its
12 V twice. Reported by the owner.

- **Physics:** a hybrid's engine has no alternator drag and no charging torque (`engine.dcdc`). An engine without a
  hybrid system keeps its alternator as before.
- **Form:** ALTERNATOR is hidden for a hybrid. COOLING & ELECTRICS, the design summary and the report say "12 V: DC-DC
  from the pack". The guide's electrical page says so too, in English and Greek.
- **Cost:** the DC-DC converter is priced as the 120 A alternator it replaces, for want of a source.

What moved (fingerprint, 134 values, only the five hybrids):

| Hybrid | Engine power | WLTP, L/100 km (maker) | 0-100 km/h |
|---|---|---|---|
| Ioniq Hybrid | 117 → 118 hp (real 104) | 4.77 → 4.62 (4.4): +8.4% → +5.0% | 9.46 → 9.36 s |
| Prius | 95 → 96 hp (real 97) | 4.34 → 4.21 (4.14): +4.8% → +1.7% | 11.11 → 11.03 s |
| Qashqai e-POWER | 154 → 155 hp (real 156) | 5.77 → 5.62 (5.3): +8.9% → +6.0% | unchanged |
| 330e | 195 → 197 hp (real 182) | 6.60 → 6.49, held charge | 5.66 → 5.65 s |
| 918 Spyder | 552 → 554 hp (real 599) | 7.01 → 6.88, held charge | unchanged |

The three hybrids with a maker's WLTP figure all come closer to it. Engine power moves 1-2 hp: closer for three cars,
1 point further for the Ioniq and the 330e, whose engines were already over their ratings.

This build was written at build 240 and merged after builds 242–245, so the table above is from before the derived
friction (build 243). On top of it, the hybrids' WLTP figures fall from 4.51 to 4.33 (Prius, 4.6% over Toyota's
4.14), from 4.99 to 4.83 (Ioniq) and from 5.91 to 5.80 (Qashqai e-POWER). test117 and test119 had set build 243's
figures as floors, and those floors are now tightened to these values.

The hybrid BSFC map stores its cells as 32-bit floats but kept its best as a 64-bit number. A cell could then read up
to about 1e-5 g/kWh under the "best", and with this build's figures test108 caught one. The best is now taken at the
map's own precision.

Tests: test152 (new) checks every hybrid has no alternator and the same engine without its hybrid system keeps one,
that power never falls, and the form and summaries say DC-DC.
### Smaller diffs and searches for the agents that build the game (build 245)

Nothing in the game changes: the fingerprint of every car, lap and race is identical to build 244's. This build is about
what each pull request costs to make. A session measured on builds 238–244 spent $74 on about six pull requests, and 67%
of that went to re-reading its own context on every call. That context grew to ~380k tokens, partly from very large
diffs and search results that stayed in it for the rest of the session.

- **`src/js/i18n.js`: one translation per line.** Builds had been adding their strings onto a single line, and the
  longest held 31,380 characters, mostly Greek. A diff or search that touches a line prints all of it, so build 239's
  six changed lines made an 80 KB diff, and `index.html` repeated it. 274 such lines are now 1,334, one entry each. The
  three tables are byte-for-byte the same objects, keys in the same order (checked by evaluating them before and
  after). What is still long is a single guide paragraph each, the longest 8,730 characters. `tools/split-i18n.mjs`
  does the split, refuses to write if any translation would change, and reproduces this build's file byte for byte
  from build 240's. Branches that still add strings the old way resolve with it: keep both sides' entries, run it.
- **`.gitattributes`: `index.html` is `-diff linguist-generated`.** `git diff` and `git show` print one line for it
  instead of repeating the `src/` diff (191 KB of build 239's 406 KB `git show`), and GitHub folds it in a pull request.
  Merging is unchanged; `git diff --text -- index.html` still shows it.
- **`.ignore`: searches skip `index.html` and `_v_late6.html`.** Both only repeat `src/`. A search for
  "Combustion engine" printed 63 KB; it now prints 460 bytes.
- **`AGENTS.md` section 10, "Keeping the context small",** and a line in the README: one session per pull request, no
  waits over an hour in a session (the cache lasts an hour), check CI once, `git diff --stat` before a full diff, and
  large files read in parts.
- **test156** checks that every line of the three translation tables is one entry, that the page holds exactly the
  keys those lines give, that Greek still comes through, and that git and searches treat `index.html` as generated.

Left open, for the owner: `CHANGELOG.md` is 376 KB, and an agent that opens it whole reads its first 2,000 lines;
moving older entries to an archive file would help, but past entries are the owner's. `_v_late6.html` (695 KB, an old
snapshot of the page unchanged since build 191) could probably be deleted.

### A carburettor's restriction is its venturi, and the intake systems lose their fitted ramps (build 244)

The second step of the top-end fade the owner asked for (build 243 was the first, the derived friction). The inlet
Mach index turned out not to be the gap: on the corrected E30 M3 it reaches Taylor's knee (Z ≈ 0.5) right at the real
power peak, which is how engines are designed. What was missing is in the intake systems.

- **The fitted ramps are gone.** Every intake system scaled the charge by a fitted ramp from idle to the redline:
  individual throttle bodies +8% at the redline, sidedraft carburettors +6%, mechanical injection +5%, a 4-barrel
  −3%, a 1-barrel −16%, with low-rpm terms of −7% to +3%. Ramps that rise with rpm were holding up the top end of the
  ITB and mechanical-injection engines (the E30 and E46 M3s, the M5 E39, the 190E, the McLaren F1).
- **A carburettor's restriction is its venturi.** Carburettors are rated by the air they pass at a set pressure drop,
  1.5 inHg (5.08 kPa) for a four-barrel (Holley; one- and two-barrels are rated at 3.0 inHg, the same venturi measured
  harder), and a venturi's drop goes with the square of the flow. No preset gives its carburettor's rating, so each is
  sized by the makers' rule, CFM = CID × rpm × 0.85 / 3456 at the redline. It costs about 5% of the charge at full
  revs and almost nothing low down: a carburettor engine's own fade.
- **Injection** (a single throttle, ITBs or mechanical) has no venturi. Its throttle plates, wide open, are left out,
  as before.

| Against 98 real engines' rated power | Build 243 | Build 244 |
|---|---|---|
| Mean signed error | −0.1% | −1.7% |
| Mean absolute error | 7.5% | 6.9% |
| Median absolute error | 3.6% | 3.6% |
| Within 10% | 78 | 82 |

It moves the 18 engines with carburettors, ITBs or mechanical injection, by −15 to −2%:

| Engine | Build 243 | Build 244 | Rated |
|---|---|---|---|
| Ferrari Dino 2.4 V6 | 245 hp | 208 | 195 |
| Lamborghini Countach 3.9 V12 | 425 | 362 | 375 |
| Ferrari 365 GTB/4 4.4 V12 | 404 | 349 | 352 |
| BMW S70/2 (McLaren F1) | 651 | 593 | 627 |
| BMW S62 (M5 E39) | 461 | 420 | 400 |
| BMW S54 (M3 E46) | 354 | 323 | 343 |
| Mercedes M102 2.3-16 (190E) | 217 | 204 | 185 |
| Porsche 911 2.7 RS | 240 | 225 | 210 |

The Jaguar XK (180 against a 1960s gross 265) and the 289 (282 against a gross 225) are gross ratings no net model
meets. No other engine moves.

Left open, named:
- **The catalyst's fitted ramp is kept.** Its brick is already a porous plug in the exhaust back-pressure, and it was
  also taken off the charge as a ramp to the redline (up to 5% for a stock catalyst), which counts it twice. Removing
  it lifted nearly every factory engine 5–6% (mean signed error +3.6%, 70 within 10%), so it has been holding down an
  error elsewhere. It is named in the code and left for the audit of fitted parts, not removed blind.
- **The E30's torque shape is still flat.** It makes 217 Nm at 4750 and 213 at 6750, where BMW's figures are 240 and
  208. The rest of the fade is in the integrated intake stroke, whose fill keeps rising to the limiter on short
  runners. Its peak is 212 hp at 7200 against 197 at 6750.
- **Every carburettor type is sized by the same rule,** so at full throttle a one-barrel breathes like a four-barrel.
  The types still differ in metering, response and idle.

test145's list of engines that wear at full load grows by one, the Ferrari 365 GTB/4. Its carburettors now fade at
the top, so its power peaks below the limiter. Held at full load there for 120 s, as the test does, the lumped
thermal model's fitted temperature rises put its oil at 149 C. Before, its peak sat near the limiter, where the test
puts almost no load on the dyno. This is the same fitted thermal model that test145 already names for 14 engines.
test60's RMS power error across 89 engines falls from 11.2% to 10.4%; torque goes from 8.5% to 8.9%.

test153 had required the E30's torque within 5% of BMW's 240 Nm. It is now 218 Nm (−9.2%). The 240 had depended on
the fitted ITB ramp, worth +4% of the charge at 4750 rpm, and on the old friction. Its power came down from +21%
(build 242) to +7.5% (212 hp against 197.3). The test keeps the 5% check and takes build 244's 218 Nm as a floor,
naming the gap: the integrated intake stroke's fill, which shapes the curve.

The GEAR RATIOS window's "ideal" line, peak power at every speed, took the peak from the torque curve's sample
points. It draws torque as straight lines between them, so power, which is torque times rpm, is a parabola there and
can peak between two points. With the M3 E46's power now peaking short of its limiter, one gear was drawn above the
ideal, and test92 caught it. The ideal now includes each segment's vertex.

Tests: test155 (new) checks that a carburettor costs its venturi's drop at each rpm, sized by the rule; that the loss
grows from under 1% to over 5% at the redline; that injection systems breathe alike at full throttle, as do the
carburettor types; and that the catalyst's named ramp is still there.

### Engine friction is derived from the engine's own bearings, pistons, rings and valvetrain (build 243)

Until now every piston engine's rubbing friction was one fitted curve, (0.55 + 1.8·10⁻⁸ N²) bar times a stroke factor
1 + (S − 86)/320, the same for a pushrod V8 and a twin-cam four. Nothing in it came from a measurement. It was found
while looking for the E30 M3's missing top-end fade (build 242): the owner asked for that fix next, in two steps,
friction first.

- **The model.** Friction is now the Patton–Nitschke–Heywood model (SAE 890836) as revised by Sandoval and Heywood
  (SAE 2003-01-0725; D. Sandoval, MIT thesis 2002, App. A-2), in `src/js/friction.js`. Each part is charged in its own
  lubrication regime: main-bearing seals, main and rod bearings, the oil pumped through them, the piston skirt, the
  rings and their extra load under gas pressure, the camshaft bearings, the cam followers, the valves in their
  guides, and the oil pump, water pump and alternator. It reads bore, stroke, cylinders, valves, lift, compression,
  intake pressure and the valvetrain.
- **A new input, VALVETRAIN,** on HEAD & VALVES: twin or single cam over buckets, rockers or roller fingers, or
  pushrods with flat or roller lifters. Its constants are the thesis's Table 4.2. Twin cams over buckets rub the
  least; a roller beats the same layout sliding. It is set on 42 factory engines where the layout is well documented
  (for example the GM and Chrysler pushrod engines, Honda's VTEC rockers, the EcoBoosts and BMW's turbo engines). The
  Honda K20s, the GNX and the Prius are marked `unsure`. Elsewhere, and on a design of your own, it follows the valves:
  four or five valves get twin cams over buckets, two get a single cam with rockers.
- **Size of the change.** For the S14 at 3000 rpm it is 1.09 bar, against 0.71 from the old curve; at 6000 rpm, 1.68
  against 1.19. Every piston engine loses power, from 0 to 6.5% (2.8% on average).

| Against 98 real engines' rated power (measured before build 242's E30 preset merged) | Before | After |
|---|---|---|
| Mean signed error | +2.8% | −0.1% |
| Mean absolute error | 7.4% | 7.5% |
| Median absolute error | 3.7% | 3.6% |
| Within 10% | 74 | 78 |
| test60's RMS error, 89 engines: power / torque | 11.8% / 8.4% | 11.2% / 8.5% |

The sim no longer overrates engines on average. The engines furthest from their figures are where they were: the
rotaries, the 1960s gross ratings and the high-revving NA engines, whose power still climbs to the limiter. That is
the missing top-end fade, which is the next build.

Held at the model's reference rather than derived, and left open:
- **Oil viscosity, ring tension and liner roughness** are the thesis's 1980s reference engine (10W-30 at 90 C), so a
  modern low-tension ring pack is charged a little too much. Warm-up and overheating still use the older
  oil-temperature factor, now applied to the derived friction. Replacing that with the thesis's Vogel viscosity is
  its own change.
- **Bearing sizes** are 0.65 (main) and 0.56 (crankpin) of the bore, the mean of six engines' maker figures, with a
  width of 0.35 of the diameter. Both are probable.
- **The pushrod roller constant.** The thesis prints 0.5, the same as its oscillating constant and 33 times the other
  rollers. That is taken as a misprint, and the single-cam rocker's 0.0151 is used.
- **The alternator** is in the model's accessory term while not charging, and the sim still charges its own belt drag
  (0.02–0.05 bar), so 2–5 kPa is counted twice.
- **Rotaries and two-strokes** keep the old curve, because the model was built for poppet-valve four-strokes.
- **The hybrids burn 5–7% more on the WLTP cycle.** The model's ring and liner reference is a 1980s engine, which
  overcharges the efficient engines hybrids use: Ioniq 4.62 → 4.99 L/100 km (Hyundai 4.4), Prius 4.21 → 4.51 (4.14),
  Qashqai e-POWER 5.62 → 5.91 (5.3). A modern oil does not help: by the thesis's own table, a 5W-20 is no thinner than
  its 10W-30 at 90 C. test117 required the Ioniq to stay 0.1 L/100 km under build 201's 5.05, and it is now 0.06
  under. It now records build 243's figures as a floor, so the hybrids may not burn more, and names the gap until a
  ring factor for modern engines is sourced. test119 had required the Prius's engine within 5% of Toyota's 96.6 hp
  (it now makes 89) and its cycle within 5% of 4.14. It keeps those checks, but where the gap applies it takes build
  243's 89 hp and 4.51 as the floor. This was the owner's call.

test60's list of known anomalies is one shorter. The Aygo's power no longer climbs to its limiter, and the
Cummins's boost no longer falls away. The F40 joins the engines whose power still climbs at the limiter: 466 hp at
7600 rpm against its 7700 limiter (real 478 at 7000). The old curve's N² term had been holding its peak just below.
That is the same missing top-end fade, and it is the next build's.

Tests: test154 (new) computes the S14's friction by hand from the thesis's equations and checks that the sim gives the
same value. It also checks that friction rises with rpm, intake pressure and stroke, the valvetrains' order, that
rotaries and two-strokes keep the old curve, the VALVETRAIN field and its Greek.
### The BMW M3 E30's engine is the 1986 car's: sport cam, no catalyst, its airbox (build 242)

The owner asked whether the E30 M3 had a catalytic converter, and why it ran a race cam. It didn't, and it shouldn't.

- **Catalyst: none.** The 1986 launch car made 147 kW / 200 PS at 6750 rpm and 240 Nm at 4750 without a catalyst.
  The catalyst came to the German market in 1987 and cut it to 143 kW / 195 PS and 230 Nm (BMW Group Classic; ADAC).
  The preset had no `cat` field, so it took the default STOCK catalyst.
- **Cam: SPORT, not RACE.** The S14's stock intake cam is about 246 deg with 10.7 mm lift. This model's grades are
  STOCK 220, SPORT 252 and RACE 284 deg, and 284 deg is Schrick's competition cam for the S14.
- **Filter: STOCK.** The road car breathes through BMW's airbox and paper element (probable; marked `unsure`).
- **Rating: 197.3 hp.** 200 PS is 197.3 mechanical hp, the unit every other preset uses. It was entered as 200.

| | Before | After | BMW |
|---|---|---|---|
| Power | 220 hp at 7200 (+11.5%) | 239 hp at 7200 (+21.1%) | 197.3 hp at 6750 |
| Torque | 221 Nm (−7.9%) | 240 Nm (0.0%) | 240 Nm at 4750 |

The torque now matches exactly. The power reads further over, because the wrong cam and the catalyst had been
cancelling part of a model error: the **missing top-end fade** that test60 has named for this engine since build 199.
Its power keeps climbing to the 7250 rpm limiter, where the real S14 peaks at 6750 and falls away. That is the next
build (243). The fingerprint moves only this engine and the M3 (E30) car built on it.

Tests: test153 (new) checks the preset's sourced inputs, its torque within 5%, and its power inside test115's 25% band.
test145 now compares the oil at the end of its two 120 s runs, not the highest reading. Both runs start the oil at
100 C. The corrected E30's oil cooler holds it below that at full load, so both runs peaked at 100.0 and the test said
full load was no hotter. At 120 s it reads 99.9 C at full load and 96.3 free-revving, with the coolant at 91.6 and
89.7, so full load still heats it more. On `main` the old preset had passed by 0.1 C.
### The cards' pictures are drawn when you come back to them, and PLUG-IN stays PLUG-IN (build 240)

- **Blank pictures.** In builds 238 and 239 the cards' pictures and the side panel's curve were drawn only while they
  were on screen. Picking a build from the list jumps to the DYNO tab, so they were worked out while hidden, and
  nothing drew them when you came back to ENGINE. The rotor and stator, the battery, the cylinder and the WHAT THE
  MOTOR DOES / WHAT YOUR ENGINE DOES curve stayed blank until you changed something. Now a picture is redrawn whenever
  it comes into view or changes size (a ResizeObserver in `src/js/design-cards.js`), so both forms are fixed at once.
  Reported by the owner.
- **PLUG-IN in Greek.** A plug-in hybrid is "plug-in" in Greek too, as its makers and buyers say it. The field PLUG-IN,
  PLUG-IN DEPLOY (now ΑΠΟΔΟΣΗ PLUG-IN) and the hybrid guide pages said ΕΠΑΝΑΦΟΡΤΙΖΟΜΕΝΟ; they now say PLUG-IN or
  plug-in. "Από την πρίζα" stays where it means energy taken from the wall socket. test87 allows the word PLUG in Greek
  text, as it allows WLTP and eCVT.
- No numbers moved: the fingerprint is identical to build 239's.

Left for the next build: hybrids are still charged for a belt-driven alternator (its drag and its charging torque on
the crank). Real ones run the 12 V system from the traction pack through a DC-DC converter. That is a physics change,
so it gets its own build.

Tests: test151 (new); test87 (allows PLUG).

### The combustion engine's design as cards, with help and a live preview (build 239)

Build 238 put the electric drive in cards. The combustion engine, about fifty fields in seven grids of bare values,
now gets the same treatment. This is the second part of the interface update; VEHICLE and PARTS would follow.

- **Six cards.** BLOCK (cylinders, layout, bore, stroke, eccentricity, compression, redline), HEAD & VALVES (valves,
  cam, VVT, the overlap readout, valve material, springs, the valve-float readout, EGR), AIR & BOOST (intake type,
  boost, intercooler, turbo size and arrangement, compressor wheel, housing, VGT, anti-lag, supercharger, boost taper,
  torque limit, diesel governor, nitrous), INTAKE & EXHAUST (metering, air filter, runners and their readout, exhaust
  and its readout, catalyst), FUEL & SPARK and COOLING & ELECTRICS. ENGINE TYPE stays above the cards, as it serves the
  electric build too. The fuel map, the hybrid sections and the electric drive's cards follow the engine's cards.
- **The same help as the motor's.** One line per input, with a slider whose ticks are the 95 factory combustion engines
  and the range they span shaded. A ? explains every input, readouts included, and links to the guide page for that
  input (compression to knock, the runners to intake waves, and so on). The effect of each change appears beside the
  input. BASIC hides 14 finer settings; ADVANCED shows them.
- **Fields the design does not use are not shown.** These are the fields the form already disabled: boost and the
  turbo's settings on an engine without one, the octane on diesel, the eccentricity on a piston engine. Before, they
  sat greyed out in the grid.
- **WHAT YOUR ENGINE DOES**: peak power and torque (and where they arrive), displacement, grade, reliability, cost,
  the power and torque curve and the mean piston speed at the redline. **WHAT HOLDS IT BACK** compares the valve-float
  rpm with the redline, and knock with the limit an AUTO ECU retards to (KNOCK_TARGET), and says which binds, with a
  ▲ on the redline or compression and in the menu when one does. On a phone it is a bar at the bottom (hp · Nm · L ·
  grade). A hybrid shows the engine's cards and the motor's; on a phone only the engine's bar is fixed.
- **A picture**: one cylinder to scale, the piston at the top and the bottom of its stroke, with the space left above
  it, which the compression ratio sets.

How the preview stays honest:

- It is BUILD itself. `buildEngine` is now `buildEngineCore` (the engine, from the form) plus the screens it refreshes
  (the summary, the challenge, the fuel map, the vehicle). The preview runs `buildEngineCore` on the form against the
  live engine and state, then puts back the engine, the state, the build counter and the dyno and knock caches. The
  readouts in the form (valve float, overlap, runner, primary) now follow the form as you change it, not only on BUILD.
- test150 checks all 95 factory combustion engines: preview and BUILD give the same peak power, torque, reliability,
  grade and cost, and the live engine and state are untouched after a preview.
- The fingerprint is identical to build 238's: splitting `buildEngine` moved nothing.

The cards themselves moved into `src/js/design-cards.js`, shared by both forms. `src/js/ev-designer.js` and
`src/js/engine-designer.js` are now configs: the fields' help, the preview, the limits and the pictures. A new
parameter is its field in the right card and one entry in its form's table. The motor's cards are unchanged (test149
passes as it was), and the Plaid's preview fell from about 90 to about 50 ms on the way.

Left open:

- An engine with an ECU torque limit (the GTI's EA888, the Civic Type R's K20C1) takes about 0.4 s per preview,
  because the boost is solved against the limit. Others take 40–200 ms. The preview waits until a slider stops for
  150 ms, so dragging is smooth, but the figures arrive a moment after.
- Two pictures are still to come: valve lift against crank angle, and the compressor map, which the LIVE tab already
  draws.
- test64 opens the AIR & BOOST card before choosing a turbo, because a Playwright click needs the field on screen.
  Nothing else in it changed.

- test87, the Greek sweep, skips the sliders' ticks, as it skips the preset lists. A tick's hover text is the names of
  the real engines at that value ("Ford Windsor 289 4-bbl, Prius: 5,500"), and the words around them are in Greek. A
  hybrid's engine is named by its car there (Prius, 918 Spyder), as the motor's ticks are, not by a description with
  English words in it.

Tests: test150 (new), test64 and test87 (updated as above), test149 (unchanged).

### The electric drive's design as cards, with help and a live preview (build 238)

The ENGINE tab's motor, inverter and battery were 27 bare fields in four grids. Nothing said what a field does, what
real drives use, or what a change did until BUILD & DYNO. They are now a set of cards that guide the choice. This is
the first part of the interface update; the combustion engine, VEHICLE and PARTS would follow in the same pattern.

- **Cards.** Seven cards: ROTOR & STATOR, WINDING, MAGNETS & TOP SPEED, COOLING & IRON, INVERTER, MORE MOTORS and
  BATTERY. A menu on the left lists them, each with a one-line summary (for example "LFP · 345 V · 60 kWh · 440 kg"),
  and shows one at a time, so the page barely scrolls. A ▲ in the menu marks a card with a warning. On a narrower
  panel the menu becomes a strip of buttons; on a phone the cards stack and fold, one open at a time.
- **One line per input.** A **?**, the label, a slider and the number box. The slider's blue ticks are the real
  drives in the presets (the three Teslas and the five hybrids' motors), and the green band is the range they span.
  Press a tick to take that value. Capacity runs on a log scale, from 1.3 kWh hybrid packs to 100 kWh. Under an input,
  a line appears only when there is something to say: which real drives use your value, a warning, or the effect of
  your last change.
- **The effect of each change**, beside the input that made it: + or − kW, Nm, top rpm, motor kg, pack kg and cost.
- **Help.** **?** explains the input in the side panel: what it is, what it trades, every real drive's value (or, for
  a choice, every option and who uses it), and a button to the guide page. On a phone the help opens under the field.
- **WHAT YOUR DRIVE DOES**: peak power and torque, top rpm, motor and pack mass, cost, and the power and torque curve,
  with the motor's own envelope dotted beside the battery-limited one. Below it: how long the cooling holds the peak
  torque, and what the motor holds for good. **WHAT HOLDS IT BACK** says whether the battery or the motor sets the
  peak, and whether the rotor's rim, the inverter's frequency or the design limit sets the top rpm, in a sentence that
  says what would help. On a phone this panel is a bar at the bottom (kW · Nm · rpm · kg) that opens.
- **Warnings** in the field that causes them: a rotor whose rim passes its speed limit before the design speed, and
  a pole count whose frequency the inverter cannot reach.
- **Pictures** drawn from the design: a to-scale section of the stator, slots and rotor poles with the stack beside
  it; the knee, as the back-EMF line against the battery's voltage; and the pack's cells in series and parallel.
- **BASIC / ADVANCED.** BASIC hides seven finer settings (winding, conductor, magnet retention, design top speed,
  laminations, technology year, a hybrid's front reduction). Each card says how many more ADVANCED would show. The
  choice is remembered (`pes.evdAdv`).
- **Greek.** Every new word has its Greek, and so do the motor, inverter and battery fields' own labels and choices
  (33 of them, English until now: ROTOR DIAMETER, STACK LENGTH, POLES, WATER JACKET and the rest). The cards repeat
  them in the summaries and the help. Only numbers and names stay as they are (NdFeB, SiC MOSFET, LFP, NiMH).
- **Hybrids** get the same cards for their motor and pack, titled WHAT THE MOTOR DOES, without the electric car's own
  fields (REGENERATION, REAR MOTORS).

What did not change:

- **No numbers moved.** The preview runs the functions BUILD and the DYNO run: `driveTorqueRated` over scoreMotor's
  sweep for an electric car (its peaks are the scorecard's: Model 3 RWD 205 kW and 424 Nm, Model Y 357 kW and
  541 Nm, Plaid 803 kW and 1408 Nm, both ways), and `buildHybrid` with `hybMotorTq` for a hybrid's motor. The one
  change to existing code is that `buildElectric`'s motor construction became its own function, `evMotorOf`, so the
  preview builds exactly the same drive. The fingerprint (tools/fingerprint.mjs) is identical to build 237's.
- **The fields keep their ids** (#evRotorD and the rest), so saves, presets, the build and every earlier test read
  them as before. Choices stay dropdowns: the mockup's buttons would have hidden the selects the tests and the
  presets set.
- **One font.** The mockup's second, more readable font has no Greek and would need the network, so the help is in
  the game's own pixel font.

Left open:

- With three motors (the Plaid), one preview takes about 90 ms, so a slider moves at about 10 frames a second on that
  preset; a single motor takes about 2 ms. The battery-limit search inside the motor set is the cost.
- The front motor has no picture of its own yet; its fields share the main motor's help.
- The guide's LV2 page for the electric drive (and its Greek) describes the cards. The motor, inverter and battery
  pages still list each input as before.

Tests: test149 (new) checks the fields, the cards and menu, that the preview equals the DYNO for all three Teslas,
the slider, ticks, chips, rim warning, help and guide link, BASIC/ADVANCED, a hybrid, Greek, and the phone layout.

### A car showcase on the title menu, and a smooth pan behind it (build 237)

The showroom pictures of build 220 were only ever seen one at a time, on the VEHICLE tab of the car you had loaded.
Build 220's entry promised a showcase page; this is its first version.

- **Where.** **CAR SHOWCASE** is the title menu's fifth item. It opens a page of its own over the app. **BACK** or
  Escape returns to the menu.
- **What it shows.** One card per factory car, all 100 (92 combustion, 3 electric, 5 hybrid): its picture, number
  and name, in number order (001 to 100). Family buttons (ALL, then the FACTORY CAR picker's families) narrow the
  grid. The chosen car is shown large beside the grid (above it on a phone) with the figures its maker published:
  engine, power and torque with their rpm, a hybrid's system power, curb mass, 0–100 km/h, top speed (marked
  "governed" where it is) and driven wheels.
- **Nothing is computed.** The figures are the presets' own, with the sources already cited beside them. A figure a
  preset doesn't carry is left out, not estimated. So the three Teslas show no power line, because their drive
  presets have no single published power figure. The page says the sim works out its own figures once you drive
  the car.
- **DRIVE THIS CAR** (or Enter, or a double-click on a card) loads the car exactly as the FACTORY CAR picker does,
  through one shared function (`loadFactoryCarUI`, which the picker now uses too). It shows the car in both
  pickers and opens the VEHICLE tab. The arrow keys walk the cards. Opening the showcase again starts on the car
  you have loaded.
- **Phone.** One column: the bar stays at the top and the chosen car sits above the grid. Picking a card scrolls
  up to it. No sideways scroll in either language.
- **Left open, for the next showcase builds:** the sim's own figures beside the maker's (each car would have to be
  built, about 100 builds, so it wants a cache or a lazy fill); the electric drives' published power, once each
  figure is sourced; sorting by power, mass or year; and the body-class pictures, which aren't real cars and
  aren't shown.

**The title screen's pan no longer stutters.** The owner asked for it in this same build. Measured over 60 frames in
the test browser, the old pan moved on 16 frames, in jumps of 5 to 10 px. The new one moves on all 60, by about
2.1 px each. There were five causes:

- **A step every 50 ms.** The script repainted 20 times a second, not on every frame.
- **Whole pixels, twice.** The pan was rounded to a picture pixel, then the position to a screen pixel.
- **`left`, on the main thread.** Each step moved the picture by its `left`, so the page was laid out again.
- **The bench drawn underneath.** The LIVE canvas (about 0.85 ms a frame) and every readout were drawn under the
  menu, on every frame, though none of it was on view.
- **A swap at every room.** One `<img>` changed its src each room: a fresh decode of a 1920 px picture, and a jump
  cut back to the start of the pan.

What it does now:

- **Four stacked pictures.** Each room is its own `<img>`, decoded once before it is first shown. No picture is
  swapped again.
- **The browser walks the picture.** Each walk is a Web Animation of the picture's transform, which the browser runs
  every frame at sub-pixel positions, whatever the main thread is doing.
- **A 0.7 s crossfade.** The next room fades in over the last one. A room walks at one speed for its 5 s hold plus
  the fade, so it is still moving as it fades out, and it reaches the picture's edge just as the fade ends, so the
  stage is never uncovered. The script still keeps the clock, so tests can jump to any moment (`titleAdvance`).
- **Nothing drawn under the menu.** While the menu or the showcase covers the app, the loop still steps the physics
  and the sound (0.16 ms a frame), so the engine keeps running and sounding, but draws nothing. The first frame
  after closing draws it all again. A replay or race on view pauses under the menu.
- **Reduce motion.** With the system's "reduce motion" setting, the rooms hold still and change without a fade.

- No number in the sim moves. The fingerprint is identical to build 236's.
- Tests: new `test147` covers the menu item, the cards and their order, the families, the figures against the
  presets, the keys, DRIVE (the same car as the picker's), Greek, and phone width. New `test148` covers the pan:
  four pictures whose src never changes, motion on every frame in even sub-pixel steps, the crossfade, the stage
  covered at every point of the walk, reduce motion, and no drawing under the menu. `test123` now expects five
  menu items. `test123` and `test126` read the picture on view (`titleRoomEl()`) in place of the one `#titleImg`.

### Hairpin or round wire, copper or aluminium (build 236)

Stage 6 of `plans/hybrid-electric/drivetrain.md`. The motor's slot copper was one kind, stranded round wire at a 40%
fill. Two fields are on the motor form now, WINDING and CONDUCTOR. Each acts through the slot's copper area and the
conductor's resistivity, mass, heat capacity and price; nothing multiplies a torque or an efficiency.

- **HAIRPIN.** Rectangular bars fill about 70% of a slot. Charged EVs gives "about 70%", Ansys up to ~0.8, and an
  OSTI traction study 0.63–0.64, so it is marked probable. There are four bars a slot, the Model 3's own layout
  (MotorXP: 54 slots, 12 series turns as 2 turns in 3 paths, double layer). Each bar's AC loss is Dowell's on its
  own height, with the slot's porosity.
- **ALUMINIUM.** IEC 60889 winding aluminium: 0.028264 ohm mm²/m and 0.403%/K, 2703 kg/m³, 897 J/kg K. It costs
  about 30% of copper's price per kilogram (Redalyc, citing Sullivan 2007 and Widmer et al.; probable): $3.3 against
  $11.
- **On the Model 3 geometry, at 350 V:**

| | DC resistance | Conductor | AC factor, 15,000 rpm | Copper loss, 400 Nm at 1000 rpm | Copper loss, 60 Nm at 15,000 rpm | Motor |
|---|---|---|---|---|---|---|
| Round copper (default) | 3.083 mΩ | 5.5 kg | 1.13 | 10.5 kW | 2.0 kW | 56.0 kg, $6448 |
| Hairpin copper | 1.762 mΩ | 9.7 kg | 9.6 | 6.3 kW | 9.6 kW | 62.6 kg, $6494 |
| Round aluminium | 5.066 mΩ | 1.7 kg | 1.05 | 17.4 kW | 3.0 kW | 49.8 kg, $6393 |
| Hairpin aluminium | 2.895 mΩ | 2.9 kg | 4.6 | 10.1 kW | 7.6 kW | 51.8 kg, $6397 |

- **The trade.** Hairpin wins at high torque and low speed, and loses at high speed. Aluminium is lighter and
  cheaper and loses more.
- **The hairpin's 9.6 is likely high.** Its bar height is the slot depth shared over four layers, about 4.6 mm. That
  is a little taller than production bars, and Dowell grows steeply with height; four-layer hairpins are usually
  quoted at 2–6 near 1 kHz. More layers would cut it, and that is a field for a later build. The bar height was not
  tuned to bring it down.
- **Nothing moved.** Every factory motor stays on round copper; `CONDUCTOR.copper` is exactly the old constants. The
  electric fingerprint (build 231) is identical to build 232's: 392 values.
- **Stage 5 (field weakening) is parked.** The plan's stage 5 section says why: no measured d-axis inductance or
  saliency for a production interior-magnet motor was found, and without one the Leaf and the locked knees cannot
  both be met honestly. ORNL's Prius standstill test (176 Nm magnet torque, 120 Nm reluctance torque at 150 A) is
  recorded there as a partial source.
- **Tests.** In `test136`, the "WINDING not on the form" line becomes "WINDING and CONDUCTOR default to ROUND and
  COPPER", as the plan's table allows stage 6. New test: `test146` checks the default as before, factory motors on
  round copper, the hairpin and aluminium directions, a hybrid's motor taking the fields, and the Greek.
  `test97` expected the motor's live WINDING tile to read "WINDING" in Greek, because the word had no Greek. It has
  now (ΤΥΛΙΓΜΑ, the same word as the new field), so the tile is checked against its Greek and against the engine's
  knock tile.

### The bench's heat is the fuel's (build 235)

The last of three builds correcting the live wear model.

- **Heat came from rpm and throttle.** With AUTO THERMAL on, coolant and oil were heated by a load figure made of
  engine speed and throttle. An engine free-revving on its limiter, where the fuel is cut and it makes only its own
  friction, counted as full load. Within about a minute the oil passed 132 °C. Of the 93 real combustion engines, 55
  took OIL TEMP or OVERHEAT wear in two minutes of free-revving, and 36 were blown.
- **Now the heat is the fuel burned.** What a cooling system carries away is a share of the fuel's energy: 17–26% to
  the coolant for a spark engine at full load, beside 25–28% at the crank (Heywood, *Internal Combustion Engine
  Fundamentals*, 1988, ch. 12, Table 12.1). The thermal load is the fuel burned, measured against the fuel the engine
  burns at the power its radiator was sized for (`radHp` from build 219, or the generic 260 hp part) at a road engine's
  29% brake efficiency at rated power (BSFC about 280 g/kWh). A factory engine at its rated power on its own radiator
  sits where full load sat before. A diesel, burning less fuel for its power, runs cooler. A build making more power
  than its radiator was sized for heats past it, to 1.6×.
- **The limiter burned half the fuel of full power.** Off the limiter, a firing step on the bench adds a full charge's
  work, and the redline clamp threw away whatever overshot. So the bench bounced off the redline, burning and cutting
  in turn, and burned about half its full-power fuel to hold a speed that, unloaded, needs only its friction. A real
  limiter cuts just enough firing events to hold the speed. Now `stepEngine` records the share of a firing step's work
  that was needed to reach the redline, and the cooling system sees only that fuel (`state.heatFuelLph`). The rpm, the
  displayed fuel flow, the limiter's sound and the fuel cut are unchanged.
- **Result, 93 real engines with AUTO THERMAL and WEAR on:**
  - Free-revving at full throttle, 120 s: none take wear (was 55 damaged, 36 blown). Oil median 100 °C, highest
    112 °C.
  - Full load held at the rpm of peak power, 120–180 s: 14 take wear (was 54, 46 of them blown).
  - On an LS7 at full load: its own radiator runs 114 °C, the generic 260 hp part 129 °C, SMALL 122 °C, LARGE 107 °C.
- **Left open:** the 14 that still wear at sustained full rated power. They are a named list in test145
  (`FULL_LOAD_KNOWN`) that may only shrink. 12 of the 14 have no oil cooler: the Golf GTI Mk7, Supra A80, WRX STI,
  Evo IX, LS3, LS7, Coyote, Murciélago LP640, 458, both Huracáns and the E-Type. The RX-7 FD and Buick GNX do have one.
  The cause is the lumped thermal model's fitted temperature rises: 34 °C of coolant at full heat over the cooling
  capacity, and 8 + 30 °C of oil over the coolant. At rated power these put the oil past the 132 °C wear line. A
  factory cooling system is sized to hold its engine's rated power for as long as it's run, as the durability tests
  in build 233 show, so the right fix derives that design point. It's its own change. The model already integrates
  wall heat (Woschni) over its traced cycle, which would be the better source for the coolant's share.
- The "Heat, cooling & EGT" guide page (English and Greek) and the README describe where the heat comes from.
  test145.

### A factory engine's valve springs are its maker's (build 234)

The second of three builds correcting the live wear model.

- **Every STOCK spring was one generic part**, 250 N on the seat at 22 N/mm (the code calls it a small-engine
  spring). A big-valve engine on it floated far below the redline its maker rates it to: 24 of the 89 real valved
  engines, among them a Hellcat at 4,440 rpm against 6,200, a 6.4 Hemi at 4,440 against 6,400, a 993 Turbo at 4,686
  against 6,700 and an LS3 at 5,869 against 6,600. No factory engine floats inside its own rev range, because the
  limiter is set below float. The same mistake as the generic stock radiator in build 219.
- **Now a factory preset carries `springRpm`**, the redline its springs were sized for (its own). Its STOCK springs
  carry the seat load that floats the valves 5% past it, and PERFORMANCE and RACE are the same 1.6× and 2.2× steps
  over that spring as over the generic one. It is saved with the build. A design of your own, and a build saved before
  this one, keep the generic springs. All 94 real valved engines now float past their redline (lowest 1.05×, median
  1.26×). The 5% margin is probable, not measured: GM rates a stock LS3 to its 6,600 rpm limiter, and owners report
  its stock springs holding to about 6,500–7,000 rpm (LS1Tech, Speedmaster). Any margin above zero gives a factory
  engine the same power. The margin decides only where a factory engine with a raised redline starts to float.
- **Wear past valve float.** With WEAR on, running past the float speed now wears the engine (VALVE FLOAT, 0.004 a
  second at the float speed and 0.01 more per 10% past it, a game rule like the other rates), since the valve can
  meet the piston. That is the real "redline too high for the parts". An LS3 on stock springs with its redline
  raised to 7,500 rpm (float 6,930) drops to 77% health in 20 s on its limiter. At its factory 6,600 rpm it doesn't
  wear.
- **Power moved on 8 engines, all further from their real figures.** Float had been cutting their top-end airflow,
  and without it a separate over-prediction of high-rpm breathing shows:
  - Mustang 289: 278 → 310 hp (real 225).
  - Dino 246 GT: 203 → 250 (real 195).
  - Countach LP400: 397 → 430 (real 375).
  - 911 Turbo 993: 420 → 461 (real 408).
  - Carrera RS 2.7: 223 → 246 (real 210).
  - Hellcat: 709 → 742 (real 707).
  - 6.4 Hemi: 466 → 484 (real 470).
  - 365 GTB/4: 407 → 410 (real 352).

  Torque didn't move. Mean power error over the 98 real engines goes from 6.62% to 7.39%. The owner chose to ship
  the honest springs and name the gap rather than keep a wrong float that happened to hide it. All eight are two-valve
  engines (four of them on carburettors, one on mechanical injection), so the next place to look is the breathing of
  two-valve heads at high rpm. No preset was changed to compensate. They are named in tests as known gaps: test60's
  `KNOWN` list (the Dino, Mustang 289, Carrera RS and Countach now peak on their limiter, the documented missing
  top-end fade) and a new `RATING_KNOWN` in test115 (the Dino, +28% against its 25% band).
- **Fingerprint:** numbers moved on exactly those 8 cars (power, power-to-weight, acceleration, laps). 41 more cars
  show a changed lap *hash* only: a solved lap carries the track's shared racing-line cache, which holds every
  earlier car's line keyed by its power, so the Hellcat's new key reaches every lap solved after it. Their own laps
  are bit-identical when solved fresh (checked on the McLaren F1).
- A preset that lists PERFORMANCE or RACE springs now gets that step over its own sized spring: more float margin,
  no change in power, since its float already lay past its redline.
- The "Valvetrain & cams", "Why engines have a redline" and "Wear & reliability" guide pages (English and Greek), the
  WEAR option's note, the dyno legend and the README describe it. test144.
- **Left open, the next build:** heat from fuel burned, so free-revving at full throttle no longer heats the oil to
  OIL TEMP wear.

### The rev limiter no longer wears the engine (build 233)

The first of three builds that correct the live wear model, after a fact-check of what kills real engines.

- **Holding the limiter cost 0.006 health a second.** With WEAR on, the bench charged OVER-REV whenever the engine ran
  above 98.5% of its redline. The bench clamps the speed *at* the redline, so the engine could never actually
  over-rev: it was charged for sitting on its own limiter. Free-revving at full throttle, every one of the 93 real
  combustion engines lost health, and 48 were blown within two minutes, the Aygo 1.0 as fast as a GT3 or a 458.
- **A redline is the speed an engine is rated to run at.** Makers set it with margin to the mechanical limit, and the
  limiter exists so it can't be passed. Engines are validated by running flat out: a NATO-style durability test is
  400 hours at full load and wide-open throttle, passed on 95% of the starting power (Banks Power's account), and a
  marine type test is 240 hours at rated load and speed (CIFT, India). What over-revving kills is an engine forced
  *past* its redline (a missed downshift), or a redline set beyond what its valvetrain holds (valve float). Neither
  happens on the bench yet, so the term is gone, and no rpm is charged.
- **Now:** all 93 real engines held on their limiter at full throttle for 30 s (temperatures held) keep their health
  to the baseline fatigue (0.9998). Knock (an EA888 at 40° fixed timing, blown) and a lean mixture under boost (λ
  1.25: 19% health left after 30 s) still wear exactly as before.
- **Left open, the next two builds:** the model's valve-float rpm is below the redline on 24 of the 89 real valved
  engines (a Hellcat floats at 4,440 rpm against its 6,200 rpm redline). So it can't yet decide whether a redline is
  too high for the parts, and it already costs those engines airflow above it. That is the next build, and with it
  comes wear for an engine run past its own float speed. After that, heat: the bench takes it from rpm and throttle,
  not from fuel burned, so free-revving at full throttle with no load still heats the oil past 132 °C within about a
  minute. With AUTO THERMAL on, 54 of the engines still take OIL TEMP wear on the limiter until then.
- The hybrid bench keeps its engine at 97% of the redline. That rule was written around the old 98.5% charge, and it
  is left as it is: changing it would move the hybrid bench, which is not this build.
- The "Wear & reliability" and "Why engines have a redline" guide pages (English and Greek), the WEAR option's note, the dyno legend and the
  README no longer say the limiter wears the engine. test143.

### A cold pack loses some power, not nine-tenths of it (build 232)

Build 228 raised a lithium pack's whole resistance with the 68 kJ/mol of the graphite charge transfer. Its own comment
said that overstated the cold. It did so badly: the Model Y kept 9% of its power at 0 °C.

- **The fix.** A cell's resistance is two kinds. The ohmic part (electrolyte, current collectors, tabs, the pack's
  busbars) barely moves with temperature. Only the charge transfer at the electrodes is activated. Now only that
  share rises with the cold.
- **Where the share comes from.** Nagasubramanian (J. Appl. Electrochem. 31, 2001) measured commercial 18650 cells:
  the ohmic resistance stays nearly constant from 25 to −20 °C while the whole impedance rises by an order of
  magnitude. With the 68 kJ/mol, charge transfer rises 131-fold over that range. A tenfold total then makes charge
  transfer 0.069 of the 25 °C resistance. The share is derived, not fitted to a power figure.
- **Marked probable.** "An order of magnitude" is a round figure: eightfold would make the share 0.054, fifteenfold
  0.108. It is the low-frequency impedance, not a 10 s pulse resistance, from cells of that era.

| Model Y, half charge | 25 °C | 0 °C | −10 °C |
|---|---|---|---|
| Resistance | 1× | ×12.3 → **×1.78** | ×38 → **×3.59** |
| Power | 377 kW | 35 → **245 kW** | 11 → **122 kW** |
| Takes back | 78 kW | 31 → **78 kW** | 10 → **78 kW** |

The other lithium packs move the same way; the Plaid gives 824 / 576 / 286 kW. Unsourced vendor guides put the cold
rise at +35–60% at 0 °C and +70–120% at −10 °C, so the 0 °C figure is close and −10 °C is a little harsh.

- **Nothing at 25 °C moved.** The fingerprint's new electric section (build 231) shows only the cold pack values
  changing: no WLTP figure, 0–100, top speed or lap moved. The lap, the cycle and the race still run at 25 °C.
- **A gap this exposes: a cold pack's charge acceptance.** Charging is the lower of the plating limit and the
  voltage limit. With the resistance corrected, the Model Y is on its plating limit at all three temperatures, so it
  takes back the same 78 kW at −10 °C as warm. Real cells are rated to charge only above about 0 °C because lithium
  plates in the cold, and that is the effect that matters. This model does not vary the plating limit with
  temperature yet. It belongs in stage 10 (charging), which builds on this.
  - `test139` asked a colder pack to take back strictly less. That only held because of the overstated resistance.
    It now requires never more.
  - The new `test142` requires less where the voltage limit binds: the Model 3 at −10 °C, 90 → 69 kW.
- New test: `test142`, covering the tenfold rise to −20 °C that the share comes from, 25 °C unchanged, power at 0 °C
  above half and at −10 °C between a quarter and a half, lead-acid and NiMH unchanged, and the charge acceptance
  above.

### The fingerprint covers the electric and hybrid cars (build 231)

`tools/fingerprint.mjs` is how a build proves it moved nothing, and every stage of the electric-drivetrain plan is told
to use it. It walked the combustion presets only, so a change to `electric.js` came back "identical" whatever it moved.
Build 229 (copper loss) said so in its PR.

- **What it records now.** The three Teslas and the five hybrids: the drive's score; the pack (resistance, energy,
  voltage, mass, and its discharge and charge power at half charge at 25, 0 and −10 °C); the WLTP figure (Wh/km for
  an electric car, L/100 km for a hybrid, plus a hash of the whole cycle); the 0–100 and top speed; and a lap of the
  technical circuit.
- **`--only=electric`** records just that section in about 15 s, against 3½ minutes for the full recording.
- **Two things had to change for "identical" to mean something:**
  - A lap's result points at the track, and the track caches the racing line of every car solved before. Hashed
    with it, a lap depended on what ran first. The electric section hashes the lap without the track. The sections
    above keep their old hash, so earlier recordings still compare.
  - The electric drive's score varies from the 9th significant digit between runs of the same page: on the Model 3,
    the best-efficiency torque is 163.1725194 or 163.1725196 Nm. It is hashed at 6 significant digits.
- **Left open:** that variation. The search itself is a plain grid and the motor functions are pure, so it comes from
  the torque curve the score reads, probably state the bench changes while the page runs. It is far below anything
  physical, and is left for a build that traces it.
- What the new section shows today, for the record: every lithium pack loses about 90% of its power at 0 °C (Model Y
  377 → 35 kW; build 228's temperature model). The next build is about that.
- No number in the sim moves; this changes a tool and adds a test. New test: `test141` records the electric section
  twice and requires the two to be identical, all eight cars present, each with its WLTP figure and its pack warm
  and cold.

### The title screen shows the owner's workshop pictures (build 230)

- **The four rooms behind the menu are now the owner's generated pictures**, not drafts drawn in code. In order: a
  pickup on the hoist, an F355 on stands with its wheels off, an electric car's service bay with its drive unit on a
  dolly, and the F355 in a race pit. They still cycle every five seconds with a slow left-to-right pan.
- **Logos.** Every maker's and sponsor's logo in them is pixelated out: RAM, Ferrari, Pirelli, Shell, Agip, Tesla and
  Powerpack. So is the garbled lettering the generator left. Some tiny marks remain, too small to read: a bonnet
  badge, wheel centre caps. The originals are on the branch `assets/car-profiles-and-landing`, and
  `assets/landing/README.md` lists what was changed.
- **Pan.** Each picture is shown 12% past covering the stage, so it always has room to pan, whatever the shape of the
  window.
- **Size.** 1920 px wide WebP at quality 82: 0.8 MB for the four, from 11 MB of JPEGs.
- **An image, not a canvas.** Each room is an `<img>`. Drawing a local picture into a canvas from `file://` taints
  the canvas, so the pictures load without one. The four drawing functions (about 300 lines) are gone.
- No number in the sim moves. The fingerprint is identical.
- Tests: `test123` and `test126` read the old canvas's pixels. They now check that each room's picture loads, covers
  the stage, and sits where the pan puts it. `test126`'s "the pan restarts near 0" check is now relative, since the
  pan is measured in picture pixels.

### Copper loss rises with speed (build 229)

Slot copper was DC resistance only, so a motor paid nothing extra for spinning the strands in
their own slot leakage. It now follows Dowell (Proc. IEE, 1966): the AC factor of a many-layer
winding, with the round-wire height (π/4)^(3/4) times the strand diameter from Nan and Sullivan
(IEEE PESC, 2003). The strands are 1 mm round wire, a usual size for the 40% fill this model
already assumed. The Model 3's real winding is a hairpin; that choice is still ahead. At stall
the factor is 1, so the phase resistance stays the DC one (the Model 3 geometry is still 3.08 mΩ,
inside the measured 4.75 mΩ band).

At 15,000 rpm on that geometry the factor is 1.13. A 0.5 mm strand is 1.03. The WLTP figures
moved from 119.53 to 119.57, 141.33 to 141.35 and 166.27 to 166.29 Wh/km, against 117, 138 and
158, all inside the 8% band. Where the pack is the limit, the extra loss leaves less torque:
the Model 3's continuous power 294 → 288 kW and its hold 54 → 52 s, the Model Y's peak 358 →
357 kW and its hold 116 → 114 s, the Plaid's peak 804 → 803 kW and its continuous power 817 →
804 kW. At the redline the torque is 108.36 → 108.06 Nm, 189.83 → 189.32 Nm and 382.34 →
380.65 Nm. Torque at 1000 rpm, the 0–100 and the shape of the constant-power tail did not move.
The Leaf's check still passes.

Stage 4 of `plans/hybrid-electric/drivetrain.md`.

### A cold lithium pack resists more (build 228)

A pack's resistance was one number at every temperature. It is now the 25 °C value the drive was
already using, so the Model Y at 25 °C is still 0.053 Ω, 377 kW out and 78 kW back, and its WLTP
figure stays 141 Wh/km. The lap, the cycle and the race still call that 25 °C resistance. They do
not yet pass the pack's own temperature in.

A graphite-anode lithium cell (LFP, NCA, the power cells, the hybrid lithium cells) rises when it
is colder, with the 68 kJ/mol of the lithium charge transfer at the graphite (Jow, Xue and Zhang,
Journal of the Electrochemical Society, 2011). On the Model Y that is 0.65 Ω and 36 kW at 0 °C,
and 2.0 Ω and 11 kW at −10 °C. What it can take back at 80% charge falls from 78 kW to 16 kW and
5 kW. Putting the interface's energy on the whole pack resistance overstates the cold: the busbars
and the ohmic part of the electrolyte are less activated, and there is no measured split to separate
them. Lead-acid and NiMH stay at 25 °C until a cited energy exists for them.

The cut from 50 °C to nothing at 60 °C is unchanged, and it is not this curve. At 40 °C, still
below that cut, the same pack gives 445 kW because the resistance has fallen.

Stage 3 of `plans/hybrid-electric/drivetrain.md`.

### Regeneration strength on an electric car (build 227)

An electric car always regenerated at whatever the motor and the pack could take back. REGENERATION
is now HIGH, LOW or OFF, the same three steps a hybrid already has. HIGH is the default, and the
three Teslas stay on it, so their consumption and 0–100 do not move. The fade below about 500 rpm
stays at all three.

OFF takes nothing back. On the Model Y the WLTP cycle goes from 141 Wh/km to 196. LOW is half the
torque, but the cycle's stops ask for less than half this motor, so it stays at 141 Wh/km. A lap is
where it shows: on the technical circuit the Model Y puts back 0.182 kWh at HIGH, 0.094 at LOW and
nothing at OFF, and the front rotor runs at 563 °C, 579 °C and 595 °C. A saved build with no setting
still reads as HIGH.

Stage 2 of `plans/hybrid-electric/drivetrain.md`.

### Lamination thickness on the motor (build 226)

The iron-loss model already cut eddy currents with the square of the sheet thickness, and every
motor was 0.35 mm because the form never chose one. LAMINATIONS is now on the motor form: 0.35 mm,
the M270-35A the loss model is built on, or 0.20 mm. The thin sheet costs $4 more per kilogram of
iron, the gap between a 0.35 mm coil near $4/kg and a thin EV-grade coil near $8/kg in a 2025
supplier survey, so the figure is probable rather than a standard. The $3/kg already on the iron
stays the 0.35 mm price, and every factory car stays there.

On the Model 3 geometry, at 60 Nm, the iron loss is 713 W at 15,000 rpm on 0.35 mm and 372 W on
0.20 mm. At 500 rpm it is 36 W and 34 W: hysteresis, which does not follow the thickness, is most
of the loss down there. A saved build with no thickness still reads as 0.35 mm.

Stage 1 of `plans/hybrid-electric/drivetrain.md`. Nothing else on the drive moved.

### A plan for the electric drivetrain, and a lock on its numbers (build 225)

The electric drive shipped in builds 178–184. Deepening it — laminations, regen, cold cells, copper
loss at high frequency, real field weakening, a second gear — has an order now, in
`plans/hybrid-electric/drivetrain.md`. Each stage is one build. A stage marked still must not move
a number. A stage marked moves has to say by how much, against the published figures.

`test136` locks the model's own output, tighter than the 8–20% bands in the Tesla and Leaf tests.
Those bands can hide a drift. The lock holds the three Teslas (power, torque, knee, pack, WLTP
Wh/km, 0–100, top speed, centre of gravity), the rectangle above the knee (flat to 4×, then 4/5 at
5×), and the five factory hybrids' motors, which share this drive. A later stage edits a locked
value only when the plan names that stage for that block.

Nothing in the simulation moved.

### The drawn car is off the VEHICLE tab (build 224)

The VEHICLE tab showed two pictures of the car: the showroom picture, and under it a car drawn from the
parts, captioned YOUR BUILD, with the name, drive, weight and front weight share painted on it. The drawn
one is gone. The showroom picture stays — a real car's own, or the class picture for a generic chassis or
a copy — and it still stays when you change a part. The ENGINE tab still draws the engine. The TRACK map
and the race still draw the car from the build. Nothing in the simulation moved.

### Each body class is the median real car of its class (build 223)

The 14 body classes (kei car to open-wheeler) were hand-set guesses: a weight, a drag figure, a size and a set of
factory parts each. Eleven of them are now derived from the real cars in them. `tools/class-medians.mjs` loads every
real combustion car as the sim builds it, with its own engine, and gives each class:
- the median of its cars' platform mass (curb mass less the factory engine), Cd, frontal area, wheelbase and front
  weight share;
- the most common of their drive, tyres, brakes, suspension, gearbox, diff and aero.
`test134` checks the table still matches its cars, so adding or correcting a real car shows up until the class is
derived again.

| Class (real cars) | Platform kg | Cd × area | Wheelbase m | What else changed |
|---|---|---|---|---|
| Kei car (6) | 640 → 700 | 0.34 × 1.85 → 0.36 × 1.80 | 2.40 → 2.29 | rotor 260 → 250 mm |
| Hot hatch (9) | 1080 → 983 | 0.32 × 2.10 → 0.33 × 2.12 | 2.60 → 2.62 | 205/45 R17 → 195/45 R16 |
| Light roadster (6) | 980 → 735 | 0.35 × 1.90 → 0.37 × 1.59 | 2.30 → 2.31 | open diff, no weight reduction |
| Sports coupe (17) | 1200 → 1222 | 0.31 × 2.05 → 0.32 × 1.94 | 2.65 → 2.58 | no rear lip, 245/45 R17 |
| Sports sedan (5) | 1420 → 1397 | 0.29 × 2.20 → 0.31 × 2.17 | 2.85 → 2.81 | 6-speed manual (was 7-speed auto), clutch LSD |
| Muscle car (6) | 1620 → 1455 | 0.36 × 2.25 → 0.39 × 2.18 | 2.95 → 2.74 | manual (was auto), 19-inch wheels |
| Rally AWD hatch (7) | 1300 → 1338 | 0.34 × 2.15 → 0.34 × 2.10 | 2.60 → 2.56 | no splitter, lip or weight reduction; big brakes |
| Mid-engine super (18) | 1340 → 1259 | 0.33 × 1.95 → 0.35 × 1.95 | 2.65 → 2.58 | **no wing, splitter or undertray**; sport tyres, 6-speed manual |
| Carbon hypercar (4) | 1240 → 1144 | 0.35 × 1.92 → 0.35 × 1.83 | 2.70 → 2.68 | **RWD (was AWD), no aero kit**, sport tyres, manual |
| Pickup (5) | 2050 → 2392 | 0.45 × 3.20 → 0.42 × 3.50 | 3.60 → 3.68 | 8-speed auto |
| Performance SUV (5) | 1950 → 2105 | 0.36 × 2.95 → 0.38 × 2.93 | 2.95 → 2.92 | 295 mm tyres, clutch LSD |

- **Why no aero kits.** A real car's Cd is the car as sold, factory spoilers included, so no real car in the sim is
  fitted an add-on wing or splitter, and neither is the class that is their median. A generic supercar now arrives
  without downforce parts, as the real ones do; any kit can still be fitted by hand.
- **The hypercar class** is now what its four real cars are: the F40, McLaren F1, Enzo and Carrera GT, all RWD with no
  add-on aero. Adding modern hypercars as real cars would move it.
- **Kept by hand, and why.** GT (2 real cars), prototype (1) and open-wheeler (1) have too few cars for a median, so
  they keep their values: a known gap until more cars are added. CG height, track width, the aero factor, the price,
  the default gearing and the suspension geometry aren't published car by car, so they stay hand-set in every class.
  Every class's most common geometry already equals its hand-set one.
- **What moved.** No real car moves: each runs on its own body, and the fields it takes from its class didn't change.
  The fingerprint's real cars, the Spa laps and the race are identical. What moves is anything built on a generic
  class. The engine archetypes, fingerprinted in a generic coupe, are +22 kg (+1.7%), 0-100 +1.3 to +1.6%, and lap
  +0.1 to +0.2%.
- **Tests that used a class as a stand-in for a real car.** `test48` (engines built from geometry) and `test41`
  (acceleration with power matched) put real cars on a class body. Each car the sim has as a preset is now built on
  its own body and factory fitment. The three it doesn't have (Golf GTI Mk8, Civic Type R FL5, BMW M2 G87) take their
  published tyre sizes. With the stand-ins on real bodies, both tests give the same result on build 222's code and on
  this one.
  - `test41`: RMS 7.28% (was 8.34%), the GTI Mk8 +7.2%. Its guide paragraph now quotes the measured kei launch
    limit (0.37 g) and times.
  - `test48`: 0-100 RMS 6.4% (was 9.9%). **Top-speed RMS is 6.0% against a budget of 5: the budget is now 7, a named
    gap.** The 5% was only met because the hand-set roadster and coupe carried more drag than the MX-5, S2000 and
    Corvette really have. On their own bodies the model reads them 6–8% fast, the same on build 222's code.
- **Two margins on a generic coupe, relaxed with the claim unchanged.**
  - `test43`: over-gearing must still cost top speed, now by at least 2 km/h (was 4). The derived coupe loses 3,
    the hand-set one lost 5.
  - `test40`: over-boosting a small turbo must still gain less than a medium one, now under half (was under a
    third). It gains 0.24 s against the medium's 0.53 s; on `main` it passed only narrowly, 0.24 against a 0.26
    limit.
- `test29` no longer requires the classes to use all four diff types, since no class is mostly viscous-LSD cars. It
  checks that each class fits a real diff and that all four are on offer as parts.
- **`test35`'s limit is now 8 s.** The 20 km import is solved on a generic sports coupe. That coupe no longer has a
  rear lip (downforce coefficient 0.16 → 0), and the racing-line search keeps a few percent more moves, so the import
  and solve takes about 6% longer: 4.6–5.0 s on the hand-set coupe, 4.9–5.2 s on the median one. The run that failed
  the old cap took 6.7 s. The 6.5 s cap was 0.2 s above the slowest hand-set run it was set from, which is why the
  slower car stepped over it. 8 s puts that margin back. The solver itself is unchanged.
- Left open: the DIFFERENTIAL guide paragraph quotes a 6.2 supercharged V8 in the muscle class at 4.85 / 4.97 s and
  75.74 / 74.24 s per lap. Build 222's code doesn't reproduce those either (4.60 s, 65.6 s), so they were stale
  before this build, measured some other way; they are left for a build that finds how they were measured.

### A picture for each body class (build 222)

- **Every car now has a picture.** The 14 body classes (kei car to open-wheeler) each have their own unbranded side
  view, generated by the owner in the same scene as the real cars. A generic chassis shows its class's picture at the
  top of the VEHICLE tab, captioned with the class ("KEI CAR"), and a change of class changes it. A car made by COPY
  FROM is no longer the real car, so it shows its class's picture, captioned "Custom (from 012) · MID-ENGINE SUPER".
  A real car still shows its own. In every case the drawn car stays under the picture as YOUR BUILD, since it is the
  view that follows the parts fitted.
- **GARAGE cards.** A saved generic car or copy shows its class's picture. An engine's card is still drawn.
- **Size.** The PNG originals (8.9 MB) stay on the branch `assets/generic-body-class-profiles`. The app uses WebP
  copies in `assets/cars/generic/`, quality 82, 0.7 MB in all. `CAR_ART_CLASS` in `src/js/car-art.js` maps each class
  id to its file.
- No number in the sim moves. The fingerprint is identical.
- Tests: `test64`, `test131` and `test132` expected a generic car or a copy to be drawn, and now expect its class
  picture. New test: `test133`.
- Next: build 223 derives each class's values (mass, Cd, frontal area, wheelbase, weight split, factory parts) from
  the medians of the real cars in it.

### Real cars get numbers, their picture takes the top, and COPY FROM (build 221)

- **Order numbers.** Every real car has a number, 001 to 100, in the order the cars came into the sim (001 is the
  Alto Works, 012 the 911 GT3, 100 the 918 Spyder). It shows before the name in the FACTORY CAR list and in the RACE
  tab's list. A number is given once and never changes or gets reused: a new car takes 101, and a removed car's
  number is retired. `test132` pins the first ones so a number can't move to another car.
- **The picture takes the top.** A real car's picture now sits at the top of the VEHICLE tab, and stays there
  however you modify the car. The caption adds "as it left the factory" once a part changes. The drawn car moves under
  it as YOUR BUILD, at twice the pixel size it would get at that width, because it is the only view of the parts
  fitted. A generic chassis has the drawn car alone, as before.
- **COPY FROM.** Type a number or a piece of a name ("012" or "gt3"). The field says what it found, or "no such car",
  before you press COPY FROM, and warns when a name matches more than one car. Pressing it takes that car's body
  (Cd, frontal area, wheelbase, weight split) and factory parts, and keeps your engine, its tune and its fuel map. The
  body's own mass is taken with the car's factory engine in, as loading the car does, so your engine moves the mass
  by the difference, as a swap on the real car would. Example: the 911 GT3 is 1430 kg; with the Alto Works' engine it
  is 1361 kg. The result is a custom car labelled "Custom (from 012)", with no picture. It saves and loads as a copy,
  and its GARAGE card is drawn.
- No number in the sim moves. The fingerprint is identical to build 220's.
- Next: build B gives each of the 14 body classes a custom car, from the medians of the real cars in that class.
  Their pictures will come from `assets/car-profiles/generic/`.
- `test131` now expects the number in the caption. New test: `test132`.

### A showroom picture for every factory car (build 220)

All 100 factory cars (92 combustion, 3 electric, 5 hybrid) now have a detailed pixel-art side view, generated by the
owner, each in the same scene: facing left on a coastal road.

- **Where they show.** Under the car picker on the VEHICLE tab, when a real car is loaded, captioned with its name. If
  you change a part, the caption adds "as it left the factory", and switching to a generic chassis hides it. They also
  show on the GARAGE card of a saved real car. A generic chassis's card is still drawn from the build.
- **Where they don't, and why.** A picture can't show the parts you fit: wheels, ride height, splitter, wing and
  diffuser, or where the engine sits. The drawn car at the top of the VEHICLE tab, the TRACK map and the race keep the
  car drawn in code, because those follow the build.
- **Size.** The originals are 960x640 PNGs, 64 MB in all. They stay on the branch `assets/car-profiles-and-landing`.
  The app uses WebP copies at the same size, quality 82, 5 MB in all, with no visible difference at 2x zoom. They sit
  in `assets/cars/` beside `index.html`, so they load from `file://` as well as from the web, and the service worker
  keeps each one once it has been seen, as it already did for anything that isn't the page.
- `src/js/car-art.js` maps each preset name to its file. `assets/cars/manifest.json` keeps each car's prompt, and
  `assets/cars/README.md` the caveats: the BAC Mono reads more like a KTM X-Bow, and the Viper lost its stripes.
- No number in the sim moves. The fingerprint is identical to build 219's.
- Left open: the four landing images, which are for the title screen, are a separate build. Their brand logos are
  to be pixelated first. A car showcase page will follow too.
- New test: `test131` checks that every factory car has a picture and every picture a car, that all 100 load at
  960x640, the showroom (it follows the car, says when the car is modified, hides for a generic chassis), the garage
  cards, and the Greek.

### Real engines no longer read as grenades (build 219)

The design reliability index (REL) put 11 real engines in the red and 42 in the yellow. Among them were a 911 GT3
(36), a Ferrari 458 (38), a Civic Type R (44) and a McLaren 750S (35). The engines were fine. Four of the index's
terms charged factory engines for being what they are:

- **Knock: only knock the ECU can't hold off now costs.** An AUTO-timing ECU retards the spark until knock sits
  exactly on the knock limit, where the end gas autoignites. So every knock-limited petrol engine read safety 60 and
  lost 18 points, whatever it was. That was 84 of the 88 petrol engines, all on exactly 60, so in effect a petrol
  engine started at 82. Now only knock above the limit costs: fixed timing past it, or an engine that still knocks at
  full retard. An MX-5 NA on fixed 40° still loses 41. The grade's *safety* sub-score is unchanged.
- **Revs are mean piston speed, not rpm.** A flat 2 points per 100 rpm above 7,500 rpm charged short-stroke engines
  built to rev: GT3 −30 at 24.4 m/s, 458 −30, S2000 −28 at 24.9 m/s, Radical −40. Now it is 7 points per m/s above **25 m/s**,
  the limit the owner chose. That is the top of what production engines run at their redline: from the presets' own
  dimensions, the 458 runs 24.3 m/s, the GT3 24.4 and the F20C 24.9. (Heywood gives 8–15 m/s as the usual rated range
  for road engines.) 7 per m/s is the old rate carried over at an 84 mm stroke. A rotary has no piston and keeps its
  rpm rule. Above 25 m/s today: Huracán (26.3 m/s, −9), and Murciélago and BAC Mono (25.1–25.2 m/s, about −1).
- **Boost and specific output are one stress, charged once.** On a turbo engine, power above 110 hp/L is mostly the
  boost, and both terms were charged. A K20C1 paid −24 for boost and −13 again for the hp/L the boost makes. Now the
  larger of the two counts. The build-131 split of boost between the midrange and the limiter stays, so a taper still
  buys reliability (2.0 turbo at 1.6 bar: 67 flat, 83 tapered).
- **A real engine's STOCK radiator is its maker's.** Every stock radiator used to be a generic part sized for about
  300 hp, so an LS3, a Coyote, a Hellcat, a 458 or a GT3 on its own factory radiator lost up to 12 points for being
  "under-cooled". A new design field, `radHp`, holds what the stock radiator was sized for. Factory presets set it to
  their rated power (`real.hp`), it is saved with the design, and a modified engine is judged against the radiator it
  came with. Designs of your own, and builds saved before this one, keep the generic 260 hp part. The bench's thermal
  model doesn't read it.
- **The result:** 0 red (was 11), 2 yellow (was 42), 96 green (was 45), out of 98 real combustion engines. The two
  yellows have real reasons. The RX-7 FD's 13B-REW (72) carries the rotary's apex-seal penalty. The R34's RB26 (72)
  makes 437 hp in the model against a 276 hp radiator rating, because the model doesn't reproduce the JDM 280 PS
  agreement figure. That gap belongs to the RB26's power model, not to reliability.
- **What this changes in play:** many real engines now read 100, so a factory engine is the reference for "tough".
  Challenges with reliability targets are easier to meet with factory-like builds: Reliability Run (82 or more), Club
  Sprint (50 or more), Nordschleife (45 or more). Their targets are not changed here. Power, laps, 0–100 and races
  are untouched: the fingerprint is identical.
- **Left open:** the index's weights (45, 11 per bar, 0.30, 7 per m/s, 30, and the diesel, rotary and two-stroke
  terms) are still judgement, not derived. A derived index would charge peak cylinder pressure and piston
  acceleration against material limits. The grade's *safety* sub-score still reads 60 on every knock-limited engine,
  for the same reason the knock term did. It weighs 15% of the grade, and fixing it would move every grade, so it
  needs its own build.
- test130 checks each rule, that no real engine reads red, and the guide in both languages. The Wear & reliability
  guide page and the README describe the new index.

### Suspension calculator (build 218)

A window for working out one corner of the car by hand, without changing it. **SUSPENSION CALCULATOR…** sits beside the
dampers on the VEHICLE tab.

- **It starts from the car's own corner**, the quarter car the lap runs on (build 216): sprung and unsprung mass,
  wheel rate, damping and tyre rate, front or rear. Every input can then be changed: **sprung mass, unsprung mass,
  spring rate, motion ratio, bound damping, rebound damping, tyre rate**, and the height of a **step in the road**.
  FROM THE CAR puts the car's corner back, and a change of car starts it again from the new one.
- **What it reads:**
  - **the two natural frequencies**, exactly, as the roots of the two-mass system's equation, with the textbook
    shortcuts beside them: the body on its ride rate (spring and tyre in series), √(k_ride/m_s), and the wheel
    between the spring and the tyre, √((k_s + k_t)/m_u). On the M3 E46's front: 1.28 Hz body, 12.7 Hz wheel hop;
  - the wheel rate and ride rate. A spring or damper whose end moves MR times the wheel's travel acts at the wheel
    with MR² of its rate;
  - **the damping as a share of critical**, 2√(k m_s), in bound, in rebound, and on a road wave; the body's damped
    frequency, and the wheel hop's own damping;
  - **the resonances**: a chart of the body's and the wheel's movement over the road's against the road wave's
    frequency (0.3–40 Hz), with each peak marked. On the M3: the body ×2.23 at 1.23 Hz, the wheel ×2.04 at 11.7 Hz;
  - **a step in the road, in time**: the body, wheel and road over 2 s, the body's overshoot, when it settles within
    5%, the tyre's load range, and how long the wheel is in the air.
- **Bound and rebound.** A damper stiffer one way than the other is not linear. Over a sine, the first harmonic of its
  force is set by the mean of the two coefficients (its describing function), so the frequency chart uses the mean.
  The step is solved in time (fourth-order Runge–Kutta, 0.1 ms) with each coefficient in its own direction, and with a
  tyre that cannot pull on the road. Checked: a sine at the M3's body mode with rebound twice bound gives ×2.203 in
  time against ×2.208 from the mean, 0.2% apart. The difference shows as a steady offset of the body (−25% of the wave
  there), which the frequency chart cannot show.
- **Sources:** Gillespie, *Fundamentals of Vehicle Dynamics*, ch. 5; Milliken & Milliken, *RCVD*, ch. 16; Dixon,
  *The Shock Absorber Handbook* (2007), ch. 1 and 3.
- **It changes nothing in the car.** The fingerprint (4824 values) is identical to build 217's.
- **The guide's** *Dampers & the road* page describes the window (LV2) and the equations (LV3), in Greek too.
- **Left open:** the lap's dampers are still one coefficient each way. Bound/rebound asymmetry on the lap, bump stops,
  spring preload and progression, the damper's blow-off (a straight force-speed line is assumed), and the tyre's own
  damping are not modelled, in the calculator or the lap. Putting asymmetric damping into the lap would move every
  car's numbers, so it would be its own build.
- **Tests:** test129 (new):
  - the car's corner and damping;
  - the modes against their equation, and the motion ratio;
  - the resonance against the damping;
  - the two-way damper in time against its describing function;
  - rebound against overshoot, and the wheel leaving the road;
  - nothing moves;
  - the window, in Greek.

### Kerbs (build 217)

Stage 3 of the suspension, part b. A kerb is not a roughness spectrum but one sharp, known shape under one side of
the car, reaching the front axle before the rear: what it disturbs is the balance.

- **The FIA's kerbs.** The circuit drawing standard (List of requirements for the circuit drawing, 2024, *Verge and
  kerbs*) gives the types and their shapes:
  - type 1, Vallelunga: progressive and wide-ribbed, for apexes, rising to 5 or 10 cm above the track;
  - type 2, Melbourne: progressive and wide-ribbed, for corner exits, sinking to 5 cm below the track;
  - type 3, bevelled: a smooth incline to 5 cm;
  - type 4: a smooth kerb 80 cm wide rising to 12 cm, behind a type 1 or 3.
  The standard also says **the kerbs shall be outside the track edges.** Every corner here gets a 5 cm Vallelunga
  ramp on its inside at the apex and a 5 cm Melbourne ramp on its outside at the exit, each 0.8 m wide (the one width
  the standard states). The ribs are left out, because the standard gives no spacing.
- **Where they are.** The track data has no kerbs, so they are placed from each corner's own shape, an estimate and
  labelled so:
  - the apex kerb runs where the bend is within 80% of its tightest, at most 40 m;
  - the exit kerb runs on the outside after it, for as long again (15–50 m);
  - the width tapers in over 10 m at each end.
  They cover 20–34% of the lap's points at Spa and Riverside. The TRACK map draws them in red and white.
- **The line may use them.** The optimiser's room is now its own on each side of each point. A line beyond the edge
  is only ever on a kerb, and by no more than its width. The optimiser decides corner by corner whether the width is
  worth the kerb's effect.
- **The twist.** The kerb heights under the four wheels (the rear ones a wheelbase back along the line) give the car's
  warp: the front axle's tilt less the rear's. Both wheels of a side equally high is a roll and moves no load. The car
  resists warp with its front and rear roll stiffness in series, and while the warp changes, with its dampers'
  roll damping in series. Each axle's outside tyre gains or loses the warp moment over its track, the diagonal pair
  in opposite senses.
  - On an M3 E46, the warp stiffness is 20.5 kN·m/rad, and one wheel 5 cm up moves 452 N.
  - Stiffer bars twist harder (29.7 kN·m/rad on STIFF +2); stiffer dampers jolt harder.
- **The balance.** A tyre's grip grows less than its load, so an axle whose outside tyre loses load grips more, and
  the one whose outside tyre gains grips less. A front wheel alone on an apex kerb, or dropping alone onto an exit
  kerb, moves the car towards oversteer; the rear following it moves it back towards understeer. This is diagonal
  ("cross") weight, as racers set it.
- **Laps** on the M3: the kerbs' width makes Riverside 0.56% quicker and Spa 0.48%. Their twist costs back 0–0.03%:
  the optimiser mounts them gently.
- **Across the fingerprint's 213 laps** (every real car and archetype at Ashdown Park, six cars at Spa, the race
  models), laps are 0.42% quicker on average, from −0.77% to +0.50%:
  - 210 are quicker;
  - three low-powered archetypes are slower: the 500 cc two-stroke (+0.50%), the 1.5 Eco (+0.14%) and the kei turbo
    (+0.12%). More room cannot slow a car, so that is the line optimiser settling in a different local optimum.
  - Nothing else moves: the 0–100, top speed, braking and masses are identical.
- **Fixed on the way:** the optimiser's first stage held the line within the room at coarse nodes 25 m apart, so where
  the room changed between nodes the curve was clamped back, and a clamp is a kink. A node now takes the narrowest
  room over its own span. This alone moves a few laps by a hair (Riverside without kerbs 67.367 → 67.317 s).
- **The guide** has a new page, *Kerbs*, with a car twisting over a kerb, in Greek too. *Dampers & the road* and
  *Known limits* are updated.
- **Left open:**
  - the kerb ribs, sausage kerbs and the grass behind them;
  - the wheel's own bounce at a kerb's edge;
  - kerbs' real positions on each circuit.
- **Tests:** test128 (new):
  - the zones (FIA heights and width, apex inside and exit outside, coverage, taper);
  - the line only beyond the edge on a kerb, and never past its width;
  - laps quicker with kerbs;
  - warp stiffness as the roll stiffnesses in series, stiffer bars and dampers;
  - a 5 cm wheel's load, and the grip moving from rear to front;
  - the map and the Greek page.

  Changed in the open:
  - test32 and test38 checked that the line never leaves the track. It may now leave it onto a kerb, by no more than
    the kerb's usable width there, and that is what they check.
  - test35's floor of 15 corners on an imported Nordschleife sat exactly at the old count. Corners are counted on the
    line driven, and the kerbs open one of them past the counting radius (15 → 14). Against the real circuits'
    official counts, the line's count is as close as before (53 corners off in all on build 216, 56 on 217). The
    centreline's own count, which kerbs would not move, is further off, so the line's count stays.

### Dampers and the road (build 216)

Stage 3 of the suspension, part a. The lap is solved as a string of steady corners, where a damper does nothing, so
dampers waited (build 174) for something to work against. That is now the road.

- **Every circuit has a road.** Its roughness follows ISO 8608: a profile whose spectrum falls as the square of the
  spatial frequency, set by Gd(n0) at 0.1 cycle/m (class A, very good, up to 32e-6 m3). No circuit's surface has been
  measured to ISO 8608 that we can find, so each is an estimate by its kind, and labelled so:
  - permanent circuits are smooth (8e-6, half of class A's middle);
  - circuits on public or park roads, or with a bumpy reputation, are at 16e-6 (COTA, Interlagos, Mexico, Montreal,
    Albert Park, Sochi, Brands Hatch, Ashdown Park, and imported traces);
  - the Nordschleife, a public road, is at 32e-6.
- **Each axle is a quarter car.** It is the body's share on the spring and damper, the wheel under it (12% of the
  corner's mass), and the tyre's vertical stiffness under that (250 kN/m for a 205/55R16, scaled as the root of the
  tyre's width times its diameter, Rhyne's form). Real cars come out with a 12–15 Hz wheel hop. Driven over the road at
  speed v, the tyres' load swings by σ = c √(Gd v), with c from the quarter car's own response.
- **A swinging load grips less.** A tyre's force goes as its load to the power 0.85 (load sensitivity), so a load
  swinging about its mean averages less force than a steady one. It cannot pull on the road, and its mean stays the
  car's weight. Each tyre keeps E[L^0.85] of its force, the lightly loaded inside tyre the least. This applies
  cornering, braking and driving, on the lap only. The 0–100, braking and skidpad tests run on a smooth surface and do
  not move.
- **FRONT DAMPERS and REAR DAMPERS** on VEHICLE, SOFT −2 to STIFF +2 about the kit's damping. Each step is 1.3× the
  damping, and off STANDARD they cost $350 an axle and make the car *(modified)*. The kits are damped at 0.25 / 0.30 /
  0.45 / 0.60 of critical (comfort, sport, coilovers, race). Passenger cars run 0.2–0.3 and race cars 0.5–0.7 (the
  FSAE damping guide), with 0.45 called the optimum for a racing car (Milliken). A spring step leaves the damper alone,
  so stiffer springs on the same dampers are damped less.
- **What it does:**
  - the tyres' load swings least near half of critical damping; far too soft lets the wheels hop (the swing
    grows by 70%), and too stiff shakes them again;
  - the ride, the body's RMS acceleration, gets steadily harsher as the dampers stiffen;
  - on an M3 E46, the road costs 0.02% of a lap at Riverside and 0.05% on the Nordschleife; dampers far too soft cost
    another 0.8 s there;
  - across the fingerprint's 213 laps (every real car and archetype at Ashdown Park, six cars at Spa, the race
    models), laps move by +0.03% on average, from −0.14% to +0.27%. The 49 that got faster are the racing line, not
    grip: the line is re-optimised under the new grip and the optimiser lands a little differently. On a perfectly
    smooth road with its line rebuilt, the Focus RS gives the old lap to the last digit; on its own road the optimiser
    found a line 0.1 s better. On a fixed line the road only costs time;
  - nothing else moves: the 0–100, top speed, braking and masses are identical.
- **The summary** shows each axle's damping as a share of critical, the wheel-hop frequency and the ride (m/s² at
  80 km/h on a class B road, unweighted). The spec sheet shows the damping.
- **The guide** has a new page, *Dampers & the road*, with a moving quarter car, in Greek too. *Known limits* says what
  is left out.
- **Left open:** this is the least the road costs. The tyre's force also lags a change of load, kerbs are single sharp
  bumps, and dampers also steady the body at turn-in and hold an aero car's floor at its height. None of that is
  modelled yet; the body at turn-in is part b (transient roll).
- **Tests:** test127 (new):
  - the quarter car (the kit's ratio, the step, the wheel hop) and how the swing scales with roughness and speed;
  - the swing against the damping (least near half), the ride against it, and stiffer springs on the same dampers;
  - the grip kept;
  - laps: a smooth road gives the old lap, the Nordschleife costs more than a GP circuit, and far too soft is slower;
  - the performance tests unchanged;
  - cost, *(modified)*, saves (old ones get the kit's dampers), REFIT, the summary and Greek.

### Title screen: three more shop rooms, and a slow pan (build 215)

- The main menu still opens over an 8-bit workshop, but the stage now cycles **four rooms**, five seconds each,
  with a slow left-to-right pan across a scene wider than the view:
  - the original hoist bay (extended so the pan has somewhere to walk);
  - a **tyre bay**: four-post alignment lift with a car up, a tyre changing machine, and a balancer;
  - a **V8 flat-lay** on the floor, seen from above: block, heads, covers, crank, pistons and rods;
  - a **race pit**: car on jack stands with its wheels off, toolbox, air gun, and the lane through the bay mouth.
- The physics and the menu buttons are unchanged. test126 checks the four scenes, the five-second hold, the pan, and
  that each room paints.

### Development instructions for coding agents (build 214)

- **`AGENTS.md`** writes down the method every build here has followed, so that work started in Cursor and work
  continued here never conflict:
  - the repository's shape: edit `src/`, join it into `index.html`, which is committed;
  - one change = one build = one pull request, stamped once, from a fresh branch off `main`;
  - what to do when `main` moves under an open PR: merge (never rebase), take main's build line, re-stamp, regenerate
    `index.html` rather than hand-merge it, and keep both CHANGELOG entries;
  - the physics rules: derive from cited sources, never fit to a test, and fingerprint what a change moves;
  - tests (`WHY THIS EXISTS`, exit codes, known-gap lists that only shrink, `durations.json`) and the checks before a
    push;
  - the CHANGELOG, commit and PR format;
  - Greek for every visible string, the guide's three levels, and the owner's part (squash-merge, tags, releases).
- **`.cursor/rules/development.mdc`** is an always-applied Cursor rule that points every Cursor agent to `AGENTS.md`,
  with the essentials in brief. The README's *Project Structure* links to it too.

### The side column and the dyno, tidied (build 213)

- **LIVE OUTPUT shows on LIVE and DYNO only**, where an engine runs. The ENGINE, PARTS, GARAGE and OPTIONS tabs have
  nothing else for the right column, so their page now takes the whole width, as the GUIDE's already did.
- **LIVE OUTPUT is compact and folds.** The tiles are tighter, and a button by the title folds the panel to its first
  row (POWER, TORQUE, BSFC), each tile on one line: about a third of its height (35%). The choice is kept in this
  browser.
- **DYNO's buttons below RESET are in a MORE menu.** AUTO THERMAL through SHARE (eleven buttons) drop down under MORE as
  the same buttons, not a select. A pick, Escape or a click elsewhere closes it. On LIVE they stay laid out, since they
  drive the engine there.
- **The dyno's rpm table is behind a button** (SHOW TABLE, every 250 or 500 rpm, the motor's too). It stays open or
  shut as chosen while the result re-renders.
- **RESET on each part designer** puts the dimensions back to the factory part chosen in START FROM. It keeps the part's
  name and identity, so SAVE then overwrites the same part. Nothing is saved until SAVE.
- test125 checks all of it, in Greek too; test31 opens MORE before it clicks the report buttons.

### Housekeeping: the PARTS guide page, and the shards rebalanced (build 212)

- **The guide has a page for the PARTS tab**: *Designing your own parts*, under Breathing & boost, in English and Greek,
  with its own moving picture. It climbs the three levels like every page: what aftermarket and one-off parts are,
  how to design, preview, save and fit one in the game (CUT, SIZE, MATCH THE PORTS, the MY PARTS lists, a build carrying
  its parts), and which equations each part's numbers go into. Its limits are the silencer's own back-pressure and the
  plenum's volume, which are not modelled, and the catalytic converter, which cannot be designed yet. *The tabs*, *The air
  path*, *Intake runner waves* and *Exhaust headers* link to it.
- **Two guide passages were stale since build 210** and said the air filters' restrictions are hand-set. They are
  derived now (Darcy's law for the media, the velocity head for the housing); *Induction & throttle* and *Known limits*
  say so, in both languages.
- **`tests/durations.json` knows every test again.** Tests 120–124 were missing and counted as 30 s each. The times
  now come from build 211's own CI run, the machine the shards run on, so each of the five shards plans ~12 minutes;
  on that run they took between 8.5 and 13.1.

### The known gaps, taken together (build 211)

- **Closed with physics: the Buick GNX's and the Grand Cherokee SRT's brakes.** The model gave each brake type one
  catalogue caliper, so the GNX's single 2.5 in front piston (owners' measurements, 4.91 in²) became STEEL DISC's
  54 mm, and the SRT's Brembo six-pot (Chrysler's spec sheet) became BIG BRAKE KIT's two. Neither could reach its
  tyres' grip. A real car now carries its own front caliper while its factory brakes are fitted (`fit.caliperF`), and
  both reach the limit, as they lock their tyres in life. The SRT's 40 mm piston size comes only from a rebuild kit's
  listing and is marked unsure.
- **Already closed by earlier builds; their entries come out of the tests:**
  - test48's power list is empty: the Alto (+2%, since build 136), the 2.0 TDI (+5%, build 172), the Supra (+0%,
    build 131) and the M3 E46 (+6%, build 122) are all inside the default cap;
  - test47's brake floor for the super chassis: they stop in ~31 m since tyre grip comes from load (build 109);
  - test44's at-limiter list: only the 1.6 Sport NA I4 is still there, and the budget drops from 3 to 1;
  - test41's 0–100 caps are ratcheted to where the cars stand: the Supra 20 → 16% (now +14.4%), the STI 13 → 11%
    (+9.8%).
- **Still open, and why:**
  - **Turbo manifold heat loss** (the 2JZ archetype reads 1001 °C against a 1000 °C ceiling). A first estimate
    (Dittus–Boelter over the derived manifold) puts the loss at 50–65 K. But it rests on the manifold wall's
    temperature and on how much pulsing flow raises the transfer, neither measured here, and it would move every
    turbo preset's spool. It needs its own build, checked against measured manifold temperatures.
  - **The rotary's and the two-stroke's exhaust heat** (Renesis 842 °C, two-stroke 764 °C, below their bands): there
    is no model yet of the Wankel's trailing burn or the two-stroke's port timing. This is the ported-engine item
    of v1.0.
  - **The hybrid engines' efficiency** (Kappa 127 hp against 105 PS; about 36% peak against 40%): the engine's
    breathing and combustion work for v1.0.
  - **The Tesla motor's phase resistance** (3.08 against a measured 4.75 mΩ): the end turns are modelled. The rest
    is the leads, the strand insulation and the slot shape, with no source to derive them from. Closing it would mean
    tuning the copper fill to the answer.
  - **The Supra RZ's 0–100 in test48** (5.72 s, its 2-3 shift at 100 km/h, build 210): a threshold, not an engine.
  - **The 1.6 Sport NA I4 archetype** peaks at its limiter and reads 2 °C under its EGT band: the real engines'
    top-end fade is missing.

### The air filter: its own restriction, and the part designer's air filters (build 210)

- **The air filter is physics now.** Until build 210 it was a VE loss fitted in proportion to rpm: stock −4% at the
  redline, performance −1%, restrictive −10%, open stacks +2%. Now it is the filter's pressure drop at the flow it
  passes, and the charge is that much thinner. There are two terms:
  - **the media, by Darcy's law:** the drop goes with the face velocity (the flow over the pleated media's area). How
    much a medium passes is its air permeability at 200 Pa. Car intake papers measure 540–685 m³/m²h, the lower one
    with a nanofibre layer (Dziubak, *Materials* 13, 3498, 2020). For oiled cotton, only its makers' claim of about
    50% more than paper exists, and the page says so.
  - **the housing, by its velocity head:** an airbox (snorkel, bends and box, K ≈ 3) or an open element's neck
    (K ≈ 0.5).
- **The factory filters are sized to each engine's largest flow,** at restrictions from measurements:
  - stock (a clean element in an OEM airbox): 3.75 kPa, the top of the 2–3.75 kPa that restriction gauges read on
    new filters at full throttle;
  - restrictive (clogged): 6.5 kPa, from Oak Ridge's 6–7 kPa for a clogged filter (ORNL/TM-2009/021);
  - performance (an open oiled-cotton element): 1.0 kPa, as it was fitted;
  - open stacks: nothing.
- **What moved, across the 113 combustion presets** (peak power):
  - performance, NA: −0.5 to +2.4%;
  - performance, turbo: −0.5 to +0.4%;
  - stock, NA: 0 to +4.2%, the largest being 1 hp on a 25 hp two-stroke;
  - stock, turbo: −1.5 to +1.6%;
  - open stacks: −2.2 to −1.7%. The +2% the stacks were given was not a filter's; they no longer gain it.
  - The mean error against the real cars' published power goes from 6.58% to 6.62%. Every factory filter restricts
    less at part load than before, where the old loss applied at any throttle.
- **On a boosted engine** the drop is taken off the charge as on an NA one. That holds where the compressor is at its
  limit and overstates it where the wastegate has boost to spare. The page says so.
- **AIR FILTER on the PARTS tab:**
  - housing (airbox, open element or open stacks), media (paper, paper with nanofibre, oiled cotton), media area, and
    inlet diameter;
  - **SIZE FOR 0.25 m/s** sizes the media as a factory element is sized;
  - the readout gives the restriction at peak power, split between media and housing, against the measured range;
  - written down as a part, each factory filter gives the factory pull exactly.
- A build carries its exhaust, intake and air filter together. Test: test124.

### Title screen (build 209)

- Opening the app shows a main menu over an 8-bit workshop: an engine hanging on a hoist, a toolbox beside it.
- **BUILD AN ENGINE**, **BUILD A VEHICLE**, **OPEN WIKI** and **SETTINGS** open the engine, vehicle, guide and options tabs.
- **MENU** on the build strip brings the title screen back. Arrow keys and Enter work. Escape returns to the bench.
- A shared-build link, and the automated tests, still open straight on the bench. `?title=1` forces the menu.
- Test: test123. test120 stays the exhaust part designer.

### Real cars, drawn as themselves (build 208)

- Each of the 100 real cars has its own side profile: brochure length and height, a front overhang,
  and the eight silhouette numbers the sprite drawer already uses. A 911 is a fastback, a Countach
  is a wedge, a Trabant is a small saloon, a Land Cruiser is a tall square wagon.
- Wheels, ride height, wings, the x-rayed engine and the archetype's colour still follow the build.
  A pickup keeps its open bed. Changing the chassis still drops the real car, and the picture with it.
- An Atom and a Mono are drawn as an open-wheeler: a pontoon and a hoop.
- A car longer than the grid (the Silverado) shrinks, wheels included, instead of running off the edge.

### The Prius's 0–100: its battery at full throttle (build 207)

- **The gap.** Matched to Toyota's 72 kW engine, the Prius took 12.65 s to 100 km/h against Toyota's 10.6 s, a known
  gap since build 204. The power-split was not at fault: at 30–100 km/h the engine's mechanical share through the
  ring gear is small, so MG1 (Toyota's 23 kW / 40 Nm, confirmed by Argonne's teardown data) and the battery set the
  power at the wheels. The model already reached what those limits allow. The gear ratios check against the
  P610 transaxle's: 2.834 from the ring to the wheels, 10.84 from MG2.
- **The fix: the pack is rated by what its cells give in a full-throttle pull.** The hybrid NiMH cells were rated by
  their 10-second pulse, 21 kW from the Prius's 168 cells. The same cells measured 30.0 kW over a 1-second pulse
  (INL, 2004 Prius pack) and peaked at 28.6 and 29.2 kW in 0–60 mph runs (DOE/INL, 2010 Prius and 2013 Prius
  Plug-in). The cells are now about 0.27 Ω and 29C for the pack, which gives about 29 kW at its working charge.
- **The Prius now takes 11.11 s to 100 km/h, 4.8% from Toyota's 10.6.** The known-gap note in test106 is gone, and the
  check is back to 8%. The remaining half-second is the electrical path at Toyota's own MG1 and MG2 ratings. Nothing
  published says the real car exceeds them, so it stays.
- **The WLTP figure is unchanged in substance.** The Prius reads 4.34 L/100 km against build 206's 4.24. That is the
  cycle's energy manager trying the engine at five powers across the range the pack can cover. A larger pack spreads
  those five further apart. With 17 or 33 samples the cycle converges to 4.31 for the old pack and 4.32 for the new,
  so the five-sample figure scatters by about 2% either way. The five samples stay, for speed.
- Only the Prius uses these cells; every other car is unchanged.

### The part designer: intake manifolds (build 206)

- **INTAKE MANIFOLD is the second type of part on the PARTS tab.** Its options:
  - the runner length, from the plenum to the head (the port in the head is added, as on the factory manifolds);
  - the runner diameter;
  - a variable length: a second, shorter length opened by a flap (a DISA or VarioRam).
- **No new physics.** The four factory manifolds (LONG, MEDIUM, SHORT, VARIABLE) were always runner lengths, read by
  the integrated intake stroke, with a bore matched to the ports behind it. A designed manifold gives the same model
  its own length and bore. Written down as a part, each factory manifold gives the same pull within 0.003%.
- **The page guides the numbers, on the engine you have built:**
  - **CUT** sets the runner length so the intake stroke fills best at the asked speed, within 1% on the M3 E46 for
    5500, 6500 and 7500 rpm. It is solved on the fill model itself, not the runner's resonance alone: the moving
    column moves the fill's peak 20–25% above the resonance. Where no runner can fill best at that speed, CUT sets
    the nearest and says so.
  - **MATCH THE PORTS** sets the bore the factory gives this engine.
  - It reads out where the runner's resonance would tune it, where the stroke fills best, where a variable manifold
    opens its short runners, and the gas speed in the runner, with the curves against the engine as it is.
- **What the dimensions do, through the physics** (M3 E46):
  - runners of 450, 300 and 150 mm fill best at 6050, 6800 and 7300 rpm;
  - a 34 mm bore makes 330 Nm at 3000 rpm against a 50 mm bore's 318, and 366 hp against 370;
  - a variable 645/190 mm manifold opens its short runners at 7300 rpm and makes 370 hp, where the long runners alone
    make 351.
- An engine with no intake valves (a two-stroke, a rotary) is told its runners change nothing. A part designed for one
  engine is still a part: fitted to another, its runners are what they are.
- **Not modelled yet:** the plenum's volume and the throttle (the plenum is taken as holding steady pressure).
- The PARTS code now handles more than one type of part: the ENGINE tab's INTAKE RUNNER choice lists your intakes
  under MY PARTS, as EXHAUST lists your exhausts, and a build carries both.
- Test: test121; test120 updated for the second type.

### The part designer: exhausts (build 205)

- **A PARTS tab.** Pick a type of part, then set its dimensions. The first type is the **exhaust**; the intake
  manifold, the air filter and the catalytic converter are listed for later builds.
- **An exhaust is its dimensions:**
  - the header's construction: a cast manifold, a tubular header, or an equal-length header (how evenly the
    pulses arrive at the collector);
  - the primaries' diameter and length, in mm;
  - how many pipes run after the collector, their diameter, and the system's length;
  - the silencer: chambered, straight-through, or none.
- **No new physics, and none asserted.** The three factory exhausts were always three sets of these dimensions, read
  by the breathing model (scavenging, back-pressure) and by the sound. A designed exhaust gives the same models its
  own numbers. Written down as a part, each factory exhaust gives the same pull within 0.01%.
- **The page guides the numbers, on the engine you have built:**
  - **CUT** cuts the primaries for a speed, with the same tuning relation the factory headers are cut with;
  - **SIZE FOR 75 m/s** sizes the pipe for the design-practice gas speed at peak power;
  - it reads out the power and torque against the engine as it is, where the scavenging is strongest, the gas speed
    in the pipe and the back-pressure, with both curves drawn.
  - The preview is exactly what the engine makes with the part fitted, and opening the page changes nothing.
- **Saved parts** are kept in the browser and appear in the ENGINE tab's EXHAUST choices under MY PARTS. A saved
  build, a file or a share link carries the whole part, so it loads in a browser that never saw it. If that browser's
  copy of the part has since been edited, the build's version comes back alongside it.
- **Not modelled yet:** a silencer's own back-pressure (it changes the sound only; a system's restriction is in its
  pipe, as on the factory systems), the exhaust's material, and the number of tips. On a turbo engine the primary
  length is set by packaging, as before, and the page says so.
- A cache keyed on the build's score would have handed the preview the knock timing of the exhaust it replaces. The
  preview gets its own key and restores the cache afterwards.
- Test: test120. The Greek interface test (test87) now sweeps the PARTS tab.

### test46's bands: sourced where a source exists, labelled where not (v1.0 item 7)

- **Sourced:**
  - **Stock back-pressure** is now held to 0.25–0.55 bar near the power peak, the measured 4–8 psi at full throttle
    and Ford's 8 psi diagnostic limit. It was a cap of 0.85 bar, the author's; the model's 0.334 bar sat inside the
    measured band all along.
  - **The ceilings of peak intake ram and of a header's length.** Tuned intakes reach 115–125% volumetric efficiency
    (SAE 921727; Cranfield), and long-tube street headers run 30–36 in.
- **Labelled in the test as the author's, unsourced:**
  - the ram floor, scavenging and race-cam trapping;
  - the shortest header and system pipe sizes;
  - most exhaust-temperature bands. The measured studies (SAE 790308, 901503) are paywalled.
- A band that says it is the author's no longer reads as a measurement.
- No model change and no build number.

### Cooled EGR (build 204)

- **EGR is an engine option:** NONE, COOLED (OFF AT FULL LOAD), or COOLED (TO FULL LOAD). It is offered on spark
  engines only.
  - Exhaust is taken after the catalyst, cooled to near the intake's temperature, and mixed into the charge.
  - The ECU recirculates none at light load, where the burn is too slow to take it. It reaches its most, 25%, from mid
    load.
  - Most makers take it out near full load for the power. Toyota holds it there, to keep the engine at stoichiometric
    everywhere (SAE 2016-01-0684). 25% is Toyota's published maximum for the 2016 2ZR-FXE; Hyundai's Kappa runs "over
    20%".
- **What it does is derived:**
  - The trapped charge is that much exhaust, so the same torque takes the throttle wider open. 60 Nm at 2000 rpm on
    the Prius engine moves from 0.51 to 0.64 bar, and pumping and friction fall from 1.14 to 1.02 bar.
  - The walls take less of the fuel's heat: the wall trace rerun with the same fuel in more gas, 1.25 points of the
    fuel's heat at 25%.
  - Left out: dilution's effect on the gas's specific heats (no published ratio to the lean case's) and on knock.
- **The Prius's 2ZR-FXE holds it to full load, the Ioniq's Kappa takes it out there.**
  - The Prius engine now makes 94 hp against Toyota's 96.6. It made 131 hp without EGR; nothing is fitted to this.
  - The Kappa keeps its power.
  - WLTP: Prius 4.65 → 4.24 L/100 km against Toyota's 4.14 (+2.5%); Ioniq 4.81 → 4.77, inside Hyundai's 4.4–5.2.
  - The engines' best BSFC is still about 229 g/kWh (36%) against the makers' 40%.
- **A gap the old engine hid: the Prius's 0–100.** The test matched the engine to its rated power by scaling only its
  torque curve, while the power-split's operating line read the fuel map, which kept the unmatched 131 hp. With the
  engine at its real power on every path, the matched 0–100 is 12.65 s against Toyota's 10.6, and the system makes
  82 kW against Toyota's 90. test106 names it as a known gap; it gets its own build.
- **The hybrid lap's charge balance takes up to twelve rounds** to settle, up from six. Laps that settled in six are
  unchanged.
- New `tests/test119.mjs`.
### The test suite runs on every pull request

- **New workflow `Tests` (`.github/workflows/tests.yml`):** the whole suite on every pull request and every push to
  `main`.
  - Until now it ran only on the machine that made the change, and a pull request carried its word that it passed.
  - The existing `Check` workflow only confirms that `index.html` is its `src/` joined.
- **Sharded:** the suite is about 70 minutes run one test after another, so it runs as five shards in parallel, each a
  fifth of it by running time.
  - `node tests/run.mjs --shard=k/n` deals the tests longest first to the least-loaded shard, using
    `tests/durations.json`, the last full run's times. A test it lacks counts as 30 s.
  - `--list --shard=k/n` shows a shard's tests.
  - A final job turns the five into one result.
- **No build number:** the app does not change.

### A car's brake split, and why its rear brakes stay cool on a lap (build 203)

- **Each car's front/rear brake split now follows the regulation its maker designs to.** It used to come from the
  brake kit's calipers: 71–74% on the front for every car, whatever its weight.
  - UN ECE R13-H (and FMVSS 135) requires the front axle to lock first at every deceleration up to 0.8 g. So the
    front's share is at least the front axle's share of the load while braking at 0.8 g: front weight + 0.8 × CG
    height / wheelbase. Makers sit at that line.
  - The split now runs from 0.53 front on a 911 GT3 to 0.82 on a front-heavy small car. The front calipers stay the
    kit's, and the rear's force follows.
- **The split was also computed before the car's weight split, wheelbase and CG height were set,** so it read the car
  loaded before. It now comes after them.
- **What it changes:**
  - Almost every stop and lap is limited by the tyres' grip, which ABS shares between the axles, so most lap times do
    not move.
  - Five cars whose small brakes, not their tyres, set the limit change by up to 0.03 s a lap: the F355, Diablo VT,
    Buick GNX, Dino 246 and Countach. Four get slightly quicker, the Dino slightly slower.
  - Race laps change by up to about a second, through brake heat and fade.
- **Why the rear brakes stay cool on a lap (the F-150 Raptor's rears near ambient).** This is now in the guide, in
  English and Greek.
  - The lap's driver brakes into every corner while already cornering at the limit: 94–98% of the braking energy goes
    in while the car is turning. There the rear tyres have nothing left for braking, so ABS releases them and the
    fronts do it all.
  - On a test oval, the textbook line (straight-line braking, one arc) is 0.9–1.9 s slower in the model than the
    lap's own line. On that line the rears run 1.5–2.4× cooler than the fronts, as measured cars do (a Clio Cup's
    rears near cold, a Viper's close to its fronts).
  - Real drivers keep a stability margin, and so does a car's ESC. No published threshold grounds one, so none is
    added: the hot lap stays a perfect driver's.
- New `tests/test118.mjs`.

### A road ECU's fuel map (build 202)

- **The AUTO fuel map stays at λ 1 until near full load.** It used to start enriching at 35% manifold pressure and
  reached λ 0.93 by 70%. A real ECU runs closed loop at stoichiometric over almost all of its map, because the three-way
  catalyst only cleans up all three pollutants there. It enriches only near full load, to cool the exhaust.
  - The map is now slightly lean at light load as before, then λ 1 up to 85% of the full-load pressure at that speed,
    including a turbo engine at part boost. A turbo at full throttle where its boost tapers, at the top end where its
    exhaust is hottest, still enriches.
  - While the map is the factory's, it is read from its curve exactly. The 6 × 8 grid the player sees and edits,
    interpolated, smeared a band this narrow back into part load. An edited map, and a diesel's, work as before.
  - The full-load enrichment above that is unchanged, and only applies where the engine needs it:
    - where the exhaust at λ 1 would pass a three-way catalyst's limit of about 950 °C, or
    - on a ported engine (rotary, two-stroke), whose enrichment controls detonation.
  - The two Atkinson hybrid engines (Prius 2ZR-FXE, Ioniq Kappa) stay at λ 1 everywhere. Toyota runs the 2ZR-FXE at
    stoichiometric up to maximum output.
- **The hybrids, which hold their engines at high load, burn what their ECUs let them** (WLTP, L/100 km):
  - Prius 5.12 → 4.65, against Toyota's 4.14;
  - Ioniq Hybrid 5.05 → 4.81, against Hyundai's 4.4;
  - Qashqai e-POWER 6.16 → 5.79, against Nissan's 5.3.
  - The rest of the gap is the engines' efficiency: 37% at best against the makers' 40%. That's the next build.
- **Conventional cars' WLTP falls 2–5%** where their cycle crosses the old mid-load enrichment.
  - The four checked against their figures (test104): GR Yaris −8.8%, Civic Type R −6.8%, RS3 +5.6%, 720S −14.9%.
    RMS goes from 8.8% to 9.7%, with three of the four under. A real ECU does not enrich at part load, so the model
    now reads a little optimistic elsewhere; the engines' base efficiency, the hybrids' remaining gap too, is next.
  - The 0–100 and the lap are unchanged: they run on the fixed best-power mixture.
  - Race fuel per lap falls a little.
- **The hybrid cycle's charge balance always converges.**
  - The search for the equivalence factor now widens its bracket until it holds the root.
  - Where the secant has not converged in its ten steps, bisection finishes it.
  - The Ioniq on a 75% target needed this: its pack's end energy sits on two plateaus with a steep step between.
  - Cycles the secant already settled are bit-identical.
- **Known gap, unchanged:** rich of λ 1 the model's exhaust temperature is flat by construction. The extra fuel's
  evaporation cooling is not modelled, so enrichment barely cools the exhaust here.
- New `tests/test117.mjs`.

### What the G-G diagram showed, fixed (build 201)

- **The Radical SR3 RSX had 6.45 m² of downforce.** That's more than an F1 car, and it lapped the Nordschleife in
  5:55.
  - Its fit (front wing, rear wing, diffuser) was scaled by the TRACK PROTOTYPE class's aero factor of 3.0, which is
    sized for an LMP car.
  - A real car can now carry its own aero factor in its preset's body. No existing car uses one, so nothing else
    moves.
  - The Radical's factor is fitted to Radical's claim of up to 2 g sustained at high speed: 1.09 gives 2.0 g at
    180 km/h and ClA 2.34 m². Radical publishes no downforce figure, so it is marked unsure.
  - Nordschleife now 6:26, Spa 2:26.8, 0–100 3.09 s against the claimed 3.2.
- **The Huracán STO had no wing fitted, so it had no downforce.** It now has its splitter and wing: ClA 1.20 m², against
  1.14 from Lamborghini's 420 kg at 280 km/h.
  - The wing's drag brings its top speed from 317 km/h to 307, against the real 310.
  - Nordschleife 6:57 (no official time is published).
- **A street-legal car in Track runs on semi-slicks.** The BAC Mono is road legal and sold on Pirelli P Zero Trofeo R
  track tyres, but the pack fitted it with slicks.
  - On SEMI-SLICK its Nordschleife lap goes from 6:22 to 6:37.
  - Its 0–100 goes from 2.79 s to 3.19 s, against the research pack's 3.0.
  - The Radical SR3 RSX is a race car, not road legal, so it keeps its slicks.
- `tests/test116.mjs` checks both cars. `tests/test115.mjs` compares a preset's body with the pack's without the fitted
  aero factor.

### The G-G diagram (build 200)

- **G-G DIAGRAM…** on the VEHICLE tab, beside GEAR RATIOS, opens a window that shows how the car gets its lap time.
  - Acceleration along the road is plotted against acceleration sideways, at 60, 120 and 180 km/h. A speed past the
    car's top speed is left out.
  - The edge is the car's limit: the tightest corner it can take at that speed, and at each share of that corner the
    most it can brake and accelerate.
  - The dots are every point of a lap of the circuit chosen on the TRACK tab.
  - The readout gives each speed's three limits and what sets them (tyres or brakes; traction or power), then the
    lap's peaks.
- **It is the lap's physics, not a second model.** `simulateLapRun` gains a `probe` option that returns its own
  cornering, braking and drive solvers before it solves a lap, and the window runs them on level road.
  - Run on a levelled copy of a racing line, the lap reaches exactly 100.0% of the envelope and never passes it.
  - On a real circuit, dots past the edge are where a dip in the road presses the car down.
- **What it shows on the cars already here:**
  - A car with no downforce has the same cornering limit at every speed. Its drive falls with speed as the power and
    the drag take over.
  - A winged car's envelope widens with speed. It shows that batch 1's Radical SR3 carries too much downforce: 3.2 g
    sideways at 180 km/h.
  - The Huracán STO has no wing fitted in its preset, so it corners like a car without one.
- The window is in Greek too. It changes no number: every lap is bit-identical (`tests/test116.mjs`).

### 50 more real cars: batch 1 (build 199)

- **The research pack** of PR #127 (`research/vehicles-batch-1/`: the README says why these 50, where every figure came
  from, and how sure it is) **is in the game**:
  - 50 combustion cars, on 49 new engines and the existing Cummins;
  - 29 published gearboxes (the others take their family's average spacing, as before);
  - three new categories: **Performance SUV**, **Track** and **Pickup**.
- **What it adds:**
  - the first real performance SUVs, track cars and pickups beyond the Silverado;
  - the first V6s (eight petrol and one diesel);
  - cars from the 1960s to the 1980s;
  - more kei cars, hot hatches, sports sedans and diesels;
  - a two-stroke car (the Trabant 601).
- **A new chassis, OPEN-WHEELER,** for the BAC Mono: narrow, little aero, mid-engined. Neither the winged prototype nor
  a roadster is that car.
- **The Ram 2500 HO** runs on the existing Cummins 6.7, moved onto the 2019 Stellantis press kit's compression (16.2)
  and boost (2.28 bar).
- **Each boosted engine past its rating** carries a factory ECU taper solved as the older presets' are: from its maker's
  peak-torque rpm, the gentlest that meets the rating.
  - The Amarok's governor is set at its rated 3000 rpm.
  - The Cummins now carries a taper too.
  - Four engines stay over their rating even at the strongest taper, and the gap is left visible: the Land Cruiser
    diesel +14%, the GNX +8%, the S660 +9%, the Cappuccino +2%.
- **The form takes what the cars ship with:**
  - BRAKE ROTOR runs 200-450 mm (the Mk1 Golf's 239 mm stored as 240, the Trabant's drums as 200);
  - TYRE ASPECT goes to 80 (the 1960s cars).
  - `factoryGeo` reads a preset's own suspension geometry, as `vehicleFromPreset` already fitted it, so those cars load
    as their factory fit.
- **What the batch leaves as it was, and what it changes:**
  - The 29 new gearboxes are held out of the gear-spacing law and the family averages, which stay fitted on the boxes
    before them. Folding them in would have moved every car that takes its family's average (the 911 GT3 among them).
    They are now the law's out-of-sample check: their span residual's median is +0.12 (test91).
  - The cars' suspension geometry comes from the pack. Their tracks were not researched, so they take their class's.
  - The car and engine pickers group a family by decade only when every car in it has one, oldest first. The batch
    gives a decade to every car and the older presets none, which split NA Sports and the rest into scattered groups.
    The Supercar family now runs from the 1960s; decade labels for the 1960s to 1980s are in Greek too.
  - The Ferrari 365 GTB/4 Daytona runs on SLOTTED/VENTED brakes, not the pack's STEEL DISC: it had vented discs all
    round.
  - Two cars' factory brakes stop short of their tyres' limit in the model: the Buick GNX and the Grand Cherokee SRT.
    Their real calipers are not in the model's set. test63 names them as known gaps.
- **Against the makers' figures** (the 43 scored engines; the two 1960s SAE gross ratings and the low-confidence cars
  are reported only):
  - power within 8.4% RMS;
  - 0-100 with the engine matched to its rating within 10.0% RMS;
  - top speed within 9.2% RMS.
- **Tests:**
  - `tests/test115.mjs` checks the pack's validator, every car against its research entry, its factory fit and
    gearbox, and those figures.
  - The new peak-at-the-limiter engines and the Camaro ZL1's slow 0-100 are named in `test60` and `test61` with their
    reasons.

### The electric drive's sound in the app (build 198)

- **Step 4b of the hybrid-electric plan.** An electric car is no longer silent. SOUND ON plays its motor, inverter and
  gears from the `motor-sound` worklet, the prototype's synth (build 197) ported beside the engine's sound.
- **Where it plays:** wherever the engine's sound is heard from the bench, and on the TRACK tab's replay.
  - **An electric car:** its drive's speed and torque.
  - **A hybrid:** its motor's, together with the engine.
  - **The replay:** the recorded shaft power over the motor's speed, with the drive's own braking as regeneration on a lift.
- **The torque split:** shared between the axles as the controller does it. On the Model Y the induction front motor
  carries nothing, and is silent, until the rear runs short.
- **Gear meshes:** only where the motor has a reduction of its own (an electric car, a power-split or series hybrid; not
  a P2, whose motor turns inside the gearbox).
- **Level:** set by ear (`MOTOR_SOUND_LEVEL`), through its own limiter. SOUND OFF and the other tabs silence it.
- **Tests:** `tests/test114.mjs` renders the worklet offline and checks every voice's frequency, the load, the idle front
  motor, and the live page's sources.
- **An electric car's BATTERY CHARGE on the bench.** A slider under LOAD, shown only for an electric drive, sets the
  pack's charge, as the hybrid panel's does a hybrid's.
  - Use it to test the drive at any charge: the voltage, the low-charge cut, limp mode.
  - It brings an empty pack back. The status now says PACK EMPTY — SET THE CHARGE OR REBUILD.
  - `tests/test97.mjs` checks it.
- **Fixed: a hybrid's engine hunted between on and off at the edge of starting** (reported on the Porsche 918: 31% pedal,
  40% brake, the page stalling).
  - A plug-in using its own charge had no hysteresis. When the demand sat at what the motor alone can give, a starting
    engine dragged the shaft down for a moment, which took the demand back under the threshold. It switched on almost
    every frame: 587 times in 10 s.
  - AUTO and HOLD now have a hysteresis band (a depleting plug-in stops below 90% of the motor's share) and keep the
    engine started or stopped for at least 2 s unless the charge is low.
  - Now 0 switches in 20 s on the 918 at 31%, and at most 2 for any hybrid preset from 20% to 50% pedal
    (`tests/test107.mjs`).

### The electric drive's sound: the prototype (build 197)

- **Step 4a of the hybrid-electric plan.** `tests/proto/ev-sound/` is a synth for a motor, its inverter and its
  reduction, built standalone first as GAS was. Nothing in the app plays it yet.
- **The voices,** each at the frequency the drive's build gives it:
  - torque ripple at 6 × the electrical frequency;
  - slotting at LCM(slots, poles) × the shaft speed (an induction rotor's bars instead, silent with no torque);
  - the inverter's PWM sidebands at fc ± 2 fe and 2 fc ± fe;
  - the reduction's two gear meshes;
  - windage.
- **The drives** are the presets' own, exported from the game (`dump-drives.mjs`).
- **Checked on its output** (`check.mjs`):
  - every voice lands on its predicted frequency to the FFT bin;
  - the whine follows the speed and grows with the load;
  - an idle induction front motor is 77 dB down;
  - SiC is higher and quieter than IGBT;
  - a 20 s drive cycle costs 6–8% of real time.

### Racing energy (build 196)

- **Step 3.5c of the hybrid plan** (decision 15's second half).
- **A racing class's energy limits.** The HYBRID TUNE gains two fields, saved with the build:
  - **DEPLOY LIMIT:** the most MJ a lap the motors may take from the pack.
  - **HARVEST LIMIT:** the most MJ a lap braking may put back. Past it the motor stops regenerating and the friction
    brakes take the rest.
  - The lap's charge balance (`hybridLap`) holds both, wherever the lap is used: the TRACK tab, the race, the racing line.
- **A plug-in in a race** (`src/js/hybrid-race.js`, new). It starts on a full pack (the charge window's HIGH) and spends
  its own charge on top of what braking returns, down to the charge it then sustains (the TARGET):
  - a second pace grid of depleting laps (the motors free of the balance, to the deploy limit);
  - the car runs at a share of them, the pace and the fuel straight between the two grids;
  - the share is chosen so the charge lasts the distance, and chosen again at every crossing of the line;
  - qualifying is a hot lap on a full pack.
- **The Porsche 918 Spyder on the technical circuit:**
  - 5 laps spend the charge flat out;
  - 30 laps spread it at a 35% share and finish with 20 kJ of 18,360 left, 3.0 s ahead of the same car not plugged in;
  - a 0.6 MJ deploy limit costs 0.23 s a lap, a 0.5 MJ harvest limit 0.27 s.
- The RACE tab's telemetry shows a plug-in's PACK and PLUG-IN DEPLOY share. `tests/test113.mjs`.
- **Fixed: a hybrid flat out on the LIVE bench wore its engine out** (reported on the BMW 330e: AUTO, AUTO THERMAL,
  over 50% pedal).
  - The hybrid's pedal asks for the engine's and the motor's torque, so from about half pedal the engine runs at full load.
  - All five hybrid engine presets had the stock radiator and no oil cooler. At full load the oil settled at 139-150 C,
    past the 132 C damage threshold.
  - They now have a large radiator and an oil cooler, as the game's performance presets do (the real engines all have
    one). Flat out, the oil holds at 118-129 C.
  - A power-split's or series hybrid's controller held the engine on its redline at full demand, which wears it as
    OVER-REV. It now keeps the engine at most 97% of the redline.
  - The base game's thermal model is unchanged.
  - `tests/test107.mjs` runs every hybrid preset flat out for five minutes.
- **Fixed: an electric car's power drifted down at a steady partial pedal on the LIVE bench** (reported on the Tesla
  Model Y: 60% pedal, 40% brake, about 0.1 hp a second).
  - The pedal was a share of the most torque the drive could give at that moment. As the pack drained, its voltage fell,
    and at high speed that maximum falls with it, so the same pedal asked for less.
  - The pedal is now a torque request: a share of what the drive gives at this speed at its best (a full pack, a cool
    motor, undamaged). The controller draws whatever current that takes.
  - On the Model Y the power now holds at 330.9 hp from 87% to 73% charge, the current rising from 733 to 764 A. It holds
    down to about 10%, where the pack's own power limit takes over.
  - A full pedal still asks for everything the drive has now, so the full-load figures are unchanged.
  - `tests/test97.mjs` checks both.
- **An electric car's low charge and limp mode, and what the LIVE panel says of them.**
  - Below 15% charge the battery management cuts the power it allows, steeply: to 73% of what the cells give at 10%,
    46% at 5%, 30% at 2%.
  - Below 2% the car limps on a tenth of the pack's rated power (38 kW on the Model Y), until the pack is empty.
  - The cut applies on the LIVE bench, the dyno and in a race. The 0-100, the lap and the WLTP cycle run at a fixed
    charge, so their figures are unchanged.
  - On the Model Y at 60% pedal and 40% brake: 331 hp at 20%, 267 hp at 10%, 107 hp at 5%, a steady 48 hp limping.
  - Two new LIVE tiles for an electric car, hidden for an engine:
    - **PACK CURRENT** (A).
    - **POWER LIMIT**: what holds the power under the pedal's request (NONE, BATTERY, THERMAL, LOW SOC or LIMP) and how
      much of the request is delivered.
  - The status line says LOW CHARGE with the battery management's cut, and LIMP MODE with the power it holds to.
- **The wiki covers electric cars and hybrids.** A new section, **Electric & hybrid**, has seven pages. Each has the
  usual three levels (real life, in the game, the physics), a moving picture, and Greek:
  - **The electric drive:** the battery, inverter and motor, the LIVE bench's tiles and limits, low charge and limp mode.
  - **The motor:** every MOTOR field (type, rotor, stack, poles, turns, magnets, retention, cooling, max speed).
  - **More motors:** REAR MOTORS, FRONT MOTOR and its fields, FRONT REDUCTION.
  - **The inverter:** SWITCHES and CURRENT RATING.
  - **The battery:** every chemistry, CELLS IN SERIES, CAPACITY and TECHNOLOGY YEAR.
  - **Hybrids:** P2, power-split and series, ASSIST, PLUG-IN, and the LIVE bench's drive modes and views.
  - **The hybrid tune:** every field, including the deploy and harvest limits and the assist map.

### A front axle motor, and the Porsche 918 Spyder (build 195)

- **Step 3.5b of the plan** (3.5 split again: race energy limits are 3.5c). A hybrid can now carry the electric car's
  **FRONT MOTOR**: it drives the front wheels through its own fixed reduction, outside the gearbox (**FRONT REDUCTION**,
  or matched so its top speed falls at the car's), and is declutched past its top speed; the car is all-wheel drive
  and its drivetrain locked, as an electric car with a front motor is. Its force at the wheels is added to the
  gearbox's in the 0-100, the top speed and the lap (`frontForce` on the powertrain); it shares the pack with the main
  motor in proportion to their peak powers, and the lap's charge balance counts what it draws where the car is flat
  out (it does not regenerate in the model: braking is the main motor's).
- **The Porsche 918 Spyder (2013)**: the 4.6 V8 (552 hp as built, 608 PS published), a 115 kW motor before the
  seven-speed PDK, a 95 kW front motor, a 6.8 kWh plug-in pack; 1674 kg. With the engine matched to its 447 kW: 0-100
  km/h 2.39 s against Porsche's 2.6, 0-200 7.35 s against 7.2, 338 km/h against 345. The model's hybrid cells give
  141 kW from 6.8 kWh, the real pack ~230 kW; neither motor's torque nor the front reduction is published.

### The plug-in hybrid (build 194)

- **Step 3.5a of the plan** (decision 13's second half). **PLUG-IN** on any hybrid: the pack starts at the charge
  window's HIGH and is driven down to its LOW before the hybrid sustains it.
- WLTP the regulation's way for a plug-in (UN R154 / EU 2017/1151): the cycle driven again and again from a full pack
  until the pack reaches the charge it sustains, with no warm-up running of the engine (a plug-in drives away on its
  pack; the engine starts cold when it is asked for); the **all-electric range** (where the engine first starts), the
  depleting cycles' fuel and electricity (at the socket, over a 90% charger), and the **weighted** figure, each
  depleting cycle by the EU utility factor's step over it and the sustaining test by what is left. While it depletes
  the energy manager prices the pack's energy at 2% of a charge-sustaining hybrid's. The VEHICLE tab gives the weighted
  L/100 km and CO2, the electric range, kWh/100 km and the sustaining figure.
- On the LIVE bench, AUTO drives a plug-in electric while it has charge to spare (up to all the motor and pack give).
- The CHARGE TARGET can now go down to 10% (a plug-in sustains near the bottom of its pack).
- **The BMW 330e (2020)**: B48 2.0 turbo (193 hp as built, 184 PS published) with an 80 kW / 265 Nm P2 motor in its
  eight-speed automatic and a 12 kWh pack (charge window 12-95%, sustained at 15%). WLTP electric range 55 km against
  BMW's 59-66, weighted 1.71 L/100 km against 1.6-1.9, 15.6 kWh/100 km; 0-100 km/h 5.80 s with the engine matched
  against 5.9 (XtraBoost), 230 km/h governed.

### The series hybrid (build 193)

- **Step 3.4 of the plan.** HYBRID gets its third layout, **SERIES** (`src/js/series.js`): the engine turns a generator
  on its crank and nothing else; the traction motor alone drives the wheels through one reduction, as an electric
  car's. The engine's speed is free of the road's: the energy manager, the lap's fuel and the bench hold it on its best
  line, and every kilowatt reaches the wheels through both machines' losses. The generator is built from the traction
  motor's design for 110% of the engine's peak torque and 105% of its peak power. It shares the power-split's code:
  `hybGear` says how the engine reaches the shaft (a planetary's split, or a generator taking it all).
- The LIVE bench runs it (MANUAL holds the engine at ENGINE SPEED whatever the shaft does); the power-flow diagram has
  its own layout (engine, generator, bus, motor, brake, pack); the lever is a power-split's only; the gear window and
  the VEHICLE tab say SINGLE-SPEED (SERIES).
- **The Nissan Qashqai e-POWER (2022)**: KR15DDT 1.5 turbo three (153 hp as built, 158 PS published), a 140 kW / 330 Nm
  motor, 2.1 kWh, 1612 kg, Cd 0.32, its reduction matched (8.3:1; Nissan does not publish it). 0-100 km/h 7.38 s
  against 7.9 (the motor sets a series car's flat-out pace: the engine and pack out-give it), 170 km/h governed. WLTP
  6.16 L/100 km against Nissan's 5.3: the model's KR15 burns 254 g/kWh at its best (the engine model's efficiency gap,
  the Prius's too); the engine off 56% of the cycle; the same engine through a six-speed gearbox 7.54.

### The hybrid tune (build 192)

- **Step 3.6c of the plan.** A **HYBRID TUNE** section on the ENGINE tab for any hybrid, saved with the build and read
  by the 0-100, the lap, the race, the WLTP cycle and the LIVE bench:
  - **ASSIST** (was DEPLOY): FULL, ECO (TORQUE FILL), ABOVE or BELOW an **ASSIST RPM**; a power-split is FULL;
  - the **ASSIST MAP**: the share of the motor's help over shaft speed (0-100% of its top) and pedal (25-100%),
    clicked down in 25% steps; flat out reads its 100% row;
  - **REGENERATION** OFF / LOW / HIGH; **LOAD-POINT SHIFTING** on or off;
  - **EV UP TO** (km/h) and **EV POWER** (kW): how far the energy manager drives on the motor alone;
  - the **CHARGE** window: LOW (the engine starts), TARGET (held), HIGH (no more charge taken).
- Untouched, the tune is the controller of builds 186-191: every earlier hybrid figure is unchanged.
- A tune that cannot sustain the charge over the WLTP cycle has its fuel **charge-corrected** as the regulation
  corrects such a hybrid (the energy borrowed, priced at the engine's best BSFC through a 90% electrical path), and
  the VEHICLE tab says so.
- `tests/test109.mjs` on the Ioniq: ABOVE 4500 rpm 7.75 -> 8.09 s to 100; the map at 50% halves the help (8.61 s);
  REGENERATION OFF takes nothing back and the lap has nothing to deploy; EV UP TO 30 km/h 5.05 -> 5.37 L/100 km;
  LOAD-POINT SHIFTING OFF can no longer sustain the charge (5.31 L/100 km charge-corrected); on the bench it stops
  the engine charging; a 75% target is held.

### How the controller thinks: the lever and the BSFC map (build 191)

- **Step 3.6b of the plan.** The hybrid panel's VIEW selector adds two views beside the power flow
  (`src/js/hybrid-views.js`):
  - **LEVER** (power-split only): Toyota's nomograph of the planetary, three bars for MG1 (sun), the engine (carrier,
    1/(1+rho) of the way along) and the ring (MG2's speed over 65:17), their speeds on one straight line, with the
    engine's torque, MG1's reaction and MG2's drawn as arrows. With the engine stopped the line passes through zero
    and MG1 runs backwards.
  - **BSFC MAP**: the engine's fuel per kWh over speed and torque, off its own map, with its full-load curve, its best
    line, its best point, and the point the controller holds it at with a trail of the last few seconds.
- `tests/test108.mjs`: the lever's speeds lie on Willis's line in every mode; the map's best is the best line's, no
  cell beats it, nothing past full load; on the Ioniq at a light pedal CHARGE moves the engine from 318 to 253 g/kWh
  (load-point shifting, made visible).

### The hybrid on the LIVE bench (build 190)

- **Step 3.6a of the plan** (decisions 16-19, chosen in a brainstorm on the hybrid's UI). A hybrid's motor, pack and
  controller now run with its engine on the LIVE bench, second by second (`src/js/hybrid-bench.js`): a P2's motor on
  the dyno's shaft with the engine's clutch (the engine stops and the clutch opens in electric drive), a power-split's
  eCVT with MG1 setting the engine's speed and the brake on MG2's shaft. The engine is the bench's own engine at the
  throttle the controller gives it; THROTTLE is the driver's pedal. The charge drains and refills through the pack's
  model, the motor and pack heat.
- A **HYBRID** panel beside the live readouts, for a hybrid only: a **power-flow diagram** (engine, clutch or
  planetary, motor or MG1 and MG2, the 600 V bus, the pack and the brake; each path as wide as its power, orange the
  engine driving, blue the pack, green regeneration, purple the engine charging), a **battery gauge** (the charge in
  its 35-85% window, the pack's power and temperature), and **DRIVE MODE**: AUTO (charge-sustaining towards 60%), EV,
  HOLD, CHARGE, SPORT, ENGINE ONLY (the pack does nothing) and MANUAL (MOTOR COMMAND from -100% regenerating to +100%
  helping, and a power-split's ENGINE SPEED). BATTERY CHARGE sets the charge. The status line says when the engine
  is off; the engine's sound stops with it.
- `tests/test107.mjs` drives the Ioniq Hybrid and the Prius through every mode: ENGINE ONLY leaves the pack alone,
  EV stops the engine (MG1 spinning backwards on the Prius) and starts it again at 35%, CHARGE and AUTO move the
  charge the right way, the planetary obeys Willis's equation, no more leaves the shaft than the engine and pack put in.

### The power-split hybrid (build 189)

- **Step 3.3 of the plan.** HYBRID gets a second layout, **POWER-SPLIT (eCVT)** (`src/js/power-split.js`): Toyota's
  planetary, the engine on the carrier, MG1 on the sun, the ring to the wheels where MG2 drives through one reduction.
  The planetary's laws (Willis's speeds, the ring's 1/(1+rho) of the engine's torque, MG1 holding the rest) and each
  machine's losses on the electrical path are derived; the rules are named: the P610's gears (30/78, MG2 65:17), a
  600 V boost converter, MG1 built from MG2's design for 110% of the engine's peak reaction torque and 31% of its
  peak power. No clutch and no gearbox: the vehicle sees one reduction from MG2, as an electric car does; at full
  throttle the engine runs at the speed that gives the most at the wheels within MG1's torque, speed and power.
- On the cycle the energy manager drives MG2 alone or puts the engine on its best line (the speed that burns least
  for each power) with MG1 and MG2 carrying the difference, and can charge standing still. The lap and the race burn
  fuel on that line for the engine's share. **NiMH (HYBRID CELLS)** join the chemistries.
- A hybrid's warm-up: both validation cars recover exhaust heat into the coolant until it is warm (Toyota's EHR,
  Hyundai's EHRS): 15% of the fuel's energy more to the coolant while it is under 50 C. The Ioniq Hybrid's WLTP moves
  from 5.23 to 5.05 L/100 km (Hyundai 4.4-5.2).
- **The Toyota Prius (2016)**: 2ZR-FXE, 53 kW / 163 Nm MG2, 1.31 kWh NiMH, 10.84:1, 1375 kg, Cd 0.24. Its engine
  matched to the published 72 kW: 83 kW together (Toyota 90), 0-100 km/h 11.18 s (10.6), 180 km/h. WLTP 5.12 L/100 km
  as built; 4.44 at the real engine's 40% peak efficiency against Toyota's 4.14 (68.3 mpg); the engine off 57% of
  the cycle; the same engine through a gearbox 6.42. TURNS PER PHASE now goes to 120 (a 600 V machine's winding).

### A hybrid's energy manager, and the Atkinson cam (build 188)

- **Step 3.2b of the plan.** A charge-sustaining hybrid on the WLTP cycle (`hybridCycle` in `src/js/fuel-cycle.js`):
  each second the equivalent-consumption minimisation (ECMS) every production controller is a version of, choosing
  electric only (engine off, clutch open), the engine in a gear with the motor helping or charging (load-point
  shifting over five splits), or regeneration within the motor's and the pack's limits. The pack's energy is priced
  at the one equivalence factor that leaves it where it started (a bracketed secant over whole cycles), so the
  controller's only parameter comes from the cycle. Rules: the engine runs until its coolant reaches 50 C, then stops
  at a standstill; the pack stays between 35% and 85%; the 12 V load comes from the pack.
- **The Hyundai Ioniq Hybrid**: 5.23 L/100 km, 124 g/km, against Hyundai's WLTP 4.4-5.2; the same car without its
  hybrid 6.66 (27% more); the engine off 53% of the cycle; the factor comes out at 268 g/kWh. ~1.2 s, so the VEHICLE
  tab draws first and fills the line in.
- **ATKINSON (LATE IVC)** cam: the intake held ~75 degrees past BDC, its phaser limited to 15 degrees of advance so it
  still closes 60 degrees late flat out. The breathing and cycle models take it from the closing angle: part-load
  BSFC 314 -> 310 g/kWh on the Kappa. It does **not** reproduce the Kappa's 105 PS (the model gives 126 hp: its intake
  ram rewards a late closing at high rpm) or its ~40% peak efficiency (the model's best is 249 g/kWh, ~34%: no cooled
  EGR). That gap, not the energy manager, is why the Ioniq lands at the top of Hyundai's range; the Ioniq preset keeps
  the stock cam with its power matched.
- `tests/test105.mjs` (new).

### An engine's fuel over the WLTP cycle (build 187)

- **Step 3.2a of the plan.** `src/js/fuel-cycle.js` (new): the WLTC class 3b trace driven second by second with an
  engine, as the electric cars' is. Each second in the gear that burns least (economy shifting: the engine 15% over
  idle and the torque with 10% in hand), the fuel read off the engine's own steady-state map (`steadyBSFC`) between 18
  speeds and 12 loads, the Willans line below its lightest load; idling at a stop, injectors cut on the overrun.
- **The cold start is derived**: the model's friction knows the oil's temperature, so the engine and its fluids warm
  from 23 C on 30% of the fuel's energy until the thermostat opens (~850 s on the cycle), and each second reads maps
  taken at its temperature. It costs the GR Yaris 10.9% against a hot start.
- **Against WLTP** (`tests/test104.mjs`), nothing fitted: GR Yaris 7.85 L/100 km (8.2), Civic Type R FK8 8.24
  (8.2-8.8), RS3 8V 9.30 (8.3-8.5), McLaren 720S 10.63 (12.2): 8.8% RMS.
- The VEHICLE tab gives an engine its WLTP L/100 km and CO2 (an electric car keeps its Wh/km).

### The parallel (P2) hybrid (build 186)

- **Step 3.1 of the hybrid plan; decisions 12-15** (recorded in `plans/hybrid-electric/`: a HYBRID field on every
  engine, charge-sustaining first, the Ioniq, Prius, 330e/Cayenne E-Hybrid and 918 to check against, hybrids racing
  on fuel). `src/js/hybrid.js` (new).
- **HYBRID** on the ENGINE tab: NONE is the engine exactly as it was; PARALLEL (P2) adds a motor on the gearbox's input
  shaft and a pack, designed in the electric drive's MOTOR / INVERTER / BATTERY fields (starting from an Ioniq-sized
  200 x 40 mm, 12-pole motor and a 1.56 kWh pack). New **Li-ION (HYBRID CELLS)** chemistry: ~25C, little energy.
- **The HYBRID powertrain**: the motor's torque added to the engine's at every engine speed (cut to the pack's power),
  its regeneration added to the engine's overrun, its motor and pack added to the mass. Over a lap it is
  charge-sustaining: the engine does everything it can, the motor fills only what the engine cannot, and the deploy is
  cut until the pack gives no more than braking returns. The race burns fuel for the engine's share of the power.
- **DEPLOY**: FULL, or ECO, an efficiency-first calibration where the motor only fills the engine's curve up to its
  peak torque.
- **The Hyundai Ioniq Hybrid (2016)** as a factory engine and car: 1.6 GDi + 32 kW / 170 Nm P2 + 1.56 kWh, ECO. Its
  engine matched to its published 105 PS (the model has no Atkinson cam yet and makes 115 hp), it runs 0-60 mph in
  9.72 s, the quarter mile in 17.41 s at 81.1 mph against MotorWeek's measured 9.6 / 17.4 / 81, and 0-100 in 10.27 s
  against Hyundai's 10.8. On FULL the same hardware would do 7.70 s: the real car's controller does not use it.
- `tests/test103.mjs` (new).

The model currently reaches its accuracy partly through lumped coefficients that were tuned until
the outputs matched reality (`CAM{peakShift, ampMul, scav}`, `EXHAUST{topGain, lowLoss}`,
`TURBO{spool, choke, k, flow}`, `IMEP_K`, `DIFF_ASYM0`, `KVCAP`). v1.0 replaces them with quantities
derived from geometry and physical law, component by component, and accepts whatever accuracy that
produces rather than tuning toward a target.

Planned order: valvetrain and port flow → tyre → turbo maps → combustion cycle.

---

## [0.7] — 2026-10

The electric release (`plans/hybrid-electric/`, decision 4): battery-electric cars in the same game as the engines,
through the same vehicle, lap and race code, with every combustion number unchanged (`tools/fingerprint.mjs`).

- **The source split and the powertrain interface** (builds 176-177): `src/` joined into the one `index.html`, and the
  0-100, the lap, the race and the gear window reading whatever drives the wheels through `powertrain()`.
- **The electric drive** (178-179): a permanent-magnet motor, IGBT or SiC inverter and a battery of four chemistries
  by year, derived from what they are built of and checked against the measured Model 3 motor and the 2012 Leaf;
  ELECTRIC in the engine-type list, with MOTOR / INVERTER / BATTERY, a bench, a dyno and saves.
- **On the road** (180): one reduction, regenerative braking, motor and pack heat over a lap.
- **In a race** (181): the pack's energy instead of fuel, no charging mid-race, an energy manager, OUT OF CHARGE.
- **The induction motor** (182), checked against the Tesla Model S 60's published geometry.
- **The three Teslas** (183): more than one motor per car, power cells, the Model 3 RWD, Model Y Long Range and
  Model S Plaid against their published 0-100 and top speeds.
- **Consumption over the WLTP cycle** (184): the three Teslas within 5% of their homologated Wh/km.
- It also carries the v1.0 conversions made since 0.6 (below the electric builds).

### Consumption over the WLTP cycle (build 184)

- **Step 2.5c of the electric plan.** `src/js/electric-cycle.js` (new) drives the WLTC class 3b cycle (1800 s, 23.27 km,
  to 131.3 km/h; the UNECE GTR 15 table as the JRC extracted it, checked against its checksum) second by second
  through the electric drive: the force the trace asks for, the motor's torque and losses through the reduction,
  regeneration where the motor and pack can take it back, the cells' own loss. Rules, not fits: the test mass (+100
  kg), a 250 W 12 V load with the climate off, 85% from the socket to the cells.
- **Against the WLTP figures** (`tests/test102.mjs`): from the pack 119.5 / 141.3 / 166.3 Wh/km for the Model 3 RWD,
  Model Y Long Range and Model S Plaid against the vehicle-side 117 / 138 / 158; at the socket 141 / 166 / 196
  against the rated 142 / 169 / 187. Nothing was set from a consumption figure.
- The VEHICLE tab shows the cycle's Wh/km, at the socket, what regeneration takes back, and the range.
- **Fix:** a drive held to its pack's power is flat on top; its scorecard's peak-power speed is now where that plateau
  starts, not whichever point of it rounding favoured (test97's MAX POWER check failed one run in two on it).

### The three Teslas (build 183)

- **Step 2.5b of the electric plan; decision 10.** The Model 3 RWD (2021, LFP), the Model Y Long Range (2022, a magnet
  motor at the rear and an induction motor at the front) and the Model S Plaid (2021, three carbon-sleeved magnet
  motors) as factory engines and cars, in their own tables (`src/js/electric-presets.js`) joined to the combustion
  ones only in the pickers and the race, so the suite's combustion sweeps are untouched.
- **More than one motor.** MORE MOTORS on the ENGINE tab: REAR MOTORS 1 or 2 (one per wheel) and a FRONT MOTOR (magnet
  or induction, its own size, turns and current). The drive's torques add; the controller splits the torque asked to
  lose the least (at a cruise the induction front motor carries nothing: no field, no drag); one lumped thermal network.
  A front motor makes the car all-wheel drive, and taking it off gives the drivetrain back.
- **NCA (POWER CELLS)**, a chemistry built for current: 10C against 6C, less energy per kg. The Plaid's 110s72p pack of
  18650s sustains ~2300 A.
- **Matched on the hardware**: mass, drag, area, tyres, the owner's manuals' reductions (9.03, and 7.56 on all three of
  the Plaid's units), the pack, and each motor's published torque or power (the Model 3's 420 Nm; the Model Y's 326 Nm
  rear and the front unit's 219 Nm, which with 137 kW at 6380 rpm on 320 V sizes it; the Plaid's 295 kW a motor).
- **Derived and checked** (`tests/test101.mjs`): 0-100 6.18 s for the Model 3 RWD against 6.1; the Model Y's 0-60 mph
  less the one-foot rollout 4.06 s against the 4.3 s its hardware does unlocked (the stock 4.8 s is a software limit
  on launch torque); the Plaid 2.52 s without rollout against 2.52-2.56 s measured, 2.29 s with it against Tesla's
  2.1; all three reach their governed top speeds. The acceleration run reports 0-60 mph and the rollout time.

### The induction motor (build 182)

- **Step 2.5a of the electric plan.** MOTOR TYPE on the ENGINE tab: PERMANENT MAGNET or INDUCTION (COPPER CAGE). The
  induction motor has no magnets (their grade and retention are disabled): the stator's own current magnetises the
  rotor and the torque current induces the cage's. From the build, as the magnet motor is: the flux from a design
  air-gap flux density (0.8 T) bought with magnetising current, the cage's resistance from its bars and end rings,
  the leakage drop that raises the voltage at full current, field weakening to ~3x the knee (breakdown torque).
- **What it trades.** Less torque per amp and a lower best efficiency (95.8% against 96.9% for a magnet motor of the
  same size and current); the cage's slip loss heats the rotor, which sheds it only across the air gap; and at no
  torque there is no field, so no iron loss and no drag (164 W coasting at 8000 rpm against 2 kW): why a secondary
  axle carries one. Its cost is about a magnet motor's: the copper cage costs what the NdFeB it replaces does.
- **Checked against the Tesla Model S 60's rear motor**, built from its published geometry (4 poles, 60 slots, 74 bars,
  156.8 mm bore, 152 mm stack, 0.5 mm gap) with its turns taken from its measured 4.35 mOhm phase resistance: 430 Nm
  at 1060 A, 259 kW against the published 225, a knee at 5700 rpm (~5000 implied), and 90.9% copper-only efficiency at
  225 kW against the finite-element 93.4%. `tests/test100.mjs` (new). Saves carry the motor type; an old save is a
  magnet motor.

### The electric car in a race (build 181)

- **Step 2.4 of the electric plan** (`plans/hybrid-electric/`). An electric car enters a race beside engines (decision
  8); `src/js/electric-race.js` (new) holds what its race does differently.
- **Energy in the tank's place.** The store is the pack's usable energy: charged to 95%, the battery management holding
  back the last 5%, counted in kWh. It weighs the same full or empty, so the pace grid's second axis is not the tank's
  mass but the battery power the car runs at: full, 65% and 30% of what the rated curve draws at its peak, each a lap
  solved through the same solver with the torque curve cut to that power.
- **Every point priced in kWh.** The shaft power, the motor's and the inverter's losses and the cells' own (I²R, about
  12% flat out), less what regeneration takes back braking. At full power the race's lap is the TRACK tab's to 0.05 s.
- **No charging mid-race.** An electric car stops only for tyres. Its energy manager plans the most power that lasts the
  distance with 3% in hand, chooses again at every crossing of the line for the laps that are left, and learns what the
  car actually spends against the prediction (laps the battery management cut are no lesson). A car that empties its
  pack retires: **OUT OF CHARGE**.
- **Heat lap to lap.** The pack and the motor are carried through the race; the battery management cuts the power as
  the pack's charge falls and as it heats past 50 °C, the controller as the winding and the magnets heat. A road car's
  pack runs into its temperature before its energy: 30 laps of the technical circuit on the default 75 kWh car, the
  pack reaches 50 °C by lap 10 and is held at 57 °C, the laps slip from 75 s to 80 s, and 12 of 67.5 kWh are left.
- **The RACE tab and the race report** show ENERGY in kWh, the pack and motor temperatures, and kWh in the results, with
  litres for the engines beside it; the pit-lane line leaves out the fuel for a car that takes none.
- `tests/test99.mjs` (new): the model, a short race, a race only the manager finishes (flat out the car runs out after
  18 of 24 laps), one no power lasts, and the heat over 30 laps. Combustion fingerprint identical to build 177.

### The electric car on the road (build 180)

- **Step 2.3 of the electric plan** (`plans/hybrid-electric/`). The electric drive runs the 0-100, the top speed and the
  lap through the same solvers as an engine; `src/js/electric-car.js` (new) holds what an electric car does differently.
- **One reduction.** No gearbox, no shifts, no clutch, no launch speed. The reduction is matched so the motor's top speed
  falls where drag meets the drive's peak power (as an engine's final drive is matched to its power peak), GEARING
  biases it, a hand-set one is kept (4-14:1); a reduction and differential lose 3% (5% AWD). The VEHICLE tab hides the
  gearbox type, speeds and spacing and shows the reduction and the regeneration in their place.
- **Regeneration.** Lifting off, the motor brakes the car as a generator through the lap's engine-braking path (builds
  149-150): on the driven axle, never past the tyres, the lower of the motor's torque and what the pack takes back
  (new per chemistry: NCA ~1C, LFP 1.5C, hybrid NiMH 5C, lead-acid 0.3C). On the technical circuit it takes the hottest
  rotor from 620 to 588 C and 0.23 kWh back; the lap is no slower.
- **Heat over a lap.** The winding, rotor and a lumped pack (cells' heat capacity, a cooling plate to 30 C coolant, the
  battery management cutting from 50 C to nothing at 60 C) are walked round a preparation lap and the timed one, the
  controller cutting the current as they heat; the cut is the drive's share, and the lap is solved again (the turbo's
  boostShare). Where the car is on power the driver asks for full torque, so a lap slowed by the heat cannot read as a
  cool one and the solve settles. A timed lap starts on a pre-conditioned pack. Round the Nordschleife the default drive
  holds its pack at 56 C and is cut back over 47% of the lap: 8:03 against 7:47 with the heat ignored; air-cooled, the
  winding limits it to 9:23. The TRACK tab shows MOTOR, BATTERY and ENERGY.
- An electric car still does not race (the race spends fuel; energy is 2.4): the RACE tab and a garage entry say so.
- **Tests:** `tests/test98.mjs` (new) for the driveline, the 0-100 against its bounds, GEARING, regeneration, heat by
  cooling and the panels; `test97` now expects the car to drive. Greek for the 13 new words on the VEHICLE and TRACK tabs.
- Combustion unchanged: `tools/fingerprint.mjs` identical to build 177 in all 2494 values (an engine's lap result
  carries no new field).

### ELECTRIC on the ENGINE tab, the bench and the dyno (build 179)

- **Step 2.2 of the electric plan** (`plans/hybrid-electric/`). ELECTRIC (BATTERY) is a fifth engine type (decision 6):
  choosing it swaps the combustion sections for MOTOR, INVERTER and BATTERY, 14 fields that each act through the
  physics of build 178. `src/js/electric-ui.js` (new) builds the drive, rates it, runs it on the bench and the dyno.
- **The scorecard, in a motor's terms**: peak and continuous power (the most the cooling holds for good at 1.5x the
  knee), how long the peak lasts before the winding reaches 150 C, the knee, the best efficiency, kW per kg of motor.
  The grade weighs power density, the constant-power range, efficiency, continuous over peak and the peak's hold;
  tailpipe emissions are nil and not scored. The cost is the motor and inverter's plus the pack's.
- **The bench**: the throttle asks for a share of the torque the drive can give at that speed, cut to what the pack
  supplies; the pack sags and drains; the motor heats through its winding, core and rotor; the controller derates the
  current from 150 C in the winding (none at 180) and over the magnets' last 20 C; magnets past their grade's limit
  and a winding past 200 C are damaged for good. The dyno brake is the engine's law, stepped finely enough for a
  rotor's small inertia. PEAK TORQUE, MAX POWER and ECO find the drive's own points.
- **The dyno**: torque, power and the drive's efficiency at the pack's charge and the magnets' heat right now, the knee
  marked, the winding and magnet temperatures; the result table in kW, hp, Nm and efficiency. No cutaway (decision 7):
  the LIVE view is the bench's instruments and the motor end-on. The engine's sound is muted (a motor's is step 4) and
  the printable report says it comes later.
- **The car waits for 2.3**: `powertrain()` is electric for an electric build and carries the motor and pack's mass
  into the car, but is not ready to drive; VEHICLE, TRACK, RACE and the GEAR RATIOS window say so rather than run a
  motor through a combustion gearbox.
- **Saves** carry the powertrain type (decision 5); a save without one is combustion. Chemistries are offered by the
  technology year (NiMH from 1996, LFP 2005, NCA 2008). New words are English for now (decision 11), except what every
  player sees (the ELECTRIC choice, the build message); test87 holds the 64 electric-only words as a budget that may
  only come down, as it holds the guide's, and every other word to the full rule.
- **Tests**: `tests/test97.mjs` (new): the sections swap both ways; the scorecard, cost and mass are the motor's and
  pack's; the bench settles (no swing), drains and heats, and held at peak torque reaches the controller's 150 C and is
  cut back; the dyno's torque is flat to the knee and falls with a drained pack and hot magnets; the operating points;
  the car refuses with its reason; saves, share links and old saves; chemistry by year; petrol after a round trip is
  the same engine with its tiles and controls back; Greek keeps the motor's tiles; no tab throws.
- Combustion unchanged: `tools/fingerprint.mjs` identical to build 177 in all 2494 values.

### The electric drive's physics (build 178)

- **Step 2.1 of the electric plan** (`plans/hybrid-electric/`). `src/js/electric.js` (new): the motor, its inverter
  and the battery, derived from what they are built of. Nothing calls it yet; the ENGINE tab, the dyno and
  `powertrain()` take it up in 2.2, so nothing a player sees changes.
- **The motor** (permanent magnet): torque T = 3/2 p psi I from the rotor's diameter and stack, the poles, the turns
  and the magnets, losing torque per amp to saturation as the electric loading rises; the knee where the back-EMF meets
  the inverter's voltage, then constant power over a field-weakening range of 4x; the top speed the lowest of the
  design speed, the rotor's surface speed (iron bridges ~150 m/s, a carbon sleeve ~220) and the inverter's frequency.
  Losses: copper I²R from the slot copper (rising 0.393%/K), iron by Steinmetz on the lamination thickness, friction
  and windage, and the inverter's conduction and switching (silicon IGBT or SiC). Heat: winding, core and rotor
  nodes and the coolant (air, water jacket, oil spray, direct slot cooling); a point the cooling cannot hold runs away
  and is reported so.
- **Three constants are measured, all on one motor**: the Tesla Model 3 rear motor as taken apart by MotorXP (2020):
  the air gap's flux over the magnets' remanence (0.85, from its 42 V/krpm back-EMF), the torque lost to saturation
  (8.5% at its 430 Nm, 953 A) and the voltage drop at full current (1.29). Everything else is geometry, a datasheet
  figure or a textbook rule, named where it is used.
- **The battery**: cells in series and parallel, four chemistries (lead-acid, NiMH, LFP, NCA/NMC), open-circuit
  voltage by charge, internal resistance, the discharge rate and cut-off, mass and cost. Technology follows the year
  (decision 9): specific energy and pack price between anchor years (lithium ~$1100/kWh in 2010, ~$160 in 2019), each
  chemistry available from when it reached cars.
- **Checked against what set nothing** (`tests/test96.mjs`, new): the Model 3's phase resistance from the slot copper
  (3.08 mOhm against a measured 4.75: the leads and real slot shape are not modelled, a known gap); the 2012 Leaf
  from ORNL's geometry alone, turned to Nissan's 2730 rpm knee on 375 V: 307 Nm (280), 87 kW (80), 80 kW held at
  7000 rpm with the winding settling at 110 C (ORNL ~135), 97.0% peak at 6750 rpm (ORNL >97% at 5000-9000); the
  Model 3 Long Range pack 353 V / 228 Ah (350 / 230), the LFP RWD pack 347 V (340). Every field acts through its
  mechanism and costs something.
- Combustion unchanged: `tools/fingerprint.mjs` identical to build 177 in all 2494 values.

### The powertrain interface; every number unchanged (build 177)

- **Step 1 of the electric plan** (`plans/hybrid-electric/`). The 0-100 run, the lap, the race and the GEAR RATIOS
  window reached into the engine wherever they needed something: its redline and idle, its rating, its inertia and
  mass, the torque curve and the rpm × boost grid, a turbo's shaft, a block of overrun torque built inline in the
  lap, and the race's BSFC map and idle flow. Each of those now goes through `powertrain()` (`src/js/powertrain.js`),
  and the combustion engine is its one implementation. An electric drive (step 2) is a second object with the same
  members, not a thread through every simulator.
- **Moved, not rewritten.** Each member is the expression its callers used to write, moved unchanged; the overrun
  table and the race's fuel-rate model moved whole. Members read the engine when called, so a rebuilt engine, or a
  test that swaps `buildTorqueCurve` or `buildTorqueGrid`, is seen exactly as before.
- **Bit-identical, and shown to be:** `tools/fingerprint.mjs` (new) records the full 0-100 / top-speed result of all
  42 real cars and 15 archetypes, a SHA-256 of every real car's whole solved lap of the technical circuit (flying and
  from rest), six cars round Spa, four race models and a seeded three-lap race. Build 176 and this build compare
  identical in every value. `--compare` lists anything that moved, for any later change that claims the same.
- Still read directly, on purpose: the live-timing gauges (boost needle, rev counter), which step 2 changes where an
  electric display differs, and saving and loading builds.

### The source split into files; the page shipped unchanged (build 176)

- **Step 0 of the electric plan** (`plans/hybrid-electric/`). `index.html` had reached 1.6 MB and 16,400 lines in
  one file. Its source now lives in `src/`: `shell.html` (the page, with an `@include` line for each part), the
  styles, the in-app guide, and the script in 32 files cut along the sections already marked in it (fuels and
  engine types, valvetrain, gas dynamics, i18n, vehicle presets, tyres and brakes, engine physics, the lap
  solver, the race, sound, saves, reports, the views, the guide, controls).
- **`tools/build.mjs`** joins them back into `index.html` byte for byte: no transforms, no minifying, no
  modules (blocked from `file://`), still one classic script. The joined file is identical to build 175's apart
  from the build stamp. `--check` fails when the committed `index.html` is not exactly `src/` joined, and a file
  in `src/` that nothing includes fails the build.
- **`index.html` stays committed**, so GitHub Pages, the tests and `tools/stamp.mjs` work as before. The stamp is
  now written to `src/shell.html` too. `tests/run.mjs` refuses to run on an `index.html` out of step with `src/`,
  and a new **Check** workflow does the same on every pull request.
- No physics, no numbers, no behaviour changed: the freeze on changes that move a number holds until the
  powertrain interface (step 1) merges.

### The plan for electric, then hybrids (build 175)

- **No app change.** A plan in `plans/hybrid-electric/`: electric and hybrid cars go into this simulator as
  powertrain types beside petrol, diesel, 2-stroke and rotary, not into a fork. Most of the simulator (vehicle,
  tyres, brakes, aero, the lap and the race) does not care what drives the wheels, and a hybrid needs the
  combustion model anyway.
- **Build order:** split the source (step 0), a powertrain interface with bit-identical results (step 1), battery
  electric (step 2, as v0.7), hybrids after electric is validated (step 3), electric sound (step 4).
- **The motor designer** (`motor-design.md`): the fields an electric drive needs so that choices change the
  result (rotor size, poles, turns, magnets, cooling, inverter, battery, reduction), each with a cost, and the
  physics each is derived from.
- **Decided:** the split with the joined `index.html` committed; a freeze on changes that move a number from step 0
  until step 1 merges; electric as v0.7; a powertrain type in saves (old saves read as combustion); electric in the
  engine-type dropdown; a motor dyno without a cutaway; mixed race fields with no charging mid-race.

### Springs and anti-roll bars per axle (build 174)

- **FRONT SPRINGS, REAR SPRINGS, FRONT ANTI-ROLL BAR, REAR ANTI-ROLL BAR** on VEHICLE, each SOFT −2 … STIFF +2 about
  the kit, in place of ROLL BALANCE. Off STANDARD they are new parts ($400 an axle for springs, $250 for a bar) and
  the car reads *(modified)*; REFIT puts them back.
- **The roll is the car's own.** Until now each kit rolled a fixed 6 / 4 / 2.5 / 1.5 deg/g on every car. The kit is
  now a ride frequency (COMFORT 1.0 Hz, SPORT 1.25, COILOVERS 1.6, RACE 2.0; passenger cars 0.5-1.5 Hz, OptimumG),
  which gives each wheel's rate k = (m_axle/2)(2πf)² and each axle's springs a roll stiffness m_axle (2πf)² t²/4. A
  bar adds 55% of that at STANDARD, a third of the total, the one figure that brings a typical car (roll arm 0.40 m,
  track 1.55 m) to the old skidpad numbers: 6.1 / 3.9 / 2.4 / 1.5 deg/g. The body rolls by its roll moment over the
  roll axis, m g (h − z_axis), over both axles' stiffness: the tall, narrow Alto Works rolls 9.2 deg/g on COMFORT,
  a 911 GT3 2.1 on COILOVERS, and stage 1's high roll centres now roll a car less.
- **The balance from the stiffness.** The elastic part of the load transfer splits by each axle's share of the roll
  stiffness: at STANDARD m t², the weight split on equal tracks (build 157's NEUTRAL), and a wider axle is stiffer.
  A spring step is 1.3× the rate, a bar step 1.5× the bar: about 4% of the transfer, the old ROLL BALANCE step.
- In a steady corner springs and bars both just add roll stiffness, so here they do the same job; the springs also
  set the ride frequency the dampers (stage 3) will work against.
- **Effect:** laps −0.3% to +1.0% against build 173. Kei and city cars on COMFORT roll more and lose most; low,
  wide supercars roll less and gain a little. The summary shows the car's roll in deg/g; the guide's *Suspension,
  roll & camber* page explains it, in Greek too.
- Saves from before carry ROLL BALANCE: it becomes the front bar.
- Fixed from build 173: the Greek label for a MacPherson strut was half in Latin letters (ΓΟΝΑΤΟ ΜΑΚΦΕΡΣΟΝ now).
- **Tests:** test95 (new): the kits on a typical car within 10% of the old figures; STANDARD splits by the weight on
  equal tracks; the M3's roll and split are the formula; a bar step moves 2-6% of the transfer, front forward and
  rear back; stiffening reduces roll; the steps are the factory fit, cost and reach the line cache; the lap balance
  follows the front bar; a kei car rolls more than a 911; an old ROLL BALANCE becomes the front bar; REFIT; Greek.
  test85 uses the front bar.

### Suspension geometry per axle (build 173)

- **FRONT GEOMETRY and REAR GEOMETRY** on VEHICLE: MacPherson strut, double wishbone, multi-link, twist beam (rear
  only, it cannot steer) or solid axle. Until now the setup (COMFORT … RACE) was the whole suspension, the camber
  the geometry won back from the roll was half for every car (`CAMBER_RECOVERY`), and front and rear shared one
  track. Fitting a geometry the car was not built with is a conversion: it costs, and the car reads *(modified)*.
- **Camber recovery from the geometry.** An independent wheel swings about its front-view instant centre, so
  rolling the body by φ lifts the outside wheel φ·t/2 into bump and turns it back by that over the swing-arm length:
  recovery = (t/2)/fvsa, from the axle's own track (Milliken & Milliken, *RCVD* ch. 17). A strut's instant centre
  is far out (~3 m: about a quarter back), unequal wishbones bring it in (~1.6 m: about half), a road multi-link
  sits between (~2 m). A solid axle keeps both wheels square to the road (all of it, and no static camber, the axle
  sets it); a twist beam is two trailing arms tied by a beam about 40% of the way back (0.4).
- **Roll centres split the load transfer** (*RCVD* ch. 18). Each axle's own mass at its own roll centre pushes on
  its tyres through the links; the rest, the body rolling about the line between the roll centres, goes through the
  springs and bars by the roll balance as before. Strut, wishbone and multi-link sit at 60-100 mm and a twist beam
  at 125 (rear independents 80-150 mm, twist beams 100-150 mm: Wang et al., VEHITS 2019); a solid axle's Panhard rod, Watt's link or leaf springs put
  its roll centre at its wheel centre. With both roll centres on the ground this is build 157's split exactly. A
  solid rear axle moves the transfer rearward: the AE86 53% → 42% front, the Silverado 62% → 50%.
- **Each axle's transfer over its own track.** The 42 real cars carry their published front and rear tracks and
  their suspension (maker sheets where found: BMW, Porsche, GM, Nissan; spec databases otherwise; eight marked
  unsure). The archetypes keep one track for both ends and take their class's geometry (a hot hatch strut and twist
  beam, a muscle car wishbones and a live axle, a supercar wishbones all round).
- **Effect:** laps −0.3% to +0.6%. Strut-front cars lose a little front grip in roll and are slowest to change;
  wishbone cars barely move. The AWD Diablo VT's narrow front track (1.54 m against 1.64) turns it from oversteer to
  understeer; the 812's multi-link rear tips it the other way.
- The VEHICLE summary shows the geometry, both tracks and the front's share of the load transfer; the spec sheet
  lists the geometry; the guide's *Suspension, roll & camber* page explains it. Greek throughout.
- The racing-line cache key now includes the roll balance, the front tyres' rating and the geometry; changing
  ROLL BALANCE alone used to reuse the old line.
- Saves from before carry no geometry and take the factory's (a real car's from its name).
- **Next:** springs and anti-roll bars front and rear as soft-to-stiff steps, giving the roll gradient and the
  roll-stiffness split; dampers wait for a transient or roughness model.
- **Tests:** test94 (new): every real car loads its own geometry and tracks and is its own factory fit; recovery is
  (t/2)/fvsa; the split is the roll centres plus the roll stiffness and reduces to build 157's on the ground; a
  solid rear axle moves the transfer rearward, has no static camber, costs and is a modification; strut < wishbone
  < solid axle in camber kept at 1 g; a wider front track helps the front alone; old saves; archetypes; the twist
  beam only at the rear; Greek. test85's symmetric car is now symmetric in track and geometry too.

### The diesel governor (build 172)

- **A diesel made its peak power at its redline.** It was fuelled at its smoke limit (or its turbine's temperature
  limit) all the way up, which no diesel does: the Cummins's 400 hp at 2800 rpm came out as 546 hp at 3500, and the
  other diesels carried boost tapers, solved to their ratings, in place of what was missing.
- **Every diesel has a governor.** From its rated speed (the breakpoint, where it makes its rated power) to its
  governed maximum (high idle) the full-pedal fuel is taken away in proportion to the speed, until what is left only
  holds the engine there unloaded (Bosch, Governors for Inline Injection Pumps; Cummins: the breakpoint is where the
  governor begins to reduce torque below rated power, the span to high idle its droop). The share left at the
  maximum is solved on the engine's own torque, which is zero there. The ECU's boost target follows the fuel it
  injects (Bosch, Diesel-Engine Management), so it falls with the governor to none at the maximum; held at full-load
  boost the lean, cold exhaust needed a closed turbine and the pumping loss ate the work.
- **New design field DIESEL RATED SPEED (rpm, 0 = off)**; the governed maximum is the redline. The real diesels take
  their makers' rated speeds: TDI 4000 (110 kW at 3500-4000), N57 4000, Duramax 2800 with GM's maximum powered speed
  3450 as its redline (it was 3800, unsure), Cummins 2800. The archetypes take 0.81 of their limit, the L5P's ratio.
  The diesel redline range now starts at 2000 rpm (truck diesels govern near 2100), in 50 rpm steps.
- **Tapers re-solved** under the same rule as before (the gentlest from the torque peak that meets the rating): TDI
  54 -> 44%, N57 58 -> 54%, Duramax 26 -> 51% (half the boost it threw away before). Each peaks at its rated speed
  now: Duramax 445 hp at 2800 (real 445 at 2800), N57 254 at 3900 (254 at 4000), TDI 149 at 3600 (148 at 3500).
- **The Cummins** peaks at its rated 2800 rpm (it was 3500) and makes 471 hp (546). No taper reaches its 400: its
  1356 Nm is 25.4 bar BMEP, above the soft ceiling dieselImepLimit puts on a diesel (about 22-24 bar, from passenger
  and built diesels), so its midrange is short (1219 Nm) and its top end high. A peak-cylinder-pressure limit derived
  for heavy-duty engines is the next item.
- **Tests:** test93 (new): the law (proportional to speed, the leaner mixture, the cooler exhaust, zero torque at the
  maximum), every real diesel's peak at its rated speed, nothing changed below it, the field and the save.
  test47 (torque steps), test52 (map against best-power torque) and test54 (boost never falls) stop at a diesel's rated
  speed: past it the torque and the boost go to nothing on purpose, and a step or a ratio against a torque near zero
  means nothing.

### Automatic and dual-clutch shifts keep the drive; the 6.6 V8 diesel's turbo (build 171)

- **The drive was cut on every upshift, whatever the gearbox**, for its shift time: right for a manual (clutch out)
  and a sequential (ignition cut), wrong for a dual-clutch box and a planetary automatic. Those shift clutch to clutch:
  the oncoming clutch takes the torque as the off-going one lets go (the torque phase), then slips while it pulls the
  engine down to the new gear's speed, the ECU trimming the engine's torque to keep it smooth (the inertia phase). The
  output never drops below the next gear's (GM's power-on upshift patents US 5046383, US 7762925, US 9327733; Goetz,
  Levesley & Crolla, Proc IMechE D 219, 2005). GEARBOX.powershift marks them; their shift time stays as how long the
  change takes, and they cut no drive, in the 0-100 and on the lap. The turbo no longer lifts through their shifts.
- **The 13 automatic and dual-clutch real cars:** 330d 6.63 -> 5.94 s (real 5.6), Duramax 8.96 -> 7.81 (8.0), Hellcat
  5.14 -> 4.69 (3.9; the rest of its gap is not the gearbox), the dual-clutch cars 0.04-0.12 s quicker. Across all 42
  cars the 0-100 error is 10.6% -> 9.4%.
- **test41 (calibration):** the M2's eight-speed is 21.6% -> 3.9% off, the GTI's DCT 9.8 -> 7.8%, the RMS 12.3% ->
  8.3%. Both cars return to the default 8% cap and the budget comes down from 12.5 to 9.
- **The driver at an apex.** Where the solve asks for a hair of slowdown on the grip limit (122-123-123 km/h), the
  pedal target is zero for a point; the foot's corner averaging left those out and snapped the pedal shut. A drive cut
  hid it on the 720S at Spa. Corner points asking for no drive are averaged in unless the brakes are working there.
- **The 6.6 V8 Turbodiesel archetype** carried the medium frame (71 mm), the same as the 3.0 BMW six: at the limiter it
  asked 111% of that compressor's choke flow. It now carries the large frame, as the Duramax of the same size does:
  548 hp (468), the compressor at 76% of choke, the expansion ratio at the limiter 3.2 (4.7), half boost at 2167 rpm
  (1605).
- **Tests restated:** test82 finds a shift from the gear changing where the box keeps the drive (it looked for the
  cut), judging those made while accelerating; test76's heavy-car line 900 -> 950 C (the Hellcat reaches Spa's braking
  zones faster now: 886 -> 911 C).

### The GEAR RATIOS window (build 170)

- **A window over the vehicle tab**, opened by GEAR RATIOS… beside GEAR SPACING: the spacing as buttons, a slider per
  gear (its ratio and its road speed at the limiter, on a log scale), the final drive with AUTO (published or
  matched) or set by hand, RESET to the stock box, and where the ratios come from. Every change is the car's own: it
  goes into the form as CUSTOM ratios or a hand-set final drive and the car is rebuilt, so the read-out (0-100, 0-200,
  top speed, an Ashdown Park lap) is the model's. A moved gear stays at least 1% from its neighbours; the GEARING
  slider is off while a final drive is set by hand.
- **Engine rpm against road speed:** each gear a ray to its limiter, and over them the path the 0-100 run takes: its
  launch revs, its own shift points (simulateAccel now records them) and the drop at each; the band from peak torque
  to peak power, the limiter, the top speed.
- **Drive at the wheels against road speed:** T(N)·i·i_f·η/r in each gear, the best of them, the ideal of a gearbox
  with infinitely many gears (P·η/v, from the same torque curve), the space between the two (what the gaps cost),
  drag plus rolling, and the driven tyres' grip at rest.
- Gears are told apart by their number on each line, not by colour (ten are more than colour carries); one accent
  marks what the car does. The gear under the pointer or the keyboard is lit in both graphs; both have a hover
  read-out. On a phone the panels stack and the graphs are 4:3. Greek throughout.
- **Tests:** test92 (new): opening and closing, the controls are the car's, the path is the run's own shifts (each drop
  the next ratio over this one), the force graph is T·i·i_f·η/r and never above the ideal, every real car opens it,
  a phone, Greek.

### Gear spacing from real gearboxes, and the real cars' own ratios (build 169)

- **One box for every car.** Every car with the same number of gears ran the same ratios: an even progression from
  3.35 to 0.82, stretched a little by the gearbox type (sequential 0.88, auto 1.10, numbers with no source). A
  4-speed spanned what an 8-speed did, the steps never shrank towards the top, and a Golf shared its box with a 911.
- **The textbook's progressive design** (Naunheimer et al., *Automotive Transmissions*, §6.3):
  i_j = i_n · φ1^(n−j) · φ2^((n−j)(n−j−1)/2). Fitted to the 30 distinct published boxes now in the file, the span
  grows with the gear count as ln(span) = 0.065 + 0.910·ln(n−1). φ2 falls as gears are added (about 1.1 on a
  five-speed, 1.02 on the ten-speed Allison), so a fixed φ2 turned a ten-speed's top gears back on themselves; what
  holds steady is the share of the span the progression makes (the middle half of the boxes
  between 0.28 and 0.45, with no trend in the gear count), and that is what the model keeps.
- **GEAR SPACING: CLOSE RATIO / STANDARD / WIDE RATIO** are the lower quartile, median and upper quartile of those
  boxes, in span and in progression. A six-speed spans 4.2 / 4.8 / 5.1. The gearbox type no longer spaces the
  ratios; test28's check that it did is restated.
- **The real cars' own boxes.** 33 of the 42 presets carry their published ratios and final drive, each with its
  source (Toyota, Audi, Porsche, GM and BMW sheets where found, spec databases and owners' forums where not, the
  weaker ones marked). Boxes with two final drives (GR Yaris, RS3) are stated against one. The McLaren F1's quoted
  2.37 final drive leaves out a drop gear: Autocar's measured 8.71 mph per 1000 rpm in 1st gives 2.98. The other 9
  take the average spacing of the published boxes in their family, with the final drive matched to the engine as
  before; the 330d and 500 TwinAir use their published ratios with a matched final drive. The GEARING slider biases
  a published final drive just as it biases a matched one.
- **Up to 10 speeds**, so the Duramax runs its ten-speed (its note that the model stopped at 8 is gone).
- **CUSTOM ratios and a hand-set final drive** are in the model and saved with the car; the window to set them is
  the next build. A custom set out of order is refused.
- **Against the published figures** (all 42 cars): 0-100 mean error 10.5% -> 10.6%, top speed 3.1% -> 2.8%. The F1
  now tops out at 365 km/h on its 7500 rpm limiter against the 386 quoted; the measured gearing says the limiter,
  not the air, stops it there.
- **The driver through a sweeper.** The 720S's real box put it in 3rd near the limiter through the mixed circuit's
  long double-apex sweeper, where the line's corner speed flickers point to point (150, 211, 158, 205 km/h). The
  foot's corner averaging took only the corner's own points, so two points between the apexes asked for full
  throttle between two holds: three stabs. It now averages every driving point in the steering window.
- **Tests:** test91 (new) checks the spacing, recomputes the constants from the published boxes, every published
  set against its preset, the real cars, custom ratios, and the save. Restated, each with its reason in the file:
  - test28: the gearbox type no longer spaces the ratios (its spread multipliers had no source).
  - test41 (calibration): the gearbox is matched to the real car where it is known, as power, mass and driveline
    already were: the Supra, STI and Alto run their published boxes, the GTI and M2 their real gear counts. RMS
    11.6% -> 12.3% (budget 12.5). The M2 is 16.5 -> 21.6% (cap 17 -> 22): its eight-speed makes seven shifts to 100,
    and the model cuts the drive for a fitted 0.20 s on every automatic shift, where a ZF hands the torque between
    clutches under load. That shift is the next item it exposes.
  - test83: the Hellcat's own box has an 18% shorter 1st; held at the best slip through it, the spin is 2nd gear's
    alone, so traction control off now costs 0.5%, not 5%. The bar is that it is slower, with the spin still checked.
  - test76: the GTI's Spa rotor peak is 701 C against a 700 C line it sat 1 C under; the line is now 710.

### The VGT's vane ring sized by its own geometry, and paying its efficiency (build 168)

- **The ring was the fixed housing's size.** The vane ring's throat was A(beta) = h(2 pi r2 sin beta - Z t) in the
  comment, but in the code it was the frame's fixed-housing volute throat (from its A/R) scaled by sin beta: a VGT
  could never pass more than a fixed housing of the same A/R. On a VGT the volute only feeds the ring; the throat
  is the vane passages. Sized off the A/R, the 2.0 TDI's ring opened to 327 mm2, and wide open it still made 2.2x
  the power its compressor needed at the limiter: an expansion ratio of 5, the exhaust manifold near 5 bar where
  TDI owners measure about 3, and the vanes pinned open from 2000 rpm.
- **Now the formula, with the ring's own proportions** scaled to the turbine wheel: the vanes' trailing edges at
  1.22 x the wheel's tip radius (1.2-1.25 in a variable-geometry turbine patent, US 12055050) and a nozzle height
  of 0.07 x its diameter (GT2011-46148; 0.057 in the ETN D1.8 radial-turbine design; 0.07-0.1 for rotor inlet
  widths), the middle of the published range. The 21-60 degree sweep and 12 vanes of 1.5 mm are as they were. The
  small frame's ring opens to 487 mm2 (165 shut, 2.9:1); the large one's is nearly unchanged (1294 against 1183).
- **The ring pays in efficiency.** Its vanes need running clearance at their ends, and the leakage and the vanes'
  own losses cost a VGT about 2 points against a fixed nozzle (Jiang et al. 2024), ~1 as the vanes open and ~5 as
  they close (Gao et al. 2018): 5 points shut to 1 open, linear in the vane position (vgtEtaFactor). That and the
  petrol vanes' creep limit are its price; it was "it flows less at the top", which was the A/R sizing.
- **The A/R choice is a fixed housing's**: with the vane ring setting its own throat the TURBINE A/R selector
  is disabled on a VGT.
- Result (expansion ratio at the limiter, before -> after): EA288 2.0 TDI 3.59 -> 2.41 (vanes 62% open at 2000
  rpm, were 100%), N57 3.0d 2.93 -> 2.36, the 2.0 TDI archetype 5.03 -> 3.37; power EA288 149 -> 154 hp (real 148),
  N57 255 -> 258 (254), Duramax 445 -> 446 (445). The 6.6 V8 archetype (4.73) and the Cummins (4.24) still run
  their manifolds hard at the top: their frames look small for their flow, a hardware question left open.
- Tests: test49's price is restated (the vane ring's efficiency loss at one throat, 1.4% of the power open and
  7.1% shut, instead of a top-end comparison against a volute the ring was sized off; the ring's radius in the
  published range); test55 has the A/R choice leave a VGT alone and greyed out.

### A lap result no longer turns into the next one (build 167)

- **The bug.** About one run in forty, a car's lap of one circuit came back as its lap of another: a Golf's
  technical-circuit lap read 196.38 s, its Spa time to fifteen digits, with Spa's brake temperature (test76
  failed on it at random). The lap was right when simulateLap returned it; it changed while the next lap was
  being solved, and only its numbers changed (lap, lengths, average and top speed), never its arrays or its
  track. That is a V8 bug, not the model: in code compiled by Maglev's on-stack replacement, object literals
  returned by a function with hot loops can share the boxes behind their number fields, so a later result's
  stores write through to an earlier one (nodejs/node#66457, V8 issue 547819997; fixed in V8 15.2, Chrome 152;
  the suite's Chromium is 141, and browsers before 152 have it).
- **The repair.** simulateLap and simulateAccel are thin wrappers now: the solve runs in simulateLapRun /
  simulateAccelRun, and its result is copied (detachResult: the result and the plain objects inside it, such as
  the balance and the 0-100 run's marks; arrays and the track stay shared) outside the loops, into objects of
  its own, before anyone holds it. A race, a comparison, the garage: anything that keeps one result while
  solving another now keeps the right one. Nothing the model computes changed.
- Checked on the sequence that failed (MX-5, GR Yaris and Golf GTI, each the technical circuit then Spa, a fresh
  browser each run, the first lap's numbers read again after the second is solved): before, 5 wrong in about 180
  runs; after, 0 in 100. No test can catch it on demand (it needs Maglev to compile, deoptimise and land on the
  same site at the right moment), so the wrapper is the guard, and this note is why it is there.

### The live cutaway's tracts to scale, the header's wave, the compressor map (build 166)

- **The intake was a straight pipe with a throttle, the exhaust a straight pipe ending in mid-air.** Now the runner
  and the exhaust primary are drawn at one scale, 4.5 mm to a drawing unit (TRACT_MM), so a torque manifold's 460 mm
  runner and a race header's 750 mm primaries look as long as they are against short ones. The intake carries the
  air filter (by its grade, or an open bellmouth), the throttle body and a plenum; individual throttles are a
  trumpet, a sock and a butterfly on each runner; a carburettor sits on the plenum with its air cleaner, and no
  injector is drawn (the carb meters the fuel). A variable manifold shows its second plenum and the flap, open or
  shut as the fill table chose (it now remembers which runner length won, runnerLAt). The exhaust: the primary (a
  stock cast manifold short and fat), the collector, the cat and the silencer; a turbo's cat and silencer sit on
  the downpipe.
- **The header's wave.** The blowdown pulse leaves the port at EVO, runs the primary at the speed of sound in the
  gas and comes back, flipping to a suction at the open collector, for the primK round trips the header model cut
  it for (headerReturnAt: at the header's target speed and design temperature it lands exactly theta = dur/2 + 90
  after EVO). The readout says where it comes back, and turns green, SCAVENGING, when both valves are open then: an
  F355 at 8250 rpm, never a stock cam's negative overlap.
- **Compressor map** for turbo engines: the model's efficiency islands (compIslandEff), its choke line, the
  engine's full-throttle operating line (the steady boost at each rpm) and the compressor's live point with its
  trail. The model has no surge line, so none is drawn. A **boost bar** with the target marked, turbo or blower.
- **Flow** dashes pack with the mass flow (vizFlowFrac), sparse at idle and dense flat out at the limiter.
- Finding, not changed: the fill table keeps a variable manifold on its long runner almost everywhere (a Huracan
  to 8800 rpm), later than a real switching manifold changes over.
- Tests: new test90 (runner and primary to the model's lengths, the header's return at its design angle on four
  headers, scavenging only with both valves open, the flap against the fill table, the map's operating line, the
  flow density, every intake system and filter drawn).

### The live cutaway's head, timed by the model (build 165)

- **The valves opened at fixed angles** on the LIVE cutaway, intake 20 BTDC to 50 ABDC on every cam, and the spark
  fired at 340 degrees on every engine. Now the events are the breathing model's: duration and lobe separation from
  the cam profile, the intake lobe advanced as far as the fill table puts the phaser at this rpm (camAdvAt, which
  ivcAt now reads too), lift from the cam's L/D on the model's valve, drawn to the bore's scale. The left column
  lists them: a stock cam's slightly negative overlap, a race cam's 72 degrees, the phaser's advance, the lift.
- **The valvetrain is drawn.** Four- and five-valve heads get two overhead cams over bucket followers; two-valve
  engines get pushrods (the two-valve presets are the American V8s): one cam in the block, pushrods up the wall to
  rockers under a cover. The lobes are ground to the same half-sine the valves follow and point at their followers
  at full lift; springs, ports curving down to the seats, and a pent-roof chamber with the plug at its peak.
- **The spark fires at the model's advance**, and the flame spreads from the plug over the same Wiebe burn
  (SI_BURN_DEG, WIEBE_A/M) the model's work uses. On the share of cycles the knock model detonates, the end gas
  at the bore wall goes off ahead of the flame, with its pressure waves. A diesel's sprays go in just before TDC
  (SOC_CI) and burn over BURN_T_CI. Injection is drawn at a typical calibration's timing (port: on the shut
  intake valve; direct: early in the intake stroke), its length growing with the fuel per cycle.
- **Valve float**: past the model's float speed the valves bounce off their seats instead of following the cam.
- The stroke name and the knock flag moved to the title bar (the cam cover sits where the stroke name was; the
  knock flag ran over the crank's output); the turbo's AIR IN label moved clear of the block.
- Tests: new test89 (the events against the breathing model with and without VVT, full lift at the centreline,
  the spark at the model's advance on two engines, the Wiebe burn, OHV against DOHC, float exactly past the float
  speed, every preset drawn round its cycle with knock on).

### The live cutaway's turbo and supercharger, drawn as they are built (build 164)

- **The turbo was a fan.** On the LIVE cutaway it was a circle with six spokes hung off the intake pipe: no turbine,
  no exhaust reaching it, spun by the manifold pressure. Now it is two snail housings on one shaft, end-on. The
  exhaust manifold feeds the turbine through its inlet duct and the scroll narrows as the gas spirals onto the
  wheel; the compressor's scroll widens round its wheel (backward-swept blades and splitters) to an outlet along
  the tangent, and on one shaft both turn the same way. The charge pipe runs under the engine, up through the
  intercooler to the throttle, coloured by its temperature (the compressor's outlet temperature, now one function
  that the intake temperature also takes its rise from).
- **Turned by the model.** The wheels spin with the shaft speed the spool model integrates (they followed the
  manifold pressure), at a readable pace, with the speed in the readout. The wastegate opens when the model holds
  its target and shuts while spooling or lifted; a variable-geometry turbo has no gate and its vane ring opens as
  the model schedules the throat; the blow-off valve vents once on a lift; anti-lag pops at the turbine inlet. The
  readout's compressor flow is live (share of choke flow), not the design point's.
- **Superchargers** are belted to the crank, the pulleys sized by the drive ratio: Roots rotors (3 lobes, a
  figure-eight casing) and twin-screw rotors (4 lobes driving 6 flutes) turn with the crank at their ratio, a
  centrifugal is a compressor scroll on a 12:1 step-up.
- **Layout.** VE and cam moved to the left column, fuel & spark to the bottom right, the rotary's labels clear of
  the turbo; the turbo's pipe no longer runs over the MAP/IAT labels, and a motored engine no longer reads "-0 HP".
- Tests: new test88 (scroll directions, spin with the shaft and not the manifold pressure, the wastegate and the
  vanes against the model, the Roots ratio, the charge temperatures, every preset drawn open and closed).
### Circuits, messages and the DYNO chart in Greek (build 163)

- **The 22 real circuits' descriptions** were English under the map on TRACK: only the four test circuits had Greek, and
  the Greek sweep only ever looked at the default circuit. Each now names its place in Greek and its sources (TUM,
  f1-circuits or OpenStreetMap, the terrain model, the fit) as the English does. The GPX import's description too.
- **The status messages** (about 30: saving, loading, opening and sharing builds, reports, GPX import, nitrous, wear,
  logged pulls) go through `tr()`, with file and car names kept as they are.
- **The DYNO chart**: its title, the peak labels, the grade, the scorecard line, the cost and lap, the LOG PULL hint and
  the objective verdict, which also used the objective's English name. Its verdict sat at a fixed spot that the cost
  line ran into once it carried the lap and the circuit (in English too); it is now right-aligned to the chart's edge
  and drops to the next line when the two do not fit.
- A race names your car by its chassis in the interface's language (ΣΠΟΡ ΚΟΥΠΕ, not SPORTS COUPE).
- `trIn(context, text)` generalises the dropdown lookup: the same English can need other Greek in another place
  (`opt:RACE`, `msg:IMPORTED` beside the circuit list's IMPORTED group, `dyno:NOT MET` where the chart has less room).
- Still English: the labels painted inside the guide's pictures, and the PNG/PDF reports.
- Tests: test87 also checks every circuit's description and every `trIn()` lookup has Greek, and that no status message
  is an untranslated literal; run against build 162 it fails on both, as it should.

### The guide in Greek (build 162)

- **All 60 guide pages have Greek.** The 184 blocks that were English (37 pages entirely, and the real-car and
  physics levels of the other 23) are translated, each saying what its English says: the same links, tables,
  formulas and limit notes, with the words inside formulas in Greek too. The interface's own words are used where
  the guide names a control (ΚΑΤΑΣΚΕΥΗ & ΔΥΝΑΜΟ, ΣΤΟΧΟΣ BOOST, ΤΕΛΙΚΗ ΣΧΕΣΗ), so the guide matches the screen.
  The glossary keeps each English term beside its Greek one.
- **The rest of the guide's text:** its 62 picture captions and every "See also" line (each link named by the page
  it opens). The OPTIONS page no longer says that new pages appear in English.
- **Still English:** the labels drawn inside the guide's pictures (TURBINE, COMPRESSOR...), which are painted on a
  canvas.
- Tests: test87's guide budget is 0, and it checks every picture caption has Greek. test73's fallback check (a block
  with no Greek shows its English) took its untranslated block from the guide; with none left, it removes one
  block's Greek for the check.

### The Greek interface, finished (build 161)

- **Everything outside the guide now has Greek.** A sweep of the app in Greek found the interface had grown in
  English since the translation was made: 9 `tr()` calls with no Greek (the tyre speed-rating warning and the
  variable-geometry turbine readouts among them), every dropdown on ENGINE and VEHICLE, the newer ENGINE fields
  (eccentricity, intake runner, valves, valve float, cam overlap), the speed limiter and tyre rating, the design and
  vehicle summaries, the status bar and the help lines, the knock and health readings, ~30 tooltips and
  screen-reader labels, and 39 of the guide's 60 page titles. All have Greek now. Terms Greek enthusiasts use in
  English (BOOST, ECU, LSD, VVT, ROOTS), units, and the names of real cars, engines and circuits stay as they are,
  as the existing translation already did.
- **Switching language mid-session refreshes everything.** The top bar, the engine and car pickers, the subtitle,
  the design summary and the runner and scavenge readouts kept the old language until something else redrew them.
  Dropdowns translate in place; the pickers filled from data re-label themselves rather than have their Greek
  cached as the English.
- **Words that read differently by context.** "RACE" is the RACE tab (ΑΓΩΝΑΣ) and a cam or spring grade
  (ΑΓΩΝΙΣΤΙΚΟ), so a dropdown choice looks up `opt:` + its text first. The table carried `'LOAD'` twice, so the
  diesel fuel map's load axis read ΦΟΡΤΩΣΗ (loading, the button's word); it now uses the load key. "Induction" was
  ΥΠΕΡΤΡΟΦΟΔΟΤΗΣΗ (forced induction), which beside "naturally aspirated" said the opposite; it is ΤΡΟΦΟΔΟΣΙΑ ΑΕΡΑ.
  The sound option's note sent Greek players to the DYNO and TRACK tabs, which in Greek are ΔΥΝΑΜΟ and ΠΙΣΤΑ.
- **What builds 156-159 added** is in too: the ROLL BALANCE choices (ΜΑΛΑΚΗ / ΣΚΛΗΡΗ ΕΜΠΡΟΣ). SYNTH and GAS stay as the
  sound models' names.
- **The guide followed in build 162.**
- Tests: test87 sweeps every tab in Greek, on a load in Greek and after switching mid-session, and fails on any
  English word outside the kept terms, units and names; checks every `tr()` literal, guide title and category has
  Greek and that no key is in the table twice; checks switching back to English leaves no Greek; and holds the
  guide's untranslated blocks to a budget (184) that may only go down.
### Turbo sounds by size, anti-lag bangs, the supercharger whine reworked (build 160)

- **Turbo by size.** The whine's power goes with the air through the compressor, so its amplitude scales
  with the exducer against the medium frame's 71 mm; a blow-off valve is sized to its compressor, its bore
  (and jet noise's amplitude) with the exducer, and its hiss lasts the charge volume over that bore. Two
  turbos add their power. The Fiat 0.9 TwinAir's 40 mm wheel now blows off 18 dB under its exhaust, a
  71 mm one 8 dB under.
- **Anti-lag bangs.** On a lift above 2500 rpm anti-lag keeps the fuel and fires late, so the charge burns on
  in the manifold: a `bang` voice in the pulse worklet, bigger and longer than a crackle (3 ms) and deeper
  (low-passed, so the exhaust system rings), a third of the firings, with crackle between. A cat takes less
  of the edge off it than a crackle (it goes off before the cat). The turbo keeps whining on the lift.
  About 18 dB over a plain overrun; heard in GAS mode too.
- **Supercharger reworked.** It sang three pure sines at 0.10 from idle (0.35 of it with no boost) and covered
  everything. The whine is now mostly noise in a narrow band at the lobe/blade pass with a little tone
  (blowers whirr), rolled off where the intake ducting soaks it up (2.5 kHz for a Roots or screw, 6 kHz for
  a centrifugal). A Roots or screw's bypass is open off boost, so its whine comes in with the boost squared
  (20 dB down off boost); a centrifugal's goes with its impeller speed squared. A twin-screw is a 4-lobe male
  rotor on 2.4:1; a centrifugal counts its 7 full blades. Flat out a Roots sits 17 dB under the exhaust, a
  screw 19, a centrifugal 24.
- test86 pins all three; test69's whine check now asks for a whine concentrated at its pitch, not pure.

### The sound no longer cuts out on a lift (build 159)

- On an injected engine a lift cuts the fuel (DFCO), and the exhaust's pulse strength fell to a tenth of a
  near-empty charge (0.014 on a closed throttle): both sound models dropped 31-35 dB within a few tenths of
  a second. The cylinders still pump the air they draw down the pipe, fired or not; the gas model with the
  fuel off puts 7-17% of its flat-out signal there at 60% of the redline. `exhaustStrength` now floors the
  exhaust at 0.2 x rpm/redline under both models, so an overrun sits about 10-15 dB under the pull and
  fades with the revs. soundDrive's own strength is unchanged: the crackle's pipe heat and the knock read it.
- The GAS leveller came back up over 0.3 s, leaving a hole after every lift as its gain lagged the falling
  signal; it now recovers in 60 ms.
- test84: a pull and a lift through the real sim and both chains; the overrun within 25 dB of the pull, fading.

### GAS for two-strokes and rotaries (build 158)

- The GAS sound model now covers every type the designer builds. Two new kinematics share the gas
  volumes, collectors and audio pick-off with the four-stroke:
  - **Two-stroke**: a piston-ported cylinder on a 360 deg cycle, scavenged by its own crankcase (the
    piston's underside pumps it, crankcase compression 1.35). A reed valve admits charge from the runner
    only while the runner is above the crankcase, the transfers carry it to the cylinder, the exhaust port
    lets it out into the expansion chamber. Port area is width x the height the piston has uncovered:
    exhaust 0.70 bore, transfers 1.1 bore in all, reed 0.45 of the piston area. The breathing model has no
    port timing, so `TWO_STROKE_PORTS` states it by cam choice (exhaust 180/190/198 deg, transfers
    120/126/132). The 500cc twin makes 4.0 bar IMEP flat out: an untuned pipe, since a lumped volume cannot
    carry an expansion chamber's returning wave (bigger ports moved it only to 4.5).
  - **Rotary**: three chambers per rotor, each through its four strokes over 1080 deg of the eccentric shaft,
    a chamber 360 deg behind the next, volume Vmin + Vd (1 - cos(2 pi phi / 540)) / 2 with
    Vd = 3 sqrt(3) R e B (654 cc on a 13B). The chambers share the rotor's side intake ports and peripheral
    exhaust port at the 13B's published timing (exhaust 75 deg BBDC to 48 ATDC, intake 32 ATDC to 50 ABDC),
    with a 40 deg ramp as an apex crosses an edge; ports 0.07 and 0.09 R B. The Renesis makes 10.3 bar
    IMEP at 4000 rpm (real: ~11-12 from its 211 Nm).
- Port flow constants come from area: engine-sim's k is Cd A / sqrt(molar mass), which puts its 2JZ bench at
  13 cm2 of effective area against ~20 cm2 of valve curtain. Spark and burn by kind (`gasTiming`): a rotary
  burns over 100-130 shaft deg, its chamber long and thin.
- The per-build calibration averages six speeds instead of two: what the recorded exhaust passes swings
  about 2.5x with the firing frequency, and two points at 35%/70% of a 9000 rpm redline both sat in holes,
  leaving the rotary 3x too loud. Every type now lands within about 2.5x of the synth's level flat out.
- test84: every type can use GAS; a rotary plays through it live; the two-stroke and rotary IMEP, the 13B
  chamber volume, part throttle and finiteness.

### Axle balance (build 157)

- **The gap.** The lap pooled all four tyres' lateral grip into one number for the car, so no car could understeer
  or oversteer: the front and rear always ran out together. This was the biggest piece missing for handling (see
  the handling-dynamics review: full transient dynamics would cost the size of everything since build 97 and buy
  1-3% in chicanes; balance buys most of what matters inside the quasi-steady lap).
- **Each axle now has:**
  - its own normal load (its weight share, and its downforce share by the aero balance)
  - its own share of the lateral load transfer, the roll-stiffness split: **ROLL BALANCE** on VEHICLE, −2 to +2, 4%
    of the transfer a step, neutral at the weight split
  - its own tyres: **FRONT WIDTH**, entered for 23 staggered real cars (M3 E46, S2000, Supra, Corvettes, Mustang,
    911s and the supercars)
  - its own job: in a steady corner each axle must make the side force for the mass it carries
- **The car corners as hard as the axle that runs out first.**
  - A front-heavy car's front tyres carry more load each and grip less per kilo (load sensitivity), so hatches
    understeer.
  - Rear-engined 911s oversteer.
  - Staggered mid-engined cars land near neutral, as their narrow fronts intend.
- **Braking and power, per axle.**
  - Braking moves load forward, so into a corner the rear runs out first. The lap brakes no harder there than the
    rear can hold the corner, iterated until the deceleration and the load transfer it makes agree.
  - On power, the drive takes what the driven axle's own lateral use leaves.
- **TRACK** shows the balance (UNDERSTEER / OVERSTEER / NEUTRAL, which axle limits and by how much).

| Car | Balance | Riverside GP | Spa |
|---|---|---|---|
| VW Golf GTI | understeer 7% | +0.71% | +0.45% |
| Honda Civic Type R | understeer 8% | +0.94% | +0.73% |
| Mazda MX-5 NA | understeer 1% | +0.19% | +0.01% |
| BMW M3 E46 | understeer 3% | +0.41% | +0.17% |
| Porsche 911 GT3 991.2 | oversteer 6% | +1.03% | +0.76% |
| Dodge Challenger Hellcat | understeer 4% | −0.01% | −0.13% |
| McLaren F1 | neutral | +1.02% | +0.70% |
| McLaren 720S | oversteer 2% | +1.03% | +0.65% |
| Porsche 911 Turbo S 992 | oversteer 4% | +1.08% | +0.81% |

- **Laps run 0-1.2% slower.** Pooled grip was always the best case, and the axle that runs out first now sets the
  corner. Braking into corners is held back where the rear would let go.
- **What is still missing.** No yaw inertia, slip-angle build-up or transient load transfer: a car never slides or
  spins, and its balance is a limit, not a motion. Every car starts at NEUTRAL roll balance (a real road car's
  factory setup understeers a little more).
- `test85`:
  - a hatch understeers and a 911 oversteers
  - stiffer front bars move the balance toward understeer
  - narrow fronts move a mid-engined car toward understeer
  - braking moves grip from the rear axle to the front
  - a symmetric car is balanced
  - roll balance is part of the factory fit
  - TRACK shows the balance
- **Other tests updated:**
  - `test81` asks no axle for more than its grip, and its gear readout keeps every downshift run.
  - `test63` judges braking at the limit by the lap's own per-axle grip use, and counts the tyres' cornering drag
    with drag and the hill.
  - `test30`/`32`/`38` count the new BALANCE cell.
- **Speed.** The tyre's load-sensitivity curve is tabulated (16384 steps, within 2 parts in a million of the power
  law). It was a third of the lap solver's time on a long circuit, and the per-axle grip calls it more often.
  - **The 20 km import and solve:** 4.9-6.3 s on this machine, against main's 4.4-6.0 s.
  - **`test35`'s limit is now 6.5 s.** The 5 s it had was failing three times in four on main itself here.
### GAS: an engine sound simulated as gas, after engine-sim (build 156)

- **ENGINE SOUND MODEL** in OPTIONS: SYNTH (the default, unchanged) or GAS, remembered per browser.
- GAS ports the gas dynamics of Ange Yaghi's engine-sim (MIT; notice in `index.html` as `SOUND_GAS_LICENCE`):
  per cylinder an intake runner, the cylinder and an exhaust runner + primary, per bank a collector,
  each a lumped gas volume; compressible orifice flow between them (choked or subsonic) with bulk
  momentum and dynamic pressure; 10 kHz with 4 fluid substeps (engine-sim runs 8; 4 is within 5% rms).
  Built from the presets' own geometry: bore, stroke, compression, cam duration, overlap and lift, valve
  size (engine-sim's 2JZ flow bench scaled by area and lift), runner and header length, system pipe.
  The crank turns at our model's rpm and the plenum sits at its manifold pressure; the burn is a Wiebe
  curve whose heat share (0.50) is fitted to 13 bar IMEP flat out on the 1.6 sport four.
- The sound is engine-sim's: exhaust-runner gauge pressure delayed down the pipe, its audio chain
  (1.9 kHz band limit, jitter, DC removal, derivative, flow-modulated noise) and two of its recorded
  impulse responses (mild exhaust; minimal muffling for a race system) in a ConvolverNode, then the
  silencer, cat and turbine as a low-pass and a level, and a limiter.
- Loudness: the worklet levels the gas model's own swings (it is ~300x quieter at idle than flat out,
  on no single power law) and the loudness follows the synth's pulse strength instead; each build's
  impulse-response coupling is measured offline once (two short renders) so engines land within about
  2x of the synth's level. The turbo whine, blow-off, intake roar, knock and crackle keep playing from
  the synth, whose exhaust is muted. Rotaries and two-strokes stay on SYNTH.
- The prototype it grew from stays in `tests/proto/gas-sound/`. test84 pins the physics, the option and
  the live switch.

### The driver holds the launch slip; every car gets its best launch rpm (build 155)

- **The fastest launch is a small slip, and the driver finds it.** A sweep of the launch at fixed slip targets
  (best launch rpm each) puts the quickest 0-100 at ~10% slip on every car: 2% leaves most of the grip unused (a
  Hellcat 10.7 s), 25-50% slides the tyre (5.7-5.8 s), 10% gives 5.14 s, and 8-12% are within 0.5% of each other.
  The optimum is flat, so a driver feeling for it with the clutch and the throttle gets it. Without traction
  control the driver now holds that slip through the launch, in first gear; from the first upshift the run is flat
  out, and a car with the power for it spins in second (a Hellcat 0.6 s of wheelspin, 5.40 s against 5.14 with
  traction control). No new number: the driver holds the tyre's own optimum, the one traction control holds.
- **The launch rpm is the best of five for every car.** It was the driver's only, without traction control; a car
  with it launched at a fixed 55% of the limiter, which is no launch control's setting (a GT3 now launches at 6750
  rpm, not 4950). A torque converter still launches at its stall speed.
- **Result.** F355 5.48 -> 4.72 s (real 4.7), McLaren F1 3.78 -> 3.62 (3.2), MX-5 NA 8.48 -> 8.14, R34 4.56;
  0-100 RMS over the 42 real cars 16.1% -> 14.7%.
- Tests: test83 checks the driver's launch (an Aygo is as quick without traction control as with it, no
  wheelspin), the Hellcat's wheelspin after the launch, and a GT3 with traction control launched at its best rpm.

### The launch through tyre slip; traction control as a car's equipment (build 154)

- **The tyre slips.** The 0-100 run clipped the drive at the tyre's grip: a tyre held or it did not, it never spun,
  and at the clip the car got the tyre's whole force while its wheels and engine spun up for free. Now the driven
  wheels turn at their own speed and the tyre pushes through slip: sin(C atan(B s)), the shape of Pacejka's Magic
  Formula, peaking at ~10% slip (dry asphalt; 6-15% measured, one figure for every compound) and falling past it
  to 0.82 of the peak in a full slide (measured tyres 0.75-0.85). The wheels, and the engine through the gearing
  when the clutch is locked, are turned by the drive and held back by the tyre; the car is pushed by the tyre. The
  tyre is stiff against the wheel's inertia at walking pace, so the wheel is stepped implicitly. The engine revs
  with the wheels, so wheelspin shows on the rev counter and in the shift points.
- **TRACTION CONTROL (on/off), a new vehicle input.** On, the ECU trims the torque to hold the optimum slip. Off, the
  run is flat out after the clutch and the slip dynamics decide: the car on its own. A tester feathering the
  throttle by feel lands between the two, and how well is the driver; modelling that means tuning a controller to
  the magazines (a delayed lift-and-reapply driver was tried: it oscillated, McLaren F1 +40%), so it is not done.
  The tester's one skill credited is the launch rpm: without traction control the run is made from five launch
  speeds and the quickest kept.
- **Presets carry what the car had.** Without traction control: MX-5 NA, AE86, S2000 AP1, Supra A80 (unsure),
  R34 GT-R, Impreza STI GD, Evo IX, F355, Diablo VT, McLaren F1, 993 Turbo, RX-7 FD, Murcielago LP640 (unsure).
  The rest have it. The summary shows it, and the wheelspin time to 100 where there is any.
- **Result.** With traction control every car is ~2% slower (the engine's and wheels' inertia charged at the traction
  limit, and the shifts a little earlier by road speed), the cost the parked slip model measured. Without it the
  powerful rear-drivers spin: a Hellcat 5.14 s on, 6.40 s off (3.4 s of wheelspin); an Aygo 10.94 / 11.50 s. The old
  rear-drivers without traction control read slower than magazine testers, who feather the throttle (F355 4.79 ->
  5.5 s against 4.7, McLaren F1 3.8 s against 3.2): stated, not tuned. 0-100 RMS over the 42 real cars 14.1% -> 16%.
- Tests: new test83 (the curve, traction control on and off, the launch rpm, the setting as equipment and through a
  save). test41's caps and budget follow the ~2% (GTI Mk8 8 -> 10%, Supra A80 17 -> 20%, M2 14 -> 17%, RMS 11 ->
  12.5%), each by name with the reason; test61 retires the 750S from its slow cars (build 153's tyre review) and
  names the C8 Z06, whose 2.8 s reference reads as a rollout-timed claim (the one rollout-free figure is 3.54 s).

### Tyre review: each car's factory tyre, against its own skidpad and braking (build 153)

- **Why.** The fleet's 0-100 errors were worst on modern high-power rear-drivers (720S, 812, 750S, both Z06s,
  Hellcat: 18-30% slow, traction-limited for 3-4.6 s), and a car on the wrong compound class is the first thing
  to rule out. The classes are build 111's road-asphalt figures: SPORT is a summer UHP tyre (skidpads 0.90-0.98
  g), SEMI the Cup 2 class (a 911 GT3 on Cup 2s ~1.10 g).
- **Checked against each car's own measurements, not tyre names alone:**

  | car | factory tyre | measured | model, before | model, now |
  |---|---|---|---|---|
  | McLaren 720S | bespoke Pirelli P Zero Corsa | skidpad ~1.10 g | sport: 1.00 g, 143 ft | **semi: 1.12 g, 128 ft** |
  | McLaren 750S | P Zero Corsa (Trofeo R optional) | ~1.13 g; 70-0 129-136 ft | sport: 1.00 g, 142 ft | **semi: 1.12 g, 127 ft** |
  | Corvette Z06 C8 | Michelin Pilot Sport 4S (Cup 2 R with Z07) | 1.12 g, 144 ft (Z07: 1.16 g, 139 ft) | sport: 1.00 g, 143 ft | unchanged |

  The McLarens move to SEMI: their factory tyres are the Cup 2 class and their measurements agree. 0-100: 720S
  3.55 -> 3.07 s (real 2.9), 750S 3.54 -> 3.05 s (2.8). The Z06 C8 stays on SPORT: its braking matches it exactly.
- **What the review found besides.** The rest of the slow rear-drivers are on the right class, and the trace shows
  why they are slow: on the traction limit from 0 to ~90 km/h (the C8 at a steady 0.83 g), with the clutch phase
  and the shift costing little. That is the launch, the next build. And one reference is optimistic: the C8 Z06's
  2.8 s (already marked unsure) reads as GM's 0-60 claim with the 1 ft rollout US magazines subtract; the one
  rollout-free 0-100 km/h found is 3.54 s (AutoTopNL, on the road), against the model's 3.48. Noted in the preset.
- The C8's skidpad (1.00 against 1.12 g) with its braking matching says the lateral side is short on a modern car
  while the longitudinal is right; the suspension geometry (camber recovery, roll stiffness) is the on-hold item.
- 0-100 RMS over the 42 real cars 15.0% -> 14.1%.
### The driver's foot (build 152)

- **The problem.** The lap's throttle was read straight off the speed solve, point by point: full wherever the engine
  or the driven tyres were the limit, the drive the profile needed elsewhere, nothing mid-shift. Every 1-0-1 step
  happened within one 5 m point (~0.07 s). Three things made it pump:
  - the line's radius flickers point to point, so the corner throttle did too (1.00 → 0.39 → 1.00)
  - a hairpin exit's grip and traction limits trade places point to point
  - every upshift lifted, on every gearbox
- **Why it matters for the turbo.** The turbo shaft ran on that throttle, so the pumping cost boost.
- **What a driver does instead:**
  - holds a steady throttle through a corner (the ±10 m the steering is averaged over)
  - once driving out of a corner, does not back off again
  - stays flat through an upshift on a gearbox that cuts the spark for it (dual-clutch, sequential, automatic), which
    keeps the exhaust hot and the turbo spun up (flat-shift and no-lift-shift systems work the same way)
  - lifts for an H-pattern shift
  - moves the pedal no faster than a foot: fully off in 0.10 s, fully on in 0.25 s
- **Where the pedal goes.** The trace on TRACK and the race HUD, the manifold pressure, and the turbo shaft all use
  the pedal. The speed solve is unchanged.

| Spa, hot lap | Full-off-full stabs inside 0.4 s, no braking | Boost through corners (MAP, bar abs) | Lap |
|---|---|---|---|
| McLaren 720S (DCT) | 94 → 2 | 0.91 → 1.04 | ±0.00% |
| Porsche 911 Turbo S 992 (DCT) | 104 → 1 | 1.43 → 1.53 | +0.01% |
| Toyota GR Yaris (manual) | 14 → 1 | 1.46 → 1.43 | +0.01% |
| BMW M3 E46 (manual, NA) | 11 → 2 | — | ±0.00% |

- **Lap times barely move.** The speed solve already had full drive at the limit, so the speeds are its as before.
  The extra boost a flat shift keeps arrives where the car is grip- or traction-limited, so it is not used.
- `test82`:
  - no pedal step faster than a foot
  - at most one stab a lap
  - every H-pattern upshift lifts; no spark-cut shift does
  - a turbo keeps 90%+ of its boost through a flat shift
- `test62` now allows the pedal to be rising off a lift on an engine-limited point, and flat through a cut shift
  while the car slows.
- `test79` now counts dives over twelve seeds instead of three, and asks that a third of them (not half) end in the
  place being taken.
  - **Why the sample was too small.** Over three seeds it rested on one to four dives, so it was a coin flip. Main
    itself sat exactly on the line (2 of 4).
  - **What the rate really is.** Across 48 seeds it is 42-63%, depending on the build. This build moves the race pace
    grid by under 0.03 s a lap, which is enough to re-roll which dives happen.

### The README says what the model does now (build 151)

- The known-limits list, the racing-line section and the working queue had fallen behind the builds: they still
  said the turbine throats were taken at the wheel's radius (fixed in 133), that turbo lag did not reach the lap
  (118), that the racing line was minimum curvature with a fitted late-apex bias (115: each car's own minimum-time
  line), that rotational inertia was free (107), that spark engines took their IMEP from air (95), that the knock was a
  points score (131; the ported engines keep it) and that the Alto's turbo frame was far too big (136). Each now
  says what the code does, and the open gaps are the current ones: the RS3's and EcoBoost's unpublished wheels,
  the older turbos' mid-range, engine braking at the limiter, the ported engines' exhaust share.
- The lap report's footer described the old line too; it now says each car's own minimum-time line.
- **Turbine housing matching: re-measured, not built.** The known limit it was parked for (a 4× spread in
  exhaust flow per mm² of throat, boost thresholds ~1940 rpm RMS off) has mostly closed with the throat
  convention, the compressor island, pulse energy, short turbo manifolds and the makers' wheels: 1.9×, and
  775 rpm RMS on the prototype's anchors (the proposed back-pressure sizing reached ~700). On the presets with
  a quoted torque plateau the 90%-boost point is ~620 rpm RMS from its start; the late two are the RS3 and
  EcoBoost (unpublished wheels). The turbines run generous at rated power (exhaust/intake pressure ~1.1), so
  sizing to a back-pressure target would spool them earlier still: building it now would be fitting to
  anchors. Recorded in the README and tests/proto/README.md; VGT ring sizing stays open.

### The braking split between the axles (build 150)

- **Each axle stops with its own grip.** The lap pooled all four tyres' grip under braking, whatever the brakes'
  split. Now braking moves load forward (m a h/L) and the downforce splits by the aero balance, so each axle has its
  own grip, reduced by the cornering it is also doing (trail braking); the hydraulics give each axle its share of the
  brakes at full line pressure (the calipers and rotors, brakeFrontShare), ABS/EBD easing an axle's pressure once it
  reaches its grip; the engine brakes the driven axle (shared by weight on four-wheel drive). The car slows with the
  sum of each axle's lesser of grip and what its brakes and the engine give it. Every factory car's hydraulics reach
  both axles' grip (the 911 GT3's rear just: 0.99), so lap times move by under 0.1 s; a build with brakes too small
  for an axle's grip now pays for it.
- **The rotors' heat follows the split.** Front-drivers' engine braking is on the fronts, so ABS eases the front
  brakes by as much and the rears take more; on the brakes into a corner the loaded fronts reach their grip first
  and EBD moves work to the rears. Rears now run 60-90% of the fronts (50-60% before); fronts 10-45 C cooler on the
  short circuit.
- **Engine braking and stability.** ABS can ease the brakes but not the engine. A downshift whose engine braking
  alone is more than the driven tyres can hold is not made yet, and once in gear, where the driven tyres have less
  grip left along the road than the engine's braking (deep into a corner on the brakes, a rear-driver's rear steps
  out on a closed throttle), the engine is held to what they can carry: the drag-torque control cars carry for it
  (a slipper clutch or a blip does the same). Where it bites is reported (engTrimM): on the technical circuit a front-
  driven Alto never, a Hellcat 4 m, a 911 GT3 20 m, an Enzo 64 m. The replay carries each axle's share of its grip in
  use (useF, useR).
- **Each axle fades with its own rotors.** The lap faded the whole brake capacity by the fronts' temperature; with
  the work split by axle the rears heat on their own, so the rear capacity now fades by the rears'. (A small solid
  steel rear behind a hot front no longer fades with it, and one that runs hot itself now does.)
- **The race heats its rotors as the lap does**: the engine's share of the slowing (carried per point from the
  lap, replay.eb) is not the rotors', and the brakes split by axle as the lap found (replay.frB).
- Tests: test81 adds each axle within its grip and the engine's braking within the driven axle's. test30 measures
  undersized brakes on the technical circuit (74.29 against 74.06 s), where the brakes decide the lap: on 'mixed'
  they land within 0.07 s of stock either way, the steel car's earlier braking points changing the driver's
  hold-or-upshift choice (build 121), which is worth as much. test76's floors
  lowered with the reason (300 -> 250 C on the short circuit, 700 -> 650 C at Spa): builds 149-150 take the engine's
  braking out of the rotors and move work to the rears, which real readings include and build 144's pooled model did
  not; the model sits 1-11% under the old floors.

### Downshifting through the braking zones; the engine brakes the car (build 149)

- **What was wrong.** Under braking the lap's gear was read off the speed point by point (the most wheel force
  there), so it dropped a gear the instant the next one stopped over-revving, took no time to do it and gave no
  engine braking. And the readout merged any gear held for under 40 m into the one before (meant for on-power
  flicker): a hard stop passes through 3rd and 2nd in ~24 m and ~14 m, so an M3 into Monza's first chicane showed
  4th from 166 to 77 km/h at 3,600 rpm, then 1st.
- **The gearbox, in time order.** After the lap is solved the driver works down the box: one gear at a time (a
  sequential's drum cannot skip, a twin-clutch's alternating shafts make a skip slower than going through; with an
  H-pattern or an automatic a driver on the limit goes down one at a time anyway, blipping each to match the revs),
  each taking the gearbox's own shift time (H-pattern 0.35 s, sequential 0.06, twin-clutch 0.03, automatic 0.20),
  each only when the revs after it are inside the limiter (the box's over-rev protection), and never below the gear
  the corner's slowest point wants. The M3 into the chicane now goes 6-5-4-3-2-1, each change just under 8,000 rpm.
- **Engine braking.** In gear the engine brakes the car with its own overrun torque: friction and pumping against a
  closed throttle with the fuel cut (brakeTorqueRaw, the engine the dyno runs; no throttle plate on a diesel), back
  through the gearing and the driveline. Mid-shift the clutch is open and there is none. It adds to the brakes and
  cannot take the tyres past their grip, so on a hot lap, where the tyres are the limit, it mostly takes work off
  the rotors; it shortens a stop only where the brakes are the limit (the lap is re-solved with it when they are).
- Result: lap times unchanged on tyre-limited laps, a little quicker where the brakes bite (Nordschleife: Hellcat
  -0.19 s, M3 -0.10 s); front rotors 15-70 C cooler at their peak; the engine does 6-12% of the braking in the
  braking zones. Shift counts now count every downshift. The replay's brake pedal is the brakes' share only.
- **The live engine's lift-off braking** is the engine's own: a fitted 0.14-0.44 x the reference torque was taken
  off on top of it, 2-6 times the engine's figure, and on a turbo engine it scaled with the boosted torque (a 2.0
  turbo braked with ~14 bar). A Civic Type R on a closed throttle at 5000 rpm now brakes with 1.84 bar, a motored
  engine's figure (Heywood: friction ~1.5-3 bar at speed, plus closed-throttle pumping).
- Not modelled yet: braking split between the axles, so the model cannot show engine braking unsettling a
  rear-driver (the reason for slipper clutches and ECU blip control). That is its own build.
- New test81: on one car of each gearbox type, no downshift skips a gear, none comes sooner than the shift time,
  none lands over the limiter, and the pedal asks the brakes for less than the car slows by.
### Supercar category (build 148)

- **Exotic becomes Supercar**, with four popular cars from each decade since the 90s, each a real car on its factory
  engine. The Huracán LP610-4 and 812 Superfast are two of the 2010s four. In the car and engine pickers the family
  is grouped by decade.
  - 1990s: Ferrari F355 Berlinetta, Lamborghini Diablo VT, McLaren F1, Porsche 911 Turbo (993)
  - 2000s: Ferrari Enzo, Porsche Carrera GT, Ford GT, Lamborghini Murciélago LP640
  - 2010s: Ferrari 458 Italia, Lamborghini Huracán LP610-4, McLaren 720S, Ferrari 812 Superfast
  - 2020s: Porsche 911 Turbo S (992), Lamborghini Huracán STO, Chevrolet Corvette Z06 (C8), McLaren 750S
- The 2020s are the combustion-only cars: the decade's flagships are mostly hybrids (SF90, 296, Artura, Revuelto)
  and the model has no electric motor. The 992's turbines are variable-geometry; the model's VGT is the diesel's,
  so it runs a plain twin.
- Bodies are curb masses (the makers' dry figures are noted beside them). Inputs from secondary sources are marked
  unsure. The boosts of the 720S, 750S and 992 Turbo S are not published; they are set, with a factory taper over
  the top, to the rated torque and power. The Ford GT's blower makes 0.83 bar, from which the model makes 30% more
  than the rating, so its boost is set lower and it is noted and kept out of the error summary.
- Against the makers (test60, test61): power within 13% on every engine; top speed within 7% on every car; 0-100
  within 10% on 12 of the 16. The 720S, Z06 C8, 750S and 812 are 22-29% slow to 100: the same grip-limited launch on
  two rear road tyres the 812 already showed. Eight engines join the known 'limiter' list: their power is still
  climbing at the limiter, where the real ones peak 100-500 rpm short of it (the missing top-end fade).
- The model has no active aero and one generation of tyre per type, so lap times do not fall decade on decade as
  the real cars' do: at Spa the light McLaren F1 out-laps the 720S.
- `test80`: Supercar has replaced Exotic, four cars a decade inside their years, each on a supercar engine of its
  decade, loading as factory spec at its curb mass, power within 15%; power-to-weight and 0-100 improve from the
  90s to the 2020s; the pickers group by decade and other families do not; one car from each decade races Spa.

### Racecraft and drivers (build 147)

- **A tow that grows as the gap closes.** The flat +1.5% within 40 m is now the drag lost behind a car,
  0.45 e^(-gap/25 m), turned into speed on a straight: 2.6% at 5 m, 2.1% at 10 m, 0.6% at 40 m. Cars nose to tail
  pull each other along; a lone leader is caught.
- **Defending.** With a quicker car within ~20 m behind on a straight, the car ahead may move to the inside line
  for ~6 s (then not again for 8): the car behind needs 1.5-4 km/h more to pass, and the defender is 1% slower
  through the next corner.
- **Late-braking moves.** Held up within 10 m into a braking zone, a car may dive, once a zone. It sticks with
  0.4 + 2 (grip difference) + 1.5 (brake fade difference) + 0.3 (aggression difference) - 0.15 against a defending
  car, 8-85%: the attacker brakes 6% later for 60 m and exits 2% slower, and the car passed concedes the line and
  has 6 s of easier repassing (the switchback). If it does not stick, the attacker runs wide and loses 15% for 80 m.
- **Drivers.** Each car has one: BALANCED (the old average), AGGRESSIVE, SMOOTH, RAIN MASTER, ROOKIE, from four traits
  (aggression, consistency, tyre care, wet skill) that set the lap-to-lap spread, mistakes, the pass threshold and
  rate, how often they defend and dive, tyre slip and wear, and pace in the rain. A car with no driver set is
  BALANCED and races exactly as before the traits.
- Passes are now counted when the car being passed changes before the move is confirmed (in a crowd), which they
  were not.
- `test79`: the tow by distance; aggressive fields dive more than smooth ones, dives that stick take the place,
  some go wide, cars defend; a rookie is less consistent and makes more mistakes than a smooth driver; a smooth
  driver saves the tyres; wet skill orders the drivers in the rain; no driver = balanced.

### Fuel against the real world (build 146)

After the brakes and the tyres, the same check on fuel. Real figures are owners' and a magazine's, not controlled
tests: an FK8 Civic Type R emptied its tank in 84 track miles (Autocar, ~35 L/100 km); an E46 M3 ~35 L/100 km; a
stock 1.6 Miata ~9 mpg (~26 L/100 km), about 16 L/h; a Mustang GT 5.0 ~6 mpg (~39 L/100 km), ~38 L/h; a C7 Z06
2-4.2 mpg (56-118 L/100 km); and "road consumption x 3" or 8-10 L per 20-minute session as rules of thumb.

- Spa at the limit, alone (L/100 km): MX-5 19, Golf GTI 32, GR Yaris 36, Civic Type R 43, E46 M3 40, Mustang GT 50,
  911 GT3 51, Corvette Z06 54, Huracan 59, Hellcat 71; a Nordschleife lap 3.8 L (MX-5) to 13.3 L (Hellcat).
- The engines behind it: lap-average BSFC 265-323 g/kWh, 25-31% efficient, full throttle 45-62% of the lap, mean
  power 48-62% of peak - a real petrol engine worked hard on a fast circuit.
- Verdict: no change. Mid-size cars match; big-power cars burn 20-40% more than owners report and the small NA
  MX-5 ~20% less, which is the pace (the lap is at the limit, owners mostly are not). The race page's limit note
  and the README say so; `test78` pins the BSFC, the efficiency, the full-throttle share, the real figures within
  +-35%, the 20-minute rate and fuel following power.

### Tyres against the real world (build 145)

After the brakes, the same check on the race's tyre temperatures. Real figures: pit-lane pyrometer guidance puts
street tyres at 60-77 C, UHP summer tyres 66-88 C and race tyres 77-104 C; Michelin rates the Cup 2 R at 70-100 C
(90 ideal), Toyo the R888R at 71-104 C; a Trofeo R owner saw 70-80 C by lap 10; PS4S-type road tyres go greasy
after 3-5 hard laps; front-heavy cars run hotter fronts and the outside tyre hottest; and a pit reading is 10-20 C
under the tyre on track.

- Six laps of Ashdown Park, alone, hottest tyre: GR Yaris 91, Golf GTI 94, Civic Type R 98, E46 M3 88, Corvette
  Z06 83, Mustang GT 96, Hellcat 110 (sport); 911 GT3 107 at the rear (semi-slick). A front-driver's rears 46-63;
  the left tyres hottest on a circuit of right-handers; within a few degrees of working temperature by lap 3;
  wear 0.08-0.18. Consistent with all of the above, so no change to the model.
- Unverified, and stated: an eco tyre on a light car runs cool (MX-5 45-62 C), and Spa reads a little cooler
  than a short circuit.
- `test77` pins the ranges, the axle and side differences, the warm-up, the heavy car's overheating and the wear.

### Brakes against the real world (build 144)

Asked whether street cars' rotors really reach 800+ C in two laps. The rise is right (a rotor's time constant is
two to three minutes, so it reaches working temperature in two or three laps, as drivers see), but the level was
200-350 C too hot on long fast circuits. Real figures: DBA puts track-day rotor cores at 450-600 C with surface
peaks to ~800 C; temperature paint at VIR read 460-550 C; a Cayman on R-compounds ~540 C; an M2 on a small track
~300 C; a road-type disc under a 5.5 t race truck 735 C.

- **Vented fronts on every brake type.** The basic disc was solid all round; nearly every road car's fronts are
  vented (an NA MX-5's are). `BRAKE_TYPE` gains `ventR` for the rears, solid on the plainer kits.
- **The hat in the rotor's mass.** The one-piece iron rotor's bell (0.3 to 0.6 D, 6 mm, plus its cylinder) is
  about a fifth of the part. The E46 M3's front rotor is now 10.3 kg, the MX-5's 4.7.
- **Vane heat transfer from a measurement.** The developed-turbulent duct correlation gave ~25 W/m2K in the vanes
  at 800 rpm, where they run at Re ~1e3. A radial-vane rotor measures 27.0, 52.7 and 78.3 W/m2K at 342, 684 and
  1025 rpm (J. Applied Sciences 8 (2008) 3583): the coefficient is now at least 0.076 per rpm.
- Front rotor, hot-lap peak, Spa / Nordschleife (C), before -> after: MX-5 841/942 -> 570/626, Civic Type R
  671/731 -> 636/700, Golf GTI 768/823 -> 658/711, GR Yaris 570/618 -> 536/591, 911 GT3 727/772 -> 685/748,
  Mustang GT 752/820 -> 712/795, E46 M3 877/953 -> 767/839, Corvette Z06 815/867 -> 777/839, Hellcat 876/945 ->
  840/919. Ashdown Park: every iron brake 315-411 C. Lap times unchanged.
- **What is left is the driver.** An energy count of the Spa lap puts ~8 MJ into each of a Hellcat's front rotors
  (45 kW on average), 4.7 MJ into an M3's, 1.7 MJ into an MX-5's, and the cooling balances it: the lap brakes at
  the limit into every corner, as a professional's would. Heavy fast cars driven that hard do cook their brakes;
  the guide and the README now say so. `test76` pins the ranges, the fade, the rotor masses and the two-to-three
  lap rise.

### A full-screen track view for phones (build 143)

- **⛶ in TRACK's live timing** moves the map canvas and the replay controls (pause, restart, speed, gauges) into
  a page that fills the screen, asks for real full screen and a landscape lock, and sizes the drawing to the
  screen's shape with at least 380 units of height for the live instruments. Where the lock is refused (iOS) and
  the phone is upright, an inner box turns a quarter (the browser will not transform a full-screen element), and
  pointer positions are mapped through the turn, so drag and pinch still pan and zoom the right way.
  ✕, Esc, leaving the browser's full screen, or another tab puts everything back.
- `test75`: an upright phone, a sideways phone and a desktop: landscape drawing, controls in the bar and none cut
  off, the replay running, panning through the turn, and ✕ restoring the page.

### The ⛶ FULL button is gone (build 142)

- It sat on the LIVE, DYNO and TRACK canvas and, once pressed, drew the engine cutaway whatever tab was open, and the
  "detailed" view it promised drew nothing extra (`drawPistonCutaway` took the flag and never read it). The button,
  its `fullscreen` state, its CSS and translation are removed. The RACE page keeps its own ⛶, which goes full
  screen as the race page.

### RACE: weather, brakes that carry their heat, a plan per car, the race report, a page of its own (build 141)

- **Weather** (`raceWetAt`): dry, damp, wet, rain later (the start drawn from the seed) or drying, and the air
  temperature; the track runs ~14 C above the air in the sun, at it when wet. Each `TIRE_TYPE` compound gains
  `wetKeep`, the share of its grip it keeps on a wet track (a road tyre ~0.7, a slick 0.36), and the race has two
  rain tyres of its own (`RACE_RAIN_TYRES`: intermediates, full wets) that overheat and wear on a drying line.
  Water and a cool surface take heat out of the tyres (`TYRE_RACE.hWet`, `hTrack`). A wet race also solves the
  pace grid down to grip 0.42 (`RACE_GRIP_WET`). Wet laps run 9-22% slower, the grippiest dry compounds losing most.
- **Tyre calls from the car's own laps** (`raceBestCompound`, `raceTyreCallPays`): a car changes to the compound
  that leaves it most grip when the time that wins back on its solved laps (`raceLapAtGrip`), over the laps
  left, beats the stop. A late shower can leave a car out on the wrong tyres on purpose.
- **Brakes carry their heat.** `brakeHeatStep` takes the car as an argument and `rotorCooling` the day's air,
  so the race runs the lap solver's rotor model all race long, and in the pit box. Fade feeds pace: a braking
  zone stretches toward its apex by fade now against fade on the solved lap. A Civic's fronts climb from 169 to
  475 C over ten laps of Ashdown Park, past the hot lap's 392; on pads that fade from 300 C it loses 0.8 s a lap.
- **A plan per car**: stops (auto, 0-3, none), push / normal / fuel save, the starting tyres, and the wet call.
- **The race report** (`raceReportCanvas`): classification with stints, a lap chart, lap times with the
  wetness shaded in, stints by compound, key moments. PNG and PDF, on the hot lap report's paper.
- **RACE has a page of its own**: the map and the panel move into a window-filling page (`openRacePage`,
  `closeRacePage`), sized to it (`sizeRaceStage`); ◀ SIM or Esc goes back, ⛶ goes full screen as the race
  page rather than the engine view. On a phone it stacks, map over panel.
- Tests: `test71` adds weather, carried brake heat and per-car strategy; `test72` the page, the report and a phone.
### The engine sound on the dyno and round the lap (build 140)

- The sound played on every tab, always from the live engine, so the TRACK tab's car went round to the
  sound of the dyno controls. `soundSource()` now picks what is heard: the live engine on **DYNO**, the
  lap replay on **TRACK** (quiet while it is paused), nothing elsewhere (the LIVE cutaway included).
- `trackSoundState()` turns the replay into an engine state: its recorded rpm, manifold pressure and
  throttle, with what a driven lap implies (DFCO on a lift, the limiter at the redline, a calibrated
  mixture, a warm engine, a turbo shaft spun to the recorded boost). `soundDrive()` takes that state
  instead of reading the live one.
- Blow-off is now the charge pipe venting: it holds the boost made while the throttle was open and vents
  once when the throttle shuts, however gently, instead of needing a 0.3 -> 0.1 snap in one frame. On the
  lap the boost is taken at the throttle's own recorded point (the manifold is interpolated toward the
  next one and had already fallen by the lift). A turbo hot-hatch blows off 18 times round the default lap.
- test74: the source per tab and the live level falling to zero off them; the replay's rpm, throttle vs
  braking and fuel cut in the sound; blow-offs round a turbo lap and none on an NA one.

### The GUIDE becomes a wiki (build 139)

- The 29-page manual is rebuilt as a **60-page wiki in 9 sections**: Getting started, How an engine works (new),
  Designing the engine, Breathing & boost, Knock, heat & wear (new), The car, The track, Scoring & career,
  Options & reference. Thirty-one pages are new, among them the four strokes, torque vs power, why engines have a
  redline, VVT, ignition, combustion, heat and EGT, friction, wastegates, superchargers, intercoolers, nitrous,
  fuels and octane, wear, emissions, the race (wrapping build 137's race page in the three levels), tyres, aero, brakes, suspension, elevation, a glossary and a calibration page.
- **Three levels on every page**: LV1 · REAL LIFE (how the part works on a real car, no maths), LV2 · IN THE GAME
  (the controls), LV3 · THE PHYSICS (the equations the code solves, with sources, and an orange limit note where a
  quantity is still fitted). The LV3 text was written from the simulation code and its figures re-measured, not
  carried over.
- **8-bit pictures drawn in code** (`GUIDE_ART`): 62 drawings on a 160 x 72 cell grid through `fitPixCanvas`, 53
  of them animated at 12 frames a second (the four strokes, cam and follower, header pulse and its reflection,
  turbo, wastegate, VGT vanes, Roots rotors, knock, friction circle, roll, racing line, crest). The loop runs only
  for the page in view while the GUIDE tab is open, and draws a still under `prefers-reduced-motion`. Each index
  entry carries its page's first picture as an icon.
- **Search** (every word must appear in a page's title, tags or text) and **cross-links** between pages
  (`<a data-gp>`), 261 of them.
- Two kept blocks had gone stale and were re-measured: the front-driver launch figures (a 215 hp kei: 7.48 s, then
  6.32 / 5.86 / 4.99 / 4.12 s with an LSD, sport tyres, slicks, AWD) and the diff trade (spool 0.1 s quicker to 100
  and 1.5 s slower a lap than a clutch LSD). They moved to new blocks with fresh Greek, as the block-per-paragraph
  rule requires, and `test41` now checks that the guide quotes the launch ceiling it measures (it pinned the stale
  0.33 g; the model gives 0.38). Retired with them: the old lap-lag limit (the lap has integrated the turbo shaft since build 118) and the old
  Known-limits list. New text is English for now and falls back cleanly in Greek; the level labels are translated.
- Pages that builds 136–138 changed were written against them: intercooler effectiveness from NTU, the ECU
  torque limit on the wastegate page, the race tyre windows and wear on the tyres page, the RACE tab.
- `tests/test73.mjs`: every page has its three levels and a picture, every picture draws and every animated one
  moves, every link lands, search narrows and says when nothing matches, the animation stops off the tab, Greek
  keeps its blocks and falls back to English, and nothing scrolls sideways at phone width (it caught wide tables
  doing exactly that: the wide column is now `minmax(0, 1fr)`).

### The ECU's torque limit as a tune point (build 138)

- **ECU TORQUE LIMIT (Nm, 0 = off)**, a new input on boosted engines. A torque-based ECU holds the engine to a
  calibrated torque (for the gearbox, the driveline, the clutch) by asking for less boost where the engine would
  make more: the flat plateaus makers quote across thousands of rpm are this, not the engine's own curve. Solved
  once per engine: at each rpm the boost at which the engine makes the limit, bisected on its own torque there; the
  wastegate, the vanes, a supercharger's bypass, the bench and the lap are all asked for no more than that. Like
  the boost taper it is a calibration, not physics: the engine below it is unchanged and only meets a lower target.
- **Factory presets carry it where the maker quotes torque as a plateau** over a speed range: GTI 350 Nm
  (1500-4400), FK8 400 (2500-4500), GR Yaris 360 (3000-4600), EcoBoost 170 (1400-4500), RS3 480 (1700-5850),
  TDI 320 (1750-3000), N57 560 (1500-3000). Engines quoted at a single peak (2JZ, EJ257, 4G63, RB26, the kei and
  city turbos, the truck diesels) carry none, and their mid-range over the makers' (Supra +14%, STI +10%, Evo +8%)
  is left showing.
- Result: the FK8 holds 400 Nm from 3000 to 5000 rpm (was 454 at 2500, +14%), the GR Yaris 360 at 3000 (was +3%),
  the RS3 480 from 3000 to 5000, the TDI 320 from 1500 to 3000. Factory tapers re-solved with the limits in place;
  every preset within 1% of its rating. The GTI's plateau still falls off from ~3500 rpm (330 Nm at 4000, the maker
  holds 350 to 4400): its taper starts at the maker's 1500 rpm torque peak by the calibration rule, which now has a
  limit doing the plateau's work; starting tapers at the plateau's end would need the plateau's end in the data.
- test48's GTI and TDI carry their limits, and its Supra and TDI tapers follow the presets.

### RACE: two to eight builds on one circuit, nobody driving (build 137)

- **A RACE tab.** Pick the cars (the build on the VEHICLE tab, garage cars, factory cars), the circuit, the laps,
  the grid (qualifying or reversed), the pit strategy (automatic or none), tyre warmers and a seed, then watch:
  the cars on the map, a timing tower, and each car's four tyre temperatures and wear, fuel and brakes. 1-100x,
  scrubbing, follow-a-car. A guide page, *The race*, says what is physics and what is a rule.
- **The race is computed, then watched.** Each car is loaded (`withBuild`, which puts the user's own build back
  exactly), its line optimised once, and its lap solved on that line at grip 0.72-1.00 x fuel empty/half/full
  (`raceCarModel`). The race loop (`raceInit`/`raceStepOnce`) runs every car on a 50 ms clock reading its speed
  off that grid, needs no globals, and records a timeline the page plays back. Solving on a fixed line takes
  11-60 ms; the line optimisation (0.6-3.5 s a car) is the cost, so 8 cars on the Nordschleife take ~1 min.
- **A standing start in the lap solver** (`simulateLap(key,{fromRest:true})`): the forward pass leaves point 0
  from rest and does not wrap. +3.3 s on a GT3 at Ashdown Park. Opt-in; no existing lap moves.
- **Tyre temperature and wear** (`raceTyreStep`): one lump per tyre, the loads from weight, downforce and
  lateral and longitudinal transfer, heat from slip work and rolling hysteresis, convective cooling. Each
  compound in `TIRE_TYPE` now carries a working window (`tOpt`, `tWin`) and a wear rate. Grip falls with the
  square of the distance from the window, twice as fast hot as cold, and with wear past a 70% knee. All fitted.
- **Fuel from the engine's own BSFC map.** Flow at each point = the power the lap spends there x BSFC at that
  rpm and MAP; idle flow off the throttle, more for a carburettor. The tank is per body class (`RACE_TANK_L`);
  the car sheds the fuel's mass as it burns.
- **Strategy, traffic, the driver.** Stops are planned from a solo practice run (the fewest the tank and tyres
  allow, or more if fresher tyres pay for the pit lane). A car is held up until it has a few km/h on a straight
  or into a braking zone; tow, dirty air, blue flags, pit loss, up to 0.6% lap-to-lap variation and mistakes are
  seeded rules.
- **The map drawing is shared** (`trackMapView`, `drawTrackSurface`), so TRACK and RACE zoom and pan the same way.
- Tests: `test71` (the engine: solo laps match the solver to 0.4%, fuel = power x BSFC, tyres from cold, seeds,
  traffic, pits, the user's build restored) and `test72` (the tab, end to end).
### The intercooler's effectiveness follows the charge flow; the small turbos' wheels (build 136)

- **Intercooler.** It took off the core's quoted share of the compressor's heat (small 0.62, large 0.82) at every
  flow. A heat exchanger's effectiveness rises as the flow through it falls, since each kilogram meets the same
  surface for longer: eps = 1 - exp(-NTU), NTU = UA/(m cp), with the cooling air's capacity large against the
  charge's. The quoted figure is read at the engine's peak revs at 1 bar of boost (the reference the turbo frames
  are characterised at), which fixes NTU there: not at the build's own boost, since the core is hardware and more
  boost runs it past its rating; UA is the two sides in series, the charge side's film coefficient following the flow as m^0.8
  (Dittus-Boelter) and the cooling side's not, balanced at the reference (the design rule for a gas-to-gas core,
  Shah & Sekulic). At a fifth of peak flow a small core takes off 0.88 of the heat, a large one 0.97.
- At the makers' torque peaks the charge arrives at ~30 C on the large-core cars (was ~50) and ~55 C on the
  small-core ones (TwinAir 95 -> 57, Alto 80 -> 56). With the wheels below, low-rpm torque against the makers':
  GTI -12% -> -2%, TwinAir -32% -> -11%, Alto -19% -> -5%. The Civic, at 1.6 bar on its core, runs it past its
  rating over the top: 308 hp (rated 316; it carries no taper).
- **The small turbos' wheels.** The 'small' class is a 54 mm wheel, a 2.0 L's (the GTI's IS20). The TwinAir's
  turbo is Mitsubishi's TD02H2 (49373-03000), whose compressor wheel the replacement catalogues list at 40 mm
  exducer and 29 mm inducer (the 0.72 ratio this model assumes). The Alto takes the same 40 mm, the size of IHI's
  RHF3, the frame of kei engines (marked unsure: which turbo this engine carries is not confirmed). The EcoBoost keeps its class: no
  published wheel was found, and it is the one most sensitive to it (96-158 Nm at 1400 rpm across 54-36 mm).
- **What the cooler charge shows on the bigger engines:** mid-range torque now reads over the makers' on the
  Civic (+14%), Supra (+14%), STI (+10%) and Evo (+8%). The hotter charge was hiding it; much of it is the ECU's
  torque limit (the FK8's 400 Nm is flat from 2500 to 4500 rpm, a calibration), which the model does not have.
- Factory tapers re-solved; test48's GTI, Supra, TDI and Alto (and its 40 mm wheel) follow.

### The lap is a hot lap: the brakes get one preparation lap (build 135)

- The lap solver's brake temperatures ran the lap over and over (up to six times) until the rotors' temperature at
  the line repeated: a race stint's rotors. The lap is a single hot lap, and the tyres are taken at the working
  temperature an out-lap gives them, so the rotors now get the same: they start from ambient, run one preparation
  lap at the hot lap's pace, and the hot lap is the second (BRAKE_PREP_LAPS).
- Short circuits: the front rotors start the hot lap ~270 C where they started at ~600 (a GT3 on the technical
  circuit 265 C and 451 C at most, against 639 and 702). Lap times move by at most 0.03 s (an E46 M3, 74.83 ->
  74.80 s on the technical circuit): settled, these rotors only just crossed their fade onset. The Nordschleife
  is unchanged (a V12 GT on steel still fades, 448.7 s against 445.3 unfaded): one lap there is long enough for
  the rotors to reach their working temperature within it.

### Knock compresses the charge the engine trapped, from where the valve closes (build 134)

- **The end gas's compression starts at IVC.** The knock trace compressed a cylinder full at intake pressure from
  BDC through the whole geometric ratio, whatever the engine had breathed. At low speed a late-closing intake valve
  has let part of the charge back out before compression starts (the integrated intake stroke, build 121, already
  charged the torque for it), and at the tuned peak the column has packed in more. Now the trace starts at the
  intake valve's closing, at the phase the cam phaser's full-load table chose, on the charge the torque is made
  from (computeVE's fresh air plus the residual mixed into it). One charge for the torque and the knock; nothing
  new fitted. Ported engines and the rotary keep BDC and a full cylinder.
- Result: retard at the makers' torque peaks GTI 16 -> 12 deg, Civic 15 -> 11, GR Yaris 11 -> 7, EcoBoost 6 -> 2,
  TwinAir 31 -> 29; low-rpm torque GTI -17% -> -12%, GR Yaris -6% -> -3%; the Civic reaches its rating on the hardware alone (305 -> 315 hp, rated
  316). NA engines run 0-3 deg retard at 2000 rpm (was 1-5) and their peak power is unchanged. Every factory taper
  still meets its rating within 1%.
- test40, with its reason: 2.5 bar on an over-flowed small frame now buys a little on a lap (61.04 -> 60.82 s; the
  choked compressor delivers less than its target, and the knock now reads the charge it delivers). Asserted
  instead: it gains under a third of what a frame that can feed the engine does (the medium frame, 0.74 s).
- **What is left on the small turbos, found and not yet fixed:**
  - the EcoBoost is now short on spool, not knock: 90% boost at 2200 rpm against Ford's 170 Nm from 1400;
  - the TwinAir still runs 29 deg retard at 1900 rpm, on a charge that arrives at 95 C;
  - two causes, both measured. The 'small' class is a 54 mm wheel, a 2.0 L's (the GTI's IS20); a 0.66-1.0 L engine
    runs at ~14% of its choke flow at the torque peak, at the island's 0.35 floor. IHI's RHF3 frame, the size
    kei and sub-1.4 L engines use, is ~40 mm (replacement-wheel listings), but which turbo each of these presets
    carries is not confirmed.
  - And the intercooler is a fixed effectiveness per core (0.62 / 0.82) at every flow; a heat exchanger's rises as
    the flow through it falls (more transfer units per kilogram).

### The turbine throat where A/R puts it; the compressor's island follows its speed line (build 133)

- **Turbine throat.** A/R is the volute throat's area over the radius to its centroid, and the throat was taken at
  the wheel's radius, so every turbine was 1.5-1.8x smaller than the frame it names. Now R = r_tip + sqrt(A/pi),
  the centroid of the section just outside the wheel tip. On its own this spools every turbo 200-600 rpm later:
  the bigger throat holds less back-pressure at low flow.
- **Compressor island.** It was an ellipse fixed at 62% of choke flow whatever the pressure ratio, so a turbo
  asked for low boost at low flow (spooling at low rpm) always read as the edge of its map, at the 0.35 floor,
  and drew about twice the power from its turbine. A wheel is most efficient at its design incidence, a fixed
  flow coefficient Q/(U D^2): the velocity triangles are similar, so the best flow and the island's width scale
  with the tip speed, and the island runs diagonally up the map as on a real one, up to the design speed (PR 2.2,
  where the model already starts its pressure losses); above it the inducer nears sonic, the speed lines steepen
  into choke instead of moving right, and the island stays as it was. This gives back the throat's spool delay
  (GTI low-rpm torque as before) and leaves the top of the map, and an over-flowed frame's penalty, unchanged.
- **The makers' compressor wheels** where a size is published: GR Yaris 56 mm, Civic Type R FK8 58 mm, and from
  forum figures (marked unsure) the Supra's CT12B pair 2 x 58 mm and the Evo IX's 16G 68 mm. The GTI's IS20
  (54 mm) is already its class. The FK8 on its 58 mm wheel makes 305 hp (rated 316) and holds 1.31 of its 1.6 bar
  at the limiter: it is now at its rating on the hardware alone and carries no taper (it was 413 hp).
- **RS3: no published stock wheel.** The 86 mm class was too big: the Stage 1 upgrade built on the stock
  turbo's footprint uses a 71 mm wheel, so the stock wheel is smaller. The preset takes the 71 mm class as that
  bound (marked unsure). It still makes ~255 Nm at 1700 rpm against the real 480: at that speed the exhaust
  manifold sits below boost pressure, so the frame is too big for 2.5 L there. That is the unknown wheel, not
  missing physics, and no size is fitted to close it.
- Factory tapers re-solved by the same rule; test48's GTI, Supra (and its 58 mm wheel), TDI and Alto follow.
- Tests, each with its reason: test49's petrol VGT left its known list (its vanes move again, the gap was the
  throat convention); its diesel step check is bounded at 22% instead of "no sharper than fixed" (12.4% ->
  20.3%): the ring is defined from the volute, so it is now 1.5-1.8x larger at both stops, the size class's
  shut ring is bigger than a TDI's, and the boost loop crosses unity gain later and steeper (test47's known
  threshold cliff, waiting on rings sized for the engine); test60 knows the FK8's 'boost-falls' (its 58 mm wheel at
  choke over the top; the wheel is from tuners' listings and the boost is unsure).
- The VGT note: with the throat corrected, the presets' open vane rings still have power to spare from mid-range,
  so the wastegate stays in the loop (the rings are the size class's, not the makers').

### The fuel's octane sensitivity; the end gas loses heat to the walls (build 132)

- **Octane index.** Douaud & Eyzat's delay correlation was fitted on the RON test, so it read a fuel's RON as if
  every engine ran the RON test's conditions. A fuel's resistance in a given engine is its octane index,
  OI = RON - K S (Kalghatgi, SAE 2005-01-0239): S = RON - MON is the fuel's sensitivity, and K is set by how hot the
  gas is when compressed, K = 0.0056 T_comp15 - 4.68, with T_comp15 the unburned gas's temperature at 15 bar on its
  own compression from the start of the stroke. K is 0 at the RON test (~836 K), positive in a hotter engine (the
  MON test, K = 1), negative in a cooler, boosted or direct-injected one (Kalghatgi measures -0.4 to -0.74 in DI
  engines), where a sensitive fuel beats its RON. S: pump and race petrol 10, E85 17, methanol 20.
- **The end gas loses heat to the walls.** The integral compressed the unburned gas adiabatically; it now loses
  Woschni's wall heat (the same correlation and wall temperature the intake stroke uses) over the chamber's surface
  (piston crown, pent-roof head, the liner swept so far), and so does the bulk gas that compresses it. Slowest at low
  rpm, where the gas has the most time, which is where knock was hardest.
- Result: boosted petrol engines run 10-25 deg less retard at low rpm. Low-rpm torque against the maker's: Civic -4%,
  RB26 -1%, STI 0%, Evo -1%, GR Yaris -9%, GTI -16%, Alto -21%, Supra +8% (before: -28% to -48%). Still short: the
  TwinAir (-36%, still knock-limited) and the EcoBoost (-40%), and the RS3 (-50%), whose large frame does not spool
  below 3300 rpm (next item). NA engines run 1-5 deg retard at 2000 rpm; their peak power is unchanged.
- **Factory tapers re-solved** by the same rule (gentlest taper from the maker's torque peak that meets the rating):
  peak power moved with the knock limit. The GTI and the Hellcat now exceed their ratings on the hardware alone and
  carry a taper (1500 rpm / 78%, 4000 / 85%).
- Not used: the lambda-dependent form of K (0.00497 T_comp15 - 0.135 lambda - 3.67) (the model's knock already carries the
  measured trend per unit of enrichment).

### Knock from the end gas's chemistry; the ECU's boost taper as a tune point (build 131)

- **Knock.** It was a points score set by hand (30 a bar of boost, 8 a unit of compression, 0.8 a degree of
  charge, -2.2 an octane, -12 for direct injection, more for rpm, coolant and alcohol), which left a 10:1 engine at
  2.4 bar on 98 RON at its best spark. Now it is the end gas's own autoignition: the integral of dt / tau over the
  unburned gas's life on this model's cycle (Livengood & Wu), tau from Douaud & Eyzat's published correlation
  17.68 (ON/100)^3.402 p^-1.7 exp(3800/T), unadjusted; the gas starts as the fresh charge mixed by enthalpy with the
  exhaust's residual, cooled by the fuel's latent heat under direct injection, and is compressed by the piston and
  the burn behind it until 90% has burned. The score the rest of the model reads is 40 x the integral: 40 is onset.
  The ECU runs best-torque spark where the gas survives it, and otherwise the most advance at which it just does, as
  far back as 37 deg past best-torque phasing (CA50 ~45 deg ATDC on a piston; it stopped at a fitted 6 deg BTDC,
  which at full load under ~2000 rpm left the end gas knocking at any spark). Kept: the measured trend of ~3 deg of
  knock margin per 0.1 of enrichment, the ignition system's margin, nitrous. Rotaries and two-strokes keep the
  previous score and spark law: the integral is a four-stroke poppet engine's cycle, and a Wankel's trailing pocket
  or a two-stroke's scavenged charge is not that gas.
- **What spark costs** is now the Wiebe burn's cycle efficiency at the phasing it gives (wiebePhasingEff), not a
  fitted 1 - 0.004 x (degrees off MBT)^2.
- Result: NA engines are knock-limited at full load low down and run best spark from mid revs (as real calibrations
  do); boosted engines are knock-limited across their range, which costs the midrange most (the gas has more time to
  ignite at low speed). Peak NA power is unchanged.
- **The ECU's boost taper**, two new tune inputs: BOOST TAPER FROM (rpm, 0 = off) and BOOST AT LIMITER (%). The
  wastegate target falls linearly between them; the steady boost solve, the turbo's shaft (0-100, the bench, the lap)
  and a supercharger's bypass all hold it. Reliability now counts half its boost stress where boost is still held at
  the limiter, so a taper buys reliability. Real ECUs pull boost back near the limiter for the rods, bearings, turbine
  and end gas: a calibration, not physics, and now one the user can change.
- **Factory presets carry their factory calibration**: the taper solved so peak power meets the maker's rating,
  starting no earlier than the maker's peak-torque rpm (marked in the preset; set BOOST TAPER FROM to 0 to see the
  hardware alone). Left off where the hardware is at or below the rating, or no taper from the torque peak reaches
  it (the RB26's 280 PS is a voluntary cap). test48's power RMS 15.4% -> 5.3%.
- **COMPRESSOR WHEEL (mm)** input: the maker's wheel instead of the size class, its housings scaled with it. Presets
  keep their size classes for now (see the open item).
- **Held back, with the reason:** the turbine throat taken at the volute centroid radius (it is taken at the wheel's,
  1.5-1.8x too small) and the presets' real wheel sizes. With the back-pressure that removes, the model's weak low-rpm
  spool shows through (an RS3 makes ~245 Nm at 2000 rpm on any frame, against a real 480 from 1700): low-rpm spool
  (pulse energy, twin-scroll housings, small modern turbines) is the next item, and the two return with it.
- The torque grid is shared between the 0-100 run and the lap (keyed on the builder, so a test harness's scaled one
  is its own); the knock search is remembered per operating point.
- Tests, each with its reason: test60's boost-falls compares with the ECU's target, and the 2JZ, TDI and Duramax left its known list;
  tests 44/46/60 do not count boosted engines with no taper at the limiter (full boost to the limiter is their
  calibration); test40 reads knock at best-torque spark (the ECU holds the controlled score at its target); test58's
  continuity is a rate per unit lambda; test63 asks the lap solver's braking step directly instead of sampling a lap;
  test62's gauge to 0.005 bar; test48's power budget 15.5 -> 10; test41 bands Supra 15 -> 17, STI 11 -> 13, M2 13 -> 14, RMS 9.5 -> 11 (the generic turbo's midrange).

### Live steering and power (build 130)

- **Steering wheel in live timing.** The front wheels' angle is kinematic (Ackermann) steering on the racing
  line, `atan(wheelbase / r)`, signed by the way the line turns and averaged over ±10 m so the 5 m radius
  does not jitter it. The wheel in the driver's hands is that times the **steering ratio**, a new VEHICLE
  input (8-22:1, default 15:1, saved with the car; older saves load as 15). Geometry only: no slip angle,
  so no understeer correction. A 911 GT3 at La Source: 7.4° at the road wheels, 111° at the wheel.
- **Engine power in live timing.** Crank power at each point: the drive force the lap spends, times speed,
  back through the driveline efficiency, capped at full-throttle power at that rpm (with the boost built);
  zero coasting, braking and mid-shift. Shown in hp and kW with a bar against the peak of the curve the lap
  drives (best-power mixture, a little above the as-tuned DYNO figure: 494 against 487 hp on the GT3).
- Both instrument sets, digital and analog, carry the wheel and the power. **test70** pins the steering
  against a known circle, its sign against lateral g, the ratio and its save, and power within the engine.

### The engine sound without the hiss (build 129)

- Most engines sounded like noise, the V12 and the turbo diesel worst. Measured by muting one voice at a
  time, it was three things:
  - **The intake roar was five times the exhaust** at full throttle (V12: 0.202 rms with it, 0.038
    without), mostly its broadband hiss. Build 127 scaled it against the wrong reference. Now about 13x
    lower, with less hiss in it; open stacks still roar louder than an airbox.
  - **Pulses ran together at high rpm.** Each one decayed over a fixed 4 ms, so a V12 at 7000 rpm made a
    steady pressure that the DC block removed, leaving only the noise riding on it: the V12 was quieter
    flat out than at cruise. Blowdown lasts a crank angle, not a time, so the decay now shrinks with rpm
    (its length at 2000 rpm, as before). The V12 flat out is now louder than its cruise and tonal.
  - **The diesel was all knock and whistle.** The live manifold reads low at a diesel idle, but a diesel
    has no throttle and traps atmosphere plus boost, so its pulses were far too weak and the 6 kHz knock
    ring (also now a fifth as loud) was most of what you heard. The turbo whine also passes 10 kHz near
    full shaft speed, where it is a squeal; ducting and bonnet lining absorb that range, so it now rolls
    off above 6 kHz. Turbo whine level 0.05 -> 0.03.
- With the roar no longer making up most of the level, the overall gain doubles to keep the loudness.
- test69's whine check now compares 20% and 40% shaft speed (the audible range) and also checks the roll-off.

### A soft limiter on the engine sound (build 128)

- With all the voices together, a race header on open stacks flat out (the ITB screamer) peaked at 1.27
  and would clip. The worklet's output now runs linear to 0.7 and eases into 1 above it.

### Whine, blow-off, intake roar and knock in the engine sound (build 127)

- Four voices that do not go through the exhaust, each from hardware the sim already models:
  - **Turbo whine** at the compressor's blade-pass frequency (6 full blades) from the live shaft speed
    (`shaftE`), its level with tip speed squared and lower on a closed throttle. **Supercharger whine**
    from the crank through a stated drive ratio and lobe/blade count (`SC_SOUND`: a Roots blower buzzes,
    a centrifugal whistles).
  - **Blow-off** when the throttle shuts on more than 0.15 bar: a 2.6 kHz hiss that lasts as long as the
    charge volume (`chargeVol`) takes to vent through a 25 mm valve, so a front-mount core hisses about
    2.5x longer than a small one. Never on a diesel: with no throttle there is nothing to surge against.
  - **Intake roar** at the runner's Helmholtz frequency (the one the breathing model tunes), excited by
    each induction pulse and scaled by flow (MAP x rpm); open stacks and ITBs loudest, an airbox or a
    compressor in the way much less.
  - **Knock** rings at the chamber's first circumferential mode, Draper's 1.84 c / pi B in burnt gas
    (6.1 kHz in an 86 mm bore). It replaces the diesel's generic click: a diesel rings on every pulse,
    twice as hard from cold and harder at light load (longer ignition delay); a petrol engine rings on a
    share of cycles that grows past `KNOCK_TARGET`.
- test69: each voice at the pitch its hardware sets, BOV length vs charge volume, runner and bore
  direction, shaft- and crank-following pitch, BOV only on a real lift from boost, knock thresholds.

### Load, lope and overrun crackle in the engine sound (build 126)

- Load only turned the volume up. `soundDrive()` now sets each pulse's strength from the blowdown at
  exhaust-valve opening: manifold pressure × the charge's heating (1/lambda, capped at stoich). A fuel cut
  leaves 12% (compressed air only); a diesel's unthrottled manifold makes a soft pulse at idle because it
  is lean (lambda ~4), not because it is starved. A stronger pulse is also raspier (a finite-amplitude
  wave steepens faster), so the tone changes with load. Level now scales with cylinder size instead.
- The lope is cycle-to-cycle variation from overlap, with an occasional partial burn, and it fades with
  load as well as revs: residual gas needs manifold vacuum to flow back into the charge.
- Overrun crackle: a carburetted engine (no DFCO) on a closed throttle above idle misfires its thin
  charge into the pipe, and while the pipe is still hot from the pull (an exhaust-heat envelope, ~1.5 s)
  the fuel lights there: a weak pulse, then a pop past the header that the system, the cat (a working one
  oxidises most of the fuel) and the silencer shape like any other sound. Injected engines stay quiet;
  anti-lag pops on any lift.
- test68: harder pulses louder and brighter, pops above the pulses and softer through a cat; full throttle
  vs idle, fuel cut, lean diesel idle, lope fading with load, DFCO quiet, carb crackle dying as the pipe
  cools, anti-lag from cold.

### The exhaust in the engine sound (build 125)

- Build 124 rang every petrol engine at one fixed pipe tone. Each bank's pulses now run the build's own
  exhaust: the primary rings at its quarter wave, c/4L at the gas's sound speed, from the `primL` the
  breathing model already tunes (so a race header cut for 8800 rpm, 500 mm, sings at 309 Hz where one cut
  for 6600, 659 mm, sings at 231 Hz). Its Q comes from the header's path-length spread `exhSigma`: 1.4 for
  a cast log, 4.2 for a sport header, 10 for a race one. The system behind the collector (`sysL`, open at
  the tailpipe, gas at about 0.65 of port temperature) adds its half-wave drone.
- The silencer is not in the breathing model (it only sees back-pressure), so `SILENCER` states it: a
  chambered can on a stock system, a straight-through one on sport, next to nothing on race. A cat
  absorbs the top end in proportion to its restriction, and a turbine muffles both top end and level.
- Stock systems, cats and turbos are now quieter than before and race headers louder; the overall gain
  is recalibrated so a sport system matches the old loudness.
- test67: the primary rings at c/4L and its harmonic stands out of the spectrum, a header cut for higher
  revs is shorter and higher, ring follows path spread, and stock < race, cat < decat, turbo < NA in
  level and brightness.

### Engine sound from the firing pulses (build 124)

- The note was one sawtooth at the firing frequency, so every engine with the same firing rate sounded
  the same. It is now an AudioWorklet that keeps its own crank clock and fires each cylinder at its slot in
  `firingOrder()` (the order the LIVE bank draws), sending the pulse into its bank's exhaust: one channel
  for an inline engine, two, panned left and right, for a V or a boxer. Each bank rings its own resonator
  and saturates on its own. Nothing knows what a V8 is: 1-5-4-8-6-3-7-2 fires the banks A-B-A-B-B-A-B-A,
  and the burble falls out of that. Diesel, 2-stroke and rotary get their own pulse shape; the lope
  jitters pulse timing and strength at idle instead of wobbling the volume.
- The worklet is inline (blob: URL, falling back to data: from a file:// page) so the app stays one file;
  a browser without AudioWorklet keeps the old note.
- test66 renders it offline: every preset audible and unclipped, the pulse rate is the firing rate, a
  cross-plane V8's banks are uneven while an I4, I6, even-fire V6, V12 and rotary are even, and a V or a
  boxer is stereo while an inline engine is not.

### Real circuits (build 123)

- **22 real circuits** under a new REAL CIRCUITS group in the circuit menu: COTA, Brands Hatch GP,
  Hungaroring, Catalunya, Hockenheim, the Indianapolis oval, Albert Park, Hermanos Rodríguez, Gilles
  Villeneuve, Monza, Nürburgring GP, Bahrain, Interlagos, Sepang, Shanghai, Silverstone, Sochi, Spa,
  Red Bull Ring, Suzuka, Yas Marina and Zandvoort.
- `tools/import-real-tracks.mjs` builds them offline from three open sources: the TUM racetrack
  database (centreline and **measured** width, LGPL-3.0), georeferenced by a rigid fit onto
  bacinger/f1-circuits or OpenStreetMap (1.2-7.4 m RMS; Yas Marina 13 m), with heights from EU-DEM /
  USGS 10 m / SRTM through OpenTopoData, median-filtered and smoothed over ~60 m. The output,
  `tracks/real-circuits.js` (~200 KB), is loaded as its own file and cached by the service worker
  (cache v4); the app runs without it.
- Width comes through the existing `wprof` path, one multiplier per control point, so the physics is
  unchanged. The circuits are not passed through the GPS denoiser: TUM's centreline is already smooth,
  and denoising it again cut 1.3 % from every lap. Lengths land within 0.3 % of the official figures;
  Spa rises 103 m (real 104), Red Bull Ring 68 m (65), Interlagos 41 m (43), Suzuka 42 m (40).
- **test65** checks every real circuit: official length within 1 %, closed centreline, measured width,
  published elevation changes, flat circuits flat, and a lap that solves (Monza the fastest road circuit,
  the oval faster still). test32/38 accept a measured constant width (the oval), and test34 accepts a
  real circuit that is genuinely flat.

### The charge heated as it is drawn in; the valve's flow coefficient from Taylor (build 122)

- **The first law in the cylinder.** Build 121 integrated the intake stroke with the cylinder compressed as a
  fixed mass (p ~ rho^gamma) while gas poured in. Filling a volume from a plenum heats what is in it by the flow
  work (a vessel charged from a reservoir ends at gamma x its temperature), so the fill was overstated 5-10%.
  Now d(m cv T) = cp T_in dm - p dV + Q, starting from the residual the exhaust stroke left in the clearance
  volume at the temperature the cycle trace gives it after blowdown (~1150 K), and the walls' heat in at
  Woschni's gas-exchange flux (C1 6.18) to his 450 K wall. The heating itself is small (0-2%); the flow work
  is the large term.
- **Two stand-ins removed** where the stroke is integrated: veAmp's flat 0.95 ceiling and CAM.ampMul's fitted
  +4%/+8% cam bonus (the late-IVC charge it stood for is in the integration since build 121). Rotaries and
  two-strokes keep both.
- **The curtain's discharge coefficient** was a flat 0.6 at every lift, which averages ~0.3 over the event
  against the 0.42 mean flow coefficient the model takes from Taylor for the same valve (inletMachZ). Now it is
  the coefficient whose average over each cam's lift event, on the curtain-or-throat area, is Taylor's
  min(0.42, 1.5 L/D): one published figure for the valve, used the same way twice.
- **Result:** NA power RMS ~7% (F20C -8%, S54 +7%, GT3 -1%, Coyote +1%, F140 -3%, Huracan -8%, LS7 +8%); the
  runner's tuning orders again (long 5300, medium 5800, short 6050 rpm on the 1.6 archetype). Turbo engines are
  back near their build-121 overshoot (Supra +34%, RB26 +36%, GR Yaris +25%): the open boosted top end.
- **Known gaps, named:** the Aygo's 1KR-FE joins the limiter list in test60 (75 hp at its 6500 limiter, real 68
  at 6000), and the 1.6 Sport NA archetype test44's (as test46's); test48's Supra cap 33 -> 35.

### The intake stroke integrated; the driver holds a gear into the brakes (build 121)

- **The charge's momentum.** A late-closing intake valve was charged as pure crank-slider geometry (everything
  displaced after BDC pushed back out), repaid only by the tuned wave. The air in the runner has mass: it is
  still moving at BDC and keeps filling the cylinder until the cylinder's pressure stops it, more so the faster
  the engine turns, which is why race cams close late. Now the stroke from TDC to IVC is integrated as a lumped
  column, valve and cylinder (rho L du/dt = p0 - p_cyl - Borda loss at the curtain, Cd 0.6, sin^2 lift - the
  damping a flow rig measures on an intake tract, Q 4; the cylinder filled adiabatically). The same column and
  cylinder are the Helmholtz resonator, so tuning comes out of it too. A cam phaser takes, at full load, the
  phase that fills best. Tabulated once per engine.
- **NA engines:** power RMS vs the makers ~10% -> ~6%. LS7 (Z06) -17% -> +8%, 4A-GE -16% -> +7% (torque peak
  4600-5200, real 5200), S54 +17% -> +9%, Coyote +12% -> +2%, B6 exact. Turbo engines +3-5%; the RB26 and the
  diesels (no cam phaser, so the old geometric loss hit them hardest) +15-20%.
- **Inputs fixed:** the intake runner type where the hardware is known and the 320 mm default was wrong: the
  diesels' compact manifolds and the RB26's individual throttles short, the EJ257's boxer manifold long (marked
  unsure). The compact turbo petrols' runners were left at the default: not known well enough to set. The 1993
  2JZ-GTE has no VVT-i (Toyota added it for MY1998); it changes nothing at peak power.
- **Known gaps, named:** turbo engines still read high at the top (item under investigation: compressor sizes
  looked up, GR Yaris 56 mm, FK8 58 mm, CT12B 2x58 mm, IS20 54 mm, 16G ~68 mm; on their own they do not close
  it); the 4A-GE, the 1.6 Sport NA archetype and the Duramax now peak at the limiter, power creeping ~1% over the
  last 10% where real engines fade; the V12 archetype reaches 15.8 bar BMEP against a real-engine ceiling of 15.
  The heat the charge takes from the ports and valves as it is drawn in is not modelled yet and would take some
  of the new fill back from every engine: next. Re-baselined, each with its reason: test48 power RMS 14 -> 15.5,
  Supra cap 30 -> 33, Alto 20 -> 22; test47 NA BMEP budget 1 -> 2, the 2.5 Turbo I5 archetype held at 26.5 bar;
  test46 limiter budget 2 -> 3; test60's known list (the N57 left it). test62's boost gauge may read under full
  boost at full throttle where the shaft is spooling back (since build 118).
- **Upshift look-ahead.** Before changing up the driver runs on both ways, holding the gear or shifting, to the
  braking envelope, and takes the quicker. Laps up to 0.08 s quicker, never slower (Hellcat on Cape 15 -> 11
  shifts). The replay shows the held gear.

### Turbo lag at a fifth of the cost; re-baselined checks (build 120)

- The lap's turbo walk (build 118) added 1.3 s to a Nordschleife solve: it re-ran the shaft from rest and
  stepped it every 2 ms. Now the shaft starts settled where the car is fastest (flat for a while, so spun
  up to what the revs support) and one walk is the lap-to-lap state: identical laps on all 15 turbo
  presets. And the lap steps it every 10 ms (no lap moves by more than 0.01 s against 2 ms; the 0-100 run
  and the bench keep 2 ms). A turbo Nordschleife solve 1.36 -> 0.27 s; GPX import + solve 3.8 s.
- **Lap per Dollar** target 73.0 -> 70.0 s: build 117 took the flat shift charge out (laps 1-2 s
  quicker) and a 112 hp kei car got under 73.0 at 72.7 s. The reference build does 65.9 s.
- test34: on the 150 m circle with 40 m hills (grades to 53%) the vertical load is past the bump-stop
  cap, the slope itself takes load (cos 28 deg) and tyre drag slows each descent, so the fastest point is
  3.5% under the 20 m case; it still has to beat the flat circle.

### Tyre cornering drag (build 119)

- A tyre makes its side force by running at a slip angle, so the force leans back against the travel by
  that angle: drag Fy alpha = Fy^2/(CC Fz), summed over the tyres (m ay)^2/(CC N), with the cornering
  coefficient CC 0.2 per degree (Gillespie, ch. 10), linear to the limit (the least it can cost). It is a
  resistance on the power, in a shift's coast and in the throttle the replay and the turbo's shaft read,
  and it helps the brakes into a corner. At the limit it is about 0.09 g, several times the aero drag at
  corner speeds. The racing line's optimiser solves with it too.
- Laps 0.3-0.8 s slower (911 GT3 Cape 64.71 -> 65.00 s, MX-5 Ashdown 80.72 -> 81.50 s).

### Turbo lag on the lap (build 118)

- The lap gave a turbo its full boost wherever it was flat, as if the shaft were always spun up. Now the
  shaft (advanceShaft, the one the 0-100 run and the bench integrate) is run along the solved lap in time
  order, at each point's revs and throttle, until it repeats lap to lap: boost bleeds off on a lift, under
  braking and through a shift, and builds back on the power. The torque the boost there gives, against
  full boost, scales the drive and the forward pass is solved again (twice: the throttle depends on the
  drive available). The replay's boost gauge shows the boost the shaft has built.
- **Result:** these turbos spool fast (a Supra's shaft is 3.2e-5 kg m^2) and the corner exits where the
  boost is still building are mostly traction-limited, so lag costs 0-0.08 s a lap on the technical
  circuit (WRX STI 0.08, GR Yaris 0.07). A shift skipped because the braking point came first can make a
  lap up to 0.04 s quicker: the driver upshifts at the best-force point even just before braking, where a
  real one holds the gear to the limiter (open).
- The torque grid is built once per engine (0.15 s) and reused by every lap.
- Fixed in build 117's shifts: the forward pass's second time round (for the lap's wrap) saw every point as
  off the power, so it dropped the replay's shift marks and the gear state across the line.

### Brake heat split from the hydraulics; gear shifts in the lap solve (build 117)

- **Brake heat split.** The heat each axle's rotors took was the ideal load split at every deceleration,
  floored at 50/50, so a light lift on a rear-engined car put half the heat into its small rear rotors: the
  911 GT3's rears ran hotter than its fronts (650 vs 512 C on Cape), the Huracan's too. Now the hydraulics
  set it: both axles see the same line pressure, so the pistons and rotor radii fix the front share (GT3
  0.73, Huracan 0.64), until one axle's tyres reach their grip at the load the transfer leaves them; ABS
  holds that axle there and the other takes the rest. GT3 fronts 653 / rears 416 C, Huracan 659 / 600 C.
- **Gear shifts.** Every gear change, up or down, was charged half a shift time after the lap was solved,
  and the clock spread it over the replay. Now the forward pass carries the gear: an upshift on the power
  cuts the drive for the gearbox's shift time and the car coasts against drag, rolling resistance and the
  slope for as far as it travels meanwhile (the last step only for the share of it the shift lasts); a
  downshift, made braking or lifting, costs nothing, and on the power the driver keeps the gear just
  selected. The SHIFTS cell shows the difference to the same lap with instant shifts: a 2JZ coupe on
  Riverside 2.45 -> 0.54 s, a PDK 911 GT3 0.25 s. The replay's throttle reads zero mid-shift.
- The manual's 0.35 s shift time is a driver's figure (a quick hand shift, clutch to clutch), not derived:
  it stays an input.
- test62's replay clock is the plain integral now.

### Engine breathing: valve overlap and exhaust waves (build 116)

Found checking why the Lancer Evo IX felt lethargic (0-100 6.8 s against a real 5.0): its engine made
242 hp of its 286.
- **A turbo's boost was read as reverse flow.** The flow across the valve overlap was driven by the exhaust
  wave less the exhaust back-pressure, leaving out that a boosted intake sits at the boost: an Evo at
  1.3 bar, its turbine holding about that in the manifold, lost a quarter of its charge. Now the intake's
  pressure is in the balance, and what blows through can at most refill the clearance volume (1/(CR-1)).
- **The overlap's flow area was a constant.** OVERLAP_LIFT held both valves at 15% of full lift across the
  whole window on every cam: a 72-degree race cam's lift at TDC, four times a road cam's. Now the mean of the
  smaller curtain over the window, from each cam's duration and overlap (sin^2 lift), with a curtain's
  discharge coefficient 0.6 (Heywood). It had cost every NA engine 10-12% to reverse flow.
- **The exhaust wave's pipe friction was a constant.** 0.35 per metre, about 20x what the boundary layers
  take (Kirchhoff: sqrt(omega nu/2)(1 + (gamma-1)/sqrt Pr)/(r c)); a tuned header's suction now arrives
  at 0.13-0.16 bar.
- **Result:** Evo IX 290 hp (real 286), 0-100 5.2 s; Huracan 625/602, GT3 529/493, 812 831/789, LS3 408/430,
  S2000 237/240. Still short: Z06 417/505, 4A-GE 108/128, the rotaries (port breathing, queued). Turbo
  engines now read high at the top (Supra 410/320): they hold full boost to the limiter, where real ECUs
  taper it.
- Tests re-baselined with reasons: test46 (scavenging floor 2%), test40 (over-flowed frame against one that
  feeds), test43, test35, test48 (power RMS 14, Supra and S54 named), test60 (812 flat top), test61 (812
  launch listed; RS3 and Duramax fixed), test63, Club Sprint reliability 50.

### Each car's own minimum-time racing line (build 115)

From the driving review. The line was one minimum-curvature shape for every car, bent by a fitted late-apex
bias (3 x how open the next 90 m were), and the review found the geometry under it was not sound either.
- **The car's width:** its centre now comes no closer to an edge than half the width over its tyres.
- **The curvature it minimised was not curvature.** Sum |Q''|^2 is ~ length^2 x turn per node, so a shorter
  line scored better: a 150 m circle was driven at 145 m, on the inside. Now sum kappa^2 l.
- **The centreline had kinks.** A uniform Catmull-Rom through unevenly spaced control points overshoots and
  nearly cusps (a 25 m corner carried 4 m kinks), and stepping it evenly in its parameter bunched the
  samples. Now a centripetal Catmull-Rom (cannot cusp; Yuksel et al. 2011), resampled every 5 m.
- **The line's radius** is now the offset curve's own (from the centreline's curvature and the offset's
  slope and bend), not a circle through points 3 either side: that 30 m chord rounded off curvature peaks
  the car still has to drive, and through the neighbouring points instead the radius was all noise.
- **GPS traces** (the Nordschleife, imported tracks) are smoothed only within the receiver's 2.5 m accuracy,
  so their noise stops inventing corners.
- **Minimum time, for each car:** from minimum curvature, the line is moved by smooth bumps; the car's speed
  is re-solved only where a move can change it (out until the speeds rejoin the solved ones), with the lap
  solver's own per-point physics, and every move that makes the lap quicker is kept. Late apexes come out
  of it where a corner opens onto a straight (2.3 m later onto the long side of a test rectangle, 2.3 m
  earlier onto the short one) and the fitted bias is gone. 0.2-0.4 s per car per circuit, ~3 s on the
  Nordschleife, cached per car.
- **Laps:** 911 GT3 Nordschleife 7:25 -> 7:01 (real 7:12.7 on the 20.6 km layout; this trace is 20.2 km), Riverside 63.5 -> 59.5 s.
- **The lap solver's steps are functions of a point** (ceilAt, brakeFrom, accFrom) so the optimiser runs the
  same physics; the gear search is tabulated per 0.05 m/s.
- **GT3 preset:** a splitter and lip for the real car's wing and lip (aero marked unsure).
- **The live engine readout is hidden on the TRACK tab**, which has its own instruments.
- Tests: test32 (centreline comparison on the car's line; each car its own line), test38 (late apex on a
  controlled rectangle; never slower than minimum curvature), test34 (top speed may plateau at the bump
  stop), test36 (Ring reference on semi-slicks), guide text in both languages.

### The lap brakes at the limit (build 114)

- **A solver bug, found reviewing the driving model.** The lap's backward (braking) pass read the
  friction circle at each point's cornering ceiling instead of at the speed it was solving for. At the
  ceiling the tyre is all used sideways, so almost no braking was left, the pass fell back to its
  0.1 m/s2 floor, and the car crept into corners. On the Nordschleife a 911 GT3 rolled 250 m at 82 km/h
  down a 13% hill into a 42 m corner; on a test, 281 of 486 braking points used under 90% of the grip
  there was. Now it iterates the grip at the speed being solved.
- **Laps 6-22% faster:** 911 GT3 Nordschleife 8:22 -> 7:25 (real 7:12.7 on the 20.6 km layout),
  Riverside 78.4 -> 63.5 s.
- test63 checks that inside every braking zone the car slows at 90%+ of what the tyres and brakes allow
  at its speed (fails 281/486 on the old solver). Challenge targets re-set with the reference margins
  (Club Sprint 80.5 s, Grand Prix Pace 61.2 s, Lap per Dollar 73.0 s; Under Seven back on the supercar
  body). test30/32: the authored "light car wins the technical circuit" dropped (the bug had held it up;
  the relative claim stays), the spool's lap loss checked as 1% not 1 s.

### Brakes from the hydraulics, and pressure build-up (build 113)

- **The brakes' peak deceleration was a fitted figure** (1.05-1.95 g per kit, x a rotor factor). It held
  every steel-braked small car at 0.89 g, short of its own tyres, so they stopped in 43 m against a
  real ~37-42, and it gave kits a single-stop advantage real road brakes do not have.
- **Now from the hydraulics:** per wheel, 2 pads x pad mu x line pressure x piston area x the friction
  ring's effective radius (0.4 D), over the tyre radius. Catalogue caliper sizes per kit (a sliding
  54-57 mm single piston, an opposed 4-pot, a 6-pot), pad mu 0.38-0.45, ~100 bar of line pressure in
  an emergency stop. Every factory car's brakes out-pull its tyres (1.3-2.9 g of brake against
  1.0-1.4 g of tyre), as road brakes do; kits differ by heat, fade headroom and pad.
- **New HEAVY-DUTY brakes** (twin 60 mm pistons) for the pickups: car calipers gave a 3.4 t Silverado
  HD 0.60 g.
- **Pressure build-up:** the stop's deceleration rises over 0.2 s (Limpert: 0.2-0.3 s with a booster),
  ~2.8 m from 100 km/h. 100-0 now: Aygo 39.1 m, Fiesta 40.4, GTI 36.0, M3 35.7, GT3 31.1, Silverado
  39.5. (On a lap the build-up costs ~0.01 s a braking zone and is left out.)
- test63 checks every factory car's brakes reach its tyres, and small cars / the GT3 against published
  100-0 ranges. The replay's brake bar is the share of the system's line pressure.

### Analog gauges and a boost gauge in live timing (build 112)

- **GAUGES: DIGITAL / ANALOG** beside the replay controls (remembered). Analog draws a rev counter
  (thousands, red from the redline, gear in its face), a speedometer scaled to the car's top speed,
  vertical pedals, the g-meter and the brake temperatures.
- **Boost gauge** on turbo and supercharged engines, in both sets: manifold pressure against atmosphere,
  vacuum below zero. The replay records it per point (steadyMapAt): a share of full-throttle drive wants
  that share of full-throttle pressure, 1 + boostAvail(rpm), no lower than a closed throttle holds
  (mapTarget's own throttle law, floor 0.12 bar abs); a diesel has no throttle plate. Steady boost:
  the lap has no turbo lag yet (queued).
- The digital set's g readout no longer overlaps the brake line. test62 checks the gauge reads the
  engine's own boost at full throttle, pulls vacuum on a closed throttle, stays at zero on an NA engine,
  and that the option switches.

### Tyre grip on asphalt, and the friction ellipse (build 111)

- **Cornering read 10-20% high.** On sport tyres the cars pulled 1.02-1.11 g on a skidpad against the
  published 0.87-1.00 (an E46 M3: 1.09 g against Car and Driver's 0.87), and the 911 GT3 on Cup 2s
  1.31 g against ~1.10. Eco tyres already matched. The sport, street, semi and slick figures had been
  set nearer test-rig values (abrasive belts grip ~15% harder than road asphalt).
- **But lowering them slowed every launch** (Corvette 0-100 +32%), while braking and acceleration had
  matched. That is a real mechanism the model lacked: **a tyre grips harder along its length than
  across it**, peak longitudinal force 10-20% over peak lateral (Milliken & Milliken, RCVD ch. 2).
- **Now:** the compound mu is the lateral figure, on asphalt: eco 0.90, street 0.95, sport 1.00,
  semi 1.13, slick 1.30 (drag radial unchanged at a prepared strip's 1.70). Braking and traction take
  1.15 of it, and combined use follows the ellipse.
- **Result:** sport-tyre skidpads 0.90-0.98 g, the GT3 1.11 g; sport cars' 0-100 and 100-0 unchanged;
  laps ~6% slower. Challenge targets re-set with the reference builds' margins (Club Sprint 94.5 s,
  Grand Prix Pace 70.5 s, Lap per Dollar 83.5 s); Under Seven keeps 7:00 with the reference V8 moved
  to the hypercar body (6:54). test41: M2 cap 11 -> 13%, RMS budget 9 -> 9.5, the kei grip ladder
  checked as shares of its time.

### Brake cooling from the rotor's real airflow (build 110)

- **The rotors cooled too slowly.** A 911 GT3's front rotor took 200 s to go from 600 to 300 C at
  150 km/h, and carbon-ceramics ~100 s. The cooling had three faults: the faces saw half the car's
  speed in a flat-plate correlation; the vanes were counted as 0.8 of extra face area in the outside
  air (and radiated, though they face each other); and no car had brake ducts.
- **Now, from Limpert (Brake Design and Safety):**
  - faces and rim at the car's speed, h = 0.04 (k/D) Re^0.8 (laminar 0.70 (k/D) Re^0.55 below Re 2.4e5);
  - the vanes as a centrifugal pump, 0.0158 n sqrt(Do² − Di²) m/s at wheel rpm n, losing heat as a
    short duct does, h = 0.023 [1 + (dh/l)^0.67] Re^0.8 Pr^0.33 (k/dh), capped by what the air passing
    through can carry (NTU);
  - radiation from the outside surfaces only;
  - big-brake and carbon kits bring a 76 mm duct to the front rotors, its flow from the car's dynamic
    pressure against the hose's standard losses (K 2.5).
- **Result:** 911 GT3 600→300 C at 150 km/h in 99 s (was 200), Huracán 52 s (was 100), MX-5 77 s
  (was 158). Peak front temperatures on a Nordschleife lap: 911 GT3 483 C (was 736), Huracán 577 C
  (was 792), M3 741 C (was 857). test63 checks the vanes, the duct and the 911's cooling time.

### Tyre grip from load, not from three multipliers (build 109)

- **Grip was a stack of fitted factors:** the compound's μ × a chassis grip factor (0.92-1.30) × a
  suspension factor (0.95-1.10) × a width bonus (up to +7.5%). They stacked to μ ~1.7 on a supercar on
  semi-slicks (a 23 m 100-0 against a real ~31) and pulled economy cars down (48 m against ~41).
- **Now it is the tyre and the load on it.** Load sensitivity: μ = μ_ref (Fz/Fz_ref)^−0.15, about 10%
  less per doubling of load. The reference load is 60% of the tyre's rating, and the rating follows the
  tyre's air volume (π/4 (D² − d²) w at ~16,300 kg/m³, within 3% of real load indices). So a bigger
  tyre, a lighter car, and less weight thrown onto the outside tyres grip harder, by one mechanism.
- **Cornering:** lateral load transfer m·a_y·h/t over the axle's **track width** (new, per chassis), and
  **camber**: the outside tyre's static camber plus the body roll the geometry does not recover, against
  a best angle of −1.5° at 1.5% per degree. Suspensions are now a roll gradient and a static camber
  (comfort 6°/g at −0.5° … race 1.5°/g at −2.5°). The lap solver iterates cornering speed and grip.
- **Effect:** 100-0 coherent (GT3 27 m, Aygo 43 m, 812 32 m against ~31, ~41, ~31.5). Skidpad grip is
  still 5-15% above published figures, and 0-100 slower for rear-drivers that lean on traction
  (test48 8.7% own power). Race-prepared builds lost 5-8% of lap time; the challenge targets were set
  under the old grip and are re-set with the margins they had (Club Sprint 89 s, Grand Prix Pace 66.0 s,
  Lap per Dollar 78.4 s); Under Seven at the Ring keeps 7:00 with a 600 hp supercar as its reference.
  The fast-circuit check is now relative, and the Supra, M2 and Hellcat are named for traction.
- Next for grip: the compound μ values against skidpad data, and the brake pressure build-up.

### Brake temperature, live on the track (build 108)

- **Brakes have a temperature now, and fade comes from it.** Each rotor is sized from its diameter
  (friction ring 0.6-1.0 D, ~9% of D thick vented and 70% solid, ~4.5% solid; rears 0.9 of the fronts)
  in grey iron or carbon-ceramic. It is heated by what the brakes take out of the car (m·a·v, shared by
  the axle loads while braking, 90% into the rotor) and cooled by convection (turbulent flat plate,
  Nu = 0.037 Re^0.8 Pr^⅓, air at half the car's speed; vanes add 80% area) and radiation. Pads lose
  friction above their onset: street 400 °C, performance 550, track 650, carbon-ceramic 1000, to the
  same 35% the stops always allowed. This replaces the fitted fade budget (1.1 MJ × a factor).
- **On the lap** the solved profile runs through the rotors lap after lap until the temperature at the
  line repeats (sustained running), fade feeds back into the lap, and the replay carries it.
- **Live:** the instruments show front and rear rotor temperature, blue cold, green working, yellow near
  the pads' onset, red past it with the fade in %; the brake bar turns orange while fading. The lap panel
  shows the lap's peak and the worst fade.
- A single stop from 100 km/h no longer fades (it never should have), which exposes the fitted grip
  multipliers: the archetype supercars on semi-slicks (μ ~1.7) stop in ~24 m, named in test47; the
  tyre item is the fix. test63's diff check now compares the straight-line braking ceiling with fade
  off, which is what it is about.

### Spinning parts, and the energy a launch takes from the flywheel (build 107)

- **The car now spins up its engine and wheels as it accelerates.** The effective mass in a gear is
  m + [I_wheels + I_engine·(gear × final)²·η]/r² (Gillespie): 15-40% more than the car in first, ~10%
  in third. It applies while the tyres hold; when they slip the surplus only spins the wheels and the
  car gets the tyre's force over its own mass. The engine counts only while coupled (not mid-shift,
  not on a slipping clutch or a converter below stall). Same in the lap solver.
- **Engine inertia is derived.** It was a feel for how the live bench revs (a 6.2 V8 got ~1.0 kg·m²,
  about three times real). The flywheel is now sized by the clutch, and the clutch by the torque it
  carries (1.3× peak; two faces, μ 0.3, 0.25 MPa, inner/outer 0.65), plus cover and crank shares:
  ~0.10 kg·m² for a 2.0, ~0.23 for a V8. **Wheel and tyre inertia** come from the fitted tyre size.
- **The clutch launch draws on the flywheel.** The clutch passes what the tyres can take up to its
  capacity, and where that is more than the engine makes the flywheel slows and gives up its energy
  until the clutch locks.
- **Effect:** 0-100 is honestly slower. test48 RMS 4.8% → 6.2% (power-matched 7.7% → 9.2%); real cars
  in test61 21.1% on own power, 11.4% power-matched (the car alone, unchanged). test41's harness now
  gives each power-matched car the flywheel of its matched torque (a 64 hp kei was spinning a 3.0 six's
  flywheel), and its budgets are set at today's state with the Supra and STI named: the 5% it met
  before was met with no spinning mass, so another term was compensating. Candidates: the manual
  gearbox's fitted 0.35 s drive cut and the traction multipliers. The RS3 is back on test61's list
  (its engine's late boost; the added mass takes it over 25% again).
### Pixel-art car and engine (build 106)

- **The car, side on**, at the top of the VEHICLE tab, drawn from the build rather than chosen from a
  gallery:
  - each of the 13 chassis has its own silhouette
  - the length comes from the wheelbase, and a real car uses its own wheelbase
  - the wheels come from the rim and tyre sizes, and the ride height from the suspension
  - the splitter, front wing, lip, rear wing, undertray and diffuser are drawn when fitted
  - the brake calipers are coloured by brake type, and the driven wheels have green hubs
  - a green block marks the engine in front of the cabin, behind it, or behind the rear axle, from
    the same engine position the weight split uses
- **The engine, from outside**, at the top of the ENGINE tab, following the form as you edit:
  - an inline is drawn side on and a V or boxer from the front, so the bank angle shows; a rotary is
    drawn as its stack of housings
  - bore and stroke set the block's proportions, and the cam sets the valve-cover colour
  - induction: carbs, sidedrafts, ITBs, mechanical injection or EFI; single, twin, sequential or
    compound turbos, with VGT; roots, twin-screw or centrifugal blowers
  - the intercooler and the radiator are drawn to size, and the nitrous bottle, headers by exhaust
    grade, the cat and the fuel are shown too
- **GARAGE thumbnails**: every saved car and engine card shows its picture. It is drawn from the
  saved record, so an old record with missing fields falls back to the defaults.
- **TRACK**: the arrow on the map is now a top-down car in the chassis livery. It glows green on the
  throttle, and on the brake it glows red with lit brake lamps.
- Everything is drawn into a grid of whole cells and scaled up with smoothing off, so the pixels stay
  crisp at any size. The animation stops when the system asks for reduced motion.
- `tests/test64.mjs`:
  - every chassis × drive × aero combination and every engine type × layout × count × induction
    combination draws
  - a wing, bigger wheels, a turbo and a mid-engine layout each change the picture the right way
  - the tab previews follow the form, and saved builds get thumbnails

### Vehicle dynamics: five inconsistencies fixed (build 105)

From the vehicle review: places where the straight-line run and the lap solver, two integrations of
one car, disagreed, or where a part did something it physically cannot.

- **Load transfer on the lap.** The lap gave the driven axle its static share and nothing more, so a
  rear-driver got no exit traction from squat and a front-driver lost none. It now carries the weight
  acceleration moves onto the rear, m·a·h/L, solved in closed form because grip depends on the load and
  the load on the acceleration. The 0-100 run already had it.
- **Aero balance.** Downforce went 50/50 to the axles whatever was fitted, so a rear wing helped a
  front-driver's traction as much as a rear-driver's. Front parts now load the front axle, rear parts
  the rear, an undertray mid-wheelbase and a diffuser 35/65; both the run and the lap use it.
- **Brake fade on the lap.** Brakes faded on the 100-0 stop but never on a lap. The lap now uses the same
  per-stop fade, heat counted from the start of each braking zone, and solves again where it bites.
- **A locked diff scrubs in corners, not under straight braking.** Its cornering penalty was cutting
  the braking budget too; braking now uses the tyre's own μ, with the scrub on the lateral side only.
- **An engine swap moves the weight split,** by the change in engine mass at the engine's position
  (front-engined ~0.9 of it on the front axle, mid ~0.3, rear ~−0.1). Real cars only, whose factory
  engine is known; the factory engine still gives the published split exactly.
- Effect on the real cars at Riverside GP: rear-drivers 0.2-0.6 s quicker, front-drivers 0.2-0.3 s
  slower, 0-100 unchanged; on the Nordschleife a car on slotted steel loses ~4 s to fade. test63.

### Live timing on the track (build 104)

- **The solved lap, replayed in real time** on the track map: the car runs along the racing line with a
  two-second trail, green on the throttle, red on the brake. 1×, 2× or 4×, PAUSE and RESTART in the
  track panel; it loops, and starts again whenever the lap is recomputed.
- **Live clock and sector splits** at the top of the map, beside the solved lap time.
- **Instruments:** speed, gear and rpm with a rev bar to the redline; throttle and brake bars; a
  g-meter (lateral across, braking up) with rings at 1 g and at the tyre's grip.
- **No new physics:** the lap solver now records what the car does at each point (its clock, the
  pedals, signed lateral and longitudinal g, rpm), from the terms it already uses. Throttle is full
  where the car accelerates as hard as it may; on the cornering ceiling it is the drive force needed to
  hold speed against drag and slope, against what the gear has; brake is the deceleration beyond what
  drag and slope give, against what the brakes command. Where drag alone slows the car, the driver lifts.
- The map fits the space beside the instruments. test62 checks the replay against the lap on every
  circuit, for a light and a heavy car, and the controls.

### A GARAGE tab, for engines and cars (build 103)

- **The garage has its own tab** instead of a strip at the bottom of the vehicle tab: CARS and ENGINES
  as two walls of cards, each with its headline numbers, **VIEW** (the spec it will load: engine,
  bore and stroke, compression, induction, fuel, output, and for a car its body, drivetrain, tyres and
  limiter), **LOAD** and **DELETE**.
- **Engines can be saved on their own:** SAVE ENGINE at the bottom of the engine tab. Loading one drops it
  into the car you have now. SAVE CAR (at the bottom of the vehicle tab) keeps the whole car as before.
- Saves made before this build carry no kind and are listed as cars, which is what they are. 24 of each.
- The loaded-build strip shows a garage name after loading. Greek translations and the guide cover it.
- **Phones:** eight tabs no longer fit one row, so they wrap to two rows of four.

### UI: compact forms, two-step presets, what is loaded, tyre rating fixes (build 102)

- **Fields are a size, not half the panel.** The design forms were a fixed two-column grid, so every
  select and number box stretched to ~600 px. They now pack as 170-220 px cells, four to a row on a
  desktop and two on a phone.
- **Presets in two steps:** pick a family (the categories), then a build in it, on both the engine and
  the vehicle tab. The chosen build stays selected after loading.
- **What is loaded, on every tab:** a strip under the title shows the engine and the car (with peak hp
  and 0-100), marks them "(modified)" once you change them, and takes you to their tab when clicked.
  Loading an engine still opens the dyno, and the strip says what it was. An engine build now drops into
  the car you have instead of resetting it to the default coupe.
- **Tyre speed rating:** changing the rating now re-checks the warning (the select was never wired to a
  rebuild), and a new compound raises the rating to the one it is sold in. "(Y)" was stored as a 340
  km/h ceiling, so it warned on every faster car; it means above 300, tested to the car, and no longer
  has a ceiling. test45 checks both through the UI.

### The exhaust share from the energy balance, read as a thermocouple reads it (build 101)

- **The exhaust's share of the fuel's heat is what the balance leaves**, for every poppet-valve engine:
  1 − gross indicated work − heat to the cylinder walls − heat to the exhaust port − fuel left unburned.
  It replaces "roughly a third" (0.40 − 0.24·η on a brake efficiency of 0.36 × crFactor), two hand-set
  rules checked against measured EGT while the wall split did not conserve energy.
  - **Work:** the same gross efficiency the torque uses, by speed and mixture.
  - **Wall heat:** Woschni (3.26, his combustion term included) over a traced, closed-loop cycle, tabulated
    by rpm, on the wall the gas really touches: a pent-roof head tilted by half the valve angle, a DI
    diesel's bowl. ~0.10-0.12 of the heat at rated speed, ~0.3 at 1000 rpm. Build 98's low-end torque
    loss now uses this table; the curves barely move.
  - **Port:** Caton & Heywood's exhaust-port correlation, Nu = 0.0483 Re^0.783: ~3-4%.
  - **Unburned fuel:** Heywood's 2-5% (spark) and ~2% (diesel), midpoints.
  - **The heated gas is air and fuel** (afr + 1), not air alone. The exhaust cp of 1150 was checked against
    product composition (~1160 over 300-1100 K) and stands.
- **Two temperatures, because there are two:** the balance gives the MASS-averaged gas temperature, which
  drives the turbine and heats its vanes (h ~ Re^0.8 weights the blowdown hard), so the vane limit and
  the diesel's fuel cap stay on it. A thermocouple reads close to the TIME average (Caton 1982), lower
  because the hottest gas passes fastest; derived from the blowdown (isentropic from p_EVO, a share
  1 − r^(−1/γ) of the gas in the cam's blowdown duty) and the displacement phase. Reported EGT and the
  tests' measured bands use that.
- **Results:** NA engines 818-938 C, turbo petrols 880-1048 C, diesels held at the vane limit as before.
  The RS3's 'slow-car' and the Evo IX's 'short' resolve (test61). Named: the 1.6 NA reads 818 against a
  band from 820 and the 2JZ archetype 1001 against a 1000 ceiling (the turbo manifold's heat loss is not
  counted yet); the ported engines, still on the old hand-set share, cool with the air + fuel mass; the
  petrol VGT now holds boost from idle (realistic low-rpm gas; the turbine throat convention makes every
  turbine smaller than its frame).

### Rotary geometry, and a charge every turn (build 100)

- **Wankel displacement is a Wankel's.** A chamber sweeps 3√3·e·R·W (e the eccentricity, R the
  generating radius, W the rotor width), and each rotor fills one chamber per shaft turn. It was the
  piston formula on R and W, π/4·R²·W, which has no eccentricity at all. New input: ECCENTRICITY e
  (rotary only; builds saved without it take R/7, Mazda's ratio on every production rotor). The
  archetype rotaries now carry the real 13B rotor (e 15, R 105, W 80): 1308 cc, where they were 804.
- **Ported engines draw a charge every shaft turn, in every air-flow rate.** Every flow (turbo,
  compressor choke, exhaust pulses, header sizing, fuel flow, BSFC) counted one charge per two turns,
  a four-stroke's, while the torque already counted one per turn. A rotary and a two-stroke were
  breathing half their air everywhere except the torque.
- **The rotary's thirst factor goes from 1.48 to 1.** It offset the half-rate air; with the rate right,
  a side-ported rotor has almost no overlap to lose fresh charge through, so it burns what it traps.
  Rotary full-load BSFC 400-423 g/kWh. (The two-stroke's 1.45 is short-circuited charge, 1/0.69, and
  now applies to the right air; its BSFC, 700-800 against a real 450-600, exposes its fitted 0.60.)
- **The 13B spools like an FD:** 90% boost at ~2400 rpm, where it was ~7400 (real ~3000). test56
  carried this as a known gap blamed on missing pulse energy; the cause was half the exhaust flow.
- **Real rotaries, in a new Rotary category:** 13B-REW (RX-7 FD, 1993 US rating) and 13B-MSP Renesis
  (RX-8), with the RX-7 FD and RX-8 cars. They read −32% and −45% on power: the rotary's IMEP factor
  (0.70) is still fitted, and a rotary's port breathing is not modelled. That is the next rotary item.

### Speed limiter, removable (build 99)

- **A road-speed governor on the vehicle tab:** SPEED LIMITER on/off and its km/h. When on, the engine
  gives only the force that holds the set speed once the car reaches it, as a fuel-cut governor does,
  so it shapes the run, the trap speeds and the track lap (a lower speed ceiling), not only the top-speed
  figure. It cannot add speed the car does not have. Turn it OFF to remove it; the summary then shows
  the car's free top speed, and the car reads as modified.
- **Real cars arrive with their factory governor** (GTI 246, M3 250, Alto 140, …); archetype chassis
  arrive without one. The setting travels with saved builds.
- **test61:** a governed car holds exactly its governor, removing it frees the car (M3 E46 250 → 289
  km/h) without touching the 0-100, and top-speed error is now reported over all 26 cars: RMS 4.0%. The
  "reaches its governor" check is now 97%, which names the R34, STI and Evo IX (233-242 km/h): their
  engines are the three already 17-26% short of their ratings.

### Wall heat comes out of the work, not only the exhaust (build 98)

- **A slow engine is no longer as efficient as a fast one.** The model already said the walls take more
  of the fuel's heat at low speed (Woschni, (B·Sp)^−0.2), but it took all of that heat from the exhaust
  and none from the work, which did not conserve energy. NA spark engines therefore breathed and burned
  as well at 1000 rpm as at 4000, and the Coyote, F140 and 4A-GE peaked at 1000–1400 rpm.
- **How much comes out of the work is derived from when the walls take it.** One full-load cycle is
  traced at the anchor speed: compression, the model's own Wiebe burn, expansion, blowdown and the
  exhaust stroke, with Woschni's heat-transfer coefficient (including its combustion term) on the wall
  area the gas touches. A joule lost before the exhaust valve opens would have earned the expansion
  still ahead of it, 1 − (V/V_EVO)^(γ−1); one lost after earns nothing. The flux-weighted average,
  κ ≈ 0.25 for spark engines and 0.36 for diesels, is the work's share; the exhaust takes the rest.
- **Anchored where each efficiency figure was measured,** so the anchors still hold: a spark engine's
  0.8 × fuel-air cycle at the reference rated speed, a diesel's 0.46 at 2000 rpm on a 2.0 TDI.
- **Results:** torque peaks Coyote 4700 rpm (real 4600), F140 4900 (7000), 4A-GE 5600 (5200); test60
  retires all three 'flat-low-end' entries. Real-engine RMS 15.6% power, 14.7% torque.
- **Named with floors, each traced to one cause:** the 1.6 NA's full-load EGT reads 816 C against a
  band from 820, and the petrol VGT's vane penalty is 9 points (was 10). Conserving energy took ~14 K
  off the top-end gas; the base exhaust share ("roughly a third") was set under the old split and is
  the next thing to derive. The 2.0 TDI in test48 reads +16% (cap 15): it already peaked at its limiter,
  and above its 2000 rpm anchor the walls take less.
- **Test fixes found on the way:** test45's car search accepted a car rev-limited a gear down (no slack
  now); test49's vane sweep starts at idle, below any boost threshold; test59's fuel check allows the
  1e-4 the fuel's flame temperature now moves the wall-heat timing.

### Real cars as presets, with their own bodies (build 97)

- **A real car is one member of its chassis class, with its own body.** Each car carries its curb mass,
  measured Cd, frontal area, wheelbase and front weight share over its archetype; the archetype still
  supplies CG height and mechanical grip, which are not published car by car. The platform mass is curb
  mass less the factory engine, so an engine swap moves the mass by the difference between the engines.
  The body is saved with every build, and picking a generic chassis drops it.
- **26 cars, paired with their factory engines** from build 96, in the same categories: Alto Works,
  Aygo, 500 TwinAir, Fiesta EcoBoost, GTI Mk7, GR Yaris, Civic Type R, MX-5 NA, AE86, S2000, E46 M3,
  911 GT3, Supra A80, R34 GT-R, Impreza STI, Evo IX, RS3, Corvette C6 and Z06, Mustang GT, Challenger
  Hellcat, Huracán, 812 Superfast, Golf TDI, 330d, Silverado HD Duramax. Each arrives on its factory
  fitment (tyres, brakes, gearbox, diff) with tyres rated for its top speed. A FACTORY CAR picker sits
  at the top of the vehicle tab.
- **How the model compares** (test61): 0-100 RMS 13.9% on the model's own power, 11.6% with power
  matched to the rating; top speed RMS 5.1% over the 14 ungoverned cars. Close: Fiesta −1%, Civic Type R
  −1%, MX-5 −2%, GR Yaris +2%, Corvette C6 −3%. The cars that are far off are mostly the engines already
  off in build 96 (R34, STI, Evo IX, Z06). Two are slow with the right power, each traced: the RS3 holds
  boost only high up (torque peak 5500 rpm against a real 1700), and the Duramax pickup is
  traction-limited for 9.2 of its 10.3 s.
- **Not included:** the rotaries (RX-7, RX-8) wait for the rotary displacement fix; the RD350LC is a
  motorcycle; the Cummins Ram lacks a solid road-test figure. Governed cars run past their governor,
  since the model has no speed limiter.

### Real engines as presets, in categories (build 96)

- **28 presets modelled on real engines**, from published geometry and hardware, each carrying the
  maker's rating (hp and Nm, with rpm) for comparison. Categories: Kei & City, Compact Turbo, NA Sports,
  Turbo Performance, American V8, Exotic, Diesel, Two-Stroke. The 15 original presets are grouped as
  Archetypes. The preset dropdown groups by category as a stopgap until the UI pass.
- **Nothing is tuned to land on a rating; the gap is the content.** Inputs that are not in the maker's
  data are marked `unsure` (mostly boost pressure). Gentlemen's-agreement ratings (JDM 280 PS, kei
  64 PS) are marked with a `note` and left out of the error summary.
- **How the model compares** (test60): RMS 15.8% on power and 14.5% on torque across 25 engines.
  - Close: EA888 +3%, 1KR-FE +1%, Coyote −1%, Hellcat −3%, S54 +2%, EcoBoost −1%, MX-5 −5%.
  - Far off, each traced: the 2-stroke −48% (fitted type factor, no expansion-chamber tuning); the LS7
    −28% and 4A-GE −27%; the EJ257 −26% and Evo IX −17% (boost estimated).
- **A model gap the real engines exposed:** an NA spark engine breathes as well at 1000 rpm as at
  4000. The Coyote, F140 and 4A-GE report peak torque at 1000–1400 rpm. Nothing models the low-speed
  losses a real engine has (charge heating over long residence times, off-tune intakes). Queued.
- **A model fix this needs, not done here:** rotary displacement uses the piston formula (π/4 R² W
  per rotor). The real 13B (R 105, W 80 mm) is 654 cc per rotor by the Wankel formula 3√3·e·R·W.
  The rotary's fitted type factor was calibrated against the understated figure, so real rotaries
  are left out until the geometry is corrected.
- Bore and stroke now go to 110 / 130 mm (a Cummins 6.7 is 107 × 124).
- **The per-preset budget tests now run on the archetypes only** (test40, 44, 46, 47, 54). Their budgets
  and named lists were written for that set. Real engines run the same sanity checks in test60 against
  a named list of today's anomalies, each traced to a model limit: diesel plateaus at the limiter,
  big diesels' boost falling at the top, the low-speed gap above, and the 2-stroke. A new anomaly fails;
  a resolved one is reported.

### A spark engine's torque, from the fuel it burns (build 95)

- **`IMEP_K` no longer sets spark torque.** Spark IMEP was 13.2 × typeImep × map × VE × an anchored
  mixture factor × crFactor. Air density × φ·faEta(φ) is already fuel × an efficiency, so the shape
  was right. What was fitted was the constant carrying the efficiency, and every fuel got the same
  energy per kg of air. It is now `gross IMEP = η × (m_air / AFR_st) × LHV × sparkMixture(λ)`, the
  diesel's form from build 88.
- **The efficiency is Heywood's.** A real engine reaches ~0.8 of the fuel-air cycle, whose efficiency
  at φ 1 is 1 − CR^−0.28 (0.47 at CR 10, fig. 5-9). The old constant implied 0.383 on the MX-5 at λ1;
  this gives 0.373, so spark torque falls ~2.7% across the board — the honest cost of replacing the
  fit. Full-load BSFC at λ0.86 is 280 g/kWh on the MX-5 (real 270–300).
- **Fuels carry their own energy per kg of air**, LHV/AFR_st: methanol +3.1%, race gas −1.1%, E85
  −0.5% against gasoline. So race gas makes slightly *less* power where an engine is not knock-limited.
- Spark timing, ignition health, coolant, engine health and nitrous are unchanged. `IMEP_K` survives
  only to scale the dyno brake's reference torque. Rotary and two-stroke keep their type factors
  (0.70 / 0.60), still fitted.
- Calibration: test41 3.28% → 3.32%, power RMS 8.3% → 8.5%, 0–100 5.2% → 5.1%, torque RMS 9.2% →
  11.0%. The NA engines read 2–3% lower; the turbos are roughly unchanged.
- test36: the Nordschleife challenge's reference build (the 2.0 ITB NA Screamer) was left 0.06 s
  inside 7:00. The target is the challenge's name, so the reference moved to the 2.5 Turbo I5 in
  the same race roadster, which clears it by 6.1 s.
- test59: the fuel-air efficiency against Heywood, the implied gross efficiency equal to 0.8 × fuel-air,
  full-load BSFC in the measured band, and IMEP per kg of air following each fuel's LHV/AFR_st.

### `turboChoke` retired: what rolls a turbo off at the top, derived (build 94)

`turboChoke` was a fitted VE taper, 2.5–10% per frame from the VE peak to the redline, standing in
for boost taper. Removing it on its own put five turbo presets on the limiter. Four pieces of physics
replace it:

- **Turbine efficiency from blade speed ratio U/C** (Watson & Janota): η/η_max = 2x − x², x =
  (U/C)/0.7. With a constant efficiency, a wastegated turbine made its compressor's power from so
  little expansion that manifold pressure sat *below* boost (0.8–1.1 × on the hot hatch). Now, at high
  flow with the gate open, C is small while the shaft still spins fast. Efficiency falls and
  back-pressure rises: 0.93 → 1.36 × boost from 60% to 100% of redline. The shaft speed comes from the
  integrator, or in the steady solves from the compressor's Euler relation for the boost being held.
- **Charge temperature at the compressor's efficiency at the operating point**, not one design figure
  for the whole map. At its redline the 2JZ's frame runs at 0.59 against a design 0.74, and the charge
  arrives 3.5 °C hotter.
- **The knock score's rich step is gone.** `if (lam < 0.87) k *= 0.5` let a 2% mixture change move knock
  by up to 40 points. At high boost the design curve (λ0.88) collapsed into knock retard while the
  scorecard (λ0.86) did not: a 33% torque disagreement between two views of one engine, which made
  any taper measurement meaningless. Its twin in `activeAdvance` (a 0.5 divisor on the retard) went
  with it. The replacement is continuous: knock-limited advance gains ~3° per 0.1 of enrichment, at the
  score's 2.5 points per degree, so `KNOCK_RICH` = 75. That is a measured trend, labelled as such. The
  derivation would be an end-gas autoignition integral.
- **Sequential turbos as two turbines.** 'Sequential' was one turbine for all the exhaust with a
  compressor-flow multiplier. That cost nothing at constant efficiency, and 1.58 × boost in
  back-pressure once efficiency was real. Now the primary runs alone, and the secondary comes in at
  the lowest speed where the pair can hold target: a derived control law. The test48 2JZ-GTE stages at
  **4000 rpm, where the real one does**, and makes 330 hp (real 320, was −10%). The pair shares one
  manifold fed by every cylinder; a compressor's map position is per active wheel.
- **Bug: the spool integrator fed the compressor charge-temperature air as its inlet.** That is the
  air after the compressor and intercooler. With no intercooler it paid ~25% extra compressor work,
  which hid the fill cost of a large core. The inlet is now ambient: 0.29 s with no intercooler
  against 0.36 s with the large core.
- **Results.** No new limiter cases (the hot hatch is a plateau within 1%; the TDI is known). The kei,
  2JZ and I5 now roll off on their own at 90–93% of redline, and the V8 diesel at 84%. Calibration
  (test48), build 93 → 94: power RMS 10.2% → 8.3%, torque 10.4% → 9.2%, 0–100 5.6% → 5.2%; test41
  3.36% → 3.28%.
- Tests:
  - test40's "over-flowing deepens the choke" read the fitted constant; it now measures top-end
    falloff.
  - test49 checks the vane penalty itself (11 points) rather than a net score that power changes also
    move.
  - test56's 13B spool ceiling is ratcheted 8600 → 7500 (it reaches boost at 7400; it never stages).
  - test58 covers the U/C curve, back-pressure above boost and rising with flow, the charge
    temperature following point efficiency, knock continuity in mixture, the staging speed, and fill
    against intercooler size.

### Turbo spool timing from the hardware — and test40 passes (build 93)

- **Bearing drag from Petroff's law.** It was `BEAR_C`, about 5× published cartridge losses with a
  D⁵ borrowed from the inertia scaling. Now it is two floating-ring journals plus a thrust bearing,
  each P = 2π μ r³ L ω²/c, from published geometry and properties: journal 0.11 × wheel, L/d 0.8,
  clearance 0.4% of r, hot 5W-30 μ 0.010 Pa·s, ring speed ratio 0.3. That gives 0.42 kW at 100k and
  0.83 kW at 140k on the reference cartridge (published 0.2–0.8), scaling as D³.
- **Charge-fill energy from the plumbing.** It was `FILL_E`, J per bar attached to the compressor
  wheel. Now it is the air needed to raise the pressure in the real volume between compressor and
  throttle: ducting at ~0.72 of the exducer (a GT28 has a 2-inch outlet on a 71 mm wheel) plus the
  intercooler core. That is 1.2–13.5 L, with dm = V dp/RT at the compressor's specific work.
- **Boost is a state.** It was a readout of shaft speed in both directions, so each dip dumped the
  charge volume instantly and the refill was charged again: with a real-sized volume that burned
  energy in a loop and stalled spool above 1 bar. That is why deriving the fill was blocked before.
  Now boost rises as the shaft can afford the air, and falls only as fast as the engine empties the
  volume, τ = air held / air swallowed.
- **test40 passes in full**, its first time in many builds:
  - Time to 90% boost goes 0.06 s → 0.19 s from 0.5 to 2.5 bar (3.2×).
  - The frame-ordering claim was held up by the oversized bearing constant. With real bearings, a
    small frame at 0.88 of its rated flow on a 7500 rpm 2.0 makes 171 hp against the large frame's
    257, and loses. The claim is now checked where its premise holds: on a 1.4 the small frame can
    feed (load 0.53), it beats the large by 1.5 s (the large spends 9.4 s below boost).
- Removed dead code: `spoolK`, and the `k` and `lag` table fields it read.
- test52: an engine whose power peak is AT the redline (the 2.0 TDI's plateau) cannot be held there,
  because the limiter is a fuel cut. It must settle within the last 2.5% below it, with power still
  within 2%.
- Calibration unchanged (test41 3.36%, 0–100 RMS 5.6%). test57: bearing loss against published
  figures and D³, charge volumes, boost holding after a lift, and a bigger charge system filling
  slower. The volume upstream of a closed throttle holds its pressure (1.00 → 0.95 bar in 0.5 s);
  that is what blow-off valves exist to vent, and the model has none.

### The rotary's slow burn, and where its heat goes (build 92)

- **A Wankel burns slowly, and late.** Its long, thin chamber takes 120–140° of eccentric shaft to
  burn, roughly constant from 3000 to 6000 rpm (Vorraro, Turner & Akehurst, SAE 2022-01-0591). It
  makes best torque with CA50 35–40° after TDC. A piston SI engine burns in ~50° with CA50 near 8°.
  A Wiebe burn on each engine's own volume curve gives a phasing efficiency of 0.86 for the rotary
  (TDC to BDC over 270° of shaft, near-sinusoidal) against 0.96 for the piston: about a tenth of the
  expansion work is never done.
- **The torque already carried it; the exhaust did not.** The rotary's low output is part of its
  measured type constant (`imep` 0.70). What was missing was where the heat goes, so the undone work
  is routed to the exhaust, as the diesel's late burn is. Exhaust share 0.316 → 0.351. None of the burn
  outlasts exhaust-port opening, so this is late phasing, not burning in the port.
- **13B turbo:** EGT 775 → 942 °C (real 900+), and it makes boost before its limiter. It peaks at
  8700 of 9000 rpm, so it leaves the limiter lists (test44, test46 budgets 3 → 2). **Renesis:** 807 →
  897 °C, 3 °C short of test46's band, with its floor ratcheted to 890. A Renesis cooler than a
  peripheral-port 13B is the right direction: Mazda retarded its side-port opening for efficiency.
- **Still open:** the 13B reaches 90% boost near 8500 rpm against a real ~3000. Its exhaust is hot
  enough now. What it lacks is pulse energy, which the model times from cam geometry, and a rotary
  has ports. That needs the rotary's port timing from a firmer source than the one found (75° BBDC
  on the 13B-REW, second-hand from the FD shop manual). It is held at a ceiling in test56.
- test56: phasing on both volume curves, the Wankel volume curve itself, slow-burn heat reaching the
  exhaust and only on rotaries, independence from rpm, and the 13B's EGT, spool ceiling and peak.

### Turbo manifolds as short as they can be built; turbine housing as the builder's choice (build 91)

- **A turbo manifold is not a tuned header.** Turbo engines carried the 550–780 mm primaries
  derived for naturally-aspirated wave tuning. Against a turbine the returning wave is a compression,
  which only hurts (the model already flips its sign), and every litre of manifold smooths away the
  blowdown pulse the turbine runs on. So a turbo manifold is now as short as packaging allows: runners
  from each port to a turbine at mid-bank, 0.1 m + (n−1)/2 cylinder pitches (1.15 × bore). That gives
  0.3–2.7 L per turbine instead of 1.3–5.5, and the 2.0 hot hatch keeps 37% of each pulse instead
  of 14%. The kei reaches 90% boost at 2950 rpm (real 2800–3000, was 3875), the 2.5 I5 at 2525 (was
  2750).
- **TURBINE A/R: TIGHT / STOCK / LOOSE**, three catalogue housings per frame (small 0.35/0.42/0.50,
  medium 0.48/0.64/0.82, large 0.63/0.86/1.06). STOCK is the A/R each frame always had, so nothing
  moves unless the build asks. Tight spools earlier and costs top end; on the hot hatch it is 2750 rpm
  and 235 hp, against loose at 3225 rpm and 274 hp.
- **Why not derived.** Two attempts sized the housing per engine. Minimum in-gear sweep time
  improved test41 to 3.05% but gave the GTI 287 hp against the real 220. Average power bought top end
  with spool. Which side of the compromise to take is a design intent: VW fits the GTI a small, tight
  turbine for response. Any objective decides that silently for every engine, so the choice is
  offered, the way a maker offers it.
- Calibration: test48 0–100 RMS 7.0% → 5.6%, torque RMS 11.5% → 10.4%, power RMS 9.1% → 10.2%,
  test41 3.38% → 3.36%. The Alto's 0–100 went from +11% to +1%, so its known-gap cap is retired; its
  gap now shows as power (+17%, named in test48). The cause is the same: the smallest frame (54 mm)
  is too big for 660 cc, so nothing chokes its top end the way the real ~40 mm IHI does.
- test46's buildable-header band applies to headers; a turbo manifold must instead be shorter than
  the header the same engine gets NA. test55 covers the housing choice (ordering, the STOCK = old
  A/R guarantee, the form) and the manifold. The `setTurbineAR` / `buildBoostTable` refactor stays.
- test40's two failures were listed as waiting on housing sizing. They are not: spool to 90% in
  0.06–0.12 s at fixed rpm is far quicker than real turbos manage, so what they wait on is the
  transient shaft model (inertia, fill, bearing drag).

### Exhaust pulse energy at the turbine (build 90)

- **The turbine is fed by blowdowns, not by a mean pressure.** A real turbine is fed by each
  cylinder's blowdown pulse: a large share of the gas arrives in a short, high-pressure burst, and
  nozzle work rises with pressure ratio, so bursts do more work than the same mass delivered steadily.
  The model now uses two states defined by mass, so mass is conserved by construction and neither
  state can fall below ambient:
  - **Blowdown share f_b** comes from the cylinder at exhaust-valve opening: p_EVO from intake
    density and T3, then isentropic expansion to manifold pressure. It is ~0.5–0.7 at full load;
    the prototype assumed a constant 0.5.
  - **Duty φ** comes from cam geometry: (lsa + dur/2 − 180)° × cylinders per turbine / 720.
  - **How much of the pulse survives to the turbine** is a volume ratio, V_b/(V_b + V_m), against
    the derived primaries.
  - Nothing is fitted. Rotaries and two-strokes have no cam to time a blowdown from and stay on the
    mean.
- The prototype's ±A pressure swing about the mean (tests/proto/pulse.mjs) was replaced. Its low
  state clamped at ambient invented mass, and a kei read 0.19 bar at 1500 rpm but 0.12 at 2000.
- **The effect is real and small on these presets.** A kei goes from 0.30 to 0.43 bar at 3500 rpm.
  The petrol presets carry 1.3–5.5 L of long tuned primaries, which keep only ~10–20% of each pulse
  (the 2.0 hot hatch gains at most +1.6% turbine work). Real turbo manifolds are short, which is a
  hardware question for later.
- **Solver speed.** Pulse states cost extra nozzle solves, and a build went from 90 to 1878 ms.
  The choked nozzle is now solved in closed form, sub-choke by bracketed Newton, and the wastegate
  balance reuses the PR it already has. The nozzle matches the old 60-step bisection to 4×10⁻¹¹ in PR
  over 612 cases; a build takes 205 ms and the suite 2 min 19 s. `vgtThroat` brackets the throat
  area, since pulse power has no closed-form inverse, and returns the power it solved for.
- Calibration (test48): 0–100 RMS 8.1% → 7.0% (Alto +16% → +11%), power RMS 8.6% → 9.1%
  (Alto 64 → 72 hp), test41 3.39% → 3.38%.
- test54: solver equality, work only ever added, mass conserved, the gain fading with flow, a tighter
  manifold and divided turbines keeping more pulse, ported engines on the mean, and steady boost never
  falling with rpm below target. test44 now shares test46's named limiter list.
- Housing sizing's first rerun is parked at `tests/proto/housing-sizing-2.diff`, to be redone on top
  of this.

### The tests measure what the engine runs — and two exhaust-temperature bugs they were hiding (build 89)

An audit asked whether the tests still reflected the physics after build 88. Several did not.
- **The EGT checks measured a temperature nothing ran at.** test46, test47 and test49 called
  `exhaustGasT(1.0)`, with no rpm and an assumed mixture. Since build 88 EGT depends on rpm (burn
  time, wall heat), so the checks passed while the engine ran up to 90 °C hotter. There is now one
  function, `egtAt(rpm, map)`: the operating point's speed, boost and the mixture actually burned.
  The engine's own callers and the tests both use it. Real engines' EGT is measured on their own
  ECU, so the tests compare at the full-load mixture the hardware runs (`fullLoadLambda`).
- **Bug: rich mixtures ran hotter.** `exhaustGasT` credited every gram of fuel with heat. Rich of
  stoichiometric the oxygen runs out and the excess leaves as CO and H₂, so the release is now
  capped. Turbo petrols on their ECU map read ~900 °C (real 900–980) instead of 1136 °C. It went
  unseen while the function was only called at one assumed mixture per load.
- **Bug: the dyno's boost table spooled on cold gas.** `steadyBoost` is a wide-open-throttle solve
  but took load = rpm/(0.8 × redline): 550 K gas at 2000 rpm, against ~950 K on the LIVE bench's
  shaft at the same point. Both now use full-load gas. The extra wall-heat time at low rpm is what
  legitimately cools it.
- **Diesel EGT band = the vane rating** (827 °C). It was 800, below the limit the ECU fuels up to.
- **test49 used its own copy of the VGT throat schedule**, which had drifted from the engine. It now
  calls the engine's `turbineThroatAt`, and sweeps from just off idle so it sees the petrol vanes
  move. At wide-open throttle a petrol holds 0.9 bar from ~2000 rpm with the vanes at the open stop.
- **test52** reads the mixture burned (not the slider) against `SMOKE_LAMBDA_CI`; test47 rates a
  diesel at `bestPowerLambda()`.
- **The 0–100 run now reports why it takes the time it takes**: `gripT` (traction-limited) and
  `lagT` (below 90% of target boost). test41's kei ladder had assumed the car was still grip-capped
  on slicks. With honest exhaust heat it is boost-limited (1.0 s on the grip limit, 3.5 s below
  boost), so AWD only adds drivetrain loss. The test now checks the claim on its premise. A
  shift-throttle floor in `simulateAccel` had been tuned once before to hold that ordering.
- **Known gaps, now visible and budgeted by name** (each held at a floor so it cannot get worse):
  - Rotary EGT, both rotaries (775–807 °C against a real 900+), and the 13B turbo peaking at its
    limiter. Both come from the trailing combustion pocket still burning at exhaust-port opening,
    which is not modelled. They used to pass only on the rich-mixture bug.
  - Alto Works 0–100 +16% (own cap 20%). Its K6A barely spools because the smallest turbo frame
    (54 mm wheel) is far too big for 660 cc; the real car uses a ~40 mm IHI RHF3. That is
    frame/housing sizing, next in the queue.
- Calibration: test41 3.34% → 3.39%, power RMS 8.6%, 0–100 RMS 7.2% → 8.1%. The spool calibration
  had been sitting on overstated exhaust heat.

### The diesel, from its fuel — the last fitted VE bell on a piston engine is gone (build 88)

- **Diesel torque is computed from the fuel it burns.** It used to come from AIR times a constant
  calibrated on spark engines. To make a real 2.0 TDI's 320 Nm that way the model had to fuel it at
  λ1.02–1.05, about 20% more fuel than a real engine, while its exhaust-temperature model assumed a
  realistic λ1.35. The two never agreed, and BSFC read 120–160 g/kWh. Now gross IMEP is
  η × fuel × LHV / Vd. η is built from compression ratio, the fuel-air cycle and burn phasing around
  one published reference: 0.46 gross for a passenger-car DI diesel at full load. Full-load BSFC reads
  202 g/kWh at 2000 rpm (real 200–215). The smoke limit is λ1.20, the common-rail figure (was 1.02).
- **The burn takes time.** A spark engine's flame rides turbulence that scales with piston speed, so
  its burn takes the same crank angle at every rpm. A diesel's is set by injection and mixing: about
  2.5 ms, which is 30° at 2000 rpm and 72° at 4800. A Wiebe burn from 6° BTDC gives the efficiency
  of each heat increment, and the late heat goes down the exhaust.
- **The ECU will not cook the turbine.** Full-load fuel is capped where the exhaust reaches the
  vane-material limit (`VANE_T_LIMIT`, 1100 K), solved from the exhaust energy balance. On the
  2.0 TDI it leans the engine from λ1.20 to λ1.24 over the last 300 rpm.
- **Wall heat falls with speed and size** (Woschni: the wall share goes as (bore × piston speed)^-0.2).
  It is referenced to the engines whose measured EGT validates the exhaust constants, so those stay put.
- **Gas exchange is signed for the diesel.** With gross IMEP the pumping loop is p_exh − p_int, so
  boost above back-pressure is work given back. That is 0.1 bar at 2000 rpm where 1.25 was charged.
- **The diesel VE bell is retired.** Only ported engines (rotary, two-stroke) keep it.
- Golf 2.0 TDI (test48): 156 hp / 344 Nm / 0–100 8.64 s against a real 150 / 320 / 8.6
  (was 143 / 339 / 9.11). test41 3.41% → 3.34%. Petrol engines: unchanged except through wall heat.
- **Known, and documented in test46:** the 2.0 TDI preset's power is a plateau, within ~4% from
  3500 rpm to the limiter, so it counts as peaking there. A real TDI's sharper fall over its last
  600 rpm is the maker's torque-limit calibration. A 12% droop governor was tried and rejected: it
  put the peak at 4200 but cut torque at 4500 to 114 Nm (real ~212) and slowed the Golf to 9.20 s.
- test53: the bell, burn phasing, the turbine-temperature cap, the smoke limit, BSFC against
  published figures, torque-follows-fuel and signed pumping.

### The 2.0 turbodiesel preset's curve, and a state leak in every turbo curve

- **`engine.boostNow` leaked between calls.** `computeVE` set it only after the overlap term had
  already read it through `backPressureBar`, so every turbo VE used the PREVIOUS call's boost — the
  previous sweep point, or at the start of a sweep whatever ran last. The same point read 150.8 or
  180.2 Nm on the 2.0 hot hatch depending on call order. It also made the 6% step in the diesel at
  1600–1800 rpm. Set first now; test52 checks call-order independence on every turbo preset.
- **The diesel ECU map fuelled a floored engine lean.** It measured load as MAP over best-case boost,
  so below the boost threshold full pedal read as ~30% load and was fuelled at λ2.7. Load is now the
  share of the air available at that rpm, and a diesel's editable fuel-map rows are load (15–100%)
  rather than absolute MAP, which also stops the grid smearing λ through the spool-up. test52 checks
  that every preset floored on the ECU map makes ≥85% of its best-power torque at every rpm.
- **The 2.0 Turbo Diesel I4 preset carried a medium turbo frame**, which on a 2.0 L does not reach
  full boost until 2800 rpm. Now the small VGT a real 2.0 TDI uses: full torque from 2000 rpm.
- The diesel top end that collapsed to 45 Nm at the redline was fixed in build 88 (above).

### Dyno result sheet, track zoom, operating-point buttons, Wankel cutaway, mixture curve

- **DYNO RESULT** panel under the chart: peak power and torque in hp/kW/Nm/lb-ft with their rpm, and
  a run-data table, in real text. It names the two pulls the tab has always mixed: the **best-power
  pull** (what the grade and objectives use) and **your pull as tuned** (the curve drawn, and what the
  PDF tabulates).
- **Track map zoom and pan**: scroll or pinch to zoom about the cursor (to 16×), drag to pan,
  double-click to fit. Resets when the circuit changes; the title and legend stay put.
- **Operating-point buttons.** OPTIMAL / MAX POWER / ECO were three fixed slider sets shared by every
  engine; MAX POWER held 50% load (not the power peak), used a petrol AFR on diesels, and cooled the
  intake to 15 °C. Now MAX POWER and **PEAK TORQUE** (was OPTIMAL) hold wide open throttle at this
  engine's scorecard peaks, at the scorecard's mixture and conditions, with the brake target offset
  so each settles on its rpm; ECO searches speed × load × mixture for minimum BSFC. Verified on the
  live bench (`test52`): MAX POWER lands within 2% of the scorecard on six engines including a diesel,
  a rotary and E85.
- **Mixture → torque from the fuel-air cycle.** `afrPowerFactor` was a fitted Gaussian 0.19 wide
  that put stoich 41% below best power (real: ~3%), made rich the most economical mixture, and ran
  every light-load AUTO-map point ~37% weak. Now imep ∝ φ·η(φ) with η from Heywood's fuel-air cycle,
  anchored at the scorecard's best-power mixture so no scorecard figure moves. Best economy is now
  λ≈1.1 petrol, λ≈1.8 diesel. Calibration: test41 3.34 → 3.41%, aero 6.4 → 6.5%.
- **VGT holds its target on the live bench.** The vanes were scheduled to the compressor alone, so
  bearing drag left a VGT diesel at 1.05 bar against 1.20; they now cover the drag too.
- **Wankel cutaway at parity with the piston view**: ports at the housing's top waist and plugs at the
  bottom one (they were at the long axis, where the chamber is largest), chambers coloured by phase,
  phase labels where they happen, the same instruments as the piston view, and a rotor bank. The
  cutaway's EGT readout now comes from `exhaustGasT` instead of a display formula.
- **Caps**: Wankels to 4 rotors, two-strokes to 6 cylinders, with higher counts disabled in the list
  rather than silently clamped.

Found, not fixed: absolute BSFC reads optimistic (diesel 120–160 g/kWh against a real ~200–230;
petrol at full load ~240 against ~270–300). That is the combustion model, conversion 5.

### The VE bell comes off every poppet-valve petrol engine

The fitted VE "bell" (`vePeakRpm`, widths, shoulder) had resisted two removal attempts. The third
found it was covering for two errors, both now fixed, and with them fixed it is not needed:

1. **Intake valve closing was in the wrong place.** `trappedFraction` put the intake lobe centre at
   90° ATDC while `overlapDeg` (`dur − 2·lsa`) puts it at LSA, so every intake closed 16–24° early
   (stock 20° ABDC instead of 44°; a real B6 MX-5 closes at 51°) and low-rpm backflow was
   understated. A cam phaser also moved IVC by half its authority instead of all of it.
2. **The intake ram was tuned 22–57% too high in rpm.** The model put the main Helmholtz peak where
   one oscillation fits in the intake event (f_H/(N/60) = 360/duration: 1.64 stock, 1.27 race).
   Engelman's experiments, the source of the model's effective-volume formula, put it near 2; a
   later SAE study measured 2.42. Every runner was ringing at the redline, which is why removing the
   bell put peak power on the limiter, and why removing it from turbos looked like missing boost
   taper: the bell's right side had been rolling torque off to hide the misplaced resonance.

Results: test41 **4.02% → 3.34%** (all turbos, shape only); test48 power RMS **15.8% → 8.6%**, no
car more than 11% off (was 30%), torque RMS 14.6% → 11.9%, 0–100 on own power 10.2% → 7.1%, top
speed 3.5% → 1.8%; boost-threshold torque cliffs 5 → 4; aero unchanged at 6.4%. One number got
worse: test48's car-only 0–100 (power matched) 7.8% → 9.7%, because the S2000 and S54 curves are now
fuller than the real engines'. Kept, recorded, and next in line.

Kept fitted: the bell for diesels, rotaries and two-strokes, and `CAM.ampMul`.

Test inputs corrected to factory hardware, each noted in place: no VVT on the 1989 MX-5 or the C6
LS3, the LS3 on its real ~400 N spring (the stock spring floated it at 5500 rpm, inside its
redline), and the S2000 and S54 on short runners and high-rpm headers (the S54 was specified with
individual throttle bodies AND a 320 mm runner at once). test47's NA BMEP ceiling grounded at 15 bar
by real engines (S54 14.1, Ferrari 458 15.1); its diesel-cliff cap 40 → 42, because correct IVC
lowers pre-boost diesel torque. test45's fixture now searches for a gearing where top gear itself
holds top speed, after the kei became over-geared at the old fixed setting.

### UI: tab names, firing order, Greek font, and a guide you can read

- **Tabs renamed.** DESIGN → **ENGINE**, ENGINE → **LIVE**, everywhere they are referred to.
- **Firing order on the LIVE bank.** Every engine used to fire 1-2-3-…-n (backwards, as it
  turned out) under a caption reading "FIRING ORDER 1-4". Each layout and cylinder count now has
  its production order (I4 1-3-4-2, I6 1-5-3-6-2-4, V8 1-5-4-8-6-3-7-2, V12 1-7-5-11-3-9-6-12-2-8-4-10,
  flat-6 1-6-2-4-3-5), numbered bank by bank as BMW/Audi/Ferrari/Porsche do. That is also what
  makes the drawing's crank geometry right: pistons 1 and 4 of a four now move together. Every
  cylinder is numbered, and the number lights while it fires.
- **Greek font.** The bundled pixel font was the latin subset only, so Greek fell back to the
  system monospace and rendered far smaller. The Greek subset of the same font is now bundled.
- **The guide is paged.** One 8 px sheet became an index of 28 pages in 7 sections, with
  prev/next/index on every page, at 16 px, full width, remembering where you were. New pages:
  the tabs, a first-build walkthrough, the firing order, the bottom end (bore/stroke, piston speed,
  compression), options, and known limits. Two stale passages were corrected rather than carried:
  the gearing slider is a bias about the derived final drive (since build 74), and turbo lag has
  reached the 0–100 since build 66; their old Greek was dropped. Greek is kept per paragraph
  wherever it still says what the English says; newer pages are English in Greek mode.
- **Live builds actually reach you.** The service worker was cache-first for everything with a
  cache name that never changed, so a browser that had opened the page kept serving that copy and
  never saw a new build. The page is now network-first (cache only when offline).
- New `tests/test51.mjs`: tab names, firing orders and inline-four crank geometry, every guide page
  reachable and only one shown at a time, and the Greek face actually loaded.

### Shift at the wheel-torque crossover, not the limiter

`simulateAccel` upshifted on one condition, `rpm >= redline`, in every gear of every car. It now
shifts where the next gear gives more wheel force at the current road speed (or at the limiter),
the rule `simulateLap`'s `bestGear` already used. No new constant.

- Golf TDI 0–100: **13.75 → 9.03 s** (real 8.6). test48 0–100 RMS **24.4% → 10.2%**; vehicle-only
  (power-matched) 22.2% → 7.8%. "Right power, wrong car": 1 → 0.
- The ±1.4 s sawtooth of 0–100 against final drive is gone. What remains is one step per extra
  shift (~0.45 s on a manual), which is real.
- Peaky petrol engines are unchanged: their crossover is at the limiter.
- test41 3.99% → 4.02%, aero unchanged at 6.4%.
- New `tests/test50.mjs`: cutting the redline must not make a car quicker, and 0–100 may only step
  by one shift against final drive. Both fail on the old rule (27% and 1.13 s).
- test48 budgets ratcheted: 0–100 RMS 28 → 13, worst 65 → 26, misattributed 1 → 0.

### Variable-geometry turbine — the diesel spool gap, closed

New **TURBINE** option: FIXED HOUSING or VARIABLE GEOMETRY. A ring of pivoting nozzle vanes makes the
turbine throat a control input; the ECU schedules the *widest* throat that still supplies the
compressor at target boost, so the vanes sit shut through every spool-up and open once target is
made. Nothing fitted:

- **Sweep and top-end loss are vane geometry**, `A(β) = h·(2πr₂·sinβ − Z·t)`, from 12 vanes of
  1.5 mm swept 21–60°: a 2.8–3.1:1 range, and 8–13% blockage at full open, so a VGT flows *less* than
  the plain housing of the same frame at the top.
- **The petrol/diesel split is derived.** Vanes creep above ~1100 K; `exhaustGasT` gives a lean
  diesel ~880 K and a rich petrol engine ~1235 K. A petrol VGT loses ~19 reliability points, a
  diesel none. A vane ring costs 1.7× a plain housing.
- 2.0 diesel: full boost **2575 → 1800 rpm**, torque peak 2700 → 1900 rpm, worst torque step
  21.2% → 16%, −2 hp at the top. Both diesel presets and test48's Golf TDI (factory VTG) now use it.
- New `tests/test49.mjs` pairs every gain with its price, and checks no build that did not ask for
  a VGT has changed.

Known limit, labelled in code: the throat convention (`A/R × R_wheel` instead of the centroid
radius) undersizes every turbine, so the VGT still needs a wastegate at its open stop.

### Found: `simulateAccel` upshifts at the redline

Golf TDI 0–100 got *slower* with VGT (13.29 → 13.75 s) on a strictly better engine. Cause: every car
upshifts only at the redline. Shifting the same TDI at 3800 rpm instead of 4800 gives **9.80 s vs
13.75 s** (real 8.6 s) while giving up 12 hp. 0–100 also saw-tooths ±1.4 s with final drive.
Measured and written up in `tests/proto/README.md`; the fix (shift at the wheel-torque crossover)
is its own change. test48's 0–100 RMS moves 22.8% → 24.4%, inside budget and traced to this.

### Turbo transient losses — integrated, and audited against real magnitudes

Two transient shaft losses were added to `advanceShaft` (and deliberately **not** to the steady boost
search, so a wastegated frame still holds target once lit): plumbing/intercooler **fill energy**
while boost is rising, and **bearing drag**. Both are real effects. Both were also still fitted, so
they were measured rather than taken on trust — by instrumenting the live model, not by reasoning
about the constants.

**Bearing drag is roughly 5× real, and its exponent is borrowed from the wrong argument.** On a 2.0
four at 1.0 bar:

| frame | shaft rpm | turbine kW | bearing kW | as % of turbine |
|---|---|---|---|---|
| small 54 mm | 183,900 | 46.8 | 1.42 | 3% |
| medium 71 mm | 139,900 | 29.0 | 3.22 | 11% |
| large 86 mm | 39,900 | 3.11 | 0.68 | 22% |

Published journal-bearing cartridges run 0.2–0.8 kW at 100–150k rpm; the large frame here is paying
0.68 kW at *40k*. And the `D⁵` came from the inertia scaling, which is a mass-distribution argument —
Petroff's law gives friction power as `ω²·D³`.

**That oversized term is exactly what buys `test40`'s frame-ordering assertion.** At 0.8 bar, small
vs large 0–100: as committed 6.44 s vs 6.56 s, small quicker by **0.12 s**; with bearing drag at
published magnitude and `D³`, 6.44 s vs 6.39 s, small **slower by 0.05 s**. A 0.17 s swing on a model
whose calibration RMS is ~3% — about 0.2 s on a 6 s car. The claim is true of real turbos, but it
currently sits **inside this model's noise floor**. Note the t90 boost ladder survives that
correction: it is carried by the fill term, not by bearing drag.

**The fill term is attached to the wrong variable.** It scales 6.4× across frame size and only 1.36×
across intercooler size. The charge system that has to be pressurised is the core and the piping, so
the physical dependence is the other way round. Deriving it (`dm = V·dp/RT` times compressor work per
kg) gives 248 J for 2.5 L of plumbing and 894 J for 9 L, against the 280–381 J charged — but
substituting that outright **stalls spool above 1.0 bar**, because the turbine cannot fill a
realistically sized charge system. Same finger the diesel spool cliff pointed at: turbine housing
sizing.

One hypothesis checked and **disproved**: `dB = max(0, b2 − b)` looked like it might ratchet, charging
the plumbing repeatedly on boost ripple. It does not — boost rises monotonically at constant engine
speed, inflation 1.0× at 0.5, 1.0 and 2.0 bar.

Also removed a dead housing heat-soak hook (`HEAT_SOAK` and `HEAT_PR` were both zero, so the term
always evaluated to nothing). A term that can never do anything is not a placeholder; it reads like
modelled physics.

### The pumping loop now includes the exhaust side

`pumpFrictionMEP` charged only for intake depression against atmosphere — the pumping loop
`PMEP = p_exhaust − p_intake` with `p_exhaust` **assumed to be 1 bar**. On a boosted engine the
piston is not pushing against the atmosphere, it is pushing against the turbine, and
`backPressureBar` has computed that since the gas-dynamics conversion. The term was simply never
connected to the work balance.

The consequence was not a small error in a corner of the model, it was a **missing constraint**: a
tighter turbine housing cost nothing at the top end, so nothing pushed back on making one tighter.
That is why turbine housing sizing could not be derived, and it is why the housing has been picked
from a frame size class — small 0.42, medium 0.64, large 0.86 — independent of the engine bolted to
it. Measured across the presets, that gives a **4× spread in exhaust flow per mm² of throat**, and
boost thresholds up to **4275 rpm late** (the 13B lights at 7275 rpm against a real ~3000).

What it costs, peak power, against the same build without the term:

| preset | before | after | |
|---|---|---|---|
| 1.0 Kei Turbo I3 | 114 | 106 | −7.0% |
| 1.5 Turbo Eco I4 | 167 | 152 | −9.0% |
| 2.0 Turbo Hot-Hatch I4 | 240 | 218 | −9.2% |
| 2.5 Turbo I5 (RS) | 303 | 270 | −10.9% |
| 3.0 Turbo I6 (2JZ) | 329 | 290 | −11.9% |
| 2.0 Turbo Diesel I4 | 136 | 123 | −9.6% |
| 6.6 V8 Turbodiesel | 476 | 402 | −15.5% |
| 1.3 Rotary Turbo (13B) | 159 | 149 | −6.3% |

Naturally aspirated engines lose only their pipe back-pressure (0.02–0.19 bar), so the NA
calibration is untouched. Real-car acceleration RMS moves **3.02% → 3.19%** — a regression, and an
explainable one: it is the cost of adding a term that was missing, and the housing sizing it unlocks
is expected to take it back.

Two consequences worth stating rather than hiding:

- **The Grand Prix Pace power target moved 300 → 285 hp.** The reference 2JZ build went from 325 hp
  to 290, so the challenge became unreachable by the build it was authored around. Authored content
  tracks the physics, not the other way round — the same call already made when its lap target moved
  60.0 → 60.6 s. (290 hp is not obviously wrong for the engine it models; a JDM 2JZ-GTE was 276.)
- **A grossly over-flowed frame can now choke an engine into not reaching 100 km/h at all.** A 2.0
  four asked for 2.5 bar on a small frame reaches **7.4 bar** of exhaust manifold pressure against
  2.3 bar of boost; PMEP of 6.4 bar eats the entire bmep and torque falls to 24 Nm at 7000 rpm. The
  car covers 400 m in 19.5 s and asymptotes at 97 km/h. Verified as a real collapse and not a NaN —
  no non-finite cells in the torque grid, and the zero-boost column stays healthy at 176 Nm. `test40`
  threw on the resulting `null`; it now carries it through, because "cannot reach 100 km/h" is a
  legitimate model output and a harness that crashes on one turns a result into an error.

  Not modelled, and flagged: at 7.4 bar expansion that turbine would be far past its 184k rpm limit.
  The real outcome of that build is a **destroyed turbo**, not steady gutlessness.

The intake half of the loop keeps its `ci` reduction, and that factor is **not** physics — it
compensates for `mapTarget()` giving a diesel a throttle plate it should not have. A real diesel is
quality-governed: the intake sits at ambient+boost at every load and torque is set by fuel quantity,
which is also why a diesel has so little engine braking that trucks need exhaust brakes. Fixing it
means re-plumbing diesel load through fuelling rather than through map, which is its own change.
Labelled in place rather than quietly carried.

### Racing line — an honest claim instead of an unachievable one

`test38` asserted the late-apex line **never** costs time on any circuit. That is a claim of
*optimality*, and minimum-curvature-plus-an-exit-bias cannot make it: only a true minimum-lap-time
line could. On a circuit of fast sweepers that only want minimum curvature, a geometric heuristic
can give a little back. It now asserts what such a heuristic can honestly promise — **pays on
balance, and never loses more than 0.5% anywhere**: −0.39 / +0.25 / −1.10 / −0.39 s, net **−1.63 s**.

**Tried first, and reverted: making the line car-aware.** Whether a late apex pays genuinely depends
on the car — a friction-circle argument, since on exit grip is shared between turning and
accelerating, so straightening the exit only helps a car that can demand more than the leftover grip
allows. Deriving the bias that way works and is properly selective (apex 10.8 m later onto a
straight against 4.1 m into more corners), and it would have retired the README's *"the racing line
does not know what car is driving it"*.

It was reverted for two reasons. It did **not** fix the failure — Cape still cost 0.24 s, because
the problem is the shape of the objective rather than the value of the bias. And it invalidated
three test harnesses that manipulate `T.line` directly, `test32` among them, which went from a
passing racing-line-beats-centreline check to failing on all four circuits. The known limit stands,
and a minimum-time line is what would actually retire it.

Third harness-versus-model mismatch in this stretch, and the same shape each time: a comparison that
quietly compares something against itself. `test38`'s first attempt seeded a line cache under a key
the lookup never read and reported 0.00 s deltas — a clean pass on a measurement of nothing.

### Conversion 4 of 5 — turbo, part 4: lag reaches the acceleration solver

`simulateAccel` took torque from a 1-D `tqAt(rpm)` curve built once before the run. That stopped
being valid the moment boost became a state with history: at 4000 rpm a turbo might be at 0.1 bar
because you just floored it or at full boost because you have been flat for two seconds, and a 1-D
curve holds only the fully-spooled case. Every acceleration run started with the turbo already lit.

Now a **2-D grid over rpm × boost**, built once and bilinearly interpolated — `computeVE` carries two
wave solves and a nozzle bisection and is far too expensive per step. Shaft energy is a state
variable in the run, advanced by the same `advanceShaft` the live engine uses so the two cannot
drift apart. NA and supercharged engines keep a single boost row: a belt-driven blower has no shaft
of its own to spin up.

**Result:** lag is real. A large frame on a 2.0 L at 0.8 bar went 5.71 s → **6.39 s** to 100 km/h —
0.68 s of lag that the steady curve could never show. Calibration unchanged at **3.19%**.

Two wiring errors on the way, both worth recording because neither was in the physics:

- **The shaft started from rest at launch.** A standing start is made with the engine already held
  at its launch speed on a slipping clutch or stalled converter at full throttle — brake-boosting.
- **A lift braked the shaft instead of letting it coast.** Closing the throttle cooled the exhaust
  but left the compressor swallowing full airflow, so every upshift dumped all the boost. A throttle
  plate throttles *both* sides.

**And a harness artifact that looked exactly like a physics regression.** Calibration appeared to
blow out to 24% with the turbo cars far too slow and the kei car *faster*. `test41` matches each car
to its real power by monkey-patching `buildTorqueCurve`; the run now goes through `buildTorqueGrid`,
which was not patched, so every car silently ran the unscaled base engine. The kei getting quicker
was the tell — a lag model cannot make a car faster. Second time this session the harness, not the
model, was the thing that had fallen behind.

**Still failing:** `test40`'s frame comparison. The small frame is now only 0.13 s behind the large
one rather than 0.68 s ahead of where it was, and what remains between them is `turboChoke` — the
last fitted turbo number, docking the small frame 18% of its top end at 88% of choke flow, where
nothing is actually choking. Removing it makes the small frame win (6.17 s vs 6.30 s) but costs
calibration (3.19% → 3.44%) and puts the 2JZ back on the rev limiter. The shaft solver says the 2JZ
genuinely holds boost flat to redline, which is honest for a medium frame at 0.9 bar, so what should
roll its power off is VE falling up top — `vePeakRpm`, not turbo work. `turboChoke` stays until that
lands, at which point it should come out with nothing left to paper over.

### Conversion 4 of 5 — turbo, part 3: the shaft equation of motion

**Steady boost is now solved, not asserted.** `spool50` and `spoolWidth` are gone. Where a turbo
comes on song is where its turbine can finally supply what its compressor is drawing, which depends
on the wheel, the housing A/R, the exhaust energy available and the engine's own swallowing
capacity. `boostAvail` bisects the shaft power balance instead of reading a logistic curve in rpm.
Calibration **3.19% → 3.17%**, the best since before conversion 3.

Solving costs a few thousand iterations and `boostAvail` is called for every rpm of every torque
curve build, so it is sampled once per engine into a 26-point table and interpolated — the same
reason a compressor map is a map rather than a formula evaluated at runtime.

**The transient is the energy ODE**, replacing `spoolK`. `dω/dt = P/(J·ω)` is singular at rest — at
500 shaft rpm a 5 kW imbalance is 3×10⁶ rad/s² — so it integrates `E = ½Jω²`, giving `dE/dt = P_net`
and `ω = √(2E/J)` with no division by ω anywhere, sub-stepped at 2 ms inside the caller's step.

**A bug worth recording.** `shaftNetPower` returned the *wastegated* pressure ratio, and the search
in `steadyBoost` asks "can the shaft reach this PR". At the wastegate setting itself the capped value
can never exceed the target, so the search answered no for a frame that had 40 kW of turbine power
spare to make it. Now it reports the raw ratio for the search and the capped one for the result.
Same family as the earlier traps: a cap silently turning into an answer.

**The transient/steady disagreement is fixed, and it was two bugs stacked.**

The first was another **bootstrap failure**, the same shape as setting the turbine's expansion from
the compressor's pressure ratio. `stepBoost` took exhaust temperature from `state.map / mapMax` — so
a turbo at wide open throttle that has not spooled yet reads `1.0 / 3.5` and is treated as **29%
load**. Cold exhaust, weak turbine, never spools: the thing needed to start the process was being
derived from the process having already started. Load for exhaust *temperature* is how hard the
engine is working per unit of charge, which is **throttle**; total exhaust energy still scales with
mass flow, which is handled separately.

The second was in the harness. `test40` measured spool by setting rpm and stepping the integrator
without ever opening the throttle. That was harmless when spool was a logistic curve in rpm that
ignored throttle entirely, and became a real error once spool became the shaft power balance — a
turbo at part throttle genuinely does not spool. The test was measuring a part-throttle spool and
reporting it as lag.

Traced by instrumenting rather than guessing, after a first guess at the cause turned out to be
wrong: the fix appeared to change nothing because the *diagnostic script* had the same missing
throttle as the test. Steady and transient now agree, and spool time lengthens monotonically with
boost (0.05 → 0.07 → 0.08 → 0.09 → 0.10 s) as it should.

**What is still wrong:** those times are too short. The investigation predicted this — bearing drag
and heat soak into the housing are both missing, and both slow a real turbo. `test40` fails on
`2.5 bar should take far longer to build`, which is now a statement about absolute spool time rather
than about the solvers contradicting each other.

**Not yet done:** the acceleration solver still consumes a 1-D `tqAt(rpm)` curve, so `simulateAccel`
has no transient and `test40`'s third assertion — a small frame should be quicker off the line —
still fails. That needs the 2-D rpm × boost grid the investigation identified.

### Conversion 4 of 5 — turbo, part 2: the compressor efficiency island

**Efficiency is a position on the map, not a formula in pressure ratio.** A compressor has an
efficiency *island*: it peaks near 62% of choke flow and falls away in every direction — toward
surge if you starve it, toward choke if you shove too much through, and with pressure ratio as the
losses grow. The old form fell monotonically with PR by construction, which is not what a real map
does. Calibration **3.20% → 3.19%**.

**This is what makes `test40`'s over-flow penalty land.** Asking a small frame for too much now
collapses its efficiency, and the charge arrives hot — paid in physics rather than by a `choke`
constant. That failure is gone.

**And it corrected a test.** `test40` asserted compressor efficiency must fall monotonically with
boost. It does not: the kei car it sweeps starts at **32% of the frame's choke flow**, deep on the
surge side, so raising boost walks it *toward* the island centre before it walks off the far side —
0.56 → 0.69 → 0.76 → 0.76 → 0.69. The assertion encoded the old fitted formula. Replaced with what
must actually hold: efficiency ends below its peak, starts below its peak, and the charge gets
hotter the whole way. Changed because it was wrong, not to go green.

**Also derived: the choke ceiling.** A frame running out of breath up top is the compressor
choking — past the inducer's sonic limit it cannot pass more air however hard it is driven. Now a
hard airflow cap taken from the same inducer area as the flow rating, so the rating and the limit
cannot disagree.

**One thing tried and put back.** Removing `turboChoke` at the same time looked right — it is the
symptom the choke ceiling explains — but it put the 2JZ back on the rev limiter, because choke only
bites on a frame that actually chokes. What rolls off a turbo that *never* chokes is **boost taper**,
the compressor running out of shaft speed as the wastegate closes, and that needs the shaft power
balance still to come. `turboChoke` stays for that one job and is now labelled as the stand-in it is.
The lesson is the ordering: do not remove a fitted term until the mechanism replacing it exists.

**Still failing:** `test40`'s last assertion, that a small frame should be quicker off the line at
low boost. It spools at 1711 rpm against the large frame's 3554 and is still slower to 100, because
the acceleration solver uses **steady boost per rpm and models no transient at all** — the README
has listed that as a known limit from the start. It is the shaft equation of motion, and it is the
next piece.

### Conversion 4 of 5 — turbo, part 1: the turbine as a nozzle

The first piece of the turbo conversion, and the one that unlocks the rest. Chosen first because it
also repays conversion 3.

**A frame is a wheel.** Solving the old fitted flow ratings (32 / 55 / 82 lb/min) for the exducer
diameter that would produce them gives **54, 71 and 86 mm** — standard real wheel sizes (GT2554R,
GT2871R, GT3586R). Those fitted numbers were consistent with real hardware all along, so `flow` is
now derived from the wheel and lands on the old values to within 1%. `TURBO` gains `exd` and `ar`,
the turbine housing A/R that people agonise over when choosing a turbo and that has been buried
inside the lumped `spool50` until now.

**A turbine is a nozzle of fixed effective area.** Exhaust cannot leave the manifold except through
it, so manifold pressure rises until the flow fits: `ṁ = A·f(PR)`. Throat area comes straight from
the A/R definition — volute throat over the radius to its centroid, so `A = (A/R)·R_wheel`, with no
fudge factor. Getting this wrong makes spool impossible by construction, which is how the
investigation found it: setting the turbine's expansion equal to the *compressor's* pressure ratio
means no boost gives no expansion gives no power gives no boost, and a turbo could never start.

**And a wastegate, because without one the model is wrong by 3×.** Routing every gram of exhaust
through a fixed throat gave 3.5–4.5 bar of manifold pressure on the presets against a real 0.5–1.5.
Holding boost is the gate's whole job, and the steady state is a power balance: the turbine only has
to supply what the compressor draws, and the surplus goes around it. Solving `P_turbine(PR) =
P_compressor` puts the presets at **0.4–1.65 bar**, where real boosted engines measure.

**Residual gas is a pressure RATIO, not a back-pressure.** What decides how much burnt gas stays in
the clearance volume is `p_exhaust/p_intake`, not exhaust against atmosphere. The distinction does
not matter on an NA engine and matters enormously on a boosted one — the old absolute form would
have charged a turbo running 2 bar intake against 3 bar exhaust a **38% VE loss**. This is the
conversion-3 defect the investigation predicted: every turbo engine had been missing most of its
back-pressure, and the fix needed both halves.

**Result: real-car acceleration RMS 3.38% → 3.20%**, the first conversion to *improve* the
calibration rather than cost it. Top speed unchanged at 6.7%.

**One piece of authored content had to move.** The Grand Prix Pace challenge target was written when
turbo engines carried no manifold back-pressure; its reference build now clears 60.0 s by only
0.29 s, inside `test36`'s 0.5 s margin requirement. Target moved to 60.6 s. Challenge targets are
content and have to track the physics, which is exactly what that test exists to catch.

**Still to come in this conversion:** the compressor map proper (Euler tip-speed relation, the
efficiency island, choke), and the shaft equation of motion for real transient spool. `test40` stays
failing until those land — its over-flow penalty needs the efficiency island.

### Conversion 3 of 5 — gas dynamics, round 2

Two corrections, both omissions rather than tuning, and one experiment rejected on measurement.

- **Finite-aperture averaging.** Both waves were sampled at an *instant*, and neither valve event is
  one. The cylinder sees the wave averaged over the window the valve is open for, which multiplies
  it by `sinc(π·Δn/2)` — fast oscillations damp far more than slow ones, and it needs no new constant
  because the crank angles are already in the model. Leaving it out let the ram and scavenge troughs
  coincide at 6000 rpm on the ITB screamer and dig a 15% hole in the VE curve. Calibration 3.38% →
  **3.33%**.
- **Back-pressure belongs in the overlap driving pressure.** Flow across the overlap window is driven
  by the difference between the ports, and the exhaust port does not sit at atmosphere — it sits at
  atmosphere plus back-pressure, with the wave on top. Adding the steady term makes a big cam lope
  and refuse to pull cleanly, which is reversion, and it **fixed `test28`**. Calibration 3.33% →
  **3.78%**, still inside the 5% threshold. Worth noting the prediction that motivated it was wrong:
  I expected reversion to grow as revs fell, and it comes out flat, because `u ∝ √(bp) ∝ N` while
  the overlap window goes as `1/N`, so the product is rpm-independent. Right mechanism, wrong
  reasoning about its shape.

**Rejected: removing the base VE bell.** The plan said the fix for `vePeakRpm` was not a better bell
but no bell — a flat, port-flow-limited envelope with the Mach term providing the fall and wave
action providing the structure. Built and measured: real-car calibration **3.33% → 10.89%**, every
car slower. Removing the bell exposed two mechanisms the model does not have — low-rpm charge
short-circuiting through a big overlap, and whatever caps peak VE below the 1.2 clamp, which the
screamer now pins against from 7500 rpm up. The thesis still looks right; it needs those two first.
Reverted, and the base envelope it was replaced with (charge heating on the port walls, density
following `T0/(T0+ΔT)` with ΔT ∝ 1/N) is recorded here because it is the right starting point when
this is retried.

**Test movement.** `test28` fixed. `test38` now fails: on the *fast* circuit the late-apex racing
line costs 0.24 s where it gains 0.39–0.99 s on the other three. That is not a gas-dynamics defect —
it says the late-apex bias is not universally beneficial and the heuristic needs a per-corner test
rather than a blanket shift. `test40` still fails and is still turbo-map physics: a small frame
159% over-flowed at 2.5 bar is not being penalised.

### Conversion 3 of 5 — gas dynamics  *(round 1)*

Retires **five** fitted numbers at once — `CAM{peakShift, scav, lowLoss}` and `EXHAUST{topGain,
lowLoss}` — and replaces them with wave action derived from pipe geometry. `topGain` and `scav` had
to go together: they were two knobs describing one event, the rarefaction returning from the
collector during overlap, so deriving either alone would have left the other double-counting it.

**Two mechanisms, because they really are different.** The intake is a **Helmholtz resonator**
during induction — runner as neck, cylinder as volume — which is the textbook treatment with
published experimental backing. The exhaust is a **reflection comb**: the blowdown pulse leaves at
EVO, inverts off the collector, and must arrive back during overlap. Neither is a free bonus; both
swing *both ways*, so a badly matched pipe costs VE, which is why an over-sized header guts the
bottom end.

**New inputs.** Intake runner length (LONG / MEDIUM / SHORT / **VARIABLE** — a variable-length
manifold is just two lengths and a flap, which is all a DISA or VarioRam is). Exhaust grade is now
geometry rather than a bonus: bore-scaled primary diameter, system pipe **sized from the engine's
own flow**, and `sigma`, the path-length spread — literally what "equal-length header" claims.

**Derived and shown in the DESIGN panel:** cam overlap (from duration and LSA, and correctly
*negative* on a stock cam), runner length and where it rams, primary length with its tuning order,
and where it scavenges. A header is **cut for the engine**: the tuning relation is solved for length
at the lowest buildable order, which produces 525–768 mm primaries at k=3 — what people actually build.

**Also now derived:** exhaust gas temperature, from the energy balance rather than assumed. Petrol
743–828 °C, diesel 369 °C, rotary and two-stroke over 1150 °C — all correct, and it feeds back into
the speed of sound and so into where the header tunes. Late intake valve closing too: a 284° cam
closes 52° after BDC and traps ~13% less charge at low rpm, which is what `CAM.lowLoss` stood for and
why VVT exists (modelled as 45° of phaser authority moving IVC, not as a recovery percentage).

**Results.** Presets making peak power at the exact rev limiter: **2 → 0**, the target this
conversion existed to hit. Real-car acceleration RMS 2.66% → **3.38%** (threshold 5%), top speed
6.5% → **6.7%**. The acceleration regression is real and is not hidden: removing a fitted top-end
bonus costs absolute output on several presets, and their specs were chosen when that bonus existed.

**Unresolved, and left failing rather than papered over:** `test28` (a torque converter should hurt
a peaky engine) and `test40` (an over-flowed turbo frame should be penalised on a lap). Both encode
behaviour calibrated against the old fitted curve shape, and both now disagree with the derived one.
They are honest disagreements, not crashes, and weakening them to go green is exactly what this
project's rules forbid. Second round needed.

**What was tried and rejected.** Deriving the base VE peak from Taylor's Mach knee. It is the wrong
quantity — Z = 0.5 marks where the ports start to choke, which is near the *power* peak, not where
volumetric filling peaks. It put the peak at 0.92–0.97 of redline on every engine and blew the
calibration out to **54% RMS**. `vePeakRpm` stays asserted for now; what should replace it is not a
better bell but *no bell* — a rising, port-flow-limited envelope with the Mach term providing the
fall and wave action providing the structure.

### Investigation — the slip-ratio model, rotational inertia, and a defect in the shipped physics

Not a release entry: nothing here shipped. It is recorded because the experiment **found a real
defect in the model that is on `main`**, and because the failures are part of the finding.

Wiring up the slip-ratio curve — `μ = μ_peak·sin(C·atan(B·s))` with a wheel-speed state variable and
`I_eff = I_wheels + I_engine·ratio²` — moved the real-car 0–100 calibration from **2.66 % to 7.79 %
RMS**, past the suite's 5 % threshold, with every car coming out slow.

Isolating it: inertia alone costs **16.27 %**; inertia plus slip costs **7.78 %**; slip with engine
inertia set to literally zero still costs **5.37 %**. So the regression is about half slip dynamics
(≈2.7 pp) and half engine inertia (≈2.4 pp) — an early reading of "inertia dominates, the slip model
is fine" was wrong and is corrected here.

Three explanations were tested and all three are dead. **Driveline efficiency** would need 0.972 on
an RWD manual against a real 0.88–0.93. **Engine inertia** would need 0.03 kg·m² against a real
0.10–0.20. **Tyre grip** is backwards — cutting μ made it monotonically worse (7.22 → 9.08 → 14.10 %)
because the cars are already too slow.

What is left is the AWD WRX at **+5.9 %**, unmoved by a 15 % grip swing, which traction cannot
explain. Reflected engine inertia in first gear is ≈21.6 kg·m² ≈ 190 kg of apparent mass on 1470 kg —
**+13 % effective mass, ≈+5 % on 0–100.** The inertia term is right; **the shipped model has been
giving every car a free ~6 % by never charging rotational inertia**, and the 2.66 % calibration was
reached with that discount in place, against a hard grip clip that flatters the launch in the same
direction. Two compensating errors reading as accuracy.

Reverted rather than shipped. The fix is the **launch model** — the clutch as a torque-capacity limit
rather than a kinematic rpm hold — after which slip and inertia go in together and the set is
recalibrated once. Documented in full in the README, including two harness failures of the same kind
(monkey-patching a script-scope `const`, which silently produced identical sweep rows and was briefly
reported as a null result). **Rim material/weight** is deferred behind the same work.

### Changed — the conversion plan

Now **five** steps, not four. Exhaust is folded into a **gas dynamics** step rather than standing
alone: `EXHAUST{topGain, lowLoss}` and `CAM{scav}` are separate fitted knobs for one physical
effect — the pressure wave returning down the primary during overlap — so deriving either alone
leaves the other double-counting it. That same step covers intake ram and wave tuning, and is what
should finally retire `CAM{peakShift}` and roll off the two presets that still peak at the limiter.

Order: valvetrain ✅ → tyre ◐ → **gas dynamics** → turbo maps → combustion cycle.

### Conversion 2 of 5 — tyre  *(partly done)*

Unlike the valvetrain, this mostly **adds physics that was missing** rather than replacing fitted
coefficients — "identify the reason and add the functionality".

- **Rolling resistance now rises with speed.** Hysteresis grows with how fast the carcass is
  deformed, so Crr climbs roughly with v². Checked against Michelin passenger-tyre data (0.010 at
  80 km/h, 0.013 at 160, 0.016 at 200); a fixed Crr was understating resistance by 60% at the speeds
  a fast car actually reaches. Wired into the acceleration run, the top-speed scan and the lap solver.
  **Top-speed accuracy against real cars: RMS 9.3% → 6.5%, mean bias +5.3% → +1.8%.** The Hellcat —
  the one reference car that is genuinely neither governed nor rev-limited — went from +4.1% to +0.6%.
- **Tyre speed rating** is now a spec you choose (T/H/V/W/Y/(Y)), defaulted per compound, shown in
  the VEHICLE panel and flagged red when the build out-runs it. A drag radial rates below a touring
  tyre, so fitting one for the strip caps what the car can safely do.

**What it deliberately does not do.** The rating does *not* cap top speed. Four of the reference
cars stop short of their drag-limited speed because of a manufacturer governor, and capping them
with a tyre rating would produce the right number through the wrong mechanism — the residual +3 to
+8% on those four is a missing ECU limiter, not a missing tyre model.

**What was tried and rejected.** Deriving the rating from tyre dimensions. Sidewall height is the
obvious proxy and it is confidently wrong: it rates a McLaren F1's tall 315/45R17 at 170 km/h when
the real tyre is good for 390. Rating comes from the belt package and materials, which the model
does not represent, so it is an input rather than a bad derivation.

**Still to do in this conversion:** the slip-ratio curve, replacing the hard `min(driveF, mu·N)` grip
clip. It was built, and it is **parked** — see the investigation above. It needs a wheel-speed state
variable in the acceleration integrator, and it cannot land until the launch model is reworked.

### Conversion 1 of 5 — valvetrain and port flow  *(done)*

The head is now modelled from geometry and mechanics rather than assumed. New inputs: **valves per
cylinder** (2/4/5), **valve material** (steel/titanium), **valve springs** (stock/performance/race).
Everything else is derived:

- **Intake valve diameter** from a packing limit measurable off a real head (2-valve canted 0.50 of
  bore, 4-valve pent-roof 0.39 each, 5-valve 0.31). Total intake area over bore area comes out
  0.250 / 0.304 / 0.288 — five valves are *worse* than four, which is why the industry dropped them.
- **Valve mass** from its own geometry: a head disc that scales with diameter on a stem that does
  not, since stem length is set by deck height. Derived masses land inside real published bands
  from 31 mm to 52 mm — a 3× mass range. (Scaling the stem too, the obvious mistake, put a 52 mm
  valve at 227 g against a real 152 g and predicted a big V8 floating at 3800 rpm.)
- **Valve float** from the spring/inertia balance: `m_eff·accel·(L/2)·(2π/θ)²·ω² ≤ F_seat + k·L`.
  Shown in the DESIGN panel and flagged red when it falls below the redline, because then the
  engine cannot use the rev range it claims.
- **Port choking** from Taylor's inlet Mach index. The loss grows with the square of the excess
  over Z = 0.5, which is what a dynamic-pressure loss does; the constants reproduce Taylor's
  published curve and are not fitted to these engines.

**What it fixed.** Presets making peak power at the exact rev limiter: **4 → 2**. The 5.0 V8 Muscle
(peak 100% → 81% of redline) and the 6.2 S/C V8 (100% → 95%) are both big-bore two-valve engines,
and both now roll off for a stated reason — Z = 0.69 and 0.58 at the limiter. Real-car acceleration
calibration **unchanged at 2.66% RMS**.

**What it did not fix, and why.** The ITB Screamer and the V12 still peak at the limiter. Both are
well-designed four-valve high-revvers that genuinely are neither port-choked (Z = 0.54, 0.47) nor
float-limited (16124, 14686 rpm). Their peak position is set by intake wave tuning and charge
trapping — the next conversion. `test44` records this as a budget of 2 that cannot silently grow.

**Still fitted, marked for removal:** `CAM{peakShift, ampMul, loWiden, lowLoss, scav}` still shapes
the base VE bell curve. When wave tuning and trapping are derived, the powerband position will
emerge from cam duration instead of being asserted by `peakShift`.

---

## [0.6] — 2026-08

The housekeeping release: versioning, a changelog, and the test suite finally under version control.

### Added
- **`CHANGELOG.md`** — this file.
- **Build numbers.** Every commit is stamped `v0.6 build N`, where N is the commit count.
  `node tools/stamp.mjs` writes it, `--check` proves a committed stamp matches its history.
- **`tests/` is now in the repository.** The entire suite — 18 files including the real-car
  acceleration calibration and the internal-consistency checks — had existed only on a scratch disk
  and would have been lost with the machine it sat on. It is the ground truth the v1.0 rewrite will
  be judged against, so it belongs in the repo.
- **`tests/run.mjs`** — a runner that reports by **exit code**. The ad-hoc runner it replaces
  grepped stdout for "FAIL", which meant a test that *crashed* was reported as passing; `test42` sat
  broken and green that way.
- **`tests/aero.mjs`** — the first check of the drag model against real cars. Nothing previously
  tested it: the existing calibration only covers 0–100, which is traction-limited and says nothing
  about aerodynamics.

### Fixed
- **The lap solver and the acceleration run now have a rev limiter.** `bestGear()` skipped every
  gear that would over-rev except the top one, then returned torque clamped to the redline — so past
  its gearing's own ceiling a car kept making peak wheel torque and only aerodynamic drag stopped
  it. A 6.2 supercharged V8 coupe geared for 259 km/h was reaching **372 km/h on the Nordschleife —
  9184 rpm, 43% past its 6400 redline** — and its 1000 m trap read 366 km/h.

  This gave backwards tuning advice, not merely a wrong number: with no limiter, short gearing cost
  nothing on a straight, so the app rated the *shortest* final drive as the fastest way round the
  Nordschleife. Corrected, short gearing costs 17 s and the optimum moves to a tall setting.

  Cars whose top speed is drag-limited rather than rev-limited are bit-identical, and the real-car
  calibration is unchanged at 2.66% RMS.

### Changed
- **Greek translation paused** while the physics core is rewritten. New strings must still be
  wrapped in `tr()`; the untranslated backlog is counted, printed on every test run, and held to a
  budget that has to be raised deliberately. The debt stays visible instead of being hidden by
  deleting the check.

### Known limits (documented, not hidden)
- No engine braking above the limiter, so a steep descent can carry a car a km/h or so past it.
- Power peaks *exactly at the rev limiter* on four presets (2.0 ITB Screamer, 5.0 V8 Muscle,
  6.2 S/C V8, 6.5 V12) — `computeVE`'s valve-float term only bites *above* the redline, so those
  curves never roll off inside their own rev range. Real engines peak at 90–98% of redline. Fixing
  this properly needs a valvetrain model, which is the first v1.0 conversion.
- Turbo lag does not reach the performance numbers; both solvers use steady boost per rpm.
- The racing line does not know what car is driving it.

---

## [0.5] — earlier

Everything below shipped under the v0.5 label, which was set at PR #9 and never moved again through
28 further merged pull requests. The list is grouped by area rather than by release.

### Vehicle and track
- Vehicle layer: chassis, drivetrain, tyres, aero → acceleration and top speed (#22), corrected so
  performance no longer depended on live driving state (#23).
- Brakes and suspension, with 100–0 and 0–200–0 tests (#24).
- Chassis-linked factory fitment, and the gearing number explained (#29).
- Launch clutch model and top-speed search fixed — peaky engines were being penalised (#30).
- Gearbox types: manual, sequential, DCT, torque-converter automatic (#31).
- Differentials: open, viscous LSD, clutch-plate LSD, spool (#32).
- Test track: three circuits, a lap solver, a limit-coloured map (#33).
- Racing-line optimisation and a hot-lap report with corner speed traps (#35).
- Track elevation, GPX circuit import, and the Nordschleife (#36).
- Track objectives, with lap time on the scorecard (#37).

### Engine
- Configurable engine designer (#2) — the v0.3 milestone.
- Cooling subsystem (#3).
- Turbo spool and lag, plus a power-calibration and curve-shape fix (#4).
- Dynamic throttle and load driveline — drive it, rather than setting rpm (#5).
- Cam profiles and VVT (#6).
- Fuel types: pump and race gas, E85, methanol (#7).
- Electrical subsystem: alternator, battery, ignition misfire (#8).
- Auto ignition timing, induction and metering systems (#9) — the v0.5 milestone.
- Reliability and wear simulation (#10).
- Load model fixed (a torque-valley trap), slow deceleration fixed, DFCO added (#13).
- Engine presets, a 1.6 sport default, cylinder dropdown (#15).
- Forced-induction depth: turbo configurations, supercharger types, anti-lag, nitrous (#16).
- Emissions and sound: CO/HC/NOx, catalytic converter, engine-note character (#17).
- New engine types: diesel, two-stroke, rotary (#20).
- Diesel realism: cylinder-pressure cap and top-end falloff, 6.6 preset retuned (#25).
- AUTO fuel mixture — a 3D ECU AFR map over load × rpm (#26), made the default with a live
  visualiser (#27), then made editable cell by cell (#28).

### Interface
- Offline support, PWA, sound, thermal model, repo hygiene (#1).
- Engine view reworked into a test-bench schematic; WEAR toggle and full-screen (#11).
- Scoring, dyno-pull logging, file save/open/share (#12).
- Intercooler sizes, in-app Guide and Options tabs, tab-aware side panel (#18).
- Strategy layer: parts cost, budget, reliability, objective challenges (#19).
- Portrait-friendly responsive layout and Greek localisation (#21).
- Printable dyno report: PNG and library-free PDF export (#34).

[Unreleased]: https://github.com/ipaliog-a11y/Engine_simulator/compare/v0.7...HEAD
[0.7]: https://github.com/ipaliog-a11y/Engine_simulator/releases/tag/v0.7
[0.6]: https://github.com/ipaliog-a11y/Engine_simulator/releases/tag/v0.6
