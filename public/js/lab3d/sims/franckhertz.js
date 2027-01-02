// Франк — Герц тәжірибесі: сынап буы бар түтікте катодтан шыққан электрондар тор мен катод арасындағы U кернеумен үдетіледі.
// Энергиясы 4,9 эВ-қа жеткенде электрон сынап атомымен серпімсіз соқтығысып, энергиясын атомға береді → анод тогы кемиді.
// Анод тогы I(U) — 2D нұсқадағы сапалық модель (салыстырмалы бірлік): максимумдар арасы 4,9 В. Электрон қозғалысы баяулатылған.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { fhCurrent, FH_E1, H_PL } from '../physics.js';

export const meta = {
  title: 'Франк — Герц тәжірибесі',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.14, 0), r: 0.85, th: 0.15, ph: 1.3 },
  tip: 'Үдетуші кернеуді біртіндеп арттырып, анод тогын бақыла · ток қай кернеулерде күрт кемиді? Максимумдар арасы неге 4,9 В?',
};
const Y = TABLE_Y + 0.2, XC = -0.17, XG = 0.13, XA = 0.17, RT = 0.034, MAXE = 160, NAT = 46;
const C_LIGHT = 2.998e8, QE = 1.602e-19;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'U', label: 'Үдетуші кернеу U', min: 0, max: 20, step: 0.1, value: 6, unit: 'В', digits: 1 },
  ], () => rec());
  const S = { e: [], glow: [], pts: new Map() };
  lab.readouts([
    { key: 'I', label: 'Анод тогы (салыстырмалы бірлік)', digits: 2 },
    { key: 'n', label: 'Бір электронның серпімсіз соқтығысу саны', digits: 0 },
    { key: 'lam', label: 'Қозған атом шығаратын УК сәуле λ = hc/(e·4,9 В)', unit: 'нм', digits: 0 },
  ], () => ({ I: fhCurrent(P.U), n: Math.floor(P.U / FH_E1), lam: ((H_PL * C_LIGHT) / (QE * FH_E1)) * 1e9 }));
  lab.charts();
  const ch = lab.chart({ title: 'Анод тогының үдетуші кернеуге тәуелділігі I(U)', x: { label: 'U, В', min: 0, max: 20 }, y: { label: 'I, салыст. бірл.', min: 0, max: 5.6 }, series: [{ name: 'толық қисық', color: '#8a94a0', dash: [4, 4], width: 1.2 }, { name: 'өлшенген нүктелер', color: '#d2382b', width: 0, dots: true }, { name: 'U = 4,9; 9,8; 14,7 В', color: '#7a3fb0', dash: [3, 4], width: 1 }] });
  lab.note('Электрон энергиясы 4,9 эВ-тан аз болса, ол сынап атомымен серпімді соқтығысады (энергиясын жоғалтпайды). 4,9 эВ-қа жеткенде атомды қоздырып, энергиясын түгел береді — торға жете алмай, анод тогы кемиді. Кернеу арта берсе, электрон 4,9 эВ-ты қайта жинап, екінші, үшінші рет соқтығысады: ток максимумдары бір-бірінен 4,9 В қашықтықта қайталанады. Бұл атом энергиясының кванттталғанын (дискретті деңгейлерді) дәлелдейді. Қозған атом λ ≈ 253 нм ультракүлгін фотон шығарады — көзге көрінбейді; суреттегі күлгін жарқыл шартты.');

  // ---------- түтік ----------
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(RT, RT, XA - XC + 0.06, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xf4f8ff, transparent: true, opacity: 0.18, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
  glass.rotation.z = Math.PI / 2; glass.position.set((XC + XA) / 2, Y, 0); lab.add(glass);
  for (const x of [XC - 0.03, XA + 0.03]) { const cap = new THREE.Mesh(new THREE.SphereGeometry(RT, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass.material); cap.rotation.z = x < 0 ? Math.PI / 2 : -Math.PI / 2; cap.position.set(x, Y, 0); lab.add(cap); }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.03, 24), lab.MAT.plastic(0x2b2f33)); base.rotation.z = Math.PI / 2; base.position.set(XC - 0.07, Y, 0); lab.add(base);
  const cath = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0x552200, emissive: 0xff6a1a, emissiveIntensity: 1.2 })); cath.position.set(XC, Y, 0); lab.add(cath);
  const grid = new THREE.Group(); grid.position.set(XG, Y, 0); lab.add(grid);
  for (let i = -3; i <= 3; i++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, 0.05, 6), lab.MAT.metal('steel')); w.position.z = i * 0.007; grid.add(w); }
  const anode = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.05, 0.05), lab.MAT.metal('steel')); anode.position.set(XA, Y, 0); lab.add(anode);
  lab.tag(cath, 'Катод (қыздырылған)', new THREE.Vector3(0, 0.055, 0)); lab.tag(grid, 'Тор', new THREE.Vector3(0, 0.055, 0)); lab.tag(anode, 'Анод', new THREE.Vector3(0.01, -0.05, 0));
  lab.tag(glass, 'Сынап буы бар түтік', new THREE.Vector3(0, -0.06, 0.04));
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.1), lab.MAT.painted(0x2f3a44)); stand.position.set(0, TABLE_Y + 0.01, 0); lab.add(stand);
  for (const x of [XC - 0.04, XA + 0.02]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, Y - RT - TABLE_Y - 0.02, 12), lab.MAT.metal('chrome')); p.position.set(x, (Y - RT + TABLE_Y + 0.02) / 2, 0); lab.add(p); }
  // атомдар
  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const atomM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0032, 10, 8), lab.MAT.metal('chrome'), NAT); atomM.frustumCulled = false;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < NAT; i++) { const r = Math.sqrt(rnd()) * RT * 0.8, a = rnd() * 6.283; dummy.position.set(XC + 0.015 + rnd() * (XG - XC - 0.03), Y + r * Math.cos(a), r * Math.sin(a)); dummy.scale.setScalar(1); dummy.updateMatrix(); atomM.setMatrixAt(i, dummy.matrix); }
  lab.add(atomM);
  // электрондар және жарқылдар
  const eM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0022, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAXE); eM.frustumCulled = false; eM.count = 0; lab.add(eM);
  const gM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.005, 12, 8), new THREE.MeshBasicMaterial({ color: 0x9a5cff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }), 60); gM.frustumCulled = false; gM.count = 0; lab.add(gM);
  const col = new THREE.Color();
  // аспаптар
  const psu = I.powerSupply(); psu.group.position.set(-0.34, TABLE_Y, 0.16); psu.group.rotation.y = 0.5; lab.add(psu.group);
  const vm = I.meter({ kind: 'V', max: 20, minor: 0.5, labels: 5, unitLabel: 'V' }); vm.group.position.set(-0.05, TABLE_Y, 0.2); lab.add(vm.group);
  const am = I.meter({ kind: 'A', max: 6, minor: 0.2, labels: 1, unitLabel: 'I, салыст.' }); am.group.position.set(0.2, TABLE_Y, 0.2); am.group.rotation.y = -0.2; lab.add(am.group);
  lab.tag(vm.group, 'Вольтметр (U)', new THREE.Vector3(0, 0.14, 0)); lab.tag(am.group, 'Анод тогы', new THREE.Vector3(0, 0.14, 0));

  lab.onStep((dt) => {
    const U = P.U, n = Math.floor(10 * dt + Math.random());
    for (let i = 0; i < n && S.e.length < MAXE; i++) S.e.push({ x: 0, lost: 0, y: (Math.random() - 0.5) * 1.5, z: (Math.random() - 0.5) * 1.5, E: 0 });
    for (const e of S.e) {
      e.x += dt * 0.35; e.E = U * e.x - e.lost;
      if (e.E >= FH_E1 && Math.random() < dt * 25) { e.lost += FH_E1; e.E -= FH_E1; if (S.glow.length < 60) S.glow.push({ x: e.x, y: e.y, z: e.z, a: 1 }); }
    }
    S.e = S.e.filter((e) => e.x < 1);
    for (const g of S.glow) g.a -= dt * 1.5; S.glow = S.glow.filter((g) => g.a > 0);
  });
  const xOf = (x) => XC + 0.008 + x * (XA - XC - 0.012);
  lab.onFrame((dt) => {
    S.e.forEach((e, i) => {
      dummy.position.set(xOf(e.x), Y + e.y * RT * 0.55, e.z * RT * 0.55); dummy.scale.setScalar(1); dummy.updateMatrix(); eM.setMatrixAt(i, dummy.matrix);
      const f = Math.min(1, Math.max(0, e.E) / FH_E1); eM.setColorAt(i, col.setRGB((40 + 200 * f) / 255, (120 + 60 * f) / 255, 1));
    });
    eM.count = S.e.length; eM.instanceMatrix.needsUpdate = true; if (eM.instanceColor) eM.instanceColor.needsUpdate = true;
    S.glow.forEach((g, i) => { dummy.position.set(xOf(g.x), Y + g.y * RT * 0.55, g.z * RT * 0.55); dummy.scale.setScalar(0.4 + g.a); dummy.updateMatrix(); gM.setMatrixAt(i, dummy.matrix); });
    gM.count = S.glow.length; gM.instanceMatrix.needsUpdate = true;
    psu.setU(Math.min(12, P.U * 0.6)); vm.update(P.U, dt); am.update(fhCurrent(P.U), dt);
  });
  function rec() {
    S.pts.set(P.U.toFixed(1), fhCurrent(P.U));
    ch.set(1, [...S.pts.entries()].map(([u, i]) => [+u, i]).sort((a, b) => a[0] - b[0]));
  }
  const full = []; for (let u = 0; u <= 20.001; u += 0.05) full.push([u, fhCurrent(u)]); ch.set(0, full);
  const vl = []; for (const v of [4.9, 9.8, 14.7]) vl.push([v, 0], [v, 5.6], [NaN, NaN]); ch.set(2, vl);
  lab.onReset(() => { S.e = []; S.glow = []; S.pts.clear(); ch.set(1, []); rec(); });
  lab.view('Түтік (жақын)', { target: new THREE.Vector3(0, Y, 0), r: 0.38, th: 0, ph: 1.45 });
  rec(); lab.play();
}
