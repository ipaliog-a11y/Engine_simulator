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

## Rulings

- build 489 · Q1 · test42: CRANKING, COASTING DOWN, STOPPED — PRESS STARTER go on `I18N_PAUSED_KNOWN` · Greek paused (AGENTS §0.1).
- build 489 · Q1 · test117 floors re-locked: Ioniq 4.75 → 4.88, Qashqai 5.66 → 5.70 · traced to builds 441 (crevice loss) and 476 (valve pumping), derived physics.
- build 489 · Q1 · test136 Plaid re-locked: contKW 750 → 749, 0–100 2.525 → 2.570 s, 0–60 2.435 → 2.480 s · traced to builds 446 (magnet eddy loss) and 450 (per-axle AWD launch grip).
- build 489 · Q1 · test250 re-locked at this build's figures · build 425 and later derived builds moved them; this build's `PS_OOL_TQ` fix moves the Prius on Alpine Pass 8.393 → 8.378 L/100 km.
- build 489 · Q1 · `PS_OOL_TQ` = 0.98 for both the power-split line and the cycle's candidates · MG1 sets the engine's speed, so no gearbox reserve applies; Prius WLTP 6.28 → 4.46 (maker 4.14).
- build 489 · Q1 · test145 and test170 left red · they are Q2 and Q3.
- build 490 · Q4 · The `parts.js` catalyst-ramp comment fix from PR #449 is dropped from Q4 · outside the docs lane; left for a code build.
- build 491 · Q3 · the lap solver counts the inside tyre's camber (`latCamberIn`), as `stepCar` does · solver and stepped car disagreed (derivation fix; orchestrator); laps −0.01 to +0.88%, no scoreboard figure.
- build 491 · Q3 · test170 named lists: OFF_KNOWN FK8 6.7, STI 6.4, GT3 8.4, Model 3 7.3 m; LAP_KNOWN STI 5.8, GT3 12.1, Model 3 11.4%; BETA_KNOWN GT3 33, Model 3 30° · tread heat in slides and transient lean, which the solver's steady plan omits (orchestrator); general limits unchanged.
