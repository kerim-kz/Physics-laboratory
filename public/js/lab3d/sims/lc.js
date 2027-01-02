// Тербелмелі контур: конденсатор (U₀ = 10 В-қа дейін зарядталған) катушкаға қосылады: L·q̈ + R·q̇ + q/C = 0.
// Период T = 2π√(LC) (R = 0), өшетін тербелісте ω = √(1/(LC) − (R/2L)²). Уақыт 100 есе баяулатылған — оқулар нақты уақытпен.
// Электр өрісінің энергиясы q²/(2C) ↔ магнит өрісінің энергиясы Li²/2 алмасады.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { lcStep } from '../physics.js';

export const meta = {
  title: 'Тербелмелі контур (LC)',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.08, 0), r: 0.85, th: 0.15, ph: 1.1 },
  tip: '«Бастау» — зарядталған конденсатор катушкаға қосылады · энергия электр өрісінен магнит өрісіне және кері ауысады · уақыт 100 есе баяулатылған',
};
const U0 = 10, SLOW = 100, Y = TABLE_Y;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'L', label: 'Индуктивтілік L', min: 0.1, max: 2, step: 0.1, value: 0.5, unit: 'Гн', digits: 1 },
    { type: 'range', key: 'C', label: 'Сыйымдылық C', min: 10, max: 200, step: 10, value: 50, unit: 'мкФ', digits: 0 },
    { type: 'range', key: 'R', label: 'Кедергі R', min: 0, max: 60, step: 2, value: 0, unit: 'Ом', digits: 0 },
  ], () => { lab.pause(); init(); });
  const S = {};
  const Cf = () => P.C * 1e-6, T0 = () => 2 * Math.PI * Math.sqrt(P.L * Cf());
  lab.readouts([
    { key: 'T', label: 'Период T = 2π√(LC)', unit: 'мс', digits: 2 },
    { key: 'Tm', label: 'Өлшенген период (нөлден өтулер)', unit: 'мс', digits: 2 },
    { key: 'nu', label: 'Жиілік ν = 1/T', unit: 'Гц', digits: 1 },
    { key: 'q', label: 'Заряд q', unit: 'мкКл', digits: 0 },
    { key: 'i', label: 'Ток i', unit: 'мА', digits: 1 },
    { key: 'we', label: 'Электр өрісі энергиясы q²/2C', unit: 'мДж', digits: 2 },
    { key: 'wm', label: 'Магнит өрісі энергиясы Li²/2', unit: 'мДж', digits: 2 },
  ], () => ({ T: T0() * 1000, Tm: S.Tm ? S.Tm * 1000 : null, nu: 1 / T0(), q: S.q * 1e6, i: S.i * 1000, we: (S.q ** 2 / (2 * Cf())) * 1000, wm: ((P.L * S.i ** 2) / 2) * 1000 }));
  lab.charts();
  const ch = lab.chart({ title: 'Заряд пен токтың тербелісі (нақты уақыт)', x: { label: 't, мс', min: 0, window: 100 }, y: { label: 'q/q₀, i/i_max', min: -1.05, max: 1.05 }, series: [{ name: 'q / q₀', color: '#1f5fd1', width: 2 }, { name: 'i / i_max', color: '#d2382b', width: 2 }] });
  const chW = lab.chart({ title: 'Энергиялар', x: { label: 't, мс', min: 0, window: 100 }, y: { label: 'W, мДж', min: 0, minSpan: 1 }, series: [{ name: 'электр өрісі', color: '#1f5fd1', width: 2 }, { name: 'магнит өрісі', color: '#d2382b', width: 2 }, { name: 'толық', color: '#222', width: 1.5, dash: [5, 4] }] });
  lab.note('Конденсатор катушка арқылы разрядталғанда ток бірден өспейді (өздік индукция), конденсатор толық разрядталған сәтте ток ең үлкен — энергия түгел катушканың магнит өрісінде. Содан кейін ток конденсаторды кері таңбамен зарядтайды. Период T = 2π√(LC) (Томсон формуласы): L немесе C 4 есе артса, период 2 есе артады. R ≠ 0 болса, энергия жылуға айналып, тербеліс өшеді.');

  // ---------- конденсатор (жазық, пластиналары тік) ----------
  const cap = new THREE.Group(); cap.position.set(-0.2, Y, 0); lab.add(cap);
  const cbase = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.1), lab.MAT.wood({ tone: [196, 150, 98] })); cbase.position.y = 0.006; cap.add(cbase);
  const PL = 0.08, GAP = 0.035, plates = [-1, 1].map((s) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.003, PL, PL), lab.MAT.metal('aluminum')); p.position.set((s * GAP) / 2, 0.012 + PL / 2 + 0.006, 0); cap.add(p); const leg = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.008, 0.02), lab.MAT.plastic(0x1d2226)); leg.position.set((s * GAP) / 2, 0.016, 0); cap.add(leg); return p; });
  const NQ = 40, qd = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0025, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), NQ * 2); qd.frustumCulled = false; cap.add(qd);
  const eLines = []; for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0008, 0.0008, GAP - 0.004, 6), new THREE.MeshBasicMaterial({ color: 0x3a7bff, transparent: true, opacity: 0, depthWrite: false })); l.rotation.z = Math.PI / 2; l.position.set(0, 0.018 + PL / 2 + ((i % 3) - 1) * 0.025, (Math.floor(i / 3) - 1) * 0.025); cap.add(l); eLines.push(l); }
  lab.tag(cap, 'Конденсатор C', new THREE.Vector3(0, 0.13, 0));
  // ---------- катушка ----------
  const coilG = new THREE.Group(); coilG.position.set(0.18, Y, 0); lab.add(coilG);
  const former = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.13, 32), lab.MAT.plastic(0xe7e3d6)); former.rotation.z = Math.PI / 2; former.position.y = 0.045; coilG.add(former);
  const hx = I.helix({ R: 0.025, wire: 0.0018, turns: 26, L: 0.11 }); hx.mesh.rotation.z = -Math.PI / 2; hx.mesh.position.set(0.055, 0.045, 0); hx.mesh.material = lab.MAT.metal('copper'); coilG.add(hx.mesh);
  [-1, 1].forEach((s) => { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.006, 32), lab.MAT.plastic(0x2f3a44)); f.rotation.z = Math.PI / 2; f.position.set(s * 0.065, 0.045, 0); coilG.add(f); const ft = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.06), lab.MAT.plastic(0x2f3a44)); ft.position.set(s * 0.065, 0.006, 0); coilG.add(ft); });
  const bLoops = []; for (let i = 0; i < 4; i++) { const r = 0.05 + i * 0.018, t = new THREE.Mesh(new THREE.TorusGeometry(1, 0.0012, 6, 64), new THREE.MeshBasicMaterial({ color: 0xd2382b, transparent: true, opacity: 0, depthWrite: false })); t.scale.set(0.09 + i * 0.03, r, 1); t.position.y = 0.045; coilG.add(t); bLoops.push(t); }
  lab.tag(coilG, 'Катушка L', new THREE.Vector3(0, 0.13, 0));
  const rB = I.resistorBoard(10); rB.group.position.set(0, Y, 0.16); lab.add(rB.group); const rT = lab.tag(rB.group, '', new THREE.Vector3(0, 0.06, 0));
  const gm = I.meter({ kind: 'A', min: -50, max: 50, minor: 5, labels: 25, unitLabel: 'мА' }); gm.group.position.set(0.0, Y, -0.15); lab.add(gm.group);
  lab.tag(gm.group, 'Миллиамперметр (нөлі ортада)', new THREE.Vector3(0, 0.17, 0));
  // энергия бағандары
  const barE = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1, 0.025), new THREE.MeshStandardMaterial({ color: 0x1f5fd1 })), barM = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1, 0.025), new THREE.MeshStandardMaterial({ color: 0xd2382b })); lab.add(barE, barM);
  const bE = lab.tag(barE, 'W_э', new THREE.Vector3()), bM = lab.tag(barM, 'W_м', new THREE.Vector3());
  const W = [0, 1, 2, 3].map(() => { const w = I.wire({ color: 0xb71c1c, slack: 1.15 }); lab.add(w.group); return w; });

  function init() { S.q = Cf() * U0; S.i = 0; S.t = 0; S.z = []; S.Tm = null; S.qPrev = S.q; ch.clear(); chW.clear(); rT.set(`R = ${P.R} Ом`); rB.setR(P.R); }
  lab.onStep((dt) => {
    const h = dt / SLOW, n = 40; for (let k = 0; k < n; k++) { const q0 = S.q; lcStep(S, P.L, Cf(), P.R, h / n); if (q0 > 0 && S.q <= 0) { S.z.push(S.t); if (S.z.length >= 2) S.Tm = S.z[S.z.length - 1] - S.z[S.z.length - 2]; } }
    const q0 = Cf() * U0, im = q0 / Math.sqrt(P.L * Cf());
    ch.push(0, S.t * 1000, S.q / q0); ch.push(1, S.t * 1000, S.i / im);
    const we = (S.q ** 2 / (2 * Cf())) * 1000, wm = ((P.L * S.i ** 2) / 2) * 1000; chW.push(0, S.t * 1000, we); chW.push(1, S.t * 1000, wm); chW.push(2, S.t * 1000, we + wm);
  });
  const dm = new THREE.Object3D();
  lab.onFrame((rdt) => {
    const q0 = Cf() * U0, f = S.q / q0, im = q0 / Math.sqrt(P.L * Cf()), g = S.i / im, n = Math.round(Math.abs(f) * NQ);
    for (let k = 0; k < NQ * 2; k++) { const side = k < NQ ? -1 : 1, j = k % NQ, pos = side * Math.sign(f || 1) < 0; dm.position.set((side * GAP) / 2 - side * 0.003, 0.018 + PL * (0.1 + 0.8 * ((j * 7) % 10) / 10), PL * (-0.4 + 0.8 * ((j * 3) % 8) / 8)); dm.scale.setScalar(j < n ? 1 : 0.0001); dm.updateMatrix(); qd.setMatrixAt(k, dm.matrix); qd.setColorAt(k, new THREE.Color(pos ? 0xd2382b : 0x1f5fd1)); }
    qd.instanceMatrix.needsUpdate = true; if (qd.instanceColor) qd.instanceColor.needsUpdate = true;
    eLines.forEach((l) => (l.material.opacity = 0.9 * Math.abs(f)));
    bLoops.forEach((l) => (l.material.opacity = 0.85 * Math.abs(g)));
    gm.update(S.i * 1000, rdt);
    const we = f * f, wm = g * g; barE.scale.y = Math.max(0.001, 0.15 * we); barE.position.set(-0.38, Y + barE.scale.y / 2, 0.1); barM.scale.y = Math.max(0.001, 0.15 * wm); barM.position.set(-0.34, Y + barM.scale.y / 2, 0.1);
    bE.offset.set(0, barE.scale.y / 2 + 0.02, 0); bM.offset.set(0, barM.scale.y / 2 + 0.02, 0);
    const cw = (x, y, z) => cap.localToWorld(new THREE.Vector3(x, y, z)), kw = (x) => coilG.localToWorld(new THREE.Vector3(x, 0.045, 0));
    W[0].set(cw(-GAP / 2, 0.02, 0.04), gm.terms ? gm.terms[0].getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(-0.02, Y + 0.02, -0.15), Y);
    W[1].set(gm.terms ? gm.terms[1].getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0.02, Y + 0.02, -0.15), kw(-0.055), Y);
    W[2].set(kw(0.055), rB.terms ? rB.terms[1].getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0.04, Y + 0.02, 0.16), Y);
    W[3].set(rB.terms ? rB.terms[0].getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(-0.04, Y + 0.02, 0.16), cw(GAP / 2, 0.02, 0.04), Y);
  });
  lab.onReset(init);
  init();
}
