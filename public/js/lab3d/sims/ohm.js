// Ом заңы: ток көзі → амперметр → реостат → резистор/шам → ток көзі; вольтметр жүктемеге параллель.
// Тізбек Кирхгоф заңдарымен шешіледі (ток көзінің ішкі кедергісі, амперметр мен вольтметрдің кедергілері ескеріледі).
// Шамның кедергісі қылсымның қызуына байланысты өседі: R(U) = 5 + 35(1 − e^(−U/4)) Ом — ВАС иілген.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { circuit, lampR } from '../physics.js';

export const meta = {
  title: 'Ом заңы',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.02, 0.03), r: 1.15, th: 0.0, ph: 0.98 },
  tip: 'Ток көзінің тұтқасын жоғары-төмен сүйре · реостат жүгірткісін жылжыт · аспаптарды үстел үстінде жылжытуға болады',
};
const RMAX = 20, RV = 1e4, RA = 0.05, RIN = 0.2;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'el', label: 'Тізбектегі элемент', value: 'res', options: [['res', 'Резистор'], ['lamp', 'Қыздыру шамы (6 В)']] },
    { type: 'range', key: 'R', label: 'Резистордың кедергісі R', min: 2, max: 50, step: 1, value: 10, unit: 'Ом', digits: 0 },
    { type: 'range', key: 'U', label: 'Ток көзінің кернеуі ℰ', min: 0, max: 12, step: 0.1, value: 4, unit: 'В', digits: 1 },
    { type: 'range', key: 'rh', label: 'Реостат кедергісі', min: 0, max: RMAX, step: 0.1, value: 0, unit: 'Ом', digits: 1 },
    { type: 'select', key: 'Ar', label: 'Амперметрдің өлшеу шегі', value: '2', options: [['2', '0 … 2 А'], ['6', '0 … 6 А']] },
    { type: 'button', key: 'rec', label: 'Өлшеуді кестеге жазу (U, I)' },
    { type: 'button', key: 'clr', label: 'Кестені тазалау' },
  ], changed);
  lab.readouts([
    { key: 'U', label: 'Вольтметр U', unit: 'В', digits: 2 },
    { key: 'I', label: 'Амперметр I', unit: 'А', digits: 3 },
    { key: 'Rm', label: 'Кедергі R = U / I', unit: 'Ом', digits: 1 },
    { key: 'P', label: 'Қуат P = UI', unit: 'Вт', digits: 2 },
    { key: 'Rt', label: 'Тізбектің толық кедергісі', unit: 'Ом', digits: 2 },
    { key: 'st', label: 'Ескерту' },
  ], read);
  lab.charts();
  const chI = lab.chart({ title: 'Вольт-амперлік сипаттама I(U)', x: { label: 'U, В', min: 0, max: 12 }, y: { label: 'I, А', min: 0 }, series: [{ name: 'Теория', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшеулер', color: '#d4531a', dots: true }] });
  const chR = lab.chart({ title: 'Кедергінің кернеуге тәуелділігі R(U)', x: { label: 'U, В', min: 0, max: 12 }, y: { label: 'R, Ом', min: 0 }, series: [{ name: 'Теория', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшеулер', color: '#1f6feb', dots: true }] });
  lab.note('Тәжірибе: кернеуді 0-ден 12 В-қа дейін біртіндеп арттырып, әр қадамда кестеге жаз. Резистордың I(U) графигі — түзу (R тұрақты), шамдікі — иілген: қылсым қызған сайын кедергісі артады.');

  // ---------- аспаптар ----------
  const Y = TABLE_Y;
  const ps = I.powerSupply(); ps.group.position.set(-0.3, Y, -0.13); lab.add(ps.group);
  const rh = I.rheostat({ Rmax: RMAX }); rh.group.position.set(-0.05, Y, 0.15); lab.add(rh.group);
  const res = I.resistorBoard(P.R); res.group.position.set(0.22, Y, -0.02); lab.add(res.group);
  const lp = I.lamp(); lp.group.position.copy(res.group.position); lab.add(lp.group);
  const vm = I.meter({ kind: 'V', max: 15, minor: 0.5, labels: 3 }); vm.group.position.set(0.36, Y, 0.08); lab.add(vm.group);
  let am = null;
  const amPos = new THREE.Vector3(0.0, Y, -0.15);
  function buildAm() {
    if (am) { amPos.copy(am.group.position); lab.scene.remove(am.group); }
    const mx = +P.Ar;
    am = I.meter({ kind: 'A', max: mx, minor: mx === 2 ? 0.05 : 0.2, labels: mx === 2 ? 0.5 : 1 });
    am.group.position.copy(amPos); lab.add(am.group);
    moveDrag(am.group);
  }
  // ток көзінің тұтқасы: тік сүйреу кернеуді өзгертеді
  lab.draggable(ps.knob, {
    normal: new THREE.Vector3(0, 0, 1),
    onStart(p) { this.u0 = P.U; this.y0 = p.y; },
    onDrag(p) { const v = Math.round(Math.min(12, Math.max(0, this.u0 + (p.y - this.y0) * 250)) * 10) / 10; lab.setP('U', v); show(); },
  });
  // реостат жүгірткісі
  lab.draggable(rh.slider, {
    normal: new THREE.Vector3(0, 1, 0),
    onDrag(p) { const x = p.x - rh.group.position.x; const u = (x + rh.L / 2) / rh.L; lab.setP('rh', Math.round(Math.min(1, Math.max(0, u)) * RMAX * 10) / 10); show(); },
  });
  // аспаптарды үстел бетінде жылжыту
  function moveDrag(g) {
    lab.draggable(g, {
      normal: new THREE.Vector3(0, 1, 0),
      onStart(p) { this.o = g.position.clone().sub(p); },
      onDrag(p) { const q = p.clone().add(this.o); g.position.set(Math.min(0.8, Math.max(-0.8, q.x)), Y, Math.min(0.34, Math.max(-0.34, q.z))); if (g === res.group || g === lp.group) { res.group.position.copy(g.position); lp.group.position.copy(g.position); } },
    });
  }
  [ps.group, rh.group, res.group, lp.group, vm.group].forEach(moveDrag);
  buildAm();

  // ---------- сымдар ----------
  const RED = 0xb71c1c, BLK = 0x1d1f22, BLU = 0x1f5fb0;
  const W = [I.wire({ color: RED }), I.wire({ color: RED }), I.wire({ color: RED }), I.wire({ color: BLK }), I.wire({ color: BLU, slack: 1.3 }), I.wire({ color: BLU, slack: 1.3 })];
  W.forEach((w) => lab.add(w.group));
  const tp = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.014, 0));
  const front = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0, 0.018));
  function wires() {
    const load = P.el === 'lamp' ? lp : res;
    const fy = Y;
    W[0].set(front(ps.terms[1]), tp(am.terms[1]), fy); // ток көзі (+) → амперметр (+)
    W[1].set(tp(am.terms[0]), tp(rh.terms[0]), fy); // амперметр (−) → реостат
    W[2].set(tp(rh.terms[1]), tp(load.terms[0]), fy); // реостат жүгірткісі → жүктеме
    W[3].set(tp(load.terms[1]), front(ps.terms[0]), fy); // жүктеме → ток көзі (−)
    W[4].set(tp(vm.terms[1]), tp(load.terms[0]).add(new THREE.Vector3(0, 0.006, 0)), fy); // вольтметр параллель
    W[5].set(tp(vm.terms[0]), tp(load.terms[1]).add(new THREE.Vector3(0, 0.006, 0)), fy);
  }

  // ---------- физика ----------
  let C = null;
  function solve() { C = circuit({ E: P.U, r: RIN, RA, RV, Rrh: P.rh, load: P.el, R: P.R }); }
  lab.onFrame((dt) => {
    solve();
    am.update(C.I, dt); vm.update(C.U, dt);
    lp.glow(P.el === 'lamp' ? C.P : 0);
    wires();
  });
  function changed(key) {
    if (key === 'Ar') { buildAm(); return; }
    if (key === 'rec') { solve(); recs.push([am.reading < 0 ? 0 : C.U, C.I]); chI.set(1, recs.map(([u, i]) => [u, i])); chR.set(1, recs.filter(([u, i]) => i > 1e-4).map(([u, i]) => [u, u / i])); return; }
    if (key === 'clr') { recs.length = 0; chI.set(1, []); chR.set(1, []); return; }
    if (key === 'el') { recs.length = 0; chI.set(1, []); chR.set(1, []); }
    show(); theory();
  }
  const recs = [];
  function show() {
    const lampOn = P.el === 'lamp';
    lp.group.visible = lampOn; res.group.visible = !lampOn; res.setR(P.R);
    ps.setU(P.U); rh.set(P.rh / RMAX);
  }
  function theory() {
    const a = [], b = [];
    for (let U = 0; U <= 12.001; U += 0.25) { const R = P.el === 'lamp' ? lampR(U) : P.R; a.push([U, U / R]); b.push([U, R]); }
    chI.set(0, a); chR.set(0, b);
  }
  function read() {
    solve();
    const over = C.I > am.max * 1.02 ? 'Амперметр шегінен асып кетті — 0…6 А шегін таңда немесе реостат кедергісін арттыр' : C.U > 15 ? 'Вольтметр шегінен асты' : P.el === 'lamp' && C.U > 6.5 ? 'Шамның номиналды кернеуі 6 В — ұзақ ұстама' : '—';
    return { U: C.U, I: C.I, Rm: C.I > 1e-6 ? C.U / C.I : null, P: C.U * C.IL, Rt: C.I > 1e-9 ? P.U / C.I : null, st: over };
  }
  lab.onReset(() => { recs.length = 0; chI.set(1, []); chR.set(1, []); });
  lab.view('Амперметр', { target: () => am.group.position.clone().add(new THREE.Vector3(0, 0.07, 0)), r: 0.3, th: 0, ph: 1.35 });
  lab.view('Вольтметр', { target: () => vm.group.position.clone().add(new THREE.Vector3(0, 0.07, 0)), r: 0.3, th: 0, ph: 1.35 });
  lab.view('Жоғарыдан (схема)', { target: new THREE.Vector3(0, Y, 0), r: 1.1, th: 0, ph: 0.15 });
  show(); theory(); solve(); wires();
}
