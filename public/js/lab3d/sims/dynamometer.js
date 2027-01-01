// Динамометр және Ньютонның II заңы: арбаша алюминий жолда динамометрмен тартылады.
// Қол динамометр көрсетуін тұрақты ұстайды (F = const). m a = ±F − μ_д m g (μ_д ≈ 0,003 — дөңгелектердің домалау кедергісі).
// «Қозғалысқа қарсы» режимінде арбаша 0,8 м/с жылдамдықпен келе жатады, күш оны тежейді.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH } from '../physics.js';

export const meta = {
  title: 'Динамометр және арбаша',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.04, 0.05), r: 1.25, th: 0.1, ph: 1.1 },
  tip: 'Динамометрдің сақинасын тышқанмен тартып, күшті өзгерт · «Тарту күші» жүгірткісі де бар',
};
const M_CART = 0.5, MU_R = 0.003, TRACK = 1.2, XL = -0.52, XR = 0.5, V0 = 0.8;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'F', label: 'Тарту күші F', min: 0, max: 5, step: 0.5, value: 2, unit: 'Н', digits: 1 },
    { type: 'range', key: 'm', label: 'Арбашаның массасы (жүктерімен)', min: 0.5, max: 3, step: 0.5, value: 1, unit: 'кг', digits: 1 },
    { type: 'select', key: 'dir', label: 'Күштің бағыты', value: 'fwd', options: [['fwd', 'Қозғалыс бағытымен'], ['back', 'Қозғалысқа қарсы']] },
    { type: 'check', key: 'vec', label: 'Күш векторын көрсету (1 Н = 2 см)', value: true },
  ], changed);
  lab.readouts([
    { key: 'F', label: 'Динамометр көрсетуі', unit: 'Н', digits: 1 },
    { key: 'a', label: 'Үдеу a = F/m', unit: 'м/с²', digits: 2 },
    { key: 'v', label: 'Арбашаның жылдамдығы', unit: 'м/с', digits: 2 },
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 2 },
    { key: 'st', label: 'Жылдамдық' },
  ], read);
  lab.charts();
  const chV = lab.chart({ title: 'Жылдамдықтың уақытқа тәуелділігі v(t)', x: { label: 't, с', min: 0, max: 4 }, y: { label: 'v, м/с', min: 0, minSpan: 1 }, series: [{ name: 'v = v₀ ± (F/m)t', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшеу', color: '#1f6feb' }] });
  const chA = lab.chart({ title: 'Үдеудің күшке тәуелділігі a(F) — тәжірибе нүктелері', x: { label: 'F, Н', min: 0, max: 5 }, y: { label: 'a, м/с²', min: 0 }, series: [{ name: 'a = F/m', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшенген', color: '#d4531a', dots: true }] });
  lab.note('Күш қозғалыс бағытымен әсер етсе — жылдамдық артады, қарсы әсер етсе — кемиді, күш болмаса — өзгермейді (Ньютонның I заңы).');

  // ---------- көрініс ----------
  const Z = 0.05;
  const track = I.surfacePlate('metal', { L: TRACK, W: 0.1, T: 0.008 }); track.group.position.set(0, TABLE_Y, Z); lab.add(track.group);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.1), lab.MAT.rubber(0x8b1c1c)); b.position.set(s * (TRACK / 2 - 0.006), TABLE_Y + 0.023, Z); lab.add(b); }
  const ruler = I.ruler({ length: 1.0, vertical: false }); ruler.group.position.set(-0.5, TABLE_Y + 0.0005, Z + 0.075); lab.add(ruler.group);
  const ct = I.cart(); lab.add(ct.group);
  let wts = null;
  const dyn = I.dynamometer({ max: 5, k: 50, div: 0.1 }); lab.add(dyn.group);
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, 1, 6), lab.MAT.thread()); thread.rotation.z = Math.PI / 2; lab.add(thread);
  const aF = I.arrow({ color: 0xd2382b }); lab.add(aF.group);
  lab.draggable(dyn.group, {
    normal: new THREE.Vector3(0, 1, 0),
    onStart(p) { this.F0 = P.F; this.x0 = p.x; },
    onDrag(p) { const s = P.dir === 'fwd' ? 1 : -1; const F = Math.min(5, Math.max(0, this.F0 + s * (p.x - this.x0) * dyn.k)); P.F = Math.round(F * 10) / 10; lab.setP('F', P.F); },
  });
  function buildWeights() {
    if (wts) ct.group.remove(wts.group);
    wts = I.weightStack(P.m - M_CART); wts.group.position.y = ct.topY; ct.group.add(wts.group);
  }

  // ---------- физика ----------
  const S = { x: XL + 0.1, v: 0, t: 0, end: false, v0: 0 };
  const acc = (v) => { const s = P.dir === 'fwd' ? 1 : -1; return (s * P.F - (Math.abs(v) > 1e-6 ? Math.sign(v) * MU_R * P.m * G_EARTH : 0)) / P.m; };
  let lastRec = -1;
  lab.onStep((dt) => {
    if (S.end) return;
    const n = Math.max(1, Math.ceil(dt / 0.002)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = acc(S.v), v2 = S.v + a * h;
      if (P.dir === 'back' && S.v > 0 && v2 <= 0) { S.x += (S.v * S.v) / (2 * -a); S.v = 0; S.end = 'stop'; break; }
      if (Math.abs(S.v) < 1e-9 && Math.abs(P.F) <= MU_R * P.m * G_EARTH) { S.t += h; continue; }
      const dx = S.v * h + 0.5 * a * h * h; S.x += dx; S.v = v2; S.t += h; ct.roll(dx);
      if (S.x > XR - 0.36) { S.x = XR - 0.36; S.end = 'wall'; break; }
    }
    chV.push(1, S.t, S.v);
    // a(F) нүктесі: бір секундтан кейін орташа үдеу (v − v₀)/t
    if (S.t > 0.3 && lastRec !== P.F && P.dir === 'fwd') { lastRec = P.F; recs.push([P.F, Math.abs(S.v - S.v0) / S.t]); chA.set(1, recs.slice()); }
  });
  const recs = [];
  function draw() {
    const s = P.dir === 'fwd' ? 1 : -1;
    ct.group.position.set(S.x, TABLE_Y + track.T, Z);
    ct.group.updateMatrixWorld(true);
    // динамометр тартылған жақта: fwd — оң ілмек, back — сол ілмек; сақинасы (қол) сыртқа қарайды
    dyn.group.rotation.set(0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    dyn.set(P.F);
    dyn.group.position.set(0, 0, 0); dyn.group.updateMatrixWorld(true);
    const hw = dyn.hook.getWorldPosition(new THREE.Vector3());
    const tip = new THREE.Vector3(S.x + s * (ct.L / 2 + 0.014), TABLE_Y + track.T + ct.hookY, Z);
    dyn.group.position.copy(tip).sub(hw).add(new THREE.Vector3(s * 0.012, 0, 0)); dyn.group.position.z = Z + 0.004;
    dyn.group.updateMatrixWorld(true);
    const hw2 = dyn.hook.getWorldPosition(new THREE.Vector3());
    thread.position.copy(tip).lerp(hw2, 0.5); thread.scale.set(1, Math.max(0.001, tip.distanceTo(hw2)), 1);
    aF.group.visible = P.vec;
    if (P.vec) aF.set(new THREE.Vector3(S.x, TABLE_Y + track.T + ct.hookY, Z + 0.065), new THREE.Vector3(s * P.F, 0, 0), 0.02);
  }
  lab.onFrame(draw);
  function start() {
    S.end = false; S.t = 0; lastRec = -1;
    if (P.dir === 'fwd') { S.x = XL + 0.1; S.v = 0; } else { S.x = XL + 0.12; S.v = V0; }
    S.v0 = S.v; chV.clear(); theory();
  }
  function theory() {
    const s = P.dir === 'fwd' ? 1 : -1, a = (s * P.F) / P.m, pts = [];
    for (let t = 0; t <= 4.0001; t += 0.1) { const v = S.v0 + a * t; if (v < 0) { pts.push([-S.v0 / a, 0]); break; } pts.push([t, v]); }
    chV.set(0, pts);
    chA.set(0, [[0, 0], [5, 5 / P.m]]);
  }
  function changed(key) {
    if (key === 'm') { buildWeights(); recs.length = 0; chA.set(1, []); }
    if (key === 'm' || key === 'dir') start(); else theory();
    lab.play();
  }
  function read() {
    return {
      F: P.F, a: P.F / P.m, v: S.v, t: S.t,
      st: S.end === 'wall' ? 'Жолдың соңына жетті' : S.end === 'stop' ? 'Арбаша тоқтады' : P.F === 0 ? 'Өзгермейді (күш жоқ)' : P.dir === 'back' ? 'Кемиді' : 'Артады',
    };
  }
  lab.onReset(() => { start(); lab.play(); });
  lab.view('Динамометр', { target: () => dyn.group.position.clone(), r: 0.3, th: 0, ph: 1.25 });
  buildWeights(); start(); draw();
  lab.play();
}
