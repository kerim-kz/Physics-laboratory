// Резисторларды тізбектей және параллель жалғау. Тізбектей: R = R₁ + R₂, I₁ = I₂, U = U₁ + U₂.
// Параллель: 1/R = 1/R₁ + 1/R₂, U₁ = U₂, I = I₁ + I₂. Аспаптар идеал деп алынған (R_A → 0, R_V → ∞).
import { THREE, TABLE_Y } from '../engine.js';
import * as I from '../instruments.js';
import { resistorPair } from '../physics.js';

export const meta = {
  title: 'Өткізгіштерді тізбектей және параллель жалғау',
  view: { target: new THREE.Vector3(0.05, TABLE_Y + 0.02, 0.0), r: 1.45, th: 0.0, ph: 0.9 },
  tip: 'Ток көзінің тұтқасын жоғары-төмен сүйре · жалғау тәсілін ауыстыр · аспаптарды үстел бетінде жылжытуға болады',
};
const AR = [0.5, 1, 2, 5, 10, 20], VR = [3, 6, 15], VSC = { 3: [0.1, 0.5], 6: [0.2, 1], 15: [0.5, 3] };
// аспаптардың орындары: [x, z] — тізбектей / параллель
const POS = {
  series: { ps: [-0.42, -0.1], A: [-0.16, -0.22], R1: [0.08, -0.06], R2: [0.36, -0.06], V1: [0.05, 0.17], V2: [0.38, 0.17] },
  parallel: { ps: [-0.42, -0.1], A: [-0.2, -0.22], A1: [0.02, -0.22], A2: [0.0, 0.17], R1: [0.28, -0.1], R2: [0.28, 0.13], V1: [0.5, 0.02] },
};

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Жалғау', value: 'series', options: [['series', 'Тізбектей'], ['parallel', 'Параллель']] },
    { type: 'range', key: 'U', label: 'Көздің кернеуі U', min: 1, max: 12, step: 0.5, value: 12, unit: 'В', digits: 1 },
    { type: 'range', key: 'R1', label: 'Кедергі R₁', min: 1, max: 50, step: 1, value: 4, unit: 'Ом', digits: 0 },
    { type: 'range', key: 'R2', label: 'Кедергі R₂', min: 1, max: 50, step: 1, value: 8, unit: 'Ом', digits: 0 },
  ], changed);
  lab.readouts([
    { key: 'R', label: 'Жалпы кедергі R', unit: 'Ом', digits: 2 },
    { key: 'I', label: 'Жалпы ток I', unit: 'А', digits: 3 },
    { key: 'I1', label: 'I₁', unit: 'А', digits: 3 }, { key: 'I2', label: 'I₂', unit: 'А', digits: 3 },
    { key: 'U1', label: 'U₁', unit: 'В', digits: 2 }, { key: 'U2', label: 'U₂', unit: 'В', digits: 2 },
    { key: 'P', label: 'Жалпы қуат P = UI', unit: 'Вт', digits: 2 },
  ], read);
  lab.charts();
  const chR = lab.chart({ title: 'Жалпы кедергінің R₂-ге тәуелділігі (R₁ тұрақты)', x: { label: 'R₂, Ом', min: 0, max: 50 }, y: { label: 'R, Ом', min: 0 }, series: [{ name: 'Тізбектей R₁ + R₂', color: '#d4531a', dash: [5, 4], width: 1.5 }, { name: 'Параллель R₁R₂/(R₁ + R₂)', color: '#1f6feb', dash: [5, 4], width: 1.5 }, { name: 'Қазір', color: '#111', dots: true }] });
  const chI = lab.chart({ title: 'Жалпы токтың кернеуге тәуелділігі I(U)', x: { label: 'U, В', min: 0, max: 12 }, y: { label: 'I, А', min: 0 }, series: [{ name: 'Тізбектей', color: '#d4531a', dash: [5, 4], width: 1.5 }, { name: 'Параллель', color: '#1f6feb', dash: [5, 4], width: 1.5 }, { name: 'Қазір', color: '#111', dots: true }] });
  lab.note('Тізбектей жалғағанда ток бәрінде бірдей, кернеу кедергіге пропорционал бөлінеді. Параллель жалғағанда кернеу бірдей, ток кедергіге кері пропорционал бөлінеді. Параллель жалғаудың жалпы кедергісі ең кіші кедергіден де кіші.');

  // ---------- аспаптар ----------
  const Y = TABLE_Y;
  const ps = I.powerSupply(); lab.add(ps.group);
  const R1 = I.resistorBoard(P.R1), R2 = I.resistorBoard(P.R2); lab.add(R1.group); lab.add(R2.group);
  const meters = {}; // key → { m, max, kind }
  function mk(key, kind, max) {
    const old = meters[key]; let pos = null;
    if (old) { pos = old.m.group.position.clone(); lab.scene.remove(old.m.group); }
    const m = kind === 'A' ? I.meter({ kind: 'A', max, minor: max / 50, labels: max / 5 }) : I.meter({ kind: 'V', max, minor: VSC[max][0], labels: VSC[max][1] });
    if (pos) m.group.position.copy(pos);
    lab.add(m.group); moveDrag(m.group);
    meters[key] = { m, max, kind };
  }
  function moveDrag(g) {
    lab.draggable(g, {
      normal: new THREE.Vector3(0, 1, 0),
      onStart(p) { this.o = g.position.clone().sub(p); },
      onDrag(p) { const q = p.clone().add(this.o); g.position.set(Math.min(0.8, Math.max(-0.8, q.x)), Y, Math.min(0.34, Math.max(-0.34, q.z))); },
    });
  }
  [R1.group, R2.group].forEach(moveDrag);
  lab.draggable(ps.knob, {
    normal: new THREE.Vector3(0, 0, 1),
    onStart(p) { this.u0 = P.U; this.y0 = p.y; },
    onDrag(p) { const v = Math.round(Math.min(12, Math.max(1, this.u0 + (p.y - this.y0) * 250)) * 2) / 2; if (v !== P.U) { lab.setP('U', v); P.U = v; show(); } },
  });
  const need = () => (P.mode === 'series' ? ['A', 'V1', 'V2'] : ['A', 'A1', 'A2', 'V1']);
  function ranges() {
    const c = resistorPair(P);
    const pick = (list, v) => list.find((m) => m >= v * 1.1) || list[list.length - 1];
    return { A: ['A', pick(AR, c.I)], A1: ['A', pick(AR, c.I1)], A2: ['A', pick(AR, c.I2)], V1: ['V', pick(VR, c.U1)], V2: ['V', pick(VR, c.U2)] };
  }
  function layout() {
    const L = POS[P.mode];
    ps.group.position.set(L.ps[0], Y, L.ps[1]);
    R1.group.position.set(L.R1[0], Y, L.R1[1]); R2.group.position.set(L.R2[0], Y, L.R2[1]);
    R1.group.rotation.y = R2.group.rotation.y = 0;
    for (const k of Object.keys(meters)) { const on = need().includes(k); meters[k].m.group.visible = on; if (on && L[k]) meters[k].m.group.position.set(L[k][0], Y, L[k][1]); }
  }
  function syncMeters() {
    const r = ranges();
    for (const k of need()) { const [kind, max] = r[k]; if (!meters[k] || meters[k].max !== max) mk(k, kind, max); }
  }

  // ---------- сымдар ----------
  const RED = 0xb71c1c, BLK = 0x1d1f22, BLU = 0x1f5fb0;
  const W = Array.from({ length: 10 }, (_, i) => I.wire({ color: i < 6 ? (i === 5 ? BLK : RED) : BLU, slack: i < 6 ? 1.25 : 1.3 }));
  W.forEach((w) => lab.add(w.group));
  const tp = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.014, 0));
  const front = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0, 0.018));
  const up = (v, d = 0.006) => v.add(new THREE.Vector3(0, d, 0));
  function wires() {
    const M = (k) => meters[k].m;
    let list;
    if (P.mode === 'series') {
      list = [
        [front(ps.terms[1]), tp(M('A').terms[1]), 0], [tp(M('A').terms[0]), tp(R1.terms[0]), 1], [tp(R1.terms[1]), tp(R2.terms[0]), 2], [tp(R2.terms[1]), front(ps.terms[0]), 5],
        [tp(M('V1').terms[1]), up(tp(R1.terms[0])), 6], [tp(M('V1').terms[0]), up(tp(R1.terms[1])), 7], [tp(M('V2').terms[1]), up(tp(R2.terms[0])), 8], [tp(M('V2').terms[0]), up(tp(R2.terms[1])), 9],
      ];
    } else {
      list = [
        [front(ps.terms[1]), tp(M('A').terms[1]), 0], [tp(M('A').terms[0]), tp(M('A1').terms[1]), 1], [up(tp(M('A').terms[0])), tp(M('A2').terms[1]), 2],
        [tp(M('A1').terms[0]), tp(R1.terms[0]), 3], [tp(M('A2').terms[0]), tp(R2.terms[0]), 4], [tp(R1.terms[1]), up(tp(R2.terms[1]), 0.012), 5], [tp(R2.terms[1]), front(ps.terms[0]), 9],
        [tp(M('V1').terms[1]), up(tp(R1.terms[0])), 6], [tp(M('V1').terms[0]), up(tp(R1.terms[1])), 7],
      ];
    }
    const used = new Set();
    for (const [a, b, i] of list) { W[i].set(a, b, Y); W[i].group.visible = true; used.add(i); }
    W.forEach((w, i) => { if (!used.has(i)) w.group.visible = false; });
  }

  // ---------- көрсетулер ----------
  lab.onFrame((dt) => {
    const c = resistorPair(P), val = { A: c.I, A1: c.I1, A2: c.I2, V1: c.U1, V2: c.U2 };
    for (const k of need()) meters[k].m.update(val[k], dt);
    wires();
  });
  function show() { ps.setU(P.U); R1.setR(P.R1); R2.setR(P.R2); syncMeters(); chartsNow(); }
  function chartsNow() {
    const c = resistorPair(P);
    chR.set(2, [[P.R2, c.R]]); chI.set(2, [[P.U, c.I]]);
    const a = [], b = [];
    for (let r = 1; r <= 50; r += 0.5) { a.push([r, P.R1 + r]); b.push([r, (P.R1 * r) / (P.R1 + r)]); }
    chR.set(0, a); chR.set(1, b);
    const s = resistorPair({ ...P, mode: 'series' }), p = resistorPair({ ...P, mode: 'parallel' });
    chI.set(0, [[0, 0], [12, 12 / s.R]]); chI.set(1, [[0, 0], [12, 12 / p.R]]);
  }
  function changed(key) { syncMeters(); if (key === 'mode') layout(); show(); }
  function read() { return resistorPair(P); }
  lab.view('Жоғарыдан (схема)', { target: new THREE.Vector3(0.05, Y, 0), r: 1.15, th: 0, ph: 0.12 });
  lab.view('Амперметр', { target: () => meters.A.m.group.position.clone().add(new THREE.Vector3(0, 0.07, 0)), r: 0.3, th: 0, ph: 1.35 });
  syncMeters(); layout(); show(); wires();
}
