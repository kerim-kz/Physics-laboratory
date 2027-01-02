// Идеал газдың молекула-кинетикалық моделі (3D): бөлшектер қабырғалармен серпімді соқтығысады.
// Қысым қабырғаларға берілген импульс бойынша «өлшенеді»: p = ΣΔ(mv)/(S·Δt); теория p = N m⟨vₓ²⟩/V = nkT.
// Бірліктер шартты: N = 100, T = 300 К, V = V₀ кезіндегі қысым 1-ге тең. Жылдамдық құраушыларының ауытқуы σ ∝ √T (2D нұсқадағыдай).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { gasSigma, gasPTheory, gasPRef } from '../physics.js';

export const meta = {
  title: 'Идеал газ: қысым және температура (МКТ моделі)',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.13, 0), r: 0.8, th: 0.35, ph: 1.2 },
  tip: 'Температураны не көлемді өзгерт: бөлшектердің қабырғаға соғылуы мен қысым қалай өзгереді? · поршеньді тышқанмен жылжытуға болады',
};
const H = 0.7, WIN = 4, SCALE = 0.3, NMAX = 400, Y0 = TABLE_Y + 0.04;
function gauss() { const u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'N', label: 'Бөлшектер саны N', min: 20, max: 400, step: 10, value: 100, digits: 0 },
    { type: 'range', key: 'T', label: 'Абсолют температура T', min: 100, max: 1000, step: 10, value: 300, unit: 'К', digits: 0 },
    { type: 'range', key: 'V', label: 'Көлем V (V₀ бірлігімен)', min: 0.3, max: 1, step: 0.05, value: 1, digits: 2 },
  ], changed);
  const S = { t: 0, t0: 0, imp: [], ps: [], T: 300 };
  lab.readouts([
    { key: 'pm', label: 'Өлшенген қысым p (шартты бірлік)', digits: 2 },
    { key: 'pt', label: 'Теориялық қысым p = nkT (шартты бірлік)', digits: 2 },
    { key: 'ratio', label: 'pV / (NT), N = 100, T = 300 К-ге қатысты', digits: 2 },
    { key: 'v', label: 'Орташа квадраттық жылдамдық (шартты бірлік)', digits: 3 },
  ], read);
  lab.charts();
  const ch = lab.chart({ title: 'Қысым p(t): өлшенген (4 с орташа) және теория', x: { label: 't, с', window: 30 }, y: { label: 'p, шартты', min: 0, minSpan: 1.5 }, series: [{ name: 'өлшенген', color: '#d2382b', width: 2 }, { name: 'теория nkT', color: '#8a94a0', dash: [5, 4], width: 1.5 }] });
  lab.note('Газ қысымы — молекулалардың ыдыс қабырғасына соғылуының нәтижесі: әр соқтығыста қабырғаға 2mvₓ импульс беріледі. Температура артса, молекулалар жылдамырақ қозғалып, жиірек әрі күштірек соғылады: p ∝ T. Көлем кішірейсе, концентрация n = N/V артады: p ∝ 1/V (Бойль — Мариотт заңы). Өлшенген қысым флуктуацияланады, себебі бөлшектер саны аз.');

  // ---------- ыдыс ----------
  const Hm = H * SCALE, xL = -0.15, glassM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
  const box = new THREE.Mesh(new THREE.BoxGeometry(SCALE, Hm, Hm), glassM); box.position.set(xL + SCALE / 2, Y0 + Hm / 2, 0); lab.add(box);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), new THREE.LineBasicMaterial({ color: 0x8aa0b0 })); edges.position.copy(box.position); lab.add(edges);
  const piston = new THREE.Mesh(new THREE.BoxGeometry(0.008, Hm * 0.98, Hm * 0.98), lab.MAT.metal('aluminum')); lab.add(piston);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.4, 12), lab.MAT.metal('chrome')); rod.rotation.z = Math.PI / 2; lab.add(rod);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), lab.MAT.plastic(0x2f3a44)); lab.add(knob);
  lab.tag(piston, 'Поршень', new THREE.Vector3(0, Hm / 2 + 0.02, 0));
  const heater = new THREE.Mesh(new THREE.BoxGeometry(SCALE + 0.02, 0.03, Hm + 0.02), new THREE.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.6, emissive: 0x000000 })); heater.position.set(xL + SCALE / 2, TABLE_Y + 0.015, 0); lab.add(heater);
  lab.tag(heater, 'Қыздырғыш / салқындатқыш', new THREE.Vector3(0, -0.01, Hm / 2 + 0.03));
  const lcd = lab.MAT.drawTexture(512, 160, (c, w, h, p = 1, T = 300) => { c.fillStyle = '#1a2a1e'; c.fillRect(0, 0, w, h); c.fillStyle = '#8dff9a'; c.font = '600 54px monospace'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(`p = ${p === null ? '…' : fmt(p, 2)}`, 20, h * 0.3); c.fillText(`T = ${fmt(T, 0)} К`, 20, h * 0.72); });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.03), lab.MAT.plastic(0x2c3136)); panel.position.set(xL - 0.13, TABLE_Y + 0.03, 0.05); panel.rotation.y = 0.4; lab.add(panel);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.044), new THREE.MeshBasicMaterial({ map: lcd.tex })); scr.position.set(0, 0.0, 0.0155); panel.add(scr);
  lab.tag(panel, 'Қысым датчигі және термометр', new THREE.Vector3(0, 0.05, 0));
  const pm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0035, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2f7fd1, roughness: 0.4 }), NMAX); pm.frustumCulled = false; lab.add(pm);
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  lab.draggable(knob, { normal: new THREE.Vector3(0, 1, 0), onDrag(p) { const V = Math.round(Math.min(1, Math.max(0.3, (p.x - 0.03 - xL) / SCALE)) * 20) / 20; if (V !== P.V) { lab.setP('V', V); P.V = V; changed('V'); } } });

  function init() {
    S.T = P.T; S.t = 0; S.t0 = 0; S.imp = []; S.ps = []; const sg = gasSigma(P.T);
    for (let i = 0; i < P.N; i++) S.ps.push({ x: Math.random() * P.V, y: Math.random() * H, z: Math.random() * H, vx: gauss() * sg, vy: gauss() * sg, vz: gauss() * sg });
    const v2 = S.ps.reduce((a, p) => a + p.vx * p.vx + p.vy * p.vy + p.vz * p.vz, 0) / S.ps.length, f = Math.sqrt((3 * sg * sg) / v2); // ⟨v²⟩ = 3σ² дәл болсын
    S.ps.forEach((p) => { p.vx *= f; p.vy *= f; p.vz *= f; });
    ch.clear();
  }
  function changed(k) {
    if (k === 'N') { init(); return; }
    if (k === 'T') { const f = Math.sqrt(P.T / S.T); S.ps.forEach((p) => { p.vx *= f; p.vy *= f; p.vz *= f; }); S.T = P.T; }
    if (k === 'V') S.ps.forEach((p) => { if (p.x > P.V) p.x = P.V * Math.random(); });
    S.imp = []; S.t0 = S.t;
  }
  lab.onStep((dt) => {
    const n = 2, h = dt / n; // 2D нұсқадағыдай 2 ішкі қадам
    for (let s = 0; s < n; s++) {
      let imp = 0; S.t += h;
      for (const p of S.ps) {
        p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h;
        if (p.x < 0) { p.x = -p.x; p.vx = -p.vx; imp += 2 * Math.abs(p.vx); }
        if (p.x > P.V) { p.x = 2 * P.V - p.x; p.vx = -p.vx; imp += 2 * Math.abs(p.vx); }
        if (p.y < 0) { p.y = -p.y; p.vy = -p.vy; imp += 2 * Math.abs(p.vy); }
        if (p.y > H) { p.y = 2 * H - p.y; p.vy = -p.vy; imp += 2 * Math.abs(p.vy); }
        if (p.z < 0) { p.z = -p.z; p.vz = -p.vz; imp += 2 * Math.abs(p.vz); }
        if (p.z > H) { p.z = 2 * H - p.z; p.vz = -p.vz; imp += 2 * Math.abs(p.vz); }
      }
      S.imp.push([S.t, imp]);
    }
    while (S.imp.length && S.imp[0][0] < S.t - WIN) S.imp.shift();
    const r = read(); if (r.pm !== null) ch.push(0, S.t, r.pm); ch.push(1, S.t, r.pt);
  });
  function read() {
    const span = Math.min(WIN, S.t - S.t0), total = S.imp.reduce((a, r) => a + r[1], 0), area = 2 * (2 * P.V * H + H * H);
    const pmv = span > 1 ? total / span / area / gasPRef(H) : null, v2 = S.ps.reduce((a, p) => a + p.vx * p.vx + p.vy * p.vy + p.vz * p.vz, 0) / S.ps.length;
    return { pm: pmv, pt: gasPTheory(P.N, P.T, P.V), ratio: pmv === null ? null : (pmv * P.V) / (((P.N / 100) * P.T) / 300), v: Math.sqrt(v2) };
  }
  let lastLcd = '';
  lab.onFrame(() => {
    const k = SCALE, sg = gasSigma(P.T);
    S.ps.forEach((p, i) => { dummy.position.set(xL + p.x * k, Y0 + p.y * k, -Hm / 2 + p.z * k); dummy.updateMatrix(); pm.setMatrixAt(i, dummy.matrix); const sp = Math.hypot(p.vx, p.vy, p.vz) / (sg * 1.732); pm.setColorAt(i, col.setHSL(0.62 - Math.min(0.62, sp * 0.3), 0.8, 0.5)); });
    pm.count = S.ps.length; pm.instanceMatrix.needsUpdate = true; if (pm.instanceColor) pm.instanceColor.needsUpdate = true;
    const px = xL + P.V * k; piston.position.set(px + 0.004, Y0 + Hm / 2, 0); rod.position.set(px + 0.2, Y0 + Hm / 2, 0); knob.position.set(px + 0.4, Y0 + Hm / 2, 0);
    const h = (P.T - 300) / 700; heater.material.emissive.setRGB(Math.max(0, h) * 0.8, Math.max(0, h) * 0.15, Math.max(0, -h) * 1.2);
    const r = read(), key = `${r.pm === null ? '' : r.pm.toFixed(2)}|${P.T}`; if (key !== lastLcd) { lastLcd = key; lcd.redraw(r.pm, P.T); }
  });
  lab.onReset(init);
  lab.view('Жақыннан', { target: new THREE.Vector3(0, Y0 + Hm / 2, 0), r: 0.45, th: 0.2, ph: 1.3 });
  init(); lab.play();
}
