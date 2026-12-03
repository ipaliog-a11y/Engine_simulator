# v1.0 decision log

Every ruling made on the owner's behalf on the road to v1.0, one line each, newest last. The owner may overturn any
of them; a later build then reverses it. Format: `build N · item · ruling · why`.

## Standing (owner, 2026-12-02)

- The orchestrating session merges each green PR; a new session runs each build (`plans/v1-autopilot.md`).
- Rotaries: one derivation attempt before v1.0, else a named gap.
- Stop for the owner only on the conditions in `v1-autopilot.md` rule 5.
- C4 (owner, 2026-12-03): the 0–100 gap is launch grip, not the launch logic (812 and C8 Z06 trap speeds match
  MT and C&D within 1–3 mph). A sourced raise of the longitudinal peak mu may move more than 20 cars (Q6b).
- Rollout (owner, 2026-12-03): a sourced per-car `real.rollout` preset flag, not a named list (Q6a).
- Q12a's two named gaps (owner, 2026-12-03): fixed before v1.0, not left named: test113's 918 race heat (Q12b) and
  test238's Model 3 wet ESP (Q12c).

## Rulings

- build 489 · Q1 · test42: CRANKING, COASTING DOWN, STOPPED — PRESS STARTER go on `I18N_PAUSED_KNOWN` · Greek paused (AGENTS §0.1).
- build 489 · Q1 · test117 floors re-locked: Ioniq 4.75 → 4.88, Qashqai 5.66 → 5.70 · traced to builds 441 (crevice loss) and 476 (valve pumping), derived physics.
- build 489 · Q1 · test136 Plaid re-locked: contKW 750 → 749, 0–100 2.525 → 2.570 s, 0–60 2.435 → 2.480 s · traced to builds 446 (magnet eddy loss) and 450 (per-axle AWD launch grip).
- build 489 · Q1 · test250 re-locked at this build's figures · build 425 and later derived builds moved them; this build's `PS_OOL_TQ` fix moves the Prius on Alpine Pass 8.393 → 8.378 L/100 km.
- build 489 · Q1 · `PS_OOL_TQ` = 0.98 for both the power-split line and the cycle's candidates · MG1 sets the engine's speed, so no gearbox reserve applies; Prius WLTP 6.28 → 4.46 (maker 4.14).
- build 489 · Q1 · test145 and test170 left red · they are Q2 and Q3.
- build 490 · Q4 · The `parts.js` catalyst-ramp comment fix from PR #449 is dropped from Q4 · outside the docs lane; left for a code build.
- build 491 · Q9 · S660, Beat, Cappuccino, 370Z, GR86 marked governed (kei 140, EU 250, GR86 225) · sourced limits; GR86 by derivation (same 140 mph as the 200 PS GT86)
- build 491 · Q9 · R34 keeps 276 hp, marked unsure, named gap (test301) · the 280 PS agreement figure is Nissan's only rating; no sourced crank figure
- build 491 · Q9 · Aygo keeps 14.2 s · Toyota UK 2014 manual figure; the −22% is the model's (C5), named in test301

