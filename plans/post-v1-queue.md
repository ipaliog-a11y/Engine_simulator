# After v1.0: the queue

`main` met the v1.0 finish line at build 506 (`plans/v1-scoreboard.md`). This queue takes the named gaps left open
then. Same rules as `plans/v1-autopilot.md` (rules 1–6: the orchestrator merges, derive or name, the sim must not get
worse, stop for the owner on rule 5). Rulings go in `plans/v1-decisions.md`, under build N. Each item is one build
unless it says otherwise; an item that can't be closed honestly stays a named gap, logged, and the lane moves on.

Lanes keep parallel sessions off each other's files. Items in a lane run in order.

## R · Release (first; merges before any other build)

- [x] **R1 · v1.0.** (build 507) `tools/stamp.mjs` `VERSION` 0.8 → 1.0 (and `package.json`, and any other version string the
  page or the service worker shows). Clean up `README.md`: its opening describes the app as it is at v1.0 (engine,
  car, lap and race, every number derived), stale "new in v0.x" headings and superseded text go, the facts match the
  code. No physics change; the fingerprint must be identical.

## E · Engine (`src/js` engine, fuels, turbo files)

- [x] **E1 · NA power at high rpm (C3).** (build 508: no loss rising with piston speed and Mach closes an over; named) NA BMEP spread: LS3 +22%, C63 +20%, LS7 +16% over; EK9, Atom, S2000,
  STO under (test301–306 lists). Derive the missing high-rpm breathing loss from a sourced relation.
- [x] **E2 · Rotary work factor (`typeImep`).** (build 511: no sourced loss split; both stay on test303's `ROTARY_KNOWN`) RX-7, RX-8. A sourced derivation, or they stay named.
- [x] **E3 · Diesels.** (build 514: peak-pressure cap replaces the fitted IMEP ceiling; 330d closed, Ram and Duramax over, Amarok spool named) The Ram's IMEP ceiling; VGT open-vane back pressure (Amarok, 330d).

## C · Chassis (`src/js` tyres, driveline, drive model)

- [x] **C1 · Low-slip-speed tyre mu (LMUV).** (build 509: no sport-tyre source; stays named on test305, C4) Only with a measured source for a sport tyre (see Q6b). Launch gap on
  test305.
- [x] **C2 · GR Yaris and Huracán centre couplings.** (build 512: clutch-only `lock` with the maker's share; laps move ≤0.04%) Possibly truer as a lock with a torque limit; sourced.
- [x] **C3 · Model Y powerslide (test231, `MODEL_Y_KNOWN`).** (build 513: the drift driver eases off past √(μgR) at any angle; list emptied) Slides off since build 450's tyre, ESP off.

## L · Lap solver (`src/js` lap and track files)

- [x] **L1 · Tread heat and transient lean in the lap solver** (test170 lists). (after build 507: ruled out; the solver keeps the warm-tyre hot lap, a named driver gap on test170)
- [x] **L2 · Laguna Seca laps ~7–8% slow.** (build 510: measured; the line's 25 m nodes cost ~3 s on every circuit, named on test307; L3 follows) Find the cause after L1; fix or name it.
- [x] **L3 · The racing line's resolution.** (closed as a named gap, after build 514: the refinement is quicker in the solver
  but the stepped driver cannot follow it; branch `claude/l3-line-refine` kept for L4) A coarse-to-fine refinement of
  `optimiseLine` (25 m nodes, then finer, each kept only if quicker). Laguna's +8% stays on test307.
- [x] **L4 · Transient limit in the lap solver.** (closed as a named gap, after build 514: the derived yaw-inertia limit
  does not make L3's line followable and alone moves two figures past their caps; kept as commit `b32b7bd`; L5 follows)
  A derived yaw-inertia / curvature-rate limit, then retry L3's refinement (branch `claude/l3-line-refine`).
- [x] **L5 · The line's curvature within the car's yaw response.** (closed as a named gap, after build 514: the band limit
  does not make L3's line followable; the stepped car corners ~4% under the solver on a steady arc; branch
  `claude/l5-line-bandlimit` kept; L6 follows) L3's refined line ripples at 5–10 m (4–7 Hz at
  35 m/s), past a car's yaw bandwidth (~1–2 Hz). Band-limit the line's curvature at a cut-off derived from the car's own
  yaw response (natural frequency, tyre relaxation length), then retry L3 with L4's limit (`b32b7bd`).
- [x] **L6 · Steady cornering.** (build 515: the stepped driver steers on the brush tyre's curve at each axle's loaded
  peak; steady circle within −2.9…+2.1% of the solver; test170 lists shrunk, STI cap 6.1% by the owner's ruling; skid-pad
  searches find the true edge) The stepped car cornered ~4% under the solver on a steady circle.
- [x] **L3 (reopened) · Retry the line refinement after L6.** (closed as a named gap, after build 515: test170 worse than
  main, not only heat (STI +10.1%, GT3 +10.2%, Model 3 +15.4%); test206 leaves at tech 318 with the front axle at its
  limit under power on an opening arc, grass the last straw; heat and kerbs ruled out; branch `claude/l3-retry`; L7 follows)
- [x] **L7 · Understeer under power on corner exit.** (build 516: the drive out of a corner is capped at the front's
  grip under its load transfer; laps −0.13…+0.91%; L3 still not followable; L8 follows) On L3's line the stepped M3 holds −11 to −12° front slip (rear −5°)
  from tech's apex 303 to 320, under plan and under throttle. Measure whether the solver's corner limit takes the front
  axle's grip under the rearward load transfer of the drive force; derive it if not, then retry L3 (`claude/l3-retry`).
- [x] **L8 · The stepped car's front grip on exit against the solver's.** (closed as a named gap, owner's ruling, after
  build 520: three terms the solver leaves out found and derived, but they don't make L3's line followable and the
  clutch pack's linear yaw moment spins the GT3; branch `claude/l8-front-terms`; L9 follows) With L7, L3's line still
  loses the M3 at tech 319: the solver plans ~20.6 m/s through 304–309 with the front at its grip, while the stepped
  car runs 0.7–1.3 m/s under that with its front at the steering clamp.
- [ ] **L9 · The driven axle's diff in the solver, by each wheel's grip.** A coupled diff's yaw moment changes sign
  with the tyres: kinematic (understeer) while both driven wheels grip, towards the outside wheel (oversteer) once
  the inside one is at its traction limit. Solve each driven wheel's force with its own grip ellipse (preload + lock ×
  input torque for a clutch pack, c·dw for a viscous one, held together for a spool) inside test35's time budget,
  then retry L8's terms (`claude/l8-front-terms`) and L3.
