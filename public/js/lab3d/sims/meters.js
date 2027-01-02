// №3 зертханалық жұмыс: электр тізбегін жинау, ток күші мен кернеуді өлшеу. Амперметр тізбектей, вольтметр параллель жалғанады.
// Шам (R_ш = 8 Ом, тұрақты деп алынған — модель) мен резистор (R = 4 Ом) тізбектей: I = U/(R_ш + R), U = U_ш + U_R.
// Аспаптар идеал деп алынады (амперметр кедергісі ≈ 0, вольтметрдікі ≈ ∞).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';

export const meta = {
  title: 'Ток күші мен кернеуді өлшеу (тізбекті жинау)',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.02, 0.02), r: 1.15, th: 0.0, ph: 0.95 },
  tip: 'Кілттің тұтқасын шертіп тізбекті тұйықта/ажырат · вольтметрді шамға, резисторға не ток көзіне жалға · амперметрдің орнын ауыстыр — көрсетуі өзгере ме?',
};
const RL = 8, RR = 4, Y = TABLE_Y;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'U', label: 'Ток көзінің кернеуі', min: 1.5, max: 6, step: 1.5, value: 4.5, unit: 'В', digits: 1 },
    { type: 'check', key: 'on', label: 'Кілт тұйықталған', value: true },
    { type: 'select', key: 'vm', label: 'Вольтметр қосылған', value: 'lamp', options: [['lamp', 'Шамға параллель'], ['res', 'Резисторға параллель'], ['src', 'Ток көзіне параллель']] },
    { type: 'select', key: 'am', label: 'Амперметрдің орны', value: 'a', options: [['a', 'Ток көзінен кейін'], ['b', 'Шам мен резистордың арасында']] },
    { type: 'button', key: 'rec', label: 'U_ш мен U_R-ді жазу' },
    { type: 'button', key: 'clr', label: 'Кестені тазалау' },
  ], changed);
  const calc = () => { const I0 = P.on ? P.U / (RL + RR) : 0; return { I: I0, UL: I0 * RL, UR: I0 * RR, V: P.vm === 'lamp' ? I0 * RL : P.vm === 'res' ? I0 * RR : P.U }; };
  lab.readouts([
    { key: 'I', label: 'Амперметр I', unit: 'А', digits: 3 },
    { key: 'V', label: 'Вольтметр U', unit: 'В', digits: 2 },
    { key: 'chk', label: 'U_ш + U_R' },
    { key: 'R', label: 'Тізбектің кедергісі R_ш + R', unit: 'Ом', digits: 0 },
    { key: 'st', label: 'Ескерту' },
  ], () => {
    const c = calc();
    return { I: c.I, V: c.V, chk: `${fmt(c.UL, 2)} + ${fmt(c.UR, 2)} = ${fmt(c.UL + c.UR, 2)} В`, R: RL + RR,
      st: !P.on ? (P.vm === 'src' ? 'Тізбек ажыратылған: вольтметр ток көзінің кернеуін көрсетеді' : 'Тізбек ажыратылған: ток жоқ') : 'Амперметрдің көрсетуі оның орнына тәуелсіз' };
  });
  lab.charts();
  const ch = lab.chart({ title: 'Тізбектей жалғау: U = U_ш + U_R', x: { label: 'U (ток көзі), В', min: 0, max: 6.5 }, y: { label: 'кернеу, В', min: 0, max: 6.5 }, series: [{ name: 'U_ш (шам)', color: '#e0761b', width: 0, dots: true }, { name: 'U_R (резистор)', color: '#1f5fd1', width: 0, dots: true }, { name: 'U_ш + U_R', color: '#2b8a3e', width: 0, dots: true }, { name: 'теория', color: '#8a94a0', width: 1, dash: [5, 4] }] });
  ch.set(3, [[0, 0], [6.5, 6.5], [NaN, NaN], [0, 0], [6.5, (6.5 * RL) / (RL + RR)], [NaN, NaN], [0, 0], [6.5, (6.5 * RR) / (RL + RR)]]);
  lab.note('Амперметр тізбекке тізбектей (ток өтетін жолға), вольтметр — кернеуін өлшейтін бөлікке параллель жалғанады; «+» қысқышы ток көзінің «+» жағына қаратылады. Тізбектей жалғанған өткізгіштердің бәрінде ток күші бірдей, сондықтан амперметрдің көрсетуі оның тізбектегі орнына тәуелсіз. Жеке бөліктердегі кернеулердің қосындысы ток көзінің кернеуіне тең: U = U_ш + U_R. Кедергісі үлкен бөлікте кернеу де үлкен: U_ш/U_R = R_ш/R.');

  // ---------- аспаптар ----------
  const ps = I.powerSupply(); ps.group.position.set(-0.34, Y, -0.12); lab.add(ps.group);
  const key = new THREE.Group();
  const kb = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, 0.05), lab.MAT.wood({ tone: [180, 140, 96] })); kb.position.y = 0.006; key.add(kb);
  const kterms = [];
  for (const x of [-0.04, 0.04]) { const t = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.022, 0.014), lab.MAT.metal('brass')); m.position.y = 0.023; t.add(m); t.position.set(x, 0, 0); key.add(t); kterms.push(t); const s = new THREE.Group(); const sm = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.01, 14), lab.MAT.metal('brass')); sm.position.y = 0.017; s.add(sm); s.position.set(x, 0, 0.017); key.add(s); kterms.push(s); }
  const blade = new THREE.Group(); blade.position.set(-0.04, 0.03, 0);
  const bl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.003, 0.01), lab.MAT.metal('copper')); bl.position.x = 0.045; blade.add(bl);
  const hnd = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.025, 16), lab.MAT.plastic(0x15181b)); hnd.position.set(0.09, 0.012, 0); blade.add(hnd);
  key.add(blade); key.position.set(-0.08, Y, -0.22); lab.add(key);
  lab.tag(key, 'Кілт', new THREE.Vector3(0, 0.06, 0));
  lab.draggable(hnd, { normal: new THREE.Vector3(0, 0, 1), onStart() { P.on = !P.on; lab.setP('on', P.on); }, onDrag() {} });
  const lp = I.lamp(); lp.group.position.set(0.3, Y, 0.04); lab.add(lp.group); lab.tag(lp.group, `Шам (${RL} Ом)`, new THREE.Vector3(0, 0.12, 0));
  const res = I.resistorBoard(RR); res.group.position.set(0.02, Y, 0.17); lab.add(res.group); lab.tag(res.group, `Резистор (${RR} Ом)`, new THREE.Vector3(0, 0.07, 0));
  const am = I.meter({ kind: 'A', max: 1, minor: 0.02, labels: 0.2 }); lab.add(am.group);
  const vm = I.meter({ kind: 'V', max: 6, minor: 0.2, labels: 1 }); lab.add(vm.group);
  const AMPOS = { a: new THREE.Vector3(0.16, Y, -0.17), b: new THREE.Vector3(0.3, Y, 0.24) };
  const VMPOS = { lamp: new THREE.Vector3(0.45, Y, -0.1), res: new THREE.Vector3(-0.24, Y, 0.22), src: new THREE.Vector3(-0.5, Y, 0.1) };

  // ---------- сымдар ----------
  const RED = 0xb71c1c, BLK = 0x1d1f22, BLU = 0x1f5fb0;
  const W = [0, 1, 2, 3, 4].map((i) => I.wire({ color: i < 2 ? RED : BLK })), WV = [I.wire({ color: BLU, slack: 1.3 }), I.wire({ color: BLU, slack: 1.3 })];
  [...W, ...WV].forEach((w) => lab.add(w.group));
  const tp = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.014, 0));
  const front = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0, 0.018));
  const up = (v) => v.add(new THREE.Vector3(0, 0.006, 0));
  function wires() {
    const kIn = tp(kterms[1]), kOut = tp(kterms[3]);
    W[0].set(front(ps.terms[1]), kIn, Y); // ток көзі (+) → кілт
    if (P.am === 'a') {
      W[1].set(kOut, tp(am.terms[1]), Y); // кілт → амперметр (+)
      W[2].set(tp(am.terms[0]), tp(lp.terms[1]), Y); // амперметр (−) → шам
      W[3].set(tp(lp.terms[0]), tp(res.terms[1]), Y); // шам → резистор
    } else {
      W[1].set(kOut, tp(lp.terms[1]), Y); // кілт → шам
      W[2].set(tp(lp.terms[0]), tp(am.terms[1]), Y); // шам → амперметр (+)
      W[3].set(tp(am.terms[0]), tp(res.terms[1]), Y); // амперметр (−) → резистор
    }
    W[4].set(tp(res.terms[0]), front(ps.terms[0]), Y); // резистор → ток көзі (−)
    const [a, b] = P.vm === 'lamp' ? [lp.terms[1], lp.terms[0]] : P.vm === 'res' ? [res.terms[1], res.terms[0]] : [ps.terms[1], ps.terms[0]];
    const fa = P.vm === 'src' ? up(front(a)) : up(tp(a)), fb = P.vm === 'src' ? up(front(b)) : up(tp(b));
    WV[0].set(tp(vm.terms[1]), fa, Y); WV[1].set(tp(vm.terms[0]), fb, Y);
  }
  lab.onFrame((dt) => {
    const c = calc();
    am.update(c.I, dt); vm.update(c.V, dt);
    lp.glow(c.I * c.I * RL * 1.4);
    blade.rotation.z = P.on ? 0 : 1.0;
    am.group.position.lerp(AMPOS[P.am], Math.min(1, dt * 6)); vm.group.position.lerp(VMPOS[P.vm], Math.min(1, dt * 6));
    wires();
  });
  const recs = [[], [], []];
  function changed(k) {
    if (k === 'rec') { const c = calc(); if (!P.on) return; recs[0].push([P.U, c.UL]); recs[1].push([P.U, c.UR]); recs[2].push([P.U, c.UL + c.UR]); recs.forEach((r, i) => ch.set(i, r.slice())); return; }
    if (k === 'clr') { recs.forEach((r, i) => { r.length = 0; ch.set(i, []); }); return; }
    ps.setU(P.U);
  }
  am.group.position.copy(AMPOS.a); vm.group.position.copy(VMPOS.lamp); ps.setU(P.U);
  lab.view('Амперметр', { target: () => am.group.position.clone().add(new THREE.Vector3(0, 0.07, 0)), r: 0.3, th: 0, ph: 1.35 });
  lab.view('Вольтметр', { target: () => vm.group.position.clone().add(new THREE.Vector3(0, 0.07, 0)), r: 0.3, th: 0, ph: 1.35 });
  lab.view('Жоғарыдан (схема)', { target: new THREE.Vector3(0, Y, 0.02), r: 1.1, th: 0, ph: 0.12 });
  lab.play();
}
