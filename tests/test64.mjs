// Pixel-art car and engine: drawn from the build, not decoration.
//
// WHY THIS EXISTS. Build 106 adds pictures of the car (VEHICLE tab, garage cards, the track map) and of
// the engine (ENGINE tab, garage cards). They are drawn from the parts you chose, so the checks are
// that every combination draws without throwing, that the picture actually changes when a part does
// (a wing appears, bigger wheels are bigger, a mid-engined car carries its engine behind the cabin),
// and that a saved build gets its own thumbnail even from an old record missing fields.
import { chromium } from './pw.mjs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const repo = fileURLToPath(new URL('..', import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.goto(pathToFileURL(path.join(repo, 'index.html')).href, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
const fails = [];

// ---- 1. every chassis x drive x aero draws, and the sprite responds to its parts ----
const car = await page.evaluate(() => {
  const out = { drawn: 0, blank: [], thrown: [] };
  const lit = b => b.c.filter(Boolean).length;
  const base = Object.assign({}, DEFAULT_VEHICLE);
  for (const chassis of Object.keys(CHASSIS))
    for (const drive of ['fwd', 'rwd', 'awd'])
      for (const aeroFront of ['none', 'splitter', 'wing'])
        for (const aeroRear of ['none', 'lip', 'wing'])
          for (const aeroFloor of ['none', 'undertray', 'diffuser']) {
            const b = new PixBuf(CAR_GW, CAR_GH);
            try { drawCarSprite(b, Object.assign({}, base, { chassis, drive, aeroFront, aeroRear, aeroFloor }), DEFAULT_ENGINE, 0); }
            catch (e) { out.thrown.push(chassis + ' ' + e.message); continue; }
            out.drawn++; if (lit(b) < 400) out.blank.push(chassis);
          }
  // a rear wing puts pixels above the deck that were not there before
  const draw = o => { const b = new PixBuf(CAR_GW, CAR_GH); drawCarSprite(b, Object.assign({}, base, { chassis: 'coupe' }, o), DEFAULT_ENGINE, 0); return b; };
  const rowsUsed = b => { let top = CAR_GH; for (let y = 0; y < CAR_GH; y++) for (let x = 0; x < CAR_GW * 0.3; x++) if (b.get(x, y)) { top = Math.min(top, y); } return top; };
  out.wingTop = rowsUsed(draw({ aeroRear: 'wing' })); out.plainTop = rowsUsed(draw({ aeroRear: 'none' }));
  // bigger wheels: the tyre's dark disc grows
  const tyre = b => b.c.filter(c => c === '#1c1c26').length + b.c.filter(c => c === '#9a9aaa' || c === '#6a6a7a').length;
  out.wheel15 = tyre(draw({ wheelDia: 15, tireAspect: 55 })); out.wheel20 = tyre(draw({ wheelDia: 20, tireAspect: 55 }));
  // the engine marker: in front of the cabin on a coupe, behind it on a mid-engine super
  const marker = b => { for (let x = 0; x < CAR_GW; x++) for (let y = 0; y < CAR_GH; y++) if (b.get(x, y) === '#00ff88' && b.get(x + 1, y) === '#00ff88' && b.get(x + 2, y) === '#00ff88') return x; return -1; };
  const geo = c => carGeometry(Object.assign({}, base, { chassis: c }));
  out.coupeEng = marker(draw({ chassis: 'coupe' })); out.coupeMid = (geo('coupe').xr + geo('coupe').xf) / 2;
  out.superEng = marker(draw({ chassis: 'super' })); out.superMid = (geo('super').xr + geo('super').xf) / 2;
  out.kei = geo('kei').lenPx; out.pickup = geo('pickup').lenPx;
  const p911 = VEHICLE_PRESETS.find(p => p.body && p.body.engPos === 'rear');
  out.enginePlace911 = p911 ? enginePlace({ chassis: p911.chassis, body: p911.body }) : 'none';
  return out;
});
console.log(`== car: ${car.drawn} combinations drawn · wing reaches row ${car.wingTop} vs ${car.plainTop} without · ` +
  `wheel pixels 15" ${car.wheel15} / 20" ${car.wheel20} · engine at x ${car.coupeEng} (coupe, mid ${car.coupeMid.toFixed(0)}), ` +
  `${car.superEng} (super, mid ${car.superMid.toFixed(0)}) · kei ${car.kei.toFixed(0)} px long, pickup ${car.pickup.toFixed(0)} ==`);
