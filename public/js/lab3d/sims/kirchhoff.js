// Кирхгоф ережелері: екі ток көзі және үш тармақты тізбек. A түйінінде I₁ + I₂ = I₃; әр тұйық контурда ΣIR = Σℰ.
// Ток көздері идеал (ішкі кедергісі 0, кері токты да өткізеді — нақты тәжірибеде аккумулятор қолданылады), амперметрлер идеал (R_A → 0), вольтметр идеал (R_V → ∞).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { twoSources } from '../physics.js';

export const meta = {
  title: 'Кирхгоф ережелері (тармақталған тізбек)',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.02, 0.02), r: 1.6, th: 0.0, ph: 0.82 },
  tip: 'Ток көздерінің тұтқаларын жоғары-төмен сүйре · амперметрлердің нөлі ортада: тілі солға ауытқыса, ток сызбадағы бағытқа қарсы',
};
const Y = TABLE_Y, XS = [-0.4, 0.4, 0], ZA = -0.33, ZB = 0.33, AR = [0.5, 1, 2, 5, 10, 20];

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'E1', label: 'ЭҚК ℰ₁', min: 0, max: 12, step: 0.5, value: 9, unit: 'В', digits: 1 },
    { type: 'range', key: 'E2', label: 'ЭҚК ℰ₂', min: 0, max: 12, step: 0.5, value: 4.5, unit: 'В', digits: 1 },
    { type: 'range', key: 'R1', label: 'R₁', min: 1, max: 20, step: 1, value: 4, unit: 'Ом', digits: 0 },
    { type: 'range', key: 'R2', label: 'R₂', min: 1, max: 20, step: 1, value: 6, unit: 'Ом', digits: 0 },
    { type: 'range', key: 'R3', label: 'R₃', min: 1, max: 20, step: 1, value: 10, unit: 'Ом', digits: 0 },
  ], changed);
  lab.readouts([
    { key: 'I1', label: 'I₁ (ℰ₁ тармағы, A-ға қарай)', unit: 'А', digits: 3 },
    { key: 'I2', label: 'I₂ (ℰ₂ тармағы, A-ға қарай)', unit: 'А', digits: 3 },
    { key: 'I3', label: 'I₃ (R₃ тармағы, A-дан B-ға)', unit: 'А', digits: 3 },
    { key: 'node', label: 'A түйіні: I₁ + I₂ − I₃', unit: 'А', digits: 3 },
    { key: 'l1', label: 'Сол контур: I₁R₁ + I₃R₃ − ℰ₁', unit: 'В', digits: 3 },
    { key: 'l2', label: 'Оң контур: I₂R₂ + I₃R₃ − ℰ₂', unit: 'В', digits: 3 },
    { key: 'U', label: 'Вольтметр: U_AB', unit: 'В', digits: 2 },
    { key: 'Ps', label: 'Көздердің қуаты ℰ₁I₁ + ℰ₂I₂', unit: 'Вт', digits: 2 },
    { key: 'Pr', label: 'Резисторлардағы қуат ΣI²R', unit: 'Вт', digits: 2 },
  ], read);
  lab.charts();
  const chE = lab.chart({ title: 'Токтардың ℰ₂-ге тәуелділігі (қалғаны тұрақты)', x: { label: 'ℰ₂, В', min: 0, max: 12 }, y: { label: 'I, А', minSpan: 1 }, series: [{ name: 'I₁', color: '#1f6feb', width: 1.5 }, { name: 'I₂', color: '#d4531a', width: 1.5 }, { name: 'I₃', color: '#2e9e4f', width: 1.5 }, { name: 'Қазір', color: '#111', dots: true }] });
  const chR = lab.chart({ title: 'Токтардың R₃-ке тәуелділігі', x: { label: 'R₃, Ом', min: 0, max: 20 }, y: { label: 'I, А', minSpan: 1 }, series: [{ name: 'I₁', color: '#1f6feb', width: 1.5 }, { name: 'I₂', color: '#d4531a', width: 1.5 }, { name: 'I₃', color: '#2e9e4f', width: 1.5 }, { name: 'Қазір', color: '#111', dots: true }] });
  lab.note('Бірінші ереже: түйінге кіретін токтардың қосындысы шығатын токтардың қосындысына тең (заряд сақталады). Екінші ереже: тұйық контурдағы кернеудің түсулерінің қосындысы ЭҚК-тердің қосындысына тең (энергия сақталады). Ток теріс шықса, оның нақты бағыты сызбадағыға қарама-қарсы — онда ℰ₂ көзі зарядталады.');

  // ---------- түйіндер (жезден жасалған клеммалық шина) ----------
  function bar(z, name) {
    const g = new THREE.Group(); g.position.set(0, Y, z); lab.add(g);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.012, 0.045), lab.MAT.plastic(0x2a3036, 0.5)); b.position.y = 0.006; g.add(b);
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.003, 0.012), lab.MAT.metal('brass')); s.position.y = 0.0135; g.add(s);
    const terms = {};
    for (const x of [-0.4, 0, 0.19, 0.4]) { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.014, 14), lab.MAT.metal('brass'))); t.position.set(x, 0.02, 0); g.add(t); terms[x] = t; }
    const tg = lab.tag(g, name, new THREE.Vector3(-0.5, 0.03, 0));
    return { g, terms, tg };
  }
  const NA = bar(ZA, 'A түйіні'), NB = bar(ZB, 'B түйіні');

  // ---------- тармақтар ----------
  const meters = [null, null, null], ranges = [0, 0, 0];
  function mkMeter(k, max) {
    if (meters[k]) lab.scene.remove(meters[k].group);
    const m = I.meter({ kind: 'A', min: -max, max, minor: max / 10, labels: max / 2 });
    m.group.position.set(XS[k], Y, -0.2); lab.add(m.group); meters[k] = m; ranges[k] = max;
  }
  const Rs = [0, 1, 2].map((k) => { const r = I.resistorBoard(P[`R${k + 1}`]); r.group.position.set(XS[k], Y, -0.02); r.group.rotation.y = Math.PI / 2; lab.add(r.group); return r; });
  // ток көздері тармақтың сыртқы жағында, беті тізбекке қарай бұрылған
  const PS = [0, 1].map((k) => { const p = I.powerSupply(); p.group.position.set(k ? 0.63 : -0.63, Y, 0.08); p.group.rotation.y = k ? -Math.PI / 2 : Math.PI / 2; lab.add(p.group); return p; });
  PS.forEach((p, k) => {
    const key = `E${k + 1}`;
    lab.draggable(p.knob, {
      onStart(q) { this.u0 = P[key]; this.y0 = q.y; },
      normal: new THREE.Vector3(k ? 1 : -1, 0, 0),
      onDrag(q) { const v = Math.round(Math.min(12, Math.max(0, this.u0 + (q.y - this.y0) * 250)) * 2) / 2; if (v !== P[key]) { lab.setP(key, v); P[key] = v; show(); } },
    });
  });
  const psTags = PS.map((p, k) => lab.tag(p.group, `ℰ${k ? '₂' : '₁'}`, new THREE.Vector3(0, 0.13, 0)));
  const V = I.meter({ kind: 'V', max: 15, minor: 0.5, labels: 3 }); V.group.position.set(0.19, Y, 0.1); V.group.rotation.y = -0.2; lab.add(V.group);
  // токтың нақты бағытын көрсететін нұсқамалар
  const arrows = [0xd4531a, 0xd4531a, 0xd4531a].map((c) => { const a = I.arrow({ color: c, radius: 0.003 }); lab.add(a.group); return a; });
  const anchors = [0, 1, 2].map((k) => { const o = new THREE.Object3D(); o.position.set(XS[k] + 0.075, Y + 0.03, -0.02); lab.scene.add(o); return o; });
  const aTags = anchors.map((o, k) => lab.tag(o, '', new THREE.Vector3(0.02, 0.03, 0)));

  // ---------- сымдар ----------
  const RED = 0xb71c1c, BLK = 0x1d1f22, BLU = 0x1f5fb0;
  const W = Array.from({ length: 13 }, (_, i) => { const w = I.wire({ color: i >= 11 ? BLU : i % 4 === 0 ? BLK : RED, slack: 1.2, radius: i >= 11 ? 0.0013 : 0.0018 }); lab.add(w.group); return w; });
  const tp = (t, d = 0.01) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, d, 0));
  const front = (t) => t.localToWorld(new THREE.Vector3(0, 0, 0.018));
  function wires() {
    const L = [];
    // 1 және 2 тармақ: B → көз (−) → көз (+) → R → амперметр (+ → −) → A
    [0, 1].forEach((k) => { const x = XS[k], p = PS[k], r = Rs[k], m = meters[k]; L.push([tp(NB.terms[x]), front(p.terms[0])], [front(p.terms[1]), tp(r.terms[0])], [tp(r.terms[1]), tp(m.terms[1])], [tp(m.terms[0]), tp(NA.terms[x])]); });
    // 3 тармақ: A → амперметр (+ → −) → R₃ → B
    const m3 = meters[2], r3 = Rs[2];
    L.push([tp(NA.terms[0]), tp(m3.terms[1])], [tp(m3.terms[0]), tp(r3.terms[1])], [tp(r3.terms[0]), tp(NB.terms[0])]);
    // вольтметр A мен B түйіндеріне
    L.push([tp(V.terms[1]), tp(NA.terms[0.19])], [tp(V.terms[0]), tp(NB.terms[0.19])]);
    W.forEach((w, i) => { if (L[i]) { w.group.visible = true; w.set(L[i][0], L[i][1], Y); } else w.group.visible = false; });
  }

  // ---------- есептеу және көрсету ----------
  const calc = () => twoSources(P);
  function syncMeters() {
    const c = calc(), I3 = [c.I1, c.I2, c.I3];
    I3.forEach((v, k) => { const need = AR.find((m) => m >= Math.abs(v) * 1.1) || AR[AR.length - 1]; if (need !== ranges[k]) mkMeter(k, need); });
  }
  function show() {
    syncMeters();
    PS[0].setU(P.E1); PS[1].setU(P.E2); psTags.forEach((t, k) => t.set(`ℰ${k ? '₂' : '₁'} = ${fmt(P[`E${k + 1}`], 1)} В`)); Rs.forEach((r, k) => r.setR(P[`R${k + 1}`]));
    const c = calc(), cur = [c.I1, c.I2, c.I3], sgn = [-1, -1, 1];
    const mx = Math.max(...cur.map(Math.abs), 1e-9);
    cur.forEach((v, k) => {
      arrows[k].set(anchors[k].position, new THREE.Vector3(0, 0, sgn[k] * v), 0.1 / mx);
      aTags[k].set(`I${'₁₂₃'[k]} = ${fmt(Math.abs(v), 2)} А${v < -1e-9 ? ' (кері)' : ''}`);
    });
    const e2 = [[], [], []], r3 = [[], [], []];
    for (let e = 0; e <= 12; e += 0.25) { const s = twoSources({ ...P, E2: e }); e2[0].push([e, s.I1]); e2[1].push([e, s.I2]); e2[2].push([e, s.I3]); }
    for (let r = 1; r <= 20; r += 0.25) { const s = twoSources({ ...P, R3: r }); r3[0].push([r, s.I1]); r3[1].push([r, s.I2]); r3[2].push([r, s.I3]); }
    e2.forEach((d, i) => chE.set(i, d)); r3.forEach((d, i) => chR.set(i, d));
    chE.set(3, [[P.E2, c.I1], [P.E2, c.I2], [P.E2, c.I3]]); chR.set(3, [[P.R3, c.I1], [P.R3, c.I2], [P.R3, c.I3]]);
  }
  lab.onFrame((dt) => {
    const c = calc(); [c.I1, c.I2, c.I3].forEach((v, k) => meters[k].update(v, dt)); V.update(c.V, dt);
    wires();
  });
  function changed() { show(); }
  function read() {
    const c = calc();
    return { I1: c.I1, I2: c.I2, I3: c.I3, node: c.I1 + c.I2 - c.I3, l1: c.I1 * P.R1 + c.I3 * P.R3 - P.E1, l2: c.I2 * P.R2 + c.I3 * P.R3 - P.E2, U: c.V, Ps: P.E1 * c.I1 + P.E2 * c.I2, Pr: c.I1 ** 2 * P.R1 + c.I2 ** 2 * P.R2 + c.I3 ** 2 * P.R3 };
  }
  lab.view('Жоғарыдан (схема)', { target: new THREE.Vector3(0, Y, 0), r: 1.25, th: 0, ph: 0.1 });
  lab.view('Амперметрлер', { target: new THREE.Vector3(0, Y + 0.06, -0.2), r: 0.75, th: 0, ph: 1.3 });
  show(); wires();
}
