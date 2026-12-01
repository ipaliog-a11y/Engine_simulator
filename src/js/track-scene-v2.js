// Sprite-stacked Track & Environment Renderer v2 (Phases 2 & 3).
//
// Classic script (no ES modules, zero runtime dependencies, file://-safe).
// Drop-in replacement/overlay for src/js/track-scene.js keeping 100% compatibility
// with Test Track, Race, Drift, Skidpad, Moose, Eco, Championship, and Fullscreen Track.
//
// Architecture:
//   1. Mode B Chunked/Tiled World Ground Cache (160m x 160m tiles @ 4 px/m = 640x640 px,
//      LRU cap 24 tiles = ~38 MB peak RAM even on 20 km Nordschleife / custom GPX tracks).
//   2. Procedural 3D Sprite-Stacked Roadside Props (pines, oaks, tire walls, grandstands,
//      pit buildings, gantry pillars + elevated bridge) baked once into shared mini-atlases.
//   3. Strict Back-to-Front Painter's List interleaving all cars and 3D props so cars
//      pass cleanly behind trees/stands and underneath the overhead start/finish gantry.
//   4. Batched Particle Pass (1 fill path per kind: smoke, wet spray, skid marks).
//   5. Locked North-Up Follow Camera (sceneFollow) alongside Chase & Overview.
//   6. Seamless integration with car-stacks.js (fallback to legacy drawCar for unsheeted cars).

