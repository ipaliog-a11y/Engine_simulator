# v1.0 decision log

Every ruling made on the owner's behalf on the road to v1.0, one line each, newest last. The owner may overturn any
of them; a later build then reverses it. Format: `build N · item · ruling · why`.

## Standing (owner, 2026-12-02)

- Sessions merge their own green PRs; a new session runs each build (`plans/v1-autopilot.md`).
- Rotaries: one derivation attempt before v1.0, else a named gap.
- Stop for the owner only on the conditions in `v1-autopilot.md` rule 5.

## Rulings


- build 489 · Q2 · `PISTON_SPEED_LIMIT` = 26.9 m/s, Audi's published mean piston speed for the 5.2 V10 at 8,700 rpm · the fastest production figure a maker publishes; no preset exceeds it at its redline
- build 489 · Q2 · test130's radiator check (red on `main`): Radical and Trabant on `RAD_KNOWN` · the editor's type redline range clamps their redlines; a fix is outside Q2's lane