- build 492 · Q2 · `PISTON_SPEED_LIMIT` = 26.9 m/s, Audi's published mean piston speed for the 5.2 V10 at 8,700 rpm · the fastest production figure a maker publishes; no preset exceeds it at its redline
- build 492 · Q2 · test130's radiator check (red on `main`): Radical and Trabant on `RAD_KNOWN` · the editor's type redline range clamps their redlines; a fix is outside Q2's lane
- build 493 · Q5 · C3 closed as a named gap: ten NA engines past 10% on test302's `C3_KNOWN` · at their rated rpm the model's BMEP is 11.1–12.6 bar for overs and unders alike, real 9.7–14.4; the spread is per-engine cams and ports the presets do not carry (LP610-4 and STO share inputs, rated 602/631 hp)
- build 493 · Q5 · #438's compressible intake valve and runner compliance not shipped · derived, but they move overs and unders alike (BAC Mono to −18%, Aygo, MX-5 ND, GR86 newly past −10%); #435–#437 are exhaust-side and closed with them
- build 493 · Q5 · Q5b added: sourced cam timing for the listed engines · a preset data build, outside the engine lane
- build 494 · Q5b · No cam card shipped; all ten stay on `C3_KNOWN` · swept 230–320° the unders stay 10–21% under; the M156's forum card (no separation) moves it +18% → +28%; no factory card found for the others
- build 494 · Q5b · The gap is not cam timing; left open for ports, runners or combustion · a later physics build, not a preset one
- build 495 · Q6a · `real.rollout:true` on the Plaid (EV Database: Tesla's 2.1 s subtracts the 1 ft rollout) and the C8 Z06 (its 2.8 s is GM's 0–60 claim; C&D rollout 0.2 s) only · makers' 0–100 km/h figures are from standstill, so no other car is flagged without a source.
- build 495 · Q6a · the model's own time over the first 0.3048 m is subtracted, not a fixed 0.3 s · it is derived per car (0.23–0.37 s), and agrees with C&D's measured 0.2–0.3 s.
- build 495 · Q6a · test61 KNOWN: the C8 Z06's `slow-car` retired (+27% → +17%) · shrinks a list.
- build 496 · Q7 · C2 closed as a named gap: RX-7 FD and RX-8 on test303's `ROTARY_KNOWN`; `typeImep` stays 0.70 · only the slow burn is sourced (0.90, without wall heat and seal leakage); no single factor fits the RX-8's curve (at 1.0: power −7%, torque +10%); the shape is the fitted `veBell`
- build 496 · Q7 · 0.90 (1 − rotaryLost) not shipped, though it brings the RX-7 within 10% · it drops two known losses unsourced, a fit by omission; offered to the owner as a choice
- build 497 · Q8 · VGT schedule unchanged · at the Amarok's and LC200's plateau rpm the vanes are fully shut and short of target: the ring is the size class's, not the maker's; Q8b sources the turbos
- build 497 · Q8 · Ram on test304's `VGT_KNOWN` · full 2.28 bar from 1600 rpm; 1356 Nm is 25.4 bar BMEP, above the diesel IMEP ceiling (build 199)
- build 497 · Q8 · No `tqLimit` on the overs; GNX, Hellcat, Supra A80, 300ZX, Sierra RS, Sport quattro, Evo IX on test304's `OVER_KNOWN` (R1) · build 138 sets one only on a maker-quoted plateau; all are quoted at a single peak, six predate torque-based ECUs
- build 497 · Q8 · ZL1 needs nothing · now +5% at its peak
- build 497 · Q8 · Delta Integrale on `OVER_KNOWN`, LC200 on both lists, 330d on `VGT_KNOWN` · found by test304's sweep of every boosted engine; LC200's quoted plateau (probable) goes with Q8b
- build 498 · Q11 · Lap time ruled out of the v1.0 scoreboard · the model's Nordschleife (20.26 km trace) and VIR (5.26 km Full Course) are not the circuits published times use (20.832/20.6 km; Lightning Lap's 6.6 km Grand Course); Laguna Seca matches but Motor Trend's times could be found only secondhand. Probe: model 7-8% slow there (720S 97.0 vs 89.78 s, 458 103.4 vs 96.22 s), left for a later lap build
- build 498 · Q11 · Elk-test speed not scored; test173's four cars on `MOOSE_UNSOURCED_KNOWN` · no published speed for their variants (km77's 74 km/h Civic is the FL5); km77's 83 km/h Model 3/Y are other variants; the GR Yaris figure is video-only. No `real.moose` shipped without a source
- build 499 · Q8b · `compExd_mm` sourced (all unsure): Amarok 60 (Garrett GTD2060V sheet), 330d 60 (GTB2260VK wheel listings), LC200 48 (IHI VB23 listing); LC200 `tqLimit` 650 (Toyota's 1600–2800 rpm plateau via GoAuto 2007) · the makers' hardware in place of the size class; LC200 leaves both test304 lists
- build 499 · Q8b · Amarok (hp −14%, tq −16%) and 330d (tq −14%, 0–100 +13%) newly past 10%, shipped anyway, on `VGT_KNOWN` · the wheels are the makers'; at equal boost the 60 mm frame loses ~11% torque to back pressure through the model's fully open vane ring, a physics gap (the real Amarok turbine is smaller still, 47 mm); keeping the size class would hide it by an unsourced input. Owner may prefer withholding the two wheels until a boost-model build
- build 499 · Q8b · No `turboPart` turbine size on the presets · probed: a 47 mm turbine does not close either car, and a designed part changes how the editor shows a factory engine
- build 500 · Q3 · the lap solver counts the inside tyre's camber (`latCamberIn`), as `stepCar` does · solver and stepped car disagreed (derivation fix; orchestrator); laps −0.01 to +0.88%, no scoreboard figure.
- build 500 · Q3 · test170 named lists: OFF_KNOWN FK8 6.7, STI 6.4, GT3 8.4, Model 3 7.3 m; LAP_KNOWN STI 5.8, GT3 12.1, Model 3 11.4%; BETA_KNOWN GT3 33, Model 3 30° · tread heat in slides and transient lean, which the solver's steady plan omits (orchestrator); general limits unchanged.
- build 500 · Q3 · test116 Radical re-locked: AERO_KNOWN gap 0.068 → 0.105 (1.933 → 1.896 g at 180 km/h, −1.9%) · traced to this build's `latCamberIn` (derived); ruling rule 3.
- build 501 · Q10 · Redline range admits every factory engine's redline · its clamp moved two makers' figures (Radical 10,500 → 9,500, Trabant 4,500 → 5,500 rpm); `RAD_KNOWN` emptied
- build 501 · Q10 · test198 expects `fric` for the GR Yaris, STI, Evo IX and Huracán · build 457 sourced these couplings on purpose and never updated the test. Not changed: whether a clutch-only coupling (GR-FOUR, Haldex) is better modelled as a `lock` with a limit, because that would move lap tests in Q3's lane
- build 501 · Q10 · X1: Supra `ACC_KNOWN` 16 → 11, STI retired (+7.0%); Supra `T100_KNOWN` retired (+7%) · each measured at this build
- build 501 · Q10 · R1: test305's `C5_KNOWN`: Countach, Mustang 289, Carrera RS 2.7, Dino, 190E, 993 Turbo (period road tests), Alto Works, Model Y, Ioniq (modern) · no source places the gap in the model; caps are today's errors. The gross flag on the E-Type and Mustang 289 is checked; ECU-limit overs are already on test304
- build 501 · Q10 · R2: `GAP_KNOWN`, `SPOOL_KNOWN`, `AERO_KNOWN`, `SPA_LIGHT_KNOWN`, `LIFT_KNOWN` signed off as they stand · each already gives its reason in its test; the electric motors, the 13B's spool, the wing angles, 1 °C at Spa and the Mustang's Torsen have no source that would close them
- build 501 · Q10 · `EV_RATIO`, `AERO_FRONT/REAR`, `AERO_FLOOR` kept as rules until after v1.0 · 58 of 108 engines have no sourced exhaust valve; no maker publishes the lift of a splitter, a lip or a floor. Ruled under the owner's delegation, and the owner may overturn it
- build 502 · Q12a · test30, 32, 38, 62, 85, 244 press GO / START CHALLENGE · build 436 made TRACK and CHALLENGES open on a setup screen (a UI change, on purpose); no figure moved.
- build 502 · Q12a · test70 circle re-locked to atan(wb/R) + Kus·ay (0.94° → 0.80°) · traced to build 450's bicycle-model understeer term (derived, Gillespie).
- build 502 · Q12a · test178 stall: lift falls below CLmax, drag rises · traced to build 456's post-stall law (derived, Abbott & von Doenhoff; Hoerner).
- build 502 · Q12a · test113 918 on `LONG_RACE_KNOWN` · build 446's race heat duty factors (40% at 2.5×, 25%) are unsourced; the pack derates to 0 by lap 24 and leaves 7.4 MJ; held only while the derate is the cause.
- build 502 · Q12a · test238 Model 3 on `ESP_WET_KNOWN` at 0.356 (FMVSS 126: 0.35; measured 0.3550) · build 450's camber and tread heat in `stepCar`; a fix to the stepped car or the ESP thresholds would move many tests, left for a later build.
- build 503 · Q6b · `TYRE_MU_X` (1.15) and the compounds unchanged · the model's sport-tyre stops (1.06–1.11 g) agree with C&D's within ~5% (Hellcat: 70–0 in 159 ft = 1.03 g, skidpad 0.92 g, so long/lat 1.12); a 0.95 g launch would need a rear mu of 1.24 (C8 Z06) to 1.55 (Hellcat), which would put braking near 1.4 g: a fit. C4's premise (peak mu) did not hold
- build 503 · Q6b · no sourced sport or semi value found · rig sets found are touring tyres: 205/65R15 (Sensors 2018, doi 10.3390/s18030896) PDX1/PDY1 1.10/0.93 = 1.18; Pacejka's book 205/60R15 1.21/0.99 = 1.22 (quoted from memory, unverified). +3–6% would close about a sixth of the gap, and would move street and eco too; their PDX2 disagree (−0.185 vs −0.037)
- build 503 · Q6b · orchestrator ruling (d): closed as a named gap, test305 C4 entries with caps (measured at build 502): ZL1 30, Atom 30, 812 29, C6 Z06 21, Giulia 20, M2 20, Hellcat 18, C8 Z06 18, F1 15, Mustang 12, 330d 14; and the other rear-drive cars past 10%: RX-7 15, RX-8 38 (rotary, test303), Ram 14, Hilux 12 (eco-tyre pickups, not traced) · candidate (a), a sourced low-slip-speed mu term, is logged under "After v1.0" in v1-autopilot.md
- build 503 · Q6b · still unnamed past 10% on 0–100 (outside the ruling's rear-drive scope): Golf GTI +11, 992 Turbo S +12, GT-R +18, Amarok +17, Plaid +11 · for a later list build
- build 504 · Q12c · the ESP's peak slip (`pkF`/`pkB`) scales by `driveGripNow` (tread heat, wear, camber) as well as surface and wet · the same wrong-grip fault Q3 fixed for the driver (derivation fix); Model 3 0.3550 → 0.3074, `ESP_WET_KNOWN` retired; fingerprint and scoreboard identical
- build 504 · Q12c · test64, test222 and test243 red on `main` and here (track view car, skid pad replay-rate UI) · UI, outside Q12c's lane; left to Q12
- build 504 · Q12c · test174 (FMVSS 126 dry) and test175 (SWD) red on `main`, green here · the same fix; Q12's `SWD_ON_KNOWN_R1` and `SWD_KNOWN_BETA` go empty once both are on `main`
- build 504 · Q12c · test231 Model Y powerslide stays red (`MODEL_Y_KNOWN`) · the drift challenge runs with ESP off, so the ESP fix cannot reach it; build 450's tyre in the power-over itself, a later build
- build 505 · Q12 · test306 `SCORE_KNOWN`: every scored figure past 10% (94 on 64 cars) named, each with its list or measured reason and a cap; the five 0–100 cars build 503 left (Golf GTI Mk7, 992 Turbo S, GT-R, Amarok, Plaid) and 27 other unlisted figures among them · the finish line asks that no figure sit past 10% unnamed; one list over all of them keeps a new one from slipping through
- build 505 · Q12 · register: `WET_SUMP` (468), `TIP_LIMIT` (467), `E_TURBO.baseFrac` (471) kept as rules until after v1.0 · unsourced; found by reading builds 441–503 whose CHANGELOG entries cite nothing, then their constants' comments. The register's 10 files awaiting audit stay as they were
- build 505 · Q12 · the lap result leaves out the circuit's line cache (`track.lines`) · it held up to 13 earlier cars' lines, so the record's hash followed load order; nothing reads it from a result; no figure moves
- build 505 · Q12 · fixed (bugs, no figure moves): a P2's slipping K0 clutch had the wrong sign on the shaft (build 452); live nitrous read mid-build made the pipe sizing NaN (build 451); the EV bench keeps the resistance it drew at (test97)
- build 505 · Q12 · re-locked, each traced: test119 2ZR 90 → 89 hp (441's crevice loss); test153 S14 218 → 211 Nm (441, 476); test214 MX-5 elk best 68 → 66 km/h (450); test250 Qashqai, Prius, Ioniq eco runs (500's `latCamberIn`); test60 Trabant `na-step` (501's redline); test125 fold ratio 0.16 → 0.12 (LIVE tiles added since build 440); test150 head card 3 → 5 advanced fields (464, 484); test162 OIL P a real lamp (454); test188 prices regenerated
- build 505 · Q12 · named: Model Y powerslide OFF (test231, `MODEL_Y_KNOWN`) · build 450's camber and tread heat in `stepCar`; the drift run has ESP off, so Q12c's fix cannot reach it. test174 and test175 (Model 3 ESP on dry), named in this build's first pass, pass after Q12c (build 504) and carry no list
- build 505 · Q12 · test214's raised-CG Land Cruiser 1.1 → 1.3 m · since build 450 the 1.1 m car (SSF 0.74) slides into a cone before it reaches 0.74 g; at 1.3 m it still rolls, tipping to atan(t/2h), which is what the test holds
- build 505 · Q12 · tests that pressed nothing on the setup screens (test33, 64, 214, 222, 224, 225, 243) press GO / START CHALLENGE · build 436, as build 502 ruled
- build 505 · Q12 · the race heat duty factors left off the register · the owner ruled (2026-12-03) that test113's and test238's gaps are fixed before v1.0, in Q12b and Q12c (Q12c merged as build 504)
- build 505 · Q12 · finish line: pending Q12b; on everything else, met on the owner's wording, subject to the delegated rulings · see `plans/v1-scoreboard.md`
- build 506 · Q12b · `hybRaceHeatStep` integrates pack I²R and motor losses from the depleting lap's per-point power (as `hybLapHeat`); build 446's 40%/2.5×/25% duty factors removed · derived; it showed the 918's pack heat (9.0 kW at full deploy) beyond its 13.6 W/K cooling, not the duty, as the cause.
- build 506 · Q12b · owner's ruling (2026-12-03), option (a): `PACK_COOLING.liquid_hev` 132 W/K/kWh, on the 918 only · derived from a qualitative claim (Porsche: its own liquid circuit holds the pack near 30 °C, best 20–40 °C) held at 40 °C under the model's racing heat (8.97 kW / 10 K / 6.8 kWh); probable; a rule in the fitted register until a measured W/K is sourced. No other hybrid's maker states a dedicated circuit (Ioniq, Prius, Qashqai, 330e keep theirs).
- build 506 · Q12b · liHEV cell resistance kept (4.3 mΩ per 5.8 Ah cell) · only an AC 1 kHz module figure (<2.4 mΩ) and a forum FAQ (1.1 mΩ) found; not a DC pulse source.
- build 506 · Q12b · 330e's 30-lap 'tech' race +4.8 s, 5.5 MJ left (was 0.9) · traced to the derivation; not re-locked (no test holds it).
- build 507 · R1 · version 1.0 in `tools/stamp.mjs`, the header and README; `package.json` and its lock 1.0.0 (npm's three-part form) · the service worker and manifest carry no version string, so nothing else shows one
- build 507 · R1 · README opening rewritten for v1.0; the reference to another game in the old opening dropped, as the app now stands on its own · no figure in the README's deeper sections was re-audited (Q4, build 490, brought them to the code)
- after build 507 · L1 · solver keeps the warm-tyre hot lap (build 135); tread heat and transient lean stay a driver gap on test170's lists · planning for heat needs a cross-lane change (racing-line-lap.js + driveLine/driveGripNow, else the driver counts it twice) and would re-lock every lap time; owner may reopen. Measured on build 507 (solver lap through stepCar's heat law, static axle loads, rough): hottest tread and grip left MX-5 72 °C 0.98, FK8 118 °C 0.81, STI 126 °C 0.73, GT3 116 °C (rear) 0.86, Model 3 102 °C 0.85; test170 driver vs solver +3.1 / +4.8 / +5.7 / +12.0 / +11.3%. Orchestrator ruling under the delegation
- build 509 · L2 · Laguna Seca named on test307 `LAGUNA_KNOWN` (720S +8.2%, 458 +7.8%), no physics change · measured: line nodes at 25 m and the midline's point scatter ~3.4 s of 7.4 s; crest 0.1 s, drag 0, power under 0.4 s; ~4 s unexplained in the lap lane. The finer line is solver-wide (0–3% on every circuit) and 10 m nodes do worse than 15 m, so a spacing would be a fit; a monotone coarse-to-fine refinement is queued as L3 for the owner, as it moves every lap
- build 509 · L2 · midline not denoised · track-atlas states 0.25 m relative accuracy; smoothing to that recovers 0.45 s, the rest of the scatter's 2 s needs a 1 m tolerance the source does not support
- build 508 · E1 · No high-rpm breathing loss shipped; the ten stay on test302's `C3_KNOWN` · a loss rising with mean piston speed and Taylor's inlet Mach index, cut to bring the LS3, M156 or 190E to +10%, pushes engines now inside 10% past −10% (LS3: ten; M156: Huracán LP610-4 −15%); the unders already fill at VE 1.00–1.06 at Z 0.43–0.52, so a loss is the wrong sign for them. test302 checks this
- build 508 · E1 · LS7 given its own reason · a 1.5% loss would close it alone, unsourced (a fit to one engine)