(function () {
  const WORLD_TILE_M = 120;
  const WORLD_PX_PER_M = 6;
  const WORLD_TILE_PX = WORLD_TILE_M * WORLD_PX_PER_M; // 720x720 px per tile
  const WORLD_TILE_MAX = 20;                           // LRU cap (~40 MB max RAM)
  const PROP_HEADINGS = 32;
  const PROP_SQUASH = 0.78;

  const _tileCache = new Map(); // "key|tx|ty" -> { canvas, lastUsed }
  let _propAtlases = null;
  let _boundKey = '';
  let _sceneProps = [];         // { kind, x, y, hd, scale }
  let _floodlights = [];        // { x, y } asphalt pool centers beneath floodlight towers
  let _gantry = null;           // { x, y, lx, ly, rx, ry, hd }
  const PARTICLE_CAP = 320;
  const SKID_CAP = 480;
  const CAR_VFX_CAP = 24;
  const PK_SMOKE = 1;
  const PK_SPRAY = 2;
  const PK_DUST = 3;
  const _particles = new Array(PARTICLE_CAP);
  for (let i = 0; i < PARTICLE_CAP; i++) {
    _particles[i] = { active: false, kind: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 1 };
  }
  let _particleHead = 0;
  let _particleCount = 0;
  const _projX = new Float32Array(PARTICLE_CAP);
  const _projY = new Float32Array(PARTICLE_CAP);
  const _projSz = new Int16Array(PARTICLE_CAP);

  const _skids = new Array(SKID_CAP);
  for (let i = 0; i < SKID_CAP; i++) {
    _skids[i] = { active: false, x0: 0, y0: 0, x1: 0, y1: 0, life: 0, max: 7.0, alpha: 0.45 };
  }
  let _skidHead = 0;
  let _skidCount = 0;

  const _carVfx = new Array(CAR_VFX_CAP);
  for (let i = 0; i < CAR_VFX_CAP; i++) {
    _carVfx[i] = { key: null, seen: 0, lastGear: -1, lastBrk: 0, popTimer: 0, hasSkidPrev: false, rlx: 0, rly: 0, rrx: 0, rry: 0 };
  }
  let _vfxFrame = 0;
  let _vfxRng = null;
  let _tileHits = 0;
  let _tileMisses = 0;
  let _modeBEnabled = true;
  let _layer = null;
  let _base = new DOMMatrix();

  function _bridge() {
    return typeof _sceneBridge !== 'undefined' ? _sceneBridge : null;
  }
  function _getT() {
    const b = _bridge();
    return b ? b.getT() : (typeof T !== 'undefined' ? T : null);
  }
  function _getWX() {
    const b = _bridge();
    return b ? b.getWX() : (typeof WX !== 'undefined' ? WX : null);
  }
  function _getTOD() {
    const b = _bridge();
    return b ? b.getTOD() : (typeof TOD !== 'undefined' ? TOD : 'day');
  }
  function _project(cam, x, y, h) {
    if (typeof sceneProject === 'function') return sceneProject(cam, x, y, h || 0);
    const b = _bridge();
    if (b && b.project) return b.project(cam, x, y, h || 0);
    return project(cam, x, y, h || 0);
  }
  function _worldMatrix(cam) {
    const b = _bridge();
    if (b && b.worldMatrix) return b.worldMatrix(cam);
    return worldMatrix(cam);
  }

  function _mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function _pseudoNoise(t) {
    return (
      Math.sin(t * 17.3 + 0.7) * 0.50 +
      Math.sin(t * 31.7 + 2.1) * 0.32 +
      Math.sin(t * 53.1 + 4.3) * 0.18
    );
  }

  function _prefersReducedMotion() {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function _isPaused(optsPaused) {
    if (optsPaused != null) return !!optsPaused;
    return (typeof vizMode !== 'undefined' && vizMode === 'track' && typeof lapReplay !== 'undefined' && !lapReplay.playing) ||
      (typeof vizMode !== 'undefined' && vizMode === 'race' && typeof raceUI !== 'undefined' && (!raceUI.playing || !!raceUI.scrubbing));
  }

  // ---- Critically Damped Spring & Camera Feel State for Follow & Chase Cameras ----
  const _camSpring = {
    mode: '',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    hd: 0,
    hdVel: 0,
    zoomMult: 1,
    zoomVel: 0,
    trauma: 0,
    shakeClock: 0,
    shakeX: 0,
    shakeY: 0,
    lastTs: 0,
  };

  function _targetZoomMult(car) {
    if (!car || car.speed == null) return 1.0;
    const v = car.speed;
    if (v > 45) {
      // Ease zoom out up to ~7% at high speed so braking zones stay visible
      return 1.0 - 0.07 * Math.min(1, (v - 45) / 45);
    }
    if (v < 22) {
      // Gently tighten up to +2.5% in slow hairpins
      return 1.0 + 0.025 * Math.min(1, (22 - v) / 18);
    }
    return 1.0;
  }

  function _stepCamSpring(mode, tx, ty, tHd, car) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const rawDt = _camSpring.lastTs ? (now - _camSpring.lastTs) / 1000 : 1;
    _camSpring.lastTs = now;
    const paused = _isPaused();
    const reduced = _prefersReducedMotion();
    const targetZoom = reduced ? 1.0 : _targetZoomMult(car);
    const jumped = Math.hypot(tx - _camSpring.x, ty - _camSpring.y) > 40;
    if (_camSpring.mode !== mode || rawDt > 0.25 || rawDt <= 0 || jumped) {
      _camSpring.mode = mode;
      _camSpring.x = tx;
      _camSpring.y = ty;
      _camSpring.vx = 0;
      _camSpring.vy = 0;
      _camSpring.hd = tHd;
      _camSpring.hdVel = 0;
      _camSpring.zoomMult = targetZoom;
      _camSpring.zoomVel = 0;
      _camSpring.trauma = 0;
      _camSpring.shakeX = 0;
      _camSpring.shakeY = 0;
      return _camSpring;
    }
    const dt = Math.min(0.05, rawDt);
    const wPos = mode === 'chase' ? 10.5 : 9.5;
    _camSpring.vx += ((tx - _camSpring.x) * (wPos * wPos) - 2 * wPos * _camSpring.vx) * dt;
    _camSpring.vy += ((ty - _camSpring.y) * (wPos * wPos) - 2 * wPos * _camSpring.vy) * dt;
    _camSpring.x += _camSpring.vx * dt;
    _camSpring.y += _camSpring.vy * dt;

    let dHd = tHd - _camSpring.hd;
    while (dHd > Math.PI) dHd -= Math.PI * 2;
    while (dHd < -Math.PI) dHd += Math.PI * 2;
    const wRot = 6.2;
    _camSpring.hdVel += (dHd * (wRot * wRot) - 2 * wRot * _camSpring.hdVel) * dt;
    _camSpring.hd += _camSpring.hdVel * dt;

    if (!paused) {
      const wZoom = 3.0;
      _camSpring.zoomVel += ((targetZoom - _camSpring.zoomMult) * (wZoom * wZoom) - 2 * wZoom * _camSpring.zoomVel) * dt;
      _camSpring.zoomMult = Math.max(0.90, Math.min(1.04, _camSpring.zoomMult + _camSpring.zoomVel * dt));
    }

    if (paused || reduced) {
      if (reduced) _camSpring.trauma = 0;
      _camSpring.shakeX = 0;
      _camSpring.shakeY = 0;
      return _camSpring;
    }

    // Deterministic trauma^2 micro-shake (heavy braking, high corner/kerb load, or off-track/gravel)
    _camSpring.shakeClock += dt;
    let excite = 0;
    if (car) {
      const brk = car.brk || 0;
      if (brk > 0.65) {
        const bt = Math.min(1, (brk - 0.65) / 0.35) * 0.48;
        if (bt > excite) excite = bt;
      }
      const absLat = Math.abs(car.latG || 0);
      if (absLat > 1.25) {
        const lt = Math.min(1, (absLat - 1.25) / 1.2) * 0.45;
        if (lt > excite) excite = lt;
      }
      if (car.offTrack || car.surface === 'gravel') {
        if (0.78 > excite) excite = 0.78;
      }
    }
    if (excite > _camSpring.trauma) {
      _camSpring.trauma = Math.min(1, _camSpring.trauma + (excite - _camSpring.trauma) * Math.min(1, dt * 10));
    } else {
      _camSpring.trauma = Math.max(0, _camSpring.trauma - dt * 1.65);
    }
    const sq = _camSpring.trauma * _camSpring.trauma;
    if (sq > 1e-4) {
      const maxPx = 3.2;
      _camSpring.shakeX = _pseudoNoise(_camSpring.shakeClock) * maxPx * sq;
      _camSpring.shakeY = _pseudoNoise(_camSpring.shakeClock * 1.13 + 19.7) * maxPx * sq;
    } else {
      _camSpring.shakeX = 0;
      _camSpring.shakeY = 0;
    }
    return _camSpring;
  }

  // ---- Locked North-Up Follow Camera (critically damped, does not rotate behind car) ----
  function sceneFollow(car, W, H, scale, carFrac) {
    const hd = car.camHd == null ? car.hd : car.camHd;
    const look = Math.max(2.2, 34 / Math.max(2, scale));
    const apexBias = Math.max(-3.6, Math.min(3.6, (car.curv || 0) * 55));
    const tx = car.x + Math.cos(hd) * look - Math.sin(hd) * apexBias;
    const ty = car.y + Math.sin(hd) * look + Math.cos(hd) * apexBias;
    const sp = _stepCamSpring('follow', tx, ty, 0, car);
    const effScale = scale * sp.zoomMult;
    return {
      ox: sp.x,
      oy: sp.y,
      fx: 0,
      fy: 1,
      lx: 1,
      ly: 0,
      cx: W * 0.5 + sp.shakeX,
      cy: H * (carFrac || 0.52) + sp.shakeY,
      scale: effScale,
      pitch: 0.78,
      lift: effScale * 0.42,
      roll: 0,
      W,
      H,
    };
  }

  // ---- Smooth Critically Damped Chase Camera Wrapper ----
  function sceneChaseV2(raw, car) {
    if (!raw) return raw;
    const targetHd = Math.atan2(raw.fy, raw.fx);
    const apexBias = car ? Math.max(-3.6, Math.min(3.6, (car.curv || 0) * 55)) : 0;
    const tx = raw.ox + (raw.lx || 0) * apexBias;
    const ty = raw.oy + (raw.ly || 0) * apexBias;
    const sp = _stepCamSpring('chase', tx, ty, targetHd, car);
    const fx = Math.cos(sp.hd);
    const fy = Math.sin(sp.hd);
    const effScale = raw.scale * sp.zoomMult;
    return Object.assign({}, raw, {
      ox: sp.x,
      oy: sp.y,
      fx,
      fy,
      lx: -fy,
      ly: fx,
      cx: raw.cx + sp.shakeX,
      cy: raw.cy + sp.shakeY,
      scale: effScale,
      lift: raw.lift != null ? raw.lift * sp.zoomMult : effScale * 0.42,
    });
  }

  // ---- Procedural 3D Sprite-Stacked Prop Atlas Baker (~240 KB total RAM) ----
  function _makeVoxelSlices(w, h, count, paint) {
    const slices = [];
    for (let z = 0; z < count; z++) {
      const data = new Uint8ClampedArray(w * h * 4);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const rgba = paint(z, x, y);
          if (!rgba) continue;
          const p = (y * w + x) * 4;
          data[p] = rgba[0];
          data[p + 1] = rgba[1];
          data[p + 2] = rgba[2];
          data[p + 3] = rgba[3];
        }
      }
      slices.push({ w, h, data });
    }
    return slices;
  }

  function _bakePropAtlas(slices, headings, spacing, glowSlices) {
    const w = slices[0].w;
    const h = slices[0].h;
    const n = slices.length;
    const diag = Math.ceil(Math.hypot(w, h));
    const stackLift = Math.ceil((n - 1) * spacing);
    const pad = 4;
    const fw = diag + pad * 2;
    const fh = Math.ceil(diag * PROP_SQUASH) + stackLift + pad * 2;
    const cx = Math.floor(fw / 2);
    const baseY = fh - pad - Math.ceil((diag * PROP_SQUASH) / 2);
    const halfW = (w - 1) * 0.5;
    const halfH = (h - 1) * 0.5;
    const extX = Math.ceil(diag * 0.5) + 1;
    const extY = Math.ceil(diag * 0.5 * PROP_SQUASH) + 1;

    const canvas = document.createElement('canvas');
    canvas.width = fw * headings;
    canvas.height = fh;
    const ctx = canvas.getContext('2d');

    let glowCanvas = null;
    let glowCtx = null;
    if (glowSlices) {
      glowCanvas = document.createElement('canvas');
      glowCanvas.width = fw * headings;
      glowCanvas.height = fh;
      glowCtx = glowCanvas.getContext('2d');
    }

    function renderOne(srcSlices, angle, withShadowOutline) {
      const out = new Uint8ClampedArray(fw * fh * 4);
      const body = new Uint8ClampedArray(fw * fh * 4);
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);

      if (withShadowOutline) {
        const s0 = srcSlices[0].data;
        const shX = 3;
        const shY = 2;
        for (let y = Math.max(0, baseY + shY - extY); y <= Math.min(fh - 1, baseY + shY + extY); y++) {
          const dy = (y - (baseY + shY)) / PROP_SQUASH;
          for (let x = Math.max(0, cx + shX - extX); x <= Math.min(fw - 1, cx + shX + extX); x++) {
            const dx = x - (cx + shX);
            const sx = Math.round(dx * ca + dy * sa + halfW);
            const sy = Math.round(-dx * sa + dy * ca + halfH);
            if (sx >= 0 && sx < w && sy >= 0 && sy < h && s0[(sy * w + sx) * 4 + 3] > 0) {
              const p = (y * fw + x) * 4;
              out[p] = 8; out[p + 1] = 12; out[p + 2] = 14; out[p + 3] = 105;
            }
          }
        }
      }

      for (let z = 0; z < srcSlices.length; z++) {
        const liftY = Math.round(z * spacing);
        const sData = srcSlices[z].data;
        const y0 = Math.max(0, baseY - liftY - extY);
        const y1 = Math.min(fh - 1, baseY - liftY + extY);
        const x0 = Math.max(0, cx - extX);
        const x1 = Math.min(fw - 1, cx + extX);
        for (let y = y0; y <= y1; y++) {
          const dy = (y - (baseY - liftY)) / PROP_SQUASH;
          for (let x = x0; x <= x1; x++) {
            const dx = x - cx;
            const sx = Math.round(dx * ca + dy * sa + halfW);
            const sy = Math.round(-dx * sa + dy * ca + halfH);
            if (sx >= 0 && sx < w && sy >= 0 && sy < h) {
              const sp = (sy * w + sx) * 4;
              if (sData[sp + 3] > 0) {
                const dp = (y * fw + x) * 4;
                body[dp] = sData[sp]; body[dp + 1] = sData[sp + 1];
                body[dp + 2] = sData[sp + 2]; body[dp + 3] = 255;
              }
            }
          }
        }
      }

      if (withShadowOutline) {
        for (let y = 1; y < fh - 1; y++) {
          for (let x = 1; x < fw - 1; x++) {
            const p = (y * fw + x) * 4;
            if (body[p + 3] > 0) continue;
            if (
              body[((y - 1) * fw + x) * 4 + 3] > 0 ||
              body[((y + 1) * fw + x) * 4 + 3] > 0 ||
              body[(y * fw + x - 1) * 4 + 3] > 0 ||
              body[(y * fw + x + 1) * 4 + 3] > 0
            ) {
              out[p] = 12; out[p + 1] = 16; out[p + 2] = 20; out[p + 3] = 255;
            }
          }
        }
      }
      for (let i = 0; i < out.length; i += 4) {
        if (body[i + 3] > 0) {
          out[i] = body[i]; out[i + 1] = body[i + 1]; out[i + 2] = body[i + 2]; out[i + 3] = 255;
        }
      }
      return out;
    }

    for (let i = 0; i < headings; i++) {
      const ang = (i / headings) * Math.PI * 2;
      const frame = renderOne(slices, ang, true);
      ctx.putImageData(new ImageData(frame, fw, fh), i * fw, 0);
      if (glowCtx && glowSlices) {
        const gFrame = renderOne(glowSlices, ang, false);
        glowCtx.putImageData(new ImageData(gFrame, fw, fh), i * fw, 0);
      }
    }

    return { canvas, glowCanvas, headings, frameW: fw, frameH: fh, anchorX: cx, anchorY: baseY };
  }

  function _ensurePropAtlases() {
    if (_propAtlases) return _propAtlases;

    // 1. Pine tree (radial -> 1 heading)
    const pine = _bakePropAtlas(
      _makeVoxelSlices(16, 16, 14, (z, x, y) => {
        const dx = x - 7.5;
        const dy = y - 7.5;
        const r = Math.hypot(dx, dy);
        if (z < 3) return r < 1.8 ? [82, 54, 34, 255] : null;
        const t = (z - 3) / 10;
        const rad = 6.6 * (1 - t * 0.82) + (z % 2 === 0 ? 0.6 : -0.3);
        if (r > rad) return null;
        const shade = 0.72 + 0.34 * t - dx * 0.035;
        return [
          Math.min(255, Math.round(24 * shade)),
          Math.min(255, Math.round(92 * shade)),
          Math.min(255, Math.round(46 * shade)),
          255,
        ];
      }),
      1,
      1.2
    );

    // 2. Oak tree (broad canopy, 1 heading)
    const oak = _bakePropAtlas(
      _makeVoxelSlices(18, 18, 12, (z, x, y) => {
        const dx = x - 8.5;
        const dy = y - 8.5;
        const r = Math.hypot(dx, dy);
        if (z < 3) return r < 2.1 ? [92, 62, 38, 255] : null;
        const t = (z - 3) / 8;
        const rad = 7.4 * Math.sin(Math.min(1, 0.25 + t * 0.85) * Math.PI);
        if (r > rad) return null;
        const shade = 0.74 + 0.34 * t - dx * 0.03;
        return [
          Math.min(255, Math.round(44 * shade)),
          Math.min(255, Math.round(118 * shade)),
          Math.min(255, Math.round(42 * shade)),
          255,
        ];
      }),
      1,
      1.1
    );

    // 3. Red/White Tire Wall (oriented)
    const tirewall = _bakePropAtlas(
      _makeVoxelSlices(8, 22, 6, (z, x, y) => {
        if (x < 1 || x > 6 || y < 1 || y > 20) return null;
        const block = Math.floor(y / 5) % 2 === 0;
        const top = z === 5 ? 1.12 : 0.92;
        if (block) return [Math.min(255, Math.round(215 * top)), 38, 42, 255];
        return [Math.min(255, Math.round(235 * top)), Math.min(255, Math.round(238 * top)), 244, 255];
      }),
      PROP_HEADINGS,
      0.85
    );

    // 4. Covered Grandstand + night floodlit fascia
    const gsSlices = _makeVoxelSlices(16, 36, 12, (z, x, y) => {
      if (y < 1 || y > 34 || x < 1 || x > 14) return null;
      if (z === 11) return [218, 224, 236, 255];
      if (z === 10 && (x === 2 || x === 13)) return [0, 200, 235, 255];
      if (z >= 2 && z <= 8 && x >= 3 && x <= 11 && x >= z + 1) {
        return (y + z) % 3 === 0 ? [225, 65, 65, 255] : [64, 78, 108, 255];
      }
      if (x <= 2 || y <= 2 || y >= 33) return [46, 52, 68, 255];
      return null;
    });
    const gsGlow = _makeVoxelSlices(16, 36, 12, (z, x, y) => {
      if (z === 10 && x === 13 && y % 5 === 2) return [255, 244, 198, 255];
      return null;
    });
    const grandstand = _bakePropAtlas(gsSlices, PROP_HEADINGS, 1.05, gsGlow);

    // 5. Pit Building + illuminated night garage bays
    const pitSlices = _makeVoxelSlices(14, 34, 10, (z, x, y) => {
      if (x < 1 || x > 12 || y < 1 || y > 32) return null;
      if (z === 9) return [56, 64, 82, 255];
      if (z === 8 && (x === 1 || x === 12)) return [0, 229, 255, 255];
      if (z <= 4 && x === 12 && y % 6 >= 2 && y % 6 <= 4) return [24, 28, 38, 255];
      return [94, 104, 124, 255];
    });
    const pitGlow = _makeVoxelSlices(14, 34, 10, (z, x, y) => {
      if (z >= 1 && z <= 3 && x === 12 && y % 6 >= 2 && y % 6 <= 4) return [255, 218, 128, 255];
      return null;
    });
    const pitbuilding = _bakePropAtlas(pitSlices, PROP_HEADINGS, 1.0, pitGlow);

    // 6. Start/Finish Gantry Pillar
    const gantryPillar = _bakePropAtlas(
      _makeVoxelSlices(6, 6, 13, (z, x, y) => {
        if (x < 1 || x > 4 || y < 1 || y > 4) return null;
        return z % 3 === 0 ? [0, 229, 255, 255] : [78, 88, 108, 255];
      }),
      1,
      1.05
    );

    // 7. Braking Distance Boards (150 / 100 / 50 m -> 3 / 2 / 1 bold bars for distance legibility)
    function makeBrakeBoard(bars) {
      return _bakePropAtlas(
        _makeVoxelSlices(14, 4, 11, (z, x, y) => {
          if (y < 1 || y > 2) return null;
          if (z < 3) {
            return (x === 2 || x === 3 || x === 10 || x === 11) ? [66, 74, 88, 255] : null;
          }
          if (x < 1 || x > 12) return null;
          if (z === 10) return [220, 38, 38, 255];
          if (z >= 4 && z <= 9) {
            let isBar = false;
            if (bars === 3) isBar = (x >= 2 && x <= 3) || (x >= 6 && x <= 7) || (x >= 10 && x <= 11);
            else if (bars === 2) isBar = (x >= 4 && x <= 5) || (x >= 8 && x <= 9);
            else isBar = (x >= 6 && x <= 7);
            if (isBar) return [18, 22, 30, 255];
          }
          return [244, 247, 252, 255];
        }),
        PROP_HEADINGS,
        0.9
      );
    }
    const brakeboard150 = makeBrakeBoard(3);
    const brakeboard100 = makeBrakeBoard(2);
    const brakeboard50 = makeBrakeBoard(1);

    // 8. Floodlight / Lamp Tower + night emissive lamp head
    const floodSlices = _makeVoxelSlices(8, 8, 20, (z, x, y) => {
      if (z < 2) {
        return (x >= 2 && x <= 5 && y >= 2 && y <= 5) ? [110, 118, 130, 255] : null;
      }
      if (z < 16) {
        if (x >= 3 && x <= 4 && y >= 3 && y <= 4) {
          return z % 2 === 0 ? [138, 148, 164, 255] : [96, 106, 122, 255];
        }
        return null;
      }
      if (z < 18) {
        return (x >= 3 && x <= 6 && y >= 3 && y <= 4) ? [120, 130, 146, 255] : null;
      }
      if (x >= 5 && x <= 7 && y >= 1 && y <= 6) {
        return x === 5 ? [42, 48, 60, 255] : [248, 250, 255, 255];
      }
      return null;
    });
    const floodGlow = _makeVoxelSlices(8, 8, 20, (z, x, y) => {
      if (z >= 17 && z <= 19 && x >= 5 && x <= 7 && y >= 1 && y <= 6) {
        return [255, 248, 214, 255];
      }
      return null;
    });
    const floodlight = _bakePropAtlas(floodSlices, PROP_HEADINGS, 1.15, floodGlow);

    // 9. Motorsport Marshal Post (orange/white booth; animated flag drawn in scenePaintV2)
    const marshal = _bakePropAtlas(
      _makeVoxelSlices(10, 10, 9, (z, x, y) => {
        if (z === 0) {
          return (x >= 1 && x <= 8 && y >= 1 && y <= 8) ? [52, 58, 70, 255] : null;
        }
        if (z <= 6) {
          if (x < 2 || x > 7 || y < 2 || y > 7) return null;
          if (z <= 3) return [249, 115, 22, 255];
          if (x === 7 && y >= 3 && y <= 6 && z <= 5) return [24, 32, 48, 255];
          return [238, 242, 248, 255];
        }
        if (x < 1 || x > 8 || y < 1 || y > 8) return null;
        return z === 7 ? [234, 88, 12, 255] : [244, 247, 252, 255];
      }),
      PROP_HEADINGS,
      0.95
    );

    _propAtlases = {
      pine, oak, tirewall, grandstand, pitbuilding, gantryPillar,
      brakeboard150, brakeboard100, brakeboard50, floodlight, marshal,
    };
    return _propAtlases;
  }

  // ---- Deterministic Circuit Prop & Gantry Placement (Clear of All Track Segments) ----
  function _rebuildPropsForBoundTrack() {
    const trk = _getT();
    if (!trk || !trk.pts || trk.pts.length < 6) return;
    const key = trk.label + '|' + trk.pts.length + '|' + Math.round(trk.length || 0);
    if (key === _boundKey) return;
    _boundKey = key;
    _tileCache.clear();
    _sceneProps = [];
    _floodlights = [];
    _resetVfxPools();

    const pts = trk.pts;
    const n = pts.length;
    const rng = _mulberry32((trk.label || 'track').split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 1337));

    // Start/finish gantry at station 0
    const sf = pts[0];
    const halfW = (sf.w || 12) * 0.5;
    const gSpan = halfW + 2.4;
    _gantry = {
      x: sf.x,
      y: sf.y,
      lx: sf.x - sf.nx * gSpan,
      ly: sf.y - sf.ny * gSpan,
      rx: sf.x + sf.nx * gSpan,
      ry: sf.y + sf.ny * gSpan,
      hd: sf.hd,
    };
    _sceneProps.push({ kind: 'gantryPillar', x: _gantry.lx, y: _gantry.ly, hd: sf.hd, scale: 1 });
    _sceneProps.push({ kind: 'gantryPillar', x: _gantry.rx, y: _gantry.ry, hd: sf.hd, scale: 1 });

    // Helper: ensure prop is safely clear of every track segment (safe on figure-8 / tight hairpins)
    const stride = Math.max(1, Math.floor(n / 180));
    function clearOfTrack(x, y, minClear) {
      for (let i = 0; i < n; i += stride) {
        const p = pts[i];
        const dx = x - p.x;
        const dy = y - p.y;
        const lim = (p.w || 12) * 0.5 + minClear;
        if (dx * dx + dy * dy < lim * lim) return false;
      }
      return true;
    }

    // Pit building, main grandstand, & pit-straight floodlights along start/finish straight
    for (let k = -1; k <= 1; k++) {
      const idx = (k * 4 + n) % n;
      const p = pts[idx];
      const px = p.x + p.nx * ((p.w || 12) * 0.5 + 11.5);
      const py = p.y + p.ny * ((p.w || 12) * 0.5 + 11.5);
      if (clearOfTrack(px, py, 6.0)) {
        _sceneProps.push({ kind: 'pitbuilding', x: px, y: py, hd: p.hd, scale: 1 });
      }
      const gx = p.x - p.nx * ((p.w || 12) * 0.5 + 13.5);
      const gy = p.y - p.ny * ((p.w || 12) * 0.5 + 13.5);
      if (clearOfTrack(gx, gy, 7.0)) {
        _sceneProps.push({ kind: 'grandstand', x: gx, y: gy, hd: p.hd + Math.PI, scale: 1 });
      }
    }

    // Floodlight towers along pit straight (every ~60 m around station 0)
    const trkLen = trk.length || n * 6;
    const avgDs = trkLen / Math.max(1, n);
    const pitLightStep = Math.max(3, Math.round(58 / Math.max(1, avgDs)));
    for (let k = -2; k <= 2; k++) {
      const idx = ((k * pitLightStep) % n + n) % n;
      const p = pts[idx];
      const side = k % 2 === 0 ? -1 : 1;
      const fx = p.x + p.nx * side * ((p.w || 12) * 0.5 + 9.2);
      const fy = p.y + p.ny * side * ((p.w || 12) * 0.5 + 9.2);
      if (clearOfTrack(fx, fy, 5.5)) {
        _sceneProps.push({ kind: 'floodlight', x: fx, y: fy, hd: side > 0 ? p.hd + Math.PI : p.hd, scale: 1 });
        _floodlights.push({ x: p.x + p.nx * side * 2.5, y: p.y + p.ny * side * 2.5 });
      }
    }

    // Heavy corners (|curv| > 0.028): 150/100/50 braking boards on outer approach, marshal posts & floodlights
    const boardDists = [50, 100, 150];
    const boardKinds = ['brakeboard50', 'brakeboard100', 'brakeboard150'];
    let lastBrakeS = -999;
    let lastMarshalS = -999;
    let lastFloodS = -999;
    let cIdx = 0;
    while (cIdx < n) {
      const c0 = pts[cIdx].curv || 0;
      if (Math.abs(c0) <= 0.028) {
        cIdx++;
        continue;
      }
      const outSide = c0 >= 0 ? -1 : 1;
      const start = cIdx;
      let apexIdx = cIdx;
      let maxAbsC = Math.abs(c0);
      cIdx++;
      while (cIdx < n) {
        const ci = pts[cIdx].curv || 0;
        if (Math.abs(ci) <= 0.028 || (ci >= 0 ? -1 : 1) !== outSide) break;
        if (Math.abs(ci) > maxAbsC) {
          maxAbsC = Math.abs(ci);
          apexIdx = cIdx;
        }
        cIdx++;
      }
      const runPts = cIdx - start;
      const entryP = pts[start];
      const entryS = typeof entryP.s === 'number' ? entryP.s : start * avgDs;

      // Braking boards (50 / 100 / 150 m before corner entry on outer approach)
      if (runPts >= 2 && entryS - lastBrakeS >= 150) {
        let backDist = 0;
        let bIdx = (start - 1 + n) % n;
        let nextBoard = 0;
        let guard = 0;
        let placedAny = false;
        while (nextBoard < 3 && guard < n) {
          const a = pts[bIdx];
          if (Math.abs(a.curv || 0) > 0.028) break;
          const b = pts[(bIdx + 1) % n];
          const seg = a.ds || Math.hypot(b.x - a.x, b.y - a.y) || 1;
          while (nextBoard < 3 && backDist + seg >= boardDists[nextBoard]) {
            const frac = 1 - (boardDists[nextBoard] - backDist) / seg;
            const bxBase = a.x + (b.x - a.x) * frac;
            const byBase = a.y + (b.y - a.y) * frac;
            const off = outSide * ((a.w || 12) * 0.5 + 3.2);
            const bx = bxBase + a.nx * off;
            const by = byBase + a.ny * off;
            if (clearOfTrack(bx, by, 2.2)) {
              _sceneProps.push({ kind: boardKinds[nextBoard], x: bx, y: by, hd: a.hd, scale: 1 });
              placedAny = true;
            }
            nextBoard++;
          }
          backDist += seg;
          bIdx = (bIdx - 1 + n) % n;
          guard++;
        }
        if (placedAny) lastBrakeS = entryS;
      }

      // Marshal post near sharp corner apex (prefer inside apex, fallback outside gravel trap)
      const apexP = pts[apexIdx];
      const apexS = typeof apexP.s === 'number' ? apexP.s : apexIdx * avgDs;
      if (maxAbsC > 0.030 && apexS - lastMarshalS >= 170) {
        const inSide = -outSide;
        const mxIn = apexP.x + apexP.nx * inSide * ((apexP.w || 12) * 0.5 + 5.2);
        const myIn = apexP.y + apexP.ny * inSide * ((apexP.w || 12) * 0.5 + 5.2);
        const mxOut = apexP.x + apexP.nx * outSide * ((apexP.w || 12) * 0.5 + 10.2);
        const myOut = apexP.y + apexP.ny * outSide * ((apexP.w || 12) * 0.5 + 10.2);
        if (clearOfTrack(mxIn, myIn, 3.8)) {
          _sceneProps.push({ kind: 'marshal', x: mxIn, y: myIn, hd: inSide > 0 ? apexP.hd + Math.PI : apexP.hd, scale: 1 });
          lastMarshalS = apexS;
        } else if (clearOfTrack(mxOut, myOut, 4.0)) {
          _sceneProps.push({ kind: 'marshal', x: mxOut, y: myOut, hd: outSide > 0 ? apexP.hd + Math.PI : apexP.hd, scale: 1 });
          lastMarshalS = apexS;
        }
      }

      // Corner floodlight tower on key bends
      if (maxAbsC > 0.032 && apexS - lastFloodS >= 220) {
        const fx = apexP.x + apexP.nx * outSide * ((apexP.w || 12) * 0.5 + 11.2);
        const fy = apexP.y + apexP.ny * outSide * ((apexP.w || 12) * 0.5 + 11.2);
        if (clearOfTrack(fx, fy, 6.5)) {
          _sceneProps.push({ kind: 'floodlight', x: fx, y: fy, hd: outSide > 0 ? apexP.hd + Math.PI : apexP.hd, scale: 1 });
          _floodlights.push({ x: apexP.x + apexP.nx * outSide * 2.5, y: apexP.y + apexP.ny * outSide * 2.5 });
          lastFloodS = apexS;
        }
      }
    }

    // Tire walls on outer side of sharp corners + trees along track corridor
    const step = Math.max(2, Math.floor(n / 120));
    for (let i = 0; i < n; i += step) {
      const p = pts[i];
      if (Math.abs(p.curv) > 0.025) {
        const outSide = p.curv > 0 ? -1 : 1;
        const tx = p.x + p.nx * outSide * ((p.w || 12) * 0.5 + 4.4);
        const ty = p.y + p.ny * outSide * ((p.w || 12) * 0.5 + 4.4);
        if (clearOfTrack(tx, ty, 3.0)) {
          _sceneProps.push({ kind: 'tirewall', x: tx, y: ty, hd: p.hd, scale: 1 });
        }
      }
      for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
        if (rng() > 0.58) continue;
        const side = sideIdx === 0 ? -1 : 1;
        const dist = (p.w || 12) * 0.5 + 8.5 + rng() * 18;
        const x = p.x + p.nx * side * dist;
        const y = p.y + p.ny * side * dist;
        if (clearOfTrack(x, y, 6.2)) {
          _sceneProps.push({
            kind: rng() > 0.42 ? 'pine' : 'oak',
            x,
            y,
            hd: 0,
            scale: 0.85 + rng() * 0.45,
          });
        }
      }
    }
  }

  // ---- Per-Track Biome Palettes (deterministic from trk.label) ----
  function _getTrackBiome(label, isWet) {
    const name = String(label || '').toUpperCase();
    if (/NORD|EIFEL|GREEN\s*HELL|SPA|FOREST/.test(name)) {
      return {
        kind: 'eifel',
        grassA: isWet ? '#142d1a' : '#1c3d22',
        grassB: isWet ? '#18341f' : '#224729',
        patchA: isWet ? 'rgba(10,24,14,0.22)' : 'rgba(14,34,18,0.20)',
        patchB: isWet ? 'rgba(34,68,40,0.12)' : 'rgba(46,92,50,0.14)',
        runoff: isWet ? '#443f35' : '#665f50',
        trap: isWet ? '#504a3d' : '#786f5c',
        trapGroove: isWet ? 'rgba(18,14,10,0.34)' : 'rgba(32,26,18,0.28)',
        asphaltA: isWet ? '#1c222d' : '#2a303b',
        asphaltB: isWet ? '#212835' : '#2f3643',
        apron: isWet ? '#252a33' : '#383e4a',
      };
    }
    if (/CAPE|SPEEDWAY|DESERT|SOUTH|LAGUNA|MONZA|KYALAMI|BATHURST|SUZUKA/.test(name)) {
      return {
        kind: 'southern',
        grassA: isWet ? '#2b391c' : '#3c4e26',
        grassB: isWet ? '#324221' : '#465a2c',
        patchA: isWet ? 'rgba(36,44,18,0.20)' : 'rgba(72,78,34,0.18)',
        patchB: isWet ? 'rgba(64,68,36,0.14)' : 'rgba(108,104,52,0.15)',
        runoff: isWet ? '#584d3b' : '#857458',
        trap: isWet ? '#665740' : '#9a8462',
        trapGroove: isWet ? 'rgba(28,20,10,0.34)' : 'rgba(54,38,18,0.28)',
        asphaltA: isWet ? '#212530' : '#32343d',
        asphaltB: isWet ? '#262b38' : '#373a44',
        apron: isWet ? '#2d3038' : '#44464f',
      };
    }
    if (/GP|RIVERSIDE|STADIUM|GRAND\s*PRIX|F1|SILVERSTONE|CIRCUIT/.test(name)) {
      return {
        kind: 'gp',
        grassA: isWet ? '#193720' : '#234b2b',
        grassB: isWet ? '#1f4227' : '#2c5b35',
        patchA: isWet ? 'rgba(14,32,20,0.16)' : 'rgba(20,52,28,0.14)',
        patchB: isWet ? 'rgba(42,82,52,0.12)' : 'rgba(58,112,68,0.13)',
        runoff: isWet ? '#504b41' : '#787162',
        trap: isWet ? '#5c5342' : '#8a7d64',
        trapGroove: isWet ? 'rgba(20,16,10,0.34)' : 'rgba(38,28,16,0.28)',
        asphaltA: isWet ? '#1e2430' : '#2d323e',
        asphaltB: isWet ? '#232a38' : '#333947',
        apron: isWet ? '#29303c' : '#3f4654',
      };
    }
    return {
      kind: 'club',
      grassA: isWet ? '#1b3622' : '#254a2c',
      grassB: isWet ? '#1f3e27' : '#2b5533',
      patchA: isWet ? 'rgba(16,34,20,0.18)' : 'rgba(24,52,28,0.16)',
      patchB: isWet ? 'rgba(38,76,46,0.12)' : 'rgba(56,104,60,0.13)',
      runoff: isWet ? '#4c463b' : '#726a58',
      trap: isWet ? '#5c5342' : '#8a7d64',
      trapGroove: isWet ? 'rgba(20,16,10,0.34)' : 'rgba(38,28,16,0.28)',
      asphaltA: isWet ? '#1e2430' : '#2d323e',
      asphaltB: isWet ? '#232a38' : '#323846',
      apron: isWet ? '#272d38' : '#3b4250',
    };
  }

  // ---- Mode B Chunked/Tiled World Ground Cache (120m x 120m Tiles @ 6 px/m) ----
  function _getOrBakeWorldTile(tx, ty) {
    const wx = _getWX();
    const wet = wx ? (wx.wet || 0) : 0;
    const wetBucket = Math.round(wet * 4);
    const key = _boundKey + '|' + wetBucket + '|' + tx + '|' + ty;
    const hit = _tileCache.get(key);
    if (hit) {
      hit.lastUsed = performance.now();
      _tileHits++;
      return hit.canvas;
    }

    _tileMisses++;
    const canvas = document.createElement('canvas');
    canvas.width = WORLD_TILE_PX;
    canvas.height = WORLD_TILE_PX;
    const ctx = canvas.getContext('2d');
    const ox = tx * WORLD_TILE_M;
    const oy = ty * WORLD_TILE_M;
    const toX = (wxPos) => (wxPos - ox) * WORLD_PX_PER_M;
    const toY = (wyPos) => (wyPos - oy) * WORLD_PX_PER_M;

    const isWet = wet > 0.12;
    const trk = _getT();
    const biome = _getTrackBiome(trk && trk.label, isWet);

    // 1. Cross-mowed pixel-art grass backdrop + deterministic infield variation
    ctx.fillStyle = biome.grassA;
    ctx.fillRect(0, 0, WORLD_TILE_PX, WORLD_TILE_PX);
    ctx.fillStyle = biome.grassB;
    for (let s = 0; s < WORLD_TILE_PX; s += 32) {
      ctx.fillRect(s, 0, 16, WORLD_TILE_PX);
    }
    ctx.fillStyle = isWet ? 'rgba(255,255,255,0.016)' : 'rgba(255,255,255,0.024)';
    for (let s = 0; s < WORLD_TILE_PX; s += 48) {
      ctx.fillRect(0, s, WORLD_TILE_PX, 24);
    }

    const rng = _mulberry32((tx * 73856093) ^ (ty * 19349663) ^ 42);
    for (let pIdx = 0; pIdx < 5; pIdx++) {
      ctx.fillStyle = pIdx % 2 === 0 ? biome.patchA : biome.patchB;
      const px = Math.floor(rng() * WORLD_TILE_PX);
      const py = Math.floor(rng() * WORLD_TILE_PX);
      const pw = 40 + Math.floor(rng() * 110);
      const ph = 32 + Math.floor(rng() * 96);
      ctx.fillRect(px - (pw >> 1), py - (ph >> 1), pw, ph);
    }

    // Grass grain speckles (light & dark 2x2 pixel flecks)
    ctx.fillStyle = isWet ? 'rgba(255,255,255,0.028)' : 'rgba(255,255,255,0.045)';
    for (let g = 0; g < 150; g++) {
      ctx.fillRect(Math.floor(rng() * WORLD_TILE_PX), Math.floor(rng() * WORLD_TILE_PX), 2, 2);
    }
    ctx.fillStyle = isWet ? 'rgba(6,12,8,0.08)' : 'rgba(8,14,10,0.06)';
    for (let g = 0; g < 110; g++) {
      ctx.fillRect(Math.floor(rng() * WORLD_TILE_PX), Math.floor(rng() * WORLD_TILE_PX), 2, 2);
    }

    // Check if any track points pass near this tile
    const pts = trk ? trk.pts : [];
    const n = pts.length;
    const padM = 36;
    const inTile = (p, pad) => (
      p.x >= ox - pad &&
      p.x <= ox + WORLD_TILE_M + pad &&
      p.y >= oy - pad &&
      p.y <= oy + WORLD_TILE_M + pad
    );
    let touchesTile = false;
    for (let i = 0; i < n; i++) {
      if (inTile(pts[i], padM)) {
        touchesTile = true;
        break;
      }
    }

    if (touchesTile) {
      const avgW = pts[0].w || 12;
      const traceRibbonPath = (halfFn) => {
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const p = pts[i % n];
          const hw = halfFn(p);
          const x = toX(p.x + p.nx * hw);
          const y = toY(p.y + p.ny * hw);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        for (let i = n; i >= 0; i--) {
          const p = pts[i % n];
          const hw = halfFn(p);
          ctx.lineTo(toX(p.x - p.nx * hw), toY(p.y - p.ny * hw));
        }
        ctx.closePath();
      };
      const fillRibbon = (halfFn, style) => {
        ctx.save();
        ctx.fillStyle = style;
        traceRibbonPath(halfFn);
        ctx.fill('nonzero');
        ctx.restore();
      };

      // 1b. Pit service tarmac apron behind the pit building area near station 0
      const sf = pts[0];
      if (inTile(sf, 72)) {
        const nSign = (sf.nx * -Math.sin(sf.hd) + sf.ny * Math.cos(sf.hd)) >= 0 ? 1 : -1;
        const innerM = (sf.w || avgW) * 0.5 + 2.4;
        const outerM = (sf.w || avgW) * 0.5 + (biome.kind === 'gp' ? 20.0 : 17.5);
        const halfLenPx = 32 * WORLD_PX_PER_M;
        const y0 = Math.min(nSign * innerM, nSign * outerM) * WORLD_PX_PER_M;
        const hPx = (outerM - innerM) * WORLD_PX_PER_M;
        ctx.save();
        ctx.translate(toX(sf.x), toY(sf.y));
        ctx.rotate(sf.hd);
        ctx.fillStyle = '#181c24';
        ctx.fillRect(-halfLenPx - 2, y0 - 2, halfLenPx * 2 + 4, hPx + 4);
        ctx.fillStyle = biome.apron;
        ctx.fillRect(-halfLenPx, y0, halfLenPx * 2, hPx);
        ctx.strokeStyle = isWet ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        for (let gx = -halfLenPx + 24; gx < halfLenPx; gx += 24) {
          ctx.beginPath();
          ctx.moveTo(gx, y0);
          ctx.lineTo(gx, y0 + hPx);
          ctx.stroke();
        }
        const laneY = nSign * (innerM + 1.8) * WORLD_PX_PER_M;
        ctx.strokeStyle = isWet ? 'rgba(234,179,8,0.45)' : 'rgba(250,204,21,0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-halfLenPx + 6, laneY);
        ctx.lineTo(halfLenPx - 6, laneY);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Variable-width gravel runoff, corner raked gravel traps (SCENE_TRAP), & dark shoulder
      fillRibbon((p) => (p.w || avgW) * 0.5 + 3.1, biome.runoff);

      // Corner gravel traps on outside of sharp bends (|curv| > 0.026, w/2 + 2.8m to w/2 + 8.4m)
      let iTrap = 0;
      while (iTrap < n) {
        const c0 = pts[iTrap].curv || 0;
        if (Math.abs(c0) <= 0.026) {
          iTrap++;
          continue;
        }
        const outSide = c0 >= 0 ? -1 : 1;
        const start = iTrap;
        let runTouches = inTile(pts[iTrap], padM);
        iTrap++;
        while (iTrap < n) {
          const ci = pts[iTrap].curv || 0;
          if (Math.abs(ci) <= 0.026 || (ci >= 0 ? -1 : 1) !== outSide) break;
          if (!runTouches && inTile(pts[iTrap], padM)) runTouches = true;
          iTrap++;
        }
        const end = iTrap; // inclusive endpoint index (wraps via % n)
        if (!runTouches) continue;

        ctx.save();
        ctx.fillStyle = biome.trap;
        ctx.beginPath();
        for (let k = start; k <= end; k++) {
          const p = pts[k % n];
          const off = outSide * ((p.w || avgW) * 0.5 + 2.8);
          const x = toX(p.x + p.nx * off);
          const y = toY(p.y + p.ny * off);
          if (k === start) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        for (let k = end; k >= start; k--) {
          const p = pts[k % n];
          const off = outSide * ((p.w || avgW) * 0.5 + 8.4);
          ctx.lineTo(toX(p.x + p.nx * off), toY(p.y + p.ny * off));
        }
        ctx.closePath();
        ctx.fill();

        // Subtle parallel raked gravel grooves
        ctx.strokeStyle = biome.trapGroove;
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let gOff = 3.6; gOff <= 7.8; gOff += 1.0) {
          ctx.beginPath();
          for (let k = start; k <= end; k++) {
            const p = pts[k % n];
            const off = outSide * ((p.w || avgW) * 0.5 + gOff);
            const x = toX(p.x + p.nx * off);
            const y = toY(p.y + p.ny * off);
            if (k === start) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }

        // Continuous metallic Armco barrier rail + posts along outer edge of gravel trap
        const traceArmco = (extraM) => {
          ctx.beginPath();
          for (let k = start; k <= end; k++) {
            const p = pts[k % n];
            const off = outSide * ((p.w || avgW) * 0.5 + 8.55 + extraM);
            const x = toX(p.x + p.nx * off);
            const y = toY(p.y + p.ny * off);
            if (k === start) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        };
        ctx.lineCap = 'butt';
        ctx.lineJoin = 'round';
        // Ground shadow behind rail
        traceArmco(0.38);
        ctx.strokeStyle = 'rgba(8,12,18,0.52)';
        ctx.lineWidth = 0.68 * WORLD_PX_PER_M;
        ctx.stroke();
        // Dark steel casing
        traceArmco(0);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 0.56 * WORLD_PX_PER_M;
        ctx.stroke();
        // Galvanized metallic W-beam face
        ctx.strokeStyle = isWet ? '#78879a' : '#9aa8ba';
        ctx.lineWidth = 0.36 * WORLD_PX_PER_M;
        ctx.stroke();
        // Specular top ridge
        ctx.strokeStyle = isWet ? '#cbd5e1' : '#e2e8f0';
        ctx.lineWidth = 0.14 * WORLD_PX_PER_M;
        ctx.stroke();

        // Crisp Armco support posts spaced every ~4.5 m along the run
        let postDist = 0;
        for (let k = start; k <= end; k++) {
          const p = pts[k % n];
          if (k > start) {
            const prev = pts[(k - 1) % n];
            postDist += prev.ds || Math.hypot(p.x - prev.x, p.y - prev.y) || 1;
          }
          if (k === start || k === end || postDist >= 4.5) {
            postDist = 0;
            const off = outSide * ((p.w || avgW) * 0.5 + 8.85);
            const px = Math.round(toX(p.x + p.nx * off));
            const py = Math.round(toY(p.y + p.ny * off));
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(px - 2, py - 2, 4, 4);
            ctx.fillStyle = '#64748b';
            ctx.fillRect(px - 1, py - 1, 2, 2);
          }
        }
        ctx.restore();
      }

      fillRibbon((p) => (p.w || avgW) * 0.5 + 0.55, '#141720');

      // 3. Main variable-width asphalt ribbon (with subtle crest highlight & wet darkening)
      fillRibbon((p) => (p.w || avgW) * 0.5, biome.asphaltA);
      fillRibbon((p) => Math.max(1, (p.w || avgW) * 0.5 - 0.4), biome.asphaltB);

      // 4. Clipped asphalt materiality: grade tint, aggregate grain, racing groove, braking rubber, marbles, wet puddles
      ctx.save();
      traceRibbonPath((p) => (p.w || avgW) * 0.5);
      ctx.clip();

      // 4a. Subtle grade/elevation shading where p.z exists on track points
      if (typeof pts[0].z === 'number') {
        ctx.lineCap = 'butt';
        for (let i = 0; i < n; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % n];
          if (typeof a.z !== 'number' || typeof b.z !== 'number') continue;
          if (!inTile(a, padM) && !inTile(b, padM)) continue;
          const dz = b.z - a.z;
          if (Math.abs(dz) < 1e-4) continue;
          const ds = a.ds || Math.hypot(b.x - a.x, b.y - a.y) || 1;
          const grade = Math.max(-0.14, Math.min(0.14, dz / Math.max(0.5, ds)));
          if (Math.abs(grade) < 0.006) continue;
          const alpha = Math.min(0.11, Math.abs(grade) * 0.8);
          ctx.strokeStyle = grade > 0
            ? 'rgba(255,244,214,' + alpha.toFixed(3) + ')'
            : 'rgba(12,22,44,' + alpha.toFixed(3) + ')';
          ctx.lineWidth = ((a.w || avgW) + 0.8) * WORLD_PX_PER_M;
          ctx.beginPath();
          ctx.moveTo(toX(a.x), toY(a.y));
          ctx.lineTo(toX(b.x), toY(b.y));
          ctx.stroke();
        }
      }

      // 4b. Deterministic asphalt aggregate speckles
      const aspRng = _mulberry32((tx * 92837111) ^ (ty * 689287499) ^ 713);
      ctx.fillStyle = isWet ? 'rgba(255,255,255,0.032)' : 'rgba(255,255,255,0.052)';
      for (let g = 0; g < 160; g++) {
        const sz = (g & 3) === 0 ? 2 : 1;
        ctx.fillRect(Math.floor(aspRng() * WORLD_TILE_PX), Math.floor(aspRng() * WORLD_TILE_PX), sz, sz);
      }
      ctx.fillStyle = isWet ? 'rgba(6,8,14,0.11)' : 'rgba(8,10,16,0.09)';
      for (let g = 0; g < 160; g++) {
        const sz = (g & 3) === 0 ? 2 : 1;
        ctx.fillRect(Math.floor(aspRng() * WORLD_TILE_PX), Math.floor(aspRng() * WORLD_TILE_PX), sz, sz);
      }

      // 4c. Rubbered-in racing groove (follows corner apexes)
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = avgW * 0.30 * WORLD_PX_PER_M;
      ctx.strokeStyle = isWet ? 'rgba(10,15,24,0.42)' : 'rgba(16,18,24,0.28)';
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const p = pts[i % n];
        const off = Math.max(-1, Math.min(1, (p.curv || 0) * 18)) * (p.w || avgW) * 0.24;
        const x = toX(p.x + p.nx * off);
        const y = toY(p.y + p.ny * off);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      // 4d. Twin dark braking-zone rubber tracks approaching heavy corners
      const avgDs = (trk && trk.length ? trk.length : n * 6) / Math.max(1, n);
      const stepNear = Math.max(1, Math.round(20 / Math.max(1, avgDs)));
      const stepFar = Math.max(2, Math.round(46 / Math.max(1, avgDs)));
      ctx.strokeStyle = isWet ? 'rgba(8,10,16,0.22)' : 'rgba(10,11,15,0.34)';
      ctx.lineWidth = Math.max(1.5, 0.34 * WORLD_PX_PER_M);
      ctx.lineCap = 'butt';
      for (let i = 0; i < n; i++) {
        const a = pts[i];
        if (!inTile(a, padM)) continue;
        if (Math.abs(a.curv || 0) >= 0.025) continue;
        const cNear = pts[(i + stepNear) % n].curv || 0;
        const cFar = pts[(i + stepFar) % n].curv || 0;
        const aheadCurv = Math.abs(cNear) >= Math.abs(cFar) ? cNear : cFar;
        if (Math.abs(aheadCurv) < 0.028) continue;
        const b = pts[(i + 1) % n];
        const entrySide = aheadCurv >= 0 ? -1 : 1;
        const baseOffA = entrySide * ((a.w || avgW) * 0.22);
        const baseOffB = entrySide * ((b.w || avgW) * 0.22);
        for (let wheel = -1; wheel <= 1; wheel += 2) {
          const wOff = wheel * 0.78;
          ctx.beginPath();
          ctx.moveTo(toX(a.x + a.nx * (baseOffA + wOff)), toY(a.y + a.ny * (baseOffA + wOff)));
          ctx.lineTo(toX(b.x + b.nx * (baseOffB + wOff)), toY(b.y + b.ny * (baseOffB + wOff)));
          ctx.stroke();
        }
      }

      // 4e. Off-line rubber marbles on the outside of corners
      ctx.fillStyle = isWet ? 'rgba(10,12,18,0.40)' : 'rgba(12,13,18,0.52)';
      for (let i = 0; i < n; i++) {
        const a = pts[i];
        if (Math.abs(a.curv || 0) <= 0.022) continue;
        if (!inTile(a, padM)) continue;
        const b = pts[(i + 1) % n];
        const outSide = a.curv >= 0 ? -1 : 1;
        const mRng = _mulberry32((i * 2654435761) ^ 991);
        const hw = (a.w || avgW) * 0.5;
        const count = Math.abs(a.curv) > 0.034 ? 6 : 4;
        for (let m = 0; m < count; m++) {
          const f = mRng();
          const lat = outSide * (hw - 0.55 - mRng() * 1.75);
          const mx = a.x + (b.x - a.x) * f + a.nx * lat;
          const my = a.y + (b.y - a.y) * f + a.ny * lat;
          const sz = mRng() > 0.55 ? 2 : 1.5;
          ctx.fillRect(toX(mx), toY(my), sz, sz);
        }
      }

      // 4f. Wet specular puddles when wet > 0.12
      if (isWet) {
        const pAlpha = (0.08 + Math.min(0.11, wet * 0.15)).toFixed(3);
        const hAlpha = (0.07 + Math.min(0.08, wet * 0.10)).toFixed(3);
        for (let i = 0; i < n; i += 3) {
          const p = pts[i];
          if (!inTile(p, padM)) continue;
          const pRng = _mulberry32((i * 1597334677) ^ 31337);
          if (pRng() > 0.42) continue;
          const lat = (pRng() - 0.5) * ((p.w || avgW) * 0.58);
          const px = toX(p.x + p.nx * lat);
          const py = toY(p.y + p.ny * lat);
          const rx = (1.4 + pRng() * 2.2) * WORLD_PX_PER_M;
          const ry = (0.7 + pRng() * 1.1) * WORLD_PX_PER_M;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(p.hd);
          ctx.fillStyle = 'rgba(165,205,240,' + pAlpha + ')';
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(218,238,255,' + hAlpha + ')';
          ctx.beginPath();
          ctx.ellipse(-rx * 0.18, -ry * 0.18, rx * 0.52, ry * 0.44, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      ctx.restore(); // end asphalt clip

      // 5. Alternating red/white apex & exit curbs outside track edge (KERB_W = 0.8 m, racing-line-lap.js)
      const kerbs = trk && trk.kerbs ? trk.kerbs : null;
      ctx.lineCap = 'butt';
      for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
        const side = sideIdx === 0 ? -1 : 1;
        const kArr = kerbs ? (side > 0 ? kerbs.P : kerbs.N) : null;
        for (let i = 0; i < n; i++) {
          const a = pts[i];
          if (kArr ? !kArr[i] : Math.abs(a.curv) < 0.028) continue;
          const b = pts[(i + 1) % n];
          if (!inTile(a, padM)) continue;
          const offA = side * ((a.w || avgW) * 0.5 + 0.42);
          const offB = side * ((b.w || avgW) * 0.5 + 0.42);
          ctx.beginPath();
          ctx.moveTo(toX(a.x + a.nx * offA), toY(a.y + a.ny * offA));
          ctx.lineTo(toX(b.x + b.nx * offB), toY(b.y + b.ny * offB));
          ctx.strokeStyle = Math.floor(a.s / 3.2) % 2 === 0 ? '#dc2626' : '#f1f5f9';
          ctx.lineWidth = 0.85 * WORLD_PX_PER_M;
          ctx.stroke();
        }
      }

      // 6. Crisp white track-limit lines
      ctx.strokeStyle = isWet ? 'rgba(226,232,240,0.65)' : 'rgba(241,245,249,0.88)';
      ctx.lineWidth = Math.max(1.2, 0.22 * WORLD_PX_PER_M);
      for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
        const side = sideIdx === 0 ? -1 : 1;
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const p = pts[i % n];
          const off = side * ((p.w || avgW) * 0.5 - 0.32);
          const x = toX(p.x + p.nx * off);
          const y = toY(p.y + p.ny * off);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }

      // 7. Staggered F1/GT starting grid boxes behind station 0 + Start/Finish checkered line
      if (inTile(sf, 85)) {
        const gridCount = 8;
        const gridSpacing = 7.5;
        let backDist = 0;
        let nextSlot = 0;
        let targetDist = 7.5;
        let idx = n - 1;
        let guard = 0;
        ctx.save();
        ctx.strokeStyle = isWet ? 'rgba(226,232,240,0.56)' : 'rgba(241,245,249,0.82)';
        ctx.lineWidth = Math.max(1.2, 0.18 * WORLD_PX_PER_M);
        ctx.lineCap = 'square';
        while (nextSlot < gridCount && guard < n) {
          const a = pts[idx];
          const b = pts[(idx + 1) % n];
          const seg = a.ds || Math.hypot(b.x - a.x, b.y - a.y) || 1;
          while (nextSlot < gridCount && backDist + seg >= targetDist) {
            const frac = 1 - (targetDist - backDist) / seg;
            const gx = a.x + (b.x - a.x) * frac;
            const gy = a.y + (b.y - a.y) * frac;
            const gw = (a.w || avgW);
            const side = nextSlot % 2 === 0 ? -1 : 1;
            const lat = side * Math.max(0.9, Math.min(2.4, gw * 0.5 - 2.0));
            const px = gx + a.nx * lat;
            const py = gy + a.ny * lat;
            if (px >= ox - 12 && px <= ox + WORLD_TILE_M + 12 && py >= oy - 12 && py <= oy + WORLD_TILE_M + 12) {
              const halfBoxW = 1.15 * WORLD_PX_PER_M;
              const tickLen = 1.45 * WORLD_PX_PER_M;
              ctx.save();
              ctx.translate(toX(px), toY(py));
              ctx.rotate(a.hd);
              ctx.beginPath();
              ctx.moveTo(-tickLen, -halfBoxW);
              ctx.lineTo(0, -halfBoxW);
              ctx.lineTo(0, halfBoxW);
              ctx.lineTo(-tickLen, halfBoxW);
              ctx.stroke();
              ctx.restore();
            }
            nextSlot++;
            targetDist = 7.5 + nextSlot * gridSpacing;
          }
          backDist += seg;
          idx = (idx - 1 + n) % n;
          guard++;
        }
        ctx.restore();
      }

      if (inTile(sf, 20)) {
        ctx.save();
        ctx.translate(toX(sf.x), toY(sf.y));
        ctx.rotate(sf.hd);
        const halfPx = ((sf.w || avgW) * 0.5 - 0.4) * WORLD_PX_PER_M;
        const sq = 3;
        for (let r = 0; r < 2; r++) {
          for (let y = -halfPx; y < halfPx; y += sq) {
            ctx.fillStyle = (Math.floor((y + halfPx) / sq) + r) % 2 === 0 ? '#f8fafc' : '#0f172a';
            ctx.fillRect((r - 1) * sq, y, sq, Math.min(sq, halfPx - y));
          }
        }
        ctx.restore();
      }
    }

    // Evict oldest tile if cache exceeds LRU cap
    if (_tileCache.size >= WORLD_TILE_MAX) {
      let oldestKey = null;
      let oldestTs = Infinity;
      for (const [k, v] of _tileCache.entries()) {
        if (v.lastUsed < oldestTs) {
          oldestTs = v.lastUsed;
          oldestKey = k;
        }
      }
      if (oldestKey) _tileCache.delete(oldestKey);
    }

    _tileCache.set(key, { canvas, lastUsed: performance.now() });
    return canvas;
  }

  /** Paint visible Mode B world tiles in 1 affine drawImage per tile. */
  function _drawWorldTiles(ctx, cam) {
    const W = cam.W;
    const H = cam.H;
    const wm = _worldMatrix(cam);
    const inv = wm.inverse();
    const corners = [
      new DOMPoint(0, 0).matrixTransform(inv),
      new DOMPoint(W, 0).matrixTransform(inv),
      new DOMPoint(W, H).matrixTransform(inv),
      new DOMPoint(0, H).matrixTransform(inv),
    ];
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < 4; i++) {
      if (corners[i].x < minX) minX = corners[i].x;
      if (corners[i].x > maxX) maxX = corners[i].x;
      if (corners[i].y < minY) minY = corners[i].y;
      if (corners[i].y > maxY) maxY = corners[i].y;
    }

    const tx0 = Math.floor(minX / WORLD_TILE_M);
    const tx1 = Math.floor(maxX / WORLD_TILE_M);
    const ty0 = Math.floor(minY / WORLD_TILE_M);
    const ty1 = Math.floor(maxY / WORLD_TILE_M);

    // Guard against extreme zoom-out creating > 20 tiles in a single frame
    if ((tx1 - tx0 + 1) * (ty1 - ty0 + 1) > 20) return false;

    ctx.save();
    ctx.setTransform(_base.multiply(wm));
    ctx.imageSmoothingEnabled = false;
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const tile = _getOrBakeWorldTile(tx, ty);
        ctx.drawImage(tile, tx * WORLD_TILE_M, ty * WORLD_TILE_M, WORLD_TILE_M, WORLD_TILE_M);
      }
    }
    ctx.restore();
    return true;
  }

  function _resetVfxPools() {
    for (let i = 0; i < PARTICLE_CAP; i++) _particles[i].active = false;
    _particleHead = 0;
    _particleCount = 0;
    for (let i = 0; i < SKID_CAP; i++) _skids[i].active = false;
    _skidHead = 0;
    _skidCount = 0;
    for (let i = 0; i < CAR_VFX_CAP; i++) {
      const s = _carVfx[i];
      s.key = null;
      s.seen = 0;
      s.lastGear = -1;
      s.lastBrk = 0;
      s.popTimer = 0;
      s.hasSkidPrev = false;
    }
    _vfxFrame = 0;
    _vfxRng = _mulberry32(0x5a17c3d1);
  }

  function _spawnParticle(kind, x, y, z, vx, vy, vz, max, size) {
    const p = _particles[_particleHead];
    if (!p.active) _particleCount++;
    p.active = true;
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = 0;
    p.max = max;
    p.size = size;
    _particleHead = (_particleHead + 1) % PARTICLE_CAP;
  }

  function _spawnSkid(x0, y0, x1, y1, alpha) {
    const s = _skids[_skidHead];
    if (!s.active) _skidCount++;
    s.active = true;
    s.x0 = x0;
    s.y0 = y0;
    s.x1 = x1;
    s.y1 = y1;
    s.life = 0;
    s.max = 7.0;
    s.alpha = alpha;
    _skidHead = (_skidHead + 1) % SKID_CAP;
  }

  function _getCarVfxSlot(car, fallbackIdx) {
    const key = car.id != null ? car.id : (car.pos != null ? car.pos : (car.name || fallbackIdx));
    let freeSlot = null;
    let oldestSlot = _carVfx[0];
    for (let i = 0; i < CAR_VFX_CAP; i++) {
      const s = _carVfx[i];
      if (s.key === key) {
        s.seen = _vfxFrame;
        return s;
      }
      if (s.key === null && !freeSlot) freeSlot = s;
      if (s.seen < oldestSlot.seen) oldestSlot = s;
    }
    const dst = freeSlot || oldestSlot;
    dst.key = key;
    dst.seen = _vfxFrame;
    dst.lastGear = -1;
    dst.lastBrk = 0;
    dst.popTimer = 0;
    dst.hasSkidPrev = false;
    return dst;
  }

  function _findCarVfxSlot(car, fallbackIdx) {
    const key = car.id != null ? car.id : (car.pos != null ? car.pos : (car.name || fallbackIdx));
    for (let i = 0; i < CAR_VFX_CAP; i++) {
      if (_carVfx[i].key === key) return _carVfx[i];
    }
    return null;
  }

  /** Step zero-alloc particle, skidmark, and car VFX cue pools (frozen when paused). */
  function _stepVfx(cars, paused) {
    if (paused) return;
    if (!_vfxRng) _vfxRng = _mulberry32(0x5a17c3d1);
    const wx = _getWX();
    const wet = wx ? (wx.wet || 0) : 0;
    const dt = 1 / 60;
    _vfxFrame++;

    if (_skidCount > 0) {
      for (let i = 0; i < SKID_CAP; i++) {
        const s = _skids[i];
        if (!s.active) continue;
        s.life += dt;
        if (s.life >= s.max) {
          s.active = false;
          _skidCount--;
        }
      }
    }

    if (_particleCount > 0) {
      for (let i = 0; i < PARTICLE_CAP; i++) {
        const p = _particles[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.max) {
          p.active = false;
          _particleCount--;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
      }
    }

    if (!cars) return;
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      const brk = typeof car.brk === 'number' ? car.brk : car.brk ? 1 : 0;
      const slip = Math.abs(car.slip || 0);
      const speed = car.speed != null ? car.speed : 22;
      const offGravel = !!(car.offTrack || car.surface === 'gravel');
      const fx = Math.cos(car.hd);
      const fy = Math.sin(car.hd);
      const rx = -fy;
      const ry = fx;
      const rearOff = (car.L || 4.4) * 0.34;
      const halfTrack = (car.W || 1.85) * 0.40;
      const rlx = car.x - fx * rearOff - rx * halfTrack;
      const rly = car.y - fy * rearOff - ry * halfTrack;
      const rrx = car.x - fx * rearOff + rx * halfTrack;
      const rry = car.y - fy * rearOff + ry * halfTrack;

      const slot = _getCarVfxSlot(car, i);
      if (slot.popTimer > 0) slot.popTimer = Math.max(0, slot.popTimer - dt);
      if (!car.electric) {
        if (car.gear != null && slot.lastGear > 0 && car.gear > slot.lastGear) {
          slot.popTimer = 0.14;
        } else if (((slot.lastBrk > 0.55 && brk < 0.25) || (slot.lastBrk < 0.15 && brk > 0.65)) && speed > 14) {
          slot.popTimer = 0.12;
        }
      }
      if (car.gear != null) slot.lastGear = car.gear;
      slot.lastBrk = brk;

      // Twin rear-wheel skidmarks during heavy braking or high corner slip
      const skidding = !offGravel && (brk > 0.55 || slip > 0.11);
      if (skidding) {
        if (slot.hasSkidPrev) {
          const dx = rlx - slot.rlx;
          const dy = rly - slot.rly;
          const d2 = dx * dx + dy * dy;
          if (d2 > 0.04 && d2 < 64) {
            const brkInt = brk > 0.55 ? (brk - 0.55) / 0.45 : 0;
            const slipInt = slip > 0.11 ? (slip - 0.11) / 0.10 : 0;
            const intensity = brkInt > slipInt ? brkInt : slipInt;
            const alpha = (wet > 0.15 ? 0.22 : 0.34) + (intensity < 1 ? intensity : 1) * 0.22;
            _spawnSkid(slot.rlx, slot.rly, rlx, rly, alpha);
            _spawnSkid(slot.rrx, slot.rry, rrx, rry, alpha);
            slot.rlx = rlx;
            slot.rly = rly;
            slot.rrx = rrx;
            slot.rry = rry;
          } else if (d2 >= 64) {
            slot.rlx = rlx;
            slot.rly = rly;
            slot.rrx = rrx;
            slot.rry = rry;
          }
        } else {
          slot.hasSkidPrev = true;
          slot.rlx = rlx;
          slot.rly = rly;
          slot.rrx = rrx;
          slot.rry = rry;
        }
      } else {
        slot.hasSkidPrev = false;
      }

      // Tan gravel dust puffs when off-asphalt / on gravel
      if (offGravel && speed > 2 && _vfxRng() < 0.65) {
        const side = _vfxRng() < 0.5 ? -1 : 1;
        const wx0 = side < 0 ? rlx : rrx;
        const wy0 = side < 0 ? rly : rry;
        const kick = -(1.4 + Math.min(4.0, speed * 0.12));
        _spawnParticle(
          PK_DUST,
          wx0,
          wy0,
          0.25,
          fx * kick + rx * side * (0.6 + _vfxRng() * 0.9),
          fy * kick + ry * side * (0.6 + _vfxRng() * 0.9),
          1.3 + _vfxRng() * 0.8,
          0.55 + _vfxRng() * 0.25,
          1.15 + Math.min(0.6, speed * 0.015)
        );
      }

      // Speed-scaled wet rooster-tail spray behind rear tires when wet > 0.10
      if (wet > 0.10 && speed > 4) {
        const vNorm = Math.min(1, Math.max(0, (speed - 4) / 56));
        const sprayProb = (0.18 + 0.52 * vNorm) * Math.min(1, 0.45 + wet * 0.85);
        if (_vfxRng() < sprayProb) {
          const side = _vfxRng() < 0.5 ? -1 : 1;
          const wx0 = side < 0 ? rlx : rrx;
          const wy0 = side < 0 ? rly : rry;
          const eject = -(2.4 + vNorm * 6.5);
          _spawnParticle(
            PK_SPRAY,
            wx0 - fx * 0.35,
            wy0 - fy * 0.35,
            0.30,
            fx * eject + rx * side * (0.35 + _vfxRng() * 0.75),
            fy * eject + ry * side * (0.35 + _vfxRng() * 0.75),
            1.2 + vNorm * 2.4,
            0.30 + vNorm * 0.22,
            0.90 + vNorm * 0.85
          );
        }
      }

      // Tire smoke on heavy braking or high corner slip
      if (!offGravel && (brk > 0.55 || slip > 0.11)) {
        const smokeProb = brk > 0.55 ? 0.48 : 0.38;
        if (_vfxRng() < smokeProb) {
          const useL = _vfxRng() < 0.5;
          const wx0 = useL ? rlx : rrx;
          const wy0 = useL ? rly : rry;
          _spawnParticle(
            PK_SMOKE,
            wx0,
            wy0,
            0.25,
            (_vfxRng() - 0.5) * 1.4 - fx * 0.8,
            (_vfxRng() - 0.5) * 1.4 - fy * 0.8,
            1.1 + _vfxRng() * 0.7,
            0.48 + _vfxRng() * 0.22,
            1.05 + (brk > 0.75 || slip > 0.15 ? 0.35 : 0)
          );
        }
      }
    }
  }

  /** Draw persistent fading twin skidmarks on the asphalt under cars (3 batched tiers, zero allocs). */
  function _drawSkids(ctx, cam) {
    if (_skidCount === 0) return;
    ctx.save();
    ctx.setTransform(_base.multiply(_worldMatrix(cam)));
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.28;

    const styles = ['rgba(14, 16, 22, 0.44)', 'rgba(14, 16, 22, 0.26)', 'rgba(14, 16, 22, 0.12)'];
    for (let tier = 0; tier < 3; tier++) {
      const tMin = tier * (7.0 / 3);
      const tMax = (tier + 1) * (7.0 / 3);
      ctx.strokeStyle = styles[tier];
      ctx.beginPath();
      for (let i = 0; i < SKID_CAP; i++) {
        const s = _skids[i];
        if (!s.active || s.life < tMin || s.life >= tMax) continue;
        ctx.moveTo(s.x0, s.y0);
        ctx.lineTo(s.x1, s.y1);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Draw per-car exhaust shift/overrun pop and night/sunset cherry-red brake-rotor glint. */
  function _drawCarVfxCues(ctx, cam, car, fallbackIdx, tod, nightGlowOps) {
    const fx = Math.cos(car.hd);
    const fy = Math.sin(car.hd);
    const rx = -fy;
    const ry = fx;
    const halfL = (car.L || 4.4) * 0.5;
    const halfW = (car.W || 1.85) * 0.44;
    const brk = typeof car.brk === 'number' ? car.brk : car.brk ? 1 : 0;

    // 1. Exhaust pop behind rear diffuser on gear upshifts / overrun
    const slot = _findCarVfxSlot(car, fallbackIdx);
    if (slot && slot.popTimer > 0) {
      const frac = Math.min(1, slot.popTimer / 0.14);
      const ex = car.x - fx * (halfL + 0.12);
      const ey = car.y - fy * (halfL + 0.12);
      const ep = _project(cam, ex, ey, 0.34);
      const sz = Math.max(3, Math.round((0.26 + 0.16 * frac) * cam.scale));
      const x0 = Math.round(ep.sx - sz * 0.5);
      const y0 = Math.round(ep.sy - sz * 0.5);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(x0, y0, sz, sz);
      const mid = Math.max(2, sz - 2);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(Math.round(ep.sx - mid * 0.5), Math.round(ep.sy - mid * 0.5), mid, mid);
      const core = Math.max(1, sz - 4);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(Math.round(ep.sx - core * 0.5), Math.round(ep.sy - core * 0.5), core, core);
      if (tod === 'night' || tod === 'sunset') {
        const gSz = sz + 4;
        const gx = Math.round(ep.sx - gSz * 0.5);
        const gy = Math.round(ep.sy - gSz * 0.5);
        nightGlowOps.push(() => {
          ctx.fillStyle = 'rgba(251, 146, 60, 0.55)';
          ctx.fillRect(gx, gy, gSz, gSz);
        });
      }
    }

    // 2. Subtle warm cherry-red brake-rotor glint during heavy braking at night/sunset
    if ((tod === 'night' || tod === 'sunset') && brk > 0.55) {
      const fOff = halfL * 0.62;
      const rOff = -halfL * 0.66;
      const rSz = Math.max(2, Math.round(0.14 * cam.scale));
      const cSz = Math.max(1, rSz - 1);
      const alpha = tod === 'night' ? 0.82 : 0.55;
      const rotorStyle = 'rgba(220, 38, 38, ' + alpha + ')';
      const coreStyle = 'rgba(255, 118, 84, ' + alpha + ')';
      for (let axle = 0; axle < 2; axle++) {
        const aOff = axle === 0 ? fOff : rOff;
        for (let side = -1; side <= 1; side += 2) {
          const wx = car.x + fx * aOff + rx * side * halfW;
          const wy = car.y + fy * aOff + ry * side * halfW;
          const wp = _project(cam, wx, wy, 0.28);
          const rx0 = Math.round(wp.sx - rSz * 0.5);
          const ry0 = Math.round(wp.sy - rSz * 0.5);
          ctx.fillStyle = rotorStyle;
          ctx.fillRect(rx0, ry0, rSz, rSz);
          ctx.fillStyle = coreStyle;
          ctx.fillRect(rx0, ry0, cSz, cSz);
          if (axle === 0 && tod === 'night') {
            const gSz = rSz + 2;
            const gx = rx0 - 1;
            const gy = ry0 - 1;
            nightGlowOps.push(() => {
              ctx.fillStyle = 'rgba(239, 68, 68, 0.34)';
              ctx.fillRect(gx, gy, gSz, gSz);
            });
          }
        }
      }
    }
  }

  /** Draw batched 3-tone expanding 8-bit pixel puffs (smoke, wet spray, gravel dust; zero allocs). */
  function _drawBatchedParticles(ctx, cam) {
    if (_particleCount === 0) return;
    const scaleK = cam.scale / 12;
    const hasRoll = !!cam.roll;
    const rc = hasRoll ? Math.cos(cam.roll) : 1;
    const rs = hasRoll ? Math.sin(cam.roll) : 0;

    for (let i = 0; i < PARTICLE_CAP; i++) {
      const p = _particles[i];
      if (!p.active) continue;
      const dx = p.x - cam.ox;
      const dy = p.y - cam.oy;
      const px = (dx * cam.lx + dy * cam.ly) * cam.scale;
      const py = -(dx * cam.fx + dy * cam.fy) * cam.scale * cam.pitch - p.z * cam.lift;
      if (hasRoll) {
        _projX[i] = cam.cx + px * rc - py * rs;
        _projY[i] = cam.cy + px * rs + py * rc;
      } else {
        _projX[i] = cam.cx + px;
        _projY[i] = cam.cy + py;
      }
      const age = p.life / p.max;
      const rawSz = (2.2 + age * 4.4) * p.size * scaleK;
      _projSz[i] = rawSz < 2 ? 2 : (rawSz > 18 ? 18 : Math.round(rawSz));
    }

    ctx.save();
    ctx.setTransform(_base);

    const drawKind3Tone = (kind, rimCol, midCol, coreCol) => {
      // Pass 1: dark outer rim
      ctx.fillStyle = rimCol;
      ctx.beginPath();
      for (let i = 0; i < PARTICLE_CAP; i++) {
        const p = _particles[i];
        if (!p.active || p.kind !== kind) continue;
        const sz = _projSz[i];
        ctx.rect(Math.round(_projX[i] - sz * 0.5), Math.round(_projY[i] - sz * 0.5), sz, sz);
      }
      ctx.fill();

      // Pass 2: mid body tone
      ctx.fillStyle = midCol;
      ctx.beginPath();
      for (let i = 0; i < PARTICLE_CAP; i++) {
        const p = _particles[i];
        if (!p.active || p.kind !== kind) continue;
        const sz = _projSz[i];
        if (sz < 3) continue;
        const m = sz - 2;
        ctx.rect(Math.round(_projX[i] - m * 0.5), Math.round(_projY[i] - m * 0.5), m, m);
      }
      ctx.fill();

      // Pass 3: top-left bright 8-bit highlight core
      ctx.fillStyle = coreCol;
      ctx.beginPath();
      for (let i = 0; i < PARTICLE_CAP; i++) {
        const p = _particles[i];
        if (!p.active || p.kind !== kind) continue;
        const sz = _projSz[i];
        if (sz < 4) continue;
        const c = Math.max(1, (sz - 2) >> 1);
        const x0 = Math.round(_projX[i] - sz * 0.5) + 1;
        const y0 = Math.round(_projY[i] - sz * 0.5) + 1;
        ctx.rect(x0, y0, c, c);
      }
      ctx.fill();
    };

    drawKind3Tone(PK_SMOKE, 'rgba(98, 108, 126, 0.42)', 'rgba(176, 186, 202, 0.50)', 'rgba(234, 240, 248, 0.58)');
    drawKind3Tone(PK_SPRAY, 'rgba(84, 134, 172, 0.36)', 'rgba(164, 212, 242, 0.46)', 'rgba(228, 246, 255, 0.58)');
    drawKind3Tone(PK_DUST,  'rgba(116, 94, 66, 0.44)',  'rgba(178, 152, 114, 0.52)', 'rgba(226, 208, 172, 0.58)');
    ctx.restore();
  }

  /** Additive radial light pools on the asphalt beneath visible floodlight towers. */
  function _drawFloodlightPools(g, cam, tod) {
    if (!_modeBEnabled || _floodlights.length === 0) return;
    if (tod !== 'night' && tod !== 'sunset') return;
    const rPx = Math.max(24, 16.5 * cam.scale);
    const pitch = cam.pitch || 0.78;
    const isNight = tod === 'night';
    let saved = false;
    for (let i = 0; i < _floodlights.length; i++) {
      const fl = _floodlights[i];
      const pr = _project(cam, fl.x, fl.y, 0);
      if (pr.sx < -rPx || pr.sx > cam.W + rPx || pr.sy < -rPx || pr.sy > cam.H + rPx) continue;
      if (!saved) {
        g.save();
        g.globalCompositeOperation = 'lighter';
        saved = true;
      }
      g.save();
      g.translate(pr.sx, pr.sy);
      g.scale(1, pitch);
      const grad = g.createRadialGradient(0, 0, rPx * 0.08, 0, 0, rPx);
      if (isNight) {
        grad.addColorStop(0, 'rgba(255, 224, 158, 0.26)');
        grad.addColorStop(0.55, 'rgba(255, 198, 112, 0.11)');
        grad.addColorStop(1, 'rgba(255, 180, 90, 0)');
      } else {
        grad.addColorStop(0, 'rgba(255, 188, 102, 0.11)');
        grad.addColorStop(0.55, 'rgba(255, 162, 76, 0.045)');
        grad.addColorStop(1, 'rgba(255, 150, 60, 0)');
      }
      g.fillStyle = grad;
      g.beginPath();
      g.arc(0, 0, rPx, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    if (saved) g.restore();
  }

  /** Crisp 8-bit edge-pinned proximity arrows for nearby off-screen rivals at close/mid zoom. */
  function _drawProximityArrows(g, cam, cars) {
    if (cars.length <= 1 || cam.scale < 10) return;
    const minX = 14;
    const maxX = cam.W - 14;
    const minY = 36;
    const maxY = cam.H - 36;
    if (maxX <= minX || maxY <= minY) return;
    const cx = cam.W * 0.5;
    const cy = cam.H * 0.5;
    const maxDist = 85;
    const maxDistSq = maxDist * maxDist;

    g.save();
    g.setTransform(_base);
    g.lineJoin = 'miter';
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      const wx = car.x - cam.ox;
      const wy = car.y - cam.oy;
      const distSq = wx * wx + wy * wy;
      if (distSq > maxDistSq || distSq < 0.01) continue;
      const pr = _project(cam, car.x, car.y, 0);
      if (pr.sx >= minX && pr.sx <= maxX && pr.sy >= minY && pr.sy <= maxY) continue;
      const dx = pr.sx - cx;
      const dy = pr.sy - cy;
      const len = Math.hypot(dx, dy);
      if (len < 1e-3) continue;
      const ux = dx / len;
      const uy = dy / len;
      let t = Infinity;
      if (ux > 1e-4) t = Math.min(t, (maxX - cx) / ux);
      else if (ux < -1e-4) t = Math.min(t, (minX - cx) / ux);
      if (uy > 1e-4) t = Math.min(t, (maxY - cy) / uy);
      else if (uy < -1e-4) t = Math.min(t, (minY - cy) / uy);
      if (!isFinite(t) || t <= 0) continue;

      const ex = Math.round(cx + ux * t);
      const ey = Math.round(cy + uy * t);
      const prox = Math.max(0, Math.min(1, 1 - Math.sqrt(distSq) / maxDist));
      const sz = 4.5 + prox * 3.5;
      const ang = Math.atan2(uy, ux);

      g.save();
      g.translate(ex, ey);
      g.rotate(ang);
      g.beginPath();
      g.moveTo(sz, 0);
      g.lineTo(-sz * 0.72, -sz * 0.68);
      g.lineTo(-sz * 0.34, 0);
      g.lineTo(-sz * 0.72, sz * 0.68);
      g.closePath();
      g.fillStyle = car.col || '#facc15';
      g.fill();
      g.strokeStyle = '#0e1018';
      g.lineWidth = 1.5;
      g.stroke();
      g.fillStyle = '#ffffff';
      g.fillRect(Math.round(sz * 0.1) - 1, -1, 2, 2);
      g.restore();
    }
    g.restore();
  }

  /** Paint unified Mode B world + depth-sorted 3D props & stacked cars + night glow. */
  function scenePaintV2(ctx, cam, opts) {
    _rebuildPropsForBoundTrack();
    const atlases = _ensurePropAtlases();
    const b = _bridge();
    const baseMaxW = b ? b.SCENE_MAX_W : (typeof SCENE_MAX_W !== 'undefined' ? SCENE_MAX_W : 480);
    const maxW = _modeBEnabled ? (cam.W <= 640 ? Math.max(baseMaxW, 560) : Math.max(baseMaxW, 960)) : baseMaxW;
    const k = Math.min(1, maxW / cam.W);
    const W = Math.max(1, Math.round(cam.W * k));
    const H = Math.max(1, Math.round(cam.H * k));
    if (!_layer) _layer = document.createElement('canvas');
    if (_layer.width !== W || _layer.height !== H) { _layer.width = W; _layer.height = H; }
    const g = _layer.getContext('2d');
    _base = new DOMMatrix([k, 0, 0, k, 0, 0]);
    if (b) {
      b.setLAYER(_layer);
      b.setBASE(_base);
    }
    opts = opts || {};
    const tod = _getTOD();
    const wx = _getWX();
    const isWet = !!(wx && ((wx.wet || 0) > 0.12 || (wx.rain || 0) > 0.05));
    const paused = _isPaused(opts.paused);
    const cars = opts.cars || [];

    // Step zero-alloc VFX pools (particles, persistent skidmarks, exhaust pops) before drawing
    _stepVfx(cars, paused);

    g.save();
    g.setTransform(_base);

    // 1. Ground & Track (Mode B tiled world cache; graceful fallback to legacy drawStill on extreme overview)
    const paintedTiles = _modeBEnabled && _drawWorldTiles(g, cam);
    if (!paintedTiles && b && b.drawStill) {
      b.drawStill(g, cam, opts);
    }

    // 1b. Pre-light ground darkening at night/sunset + additive floodlight asphalt pools
    g.setTransform(_base);
    if (paintedTiles && tod === 'night') {
      g.fillStyle = 'rgba(6, 10, 24, 0.50)';
      g.fillRect(0, 0, cam.W, cam.H);
    } else if (paintedTiles && tod === 'sunset') {
      g.fillStyle = 'rgba(28, 16, 26, 0.10)';
      g.fillRect(0, 0, cam.W, cam.H);
    }
    _drawFloodlightPools(g, cam, tod);

    // 2. Color-coded racing-line overlay (drawStill already painted it in daytime overview)
    if (b && b.drawLimits && (paintedTiles || tod === 'night')) {
      b.drawLimits(g, cam, opts);
    }

    // 2b. Persistent fading twin rear-wheel skidmarks on asphalt under cars
    _drawSkids(g, cam);

    // 3. Pre-car asphalt lighting (twin headlamp beams + red tarmac brake wash)
    g.setTransform(_base);
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      const handled = typeof drawStackedCarLights === 'function' && drawStackedCarLights(g, cam, car);
      if (!handled && (tod === 'night' || tod === 'sunset') && b && b.drawHeadlights) {
        b.drawHeadlights(g, cam, car);
      }
    }

    // 4. Unified Back-to-Front Painter's List (Cars + 3D Sprite-Stacked Props + Gantry Bridge)
    const drawList = [];
    for (let i = 0; i < cars.length; i++) {
      const pr = _project(cam, cars[i].x, cars[i].y, 0);
      if (pr.sx < -90 || pr.sx > cam.W + 90 || pr.sy < -90 || pr.sy > cam.H + 90) continue;
      drawList.push({ sy: pr.sy, kind: 'car', car: cars[i], carIdx: i, pr });
    }
    if (_modeBEnabled) {
      for (let i = 0; i < _sceneProps.length; i++) {
        const prop = _sceneProps[i];
        const pr = _project(cam, prop.x, prop.y, 0);
        if (pr.sx < -120 || pr.sx > cam.W + 120 || pr.sy < -120 || pr.sy > cam.H + 120) continue;
        drawList.push({ sy: pr.sy, kind: 'prop', prop, pr });
      }
      if (_gantry) {
        const gp = _project(cam, _gantry.x, _gantry.y, 0);
        if (gp.sx > -140 && gp.sx < cam.W + 140 && gp.sy > -140 && gp.sy < cam.H + 140) {
          drawList.push({ sy: gp.sy + 2.4 * cam.scale * 0.25, kind: 'gantry', pr: gp });
        }
      }
    }
    drawList.sort((a, bItem) => a.sy - bItem.sy);

    const nightGlowOps = [];
    const flagNow = paused ? 0 : (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.009;

    for (let i = 0; i < drawList.length; i++) {
      const item = drawList[i];
      if (item.kind === 'car') {
        const usedStack = typeof drawStackedCar === 'function' && drawStackedCar(g, cam, item.car);
        if (!usedStack && b && b.drawCar) {
          b.drawCar(g, cam, item.car);
        }
        _drawCarVfxCues(g, cam, item.car, item.carIdx, tod, nightGlowOps);
      } else if (item.kind === 'prop') {
        const prop = item.prop;
        const atl = atlases[prop.kind];
        if (!atl) continue;
        const worldUnits =
          prop.kind === 'grandstand' ? 15.0 :
          prop.kind === 'pitbuilding' ? 14.0 :
          prop.kind === 'tirewall' ? 4.2 :
          prop.kind === 'floodlight' ? 4.2 :
          prop.kind === 'marshal' ? 3.6 :
          prop.kind === 'gantryPillar' ? 3.2 :
          (prop.kind === 'brakeboard150' || prop.kind === 'brakeboard100' || prop.kind === 'brakeboard50') ? 2.6 :
          6.6 * prop.scale;
        let bin = 0;
        if (atl.headings > 1) {
          const p1 = _project(cam, prop.x + Math.cos(prop.hd), prop.y + Math.sin(prop.hd), 0);
          const screenAngle = Math.atan2((p1.sy - item.pr.sy) / PROP_SQUASH, p1.sx - item.pr.sx);
          const atlasAngle = screenAngle - Math.PI * 0.5;
          const norm = ((atlasAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          bin = Math.round((norm / (Math.PI * 2)) * atl.headings) % atl.headings;
        }
        const ds = (worldUnits * cam.scale) / Math.max(atl.frameW * 0.65, 10);
        const dw = Math.max(3, Math.round(atl.frameW * ds));
        const dh = Math.max(3, Math.round(atl.frameH * ds));
        const dx = Math.round(item.pr.sx - atl.anchorX * ds);
        const dy = Math.round(item.pr.sy - atl.anchorY * ds);
        g.imageSmoothingEnabled = false;
        g.drawImage(atl.canvas, bin * atl.frameW, 0, atl.frameW, atl.frameH, dx, dy, dw, dh);
        if (prop.kind === 'marshal' && dh >= 10) {
          const poleX = Math.round(item.pr.sx + dw * 0.14);
          const poleTopY = Math.round(dy - Math.max(4, dh * 0.28));
          const poleBotY = Math.round(dy + dh * 0.12);
          const flagW = Math.max(4, Math.round(dw * 0.36));
          const flagH = Math.max(3, Math.round(dh * 0.18));
          const wave = Math.round(Math.sin(flagNow + prop.x * 0.17 + prop.y * 0.13) * Math.max(1, flagH * 0.35));
          const halfW = Math.max(2, flagW >> 1);
          g.fillStyle = '#cbd5e1';
          g.fillRect(poleX, poleTopY, 1, Math.max(2, poleBotY - poleTopY));
          g.fillStyle = isWet ? '#eab308' : '#16a34a';
          g.fillRect(poleX + 1, poleTopY, halfW, flagH);
          g.fillStyle = isWet ? '#fef08a' : '#4ade80';
          g.fillRect(poleX + 1 + halfW, poleTopY + wave, Math.max(2, flagW - halfW), flagH);
        }
        if (tod === 'night' && atl.glowCanvas) {
          const gc = atl.glowCanvas;
          const fw = atl.frameW;
          const fh = atl.frameH;
          const bIdx = bin;
          nightGlowOps.push(() => g.drawImage(gc, bIdx * fw, 0, fw, fh, dx, dy, dw, dh));
        }
      } else if (item.kind === 'gantry' && _gantry) {
        const pL0 = _project(cam, _gantry.lx, _gantry.ly, 5.4);
        const pR0 = _project(cam, _gantry.rx, _gantry.ry, 5.4);
        const pL1 = _project(cam, _gantry.lx, _gantry.ly, 6.9);
        const pR1 = _project(cam, _gantry.rx, _gantry.ry, 6.9);
        const beamW = Math.max(2, Math.round(0.42 * cam.scale));
        const strutW = Math.max(1, Math.round(0.18 * cam.scale));
        const bays = 8;

        g.save();
        g.lineCap = 'butt';
        g.lineJoin = 'miter';

        // Truss vertical & diagonal struts (dark outline + steel core)
        const strokeTruss = (style, lw) => {
          g.strokeStyle = style;
          g.lineWidth = lw;
          g.beginPath();
          for (let s = 0; s <= bays; s++) {
            const t = s / bays;
            const bx = pL0.sx + (pR0.sx - pL0.sx) * t;
            const by = pL0.sy + (pR0.sy - pL0.sy) * t;
            const tx = pL1.sx + (pR1.sx - pL1.sx) * t;
            const ty = pL1.sy + (pR1.sy - pL1.sy) * t;
            g.moveTo(bx, by);
            g.lineTo(tx, ty);
            if (s < bays) {
              const tNext = (s + 1) / bays;
              const nbx = pL0.sx + (pR0.sx - pL0.sx) * tNext;
              const nby = pL0.sy + (pR0.sy - pL0.sy) * tNext;
              const ntx = pL1.sx + (pR1.sx - pL1.sx) * tNext;
              const nty = pL1.sy + (pR1.sy - pL1.sy) * tNext;
              if (s % 2 === 0) {
                g.moveTo(bx, by);
                g.lineTo(ntx, nty);
              } else {
                g.moveTo(tx, ty);
                g.lineTo(nbx, nby);
              }
            }
          }
          g.stroke();
        };
        strokeTruss('#0e1018', strutW + 2);
        strokeTruss('#64748b', strutW);

        // Lower & upper steel chords with cyan accent
        const strokeChord = (aPt, bPt, accent) => {
          g.strokeStyle = '#0e1018';
          g.lineWidth = beamW + 2;
          g.beginPath(); g.moveTo(aPt.sx, aPt.sy); g.lineTo(bPt.sx, bPt.sy); g.stroke();
          g.strokeStyle = '#1e293b';
          g.lineWidth = beamW;
          g.stroke();
          if (accent) {
            g.strokeStyle = '#00e5ff';
            g.lineWidth = Math.max(1, Math.round(beamW * 0.28));
            g.stroke();
          }
        };
        strokeChord(pL0, pR0, false);
        strokeChord(pL1, pR1, true);

        // 5 race start light pods across center 50% of lower chord
        const podW = Math.max(3, Math.round(0.55 * cam.scale));
        const podH = Math.max(4, Math.round(0.75 * cam.scale));
        const lensR = Math.max(1, Math.round(podW * 0.34));
        const lightPods = [];
        for (let pIdx = 0; pIdx < 5; pIdx++) {
          const t = 0.25 + (pIdx / 4) * 0.5;
          const px = Math.round(pL0.sx + (pR0.sx - pL0.sx) * t);
          const py = Math.round(pL0.sy + (pR0.sy - pL0.sy) * t);
          g.fillStyle = '#0e1018';
          g.fillRect(px - (podW >> 1) - 1, py - 1, podW + 2, podH + 2);
          g.fillStyle = '#334155';
          g.fillRect(px - (podW >> 1), py, podW, podH);
          g.fillStyle = '#ef4444';
          g.fillRect(px - (lensR >> 1), py + Math.max(1, (podH - lensR) >> 1), lensR, lensR);
          lightPods.push({ px, py });
        }
        if (tod === 'night' || tod === 'sunset') {
          const glowAlpha = tod === 'night' ? 0.65 : 0.38;
          const glowR = Math.max(2, Math.round(podW * 0.9));
          nightGlowOps.push(() => {
            g.fillStyle = 'rgba(239, 68, 68, ' + glowAlpha + ')';
            for (let pIdx = 0; pIdx < lightPods.length; pIdx++) {
              const lp = lightPods[pIdx];
              g.fillRect(lp.px - (glowR >> 1), lp.py, glowR, glowR);
            }
            g.strokeStyle = tod === 'night' ? 'rgba(0, 229, 255, 0.55)' : 'rgba(0, 229, 255, 0.30)';
            g.lineWidth = Math.max(1, Math.round(beamW * 0.35));
            g.beginPath();
            g.moveTo(pL1.sx, pL1.sy);
            g.lineTo(pR1.sx, pR1.sy);
            g.stroke();
          });
        }
        g.restore();
      }
    }

    // 5. Batched 3-tone pixel puffs (smoke, wet rooster-tail spray, gravel dust)
    _drawBatchedParticles(g, cam);

    // 6. Time-of-day atmospheric grading + additive night prop glow
    g.setTransform(_base);
    if (tod === 'night') {
      g.fillStyle = 'rgba(6, 10, 24, 0.20)';
      g.fillRect(0, 0, cam.W, cam.H);
    } else if (tod === 'sunset') {
      const grad = g.createLinearGradient(0, 0, 0, cam.H);
      grad.addColorStop(0, 'rgba(249, 115, 22, 0.20)');
      grad.addColorStop(0.45, 'rgba(251, 146, 60, 0.08)');
      grad.addColorStop(1, 'rgba(49, 46, 129, 0.14)');
      g.fillStyle = grad;
      g.fillRect(0, 0, cam.W, cam.H);
    }
    if (nightGlowOps.length > 0) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < nightGlowOps.length; i++) nightGlowOps[i]();
      g.restore();
    }

    if (b && b.drawAtmosphere) b.drawAtmosphere(g, cam, paused);

    // 7. Close-zoom off-screen rival proximity arrows (Race awareness)
    _drawProximityArrows(g, cam, cars);
    g.restore();

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(_layer, 0, 0, cam.W, cam.H);
    ctx.restore();
  }

  // Expose public hooks + diagnostics for automated tests (test-sprite-stacks.mjs)
  window.sceneFollow = sceneFollow;
  window.sceneChaseV2 = sceneChaseV2;
  window.scenePaintV2 = scenePaintV2;
  window.sceneV2Stats = function () {
    let p0 = null;
    for (let i = 0; i < PARTICLE_CAP; i++) {
      const p = _particles[i];
      if (p.active) {
        p0 = { x: p.x, y: p.y, life: p.life };
        break;
      }
    }
    return {
      modeB: _modeBEnabled,
      tilesCached: _tileCache.size,
      tileHits: _tileHits,
      tileMisses: _tileMisses,
      propsPlaced: _sceneProps.length,
      floodlights: _floodlights.length,
      particles: _particleCount,
      skids: _skidCount,
      particle0: p0,
      camZoomMult: _camSpring.zoomMult,
      camTrauma: _camSpring.trauma,
    };
  };
  window.sceneSetModeB = function (on) {
    _modeBEnabled = !!on;
  };

  // Keep reference to legacy renderer
  if (typeof window !== 'undefined') {
    const b = _bridge();
    window._legacyScenePaint = b ? b.legacyPaint : null;
  }
})();
