// Кернеулер резонансы: дыбыс генераторы (U = 10 В, ν = 20…300 Гц) → резистор R (шамды қоса алғанда) → катушка L → конденсаторлар батареясы C.
// Тізбектей RLC: I = U/√(R² + (ωL − 1/(ωC))²), ν₀ = 1/(2π√(LC)), U_L = Q·U резонанста. Катушканың өз кедергісі R-ге кіреді деп алынады.
// Шам R-мен тізбектей: жарықтылығы I²-қа пропорционал (сапалық көрсеткіш).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { rlc } from '../physics.js';

export const meta = {
  title: 'Кернеулер резонансы (RLC тізбегі)',
  view: { target: new THREE.Vector3(0.02, TABLE_Y + 0.05, -0.04), r: 1.35, th: 0.0, ph: 0.98 },
  tip: 'Генератордың тұтқасын тышқанмен бұрап (не жүгірткіні жылжытып) жиілікті өзгерт: резонанста шам ең жарық, ток ең үлкен',
};
const U = 10, Y = TABLE_Y;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'f', label: 'Генератордың жиілігі ν', min: 20, max: 300, step: 1, value: 80, unit: 'Гц', digits: 0 },
    { type: 'range', key: 'R', label: 'Активті кедергі R', min: 2, max: 60, step: 2, value: 10, unit: 'Ом', digits: 0 },
    { type: 'range', key: 'L', label: 'Индуктивтілік L', min: 0.05, max: 0.5, step: 0.05, value: 0.2, unit: 'Гн', digits: 2 },
    { type: 'range', key: 'C', label: 'Сыйымдылық C', min: 5, max: 100, step: 5, value: 20, unit: 'мкФ', digits: 0 },
    { type: 'button', key: 'seek', label: 'Резонанс жиілігіне қою (ν = ν₀)' },
  ], changed);
  lab.readouts([
    { key: 'f0', label: 'Резонанс жиілігі ν₀ = 1/(2π√LC)', unit: 'Гц', digits: 1 },
    { key: 'XL', label: 'Индуктивтік кедергі X_L = ωL', unit: 'Ом', digits: 1 },
    { key: 'XC', label: 'Сыйымдылық кедергі X_C = 1/(ωC)', unit: 'Ом', digits: 1 },
    { key: 'Z', label: 'Толық кедергі Z', unit: 'Ом', digits: 1 },
    { key: 'I', label: 'Ток I (U = 10 В)', unit: 'А', digits: 3 },
    { key: 'UL', label: 'Катушкадағы кернеу U_L', unit: 'В', digits: 1 },
    { key: 'UC', label: 'Конденсатордағы кернеу U_C', unit: 'В', digits: 1 },
    { key: 'ph', label: 'Ток пен кернеудің фаза ығысуы φ', unit: '°', digits: 0 },
    { key: 'Q', label: 'Сапалылық Q = (1/R)√(L/C)', digits: 1 },
  ], read);
  lab.charts();
  const chI = lab.chart({ title: 'Резонанс қисығы I(ν)', x: { label: 'ν, Гц', min: 20, max: 300 }, y: { label: 'I, А', min: 0, minSpan: 0.2 }, series: [{ name: 'I(ν), қазіргі R', color: '#d4531a' }, { name: 'R екі есе үлкен', color: '#8a94a0', dash: [5, 4], width: 1.2 }, { name: 'Қазір', color: '#111', dots: true }] });
  const chO = lab.chart({ title: 'Осциллограмма: генератор кернеуі u(t) және ток i(t)', x: { label: 't, мс', min: 0, minSpan: 10 }, y: { label: 'u, В', sym: true, minSpan: 30 }, series: [{ name: 'u(t)', color: '#1f6feb' }, { name: 'i(t) × 10 Ом', color: '#d4531a' }] });
  lab.note('Резонанста X_L = X_C, ток пен кернеу фазалас, ал катушка мен конденсатордағы кернеулер желі кернеуінен Q есе үлкен және бір-бірін жояды. R кішірейген сайын резонанс қисығы биік әрі тар болады.');

  // ---------- дыбыс генераторы ----------
  const gen = new THREE.Group(); gen.position.set(-0.52, Y, -0.1); gen.rotation.y = 0.25; lab.add(gen);
  gen.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.17), lab.MAT.painted(0xc9cdd1, 0.5)), {}));
  gen.children[0].position.y = 0.055;
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.1, 0.003), lab.MAT.plastic(0x2a3036, 0.45)); face.position.set(0, 0.055, 0.0865); gen.add(face);
  const gdisp = lab.MAT.drawTexture(320, 110, (c, w, h, v = 0) => {
    c.fillStyle = '#071015'; c.fillRect(0, 0, w, h); c.fillStyle = '#5ce1ff'; c.shadowColor = '#2fb7ff'; c.shadowBlur = 10;
    c.font = '700 62px "IBM Plex Mono", monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(String(v), w - 80, h / 2 + 3);
    c.shadowBlur = 0; c.font = '700 34px sans-serif'; c.fillText('Гц', w - 14, h / 2 + 5);
  });
  const gd = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.031), new THREE.MeshBasicMaterial({ map: gdisp.tex })); gd.position.set(-0.05, 0.075, 0.0885); gen.add(gd);
  const glbl = lab.MAT.drawTexture(512, 96, (c, w, h) => { c.fillStyle = '#e8ecef'; c.font = '600 34px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.fillText('ДЫБЫС ГЕНЕРАТОРЫ', w * 0.36, 40); c.fillText('U = 10 В', w * 0.82, 40); });
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.0375), new THREE.MeshBasicMaterial({ map: glbl.tex, transparent: true })); gl.position.set(0, 0.03, 0.0885); gen.add(gl);
  const knob = new THREE.Group(); const kb = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.02, 32), lab.MAT.plastic(0x15181b, 0.5)); kb.rotation.x = Math.PI / 2; knob.add(kb);
  const mk = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.012, 0.001), lab.MAT.plastic(0xffffff)); mk.position.set(0, 0.01, 0.0105); knob.add(mk);
  knob.position.set(0.065, 0.07, 0.1); gen.add(knob);
  const gterms = [-0.03, 0.03].map((x, i) => { const t = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.0065, 0.016, 20), lab.MAT.plastic(i ? 0xb71c1c : 0x1a1a1a, 0.35)); b.rotation.x = Math.PI / 2; b.position.z = 0.008; t.add(b); t.position.set(0.06 + x, 0.02, 0.0865); gen.add(t); return t; });
  lab.draggable(knob, {
    normal: new THREE.Vector3(0, 0, 1),
    onStart(q) { this.f0 = P.f; this.y0 = q.y; this.x0 = q.x; },
    onDrag(q) { const v = Math.round(Math.min(300, Math.max(20, this.f0 + ((q.y - this.y0) + (q.x - this.x0)) * 1500))); if (v !== P.f) { lab.setP('f', v); P.f = v; update(); } },
  });
  // ---------- резистор, шам, катушка, конденсаторлар ----------
  const res = I.resistorBoard(P.R); res.group.position.set(-0.22, Y, -0.2); lab.add(res.group);
  const lamp = I.lamp(); lamp.group.position.set(0.02, Y, -0.24); lab.add(lamp.group);
  // катушка (темір өзекті, ағаш табанда)
  const coil = new THREE.Group(); coil.position.set(0.26, Y, -0.08); lab.add(coil);
  const cbase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.015, 0.1), lab.MAT.wood({ tone: [160, 116, 74] })); cbase.position.y = 0.0075; coil.add(cbase);
  const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 40), new THREE.MeshStandardMaterial({ color: 0x9c4b26, roughness: 0.45, metalness: 0.5 })); bob.rotation.z = Math.PI / 2; bob.position.y = 0.055; coil.add(bob);
  for (const x of [-0.052, 0.052]) { const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.005, 40), lab.MAT.plastic(0x1d2226)); fl.rotation.z = Math.PI / 2; fl.position.set(x, 0.055, 0); coil.add(fl); }
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.03), lab.MAT.metal('steel')); core.position.y = 0.055; coil.add(core);
  const clbl = lab.MAT.drawTexture(256, 64, (c, w, h, v = 0.2) => { c.fillStyle = '#f3efe2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1a14'; c.font = '700 34px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`L = ${String(v).replace('.', ',')} Гн`, w / 2, h / 2 + 2); });
  const cl = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.0175), new THREE.MeshBasicMaterial({ map: clbl.tex })); cl.position.set(0, 0.016, 0.0505); coil.add(cl);
  const cterms = [-0.06, 0.06].map((x) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 12), lab.MAT.metal('brass'))); t.position.set(x, 0.021, 0.035); coil.add(t); return t; });
  // конденсаторлар батареясы: қорап, тіліктердің саны C-ға сай
  const cap = new THREE.Group(); cap.position.set(0.28, Y, 0.16); lab.add(cap);
  const cbox = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.12), lab.MAT.painted(0x3d5a80, 0.5)); cbox.position.y = 0.025; cap.add(cbox);
  const capLbl = lab.MAT.drawTexture(512, 128, (c, w, h, v = 20) => { c.fillStyle = '#e8ecef'; c.font = '700 44px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.fillText('КОНДЕНСАТОРЛАР', w / 2, 50); c.font = '700 48px "IBM Plex Mono", monospace'; c.fillText(`C = ${v} мкФ`, w / 2, 110); });
  const capL = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.0375), new THREE.MeshBasicMaterial({ map: capLbl.tex, transparent: true })); capL.rotation.x = -Math.PI / 2; capL.position.set(0, 0.0505, 0.02); cap.add(capL);
  const caps = new THREE.Group(); cap.add(caps);
  const capterms = [-0.08, 0.08].map((x) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.014, 12), lab.MAT.metal('brass'))); t.position.set(x, 0.057, -0.04); cap.add(t); return t; });
  // ---------- өлшеу аспаптары ----------
  let amm = null, arange = 0;
  function mkAmm(max) { if (amm) lab.scene.remove(amm.group); amm = I.meter({ kind: 'A', max, minor: max / 20, labels: max / 5, unitLabel: 'A ~' }); amm.group.position.set(-0.3, Y, 0.12); amm.group.rotation.y = 0.2; lab.add(amm.group); arange = max; }
  const vL = I.multimeter({ unit: 'В ~' }); vL.group.position.set(0.52, Y, -0.16); vL.group.rotation.y = -0.5; lab.add(vL.group);
  const vC = I.multimeter({ unit: 'В ~', color: 0x4f8fe0 }); vC.group.position.set(0.56, Y, 0.1); vC.group.rotation.y = -0.6; lab.add(vC.group);
  const vlTag = lab.tag(vL.group, 'U_L', new THREE.Vector3(0, 0.1, 0)), vcTag = lab.tag(vC.group, 'U_C', new THREE.Vector3(0, 0.1, 0));
  // ---------- сымдар ----------
  const tp = (t, d = 0.009) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, d, 0));
  const front = (t) => t.localToWorld(new THREE.Vector3(0, 0, 0.018));
  const W = []; const mkW = (c, r) => { const w = I.wire({ color: c, slack: 1.15, radius: r }); lab.add(w.group); W.push(w); return w; };
  for (let i = 0; i < 6; i++) mkW(0xb71c1c);
  for (let i = 0; i < 4; i++) mkW(i % 2 ? 0x1d1f22 : 0xe0a800, 0.0013);
  function wires() {
    const seq = [
      [front(gterms[1]), tp(amm.terms[1])], [tp(amm.terms[0]), tp(res.terms[0])], [tp(res.terms[1]), tp(lamp.terms[0])],
      [tp(lamp.terms[1]), tp(cterms[0])], [tp(cterms[1]), tp(capterms[0])], [tp(capterms[1]), front(gterms[0])],
      [tp(cterms[0], 0.012), tp(vL.terms[1])], [tp(cterms[1], 0.012), tp(vL.terms[0])], [tp(capterms[0], 0.012), tp(vC.terms[1])], [tp(capterms[1], 0.012), tp(vC.terms[0])],
    ];
    seq.forEach(([a, b], i) => W[i].set(a, b, Y));
  }
  // ---------- есептеу ----------
  const calc = (nu = P.f, R = P.R) => rlc({ U, R, L: P.L, C: P.C * 1e-6, nu });
  function buildCaps() {
    while (caps.children.length) caps.remove(caps.children[0]);
    const n = Math.max(1, Math.round(P.C / 10));
    for (let i = 0; i < n; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.026, 16), new THREE.MeshStandardMaterial({ color: 0x1f3b63, roughness: 0.4, metalness: 0.2 })); c.position.set(-0.075 + (i % 10) * 0.0165, 0.063, -0.005); caps.add(c); }
    capLbl.redraw(P.C); clbl.redraw(P.L);
  }
  function update() {
    const c = calc();
    gdisp.redraw(P.f); knob.rotation.z = -((P.f - 20) / 280) * Math.PI * 1.5 + Math.PI * 0.75;
    const need = [0.1, 0.2, 0.5, 1, 2, 5].find((m) => m >= c.I * 1.02) || 5; if (need !== arange) mkAmm(need);
    vL.show(fmt(c.UL, c.UL < 100 ? 2 : 1)); vC.show(fmt(c.UC, c.UC < 100 ? 2 : 1));
    lamp.glow(3 * c.I * c.I);
    chI.set(2, [[P.f, c.I]]);
    osc();
  }
  function osc() {
    const c = calc(), w = 2 * Math.PI * P.f, Tms = 1000 / P.f, span = Math.max(10, 2 * Tms), a = [], b = [];
    for (let i = 0; i <= 240; i++) { const t = (span * i) / 240 / 1000; a.push([t * 1000, U * Math.SQRT2 * Math.sin(w * t)]); b.push([t * 1000, 10 * c.I * Math.SQRT2 * Math.sin(w * t - c.phi)]); }
    chO.set(0, a); chO.set(1, b);
  }
  function curves() {
    const a = [], b = []; for (let nu = 20; nu <= 300; nu += 1) { a.push([nu, calc(nu).I]); b.push([nu, calc(nu, 2 * P.R).I]); }
    chI.set(0, a); chI.set(1, b);
  }
  function changed(key) {
    if (key === 'seek') { const f0 = Math.round(calc().nu0); const v = Math.min(300, Math.max(20, f0)); lab.setP('f', v); P.f = v; update(); return; }
    if (key === 'C' || key === 'L') buildCaps();
    if (key === 'R') res.setR(P.R);
    if (key !== 'f') curves();
    update();
  }
  lab.onFrame(() => { wires(); amm.update(calc().I, 1 / 60); });
  function read() {
    const c = calc();
    return { f0: c.nu0, XL: c.XL, XC: c.XC, Z: c.Z, I: c.I, UL: c.UL, UC: c.UC, ph: (c.phi * 180) / Math.PI, Q: c.Q };
  }
  lab.view('Генератор', { target: () => gen.position.clone().add(new THREE.Vector3(0, 0.06, 0)), r: 0.4, th: 0.25, ph: 1.3 });
  lab.view('Вольтметрлер', { target: new THREE.Vector3(0.5, Y + 0.05, 0), r: 0.55, th: -0.5, ph: 1.15 });
  buildCaps(); mkAmm(1); curves(); update();
}
