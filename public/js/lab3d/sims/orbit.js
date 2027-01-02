// Ньютон зеңбірегі: биік таудан горизонталь атылған снарядтың Жер тартылысындағы қозғалысы (physics.js: orbitStep, ХБЖ).
// v < v₁ — Жерге құлайды; v = v₁ = √(GM/r) — шеңбер орбита; v₁ < v < v₂ — эллипс; v ≥ v₂ = √2·v₁ — Жерден кетеді.
// Көрсету: 1 с = 10 мин; тау мен зеңбірек көрнекілік үшін үлкейтілген (тау биіктігі масштабта емес).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { EARTH, orbitStep, orbitVerdict } from '../physics.js';

const C0 = new THREE.Vector3(0.17, TABLE_Y + 0.5, -0.1), RW = 0.05, K = RW / EARTH.R, NP = 1500, NT = 6;
const COL = [0xffc83a, 0x4fc3f7, 0xff7043, 0xa5d66f, 0xce93d8, 0xffffff];

export const meta = {
  title: 'Ньютон зеңбірегі: бірінші және екінші ғарыштық жылдамдық',
  view: { target: new THREE.Vector3(-0.04, TABLE_Y + 0.5, -0.1), r: 0.95, th: 0.0, ph: 1.5 },
  tip: 'Жылдамдықты өзгертіп, «Бастау» бас · алдыңғы іздер сақталады · v₁ мен v₂ шамаларын салыстыр',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'v', label: 'Атылу жылдамдығы v', min: 1, max: 12, step: 0.1, value: 6, unit: 'км/с', digits: 1 },
    { type: 'range', key: 'h', label: 'Таудың биіктігі h', min: 100, max: 2000, step: 50, value: 400, unit: 'км', digits: 0 },
    { type: 'button', key: 'v1', label: 'v = v₁ қою' },
    { type: 'button', key: 'clr', label: 'Іздерді өшіру' },
  ], (k) => {
    if (k === 'clr') { trails.forEach((t) => (t.n = 0, t.line.geometry.setDrawRange(0, 0))); return; }
    if (k === 'v1') { const v = Math.round(Math.sqrt(EARTH.GM / r0()) / 100) / 10; lab.setP('v', v); P.v = v; }
    init();
  });
  const r0 = () => EARTH.R + P.h * 1000;
  const S = { x: 0, y: 0, vx: 0, vy: 0, t: 0, ang: 0, done: '', fin: false };
  lab.readouts([
    { key: 'v1', label: 'v₁ = √(GM/r) осы биіктікте', unit: 'км/с', digits: 2 },
    { key: 'v2', label: 'v₂ = √2 · v₁', unit: 'км/с', digits: 2 },
    { key: 'r', label: 'Қазіргі биіктік', unit: 'км', digits: 0 },
    { key: 'vn', label: 'Қазіргі жылдамдық', unit: 'км/с', digits: 2 },
    { key: 't', label: 'Ұшу уақыты', unit: 'мин', digits: 1 },
    { key: 'res', label: 'Болжам' },
  ], () => { const v1 = Math.sqrt(EARTH.GM / r0()); return { v1: v1 / 1000, v2: (v1 * Math.SQRT2) / 1000, r: (Math.hypot(S.x, S.y) - EARTH.R) / 1000, vn: Math.hypot(S.vx, S.vy) / 1000, t: S.t / 60, res: S.done || orbitVerdict(P.v * 1000, r0()) }; });
  lab.charts();
  const chH = lab.chart({ title: 'Снарядтың биіктігі h(t)', x: { label: 't, мин', min: 0, minSpan: 30 }, y: { label: 'h, км', min: 0, minSpan: 500 }, series: [{ name: 'h', color: '#1f5fd1', width: 2 }] });
  const chE = lab.chart({ title: 'Энергия (1 кг-ға): E = v²/2 − GM/r', x: { label: 't, мин', min: 0, minSpan: 30 }, y: { label: 'МДж/кг', sym: true, minSpan: 10 }, series: [{ name: 'кинетикалық', color: '#d2382b', width: 2 }, { name: 'потенциалдық', color: '#1f5fd1', width: 2 }, { name: 'толық E', color: '#2b8a3e', width: 2, dash: [5, 4] }] });
  lab.note('Ньютонның ойша тәжірибесі: таудың басынан снарядты горизонталь атсақ, жылдамдық артқан сайын ол алысырақ түседі. Жер беті де иіліп, снарядтан «қашады». v₁ = √(GM/r) жылдамдықта снаряд құлаудан бұрын Жердің иілуіне ілесіп үлгереді — шеңбер орбита (бірінші ғарыштық жылдамдық, Жер бетінде ≈ 7,9 км/с). v₁ < v < v₂ болса орбита — эллипс, ату нүктесі — апогей емес, перигей. v₂ = √2·v₁ (≈ 11,2 км/с) жылдамдықта толық энергия нөлге тең болады, снаряд Жерден мүлде кетеді. Толық механикалық энергия ұшу бойы сақталады.');

  // ---------- ғарыш пен Жер ----------
  const dome = I.spaceDome({ R: 0.9, center: new THREE.Vector3(0, TABLE_Y + 0.5, -0.1), stars: 400, seed: 21 }); lab.add(dome.group);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(RW, 64, 48), new THREE.MeshStandardMaterial({ map: lab.MAT.planetTexture('earth'), roughness: 0.8 })); earth.position.copy(C0); lab.add(earth);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(RW * 1.03, 48, 32), new THREE.MeshBasicMaterial({ color: 0x6fb6ff, transparent: true, opacity: 0.16, depthWrite: false })); atm.position.copy(C0); lab.add(atm);
  // тау + зеңбірек (Жердің «солтүстік полюсінде», көрнекі өлшем)
  const mt = new THREE.Group(); mt.position.copy(C0); mt.rotation.z = -Math.PI / 2; lab.add(mt); // тау Жердің «шығыс» жағында, зеңбірек жоғары атады
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.007, 1, 24), new THREE.MeshStandardMaterial({ color: 0x7a6a58, roughness: 0.95 })); mt.add(cone);
  const snow = new THREE.Mesh(new THREE.ConeGeometry(0.0028, 0.005, 16), new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.6 })); mt.add(snow);
  const gun = new THREE.Group(); mt.add(gun);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0016, 0.009, 12), lab.MAT.metal('iron')); barrel.rotation.z = -Math.PI / 2; barrel.position.x = -0.0035; gun.add(barrel);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.0012, 14), lab.MAT.wood()); wheel.rotation.x = Math.PI / 2; wheel.position.set(0, 0.0008, 0.0022); gun.add(wheel);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.003, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffb300, emissiveIntensity: 0.6 })); lab.add(ball);
  const vArr = I.arrow({ color: 0xd2382b, radius: 0.0018 }); lab.add(vArr.group);
  const tB = lab.tag(ball, '', new THREE.Vector3(0, 0.025, 0));
  // шеңбер орбита (v₁) — нұсқау сызығы
  const ringG = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 129 }, (_, i) => new THREE.Vector3(Math.cos((i / 128) * Math.PI * 2), Math.sin((i / 128) * Math.PI * 2), 0)));
  const ring = new THREE.Line(ringG, new THREE.LineDashedMaterial({ color: 0x8fa3b5, dashSize: 0.03, gapSize: 0.03, transparent: true, opacity: 0.6 })); ring.computeLineDistances(); ring.position.copy(C0); lab.add(ring);
  const ringT = lab.tag(new THREE.Object3D(), 'v₁ орбитасы', new THREE.Vector3());
  // іздер
  const trails = Array.from({ length: NT }, (_, i) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3)); g.setDrawRange(0, 0);
    const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: COL[i] })); line.frustumCulled = false; line.position.copy(C0); lab.add(line); return { line, n: 0 };
  });
  let cur = -1;
  function toW(x, y) { return new THREE.Vector3(C0.x + x * K, C0.y + y * K, C0.z); }
  function init() {
    const r = r0();
    Object.assign(S, { x: r, y: 0, vx: 0, vy: P.v * 1000, t: 0, ang: 0, done: '', fin: false });
    // тау көрнекі: биіктігі h-ге пропорционал (бірақ үлкейтілген)
    const hm = 0.008 + P.h * 1000 * K * 2; /* көрнекі: нақтыдан үлкейтілген */ cone.scale.y = hm; cone.position.y = RW + hm / 2 - 0.002; snow.position.y = RW + hm - 0.0025; gun.position.y = RW + hm;
    ring.scale.setScalar(r * K);
    ringT.offset.copy(toW(-r * 0.72, -r * 0.72)).add(new THREE.Vector3(0.02, 0, 0));
    cur = (cur + 1) % NT; trails[cur].n = 0; trails[cur].line.geometry.setDrawRange(0, 0); push();
    chH.set(0, [[0, P.h]]); const E = en(); chE.set(0, [[0, E[0]]]); chE.set(1, [[0, E[1]]]); chE.set(2, [[0, E[2]]]);
    place();
  }
  const en = () => { const r = Math.hypot(S.x, S.y), k = (S.vx * S.vx + S.vy * S.vy) / 2 / 1e6, u = -EARTH.GM / r / 1e6; return [k, u, k + u]; };
  function push() { const tr = trails[cur]; if (tr.n >= NP) return; const a = tr.line.geometry.attributes.position; a.setXYZ(tr.n, S.x * K, S.y * K + 0.0, 0); tr.n++; a.needsUpdate = true; tr.line.geometry.setDrawRange(0, tr.n); }
  // снаряд тау басынан ұшады: көрнекі ығысу (тау үлкейтілген, снаряд орбитасы — нақты)
  function place() {
    const r = Math.hypot(S.x, S.y), p = toW(S.x, S.y);
    const lift = Math.max(0, gun.position.y - RW - P.h * 1000 * K) * Math.max(0, 1 - S.t / 300);
    p.add(new THREE.Vector3(S.x / r, S.y / r, 0).multiplyScalar(lift));
    ball.position.copy(p);
    const v = Math.hypot(S.vx, S.vy); vArr.group.visible = !S.fin; if (v > 0) vArr.set(p, new THREE.Vector3(S.vx / v, S.vy / v, 0), 0.012 * v / 1000 * 0.6);
    tB.set(S.done ? S.done : `v = ${fmt(v / 1000, 2)} км/с`);
  }
  let last = 0;
  lab.onStep((dt) => {
    if (S.fin) init();
    const H = dt * 600, n = 40, h = H / n;
    for (let i = 0; i < n && !S.done; i++) {
      const px = S.x, py = S.y; orbitStep(S, h); S.t += h; S.ang += Math.atan2(px * S.y - py * S.x, px * S.x + py * S.y);
      const r = Math.hypot(S.x, S.y);
      if (r <= EARTH.R) { const k = EARTH.R / r; S.x *= k; S.y *= k; S.done = 'Жерге құлады'; }
      else if (Math.abs(S.ang) >= 2 * Math.PI) S.done = 'Бір толық айналым жасады';
      else if (r > 9.5 * EARTH.R) S.done = 'Жерден алыстап кетті';
    }
    push(); place();
    if (S.t - last > 20 || S.done) { last = S.t; const E = en(), tm = S.t / 60; chH.push(0, tm, (Math.hypot(S.x, S.y) - EARTH.R) / 1000); chE.push(0, tm, E[0]); chE.push(1, tm, E[1]); chE.push(2, tm, E[2]); }
    if (S.done) { S.fin = true; lab.pause(); }
  });
  lab.view('Тау мен зеңбірек (жақыннан)', { target: () => toW(r0(), 0).add(new THREE.Vector3(0.01, 0, 0)), r: 0.12, th: 0.35, ph: 1.4 });
  init();
}
