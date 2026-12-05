# L4 · Transient limit in the lap solver: findings

Status: **closed as a named gap** (owner's choice, after build 514; recorded in `plans/v1-decisions.md`), L5 queued.
This note gathers the measurements of the earlier L4 session (commit `b32b7bd`, cherry-picked here as the prototype)
and answers the queue's questions in one place. No new laps were run for it: the numbers below are that session's.

## a. The hypothesis

**Partly refuted.** The refined line does make the car change curvature faster than it can, but the force needed to
yaw the car is not the binding part. With the derived yaw-acceleration limit in the solver, the stepped car still
leaves L3's line by nearly as much as before (table under c). A trace on the Model 3 shows why. On a steady 200 m bend
the line's radius swings 350 ↔ 2,400 m within 40 m, a ripple of 5–10 m wavelength, or 4–7 Hz at 35 m/s. Each swing
asks for little yaw *acceleration*, so the limit passes it, but it is far past the car's yaw *bandwidth* (~1–2 Hz). The
car slides at ~0.6 g, 4 m/s under the plan. The missing limit is in the car's response (frequency), not in its moment.

## b. The candidates

| Limit | Physical source | Inputs | In the presets? | How it enters the solver |
|---|---|---|---|---|
| Yaw acceleration (prototyped) | Bicycle model: axle side force = share of m·ay ± Izz·r'/L (Milliken & Milliken, RCVD ch. 5) | m, a, b, Izz | Yes: Izz = m·a·b (dynamic index 1), as `drive-model.js` takes it | A tighter radius `rT = 1/max(\|κ + a κ'\|, \|κ − b κ'\|)` in `ceilAt` |
| Tyre relaxation length | Side force builds over a rolling distance σ ≈ tyre radius (Pacejka) | σ (from rTire) | Yes, `drive-model.js` uses it | A spatial lag of σ ≈ 0.3 m: against 5–10 m ripples it filters almost nothing (cut-off ~17 Hz at 35 m/s), so **it cannot explain the departures** alone |
| Steering rate | The driver's hand-wheel rate through `steerRatio` | Hand-wheel rate (°/s) | **No.** `steerRatio` is a preset input, but the lock (2.7 turns) is only probable, and no hand-wheel rate is sourced; it is the driver's, not the car's | A cap on dκ/ds ≈ (rate / ratio / L) / v. Would need a new sourced figure: not recommended |
| Yaw response bandwidth (L5) | Single-track yaw-rate response, delay τ = B/C − m v a/(Cr L) (Abe, *Vehicle Handling Dynamics*, ch. 3), already in the ESP model | m, a, b, Izz, CαF, CαR, Kus | Yes, all derived in `drive-model.js` | Band-limit the line's curvature at the car's own cut-off before the speed profile; then L3's refinement can only add what the car can follow |

## c. The prototype (commit `b32b7bd`)

The yaw-acceleration ceiling, in `optimiseLine` and `ceilAt` (`src/js/racing-line-lap.js`). The v·κ·dv/ds part of r'
is left out, because the profile is quasi-steady.

On the 25 m line (main), alone:
- Fingerprint: laps only, −0.1 to +0.7% (mean +0.23%, 207 laps); race lapNom ≤ +0.1%.
- test170, distance off the line: GT3 8.3 → 7.4 m, STI 6.3 → 4.8 m, MX-5 3.3 → 3.9 m, Model 3 7.2 → 7.8 m (cap 7.3), 32° sideways.
- test307: 720S +8.7% (cap 8.3), 458 +8.1% (cap 7.9). **Two figures past their caps.**

With L3's refinement on top:
- test170: MX-5 5.1% / 6.0 m, FK8 6.6% / 7.6 m, STI 9.8% / 7.5 m, GT3 14.1%, Model 3 18.1% / 8.0 m / 34° (L3 alone: 5.4 / 6.6 / 10.4 / 87° sideways / 18.3%).
- test206: the M3 still leaves tech, at point 88 (L3 alone: point 87).
- With tread heat held: still 5.9–8.3 m off, Model 3 44°. The 10 m level alone: GT3 13.8%, Model 3 17.4%.
- test32, test35, test36 and test77 were not rerun with the limit. Under L3 alone they needed re-locks: Le Mans gain
  19.2% over its 15% cap, a 112 hp kei car passing Club Sprint, Hellcat tyre 115 °C over 112, the 8 s budget tight.
  The limit only slows laps, so it would not clear them.
- Solve-time cost: not measured separately. The limit adds one curvature difference per point to work L3 already
  raised by +37%.

## d. Fitting check

The limit has no tuned constant. m, wb and fWt come from the presets. Izz = m·a·b is the derived dynamic-index-1 value
that the drive model already uses. The lap solver's static axle loads are the same as the drive model's. One input is
not sourced per car: **Izz = m·a·b itself** (the dynamic index is assumed to be 1, not measured). It is the same
assumption the drive model makes, so it is consistent, but it is not a measurement.

## Recommendation

Keep L4 closed as a named gap. Do not build the limit alone: it slows laps by 0.23% on average and pushes test170's
Model 3 and test307's Laguna past their caps, without making L3's line followable. The next step is L5: band-limit the
line's curvature at the car's own yaw-response cut-off (Abe's τ, from inputs the presets already derive), then retry
L3 with this limit.
