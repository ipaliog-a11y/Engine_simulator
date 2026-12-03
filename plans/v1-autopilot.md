# v1.0 autopilot: the queue

The owner handed the road to v1.0 to an orchestrating session (2026-12-02): one fresh session per build, run in the
order below, each squash-merged by its own session once CI is green. Each ruling goes in `plans/v1-decisions.md`.
Source of the items: `plans/v1-scoreboard.md` (build 474) and `plans/v1-finish.md` group 10.

## Rules every build session follows

1. `AGENTS.md` in full, except the owner's grants below. One build, one PR, one session.
2. **The orchestrator merges your PR** once the Tests and Check workflows are green and it is up to date with `main` (build sessions may not merge). Then tick your item here
   and add your rulings to `plans/v1-decisions.md`, in the same PR, before merging.
3. **Ruling rule.** Derive from a sourced input where you can. Where you can't, put the gap on a named list in its
   test, with its reason, and in the CHANGELOG. Never loosen a tolerance or widen a list to get green, except to
   re-lock a figure whose move you have traced to a named derived-physics build (say which, and by how much).
4. **The sim must not get worse.** Fingerprint `main` against your build. Run `node tools/scoreboard.mjs` on both:
   no scoreboard figure's mean |error| may rise by more than 0.2 points, and no car may newly cross 10%, unless the
   decision log says why that is the honest result.
5. **Stop and ask the owner** (do not merge; message the orchestrator) if the build would move more than 20 cars by
   over 5% on any scoreboard figure, would change a preset's published (`real.*`) data without a source, or needs a
   choice this file and the decision rules can't settle.
6. If an item can't be closed honestly within its build, close it as a named gap (rule 3), log it, and move on.

## The queue (in order; one build each unless it says otherwise)

- [x] **Q1 · `main` green.** (build 489) Supersede PR #448 (take its fixes onto a fresh branch; close #448 pointing at yours).
  Rulings: test42 — the three untranslated strings go on a named list (Greek paused, AGENTS §0.1); test117 Ioniq and
  Qashqai floors, test136 Plaid, test250 — re-lock, each traced to the builds #448 names. Leave test145/test170 to
  Q2/Q3 (they stay red here; say so in the PR).
- [x] **Q2 · B2, test145.** The 25 m/s `PISTON_SPEED_LIMIT` sits below published redlines (Huracán 26.3 m/s,
  Murciélago, BAC Mono). Derive the limit (material and stroke, sourced) or set it from the fastest production
  engines' published mean piston speed, cited. No preset change.
- [x] **Q3 · B1, test170.** (build 500) The driver plans on full-grip solver speeds while `stepCar` applies tyre-temperature
  grip (build 450). Make the driver read the same grip. No car may leave the line.
- [x] **Q4 · Guide and README pass** (supersedes PR #449, whose work it may reuse; close #449). Bring them to the
  code at the time of this build.
- [x] **Q5 · F2, NA power at high rpm (G1).** (build 493: measured, named on test302's `C3_KNOWN`; Q5b follows) C3 over (LS3 +22%, C63 +20%, LS7 +16%) and under (EK9, Atom, S2000,
  STO). Review the stalled PRs #435–#438 for reusable derivations, start fresh from `main`, close them. May take two
  builds (Q5a, Q5b); add Q5b here if so.
- [x] **Q5b · C3 data: the listed engines' own breathing.** (build 494: measured, cam timing is not the cause; closed as a named gap) Source cam timing (VTEC's high cam on the Hondas; the
  M156, M102, Huracán STO and Duratec cams) into the presets' engine fields (not `real.*`), then re-measure test302 and
  shrink `C3_KNOWN`. A preset build, outside the engine lane. The Elise S1's collapse past 5000 rpm is a separate fault.
- [x] **Q6a · Rollout convention (C4, part a).** (build 495) A sourced `real.rollout` flag on the presets whose maker figure
  subtracts the 1-ft rollout (Plaid, C8 Z06 found so far), read by `simulateAccel`'s comparison, test61 and
  `tools/scoreboard.mjs`. No other car changes.
