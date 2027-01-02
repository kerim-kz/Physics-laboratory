// Термодинамиканың бірінші заңы: цилиндрдегі бір атомды идеал газды тұрақты қысымда қыздыру.
// p = p₀ + mg/S (S = 100 см²), бастапқы көлем V₀ = 2 л, T₀ = 293 К. Изобаралық процесс: Q = ΔU + A', A' = pΔV, ΔU = 3/2·pΔV ⇒ A' = 0,4Q.
// Қыздырғыш қуаты P, тәжірибе 3 есе жылдамдатылған (2D нұсқадағыдай); Q = 1200 Дж-да тоқтайды.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { isobaricHeat, G_EARTH } from '../physics.js';

export const meta = {
  title: 'Термодинамиканың бірінші заңы: газдың жұмысы',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.2, 0), r: 0.85, th: 0.3, ph: 1.3 },
  tip: 'Газды қыздыр: берілген жылудың бір бөлігі ішкі энергияға, бір бөлігі жұмысқа кетеді · жүкті өзгертіп көр',
};
const S0 = 0.01, P0 = 101325, V0 = 0.002, T0 = 293, QMAX = 1200, Y = TABLE_Y + 0.06, RC = Math.sqrt(S0 / Math.PI), K = 0.5; // K: 1 м биіктік → 0,5 м макет (цилиндр ені 11,3 см → 5,6 см)

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'm', label: 'Поршень үстіндегі жүк', min: 0, max: 40, step: 5, value: 20, unit: 'кг', digits: 0 },
    { type: 'range', key: 'Pw', label: 'Қыздырғыш қуаты', min: 5, max: 40, step: 5, value: 15, unit: 'Вт', digits: 0 },
  ], () => { lab.pause(); init(); });
  const S = { Q: 0, t: 0, done: false };
  const calc = () => isobaricHeat(S.Q, P0 + (P.m * G_EARTH) / S0, V0, T0);
  lab.readouts([
    { key: 'p', label: 'Газ қысымы p = p₀ + mg/S (тұрақты)', unit: 'кПа', digits: 2 },
    { key: 'Q', label: 'Берілген жылу Q', unit: 'Дж', digits: 0 },
    { key: 'A', label: "Газдың жұмысы A' = pΔV", unit: 'Дж', digits: 0 },
    { key: 'dU', label: 'Ішкі энергия өзгерісі ΔU = 3/2·pΔV', unit: 'Дж', digits: 0 },
    { key: 'T', label: 'Газ температурасы', unit: '°C', digits: 1 },
    { key: 'h', label: 'Поршеньнің көтерілуі Δh', unit: 'см', digits: 2 },
  ], () => { const c = calc(); return { p: c.p / 1000, Q: S.Q, A: c.A, dU: c.dU, T: c.T - 273.15, h: (c.dV / S0) * 100 }; });
  lab.charts();
  const chE = lab.chart({ title: 'Энергия балансы: Q = ΔU + A\'', x: { label: 't, с', min: 0, minSpan: 10 }, y: { label: 'Дж', min: 0, minSpan: 100 }, series: [{ name: 'Q', color: '#d2382b', width: 2 }, { name: 'ΔU', color: '#e0a800', width: 2 }, { name: "A'", color: '#2f7fd1', width: 2 }] });
  const chP = lab.chart({ title: 'p–V диаграммасы (изобара); ауданы = жұмыс', x: { label: 'V, л', min: 0, max: 6 }, y: { label: 'p, кПа', min: 0, max: 160 }, series: [{ name: 'процесс', color: '#d2382b', width: 3 }, { name: "аудан A'", color: 'rgba(47,127,209,.5)', width: 1 }] });
  lab.note('Газға берілген жылу Q екі бөлікке бөлінеді: ішкі энергияның өсуіне ΔU (молекулалар жылдамырақ қозғалады, T артады) және газдың жұмысына A\' = pΔV (поршень жүкпен бірге көтеріледі). Бір атомды идеал газ тұрақты қысымда қызғанда ΔU = 3/2·pΔV, сондықтан Q = 5/2·pΔV: жылудың 40 %-ы жұмысқа, 60 %-ы ішкі энергияға кетеді — жүктің массасына тәуелсіз.');

  // ---------- қондырғы ----------
  const R = RC * K, cylH = 0.36, base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.06, 40), lab.MAT.painted(0x2f3a44)); base.position.set(0, TABLE_Y + 0.03, 0); lab.add(base);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.003, R + 0.003, cylH, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })); glass.position.set(0, Y + cylH / 2, 0); lab.add(glass);
  const gasM = new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, opacity: 0.12, depthWrite: false }); const gas = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1, 32), gasM); lab.add(gas);
  const coil = I.helix({ R: R * 0.6, wire: 0.0015, turns: 6, L: 0.02 }); coil.mesh.position.set(0, Y + 0.004, 0); coil.mesh.material = new THREE.MeshStandardMaterial({ color: 0x7a5030, emissive: 0x000000 }); lab.add(coil.mesh);
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.015, 40), lab.MAT.metal('aluminum')); lab.add(piston);
  const wts = new THREE.Group(); lab.add(wts);
  const scaleR = I.ruler({ length: 0.3, width: 0.025, vertical: true }); scaleR.group.position.set(R + 0.03, Y, 0.0); lab.add(scaleR.group);
  lab.tag(glass, 'Цилиндр (газ)', new THREE.Vector3(-R - 0.05, -0.05, 0)); lab.tag(coil.mesh, 'Қыздырғыш', new THREE.Vector3(-0.06, 0.0, 0.04));
  const wTag = lab.tag(wts, '', new THREE.Vector3(0.07, 0.02, 0));
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0025, 8, 6), new THREE.MeshStandardMaterial({ color: 0x2f7fd1 }), 50); dots.frustumCulled = false; lab.add(dots);
  const mol = []; for (let i = 0; i < 50; i++) mol.push({ r: Math.sqrt(Math.random()) * R * 0.9, a: Math.random() * 6.283, y: Math.random(), vr: Math.random() - 0.5, vy: Math.random() - 0.5 });
  const dm = new THREE.Object3D();
  function buildW() {
    wts.clear(); let yy = 0; const n = P.m / 5;
    for (let i = 0; i < n; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.85, R * 0.85, 0.012, 32), lab.MAT.metal('iron')); d.position.y = yy + 0.006; wts.add(d); yy += 0.0125; }
    wTag.set(P.m ? `Жүк ${P.m} кг` : 'Жүк жоқ'); wTag.offset.set(0.07, yy, 0);
  }
  function init() { S.Q = 0; S.t = 0; S.done = false; chE.clear(); buildW(); pv(); }
  function pv() { const c = calc(), V1 = V0 * 1000, V2 = (V0 + c.dV) * 1000, p = c.p / 1000; chP.set(0, [[V1, p], [V2, p]]); chP.set(1, [[V1, 0], [V1, p], [NaN, NaN], [V2, 0], [V2, p]]); }
  lab.onStep((dt) => {
    if (S.done) init();
    S.t += dt; S.Q = Math.min(QMAX, S.Q + P.Pw * dt * 3); const c = calc();
    chE.push(0, S.t, S.Q); chE.push(1, S.t, c.dU); chE.push(2, S.t, c.A); pv();
    if (S.Q >= QMAX) { S.done = true; lab.pause(); }
  });
  lab.onFrame((dt, t) => {
    const c = calc(), h0 = (V0 / S0) * K, hh = h0 + (c.dV / S0) * K, top = Y + 0.01 + hh;
    gas.scale.y = hh; gas.position.set(0, Y + 0.01 + hh / 2, 0); piston.position.set(0, top + 0.0075, 0); wts.position.set(0, top + 0.015, 0);
    const hot = Math.min(1, (c.T - T0) / 200); gasM.opacity = 0.08 + 0.2 * hot; gasM.color.setHSL(0.08 - 0.06 * hot, 0.9, 0.6);
    const on = lab.clock.running && !S.done; coil.mesh.material.emissive.setRGB(on ? 0.8 : 0, on ? 0.2 : 0, 0);
    const sp = Math.sqrt(c.T / T0);
    mol.forEach((q, i) => { q.y += q.vy * dt * 0.8 * sp; if (q.y < 0 || q.y > 1) { q.vy = -q.vy; q.y = Math.min(1, Math.max(0, q.y)); } q.a += q.vr * dt * 3 * sp; dm.position.set(Math.cos(q.a) * q.r, Y + 0.012 + q.y * (hh - 0.004), Math.sin(q.a) * q.r); dm.updateMatrix(); dots.setMatrixAt(i, dm.matrix); });
    dots.instanceMatrix.needsUpdate = true;
  });
  lab.onReset(init);
  init();
}
