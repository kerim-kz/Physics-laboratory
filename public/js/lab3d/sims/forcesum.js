// Бір түзу бойымен әрекет ететін күштерді қосу: екі динамометрмен тартылған арбаша (үйкелісі аз).
// R = F₁ + F₂ (бір бағытта) немесе R = F₁ − F₂ (қарама-қарсы). Арбаша массасы 1,5 кг (2D-мен бірдей), a = R/m.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';

export const meta = {
  title: 'Бір түзу бойымен әрекет ететін күштерді қосу',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.06, 0.02), r: 0.9, th: 0, ph: 1.15 },
  tip: 'Күштер бір бағытта болса — қосылады, қарама-қарсы болса — үлкенінен кішісі алынады · «Бастау» — арбашаны босату',
};
const Y = TABLE_Y, M = 1.5, XM = 0.3;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Күштердің бағыты', value: 'opp', options: [['opp', 'Қарама-қарсы'], ['same', 'Бір бағытта (оңға)']] },
    { type: 'range', key: 'F1', label: 'F₁ (оңға)', min: 0, max: 5, step: 0.5, value: 3, unit: 'Н', digits: 1 },
    { type: 'range', key: 'F2', label: 'F₂', min: 0, max: 5, step: 0.5, value: 2, unit: 'Н', digits: 1 },
  ], () => { lab.pause(); init(); });
  const S = { x: 0, v: 0, t: 0, done: false };
  const Rr = () => (P.mode === 'same' ? P.F1 + P.F2 : P.F1 - P.F2);
  lab.readouts([
    { key: 'R', label: 'Тең әсерлі күш R', unit: 'Н', digits: 1 },
    { key: 'dir', label: 'R-дің бағыты' },
    { key: 'a', label: 'Арбашаның үдеуі a = R/m', unit: 'м/с²', digits: 2 },
    { key: 'st', label: 'Арбаша' },
  ], () => { const r = Rr(); return { R: Math.abs(r), dir: r > 0 ? 'оңға' : r < 0 ? 'солға' : '—', a: Math.abs(r) / M, st: r === 0 ? 'тыныштықта (күштер теңгерілген)' : 'тең әсерлі күш бағытымен жылдамдайды' }; });
  lab.charts();
  const ch = lab.chart({ title: 'Арбашаның орын ауыстыруы x(t)', x: { label: 't, с', min: 0, minSpan: 1 }, y: { label: 'x, см', minSpan: 10 }, series: [{ name: 'x(t)', color: '#2f7fd1', width: 2 }] });
  lab.note('Бір түзу бойымен бағытталған күштердің тең әсерлі күші: бір бағытта болса R = F₁ + F₂, қарама-қарсы болса R = F₁ − F₂, бағыты үлкен күштің бағытымен бірдей. Күштер тең және қарама-қарсы болса R = 0 — дене тыныштықта қалады немесе бірқалыпты қозғалады (Ньютонның I заңы).');

  const track = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.006, 0.12), lab.MAT.metal('aluminum')); track.position.set(0, Y + 0.003, 0); lab.add(track);
  const cart = I.cart(); lab.add(cart.group);
  const blk = new THREE.Mesh(new THREE.BoxGeometry(cart.L * 0.7, 0.03, 0.05), lab.MAT.wood({ tone: [196, 150, 98] })); blk.position.y = cart.topY + 0.015; cart.group.add(blk);
  lab.tag(blk, `Арбаша (m = ${fmt(M, 1)} кг)`, new THREE.Vector3(0, 0.04, 0));
  const mk = (right) => { const d = I.dynamometer({ max: 5, k: 50, div: 0.1 }); d.group.rotation.z = right ? -Math.PI / 2 : Math.PI / 2; lab.add(d.group); const str = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, 1, 6), lab.MAT.painted(0x333333, 0.8)); lab.add(str); return { d, str }; };
  const D1 = mk(true), D2a = mk(false), D2b = mk(true);
  const a1 = I.arrow({ color: 0xd2382b }), a2 = I.arrow({ color: 0x1f5fd1 }), aR = I.arrow({ color: 0x1d7a45, radius: 0.0045 }); [a1, a2, aR].forEach((a) => lab.add(a.group));
  const t1 = lab.tag(a1.group, 'F₁', new THREE.Vector3(0, 0.02, 0)), t2 = lab.tag(a2.group, 'F₂', new THREE.Vector3(0, 0.02, 0)), tR = lab.tag(aR.group, '', new THREE.Vector3(0, 0.02, 0));
  const hookAt = (dd, target, offX) => { dd.d.group.position.set(0, 0, 0); dd.d.group.updateMatrixWorld(true); const hw = dd.d.hook.getWorldPosition(new THREE.Vector3()); dd.d.group.position.copy(target).sub(hw).add(new THREE.Vector3(offX, 0, 0)); dd.d.group.updateMatrixWorld(true); const h2 = dd.d.hook.getWorldPosition(new THREE.Vector3()); const L = Math.max(0.001, h2.distanceTo(target)); dd.str.scale.y = L; dd.str.position.copy(target).lerp(h2, 0.5); dd.str.rotation.z = Math.PI / 2; };
  function init() { S.x = 0; S.v = 0; S.t = 0; S.done = false; ch.clear(); }
  lab.onStep((dt) => {
    if (S.done) init();
    const a = Rr() / M; S.v += a * dt; const dx = S.v * dt; S.x += dx; S.t += dt; cart.roll(dx); ch.push(0, S.t, S.x * 100);
    if (Math.abs(S.x) > XM || (Rr() === 0 && S.t > 3)) { S.done = true; lab.pause(); }
  });
  lab.onFrame(() => {
    const same = P.mode === 'same', cx = (same ? -0.15 : 0) + S.x, hy = Y + 0.006 + cart.hookY, z = 0;
    cart.group.position.set(cx, Y + 0.006, z);
    const right = new THREE.Vector3(cx + cart.L / 2 + 0.004, hy, z), left = new THREE.Vector3(cx - cart.L / 2 - 0.004, hy, z);
    D1.d.set(P.F1); hookAt(D1, same ? right.clone().setZ(-0.02) : right, 0.04); D1.d.group.position.z = same ? -0.02 : 0;
    D2a.d.group.visible = D2a.str.visible = !same; D2b.d.group.visible = D2b.str.visible = same;
    if (same) { D2b.d.set(P.F2); hookAt(D2b, right.clone().setZ(0.02), 0.04); D2b.d.group.position.z = 0.02; } else { D2a.d.set(P.F2); hookAt(D2a, left, -0.04); }
    const sc = 0.03, ay = Y + 0.11;
    a1.set(new THREE.Vector3(cx, ay, 0), new THREE.Vector3(1, 0, 0), P.F1 * sc); t1.hidden = P.F1 === 0;
    if (same) a2.set(new THREE.Vector3(cx + P.F1 * sc, ay, 0), new THREE.Vector3(1, 0, 0), P.F2 * sc); else a2.set(new THREE.Vector3(cx, ay, 0), new THREE.Vector3(-1, 0, 0), P.F2 * sc);
    t2.hidden = P.F2 === 0;
    const r = Rr(); aR.group.visible = r !== 0; tR.hidden = r === 0; if (r) aR.set(new THREE.Vector3(cx, ay + 0.045, 0), new THREE.Vector3(Math.sign(r), 0, 0), Math.abs(r) * sc); tR.set(`R = ${fmt(Math.abs(r), 1)} Н`);
  });
  lab.onReset(init);
  init();
}