if (car.thrown.length) fails.push('car sprite threw: ' + car.thrown.slice(0, 3).join('; '));
if (car.blank.length) fails.push('car sprite nearly empty for: ' + [...new Set(car.blank)].join(', '));
if (car.drawn !== 14 * 3 * 27) fails.push(`expected ${14 * 3 * 27} car combinations, drew ${car.drawn}`);
if (!(car.wingTop < car.plainTop - 2)) fails.push('a rear wing does not show above the deck');
if (!(car.wheel20 > car.wheel15)) fails.push('20" wheels are not drawn bigger than 15" ones');
if (!(car.coupeEng > car.coupeMid)) fails.push('a front-engined coupe does not show its engine in front of the cabin');
if (!(car.superEng >= 0 && car.superEng < car.superMid)) fails.push('a mid-engined super does not show its engine behind the cabin');
if (!(car.pickup > car.kei * 1.3)) fails.push('a pickup is not drawn longer than a kei car');
if (car.enginePlace911 !== 'rear') fails.push(`a rear-engined real car reads as ${car.enginePlace911}-engined, not rear`);

// ---- 2. every engine type x layout x count x induction draws; parts change the picture ----
const eng = await page.evaluate(() => {
  const out = { drawn: 0, thrown: [], blank: [] };
  const sig = b => b.c.join(',');
  const cases = [];
  for (const type of ['petrol4', 'diesel', 'twostroke', 'rotary'])
    for (const layout of type === 'rotary' ? ['rotary'] : ['inline', 'v', 'boxer'])
      for (const cylinders of type === 'rotary' ? [1, 2, 3, 4] : [1, 2, 3, 4, 6, 8, 12])
        for (const intake of ['na', 'turbo', 'supercharger'])
          for (const intakeSys of ['carb4', 'sidedraft', 'itb', 'efi'])
            cases.push({ type, layout, cylinders, intake, intakeSys });
  for (const c of cases) {
    const b = new PixBuf(ENG_GW, ENG_GH);
    try { drawEngineSprite(b, Object.assign({}, DEFAULT_ENGINE, c, { scType: ['roots', 'screw', 'centrifugal'][out.drawn % 3], turboConfig: ['single', 'twin', 'sequential', 'compound'][out.drawn % 4] }), 0.3); }
    catch (e) { out.thrown.push(JSON.stringify(c) + ' ' + e.message); continue; }
    out.drawn++; if (b.c.filter(Boolean).length < 300) out.blank.push(JSON.stringify(c));
  }
  const draw = o => { const b = new PixBuf(ENG_GW, ENG_GH); drawEngineSprite(b, Object.assign({}, DEFAULT_ENGINE, o), 0); return b; };
  out.turboDiffers = sig(draw({ intake: 'na' })) !== sig(draw({ intake: 'turbo', boost_bar: 1 }));
  out.layoutDiffers = sig(draw({ layout: 'inline', cylinders: 6 })) !== sig(draw({ layout: 'v', cylinders: 6 }));
  // Build 433 replaced the flat single-colour 150x78 block with a cel-shaded 280x156 3D-to-8-bit sprite,
  // so measure the drawn engine's horizontal span instead of one flat hex at row 55.
  const width = b => { let lo = ENG_GW, hi = 0; for (let y = 0; y < ENG_GH; y++) for (let x = 0; x < ENG_GW; x++) if (b.c[y * ENG_GW + x]) { if (x < lo) lo = x; if (x > hi) hi = x; } return hi - lo; };
  out.i4 = width(draw({ layout: 'inline', cylinders: 4, intake: 'na' })); out.i6 = width(draw({ layout: 'inline', cylinders: 6, intake: 'na' }));
  return out;
});
console.log(`== engine: ${eng.drawn} combinations drawn · turbo changes the picture: ${eng.turboDiffers} · V vs inline: ${eng.layoutDiffers} · block ${eng.i4} px (I4) vs ${eng.i6} px (I6) ==`);
if (eng.thrown.length) fails.push('engine sprite threw: ' + eng.thrown.slice(0, 3).join('; '));
if (eng.blank.length) fails.push('engine sprite nearly empty for: ' + eng.blank.slice(0, 3).join('; '));
if (!eng.turboDiffers) fails.push('adding a turbo does not change the engine picture');
if (!eng.layoutDiffers) fails.push('a V6 is drawn the same as an inline six');
if (!(eng.i6 > eng.i4)) fails.push('an inline six is not drawn longer than an inline four');

