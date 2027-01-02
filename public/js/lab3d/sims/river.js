// Жылдамдықтарды қосу: қайық өзенді кесіп өтеді, v⃗ = v⃗₁ + v⃗₂ (суға қатысты жылдамдық + ағыс жылдамдығы) (physics.js: riverCross).
// Өзеннің ені 120 м; диорама масштабы 1 м ≈ 4 мм, қайық үлкейтілген; өту уақыты ~7 с-қа сығылған.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { riverCross } from '../physics.js';

const Y = TABLE_Y + 0.02, D = 120, WR = 0.5, K = WR / D, ZN = WR / 2, XL = 0.75; // z: оң жақ жаға (бастау) → сол жақ жаға
export const meta = {
  title: 'Жылдамдықтарды қосу: қайық өзеннен өтеді',
  view: { target: new THREE.Vector3(0, Y, 0), r: 1.15, th: 0, ph: 0.4 },
  tip: 'Қайықтың тұмсығын ағысқа қарсы бұрып көр: қай бұрышта дәл қарсы жағаға өтеді? Ең тез өту үшін қайықты қалай бағыттау керек?',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'vb', label: 'Қайықтың суға қатысты жылдамдығы v₁', min: 1, max: 6, step: 0.5, value: 4, unit: 'м/с', digits: 1 },
    { type: 'range', key: 'vr', label: 'Ағыс жылдамдығы v₂', min: 0, max: 4, step: 0.5, value: 2, unit: 'м/с', digits: 1 },
    { type: 'range', key: 'ang', label: 'Тұмсығының бағыты (ағысқа қарсы бұрыш α)', min: -60, max: 75, step: 5, value: 0, unit: '°', digits: 0 },
    { type: 'check', key: 'tri', label: 'Жылдамдықтар үшбұрышын көрсету', value: true },
  ], (k) => { if (k !== 'tri') init(); tri(); });
  const S = { t: 0, done: false };
  const c = () => riverCross(P.vb, P.vr, P.ang, D);
  lab.readouts([
    { key: 'v', label: 'Жағаға қатысты жылдамдық v', unit: 'м/с', digits: 2 },
    { key: 't', label: 'Өзеннен өту уақыты t = D/(v₁cos α)', unit: 'с', digits: 1 },
    { key: 'drift', label: 'Ағыспен ығысу (ағыс бойымен)', unit: 'м', digits: 1 },
    { key: 'path', label: 'Жағаға қатысты орын ауыстыру', unit: 'м', digits: 1 },
    { key: 'a0', label: 'Дәл қарсы өту бұрышы sin α₀ = v₂/v₁', unit: '°', digits: 1 },
  ], () => { const r = c(); return { ...r, a0: P.vr <= P.vb ? (Math.asin(P.vr / P.vb) * 180) / Math.PI : null }; });
  lab.charts();
  const chD = lab.chart({ title: 'Ағыспен ығысудың бұрышқа тәуелділігі', x: { label: 'α, °', min: -60, max: 75 }, y: { label: 'ығысу, м', minSpan: 60 }, series: [{ name: 'ығысу(α)', color: '#1f5fd1', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }, { name: '0', color: '#8a94a0', width: 1, dash: [4, 4] }] });
  const chT = lab.chart({ title: 'Өту уақытының бұрышқа тәуелділігі', x: { label: 'α, °', min: -60, max: 75 }, y: { label: 't, с', min: 0, minSpan: 60 }, series: [{ name: 't(α)', color: '#2b8a3e', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  lab.note('Қайықтың жағаға қатысты жылдамдығы — екі жылдамдықтың векторлық қосындысы: v⃗ = v⃗₁ + v⃗₂, мұндағы v⃗₁ — қайықтың суға қатысты жылдамдығы (қозғалтқыш немесе ескек), v⃗₂ — ағыс жылдамдығы. Өзеннен өту уақыты тек жағаға перпендикуляр құраушыға тәуелді: t = D/(v₁cos α), сондықтан ең тез өту үшін тұмсықты жағаға перпендикуляр бағыттау керек (α = 0), бірақ бұл кезде қайықты ағыс ығыстырады. Дәл қарсы жағаға өту үшін тұмсықты ағысқа қарсы sin α₀ = v₂/v₁ бұрышпен бұру керек (тек v₁ > v₂ болса мүмкін).');

  // ---------- жағалар, су ----------
  const grass = new THREE.MeshStandardMaterial({ color: 0x6f9a4f, roughness: 0.95 });
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2 * XL, 0.03, 0.12), grass); b.position.set(0, TABLE_Y + 0.015, s * (ZN + 0.06)); lab.add(b); }
  const flowT = lab.MAT.drawTexture(256, 256, (cx, w, h) => { cx.fillStyle = '#2f6fb0'; cx.fillRect(0, 0, w, h); let sd = 3; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); cx.strokeStyle = 'rgba(200,230,255,0.35)'; cx.lineWidth = 2; for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, L = 20 + r() * 40; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + L, y); cx.stroke(); } });
  flowT.tex.wrapS = flowT.tex.wrapT = THREE.RepeatWrapping; flowT.tex.repeat.set(6, 2);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2 * XL, WR), new THREE.MeshStandardMaterial({ map: flowT.tex, roughness: 0.2, metalness: 0.1 })); water.rotation.x = -Math.PI / 2; water.position.set(0, TABLE_Y + 0.012, 0); lab.add(water);
  lab.tag(water, 'Ағыс бағыты →', new THREE.Vector3(0.4, 0.03, 0.15));
  const pier = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.05), lab.MAT.wood({ tone: [150, 110, 70] })); pier.position.set(0, TABLE_Y + 0.02, ZN + 0.005); lab.add(pier);
  const flag = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.06, 8), lab.MAT.metal('steel')); flag.position.set(0, TABLE_Y + 0.06, -ZN - 0.02); lab.add(flag);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.018), new THREE.MeshBasicMaterial({ color: 0xd2382b, side: THREE.DoubleSide })); fl.position.set(0.015, TABLE_Y + 0.08, -ZN - 0.02); lab.add(fl);
  lab.tag(flag, 'Дәл қарсы нүкте', new THREE.Vector3(0, 0.07, 0));
  const scaleT = lab.tag(new THREE.Object3D(), 'Өзен ені 120 м', new THREE.Vector3(-0.62, Y + 0.03, 0));
  // ---------- қайық ----------
  const boat = new THREE.Group(); lab.add(boat);
  const hullShape = new THREE.Shape(); hullShape.moveTo(-0.03, -0.012); hullShape.lineTo(0.02, -0.012); hullShape.quadraticCurveTo(0.04, 0, 0.02, 0.012); hullShape.lineTo(-0.03, 0.012); hullShape.closePath();
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(hullShape, { depth: 0.012, bevelEnabled: false }), lab.MAT.painted(0xf2f2f2, 0.4)); hull.rotation.x = Math.PI / 2; hull.position.y = 0.012; boat.add(hull);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.004, 0.022), lab.MAT.painted(0xd2382b, 0.5)); seat.position.y = 0.013; boat.add(seat);
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.016, 0.01), lab.MAT.painted(0x1f2428, 0.5)); motor.position.set(-0.033, 0.01, 0); boat.add(motor);
  const arr = (col) => { const a = I.arrow({ color: col, radius: 0.0022 }); lab.add(a.group); return a; };
  const a1 = arr(0x1f5fd1), a2 = arr(0x2b8a3e), av = arr(0xd2382b);
  const t1 = lab.tag(new THREE.Object3D(), 'v₁', new THREE.Vector3()), t2 = lab.tag(new THREE.Object3D(), 'v₂', new THREE.Vector3()), tv = lab.tag(new THREE.Object3D(), 'v', new THREE.Vector3());
  const buf = new Float32Array(3 * 600), tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(buf, 3)); tg.setDrawRange(0, 0);
  const trail = new THREE.Line(tg, new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.01, gapSize: 0.006 })); trail.frustumCulled = false; lab.add(trail); let n = 0;
  let flow = 0;
  function init() { S.t = 0; S.done = false; n = 0; tg.setDrawRange(0, 0); lab.play(); curves(); }
  function curves() {
    const d = [], tt = []; for (let a = -60; a <= 75; a += 1) { const r = riverCross(P.vb, P.vr, a, D); d.push([a, r.drift]); tt.push([a, r.t]); }
    const r = c(); chD.set(0, d); chD.set(1, [[P.ang, r.drift]]); chD.set(2, [[-60, 0], [75, 0]]); chT.set(0, tt); chT.set(1, [[P.ang, r.t]]);
  }
  const pos = (tm) => { const r = c(); return new THREE.Vector3(r.vx * tm * K, Y, ZN - 0.01 - r.vy * tm * K * ((WR - 0.02) / WR)); };
  function tri() {
    const show = P.tri; [a1, a2, av].forEach((a) => (a.group.visible = show)); [t1, t2, tv].forEach((t) => (t.hidden = !show)); if (!show) return;
    const r = c(), o = boat.position.clone().add(new THREE.Vector3(0, 0.03, 0)), s = 0.03, al = (P.ang * Math.PI) / 180;
    const d1 = new THREE.Vector3(-Math.sin(al), 0, -Math.cos(al)), L1 = P.vb * s; a1.set(o, d1, L1);
    const e1 = o.clone().addScaledVector(d1, L1); if (P.vr > 0) { a2.set(e1, new THREE.Vector3(1, 0, 0), P.vr * s); a2.group.visible = true; } else a2.group.visible = false;
    const dv = new THREE.Vector3(r.vx, 0, -r.vy); av.set(o, dv.clone().normalize(), r.v * s);
    t1.offset.copy(o).addScaledVector(d1, L1 / 2).add(new THREE.Vector3(-0.02, 0.01, 0)); t1.set(`v₁ = ${fmt(P.vb, 1)} м/с`);
    t2.offset.copy(e1).add(new THREE.Vector3(P.vr * s / 2, 0.01, 0)); t2.set(`v₂ = ${fmt(P.vr, 1)} м/с`);
    tv.offset.copy(o).addScaledVector(dv.clone().normalize(), (r.v * s) / 2).add(new THREE.Vector3(0.02, 0.01, 0.01)); tv.set(`v = ${fmt(r.v, 2)} м/с`);
  }
  lab.onStep((dt) => {
    if (S.done) init();
    const r = c(), sp = r.t / 7; S.t = Math.min(r.t, S.t + dt * sp); flow += dt * P.vr * sp * K; flowT.tex.offset.x = -flow / ((2 * XL) / 6);
    const p = pos(S.t); boat.position.copy(p); boat.rotation.y = Math.PI / 2 + (P.ang * Math.PI) / 180;
    if (n < 600) { buf.set([p.x, Y + 0.004, p.z], 3 * n); n++; tg.setDrawRange(0, n); tg.attributes.position.needsUpdate = true; trail.computeLineDistances(); }
    tri();
    if (S.t >= r.t) { S.done = true; lab.pause(); }
  });
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0, Y, 0), r: 0.95, th: 0, ph: 0.02 });
  init(); boat.position.copy(pos(0)); tri();
}
