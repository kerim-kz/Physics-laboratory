// Электромагниттік индукция: тұрақты магнит катушка осі бойымен қозғалады, катушкаға нөлі ортадағы гальванометр жалғанған.
// ε = −dΦ/dt. Ағын — біркелкі магниттелген білеуше магниттің катушкадағы толық ағыны (physics.js: coilFlux).
// Магнит: феррит, B_r ≈ 0,3 Тл, 80 × 16 × 12 мм. Тізбектің жалпы кедергісі (гальванометр + катушка) 100 Ом деп алынған.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { coilFlux, MU0 } from '../physics.js';

export const meta = {
  title: 'Электромагниттік индукция құбылысы',
  view: { target: new THREE.Vector3(-0.02, TABLE_Y + 0.05, 0.0), r: 0.85, th: 0.0, ph: 1.0 },
  tip: '«Қолмен» режимінде магнитті тінтуірмен (саусақпен) катушкаға кіргізіп-шығар · «Бастау» — автомат қозғалыс',
};
const Y = TABLE_Y, AX = Y + 0.05; // катушка осінің биіктігі
const ML = 0.08, MH = 0.012, MW = 0.016, BR = 0.3, MMAG = (BR * ML * MH * MW) / MU0; // магнит моменті, А·м²
const CA = 0.027, CL = 0.06, RTOT = 100; // орамның орташа радиусы, катушка ұзындығы, тізбек кедергісі
const XMIN = -0.42, XMAX = 0.42;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Қозғалыс', value: 'inout', options: [['inout', 'Автомат: ішке кіріп, шығу'], ['through', 'Автомат: катушка арқылы өту'], ['hand', 'Қолмен (тінтуірмен)']] },
    { type: 'range', key: 'v', label: 'Магниттің жылдамдығы v', min: 0.1, max: 1.5, step: 0.1, value: 0.5, unit: 'м/с', digits: 1, when: (p) => p.mode !== 'hand' },
    { type: 'select', key: 'N', label: 'Катушканың орам саны N', value: '200', options: [['100', '100 орам'], ['200', '200 орам'], ['400', '400 орам']] },
    { type: 'check', key: 'flip', label: 'Магнитті аудару (S полюсі катушкаға қарай)', value: false },
  ], changed);
  lab.readouts([
    { key: 'v', label: 'Магниттің жылдамдығы', unit: 'м/с', digits: 2 },
    { key: 'phi', label: 'Ағын Φ (бір орамға орта есеппен)', unit: 'мВб', digits: 3 },
    { key: 'e', label: 'Индукция ЭҚК-і ε = −NΔΦ/Δt', unit: 'мВ', digits: 1 },
    { key: 'i', label: 'Индукциялық ток I = ε/R', unit: 'мА', digits: 2 },
    { key: 'emax', label: 'Ең үлкен |ε|', unit: 'мВ', digits: 1 },
    { key: 'lenz', label: 'Ленц ережесі' },
  ], read);
  lab.charts();
  const chF = lab.chart({ title: 'Катушкадағы ағын Φ(t) (бір орамға)', x: { label: 't, с', min: 0, minSpan: 4 }, y: { label: 'Φ, мВб', minSpan: 0.05 }, series: [{ name: 'Φ', color: '#1f6feb' }] });
  const chE = lab.chart({ title: 'Индукция ЭҚК-і ε(t)', x: { label: 't, с', min: 0, minSpan: 4 }, y: { label: 'ε, мВ', minSpan: 20 }, series: [{ name: 'ε', color: '#d4531a' }] });
  lab.note('Магнит қозғалмаса — ток жоқ, ол катушканың ішінде тұрса да. Магнит неғұрлым жылдам қозғалса және орам саны неғұрлым көп болса, ЭҚК соғұрлым үлкен. Индукциялық токтың магнит өрісі магниттің қозғалысына кедергі жасайды (Ленц ережесі). Тізбек кедергісі 100 Ом деп алынған.');

  // ---------- катушка (көлденең, осі x бойымен) ----------
  const coil = new THREE.Group(); coil.position.set(0, AX, 0); lab.add(coil);
  const wtex = lab.MAT.drawTexture(512, 256, (c, w, h, N = 200) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#a1541f'); gr.addColorStop(0.5, '#e09552'); gr.addColorStop(1, '#a1541f'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(70,30,8,.5)'; c.lineWidth = 2; const n = 20 + N / 10; for (let i = 0; i < n; i++) { const x = (i + 0.5) * (w / n); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  });
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, CL, 48, 1, true), new THREE.MeshStandardMaterial({ map: wtex.tex, roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide }));
  shell.rotation.z = Math.PI / 2; coil.add(shell);
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, CL + 0.008, 40, 1, true), lab.MAT.plastic(0x2a2f34)); bore.material.side = THREE.DoubleSide; bore.rotation.z = Math.PI / 2; coil.add(bore);
  for (const s of [-1, 1]) {
    const fl = new THREE.Mesh(new THREE.RingGeometry(0.019, 0.042, 48), lab.MAT.plastic(0x1d2226)); fl.material.side = THREE.DoubleSide; fl.rotation.y = Math.PI / 2; fl.position.x = s * (CL / 2 + 0.002); coil.add(fl);
    const fl2 = fl.clone(); fl2.position.x = s * (CL / 2 + 0.006); coil.add(fl2);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.004, 48, 1, true), lab.MAT.plastic(0x1d2226)); rim.rotation.z = Math.PI / 2; rim.position.x = s * (CL / 2 + 0.004); coil.add(rim);
  }
  const lbl = lab.MAT.drawTexture(256, 96, (c, w, h, N = 200) => { c.fillStyle = '#f3efe2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1a14'; c.font = '700 50px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`N = ${N}`, w / 2, h / 2 + 2); });
  const lm = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.0135), new THREE.MeshBasicMaterial({ map: lbl.tex })); lm.position.set(0, 0.0205, 0.0295); lm.rotation.x = -0.6; coil.add(lm);
  // тұғыр және клеммалар
  const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.014, 0.09), lab.MAT.wood({ tone: [170, 128, 84] })); cradle.position.set(0, Y + 0.007, 0); lab.add(cradle);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.024, 0.07), lab.MAT.wood({ tone: [160, 118, 76] })); b.position.set(s * 0.024, Y + 0.02, 0); lab.add(b); }
  const cterms = [-0.022, 0.022].map((x) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 12), lab.MAT.metal('brass'))); t.position.set(x, Y + 0.02, 0.04); lab.add(t); return t; });

  // ---------- бағыттауыш (ағаш рейка) және магнит ----------
  const rail = new THREE.Mesh(new THREE.BoxGeometry(XMAX - XMIN + 0.12, 0.004, 0.02), lab.MAT.wood({ tone: [205, 170, 120] })); rail.position.set(0, AX - MH / 2 - 0.002, 0); lab.add(rail);
  for (const x of [XMIN - 0.04, XMAX + 0.04]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.03, AX - MH / 2 - 0.004 - Y, 0.04), lab.MAT.wood({ tone: [160, 118, 76] })); s.position.set(x, Y + (AX - MH / 2 - 0.004 - Y) / 2, 0); lab.add(s); }
  const mag = new THREE.Group(); lab.add(mag);
  const poleTex = (letter, col) => lab.MAT.drawTexture(128, 96, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '700 70px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(letter, w / 2, h / 2 + 4); }).tex;
  const halves = [['N', '#c62828', 1], ['S', '#1e5fb4', -1]].map(([L, col, s]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(ML / 2, MH, MW), new THREE.MeshStandardMaterial({ map: poleTex(L, col), roughness: 0.5 })); m.position.x = (s * ML) / 4; mag.add(m); return m; });
  const vtag = lab.tag(mag, '', new THREE.Vector3(0, 0.035, 0));
  const ltag = lab.tag(coil, '', new THREE.Vector3(0, 0.07, 0));

  // ---------- гальванометр (нөлі ортада) ----------
  const G = I.meter({ kind: 'G', min: -2, max: 2, minor: 0.1, labels: 1, unitLabel: 'мА' }); G.group.position.set(0.2, Y, -0.13); G.group.rotation.y = -0.45; lab.add(G.group);
  const W = [0xb71c1c, 0x1d1f22].map((c) => { const w = I.wire({ color: c, slack: 1.25 }); lab.add(w.group); return w; });
  const tp = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.008, 0));

  // ---------- күй ----------
  const S = { x: -0.3, v: 0, t: 0, ph: 0, wait: 0, dir: 1, e: 0, emax: 0, phi: 0, hand: null };
  const sm = () => (P.flip ? -1 : 1); // магнит моментінің бағыты: +1 — N полюсі +x жақта
  const flux = (x) => coilFlux({ d: x, m: MMAG * sm(), l: ML, a: CA, Lc: CL, N: +P.N });
  function place() { mag.position.set(S.x, AX, 0); mag.rotation.y = P.flip ? Math.PI : 0; }
  function sample(dtPlot) {
    const f = flux(S.x); S.phi = f.phi / +P.N; S.e = -f.dphi * S.v; S.emax = Math.max(S.emax, Math.abs(S.e));
    if (dtPlot) { chF.push(0, S.t, S.phi * 1000); chE.push(0, S.t, S.e * 1000); }
  }
  function restart() { S.t = 0; S.emax = 0; S.v = 0; S.wait = 0; S.dir = 1; S.x = P.mode === 'through' ? -0.32 : -0.3; chF.set(0, []); chE.set(0, []); place(); sample(false); }
  // автомат қозғалыс: тұрақты жылдамдықпен, шеттерде 0,6 с тоқтап тұрады
  lab.onStep((dt) => {
    if (P.mode === 'hand') return;
    const n = Math.max(1, Math.ceil(dt / 0.002)), h = dt / n;
    for (let k = 0; k < n; k++) {
      S.t += h;
      if (S.wait > 0) { S.wait -= h; S.v = 0; }
      else {
        const x0 = P.mode === 'through' ? -0.32 : -0.3, x1 = P.mode === 'through' ? 0.32 : 0.0;
        S.v = S.dir * P.v; S.x += S.v * h;
        if (S.x >= x1 && S.dir > 0) { S.x = x1; S.dir = -1; S.wait = 0.6; S.v = 0; }
        if (S.x <= x0 && S.dir < 0) { S.x = x0; S.dir = 1; S.wait = 0.6; S.v = 0; }
      }
      sample(k === n - 1);
    }
    if (S.t > 30) { S.t = 0; chF.set(0, []); chE.set(0, []); }
  });
  // қолмен: магнитті сүйреу
  lab.draggable(mag, {
    normal: new THREE.Vector3(0, 1, 0),
    onStart(p) { if (P.mode !== 'hand') { lab.setP('mode', 'hand'); P.mode = 'hand'; changed('mode'); } S.hand = { off: S.x - p.x, target: S.x }; },
    onDrag(p) { S.hand.target = Math.min(XMAX, Math.max(XMIN, p.x + S.hand.off)); },
    onEnd() { S.hand = null; },
  });
  let vf = 0;
  lab.onFrame((dt) => {
    if (P.mode === 'hand' && dt > 0) {
      const x0 = S.x; if (S.hand) S.x = S.hand.target;
      const vr = (S.x - x0) / dt; vf += (vr - vf) * Math.min(1, dt / 0.05); S.v = Math.abs(vf) < 1e-3 ? 0 : vf;
      S.t += dt; sample(true);
      if (S.t > 30) { S.t = 0; chF.set(0, []); chE.set(0, []); }
    }
    place();
    const i = (S.e / RTOT) * 1000; G.update(i, dt);
    vtag.set(`v = ${fmt(Math.abs(S.v), 2)} м/с`); vtag.hidden = Math.abs(S.v) < 0.005;
    const l = lenz(); ltag.set(l || ''); ltag.hidden = !l;
    W[0].set(tp(cterms[1]), tp(G.terms[1]), Y); W[1].set(tp(cterms[0]), tp(G.terms[0]), Y);
  });
  // Ленц ережесі: катушканың магнитке жақын ұшында пайда болатын полюс
  function lenz() {
    if (Math.abs(S.e) < 2e-3) return null;
    const dphi = -S.e; // dΦ/dt
    const bx = -Math.sign(dphi); // индукциялық өрістің катушка ішіндегі бағыты
    const near = S.x < 0 ? -1 : 1; // катушканың магнитке жақын ұшы
    const pole = bx === near ? 'N' : 'S';
    const magPole = sm() * -near > 0 ? 'N' : 'S'; // магниттің катушкаға қараған полюсі
    return `Катушканың ұшы: ${pole} — магнитті ${pole === magPole ? 'тебеді' : 'тартады'}`;
  }
  function changed(key) { if (key === 'N') { wtex.redraw(+P.N); lbl.redraw(+P.N); } if (key !== 'flip') lab.pause(); restart(); }
  function read() {
    return { v: Math.abs(S.v), phi: S.phi * 1000, e: S.e * 1000, i: (S.e / RTOT) * 1000, emax: S.emax * 1000, lenz: lenz() || (Math.abs(S.v) < 0.005 ? 'магнит қозғалмайды — ток жоқ' : 'ЭҚК өте аз') };
  }
  lab.onReset(() => restart());
  lab.view('Гальванометр', { target: () => G.group.position.clone().add(new THREE.Vector3(0, 0.06, 0)), r: 0.35, th: 0, ph: 1.35 });
  lab.view('Катушка', { target: new THREE.Vector3(0, AX, 0), r: 0.45, th: 0.35, ph: 1.15 });
  restart();
}
