# Track & Racing Graphics Upgrade Plan

Upgrades Pixel Powertrain's pure Canvas 2D sprite-stacked renderer (`src/js/track-scene-v2.js`, `src/js/car-stacks.js`, `src/js/track-view.js`, `src/js/race-tab.js`).

## Guardrails
- **Pure Canvas 2D, classic script, `file://`-safe, zero runtime dependencies.** No Three.js, WebGL, ES modules, or bundlers.
- **True 1:1 physical car-to-track scale:** keep `visualBoost = 1.00×` at close/mid zoom so every car's real dimensions match the 7.6–14 m track widths in `src/js/tracks-gpx.js` (only boost in far Overview `cam.scale < 4`).
- **Zero physics changes:** every build leaves lap times, race outcomes, and `tools/fingerprint.mjs` identical.
- **One build = one PR:** each build below is independently shippable, tested, and reversible.

## Builds
- **Build 1 (this PR):** Adaptive desktop (`960px`) / phone (`560px`) Mode B render resolution, `6 px/m` Mode B tiles, true 1:1 car-to-track scale (`visualBoost = 1.00`), closer default camera (`18.5` single-car / `13.0` pack), overtaking heading fix (`dPassF` eliminates crab-walk), real physics telemetry (`latG`, `longG`, `slip`, `steer`) driving slice-stack roll/dive/yaw, and a procedural 10-slice 3D fallback for unsheeted/custom cars.
- **Build 2:** Track surface materiality & biomes (`_getOrBakeWorldTile`: asphalt grain, braking-zone rubber, corner gravel traps matching `SCENE_TRAP`, marbles, starting grid boxes, wet specular puddles, per-track biome palettes & grade shading).
- **Build 3:** Motorsport prop kit (`150/100/50` braking boards, outer Armco barriers, floodlight towers, marshal posts with waving flags, truss start/finish gantry with start lights).
- **Build 4:** Multi-phase zero-alloc 2D racing VFX & true diagonal rain (ring-buffered persistent skidmarks, 3-tone pixel smoke/spray/dust puffs, exhaust shift pops, night brake-rotor glint, velocity-aligned diagonal raindrops).
- **Build 5:** Camera feel, lighting polish & close-zoom race awareness (directional sunset shadows, night floodlight asphalt pools, deterministic `trauma²` kerb/gravel micro-shake, speed-adaptive zoom breathing, off-screen rival proximity arrows).
