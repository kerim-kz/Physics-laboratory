// Конденсатордың резистор арқылы зарядталуы және разрядталуы. U_C = E + (U₀ − E)e^(−t/RC) (зарядтау),
// U_C = U₀e^(−t/RC) (разрядтау). Тізбек: ток көзі → ауыстырып-қосқыш → миллиамперметр → R → C; вольтметр C-ға параллель.
// Аспаптар идеал (R_V → ∞, R_A → 0); конденсатордың өзіндік ағу тогы ескерілмейді.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { rc } from '../physics.js';

export const meta = {
  title: 'Конденсатордың зарядталуы және разрядталуы (RC тізбегі)',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.02, 0.02), r: 1.1, th: 0.0, ph: 0.95 },
  tip: 'Ауыстырып-қосқыштың тұтқасын шерт: зарядтау ↔ разрядтау · «Бастау» — уақыт жүреді · τ ұзақ болса «Уақыт» жылдамдығын арттыр',
};
const Y = TABLE_Y;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Ауыстырып-қосқыш', value: 'charge', options: [['charge', 'Зарядтау (көзге қосу)'], ['discharge', 'Разрядтау (резисторға тұйықтау)']] },
    { type: 'range', key: 'E', label: 'Көздің ЭҚК-і E', min: 1, max: 12, step: 1, value: 9, unit: 'В', digits: 0 },
    { type: 'range', key: 'R', label: 'Кедергі R', min: 1, max: 50, step: 1, value: 10, unit: 'кОм', digits: 0 },
    { type: 'range', key: 'C', label: 'Сыйымдылық C', min: 100, max: 2000, step: 100, value: 500, unit: 'мкФ', digits: 0 },
    { type: 'select', key: 'speed', label: 'Уақыт', value: '1', options: [['1', 'Нақты уақыт (1×)'], ['5', '5 есе жылдам'], ['20', '20 есе жылдам']] },
  ], changed);
  lab.readouts([
    { key: 'tau', label: 'Уақыт тұрақтысы τ = RC', unit: 'с', digits: 1 },
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 1 },
    { key: 'u', label: 'Конденсатор кернеуі U_C', unit: 'В', digits: 2 },
    { key: 'q', label: 'Заряд q = CU', unit: 'мКл', digits: 2 },
    { key: 'i', label: 'Ток I', unit: 'мА', digits: 3 },
    { key: 'w', label: 'Энергия W = CU²/2', unit: 'мДж', digits: 2 },
    { key: 'r', label: 'U_C / E', digits: 3 },
  ], read);
  lab.charts();
  const chU = lab.chart({ title: 'Конденсатордағы кернеу U_C(t)', x: { label: 't, с', min: 0, minSpan: 20 }, y: { label: 'U, В', min: 0, minSpan: 12 }, series: [{ name: 'Теория', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Вольтметр', color: '#1f6feb' }, { name: 't = τ', color: '#2e9e4f', dash: [2, 3], width: 1.2 }] });
  const chI = lab.chart({ title: 'Тізбектегі ток I(t)', x: { label: 't, с', min: 0, minSpan: 20 }, y: { label: 'I, мА', minSpan: 1 }, series: [{ name: 'Миллиамперметр', color: '#d4531a' }] });
  lab.note('t = τ болғанда зарядталатын конденсатордың кернеуі E-нің 63 %-ына жетеді, разрядталатындікі 37 %-ына дейін түседі. Ток зарядтауда да, разрядтауда да экспоненциалды кемиді, бірақ бағыты қарама-қарсы.');

  // ---------- аспаптар ----------
  const ps = I.powerSupply(); ps.group.position.set(-0.42, Y, -0.12); lab.add(ps.group);
  // ауыстырып-қосқыш: ортасы — жалпы клемма, сол жақ — A (көз), оң жақ — B (разряд)
  const sw = new THREE.Group(); sw.position.set(-0.2, Y, 0.12); lab.add(sw);
  const sb = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.012, 0.05), lab.MAT.painted(0x2f3a44, 0.6)); sb.position.y = 0.006; sw.add(sb);
  const term = (x, z = -0.014) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 12), lab.MAT.metal('brass'))); t.position.set(x, 0.018, z); sw.add(t); return t; };
  const tA = term(-0.05), tB = term(0.05), tC = term(0, 0.014);
  for (const x of [-0.05, 0.05]) { const j = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.014, 0.006), lab.MAT.metal('copper')); j.position.set(x, 0.019, 0.006); sw.add(j); }
  const blade = new THREE.Group(); blade.position.set(0, 0.022, 0.006); sw.add(blade);
  const bl = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.003, 0.007), lab.MAT.metal('copper')); bl.position.x = 0.0275; blade.add(bl);
  const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.02, 12), lab.MAT.plastic(0x1d2226)); kn.position.set(0.052, 0.01, 0); blade.add(kn);
  const labels = lab.MAT.drawTexture(512, 96, (c, w, h) => { c.fillStyle = '#e8ecef'; c.font = '700 44px "IBM Plex Sans", sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText('заряд', 8, h / 2); c.textAlign = 'right'; c.fillText('разряд', w - 8, h / 2); });
  const lm = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.022), new THREE.MeshBasicMaterial({ map: labels.tex, transparent: true })); lm.rotation.x = -Math.PI / 2; lm.position.set(0, 0.0125, -0.0); sw.add(lm);
  lab.draggable(blade, { normal: new THREE.Vector3(0, 1, 0), onStart() { const m = P.mode === 'charge' ? 'discharge' : 'charge'; lab.setP('mode', m); P.mode = m; changed('mode'); } });
  // резистор тақташасы және конденсатор
  const Rb = I.resistorBoard(P.R * 1000); Rb.group.position.set(0.12, Y, 0.12); lab.add(Rb.group);
  const cap = new THREE.Group(); cap.position.set(0.34, Y, 0.02); lab.add(cap);
  const cb = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.07), lab.MAT.wood({ tone: [196, 150, 98] })); cb.position.y = 0.006; cap.add(cb);
  const capLabel = lab.MAT.drawTexture(512, 256, (c, w, h, C = 500) => {
    c.fillStyle = '#1d3d7a'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8dde2'; c.fillRect(w * 0.78, 0, w * 0.14, h);
    c.fillStyle = '#1d3d7a'; c.font = '700 60px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.fillText('−', w * 0.85, h * 0.55);
    c.fillStyle = '#f0f3f6'; c.font = '700 54px "IBM Plex Mono", monospace'; c.textBaseline = 'middle'; c.fillText(`${C} мкФ`, w * 0.38, h * 0.35); c.font = '600 44px "IBM Plex Mono", monospace'; c.fillText('25 В', w * 0.38, h * 0.7);
  });
  const cc = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.05, 40), [new THREE.MeshStandardMaterial({ map: capLabel.tex, roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: 0xbfc5ca, metalness: 0.9, roughness: 0.3 }), new THREE.MeshStandardMaterial({ color: 0x1d3d7a })]);
  cc.position.y = 0.012 + 0.025; cc.rotation.y = -Math.PI * 0.6; cap.add(cc);
  const cterms = [-0.025, 0.025].map((x) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 12), lab.MAT.metal('brass'))); t.position.set(x, 0.018, 0.024); cap.add(t); return t; });
  // сандық мультиметрлер
  function multimeter(x, z, unit, color) {
    const g = new THREE.Group(); g.position.set(x, Y, z); g.rotation.y = x > 0 ? -0.25 : 0.25; lab.add(g);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.14), lab.MAT.plastic(color, 0.5)); body.position.y = 0.0125; g.add(body);
    const d = lab.MAT.drawTexture(384, 160, (c, w, h, v = 0) => { c.fillStyle = '#c9d4b8'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1f14'; c.font = '700 92px "IBM Plex Mono", monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(v, w - 92, h / 2 + 4); c.font = '700 44px "IBM Plex Sans", sans-serif'; c.fillText(unit, w - 10, h / 2 + 10); });
    const dm = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.028), new THREE.MeshBasicMaterial({ map: d.tex })); dm.rotation.x = -Math.PI / 2; dm.position.set(0, 0.0255, -0.035); g.add(dm);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.006, 32), lab.MAT.plastic(0x1d2226)); dial.position.set(0, 0.028, 0.02); g.add(dial);
    const terms = [-0.02, 0.02].map((tx, i) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.006, 12), lab.MAT.plastic(i ? 0xb71c1c : 0x1d1f22))); t.position.set(tx, 0.027, 0.058); g.add(t); return t; });
    return { g, d, terms };
  }
  const vm = multimeter(0.38, -0.16, 'В', 0xe7b92f), ma = multimeter(-0.03, -0.12, 'мА', 0xe7b92f);
  // сымдар
  const RED = 0xb71c1c, BLK = 0x1d1f22, BLU = 0x1f5fb0;
  const W = [RED, RED, RED, RED, BLK, BLK, BLU, BLU].map((c) => { const w = I.wire({ color: c, slack: 1.2 }); lab.add(w.group); return w; });
  const tp = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.01, 0));
  const front = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0, 0.018));
  const up = (v, d = 0.008) => v.add(new THREE.Vector3(0, d, 0));
  function wires() {
    const L = [
      [front(ps.terms[1]), tp(tA)], [tp(tC), tp(ma.terms[1])], [tp(ma.terms[0]), tp(Rb.terms[0])], [tp(Rb.terms[1]), tp(cterms[0])],
      [tp(cterms[1]), front(ps.terms[0])], [tp(tB), up(tp(cterms[1]))], [tp(vm.terms[1]), up(tp(cterms[0]))], [tp(vm.terms[0]), up(tp(cterms[1]), 0.016)],
    ];
    W.forEach((w, i) => w.set(L[i][0], L[i][1], Y));
  }

  // ---------- күй ----------
  const S = { t: 0, U0: 0, U: 0, hist: [], ihist: [] };
  const par = () => ({ E: P.E, R: P.R * 1000, C: P.C * 1e-6 });
  const now = () => rc({ ...par(), t: S.t, mode: P.mode, U0: S.U0 });
  lab.onStep((dt) => {
    S.t += dt * +P.speed;
    const c = now(); S.U = c.U;
    chU.push(1, S.t, c.U); chI.push(0, S.t, (P.mode === 'charge' ? 1 : -1) * c.I * 1000);
    if (S.t > 8 * c.tau) lab.pause();
  });
  lab.onFrame(() => {
    const c = now();
    blade.rotation.y = P.mode === 'charge' ? Math.PI : 0;
    vm.d.redraw(c.U.toFixed(2)); ma.d.redraw(((P.mode === 'charge' ? 1 : -1) * c.I * 1000).toFixed(3));
    ps.setU(P.E); wires();
  });
  function theory() {
    const p = par(), tau = p.R * p.C, T = Math.max(20, 6 * tau), pts = [];
    for (let i = 0; i <= 120; i++) { const t = (T * i) / 120; pts.push([t, rc({ ...p, t, mode: P.mode, U0: S.U0 }).U]); }
    chU.set(0, pts); chU.set(2, [[tau, 0], [tau, Math.max(P.E, S.U0)]]);
  }
  function switchOver() { S.U0 = S.U; S.t = 0; chU.set(1, [[0, S.U0]]); chI.set(0, []); theory(); }
  function changed(key) {
    if (key === 'speed') return;
    if (key === 'mode') { switchOver(); lab.play(); return; }
    if (key === 'R') Rb.setR(P.R * 1000);
    if (key === 'C') capLabel.redraw(P.C);
    // параметр өзгерсе — конденсатор толық разрядталған күйден қайта бастаймыз
    lab.pause(); S.U = 0; S.U0 = 0; S.t = 0; chU.set(1, [[0, 0]]); chI.set(0, []); theory();
  }
  function read() {
    const c = now();
    return { tau: c.tau, t: S.t, u: c.U, q: c.q * 1000, i: (P.mode === 'charge' ? 1 : -1) * c.I * 1000, w: c.W * 1000, r: c.U / P.E };
  }
  lab.onReset(() => { S.U = 0; S.U0 = 0; S.t = 0; chU.set(1, [[0, 0]]); theory(); });
  lab.view('Вольтметр', { target: () => vm.g.position.clone().add(new THREE.Vector3(0, 0.03, 0)), r: 0.3, th: -0.25, ph: 0.7 });
  lab.view('Ауыстырып-қосқыш', { target: () => sw.position.clone(), r: 0.35, th: 0, ph: 0.8 });
  Rb.setR(P.R * 1000); capLabel.redraw(P.C); theory();
}
