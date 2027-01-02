// Масс-спектрометр (Бейнбридж үлгісі): иондар жылдамдық сүзгісінен өтеді — қиылысқан E және B өрістерінде тек
// qE = qvB, яғни v = E/B жылдамдықты иондар түзу өтеді. Содан кейін сол B өрісінде жарты шеңбер сызып, детектор
// пластинасына 2r = 2mv/(qB) қашықтықта түседі. Изотоптар r ∝ m бойынша ажыратылады. Қоспа: изотоптар тең үлесте (көрсету үшін).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { massSpec } from '../physics.js';

export const meta = {
  title: 'Масс-спектрометр',
  view: { target: new THREE.Vector3(-0.06, TABLE_Y + 0.06, -0.12), r: 1.0, th: -0.35, ph: 0.72 },
  tip: 'Жылдамдық сүзгісі тек v = E/B иондарды өткізеді · B-ны өзгертіп, изотоп іздерінің арасын бақыла · детектордағы гистограмма — масс-спектр',
};
const ISO = { ne: ['Неон: ²⁰Ne және ²²Ne', 20, 22, 0xd2382b, 0x1f5fd1], c: ['Көміртек: ¹²C және ¹⁴C', 12, 14, 0x0b8a7a, 0x7a3fb0], cl: ['Хлор: ³⁵Cl және ³⁷Cl', 35, 37, 0xe0761b, 0x2b8a3e], u: ['Уран: ²³⁵U және ²³⁸U', 235, 238, 0xb43a8a, 0x2f7fa8] };
const Y = TABLE_Y + 0.06, X0 = -0.36, XS = -0.24, XE = -0.08, RMAX = 0.2, NI = 80;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'iso', label: 'Иондар (заряды +e)', value: 'ne', options: Object.keys(ISO).map((k) => [k, ISO[k][0]]) },
    { type: 'range', key: 'E', label: 'Сүзгідегі электр өрісі E', min: 5, max: 40, step: 1, value: 20, unit: 'кВ/м', digits: 0 },
    { type: 'range', key: 'B', label: 'Магнит индукциясы B', min: 0.05, max: 0.5, step: 0.01, value: 0.1, unit: 'Тл', digits: 2 },
  ], () => { hist.fill(0); S.ions = []; });
  const S = { t: 0, ions: [] }, hist = new Array(120).fill(0);
  const c = () => massSpec(ISO[P.iso][1], ISO[P.iso][2], P.E * 1000, P.B);
  const kScale = () => { const r = c().r2, e = Math.pow(10, Math.floor(Math.log10(RMAX / r))); return [5, 2, 1].map((m) => m * e).find((k) => r * k <= RMAX); };
  lab.readouts([
    { key: 'v', label: 'Өткен иондардың жылдамдығы v = E/B', unit: 'км/с', digits: 1 },
    { key: 'r1', label: 'Жеңіл изотоп r₁ = m₁v/(qB)', unit: 'см', digits: 2 },
    { key: 'r2', label: 'Ауыр изотоп r₂ = m₂v/(qB)', unit: 'см', digits: 2 },
    { key: 'dx', label: 'Іздер арасы Δx = 2(r₂ − r₁)', unit: 'мм', digits: 1 },
    { key: 'ratio', label: 'r₂/r₁ = m₂/m₁', digits: 4 },
    { key: 'sc', label: 'Көрсету масштабы' },
  ], () => { const q = c(), k = kScale(); return { v: q.v / 1000, r1: q.r1 * 100, r2: q.r2 * 100, dx: 2 * (q.r2 - q.r1) * 1000, ratio: q.r2 / q.r1, sc: `1 : ${fmt(1 / k, 1 / k < 1 ? 2 : 0)}` }; });
  lab.charts();
  const ch = lab.chart({ title: 'Масс-спектр: детектордағы соғылыстар саны', x: { label: 'x = 2r, см', min: 0 }, y: { label: 'саны', min: 0, minSpan: 5 }, series: [{ name: 'гистограмма', color: '#1f5fd1', width: 2 }] });
  lab.note('Иондар көзде түзіліп, саңылаулар арқылы жылдамдық сүзгісіне кіреді. Онда электр күші qE мен магнит күші qvB қарама-қарсы: тек v = E/B жылдамдықты иондар ауытқымай өтеді, басқалары пластиналарға соғылады. Магнит өрісінде ион радиусы r = mv/(qB) шеңбермен қозғалады, сондықтан ауыр изотоп алысырақ түседі: Δx = 2(m₂ − m₁)v/(qB). Масс-спектрометрмен изотоптарды ажыратып, олардың массасы мен үлесін өлшейді (мысалы, уранды байыту, радиокөміртек әдісі).');

  // ---------- камера ----------
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.55), lab.MAT.painted(0x2f3a44, 0.5)); base.position.set(0, TABLE_Y + 0.01, -0.1); lab.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.025, 64, 1, false, 0, Math.PI), lab.MAT.painted(0x5b636b, 0.4)); pole.position.set(XE, TABLE_Y + 0.0325, -RMAX); lab.add(pole);
  const poleU = pole.clone(); poleU.material = new THREE.MeshStandardMaterial({ color: 0x5b636b, transparent: true, opacity: 0.25, depthWrite: false }); poleU.position.y = Y + 0.035; lab.add(poleU);
  lab.tag(pole, 'Магнит полюстері (B ↓)', new THREE.Vector3(0.2, 0.06, 0.1));
  const selB = new THREE.Mesh(new THREE.BoxGeometry(XE - XS, 0.02, 0.06), lab.MAT.painted(0x5b636b, 0.4)); selB.position.set((XS + XE) / 2, TABLE_Y + 0.03, 0); lab.add(selB);
  // сүзгі пластиналары (E ∥ −z: оң пластина +z жақта)
  const pl = (z, col) => { const m = new THREE.Mesh(new THREE.BoxGeometry(XE - XS, 0.035, 0.003), lab.MAT.metal('copper')); m.position.set((XS + XE) / 2, Y, z); lab.add(m); const t = lab.tag(m, col, new THREE.Vector3(0, 0.03, 0)); return t; };
  pl(0.018, '+'); pl(-0.018, '−');
  lab.tag(selB, 'Жылдамдық сүзгісі (E ⊥ B)', new THREE.Vector3(0, 0.08, 0.05));
  // ион көзі
  const src = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.05), lab.MAT.painted(0x2e5d8c, 0.5)); src.position.set(X0 - 0.02, Y, 0); lab.add(src);
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.05, 0.05), lab.MAT.metal('steel')); slit.position.set(XS - 0.02, Y, 0); lab.add(slit);
  lab.tag(src, 'Ион көзі', new THREE.Vector3(0, 0.05, 0));
  // детектор пластинасы: кіру саңылауынан (XE) бастап −x бағытында емес, +x: иондар −z жаққа бұрылып, x = XE + ... ; ыңғайлы болу үшін
  // иондар +x бағытымен кіріп, −z жаққа бұрылады да, z = −2r нүктесінде x = XE түзуіне қайтады. Детектор — x = XE бойындағы z < 0 сызық.
  const det = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.03, 2 * RMAX + 0.04), lab.MAT.painted(0x1d2226, 0.6)); det.position.set(XE - 0.004, Y, -RMAX - 0.02); lab.add(det);
  lab.tag(det, 'Детектор (фотопластина)', new THREE.Vector3(-0.08, 0.02, -2 * RMAX - 0.02));
  const marks = [0, 1].map((i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.0015, 0.03, 0.003), new THREE.MeshBasicMaterial({ color: ISO.ne[3 + i] })); lab.add(m); return m; });
  const mT = [0, 1].map(() => lab.tag(new THREE.Object3D(), '', new THREE.Vector3()));
  // иондар
  const ions = new THREE.InstancedMesh(new THREE.SphereGeometry(0.004, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), NI); ions.frustumCulled = false; lab.add(ions);
  const paths = [0, 1].map(() => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 80 }, () => new THREE.Vector3())), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })); l.frustumCulled = false; lab.add(l); return l; });

  const rd = (i) => (i ? c().r2 : c().r1) * kScale();
  function pos(q, s) {
    // s ∈ [0,1]: 0–0.3 түзу (көзден сүзгі соңына дейін), 0.3–1 жарты шеңбер
    const L = XE - X0;
    if (q.bad) { const u = Math.min(1, s / 0.3), x = X0 + u * L * 0.9, z = q.bad * 0.018 * Math.min(1, Math.pow(Math.max(0, (x - XS) / (XE - XS)) * 1.6, 2)); return new THREE.Vector3(x, Y, z); }
    if (s < 0.3) return new THREE.Vector3(X0 + (s / 0.3) * L, Y, 0);
    const a = ((s - 0.3) / 0.7) * Math.PI, r = rd(q.k); return new THREE.Vector3(XE + r * Math.sin(a), Y, -r + r * Math.cos(a));
  }
  function drawPaths() { paths.forEach((l, i) => { const pa = l.geometry.attributes.position; for (let j = 0; j < 80; j++) { const p = pos({ k: i }, 0.3 + (0.7 * j) / 79); pa.setXYZ(j, p.x, p.y, p.z); } pa.needsUpdate = true; l.material.color.setHex(ISO[P.iso][3 + i]); }); }
  const dm = new THREE.Object3D(), col = new THREE.Color();
  lab.onStep((dt) => {
    S.t += dt;
    const n = Math.floor(S.t * 14) - Math.floor((S.t - dt) * 14);
    for (let k = 0; k < n; k++) S.ions.push({ s: 0, k: Math.random() < 0.5 ? 0 : 1, bad: Math.random() < 0.3 ? (Math.random() < 0.5 ? -1 : 1) : 0 });
    S.ions.forEach((q) => (q.s += dt * 0.5));
    const q0 = c();
    S.ions = S.ions.filter((q) => {
      if (q.bad && q.s >= 0.3) return false;
      if (q.s >= 1) { const x = 2 * (q.k ? q0.r2 : q0.r1) * (1 + (Math.random() - 0.5) * 0.004) * 100; const bin = Math.floor(x / binW()); if (bin >= 0 && bin < hist.length) hist[bin]++; return false; }
      return true;
    }).slice(-NI);
    const bw = binW(), pts = []; hist.forEach((h, i) => { pts.push([i * bw, h], [(i + 1) * bw, h]); }); ch.config({ x: { label: 'x = 2r, см', min: 0, max: bw * hist.length } }); ch.set(0, pts);
  });
  const binW = () => (2 * c().r2 * 100 * 1.25) / hist.length;
  lab.onFrame(() => {
    drawPaths();
    for (let k = 0; k < NI; k++) { const q = S.ions[k]; if (!q) { dm.position.set(0, -10, 0); dm.updateMatrix(); ions.setMatrixAt(k, dm.matrix); continue; } dm.position.copy(pos(q, q.s)); dm.updateMatrix(); ions.setMatrixAt(k, dm.matrix); ions.setColorAt(k, col.setHex(q.bad ? 0x9aa3ab : ISO[P.iso][3 + q.k])); }
    ions.instanceMatrix.needsUpdate = true; if (ions.instanceColor) ions.instanceColor.needsUpdate = true;
    const q0 = c();
    marks.forEach((m, i) => { const r = rd(i); m.position.set(XE - 0.0005, Y, -2 * r); m.material.color.setHex(ISO[P.iso][3 + i]); mT[i].offset.set(XE - 0.05, Y + 0.03 + i * 0.025, -2 * r); mT[i].set(`${ISO[P.iso][1 + i]} u: 2r = ${fmt(2 * (i ? q0.r2 : q0.r1) * 100, 2)} см`); });
  });
  lab.play();
}
