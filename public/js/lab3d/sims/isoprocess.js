// Изопроцестер: поршеньді цилиндрдегі бір атомды идеал газ (ν = 0,1 моль, V₀ = 2 л, T₀ = 300 К).
// Изотермалық (су моншасы, T = const): pV = const, A = νRT ln(V/V₀), ΔU = 0. Изобаралық (поршеньде жүк, p = const): V/T = const, A = pΔV.
// Изохоралық (поршень штифтпен бекітілген, V = const): p/T = const, A = 0. ΔU = (3/2)νRΔT, Q = ΔU + A (термодинамиканың I заңы).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { isoState } from '../physics.js';

export const meta = {
  title: 'Изопроцестер: Бойль — Мариотт, Гей-Люссак, Шарль заңдары',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.27, 0), r: 1.05, th: 0.2, ph: 1.3 },
  tip: 'Процесті таңдап, «Бастау» бас · газдың күйі үш графикте де қалай өзгереді? Жұмыс p–V графигінің астындағы ауданға тең',
};
const PROC = { T: ['Изотермалық (T = const)', 'Бойль — Мариотт: pV = const'], p: ['Изобаралық (p = const)', 'Гей-Люссак: V/T = const'], V: ['Изохоралық (V = const)', 'Шарль: p/T = const'] };
const RC = 0.05, AREA = Math.PI * RC * RC, Y = TABLE_Y + 0.07;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'proc', label: 'Процесс', value: 'T', options: Object.keys(PROC).map((k) => [k, PROC[k][0]]) },
    { type: 'select', key: 'dir', label: 'Бағыты', value: 'up', options: [['up', 'Ұлғаю / қыздыру'], ['down', 'Сығылу / суыту']] },
  ], () => { lab.pause(); init(); });
  const S = { s: 0, done: false };
  const st = () => isoState(P.proc, P.dir, S.s);
  lab.readouts([
    { key: 'law', label: 'Заң' },
    { key: 'p', label: 'Қысым p', unit: 'кПа', digits: 1 },
    { key: 'V', label: 'Көлем V', unit: 'л', digits: 2 },
    { key: 'T', label: 'Температура T', unit: 'К', digits: 0 },
    { key: 'inv', label: 'Тұрақты шама' },
    { key: 'A', label: 'Газдың жұмысы A', unit: 'Дж', digits: 1 },
    { key: 'dU', label: 'Ішкі энергияның өзгерісі ΔU = (3/2)νRΔT', unit: 'Дж', digits: 1 },
    { key: 'Q', label: 'Жылу мөлшері Q = ΔU + A', unit: 'Дж', digits: 1 },
  ], () => { const q = st(); return { law: PROC[P.proc][1], p: q.p / 1000, V: q.V * 1000, T: q.T, inv: P.proc === 'T' ? `pV = ${fmt(q.p * q.V, 1)} Дж` : P.proc === 'p' ? `V/T = ${fmt((q.V * 1e6) / q.T, 3)} см³/К` : `p/T = ${fmt(q.p / q.T, 1)} Па/К`, A: q.A, dU: q.dU, Q: q.Q }; });
  lab.charts();
  const mk = (title, xl, yl, x, y) => lab.chart({ title, x: { label: xl, ...x }, y: { label: yl, ...y }, series: [{ name: 'процесс', color: '#d2382b', width: 2.5 }, { name: 'басқа изотермалар / изобаралар', color: '#8a94a0', dash: [4, 4], width: 1 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  const cPV = mk('p–V диаграммасы', 'V, л', 'p, кПа', { min: 0, max: 4 }, { min: 0, max: 250 }), cVT = mk('V–T диаграммасы', 'T, К', 'V, л', { min: 0, max: 500 }, { min: 0, max: 4 }), cPT = mk('p–T диаграммасы', 'T, К', 'p, кПа', { min: 0, max: 500 }, { min: 0, max: 250 });
  lab.note('Газдың үш параметрінің (p, V, T) біреуі тұрақты болғанда қалған екеуі қарапайым заңмен байланысады. Изотермалық процесте pV = const (p–V графигінде гипербола), газдың ішкі энергиясы өзгермейді: алған жылуы түгел жұмысқа кетеді (Q = A). Изобаралық процесте V ~ T (түзу, жалғасы абсолют нөлге барады), жылудың бір бөлігі жұмысқа, бір бөлігі ішкі энергияға кетеді. Изохоралық процесте p ~ T, газ жұмыс атқармайды, Q = ΔU. Газдың жұмысы — p–V графигінің астындағы аудан.');

  // ---------- цилиндр, поршень ----------
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.05, 40), lab.MAT.painted(0x2f3a44)); base.position.set(0, TABLE_Y + 0.025, 0); lab.add(base);
  const cylH = 0.5, glass = new THREE.Mesh(new THREE.CylinderGeometry(RC + 0.003, RC + 0.003, cylH, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })); glass.position.set(0, Y + cylH / 2, 0); lab.add(glass);
  const gas = new THREE.Mesh(new THREE.CylinderGeometry(RC, RC, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.18, depthWrite: false })); lab.add(gas);
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(RC, RC, 0.016, 40), new THREE.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 0.6, roughness: 0.35 })); lab.add(piston);
  const prod = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.2, 12), lab.MAT.metal('chrome')); lab.add(prod);
  const weight = new THREE.Group(); for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 32), lab.MAT.metal('iron')); d.position.y = 0.01 + i * 0.021; weight.add(d); } lab.add(weight);
  const pins = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 10), new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.4 })); m.rotation.z = Math.PI / 2; m.userData.s = s; lab.add(m); return m; });
  const coil = I.helix({ R: RC * 0.6, wire: 0.0015, turns: 6, L: 0.02 }); coil.mesh.position.set(0, Y + 0.004, 0); coil.mesh.material = new THREE.MeshStandardMaterial({ color: 0x7a5030, emissive: 0x000000 }); lab.add(coil.mesh);
  const bath = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 40, 1, true), lab.MAT.glass(lab.quality)); bath.position.set(0, TABLE_Y + 0.05 + 0.21, 0); lab.add(bath);
  const bathW = new THREE.Mesh(new THREE.CylinderGeometry(0.107, 0.107, 0.38, 40), lab.MAT.liquid(lab.quality)); bathW.position.set(0, TABLE_Y + 0.05 + 0.19, 0); lab.add(bathW);
  const gauge = I.meter({ kind: 'V', max: 250, minor: 10, labels: 50, unitLabel: 'кПа' }); gauge.group.position.set(0.18, TABLE_Y, 0.02); gauge.group.rotation.y = -0.35; lab.add(gauge.group);
  const th = I.thermometer({ L: 0.24, min: 0, max: 250 }); th.group.position.set(-0.15, TABLE_Y, 0.03); lab.add(th.group);
  const tube = I.wire({ color: 0x333333, radius: 0.002 }); lab.add(tube.group);
  const bathT = lab.tag(bath, 'Су моншасы (T = const)', new THREE.Vector3(-0.13, 0.15, 0)); lab.tag(gauge.group, 'Манометр', new THREE.Vector3(0, 0.16, 0)); lab.tag(th.group, 'Термометр, °C', new THREE.Vector3(0, 0.27, 0));
  const procT = lab.tag(glass, '', new THREE.Vector3(0, cylH / 2 + 0.06, 0));
  const NP = 60, mol = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0035, 8, 6), new THREE.MeshStandardMaterial({ color: 0x1f5fd1 }), NP); mol.frustumCulled = false; lab.add(mol);
  let sd = 3; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); const M = Array.from({ length: NP }, () => ({ x: new THREE.Vector3((rnd() - 0.5) * RC, rnd(), (rnd() - 0.5) * RC), v: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize() }));

  function init() { S.s = 0; S.done = false; [cPV, cVT, cPT].forEach((c) => c.clear()); guides(); }
  function guides() {
    const a = [], b = [], c = [];
    const s0 = isoState(P.proc, P.dir, 0), nR = s0.p * s0.V / s0.T; // νR
    if (P.proc === 'T') for (const T of [200, 400]) { for (let V = 0.6; V <= 4; V += 0.05) a.push([V, (nR * T) / (V / 1000) / 1000]); a.push([NaN, NaN]); }
    if (P.proc === 'p') for (const p of [60e3, 200e3]) { b.push([0, 0], [500, (nR * 500) / p * 1000], [NaN, NaN]); }
    if (P.proc === 'V') for (const V of [1e-3, 3e-3]) { c.push([0, 0], [500, (nR * 500) / V / 1000], [NaN, NaN]); }
    cPV.set(1, a); cVT.set(1, b); cPT.set(1, c);
    // изобара/изохора түзулерінің абсолют нөлге жалғасуы
    if (P.proc === 'p') cVT.set(1, b.concat([[0, 0], [s0.T, s0.V * 1000]])); if (P.proc === 'V') cPT.set(1, c.concat([[0, 0], [s0.T, s0.p / 1000]]));
  }
  lab.onStep((dt) => {
    if (S.done) init();
    S.s = Math.min(1, S.s + dt * 0.2); const q = st();
    cPV.push(0, q.V * 1000, q.p / 1000); cVT.push(0, q.T, q.V * 1000); cPT.push(0, q.T, q.p / 1000);
    cPV.set(2, [[q.V * 1000, q.p / 1000]]); cVT.set(2, [[q.T, q.V * 1000]]); cPT.set(2, [[q.T, q.p / 1000]]);
    if (S.s >= 1) { S.done = true; lab.pause(); }
  });
  const dm = new THREE.Object3D();
  lab.onFrame((rdt) => {
    const q = st(), hh = q.V / AREA, top = Y + 0.01 + hh, run = lab.clock.running && !S.done;
    gas.scale.y = hh; gas.position.set(0, Y + 0.01 + hh / 2, 0); piston.position.set(0, top + 0.008, 0); prod.position.set(0, top + 0.016 + 0.1, 0);
    weight.visible = P.proc === 'p'; weight.position.set(0, top + 0.016, 0); prod.visible = P.proc !== 'p';
    pins.forEach((m) => { m.visible = P.proc === 'V'; m.position.set(m.userData.s * (RC + 0.02), top + 0.024, 0); });
    const heatOn = run && P.proc !== 'T' && P.dir === 'up', coolOn = run && P.proc !== 'T' && P.dir === 'down';
    coil.mesh.material.emissive.setRGB(heatOn ? 0.8 : 0, heatOn ? 0.2 : 0, coolOn ? 0.5 : 0);
    bath.visible = bathW.visible = P.proc === 'T'; bathT.hidden = !bath.visible;
    gauge.update(q.p / 1000, rdt); th.set(q.T - 273.15);
    tube.set(new THREE.Vector3(RC + 0.003, Y + 0.02, 0), gauge.terms ? gauge.terms[0].getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0.18, TABLE_Y + 0.05, 0.02), TABLE_Y);
    procT.set(PROC[P.proc][0]); procT.offset.set(0, hh + 0.06 - cylH / 2, 0);
    const sp = 0.25 * Math.sqrt(q.T / 300);
    M.forEach((m, i) => { m.x.addScaledVector(m.v, sp * rdt * 3); if (Math.abs(m.x.x) > RC * 0.45 || Math.abs(m.x.z) > RC * 0.45) { m.v.x *= Math.abs(m.x.x) > RC * 0.45 ? -1 : 1; m.v.z *= Math.abs(m.x.z) > RC * 0.45 ? -1 : 1; m.x.x = Math.max(-RC * 0.45, Math.min(RC * 0.45, m.x.x)); m.x.z = Math.max(-RC * 0.45, Math.min(RC * 0.45, m.x.z)); } if (m.x.y < 0 || m.x.y > 1) { m.v.y *= -1; m.x.y = Math.max(0, Math.min(1, m.x.y)); } dm.position.set(m.x.x, Y + 0.012 + m.x.y * (hh - 0.004), m.x.z); dm.updateMatrix(); mol.setMatrixAt(i, dm.matrix); });
    mol.instanceMatrix.needsUpdate = true;
  });
  lab.onReset(init);
  init();
}
