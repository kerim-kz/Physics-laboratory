// Механикадағы күштер: үстелдегі брусокқа әсер ететін ауырлық күші mg, тіректің реакция күші N, үйкеліс күші,
// динамометрдің серпімділік күші F және брусоктың тірекке түсіретін салмағы P (ол тірекке түсірілген!).
// 2D нұсқадағыдай μ біреу: F ≤ μN — брусок тыныштықта, F_үйк = F; F > μN — сырғанайды, a = (F − μN)/m.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH, forcesOnBlock } from '../physics.js';

export const meta = {
  title: 'Механикадағы күштер',
  view: { target: new THREE.Vector3(-0.15, TABLE_Y + 0.04, 0.05), r: 0.7, th: 0.1, ph: 1.32 },
  tip: 'Тарту күшін біртіндеп арттыр: брусок қашан қозғала бастайды? · Ауырлық күші мен салмақтың түсірілу нүктелерін салыстыр',
};
const SURF = { wood: ['Ағаш үстел (μ = 0,3)', 0.3, 'wood'], ice: ['Мұз (μ = 0,05)', 0.05, 'ice'], rubber: ['Резеңке төсеніш (μ = 0,7)', 0.7, 'rubber'] };
const X0 = -0.32, X_END = 0.12, Z = 0.05, M_BLOCK = 0.2;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'm', label: 'Брусоктың массасы m', min: 0.2, max: 2, step: 0.1, value: 1, unit: 'кг', digits: 1 },
    { type: 'range', key: 'F', label: 'Динамометрмен тарту күші F', min: 0, max: 10, step: 0.2, value: 2, unit: 'Н', digits: 1 },
    { type: 'select', key: 'surf', label: 'Бет', value: 'wood', options: Object.keys(SURF).map((k) => [k, SURF[k][0]]) },
    { type: 'check', key: 'showP', label: 'Салмақты (тірекке түсірілген) көрсету', value: true },
  ], changed);
  const S = { x: X0, v: 0, t: 0, end: false };
  const f = () => forcesOnBlock(P.m, P.F, SURF[P.surf][1]);
  lab.readouts([
    { key: 'mg', label: 'Ауырлық күші mg', unit: 'Н', digits: 2 },
    { key: 'N', label: 'Тіректің реакция күші N', unit: 'Н', digits: 2 },
    { key: 'P', label: 'Салмақ P (тірекке)', unit: 'Н', digits: 2 },
    { key: 'Ff', label: 'Үйкеліс күші', unit: 'Н', digits: 2 },
    { key: 'Fmax', label: 'Тыныштық үйкелісінің ең үлкен мәні μN', unit: 'Н', digits: 2 },
    { key: 'R', label: 'Тең әсерлі күш', unit: 'Н', digits: 2 },
    { key: 'a', label: 'Үдеу a = R / m', unit: 'м/с²', digits: 2 },
  ], () => { const q = f(); return { mg: q.mg, N: q.N, P: q.N, Ff: q.Ff, Fmax: q.Fmax, R: P.F - q.Ff, a: q.a }; });
  lab.charts();
  const ch = lab.chart({ title: 'Үйкеліс күшінің тарту күшіне тәуелділігі', x: { label: 'F, Н', min: 0, max: 10 }, y: { label: 'F үйк, Н', min: 0, minSpan: 2 }, series: [{ name: 'теория', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  lab.note('Ауырлық күші mg брусоктың өзіне (массалар центріне) түсірілген, ал салмақ P — брусоктың тірекке (үстелге) әсер ететін күші, ол тірекке түсірілген. Тыныштықта P = N = mg (Ньютонның III заңы бойынша P пен N тең және қарама-қарсы). Тыныштық үйкелісі тарту күшін дәл теңгереді, бірақ ол μN-нен аспайды; F > μN болғанда брусок үдей қозғалады.');

  let plate = null, blk = null, wts = null;
  const dyn = I.dynamometer({ max: 10, k: 100, div: 0.2, every: 1 }); dyn.group.rotation.z = -Math.PI / 2; lab.add(dyn.group);
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, 1, 6), lab.MAT.thread()); lab.add(thread);
  lab.draggable(dyn.group, { normal: new THREE.Vector3(0, 1, 0), onStart(p) { this.F0 = P.F; this.x0 = p.x; }, onDrag(p) { const F = Math.round(Math.min(10, Math.max(0, this.F0 + (p.x - this.x0) * dyn.k)) * 5) / 5; lab.setP('F', F); P.F = F; changed('F'); } });
  const COL = { mg: 0x6d4c41, N: 0x2e7d32, Ff: 0x1f6feb, F: 0xd2382b, P: 0x8e24aa };
  const arr = {}, tg = {};
  for (const k of Object.keys(COL)) { arr[k] = I.arrow({ color: COL[k], radius: 0.002 }); arr[k].group.traverse((o) => { if (o.material) { o.material = o.material.clone(); o.material.depthTest = false; o.renderOrder = 10; } }); lab.add(arr[k].group); tg[k] = lab.tag(arr[k].group, '', new THREE.Vector3(0, 0, 0)); }
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.004, 12, 8), lab.MAT.painted(0x6d4c41, 0.5)); lab.add(dot);
  function build() {
    if (plate) lab.scene.remove(plate.group);
    plate = I.surfacePlate(SURF[P.surf][2], { L: 0.8, W: 0.14 }); plate.group.position.set(-0.12, TABLE_Y, Z); lab.add(plate.group);
    if (!blk) { blk = I.block({ w: 0.1, h: 0.04, d: 0.06 }); lab.add(blk.group); }
    if (wts) blk.group.remove(wts.group);
    wts = I.weightStack(Math.max(0, P.m - M_BLOCK)); wts.group.position.y = blk.h; blk.group.add(wts.group);
  }
  function init() { S.x = X0; S.v = 0; S.t = 0; S.end = false; }
  lab.onStep((dt) => {
    if (S.end) { init(); }
    const q = f(); if (q.slide) { S.v += q.a * dt; S.x += S.v * dt; } S.t += dt;
    if (S.x >= X_END) { S.x = X_END; S.end = true; lab.pause(); }
  });
  lab.onFrame(() => {
    const yb = TABLE_Y + plate.T; blk.group.position.set(S.x, yb, Z);
    dyn.set(P.F); dyn.group.position.set(0, 0, 0); dyn.group.updateMatrixWorld(true);
    const hw = dyn.hook.getWorldPosition(new THREE.Vector3()); blk.group.updateMatrixWorld(true);
    const tip = blk.group.localToWorld(blk.tip(1));
    dyn.group.position.copy(tip).sub(hw).add(new THREE.Vector3(0.03, 0, 0)); dyn.group.position.z = Z + 0.004; dyn.group.updateMatrixWorld(true);
    const hw2 = dyn.hook.getWorldPosition(new THREE.Vector3()); thread.position.copy(tip).lerp(hw2, 0.5); thread.scale.set(1, Math.max(0.001, tip.distanceTo(hw2)), 1); thread.rotation.set(0, 0, Math.PI / 2);
    const q = f(), sc = 0.01, zF = Z + 0.045, cx = S.x, cy = yb + blk.h / 2;
    const C = new THREE.Vector3(cx, cy, zF); dot.position.copy(C);
    arr.mg.set(C, new THREE.Vector3(0, -q.mg, 0), sc); tg.mg.set('mg'); tg.mg.offset.set(0.02, -q.mg * sc, 0);
    arr.N.set(new THREE.Vector3(cx - 0.02, yb, zF), new THREE.Vector3(0, q.N, 0), sc); tg.N.set('N'); tg.N.offset.set(-0.02, q.N * sc, 0);
    arr.F.set(new THREE.Vector3(cx + blk.w / 2, cy, zF), new THREE.Vector3(P.F, 0, 0), sc); tg.F.set(`F = ${fmt(P.F, 1)} Н`); tg.F.offset.set(P.F * sc, 0.015, 0); tg.F.hidden = P.F === 0;
    arr.Ff.group.visible = q.Ff > 0; arr.Ff.set(new THREE.Vector3(cx - blk.w / 2, yb + 0.003, zF), new THREE.Vector3(-q.Ff, 0, 0), sc); tg.Ff.set('F үйк'); tg.Ff.offset.set(-q.Ff * sc, 0.012, 0); tg.Ff.hidden = q.Ff === 0;
    arr.P.group.visible = P.showP; tg.P.hidden = !P.showP; arr.P.set(new THREE.Vector3(cx + 0.02, yb, zF), new THREE.Vector3(0, -q.N, 0), sc); tg.P.set('P (тірекке)'); tg.P.offset.set(0.05, -q.N * sc, 0);
  });
  function changed(k) {
    if (k === 'surf' || k === 'm') build();
    const mu = SURF[P.surf][1], Fm = mu * P.m * G_EARTH, th = []; for (let F = 0; F <= 10.001; F += 0.05) th.push([F, Math.min(F, Fm)]);
    ch.set(0, th); ch.set(1, [[P.F, f().Ff]]);
    if (f().slide && !lab.clock.running && !S.end) lab.play();
  }
  lab.onReset(init);
  lab.view('Жақыннан', { target: () => new THREE.Vector3(S.x, TABLE_Y + 0.04, Z), r: 0.4, th: 0, ph: 1.4 });
  build(); init(); changed();
}