- [x] **Q6b · Launch grip (C4, part b), after Q8.** (build 503: not the tyres' peak; closed as a named gap on test305, C4) Raise the sport and semi compounds' longitudinal peak mu
  (`TYRE_MU_X` and the compound peaks) to sourced measured values. Owner allowed this to move more than 20 cars
  (2026-12-03); the braking, skid-pad and lap tests must stay green, and the report names every figure that moved.
- [x] **Q7 · F3, the rotaries (C2).** (build 496: no honest factor fits; named on test303's `ROTARY_KNOWN`) Try to derive the IMEP factor and side-port breathing in one build. If it
  can't be derived honestly, put the RX-7 and RX-8 on a named list and in `fitted-register.json` (owner's ruling:
  fall back after one attempt).
- [x] **Q8 · C1 remainder.** (build 497: measured; no honest fix in the boost model, all named on test304; Q8b follows) VGT schedule on the diesels (Amarok, LC200, Ram) and sourced `tqLimit` on the
  ECU-limited overs (GNX, Hellcat, Supra A80, 300ZX, Cosworth, Sport quattro, ZL1, Evo IX). Cars without a source
  go on the named list (R1).
- [x] **Q8b · The VGT diesels' own turbos.** (build 499: sourced; LC200 on its rating, Amarok and 330d named, a vane-throat gap) Source the Amarok's, Land Cruiser 200's and 330d's turbo (compressor exducer,
  `compExd_mm`) into their presets: with a ring the maker's size, both reach target by 1300–1600 rpm (build 497). A
  preset build (the LC200 may also take Toyota's 650 Nm plateau as `tqLimit`). Then re-measure test304 and shrink both lists. The Ram stays named (diesel IMEP ceiling).
- [x] **Q9 · Data D1–D3.** Governed top speeds (S660, Beat, Cappuccino, 370Z; check GR86), the R34's rating, the
  Aygo's 0–100 source. Sourced values ship with their gaps named (owner, build 413).
- [x] **Q10 · Rulings R1, R2, X1** (build 501: lists signed off, register ruled, redline range fixed, test198 updated) and the register's three open entries (`EV_RATIO`, `AERO_FRONT/REAR`,
  `AERO_FLOOR`): named lists with reasons; remove the closed entries; shrink the caps.
- [x] **Q11 · D4, lap times and moose figures.** (build 498: both ruled out of v1.0, reasons logged) Source a scored subset. If no like-for-like figures exist, rule lap
  time out of the v1.0 scoreboard, with the reason.
- [x] **Q12a · Ten tests red on `main`** (test30, 32, 38, 62, 70, 85, 113, 178, 238, 244). (build 502: each traced
  to its build; six follow build 436's setup screens, two re-locked to builds 450/456, two named gaps)
- [x] **Q12b · Race heat duty (test113 `LONG_RACE_KNOWN`, the 918).** (build 506: derived from the lap's trace; HEV pack cooling class, list retired) Derive pack and motor heat from the lap's own
  power trace (I²R per point) in place of build 446's unsourced duty factors; retire the list.
- [x] **Q12c · ESP on wet grass, test238.** (build 504) The ESP's peak-slip estimate reads `driveGripNow`; the Model 3
  reads 0.3074 (< 0.35); `ESP_WET_KNOWN` retired.
- [x] **Q12 · The gate.** (build 505: every figure past 10% named on test306; full suite fixed or named; sweep clean; finish line pending Q12b) Full suite green, scoreboard rerun (`plans/v1-scoreboard.md` refreshed), sweep clean.
  Report the finish line to the owner. The owner tags v1.0; no session does.

## After v1.0

- **Low-slip-speed tyre mu (from Q6b).** A launch runs near zero speed, a braking test averages over speed. A sourced
  speed term for the peak (Magic Formula's LMUV, or measured mu against sliding speed) may close C4's launch gap on
  test305. Only with a measured source for a sport tyre.

Not in the queue: PR #447 (Cursor's zoom fix) is the owner's; the orchestrator leaves it alone.
