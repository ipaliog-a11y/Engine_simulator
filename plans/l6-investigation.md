# L6 · The stepped car's steady-circle deficit against the lap solver: findings (prototype, not shipped)

Branch `claude/l6-investigation`, off `main` at #483 (`35d5872`). Code: `driveDriver` in `src/js/drive-model.js` only
(commit `1acc2b7`). Not stamped, no PR. Harness: a circle line through `simulateLapCore(..,{quick,line})` (smooth road),
against the stepped car (ESP off, as test170) driven two ways: by `driveDriver` (best mean speed over a target sweep,
judged within 1 m and 25°), and driver-free by ISO 4138 constant speed (PI throttle on speed, steer ramped 0.25°/s,
highest steady ay, iterated v = √(ay R)). Tread temperature held at `tyreTopt` unless stated.

## 1. Cause: the driver, not the car
Steady-circle speed in m/s, % against the solver's planned speed (forward pass on the circle; `vC` is the pure-lateral
ceiling before the driven axle's drive force is taken out of the friction ellipse).

| car, R | solver vC / plan | stepped, driver-free | driver, `main` | driver, L6 |
|---|---|---|---|---|
| Model 3, 54 | 21.32 / 20.60 | 20.77 (+0.8%) | 20.31 (−1.4%) | 20.84 (+1.2%) |
| Model 3, 97 | 28.58 / 27.60 | 27.86 (+0.9%) | 26.43 (−4.2%) | 27.69 (+0.3%) |
| Model 3, 200 | 41.03 / 39.34 | 40.04 (+1.8%) | 36.40 (−7.5%) | 39.38 (+0.1%) |
| GT3, 54 / 97 / 200 | plan 23.67 / 31.79 / 45.84 | 23.74 (+0.3%) / – / – | −1.8 / −1.6 / −2.2% | −0.3 / +0.3 / −1.3% |
| STI, 54 / 97 / 200 | plan 21.38 / 28.66 / 41.15 | −1.9 / −0.2 / +0.8% | −8.3 / −10.7 / −13.0% | −2.9 / −1.7 / −1.5% |
| FK8, 54 / 97 / 200 | plan 21.24 / 28.44 / 40.69 | +0.9 / +1.3 / +1.8% | −6.6 / −9.1 / −12.0% | +0.5 / −0.3 / −0.4% |
| MX-5, 54 / 97 / 200 | plan 20.67 / 27.49 / 38.48 | +0.3 / +1.1 / – | −0.3 / −2.4 / −3.2% | +0.3 / +0.5 / +2.1% |

(–: the ramp harness could not hold the speed, GT3 above 30 m/s and MX-5 at its power limit; the driver's figure bounds
the car from below there.) With tread heat on, `main`'s driver figures move by ≤0.4 points except the GT3 at R 200
(−2.2 → −5.9%): on a steady circle heat is not the 4%.

So the two models' grip agrees within −1.9…+1.8% once nobody drives: load transfer and LLTD, load sensitivity,
`latCamberF/In`, aero and the driven axle's combined slip are the same physics on both sides (the solver's `vC` → plan
step, −3.4% on the Model 3, is exactly that combined slip; the stepped car makes it by itself). The ESP is off in test170
and plays no part. What is left is `driveDriver`, by three terms:

1. **Linear steering feed-forward.** `need = v²κ/(g·cc)` is the front slip of the linear tyre. On the brush tyre the car
   runs (Pacejka ch. 3, F/μFz = 3x − 3x² + x³, x = tan α / tan α_peak) the slip for a share u of the grip is
   x = 1 − (1 − u)^⅓, not u/3: at u = 0.9, 0.54 against 0.30 of the peak slip. The proportional path term (PULL/(3+v))
   makes up the rest only by running wide: at R 97 the Model 3 sits at 5.5° front slip where its tyres peak near 10°,
   1 m wide. This is most of the RWD gap.
2. **The peak the driver caps at.** `pkF/pkR = atan(3 G μ / cc)` is the peak at the reference load. driveTyre's
   cornering stiffness falls with load (`ccP2`) faster than μ (`loadSens` 0.15), so the loaded outer front of an
   understeering car peaks at 12–13° (FK8, STI at 1.5× static) against the 9.3° the driver allows (×1.2 PAST). This is
   most of the FWD/AWD gap (FK8 R 97 −3.7 → +0.3%, STI −5.3 → −1.5% once fixed).
3. **The speed loop's missing tyre drag** (induced drag Fy sin α, RCVD ch. 2; the solver has it as `corneringDrag`):
   the proportional loop (SPEED 1/s) sits under the plan by that drag / m, ~0.5–0.7 m/s at 0.8 g. With 1 and 2 fixed
   it is ≤ 1% on the circle; on the lap it is not wanted yet (section 3).

**Which side is right.** The solver is right to the stepped car's own physics (≤ 2%): it omits nothing measurable on a
steady circle. The stepped driver leaves 2–13% of steady grip unused. A driver at the limit works the tyres at their peak slip, not
at the slip of a linear model of them.