// ---- 3. the previews on their tabs are drawn, and follow the form ----
const lit = sel => page.evaluate(s => {
  const c = document.querySelector(s); if (!c || !c.width) return 0;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 200) n++;
  return n;
}, sel);
await page.evaluate(() => document.getElementById('tabVehicle').click()); await page.waitForTimeout(300);
const carGone = await page.evaluate(() => !document.getElementById('carPreview') && !document.getElementById('vhBuildCap'));
await page.evaluate(() => document.getElementById('tabDesign').click()); await page.waitForTimeout(300);
const engLit = await lit('#enginePreview');
// since build 239 the intake is on the AIR & BOOST card, which the menu opens
await page.click('#icdRb-air'); await page.waitForTimeout(150);
await page.selectOption('#edIntake', 'na'); await page.waitForTimeout(150);
const engA = await page.evaluate(() => { previewT = 0; renderEnginePreview(); return document.getElementById('enginePreview').toDataURL(); });
await page.selectOption('#edIntake', 'turbo'); await page.waitForTimeout(150);
const engB = await page.evaluate(() => { previewT = 0; renderEnginePreview(); return document.getElementById('enginePreview').toDataURL(); });
console.log(`== previews: drawn car on the VEHICLE tab ${carGone ? 'gone' : 'still there'}, engine ${engLit} · turbo changes the engine: ${engA !== engB} ==`);
if (!carGone) fails.push('the VEHICLE tab still has the drawn car');
if (engLit < 500) fails.push('the ENGINE tab engine preview is blank');
if (engA === engB) fails.push('choosing a turbo did not change the engine preview');

// ---- 4. garage thumbnails, including an old record without the newer fields ----
const thumbs = await page.evaluate(() => {
  const old = { id: 'legacy1', name: 'Old car', date: '2025-01-01', kind: 'car',
    build: { engine: { type: 'petrol4', cylinders: 4, bore_mm: 86, stroke_mm: 86, layout: 'inline', intake: 'na' }, vehicle: { chassis: 'hatch' } }, stats: {} };
  const eng = { id: 'legacy2', name: 'Old engine', date: '2025-01-01', kind: 'engine', build: { engine: { cylinders: 8, layout: 'v' } }, stats: {} };
  garage.push(old, eng); renderGarage(); setTab('garage');
  // since build 222 a car's card shows its class's picture (test133); an engine's is still drawn
  const card = n => [...document.querySelectorAll('#garagePanel .garage-item')].find(c => c.textContent.includes(n));
  const car = card('Old car').querySelector('.garage-thumb'), engT = card('Old engine').querySelector('.garage-thumb');
  const imgs = [car, engT].filter(Boolean);
  return { n: imgs.length, ok: /generic-hot-hatch\.webp$/.test(car.getAttribute('src')) && /^data:image\/png/.test(engT.src) && engT.src.length > 500 };
});
console.log(`== garage: ${thumbs.n} thumbnails, the car its class picture and the engine drawn: ${thumbs.ok} ==`);
if (thumbs.n < 2 || !thumbs.ok) fails.push('saved cars and engines do not all get a thumbnail');

// ---- 5. the car on the track view is drawn, in its own livery ----
// Build 273 replaced the top-down map (topCarSprite) with the chase view, which paints the car inside a closure
// (track-scene.js drawCar) with col = carLivery(vehicle). So the livery is swapped for a colour nothing else uses,
// and the check is that the track view filled with it.
await page.evaluate(() => {
  window.__fills = new Set(); const P = CanvasRenderingContext2D.prototype, d = Object.getOwnPropertyDescriptor(P, 'fillStyle');
  Object.defineProperty(P, 'fillStyle', { get() { return d.get.call(this); }, set(v) { if (typeof v === 'string') window.__fills.add(v.toLowerCase()); d.set.call(this, v); }, configurable: true });
  window.carLivery = () => '#123457';
});
// build 436: the TRACK tab opens on its setup screen; the lap and its view come on GO
await page.evaluate(() => { document.getElementById('tabTrack').click(); document.getElementById('btnTrackStart').click(); }); await page.waitForTimeout(800);
const onMap = await page.evaluate(() => ({ drawn: window.__fills.has('#123457') }));
console.log(`== track: car drawn in its livery ${onMap.drawn} ==`);
if (!onMap.drawn) fails.push('the track view never drew the car');

if (errors.length) fails.push(...errors);
console.log(fails.length ? '\nFAIL:\n  ' + fails.join('\n  ') : '\nPASS');
await browser.close();
process.exit(fails.length ? 1 : 0);
