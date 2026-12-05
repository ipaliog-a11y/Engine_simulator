# L5 · The line's curvature within the car's yaw response: findings (stopped, not shipped)

Branch `claude/l5-line-bandlimit`, off `main` after #483. Code: L4's turn-in limit (`b32b7bd`) + L3's refinement
(`claude/l3-line-refine`) + the band limit (`yawCutoff` in `src/js/racing-line-lap.js`). Not stamped.

## The band limit (derived, no tuned constant)
Shortest followable curvature wavelength at speed v: 2π(v/ωn + σ), ωn² = CaF·CaR·L²(1+K v²)/(m·Izz·v²) (single-track
yaw mode; Abe ch. 3, RCVD ch. 5), CaF, CaR, Kus, Izz = m·a·b (assumed, dynamic index 1) from `driveCar()`, σ = relax
(tyre radius, probable). A refinement move whose bump is shorter than this at the fastest speed under it is not tried.
Cut-off at 35 m/s: MX-5 37 m, FK8 32, STI 31, GT3 30, Model 3 42, 720S 28 (~1 Hz).

## Result: test170 and test206 still fail
- test170 (main → L3+L4+L5): MX-5 3.3 → 6.3 m; FK8 +4.8 → +6.5%, 7.7 m; STI +5.7 → +9.5%, 6.7 m; GT3 +12.0 → +12.6%;
  Model 3 +11.3 → +18.1%, 35°. test206: the M3 still leaves tech at point 88.
- test307: 720S +6.2%, 458 +5.8% (caps 8.3 / 7.9). Model 3 tech solve 610 → 842 ms (+38%).

## Why: the premise does not hold on these cars
- The Model 3's worst stretch (tech points 300–318, +1.07 s of its +1.85 s) is on a refined line that is *smoother*
  than main's: radius steady ~95 m then ~54 m, no ripple. The car slides from 21 to 12 m/s.
- On a plain steady circle the stepped Model 3 holds 20.2 m/s at R 54 (solver 21.0) and 27.4 at R 97 (solver 28.5):
  ~4% under the solver's steady speed before tread heat. The refined line strings limit arcs together, so the car,
  already short, runs out of margin. That is the solver/stepped-car steady-grip and heat mismatch (L1's gap, the drive
  model's lane), not the yaw bandwidth. Band-limiting the line cannot close it.
- The band limit alone, without L3, gates nothing on main's 25 m line below ~60 m/s (its bumps are 100–200 m), so it
  would not help test170/206 either.

Next step, if reopened: trace the stepped car's steady cornering deficit against the solver's (drive model lane).
