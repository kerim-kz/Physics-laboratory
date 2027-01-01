// Толық тізбек үшін Ом заңы: I = ε/(R + r). Вольтметр ток көзінің қысқыштарына жалғанған: U = ε − Ir = IR.
// Кілт ажыратылса, ток жоқ, вольтметр ЭҚК-ті көрсетеді (U = ε). Пайдалы қуат P = I²R, ол R = r болғанда ең үлкен.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { fullCircuit } from '../physics.js';

export const meta = {
  title: 'Толық тізбек үшін Ом заңы',
  view: { target: new THREE.Vector3(-0.02, TABLE_Y + 0.02, 0.02), r: 1.1, th: 0.0, ph: 0.98 },
  tip: 'Реостат жүгірткісін жылжыт · кілтті шерту арқылы тізбекті ажырат/тұйықта · аспаптарды үстел бетінде жылжытуға болады',
};
const RMAX = 50, AR = [0.5, 1, 2, 5, 10, 20, 50, 100, 250], VR = [3, 6, 15, 30];
const VSC = { 3: [0.1, 0.5], 6: [0.2, 1], 15: [0.5, 3], 30: [1, 5] }; // вольтметр шкаласы: [бөлік құны, сандар қадамы]

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'eps', label: 'Ток көзінің ЭҚК-і ε', min: 1, max: 24, step: 0.5, value: 12, unit: 'В', digits: 1 },
    { type: 'range', key: 'r', label: 'Ішкі кедергі r', min: 0.1, max: 5, step: 0.1, value: 1, unit: 'Ом', digits: 1 },
    { type: 'range', key: 'R', label: 'Реостат кедергісі R', min: 0, max: RMAX, step: 0.5, value: 5, unit: 'Ом', digits: 1 },
    { type: 'check', key: 'key', label: 'Кілт тұйықталған', value: true },
    { type: 'button', key: 'rec', label: 'Өлшеуді кестеге жазу (I, U)' },
    { type: 'button', key: 'clr', label: 'Кестені тазалау' },
  ], changed);
  lab.readouts([
    { key: 'I', label: 'Ток күші I (амперметр)', unit: 'А', digits: 3 },
    { key: 'U', label: 'Қысқыштардағы кернеу U (вольтметр)', unit: 'В', digits: 2 },
    { key: 'Pout', label: 'Пайдалы қуат P = I²R', unit: 'Вт', digits: 2 },
    { key: 'Ptot', label: 'Толық қуат εI', unit: 'Вт', digits: 2 },
    { key: 'eta', label: 'ПӘК η = R/(R + r)', unit: '%', digits: 1 },
    { key: 'Isc', label: 'Қысқа тұйықталу тогы ε/r', unit: 'А', digits: 1 },
    { key: 'st', label: 'Ескерту' },
  ], read);
  lab.charts();
  const chU = lab.chart({ title: 'Ток көзінің сипаттамасы U(I) = ε − Ir', x: { label: 'I, А', min: 0, minSpan: 1 }, y: { label: 'U, В', min: 0, minSpan: 5 }, series: [{ name: 'Теория', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшеулер', color: '#d4531a', dots: true }] });
  const chP = lab.chart({ title: 'Пайдалы қуаттың сыртқы кедергіге тәуелділігі P(R)', x: { label: 'R, Ом', min: 0, max: RMAX }, y: { label: 'P, Вт', min: 0 }, series: [{ name: 'P = ε²R/(R + r)²', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Қазір', color: '#d4531a', dots: true }] });
  lab.note('Кілтті ажыратып, вольтметрден ЭҚК-ті оқы. Содан кейін реостатпен R-ді өзгертіп, бірнеше (I, U) жұбын жаз: түзудің U осімен қиылысуы — ε, көлбеулігі — r. R = r болғанда пайдалы қуат ең үлкен.');

  // ---------- аспаптар ----------
  const Y = TABLE_Y;
  // аккумулятор батареясы (ЭҚК мен ішкі кедергісі жазылған)
  const bat = new THREE.Group();
  const bb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.11), lab.MAT.plastic(0x1e3a5c, 0.5)); bb.position.y = 0.04; bat.add(bb);
  const blbl = lab.MAT.drawTexture(512, 200, (c, w, h, e = 12, r = 1) => {
    c.fillStyle = '#1e3a5c'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8ecef'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '600 34px "IBM Plex Sans", sans-serif'; c.fillText('ТОК КӨЗІ', w / 2, 36);
    c.font = '700 52px "IBM Plex Mono", monospace'; c.fillText(`ε = ${fmt(e, 1)} В`, w / 2, 100); c.font = '600 40px "IBM Plex Mono", monospace'; c.fillText(`r = ${fmt(r, 1)} Ом`, w / 2, 160);
  });
  const blm = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.0625), new THREE.MeshBasicMaterial({ map: blbl.tex })); blm.position.set(0, 0.04, 0.0555); bat.add(blm);
  const bterms = [];
  for (const [x, col] of [[-0.055, 0x1a1a1a], [0.055, 0xb71c1c]]) { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.0075, 0.014, 20), lab.MAT.plastic(col, 0.35))); t.children[0].position.y = 0.007; t.position.set(x, 0.08, 0.02); bat.add(t); bterms.push(t); }
  bat.position.set(-0.32, Y, -0.1); lab.add(bat);
  // пышақты кілт
  const key = new THREE.Group();
  const kb = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, 0.05), lab.MAT.wood({ tone: [180, 140, 96] })); kb.position.y = 0.006; key.add(kb);
  const kterms = [];
  for (const x of [-0.04, 0.04]) { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.022, 0.014), lab.MAT.metal('brass'))); t.children[0].position.y = 0.023; t.position.set(x, 0, 0); key.add(t); kterms.push(t); const s = new THREE.Group(); s.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.012, 16), lab.MAT.metal('brass'))); s.children[0].position.y = 0.018; s.position.set(x, 0, 0.016); key.add(s); kterms.push(s); }
  const blade = new THREE.Group(); blade.position.set(-0.04, 0.03, 0);
  const bl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.003, 0.01), lab.MAT.metal('copper')); bl.position.x = 0.045; blade.add(bl);
  const hnd = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.025, 16), lab.MAT.plastic(0x15181b)); hnd.position.set(0.09, 0.012, 0); blade.add(hnd);
  key.add(blade);
  key.position.set(-0.05, Y, -0.2); lab.add(key);
  lab.draggable(hnd, { normal: new THREE.Vector3(0, 0, 1), onStart() { lab.setP('key', !P.key); P.key = !P.key; show(); }, onDrag() {} });
  const rh = I.rheostat({ Rmax: RMAX }); rh.group.position.set(0.12, Y, 0.15); lab.add(rh.group);
  let am = null, vm = null, amMax = 0, vmMax = 0;
  const amPos = new THREE.Vector3(0.22, Y, -0.13), vmPos = new THREE.Vector3(-0.36, Y, 0.14);
  function buildMeters(force) {
    const c = calc(), ia = AR.find((m) => m >= Math.abs(c.I) * 1.1) || AR[AR.length - 1], uv = VR.find((m) => m >= P.eps * 1.02) || VR[VR.length - 1];
    if (force || ia !== amMax) { if (am) { amPos.copy(am.group.position); lab.scene.remove(am.group); } amMax = ia; am = I.meter({ kind: 'A', max: ia, minor: ia / 50, labels: ia / 5 }); am.group.position.copy(amPos); lab.add(am.group); moveDrag(am.group); }
    if (force || uv !== vmMax) { if (vm) { vmPos.copy(vm.group.position); lab.scene.remove(vm.group); } vmMax = uv; vm = I.meter({ kind: 'V', max: uv, minor: VSC[uv][0], labels: VSC[uv][1] }); vm.group.position.copy(vmPos); lab.add(vm.group); moveDrag(vm.group); }
  }
  lab.draggable(rh.slider, {
    normal: new THREE.Vector3(0, 1, 0),
    onDrag(p) { const x = p.x - rh.group.position.x; const u = (x + rh.L / 2) / rh.L; lab.setP('R', Math.round(Math.min(1, Math.max(0, u)) * RMAX * 2) / 2); show(); },
  });
  function moveDrag(g) {
    lab.draggable(g, {
      normal: new THREE.Vector3(0, 1, 0),
      onStart(p) { this.o = g.position.clone().sub(p); },
      onDrag(p) { const q = p.clone().add(this.o); g.position.set(Math.min(0.8, Math.max(-0.8, q.x)), Y, Math.min(0.34, Math.max(-0.34, q.z))); },
    });
  }
  [bat, key, rh.group].forEach(moveDrag);

  // ---------- сымдар ----------
  const RED = 0xb71c1c, BLK = 0x1d1f22, BLU = 0x1f5fb0;
  const W = [I.wire({ color: RED }), I.wire({ color: RED }), I.wire({ color: RED }), I.wire({ color: BLK }), I.wire({ color: BLU, slack: 1.3 }), I.wire({ color: BLU, slack: 1.3 })];
  W.forEach((w) => lab.add(w.group));
  const tp = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.014, 0));
  function wires() {
    W[0].set(tp(bterms[1]), tp(kterms[1]), Y); // ток көзі (+) → кілт
    W[1].set(tp(kterms[3]), tp(am.terms[1]), Y); // кілт → амперметр (+)
    W[2].set(tp(am.terms[0]), tp(rh.terms[1]), Y); // амперметр (−) → реостат жүгірткісі
    W[3].set(tp(rh.terms[0]), tp(bterms[0]), Y); // реостат → ток көзі (−)
    W[4].set(tp(vm.terms[1]), tp(bterms[1]).add(new THREE.Vector3(0, 0.006, 0)), Y); // вольтметр қысқыштарға
    W[5].set(tp(vm.terms[0]), tp(bterms[0]).add(new THREE.Vector3(0, 0.006, 0)), Y);
  }

  // ---------- физика ----------
  function calc() { if (!P.key) return { I: 0, U: P.eps, Pout: 0, Ptot: 0, eta: null, Isc: P.eps / P.r }; return fullCircuit({ E: P.eps, r: P.r, R: P.R }); }
  lab.onFrame((dt) => {
    const c = calc();
    am.update(c.I, dt); vm.update(c.U, dt);
    blade.rotation.z = P.key ? 0 : 1.0;
    wires();
  });
  const recs = [];
  function show() { rh.set(P.R / RMAX); blbl.redraw(P.eps, P.r); buildMeters(false); chP.set(1, P.key ? [[P.R, calc().Pout]] : []); }
  function theory() {
    const a = [];
    for (let R = 0; R <= RMAX + 1e-9; R += 0.25) { const I0 = P.eps / (R + P.r); a.push([R, I0 * I0 * R]); }
    chP.set(0, a); chU.set(0, [[0, P.eps], [P.eps / P.r, 0]]);
  }
  function changed(k) {
    if (k === 'rec') { const c = calc(); recs.push([c.I, c.U]); chU.set(1, recs.slice()); return; }
    if (k === 'clr') { recs.length = 0; chU.set(1, []); return; }
    if (k === 'eps' || k === 'r') { recs.length = 0; chU.set(1, []); }
    show(); theory();
  }
  function read() {
    const c = calc();
    const st = !P.key ? 'Кілт ажыратылған — вольтметр ЭҚК-ті көрсетеді' : P.R < 0.5 ? 'Қысқа тұйықталуға жақын! Ток өте үлкен' : Math.abs(P.R - P.r) < 0.26 ? 'R ≈ r: пайдалы қуат ең үлкен' : '—';
    return { I: c.I, U: c.U, Pout: c.Pout, Ptot: c.Ptot, eta: c.eta === null ? null : c.eta * 100, Isc: c.Isc, st };
  }
  lab.view('Амперметр', { target: () => am.group.position.clone().add(new THREE.Vector3(0, 0.07, 0)), r: 0.3, th: 0, ph: 1.35 });
  lab.view('Вольтметр', { target: () => vm.group.position.clone().add(new THREE.Vector3(0, 0.07, 0)), r: 0.3, th: 0, ph: 1.35 });
  lab.view('Жоғарыдан (схема)', { target: new THREE.Vector3(0, Y, 0), r: 1.1, th: 0, ph: 0.15 });
  buildMeters(true); show(); theory(); wires();
}
