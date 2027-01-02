// Зарядталған бөлшектің біртекті магнит өрісіндегі қозғалысы (v ⊥ B): Лоренц күші F = |q|vB центрге бағытталған,
// R = mv/(|q|B), T = 2πm/(|q|B) — период жылдамдыққа тәуелсіз. Өрісті Гельмгольц катушкалары туғызады (вертикаль B),
// бөлшек вакуумдық камерада горизонталь шеңбер сызады. Экранда: бір айналым 3 с, радиус 10ⁿ масштабпен көрсетіледі.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { larmor } from '../physics.js';

export const meta = {
  title: 'Лоренц күші: бөлшектің магнит өрісіндегі қозғалысы',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.22, 0), r: 0.95, th: 0.3, ph: 0.85 },
  tip: 'Бөлшекті, жылдамдықты және B-ны өзгерт: радиус R = mv/(|q|B), ал период T = 2πm/(|q|B) жылдамдыққа тәуелсіз',
};
const PART = { p: { m: 1.6726e-27, q: 1.602e-19, name: 'протон', col: 0xe04a3a }, e: { m: 9.109e-31, q: -1.602e-19, name: 'электрон', col: 0x3a7bff }, a: { m: 6.644e-27, q: 3.204e-19, name: 'α-бөлшек', col: 0xf09a2a } };
const C = new THREE.Vector3(0, TABLE_Y + 0.22, 0), RCH = 0.2, NT = 600;
const lenStr = (m) => (m >= 1 ? fmt(m, 2) + ' м' : m >= 0.01 ? fmt(m * 100, 2) + ' см' : m >= 1e-3 ? fmt(m * 1000, 2) + ' мм' : fmt(m * 1e6, 1) + ' мкм');

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'part', label: 'Бөлшек', value: 'p', options: [['p', 'Протон (q = +e)'], ['e', 'Электрон (q = −e)'], ['a', 'α-бөлшек (q = +2e)']] },
    { type: 'range', key: 'v', label: 'Жылдамдық v', min: 0.5, max: 20, step: 0.5, value: 2, unit: '·10⁶ м/с', digits: 1 },
    { type: 'range', key: 'B', label: 'Магнит индукциясы B', min: 1, max: 100, step: 1, value: 50, unit: 'мТл', digits: 0 },
    { type: 'select', key: 'dir', label: 'Өріс бағыты', value: 'up', options: [['up', 'Жоғары (↑)'], ['down', 'Төмен (↓)']] },
  ], () => { S.tr = []; curves(); });
  const S = { th: 0, tr: [] };
  const calc = () => { const pt = PART[P.part]; return { pt, ...larmor(pt.m, pt.q, P.v * 1e6, P.B * 1e-3) }; };
  const Bsgn = () => (P.dir === 'up' ? 1 : -1), spin = () => -Math.sign(PART[P.part].q) * Bsgn(); // Ω_y таңбасы
  const kScale = () => { const R = calc().R, e = Math.pow(10, Math.floor(Math.log10(0.17 / R))); return [5, 2, 1].map((m) => m * e).find((k) => R * k <= 0.17); }; // 1–2–5 масштабтар
  lab.readouts([
    { key: 'R', label: 'Траектория радиусы R = mv/(|q|B)' },
    { key: 'T', label: 'Айналу периоды T = 2πm/(|q|B)' },
    { key: 'F', label: 'Лоренц күші F = |q|vB', unit: 'Н' },
    { key: 'dir', label: 'Айналу бағыты (жоғарыдан қарағанда)' },
    { key: 'sc', label: 'Көрсету масштабы' },
  ], () => {
    const c = calc(), k = kScale(), T = c.T;
    const Ts = T >= 1e-6 ? fmt(T * 1e6, 3) + ' мкс' : fmt(T * 1e9, 3) + ' нс';
    return { R: lenStr(c.R), T: Ts, F: c.F.toExponential(2).replace('.', ',').replace('e', '·10^'), dir: spin() < 0 ? 'сағат тілімен' : 'сағат тіліне қарсы', sc: `экрандағы 1 см = ${lenStr(0.01 / k)}; 1 айналым = 3 с` };
  });
  lab.charts();
  const chR = lab.chart({ title: 'Радиустың жылдамдыққа тәуелділігі R(v)', x: { label: 'v, 10⁶ м/с', min: 0, max: 20 }, y: { label: 'R', min: 0, minSpan: 1e-9 }, series: [{ name: 'R = mv/(|q|B)', color: '#1f5fd1', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  const chT = lab.chart({ title: 'Периодтың B-ға тәуелділігі T(B)', x: { label: 'B, мТл', min: 0, max: 100 }, y: { label: 'T, нс', min: 0, minSpan: 1e-6 }, series: [{ name: 'T = 2πm/(|q|B)', color: '#7a3fb0', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  lab.note('Магнит өрісі қозғалыстағы зарядқа F = qvB sin α күшімен әсер етеді (Лоренц күші), бағыты — сол қол ережесімен (оң заряд үшін). Күш жылдамдыққа перпендикуляр болғандықтан жұмыс жасамайды: жылдамдықтың шамасы өзгермейді, тек бағыты бұрылады — бөлшек шеңбер бойымен қозғалады. Электрон мен протон қарама-қарсы бағытта айналады. Период жылдамдыққа тәуелсіз — циклотронның жұмыс принципі осында.');

  // ---------- Гельмгольц катушкалары мен камера ----------
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.02, 0.56), lab.MAT.painted(0x2f3a44, 0.5)); base.position.set(0, TABLE_Y + 0.01, 0); lab.add(base);
  const coil = (y) => { const g = new THREE.Group(); g.position.set(C.x, y, C.z); lab.add(g); const w = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 16, 96), lab.MAT.metal('copper')); w.rotation.x = Math.PI / 2; g.add(w); const f = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 4, 96), new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: 0.6, wireframe: false, transparent: true, opacity: 0.0 })); g.add(f); return g; };
  const cU = coil(C.y + 0.12), cD = coil(C.y - 0.12);
  [[0.22, 0.22], [-0.22, 0.22], [0.22, -0.22], [-0.22, -0.22]].forEach(([x, z]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, C.y + 0.12 - TABLE_Y, 10), lab.MAT.plastic(0xe7e3d6)); p.position.set(x * 1.1, (C.y + 0.12 + TABLE_Y) / 2, z * 1.1); lab.add(p); });
  lab.tag(cU, 'Гельмгольц катушкалары', new THREE.Vector3(0.24, 0.04, 0));
  const ch = new THREE.Mesh(new THREE.CylinderGeometry(RCH, RCH, 0.07, 64, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xdfe9ff, transparent: true, opacity: 0.14, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide })); ch.position.copy(C); lab.add(ch);
  const lid = new THREE.Mesh(new THREE.CircleGeometry(RCH, 64), new THREE.MeshPhysicalMaterial({ color: 0xdfe9ff, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide })); lid.rotation.x = -Math.PI / 2; lid.position.set(C.x, C.y - 0.035, C.z); lab.add(lid);
  const grid = new THREE.GridHelper(2 * RCH, 20, 0x6f8fb8, 0x3f5878); grid.position.set(C.x, C.y - 0.034, C.z); grid.material.transparent = true; grid.material.opacity = 0.35; lab.add(grid);
  lab.tag(lid, 'Вакуумдық камера (тор: 2 см)', new THREE.Vector3(-RCH, 0.06, RCH * 0.6));
  // B сызықтары
  const bl = new THREE.Group(); lab.add(bl);
  const blM = new THREE.MeshBasicMaterial({ color: 0x2fa84f, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, r = i % 2 ? 0.16 : 0.08, x = C.x + r * Math.cos(a), z = C.z + r * Math.sin(a);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0009, 0.2, 6), blM); l.position.set(x, C.y, z); bl.add(l);
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.016, 12), blM); h.position.set(x, C.y + 0.1, z); h.userData.head = true; bl.add(h);
  }
  const bT = lab.tag(bl, '', new THREE.Vector3(0.16, 0.13, 0));
  // бөлшек, із, векторлар
  const part = new THREE.Mesh(new THREE.SphereGeometry(0.007, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffffff })); lab.add(part);
  const pl = new THREE.PointLight(0xffffff, 0.6, 0.25); part.add(pl);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NT * 3), 3)); tg.setDrawRange(0, 0);
  const trail = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xffffff })); trail.frustumCulled = false; lab.add(trail);
  const vA = I.arrow({ color: 0x2fa84f, radius: 0.0025 }), fA = I.arrow({ color: 0xd2382b, radius: 0.0025 }); lab.add(vA.group, fA.group);
  const pT = lab.tag(part, '', new THREE.Vector3(0, 0.03, 0));
  const vT = lab.tag(vA.group, 'v', new THREE.Vector3()), fT = lab.tag(fA.group, 'F', new THREE.Vector3());

  function curves() {
    const pt = PART[P.part], B = P.B * 1e-3, rs = [], ts = [];
    for (let v = 0; v <= 20.001; v += 0.5) rs.push([v, larmor(pt.m, pt.q, Math.max(v, 1e-9) * 1e6, B).R]);
    for (let b = 2; b <= 100; b += 1) ts.push([b, larmor(pt.m, pt.q, 1e6, b * 1e-3).T * 1e9]);
    const c = calc(); chR.config({ y: { label: 'R, м', min: 0 } }); chR.set(0, rs); chR.set(1, [[P.v, c.R]]); chT.set(0, ts); chT.set(1, [[P.B, c.T * 1e9]]);
  }
  curves();
  lab.onStep((dt) => { S.th += (2 * Math.PI * dt) / 3; });
  lab.onFrame(() => {
    const c = calc(), k = kScale(), rd = c.R * k, s = spin(), a = s * S.th;
    const p = new THREE.Vector3(C.x + rd * Math.cos(a), C.y, C.z - rd * Math.sin(a));
    part.position.copy(p); part.material.color.setHex(c.pt.col); pl.color.setHex(c.pt.col); trail.material.color.setHex(c.pt.col);
    const tr = S.tr; if (!tr.length || tr[tr.length - 1].distanceTo(p) > 0.002) tr.push(p.clone()); if (tr.length > NT) tr.shift();
    const pa = tg.attributes.position; tr.forEach((q, i) => pa.setXYZ(i, q.x, q.y, q.z)); pa.needsUpdate = true; tg.setDrawRange(0, tr.length);
    const vdir = new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)).multiplyScalar(s), fdir = new THREE.Vector3(C.x - p.x, 0, C.z - p.z).normalize();
    vA.set(p, vdir, 0.06); fA.set(p, fdir, 0.05);
    vT.offset.copy(vdir.clone().multiplyScalar(0.07)); fT.offset.copy(fdir.clone().multiplyScalar(0.06));
    pT.set(`${c.pt.name}`);
    bl.children.forEach((m) => { if (m.userData.head) { m.rotation.x = P.dir === 'up' ? 0 : Math.PI; m.position.y = C.y + (P.dir === 'up' ? 0.1 : -0.1); } });
    bT.set(`B = ${P.B} мТл ${P.dir === 'up' ? '↑' : '↓'}`);
  });
  lab.view('Жоғарыдан', { target: C, r: 0.75, th: 0, ph: 0.05 });
  lab.play();
}
