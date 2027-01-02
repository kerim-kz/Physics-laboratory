// Аспан сферасының моделі (армиллярлық сфера тәрізді оқу құралы): бақылаушы центрде, көкжиек жазықтығы, меридиан,
// әлем осі мен әлем полюсі, аспан экваторы, шырақтың тәуліктік параллелі. Көкжиектік (h, A) және экваторлық (δ, t) координаталар доғалармен.
// Бағыттар: +x — оңтүстік, +z — шығыс, +y — зенит. Рефракция мен Жердің орбита бойымен қозғалысы ескерілмейді; 1 сағ = 1 с.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { horizonCoords, upperCulmination } from '../physics.js';

export const meta = {
  title: 'Аспан сферасы: көкжиектік және экваторлық координаталар',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.3, 0.0), r: 1.05, th: 0.35, ph: 1.2 },
  tip: '«Бастау» — Жер айналғандықтан шырақ тәуліктік параллель бойымен қозғалады · ендікті өзгертіп, әлем полюсінің биіктігі φ-ге тең екенін тексер',
};
const Y = TABLE_Y, RS = 0.24, C = new THREE.Vector3(0, Y + 0.33, 0), DEG = Math.PI / 180;
const STARS = { custom: ['Өз шырағым', null], vega: ['Вега (δ = +38,8°)', 38.8], sirius: ['Сириус (δ = −16,7°)', -16.7], polaris: ['Темірқазық (δ = +89,3°)', 89.3], dubhe: ['Дубхе, Жетіқарақшы (δ = +61,8°)', 61.8], sun_s: ['Күн, жазғы күн тоқырауы (δ = +23,4°)', 23.4], sun_e: ['Күн, күн мен түннің теңелуі (δ = 0°)', 0], sun_w: ['Күн, қысқы күн тоқырауы (δ = −23,4°)', -23.4] };
const PLACES = { p90: ['Солтүстік полюс (90°)', 90], p55: ['Петропавл (54,9°)', 54.9], p51: ['Астана (51,2°)', 51.2], p43: ['Алматы (43,2°)', 43.2], p0: ['Экватор (0°)', 0] };

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'place', label: 'Бақылау орны (ендік φ)', value: 'p51', options: Object.keys(PLACES).map((k) => [k, PLACES[k][0]]) },
    { type: 'select', key: 'star', label: 'Шырақ', value: 'vega', options: Object.keys(STARS).map((k) => [k, STARS[k][0]]) },
    { type: 'range', key: 'dec', label: 'Өз шырағымның ауытқуы δ', min: -80, max: 85, step: 5, value: 20, unit: '°', digits: 0, when: (p) => p.star === 'custom' },
    { type: 'range', key: 't0', label: 'Сағаттық бұрыш t (меридианнан батысқа)', min: 0, max: 345, step: 15, value: 45, unit: '°', digits: 0 },
    { type: 'select', key: 'sys', label: 'Координаталар жүйесі', value: 'hor', options: [['hor', 'Көкжиектік: биіктік h, азимут A'], ['eq', 'Экваторлық: ауытқу δ, сағаттық бұрыш t'], ['both', 'Екеуі де']] },
  ], changed);
  const phi = () => PLACES[P.place][1], dec = () => (P.star === 'custom' ? P.dec : STARS[P.star][1]);
  const S = { t: 45 };
  lab.readouts([
    { key: 'h', label: 'Биіктік h', unit: '°', digits: 1 },
    { key: 'A', label: 'Азимут A (оңтүстіктен батысқа)', unit: '°', digits: 1 },
    { key: 'd', label: 'Ауытқу δ', unit: '°', digits: 1 },
    { key: 't', label: 'Сағаттық бұрыш t', unit: '°', digits: 0 },
    { key: 'tt', label: 'Сағаттық бұрыш (уақытпен)', unit: 'сағ', digits: 1 },
    { key: 'hc', label: 'Жоғарғы кульминациядағы биіктік', unit: '°', digits: 1 },
    { key: 'kind', label: 'Шырақ' },
  ], () => {
    const q = horizonCoords(phi(), dec(), S.t), f = phi(), d = dec();
    return { h: q.h, A: q.A, d, t: S.t, tt: S.t / 15, hc: upperCulmination(f, d), kind: d > 90 - f ? 'батпайтын' : d < -(90 - f) ? 'шықпайтын' : 'шығатын және бататын' };
  });
  lab.charts();
  const ch1 = lab.chart({ title: 'Тәулік ішіндегі биіктік h(t)', x: { label: 't, сағ', min: 0, max: 24 }, y: { label: 'h, °', min: -90, max: 90 }, series: [{ name: 'h(t)', color: '#1f6feb', width: 2 }, { name: 'Көкжиек', color: '#2e7d32', dash: [6, 4], width: 1.5 }, { name: 'Шырақ', color: '#d2382b', dots: true, width: 0 }] });
  const ch2 = lab.chart({ title: 'Тәулік ішіндегі азимут A(t)', x: { label: 't, сағ', min: 0, max: 24 }, y: { label: 'A, °', min: 0, max: 360 }, series: [{ name: 'A(t)', color: '#d4531a', width: 2, dots: true }, { name: 'Шырақ', color: '#d2382b', dots: true, width: 0 }] });
  lab.note('Әлем полюсінің көкжиектен биіктігі бақылау орнының географиялық ендігіне тең: h_P = φ. Шырақтар әлем осін айнала тәулігіне бір рет айналады (Жердің айналуының көрінісі). Жоғарғы кульминацияда (меридианда, оңтүстікте) биіктік h = 90° − φ + δ. δ > 90° − φ шырақтар батпайды, δ < −(90° − φ) шырақтар шықпайды.');

  // ---------- тұғыр, көкжиек, сфера ----------
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.03, 48), lab.MAT.wood({ tone: [120, 80, 50] })); base.position.set(0, Y + 0.015, 0); lab.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, C.y - RS - Y - 0.02, 20), lab.MAT.metal('brass')); stem.position.set(0, (Y + 0.03 + C.y - RS) / 2, 0); lab.add(stem);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(RS, 48, 32), new THREE.MeshPhysicalMaterial({ color: 0x9ec9ff, transparent: true, opacity: 0.08, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide })); shell.position.copy(C); lab.add(shell);
  const horizonT = lab.MAT.drawTexture(512, 512, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(120,170,110,0.55)'); g.addColorStop(1, 'rgba(70,120,70,0.55)'); c.fillStyle = g; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2; for (let a = 0; a < 360; a += 15) { const r = a % 90 === 0 ? 0 : w * 0.42; c.beginPath(); c.moveTo(w / 2 + r * Math.cos(a * DEG), h / 2 + r * Math.sin(a * DEG)); c.lineTo(w / 2 + (w / 2) * Math.cos(a * DEG), h / 2 + (w / 2) * Math.sin(a * DEG)); c.stroke(); } });
  const horizon = new THREE.Mesh(new THREE.CircleGeometry(RS, 64), new THREE.MeshStandardMaterial({ map: horizonT.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.8 })); horizon.rotation.x = -Math.PI / 2; horizon.position.copy(C); lab.add(horizon);
  const ring = (R, col, r = 0.0018) => new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, 128), lab.MAT.painted(col, 0.4));
  const hRing = ring(RS, 0x2e7d32, 0.003); hRing.rotation.x = Math.PI / 2; hRing.position.copy(C); lab.add(hRing);
  const mRing = ring(RS, 0x8a94a0, 0.0025); mRing.position.copy(C); lab.add(mRing); // меридиан (x-y жазықтығы)
  lab.tag(mRing, 'Меридиан', new THREE.Vector3(0.0, RS + 0.02, 0.0)).obj = { getWorldPosition: (v) => v.copy(C).add(new THREE.Vector3(-RS * 0.5, RS * 0.87, 0)) };
  const card = [['О (оңтүстік)', 1, 0], ['С (солтүстік)', -1, 0], ['Ш (шығыс)', 0, 1], ['Б (батыс)', 0, -1]];
  for (const [t, x, z] of card) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.005, 12, 8), lab.MAT.painted(0x2e7d32, 0.4)); m.position.set(C.x + x * RS, C.y, C.z + z * RS); lab.add(m); lab.tag(m, t, new THREE.Vector3(x * 0.03, -0.015, z * 0.03)); }
  const zen = new THREE.Mesh(new THREE.SphereGeometry(0.005, 12, 8), lab.MAT.painted(0x333333, 0.4)); zen.position.set(C.x, C.y + RS, C.z); lab.add(zen); lab.tag(zen, 'Z (зенит)', new THREE.Vector3(0, 0.025, 0));
  // бақылаушы
  const man = new THREE.Group(); man.position.copy(C); lab.add(man);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.022, 12), lab.MAT.painted(0x1f6feb, 0.5)); body.position.y = 0.011; man.add(body);
  const headM = new THREE.Mesh(new THREE.SphereGeometry(0.005, 12, 10), lab.MAT.painted(0xe0b890, 0.6)); headM.position.y = 0.027; man.add(headM);
  // әлем осі, полюс, экватор
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 2 * RS + 0.06, 12), lab.MAT.metal('steel')); axis.position.copy(C); lab.add(axis);
  const pole = new THREE.Mesh(new THREE.SphereGeometry(0.007, 14, 10), lab.MAT.painted(0x7a4fd0, 0.4)); lab.add(pole);
  const poleTag = lab.tag(pole, '', new THREE.Vector3(-0.02, 0.02, 0));
  const eqRing = ring(RS, 0xd4a017, 0.0025); lab.add(eqRing);
  const eqTag = lab.tag(eqRing, 'Аспан экваторы', new THREE.Vector3(0, 0, 0));
  // шырақ және оның тәуліктік параллелі
  const star = new THREE.Mesh(new THREE.SphereGeometry(0.011, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe08a, emissiveIntensity: 1.6 })); lab.add(star);
  const starTag = lab.tag(star, '', new THREE.Vector3(0, 0.03, 0));
  const parUp = new THREE.Mesh(new THREE.BufferGeometry(), lab.MAT.painted(0xd2382b, 0.4)); lab.add(parUp);
  const parDn = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0xd2382b, dashSize: 0.008, gapSize: 0.006 })); lab.add(parDn);
  // координата доғалары
  const arcs = {}; for (const [k, col] of [['h', 0x1f6feb], ['A', 0x1f6feb], ['d', 0xd4531a], ['t', 0xd4531a], ['hc', 0xf0a040]]) { arcs[k] = new THREE.Mesh(new THREE.BufferGeometry(), lab.MAT.painted(col, 0.4)); lab.add(arcs[k]); }
  const tagH = lab.tag(star, '', new THREE.Vector3(0, 0, 0)), tagA = lab.tag(star, '', new THREE.Vector3(0, 0, 0)), tagD = lab.tag(star, '', new THREE.Vector3(0, 0, 0)), tagT = lab.tag(star, '', new THREE.Vector3(0, 0, 0));
  const at = (v) => ({ getWorldPosition: (w) => w.copy(v) });

  // ---------- геометрия ----------
  const vecs = () => { const f = phi() * DEG; return { Pv: new THREE.Vector3(-Math.cos(f), Math.sin(f), 0), Mq: new THREE.Vector3(Math.sin(f), Math.cos(f), 0), E: new THREE.Vector3(0, 0, 1) }; };
  function starVec(t, d = dec()) { const { Pv, Mq, E } = vecs(), dd = d * DEG, tt = t * DEG; return Pv.clone().multiplyScalar(Math.sin(dd)).addScaledVector(Mq, Math.cos(dd) * Math.cos(tt)).addScaledVector(E, -Math.cos(dd) * Math.sin(tt)); }
  const W = (v, R = RS) => C.clone().addScaledVector(v, R);
  function tubeOf(mesh, pts, r = 0.0022) { mesh.geometry.dispose(); mesh.geometry = pts.length > 1 ? new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, pts.length * 2), r, 6, false) : new THREE.BufferGeometry(); }
  function slerpPts(a, b, n = 40, R = RS * 1.004) { const out = [], ang = a.angleTo(b); if (ang < 1e-4) return [W(a, R)]; const ax = a.clone().cross(b).normalize(); for (let i = 0; i <= n; i++) out.push(W(a.clone().applyAxisAngle(ax, (ang * i) / n), R)); return out; }
  function sphere() {
    const { Pv } = vecs(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), Pv);
    axis.quaternion.copy(q); pole.position.copy(W(Pv)); poleTag.set(`P — әлем полюсі (h = φ = ${fmt(phi(), 1)}°)`);
    eqRing.position.copy(C); eqRing.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), Pv));
    eqTag.obj = at(W(starVec(-60, 0), RS * 1.02));
    // параллель: көкжиектен жоғары — тұтас түтік, төмен — үзік сызық
    const seg = []; // көкжиектен жоғары бөлік бір үзілмес доға болуы үшін t = 0 (жоғарғы кульминация) маңынан бастаймыз
    for (let i = -120; i <= 120; i++) { const v = starVec((i / 240) * 360); if (v.y >= -1e-9) seg.push(W(v, RS * 1.003)); }
    tubeOf(parUp, seg.length === 241 ? seg.concat([seg[0]]) : seg, 0.0017);
    const dpts = []; for (let i = 0; i <= 240; i++) { const v = starVec((i / 240) * 360); dpts.push(v.y < 0 ? W(v, RS * 1.003) : null); }
    const flat = dpts.filter(Boolean); parDn.geometry.dispose(); parDn.geometry = new THREE.BufferGeometry().setFromPoints(flat.length ? flat : [C, C]); parDn.computeLineDistances(); parDn.visible = flat.length > 1;
    // графиктер
    const hs = [], As = [];
    for (let i = 0; i <= 96; i++) { const t = (i / 96) * 360, q2 = horizonCoords(phi(), dec(), t); hs.push([t / 15, q2.h]); As.push([t / 15, q2.A]); }
    ch1.set(0, hs); ch1.set(1, [[0, 0], [24, 0]]); ch2.set(0, As);
    // жоғарғы кульминация доғасы (меридиан бойымен)
    const vc = starVec(0), hv = new THREE.Vector3(vc.x >= 0 ? 1 : -1, 0, 0); tubeOf(arcs.hc, vc.y > 0 ? slerpPts(hv, vc, 30, RS * 1.008) : [], 0.0012);
  }
  function draw() {
    const v = starVec(S.t), { Pv } = vecs(), sys = P.sys, q = horizonCoords(phi(), dec(), S.t);
    star.position.copy(W(v, RS * 1.01)); starTag.set(P.star === 'custom' ? 'Шырақ' : STARS[P.star][0].split(' (')[0]);
    const showH = sys !== 'eq', showE = sys !== 'hor';
    // көкжиектік: вертикал шеңбер (көкжиектегі табанынан шыраққа дейін) және азимут доғасы (оңтүстіктен батысқа)
    const foot = new THREE.Vector3(v.x, 0, v.z); const footOk = foot.lengthSq() > 1e-8; if (footOk) foot.normalize();
    tubeOf(arcs.h, showH && footOk ? slerpPts(foot, v, 30, RS * 1.006) : []);
    const Aarc = []; if (showH && footOk) { const A = q.A * DEG; for (let i = 0; i <= 48; i++) { const a = (A * i) / 48; Aarc.push(W(new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), RS * 1.012)); } }
    tubeOf(arcs.A, Aarc);
    // экваторлық: сағаттық шеңбер (экватордан шыраққа) және сағаттық бұрыш доғасы (меридианнан батысқа, экватор бойымен)
    const eqFoot = v.clone().addScaledVector(Pv, -v.dot(Pv)); const efOk = eqFoot.lengthSq() > 1e-8; if (efOk) eqFoot.normalize();
    tubeOf(arcs.d, showE && efOk ? slerpPts(eqFoot, v, 30, RS * 1.006) : []);
    const tArc = []; if (showE) { for (let i = 0; i <= 48; i++) tArc.push(W(starVec((S.t * i) / 48, 0), RS * 1.012)); }
    tubeOf(arcs.t, tArc);
    tagH.hidden = !showH || !footOk; tagA.hidden = !showH || !footOk; tagD.hidden = !showE; tagT.hidden = !showE;
    if (footOk) { tagH.obj = at(W(foot.clone().add(v).normalize(), RS * 1.06)); tagH.set(`h = ${fmt(q.h, 1)}°`); const Am = (q.A * DEG) / 2; tagA.obj = at(W(new THREE.Vector3(Math.cos(Am), 0, -Math.sin(Am)), RS * 1.1)); tagA.set(`A = ${fmt(q.A, 1)}°`); }
    if (efOk) { tagD.obj = at(W(eqFoot.clone().add(v).normalize(), RS * 1.08)); tagD.set(`δ = ${fmt(dec(), 1)}°`); }
    tagT.obj = at(W(starVec(S.t / 2, 0), RS * 1.1)); tagT.set(`t = ${fmt(S.t, 0)}° (${fmt(S.t / 15, 1)} сағ)`);
    ch1.set(2, [[S.t / 15, q.h]]); ch2.set(1, [[S.t / 15, q.A]]);
  }
  lab.onStep((dt) => { S.t = (S.t + dt * 15) % 360; });
  lab.onFrame(() => draw());
  function changed(key) { if (key === 't0' || key == null) S.t = P.t0; sphere(); draw(); }
  lab.onReset(() => { S.t = P.t0; sphere(); draw(); });
  lab.view('Шығыстан (меридиан жазықтығы)', { target: C.clone(), r: 0.85, th: 0.0, ph: 1.45 });
  lab.view('Зениттен', { target: C.clone(), r: 0.8, th: 0.0, ph: 0.05 });
  changed();
}