## 2. The prototype (on the branch): terms 1 and 2
- `need`: from the brush curve, u = v²κ/(G μF g), x = 1 − (1 − u)^⅓, need = x · tan pkF.
- `pkF/pkR`: each axle's peak at its wheels' loads, load-weighted: tan pk = 3 G μ (Fz/ref)^−ls (P2 + x²)/(cc (P2+1)),
  driveTyre's own law (the camber/heat factor G as before).
- No constant added, none tuned. Assumed and named: the axle share u uses μF without load sensitivity or transfer (it
  under-reads, the P term covers it); the load weighting of the two wheels' peaks; the drag term (3) is left out.

## 3. Results
**Steady circle:** −2.9 … +2.1% from the solver on all five cars, all three radii (table, last column); `main` −1.4 … −13%.

**test170 on `main`'s 25 m line** (lap vs solver / furthest off / most sideways):

| car | `main` | L6 | L6, heat held | `main`, heat held |
|---|---|---|---|---|
| MX-5 | +3.1% / 3.3 m / 16° | +3.4 / 3.4 / 21 | +3.1 / 3.2 / 20 | +3.1 / 3.3 / 16 |
| FK8 | +4.8 / 6.6 / 16 | +5.0 / 4.0 / 13 | +3.2 / 4.0 / 13 | +4.0 / 6.6 / 16 |
| STI | +5.7 / 6.3 / 16 | +6.0 / 3.5 / 12 | +3.6 / 3.4 / 13 | +4.3 / 6.2 / 16 |
| GT3 | +12.0 / 8.3 / 32 | +8.7 / 4.5 / 21 | +3.3 / 3.9 / 20 | +4.3 / 4.9 / 19 |
| Model 3 | +11.3 / 7.2 / 29 | +10.4 / 5.1 / 24 | +2.5 / 3.5 / 19 | +3.4 / 5.9 / 22 |

With the heat held, L6 passes test170's general limits (5%, 4 m, 25°) on every car with no named list: the transient-lean
gap build 500 named for the FK8/STI was this driver. What remains on `main`'s line is tread heat alone (L1). With heat:
OFF_KNOWN could go (all ≤ 5.1 m; MX-5 3.4, Model 3 5.1 > 4); LAP_KNOWN STI 6.0 (cap 5.8: +0.2 over), GT3 8.7, Model 3
10.4; BETA_KNOWN GT3 21, Model 3 24 (both under 25, lists can go).

**test206 on `main`'s line:** passes, M3 1.8 m off at most (`main` 4.4 m), 78.34 s on the surface (`main` 79.40 s), 4.1 s
with a wheel on grass (`main` 5.2 s).

**With L3's refinement** (`claude/l3-line-refine` + this driver): test170 every car stays on (2.0–5.9 m; `main`'s
driver on L3: GT3 leaves, Model 3 8.0 m). Laps +4.8 / +6.5 / +10.1 / +10.2 / +15.4% (MX-5, FK8, STI, GT3, Model 3); with
heat held **test170 passes outright**: +4.3 / +3.7 / +4.2 / +3.8 / +4.6%, ≤ 4.7 m, ≤ 20°. test206 on L3 still fails: the
M3 leaves tech at point 318 (`main` driver: 87), the stretch L5 traced.

**Lap moves per circuit, fingerprint, scoreboard, Laguna:** none. The solver is untouched: fingerprint identical (5,323
values), scoreboard identical, test307 720S +8.2%, 458 +7.8% (unchanged).

**What else moves (the driver's other users):** 30 tests that reach `driveDriver` or the challenges: 28 pass on both.
Two go red: test222 (skid pad: FK8 holds +1 km/h, so the search did not find an edge; Model 3 0.771 → 0.734 g, GT3
0.939 → 1.014 g, FK8 0.729 → 0.762 g) and test243 (Model 3 spiral holds +1 km/h; 0.80 → 0.64 g). The car holds more on a
30.5 m circle in the harness (Model 3 15.68 → 15.76 m/s), so the drop is `skidBest`'s bisection, which assumes held speed
rises with the target (its own comment says it need not); a build must make that search find the true edge.

**Variant tried and dropped:** term 3 as the tyres' measured Fy sin α spins the MX-5, GT3 and Model 3 off the lap (a slide
raises the drag, the throttle, the slide); as the planned m ay tan α it closes the circle to ±1% but on the lap carries the
plan's speed into hot tyres (Model 3 +12.8%, STI +8.4%, test206 M3 leaves at point 88). It belongs with L1's heat plan.

## 4. Fitting check
No constant added or changed. The brush curve, its peak and the load laws are driveTyre's own (Pacejka ch. 3); the
induced drag is RCVD ch. 2. PREVIEW, PULL, PAST, SPEED are untouched.

## 5. Recommendation
Build it in the drive-model lane: terms 1 and 2 as on the branch, test170's OFF_KNOWN and BETA_KNOWN emptied and
LAP_KNOWN shrunk for the GT3 and Model 3; the STI laps 6.0% against its 5.8 cap, and a list may only shrink, so
that needs the owner's ruling (it is heat: +3.6% with the heat held), test222/test243 fixed by making
`skidBest` search for the true edge (the skid pad figures then move: it is a challenge score, not a scored real figure).
Then L3 is followable and fails only on heat (L1) and tech's point 318 (test206). Term 3 waits for L1.
