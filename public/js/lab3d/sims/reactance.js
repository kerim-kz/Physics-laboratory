// Айнымалы ток тізбегіндегі активті және реактивті кедергілер: резистор, катушка, конденсатор (physics.js: reactance).
// Генератор U_m = 10 В; амперметр мен вольтметр әсерлік мәндерді көрсетеді; осциллограф u(t), i(t); векторлық диаграмма баяулатылған.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { reactance } from '../physics.js';

const Y = TABLE_Y, Um = 10, EL = { R: 'Резистор (R)', L: 'Катушка (L)', C: 'Конденсатор (C)' };
export const meta = {
  title: 'Айнымалы ток тізбегіндегі резистор, катушка және конденсатор',
  view: { target: new THREE.Vector3(0, Y + 0.08, 0), r: 1.05, th: 0.1, ph: 1.15 },
  tip: 'Элементті таңдап, жиілікті өзгерт · катушкада кернеу токтан π/2-ге озады, конденсаторда π/2-ге қалады',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'el', label: 'Тізбектегі элемент', value: 'L', options: Object.keys(EL).map((k) => [k, EL[k]]) },
    { type: 'range', key: 'f', label: 'Генератордың жиілігі ν', min: 10, max: 500, step: 10, value: 50, unit: 'Гц', digits: 0 },
    { type: 'range', key: 'R', label: 'R', min: 10, max: 200, step: 10, value: 50, unit: 'Ом', digits: 0, when: (p) => p.el === 'R' },
    { type: 'range', key: 'L', label: 'L', min: 0.05, max: 1, step: 0.05, value: 0.2, unit: 'Гн', digits: 2, when: (p) => p.el === 'L' },
    { type: 'range', key: 'C', label: 'C', min: 5, max: 200, step: 5, value: 50, unit: 'мкФ', digits: 0, when: (p) => p.el === 'C' },
  ], () => update());
  const calc = (f = P.f) => reactance(P.el, f, { R: P.R, L: P.L, C: P.C * 1e-6 });
  lab.readouts([
    { key: 'X', label: 'Кедергі (R, X_L = ωL немесе X_C = 1/(ωC))', unit: 'Ом', digits: 1 },
    { key: 'I', label: 'Ток амплитудасы I_m = U_m/X', unit: 'А', digits: 3 },
    { key: 'Ie', label: 'Амперметр (әсерлік мән I_m/√2)', unit: 'А', digits: 3 },
    { key: 'ph', label: 'Кернеудің токтан озуы φ' },
    { key: 'Pa', label: 'Орташа қуат P = U I cos φ', unit: 'Вт', digits: 2 },
  ], () => { const c = calc(), Im = Um / c.X; return { X: c.X, I: Im, Ie: Im / Math.SQRT2, ph: P.el === 'R' ? '0 (фазалары бірдей)' : P.el === 'L' ? '+π/2 (кернеу озады)' : '−π/2 (кернеу қалады)', Pa: (Um * Im * Math.cos(c.phi)) / 2 }; });
  lab.charts();
  const chX = lab.chart({ title: 'Кедергінің жиілікке тәуелділігі', x: { label: 'ν, Гц', min: 0, max: 500 }, y: { label: 'X, Ом', min: 0, minSpan: 50 }, series: [{ name: 'X(ν)', color: '#8a94a0', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  const chO = lab.chart({ title: 'Осциллограмма: кернеу u(t) және ток i(t)', x: { label: 't, мс', min: 0, minSpan: 10 }, y: { label: 'u, В; i (масштабталған)', sym: true, minSpan: 22 }, series: [{ name: 'u(t)', color: '#d2382b', width: 2 }, { name: 'i(t)', color: '#1f5fd1', width: 2 }] });
  lab.note('Резистордағы ток пен кернеу бір фазада, кедергісі жиілікке тәуелсіз. Катушкада өздік индукцияның ЭҚК-і токтың өзгеруіне кедергі жасайды: индуктивтік кедергі X_L = ωL жиілікпен сызықты өседі, кернеу токтан π/2-ге озады. Конденсатордың сыйымдылық кедергісі X_C = 1/(ωC) жиілік өскенде кемиді (тұрақты токты өткізбейді), кернеу токтан π/2-ге қалады. Реактивті элементтерде орташа қуат нөлге тең: энергия период ішінде бір рет жинақталып, қайтадан көзге қайтарылады.');

  // ---------- генератор ----------
  const gen = new THREE.Group(); gen.position.set(-0.42, Y, -0.08); gen.rotation.y = 0.3; lab.add(gen);
  const gb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.17), lab.MAT.painted(0xc9cdd1, 0.5)); gb.position.y = 0.055; gen.add(gb);
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.1, 0.003), lab.MAT.plastic(0x2a3036, 0.45)); face.position.set(0, 0.055, 0.0865); gen.add(face);
  const gdisp = lab.MAT.drawTexture(320, 110, (c, w, h, v = 0) => { c.fillStyle = '#071015'; c.fillRect(0, 0, w, h); c.fillStyle = '#5ce1ff'; c.font = '700 62px "IBM Plex Mono", monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(String(v), w - 80, h / 2 + 3); c.font = '700 34px sans-serif'; c.fillText('Гц', w - 14, h / 2 + 5); });
  const gd = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.031), new THREE.MeshBasicMaterial({ map: gdisp.tex })); gd.position.set(-0.05, 0.075, 0.0885); gen.add(gd);
  const glbl = lab.MAT.drawTexture(512, 96, (c, w, h) => { c.fillStyle = '#e8ecef'; c.font = '600 34px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.fillText('ГЕНЕРАТОР', w * 0.3, 40); c.fillText('U_m = 10 В', w * 0.78, 40); });
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.0375), new THREE.MeshBasicMaterial({ map: glbl.tex, transparent: true })); gl.position.set(0, 0.03, 0.0885); gen.add(gl);
  const gterms = [-0.03, 0.03].map((x, i) => { const t = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.0065, 0.016, 20), lab.MAT.plastic(i ? 0xb71c1c : 0x1a1a1a, 0.35)); b.rotation.x = Math.PI / 2; b.position.z = 0.008; t.add(b); t.position.set(0.06 + x, 0.02, 0.0865); gen.add(t); return t; });
  // ---------- элементтер ----------
  const res = I.resistorBoard(P.R); res.group.position.set(0.02, Y, -0.12); lab.add(res.group);
  const coil = new THREE.Group(); coil.position.set(0.02, Y, -0.12); lab.add(coil);
  const cbase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.015, 0.1), lab.MAT.wood({ tone: [160, 116, 74] })); cbase.position.y = 0.0075; coil.add(cbase);
  const bobbin = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 40), new THREE.MeshStandardMaterial({ color: 0x9c4b26, roughness: 0.45, metalness: 0.5 })); bobbin.rotation.z = Math.PI / 2; bobbin.position.y = 0.055; coil.add(bobbin);
  for (const x of [-0.052, 0.052]) { const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.005, 40), lab.MAT.plastic(0x1d2226)); fl.rotation.z = Math.PI / 2; fl.position.set(x, 0.055, 0); coil.add(fl); }
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.03), lab.MAT.metal('steel')); core.position.y = 0.055; coil.add(core);
  const cterms = [-0.06, 0.06].map((x) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 12), lab.MAT.metal('brass'))); t.position.set(x, 0.021, 0.035); coil.add(t); return t; });
  const cap = new THREE.Group(); cap.position.set(0.02, Y, -0.12); lab.add(cap);
  const cbox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.1), lab.MAT.painted(0x3d5a80, 0.5)); cbox.position.y = 0.025; cap.add(cbox);
  const caps = new THREE.Group(); cap.add(caps);
  const capterms = [-0.065, 0.065].map((x) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.014, 12), lab.MAT.metal('brass'))); t.position.set(x, 0.057, -0.03); cap.add(t); return t; });
  const lbl = lab.MAT.drawTexture(512, 96, (c, w, h, s = '') => { c.fillStyle = '#f3efe2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1a14'; c.font = '700 52px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, w / 2, h / 2 + 2); });
  const lblM = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.019), new THREE.MeshBasicMaterial({ map: lbl.tex })); lab.add(lblM);
  const elT = lab.tag(new THREE.Object3D(), '', new THREE.Vector3(0.1, Y + 0.1, -0.08));
  // ---------- аспаптар ----------
  const amm = I.multimeter({ unit: 'А ~' }); amm.group.position.set(-0.2, Y, 0.14); amm.group.rotation.y = 0.2; lab.add(amm.group); lab.tag(amm.group, 'Амперметр', new THREE.Vector3(0, 0.1, 0));
  const vm = I.multimeter({ unit: 'В ~', color: 0x4f8fe0 }); vm.group.position.set(0.25, Y, 0.12); vm.group.rotation.y = -0.3; lab.add(vm.group); lab.tag(vm.group, 'Вольтметр', new THREE.Vector3(0, 0.1, 0));
  // ---------- осциллограф және векторлық диаграмма ----------
  let t = 0, ready = false;
  const scr = lab.MAT.drawTexture(1024, 512, (c, w, h) => {
    c.fillStyle = '#071410'; c.fillRect(0, 0, w, h); if (!ready) return;
    const cc = calc(), Im = Um / cc.X, iS = Math.min(1, 0.9 / Math.max(1e-6, Im)) * Im / Um; // токты көрінетін масштабқа келтіру
    const ws = 2 * Math.PI * 0.35, th = ws * t, R0 = h * 0.38, cx = w * 0.2, cy = h * 0.52;
    c.strokeStyle = 'rgba(120,255,170,0.15)'; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, R0, 0, 7); c.stroke(); c.beginPath(); c.moveTo(cx - R0 - 10, cy); c.lineTo(w - 10, cy); c.moveTo(cx, cy - R0 - 10); c.lineTo(cx, cy + R0 + 10); c.stroke();
    const arrow = (ang, L, col, txt) => { const x = cx + Math.cos(ang) * L, y = cy - Math.sin(ang) * L; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(x, y); c.stroke(); c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.font = '700 32px "IBM Plex Mono", monospace'; c.fillText(txt, x + 10, y - 10); return [x, y]; };
    const iL = R0 * (0.35 + 0.55 * Math.min(1, Im / Math.max(Im, 0.2))), u = arrow(th + cc.phi, R0, '#ff6b5e', 'U'), i = arrow(th, iL, '#6fa8ff', 'I');
    const x0 = cx + R0 + 30, span = w - x0 - 20;
    [[u[1], '#ff6b5e', R0, cc.phi], [i[1], '#6fa8ff', iL, 0]].forEach(([yy, col, A, ph]) => { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); for (let k = 0; k <= span; k += 3) { const a = th + ph - (k / span) * 4 * Math.PI; const y = cy - Math.sin(a) * A; k ? c.lineTo(x0 + k, y) : c.moveTo(x0 + k, y); } c.stroke(); c.setLineDash([4, 6]); c.beginPath(); c.moveTo(cx + Math.cos(th + ph) * A, yy); c.lineTo(x0, yy); c.stroke(); c.setLineDash([]); });
    c.fillStyle = 'rgba(170,255,200,0.85)'; c.font = '600 26px "IBM Plex Mono", monospace'; c.fillText('Векторлық диаграмма (баяулатылған)          u(t), i(t)', 20, 34);
  });
  const oscG = new THREE.Group(); oscG.position.set(0.02, Y, -0.34); lab.add(oscG);
  const ob = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.1), lab.MAT.painted(0x4a5560, 0.5)); ob.position.y = 0.1; oscG.add(ob);
  const om = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshBasicMaterial({ map: scr.tex })); om.position.set(0, 0.105, 0.0505); oscG.add(om);
  lab.tag(oscG, 'Осциллограф', new THREE.Vector3(0, 0.23, 0));
  ready = true;
  // ---------- сымдар ----------
  const W = [0, 1, 2, 3, 4].map((i) => { const w = I.wire({ color: i >= 3 ? 0xe0a800 : 0xb71c1c, slack: 1.15, radius: i >= 3 ? 0.0013 : 0.0018 }); lab.add(w.group); return w; });
  const tp = (o, d = 0.009) => o.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, d, 0));
  const front = (o) => o.localToWorld(new THREE.Vector3(0, 0, 0.018));
  function terms() { return P.el === 'R' ? res.terms : P.el === 'L' ? cterms : capterms; }
  function wires() { const e = terms(); [[front(gterms[1]), tp(amm.terms[1])], [tp(amm.terms[0]), tp(e[0])], [tp(e[1]), front(gterms[0])], [tp(e[0], 0.014), tp(vm.terms[1])], [tp(e[1], 0.014), tp(vm.terms[0])]].forEach(([a, b], i) => W[i].set(a, b, Y)); }
  function update() {
    res.group.visible = P.el === 'R'; coil.visible = P.el === 'L'; cap.visible = P.el === 'C';
    if (P.el === 'R') res.setR(P.R);
    if (P.el === 'C') { while (caps.children.length) caps.remove(caps.children[0]); const n = Math.max(1, Math.round(P.C / 10)); for (let i = 0; i < n; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.026, 16), new THREE.MeshStandardMaterial({ color: 0x1f3b63, roughness: 0.4, metalness: 0.2 })); c.position.set(-0.06 + (i % 8) * 0.017, 0.063, 0.005 + Math.floor(i / 8) * 0.017); caps.add(c); } }
    const s = P.el === 'R' ? `R = ${P.R} Ом` : P.el === 'L' ? `L = ${fmt(P.L, 2)} Гн` : `C = ${P.C} мкФ`; lbl.redraw(s); lblM.position.set(0.02, Y + 0.0015, -0.05); lblM.rotation.x = -Math.PI / 2;
    elT.set(EL[P.el]); gdisp.redraw(P.f);
    const c = calc(), Im = Um / c.X; amm.show(fmt(Im / Math.SQRT2, Im < 1 ? 3 : 2)); vm.show(fmt(Um / Math.SQRT2, 2));
    const xs = []; for (let f = 10; f <= 500; f += 5) xs.push([f, calc(f).X]); chX.set(0, xs); chX.set(1, [[P.f, c.X]]);
    const w = 2 * Math.PI * P.f, span = Math.max(10, 2000 / P.f), a = [], b = [], k = 8 / Math.max(Im, 1e-6);
    for (let i = 0; i <= 240; i++) { const tt = (span * i) / 240 / 1000; a.push([tt * 1000, Um * Math.sin(w * tt + c.phi)]); b.push([tt * 1000, Im * k * Math.sin(w * tt)]); }
    chO.config({ y: { label: `u, В; i × ${fmt(k, k < 10 ? 1 : 0)} (А)`, sym: true, minSpan: 22 } }); chO.set(0, a); chO.set(1, b);
    wires();
  }
  let acc = 0;
  lab.onStep((dt) => { t += dt; acc += dt; if (acc > 0.05) { acc = 0; scr.redraw(); } });
  lab.view('Осциллограф', { target: new THREE.Vector3(0.02, Y + 0.11, -0.34), r: 0.55, th: 0, ph: 1.25 });
  update(); lab.play();
}
