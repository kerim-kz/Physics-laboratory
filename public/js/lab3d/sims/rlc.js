// Тізбектей жалғанған RLC тізбегі: Ом заңы I = U/Z, кедергілер үшбұрышы және кернеулердің векторлық диаграммасы (physics.js: rlc).
// Генератор әсерлік кернеу U береді; амперметр мен үш вольтметр әсерлік мәндерді көрсетеді. U_R + U_L + U_C ≠ U — кернеулер векторлық қосылады.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { rlc } from '../physics.js';

const Y = TABLE_Y;
export const meta = {
  title: 'Айнымалы токтың тізбектей RLC тізбегі',
  view: { target: new THREE.Vector3(0, Y + 0.06, 0), r: 1.3, th: 0, ph: 1.05 },
  tip: 'Жиілікті немесе сыйымдылықты өзгертіп, вольтметрлердің көрсетуін бақыла · U_R + U_L + U_C ≠ U, өйткені кернеулер векторлық қосылады',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'U', label: 'Әсерлік кернеу U', min: 10, max: 220, step: 10, value: 100, unit: 'В', digits: 0 },
    { type: 'range', key: 'f', label: 'Жиілік ν', min: 10, max: 300, step: 5, value: 50, unit: 'Гц', digits: 0 },
    { type: 'range', key: 'R', label: 'R', min: 10, max: 200, step: 5, value: 40, unit: 'Ом', digits: 0 },
    { type: 'range', key: 'L', label: 'L', min: 0.05, max: 1, step: 0.05, value: 0.3, unit: 'Гн', digits: 2 },
    { type: 'range', key: 'C', label: 'C', min: 5, max: 200, step: 5, value: 50, unit: 'мкФ', digits: 0 },
  ], () => update());
  const c = (nu = P.f) => rlc({ U: P.U, R: P.R, L: P.L, C: P.C * 1e-6, nu });
  lab.readouts([
    { key: 'XL', label: 'X_L = ωL', unit: 'Ом', digits: 1 },
    { key: 'XC', label: 'X_C = 1/(ωC)', unit: 'Ом', digits: 1 },
    { key: 'Z', label: 'Толық кедергі Z = √(R² + (X_L − X_C)²)', unit: 'Ом', digits: 1 },
    { key: 'I', label: 'Ток I = U/Z', unit: 'А', digits: 3 },
    { key: 'Us', label: 'U_R / U_L / U_C' },
    { key: 'sum', label: 'U_R + U_L + U_C (арифметикалық қосынды)', unit: 'В', digits: 1 },
    { key: 'phi', label: 'Фазалар ығысуы φ', unit: '°', digits: 1 },
    { key: 'cos', label: 'cos φ = R/Z', digits: 3 },
    { key: 'f0', label: 'Резонанс жиілігі ν₀ = 1/(2π√(LC))', unit: 'Гц', digits: 1 },
  ], () => { const r = c(); return { ...r, Us: [r.UR, r.UL, r.UC].map((v) => fmt(v, 1)).join(' / ') + ' В', sum: r.UR + r.UL + r.UC, phi: (r.phi * 180) / Math.PI, cos: Math.cos(r.phi), f0: r.nu0 }; });
  lab.charts();
  const chV = lab.chart({ title: 'Кернеулердің векторлық диаграммасы (В)', x: { label: 'ток бағыты (U_R)', minSpan: 60, sym: false }, y: { label: 'U_L − U_C', sym: true, minSpan: 60 }, series: [{ name: 'U_R', color: '#1b2329', width: 3 }, { name: 'U_L', color: '#e0761b', width: 3 }, { name: 'U_C', color: '#1f5fd1', width: 3 }, { name: 'U', color: '#d2382b', width: 3.5 }] });
  const chI = lab.chart({ title: 'Ток күшінің жиілікке тәуелділігі', x: { label: 'ν, Гц', min: 10, max: 300 }, y: { label: 'I, А', min: 0, minSpan: 0.5 }, series: [{ name: 'I(ν)', color: '#8a94a0', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  lab.note('Тізбектей жалғанған R, L, C элементтерінен бірдей ток өтеді, бірақ олардағы кернеулердің фазалары әртүрлі: U_R ток фазасында, U_L токтан π/2-ге озады, U_C π/2-ге қалады. Сондықтан кернеулер векторлық қосылады: U = √(U_R² + (U_L − U_C)²) = IZ, мұндағы Z = √(R² + (X_L − X_C)²) — толық кедергі. Вольтметрлердің көрсетулерінің арифметикалық қосындысы желі кернеуінен үлкен болуы мүмкін! X_L = X_C болғанда (ν = ν₀) Z = R минималды, ток максималды — кернеулер резонансы. cos φ = R/Z — қуат коэффициенті.');

  // ---------- генератор ----------
  const gen = new THREE.Group(); gen.position.set(-0.46, Y, -0.14); gen.rotation.y = 0.3; lab.add(gen);
  const gb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.17), lab.MAT.painted(0xc9cdd1, 0.5)); gb.position.y = 0.055; gen.add(gb);
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.1, 0.003), lab.MAT.plastic(0x2a3036, 0.45)); face.position.set(0, 0.055, 0.0865); gen.add(face);
  const gdisp = lab.MAT.drawTexture(512, 110, (cx, w, h, u = 0, f = 0) => { cx.fillStyle = '#071015'; cx.fillRect(0, 0, w, h); cx.fillStyle = '#5ce1ff'; cx.font = '700 52px "IBM Plex Mono", monospace'; cx.textBaseline = 'middle'; cx.fillText(`${u} В`, 16, h / 2 + 3); cx.textAlign = 'right'; cx.fillText(`${f} Гц`, w - 16, h / 2 + 3); });
  const gd = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.032), new THREE.MeshBasicMaterial({ map: gdisp.tex })); gd.position.set(-0.02, 0.078, 0.0885); gen.add(gd);
  const gterms = [-0.03, 0.03].map((x, i) => { const t = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.0065, 0.016, 20), lab.MAT.plastic(i ? 0xb71c1c : 0x1a1a1a, 0.35)); b.rotation.x = Math.PI / 2; b.position.z = 0.008; t.add(b); t.position.set(0.06 + x, 0.025, 0.0865); gen.add(t); return t; });
  lab.tag(gen, 'Айнымалы ток генераторы', new THREE.Vector3(0, 0.15, 0));
  // ---------- R, L, C ----------
  const res = I.resistorBoard(P.R); res.group.position.set(-0.18, Y, -0.2); lab.add(res.group); lab.tag(res.group, 'R', new THREE.Vector3(0, 0.08, 0));
  const coil = new THREE.Group(); coil.position.set(0.05, Y, -0.2); lab.add(coil);
  const cbase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.015, 0.1), lab.MAT.wood({ tone: [160, 116, 74] })); cbase.position.y = 0.0075; coil.add(cbase);
  const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 40), new THREE.MeshStandardMaterial({ color: 0x9c4b26, roughness: 0.45, metalness: 0.5 })); bob.rotation.z = Math.PI / 2; bob.position.y = 0.055; coil.add(bob);
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.03), lab.MAT.metal('steel')); core.position.y = 0.055; coil.add(core);
  const cterms = [-0.06, 0.06].map((x) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 12), lab.MAT.metal('brass'))); t.position.set(x, 0.021, 0.035); coil.add(t); return t; });
  lab.tag(coil, 'L', new THREE.Vector3(0, 0.11, 0));
  const cap = new THREE.Group(); cap.position.set(0.3, Y, -0.2); lab.add(cap);
  const cbox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.1), lab.MAT.painted(0x3d5a80, 0.5)); cbox.position.y = 0.025; cap.add(cbox);
  const caps = new THREE.Group(); cap.add(caps);
  const capterms = [-0.065, 0.065].map((x) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.014, 12), lab.MAT.metal('brass'))); t.position.set(x, 0.057, 0.035); cap.add(t); return t; });
  lab.tag(cap, 'C', new THREE.Vector3(0, 0.1, 0));
  // ---------- аспаптар ----------
  const amm = I.multimeter({ unit: 'А ~' }); amm.group.position.set(-0.36, Y, 0.16); amm.group.rotation.y = 0.25; lab.add(amm.group); lab.tag(amm.group, 'I', new THREE.Vector3(0, 0.08, 0));
  const vms = [[-0.13, 0xe7b92f, 'U_R'], [0.08, 0xe0761b, 'U_L'], [0.29, 0x4f8fe0, 'U_C']].map(([x, col, n]) => { const m = I.multimeter({ unit: 'В ~', color: col }); m.group.position.set(x, Y, 0.14); lab.add(m.group); lab.tag(m.group, n, new THREE.Vector3(0, 0.08, 0)); return m; });
  // ---------- сымдар ----------
  const W = []; const mkW = (col, r = 0.0018) => { const w = I.wire({ color: col, slack: 1.15, radius: r }); lab.add(w.group); W.push(w); };
  for (let i = 0; i < 5; i++) mkW(0xb71c1c); for (let i = 0; i < 6; i++) mkW(i % 2 ? 0x1d1f22 : 0xe0a800, 0.0012);
  const tp = (o, d = 0.009) => o.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, d, 0)), front = (o) => o.localToWorld(new THREE.Vector3(0, 0, 0.018));
  function wires() {
    const seq = [[front(gterms[1]), tp(amm.terms[1])], [tp(amm.terms[0]), tp(res.terms[0])], [tp(res.terms[1]), tp(cterms[0])], [tp(cterms[1]), tp(capterms[0])], [tp(capterms[1]), front(gterms[0])],
      [tp(res.terms[0], 0.014), tp(vms[0].terms[1])], [tp(res.terms[1], 0.014), tp(vms[0].terms[0])], [tp(cterms[0], 0.014), tp(vms[1].terms[1])], [tp(cterms[1], 0.014), tp(vms[1].terms[0])], [tp(capterms[0], 0.014), tp(vms[2].terms[1])], [tp(capterms[1], 0.014), tp(vms[2].terms[0])]];
    seq.forEach(([a, b], i) => W[i].set(a, b, Y));
  }
  function update() {
    const r = c(); res.setR(P.R); gdisp.redraw(P.U, P.f);
    while (caps.children.length) caps.remove(caps.children[0]); const n = Math.max(1, Math.round(P.C / 10)); for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.026, 16), new THREE.MeshStandardMaterial({ color: 0x1f3b63, roughness: 0.4 })); m.position.set(-0.06 + (i % 8) * 0.017, 0.063, -0.03 + Math.floor(i / 8) * 0.017); caps.add(m); }
    amm.show(fmt(r.I, r.I < 1 ? 3 : 2)); [r.UR, r.UL, r.UC].forEach((v, i) => vms[i].show(fmt(v, v < 100 ? 1 : 0)));
    const m = Math.max(r.UR, r.UL, r.UC, P.U) * 1.1; chV.config({ title: 'Кернеулердің векторлық диаграммасы (В)', x: { label: 'ток бағыты (U_R)', min: -0.2 * m, max: m }, y: { label: 'U_L − U_C', min: -m, max: m } });
    chV.set(0, [[0, 0], [r.UR, 0]]); chV.set(1, [[r.UR, 0], [r.UR, r.UL]]); chV.set(2, [[r.UR, r.UL], [r.UR, r.UL - r.UC]]); chV.set(3, [[0, 0], [r.UR, r.UL - r.UC]]);
    const a = []; for (let nu = 10; nu <= 300; nu += 1) a.push([nu, c(nu).I]); chI.set(0, a); chI.set(1, [[P.f, r.I]]);
    wires();
  }
  lab.view('Вольтметрлер', { target: new THREE.Vector3(0.08, Y + 0.03, 0.14), r: 0.55, th: 0, ph: 1.0 });
  update();
}
