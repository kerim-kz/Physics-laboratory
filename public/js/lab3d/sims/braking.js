// Тежелу жолы: жол макеті үстелде. Автокөлік v₀ жылдамдықпен келе жатқанда алдында кедергі пайда болады (бағдаршам қызыл):
// жүргізуші реакция уақытында (1 с) бірқалыпты жүреді, содан соң тұрақты үдеумен тежеледі. s = v₀tᵣ + v₀²/(2a).
// Тежелу үдеулері — 2D нұсқадағы мәндер (құрғақ асфальт 7, ылғал 4,5, қар 2, мұз 1 м/с²).
// Жолдағы белгілер (метр) дәл масштабпен; масштаб жолдың ұзындығына қарай өзгереді, автокөліктің өзі көрнекілік үшін масштабсыз.
// Уақыт нақты (баяулатылмаған).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { braking } from '../physics.js';

export const meta = {
  title: 'Тежелу жолы',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.02, 0.0), r: 1.55, th: 0.0, ph: 0.72 },
  tip: '«Бастау» — бағдаршам қызыл жанады, жүргізуші реакция уақытынан соң тежейді · жылдамдық пен жол бетін өзгертіп, тоқтау жолын салыстыр',
};
const Y = TABLE_Y, RL = 1.6, X0 = -0.76, TR = 1;
const ROAD = { dry: ['Құрғақ асфальт', 7.0, '#3b3f44', 0.85], wet: ['Ылғал асфальт', 4.5, '#2a2e33', 0.25], snow: ['Тапталған қар', 2.0, '#d9dee3', 0.9], ice: ['Мұз', 1.0, '#b9d4e6', 0.08] };

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'v', label: 'Бастапқы жылдамдық v₀', min: 20, max: 120, step: 10, value: 60, unit: 'км/сағ', digits: 0 },
    { type: 'select', key: 'road', label: 'Жол беті (тежелу үдеуі)', value: 'dry', options: Object.keys(ROAD).map((k) => [k, `${ROAD[k][0]} (a ≈ ${fmt(ROAD[k][1], 1)} м/с²)`]) },
    { type: 'check', key: 'react', label: 'Жүргізушінің реакция уақыты (1 с)', value: true },
  ], changed);
  lab.readouts([
    { key: 'v0', label: 'v₀', unit: 'м/с', digits: 1 },
    { key: 'v', label: 'Қазіргі жылдамдық', unit: 'км/сағ', digits: 0 },
    { key: 'x', label: 'Жүрген жолы', unit: 'м', digits: 1 },
    { key: 'sr', label: 'Реакция кезіндегі жол v₀·tᵣ', unit: 'м', digits: 1 },
    { key: 'sb', label: 'Тежелу жолы v₀²/(2a)', unit: 'м', digits: 1 },
    { key: 'st', label: 'Толық тоқтау жолы', unit: 'м', digits: 1 },
    { key: 'tb', label: 'Тежелу уақыты v₀/a', unit: 'с', digits: 2 },
  ], read);
  lab.charts();
  const ch1 = lab.chart({ title: 'Жылдамдықтың уақытқа тәуелділігі v(t)', x: { label: 't, с', min: 0, span: 4 }, y: { label: 'v, км/сағ', min: 0, max: 130 }, series: [{ name: 'Теория', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Қозғалыс', color: '#d4531a', width: 2.5 }] });
  const ch2 = lab.chart({ title: 'Тоқтау жолының жылдамдыққа тәуелділігі', x: { label: 'v₀, км/сағ', min: 0, max: 120 }, y: { label: 's, м', min: 0, minSpan: 100 }, series: [{ name: 'Құрғақ', color: '#3b3f44', width: 1.5 }, { name: 'Ылғал', color: '#1f6feb', width: 1.5 }, { name: 'Қар', color: '#8a94a0', width: 1.5 }, { name: 'Мұз', color: '#6a1b9a', width: 1.5 }, { name: 'Қазір', color: '#d4531a', dots: true }] });
  lab.note('Жылдамдық 2 есе артқанда тежелу жолы 4 есе ұзарады (s ∝ v₀²). Реакция уақытында автокөлік тежелмей жүреді — бұл жол жылдамдыққа тура пропорционал. Тайғақ жолда үйкеліс аз, сондықтан тежелу үдеуі кіші, тоқтау жолы ұзақ.');
  const calc = () => { const v0 = P.v / 3.6, a = ROAD[P.road][1], tr = P.react ? TR : 0; return { v0, a, tr, ...braking({ v0, a, tr }) }; };

  // ---------- жол макеті ----------
  const bed = new THREE.Mesh(new THREE.BoxGeometry(RL + 0.06, 0.012, 0.3), lab.MAT.painted(0x5f7f4a, 0.9)); bed.position.set(0, Y + 0.006, 0); lab.add(bed);
  let scale = 100; // 1 : scale
  const roadT = lab.MAT.drawTexture(4096, 256, (c, w, h, sc, col) => {
    c.fillStyle = col; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(0, 10, w, 6); c.fillRect(0, h - 16, w, 6);
    for (let x = 0; x < w; x += 90) c.fillRect(x, h / 2 - 3, 50, 6);
    const ppm = w / (RL * sc), step = sc <= 100 ? 10 : sc <= 200 ? 20 : 50; // пиксель / м (нақты)
    c.fillStyle = '#ffd84a'; c.font = '700 34px "IBM Plex Mono", monospace'; c.textAlign = 'center';
    const off = ((X0 + RL / 2) / RL) * w; // 0 м белгісі — автокөліктің бастапқы нүктесі
    for (let m = 0; off + m * ppm < w - 10; m += step) { const x = off + m * ppm; c.fillRect(x - 2, 18, 4, 30); c.fillText(`${m}`, x, 80); }
  });
  const roadM = new THREE.MeshStandardMaterial({ map: roadT.tex, roughness: 0.85 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(RL, 0.16), roadM); road.rotation.x = -Math.PI / 2; road.position.set(0, Y + 0.0125, 0); lab.add(road);
  const scaleTag = lab.tag(bed, '', new THREE.Vector3(-RL / 2 + 0.12, 0.03, 0.1));
  // бағдаршам (кедергі белгісі) жолдың басында
  const tl = new THREE.Group(); tl.position.set(X0 + 0.02, Y + 0.012, -0.105); lab.add(tl);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.07, 10), lab.MAT.painted(0x333333, 0.5)); pole.position.y = 0.035; tl.add(pole);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.01), lab.MAT.painted(0x222222, 0.5)); box.position.y = 0.08; tl.add(box);
  const redM = new THREE.MeshStandardMaterial({ color: 0x441111, emissive: 0xff2010, emissiveIntensity: 0 }), grnM = new THREE.MeshStandardMaterial({ color: 0x114411, emissive: 0x20ff40, emissiveIntensity: 1.5 });
  const lr = new THREE.Mesh(new THREE.SphereGeometry(0.004, 12, 8), redM); lr.position.set(0, 0.088, 0.006); tl.add(lr);
  const lg = new THREE.Mesh(new THREE.SphereGeometry(0.004, 12, 8), grnM); lg.position.set(0, 0.072, 0.006); tl.add(lg);
  // автокөлік
  const car = new THREE.Group(); car.scale.setScalar(1.6); lab.add(car); // автокөлік көрнекілік үшін үлкейтілген
  const paint = lab.MAT.painted(0xc62828, 0.3);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.011, 0.019), paint); body.position.y = 0.0095; car.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.009, 0.017), paint); cab.position.set(-0.003, 0.019, 0); car.add(cab);
  const glassM = new THREE.MeshStandardMaterial({ color: 0x1b2a36, roughness: 0.1, metalness: 0.4 });
  const ws = new THREE.Mesh(new THREE.BoxGeometry(0.0245, 0.007, 0.0175), glassM); ws.position.set(-0.003, 0.0195, 0); ws.scale.set(1.001, 0.8, 1.001); car.add(ws);
  const wheels = [];
  for (const x of [-0.014, 0.014]) for (const z of [-0.0095, 0.0095]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 16), lab.MAT.rubber()); w.rotation.x = Math.PI / 2; w.position.set(x, 0.0055, z); car.add(w); wheels.push(w); }
  const brakeM = new THREE.MeshStandardMaterial({ color: 0x551010, emissive: 0xff1a0a, emissiveIntensity: 0 });
  for (const z of [-0.007, 0.007]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.001, 0.003, 0.004), brakeM); b.position.set(-0.0226, 0.012, z); car.add(b); }
  const carTag = lab.tag(car, '', new THREE.Vector3(0, 0.04, 0));
  // белгілер: тежелудің басталған және тоқтаған жері
  const cone = (c) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.005, 0.016, 16), lab.MAT.painted(c, 0.5)); m.position.y = Y + 0.0205; m.visible = false; lab.add(m); return m; };
  const mB = cone(0xffb300), mS = cone(0xd32f2f);
  const tagB = lab.tag(mB, 'тежеу басталды', new THREE.Vector3(0, 0.025, 0.05)), tagS = lab.tag(mS, 'тоқтады', new THREE.Vector3(0, 0.025, 0.05));
  tagB.hidden = tagS.hidden = true;
  // тежелу іздері
  const skidM = new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.35, depthWrite: false });
  const skids = [0.035 - 0.015, 0.035 + 0.015].map((z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.003), skidM); m.rotation.x = -Math.PI / 2; m.position.set(0, Y + 0.0128, z); m.visible = false; lab.add(m); return m; });

  // ---------- күй ----------
  const S = { t: 0, x: 0, v: 0, done: false, hist: [], xb: null };
  const mx = (m) => X0 + m / scale; // нақты метр → модельдегі x
  function init() {
    const c = calc(); Object.assign(S, { t: 0, x: 0, v: c.v0, done: false, hist: [[0, P.v]], xb: null });
    scale = [100, 200, 400].find((k) => c.s / k < RL * 0.93) || 400;
    roadT.redraw(scale, ROAD[P.road][2]); roadM.roughness = ROAD[P.road][3]; roadM.metalness = P.road === 'ice' ? 0.15 : 0;
    scaleTag.set(`Жол белгілері масштабы 1:${scale} (сандар — метр)`);
    mB.visible = mS.visible = false; tagB.hidden = tagS.hidden = true; skids.forEach((s) => (s.visible = false));
    redM.emissiveIntensity = 0; grnM.emissiveIntensity = 1.5; ch1.set(1, S.hist); theory(); draw();
  }
  lab.onStep((dt) => {
    if (S.done) init();
    const c = calc(); redM.emissiveIntensity = 2; grnM.emissiveIntensity = 0;
    const n = 8;
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      if (S.t >= c.tr) { if (S.xb === null) S.xb = S.x; S.v = Math.max(0, S.v - c.a * h); }
      S.x += S.v * h; S.t += h;
      if (S.v <= 0) break;
    }
    S.hist.push([S.t, S.v * 3.6]); ch1.set(1, S.hist);
    if (S.v <= 0) { S.done = true; S.x = c.s; lab.pause(); }
    draw();
  });
  function draw() {
    const x = mx(S.x); car.position.set(x + 0.036, Y + 0.0125, 0.035);
    wheels.forEach((w) => (w.rotation.y = 0));
    const braking_ = S.xb !== null && !S.done ? 1 : S.done ? 0.5 : 0; brakeM.emissiveIntensity = braking_ ? 2.5 * braking_ : 0;
    carTag.set(`${fmt(S.v * 3.6, 0)} км/сағ`);
    if (S.xb !== null) {
      mB.visible = true; tagB.hidden = false; mB.position.x = mx(S.xb) + 0.036; mB.position.z = -0.06;
      const len = (S.x - S.xb) / scale; skids.forEach((s) => { s.visible = P.road !== 'snow' && len > 0.001; s.scale.x = Math.max(0.001, len); s.position.x = mx(S.xb) + len / 2 + 0.036; });
    }
    if (S.done) { mS.visible = true; tagS.hidden = false; mS.position.x = x + 0.036; mS.position.z = -0.06; }
  }
  function theory() {
    const c = calc(), th = []; for (let i = 0; i <= 80; i++) { const t = ((c.tr + c.tb) * i) / 80; th.push([t, (t < c.tr ? c.v0 : Math.max(0, c.v0 - c.a * (t - c.tr))) * 3.6]); } ch1.set(0, th);
    Object.keys(ROAD).forEach((k, i) => { const a = []; for (let v = 0; v <= 120; v += 5) a.push([v, braking({ v0: v / 3.6, a: ROAD[k][1], tr: c.tr }).s]); ch2.set(i, a); });
    ch2.set(4, [[P.v, c.s]]);
  }
  function changed() { lab.pause(); init(); }
  lab.onReset(() => init());
  function read() { const c = calc(); return { v0: c.v0, v: S.v * 3.6, x: S.x, sr: c.sr, sb: c.sb, st: c.s, tb: c.tb }; }
  lab.view('Автокөлік', { target: () => car.position.clone().add(new THREE.Vector3(0.05, 0, 0)), r: 0.3, th: -0.6, ph: 1.15 });
  init();
}
