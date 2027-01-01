// Үйкеліс күші: ағаш білікше тақта бойымен көлденең динамометрмен тартылады.
// Тыныштықта үйкеліс тарту күшін дәл теңгереді (F_тын ≤ μ_т N); μ_т N-нен асқанда білікше сырғанайды,
// сонда үйкеліс F_с = μ_с N (μ_с < μ_т) — динамометр көрсетуі секіріп төмендейді. Қозғалыс: m a = F − μ_с N.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH, frictionStep } from '../physics.js';

export const meta = {
  title: 'Үйкеліс күші',
  view: { target: new THREE.Vector3(-0.02, TABLE_Y + 0.03, 0.05), r: 1.05, th: 0.12, ph: 1.08 },
  tip: 'Динамометрдің сақинасын тышқанмен оңға тарт — білікше қай кезде қозғалады? · «Тарту күші» жүгірткісі де бар',
};
// [атауы, μ_сырғанау, μ_тыныштық, тақта, білікше табаны] — 2D нұсқадағы мәндер
const SURF = {
  wood: ['Ағаш — ағаш', 0.3, 0.4, 'wood', 'wood'],
  rubber: ['Резеңке — асфальт', 0.6, 0.8, 'rubber', 'rubber'],
  metal: ['Болат — болат', 0.15, 0.2, 'metal', 'steel'],
  ice: ['Болат — мұз', 0.02, 0.03, 'ice', 'steel'],
};
const DYNS = [[2, 0.05, 1], [5, 0.1, 1], [10, 0.2, 1], [25, 0.5, 5], [50, 1, 10]];
const M_BLOCK = 0.2, X0 = -0.42, X_END = 0.1;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'surf', label: 'Беттер', value: 'wood', options: Object.entries(SURF).map(([k, s]) => [k, `${s[0]} (μ = ${fmt(s[1], 2)})`]) },
    { type: 'range', key: 'm', label: 'Білікшенің массасы m (жүктерімен)', min: 0.5, max: 5, step: 0.1, value: 2, unit: 'кг', digits: 1 },
    { type: 'range', key: 'F', label: 'Тарту күші F', min: 0, max: 40, step: 0.2, value: 2, unit: 'Н', digits: 1 },
    { type: 'check', key: 'vec', label: 'Күш векторларын көрсету', value: true },
  ], changed);
  lab.readouts([
    { key: 'N', label: 'Тірек реакциясы N = mg', unit: 'Н', digits: 2 },
    { key: 'fmax', label: 'Тыныштық үйкелісінің ең үлкен мәні μ_т N', unit: 'Н', digits: 2 },
    { key: 'dyn', label: 'Динамометр көрсетуі', unit: 'Н', digits: 2 },
    { key: 'ftr', label: 'Үйкеліс күші', unit: 'Н', digits: 2 },
    { key: 'a', label: 'Үдеу a', unit: 'м/с²', digits: 2 },
    { key: 'v', label: 'Жылдамдық v', unit: 'м/с', digits: 3 },
    { key: 'st', label: 'Күйі' },
  ], read);
  lab.charts();
  const chF = lab.chart({ title: 'Үйкеліс күшінің тарту күшіне тәуелділігі', x: { label: 'F тарту, Н', min: 0, max: 40 }, y: { label: 'F үйкеліс, Н', min: 0 }, series: [{ name: 'Теория', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Қазір', color: '#d4531a', dots: true }] });
  const chV = lab.chart({ title: 'Жылдамдық v(t)', x: { label: 't, с', window: 8 }, y: { label: 'v, м/с', min: 0, minSpan: 0.2 }, series: [{ name: 'v', color: '#1f6feb' }] });
  lab.note('Тарту күшін біртіндеп арттыр. Білікше қозғалған сәтте динамометр көрсетуі кішірейеді: сырғанау үйкелісі тыныштық үйкелісінің ең үлкен мәнінен аз.');

  // ---------- көрініс ----------
  const Z = 0.05;
  let plate = null, blk = null, wts = null, dyn = null, dynSpec = null;
  const S = { x: X0, v: 0, t: 0, f: 0, moving: false, end: false };
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, 1, 6), lab.MAT.thread()); lab.add(thread);
  const aF = I.arrow({ color: 0xd2382b }), aT = I.arrow({ color: 0x1f6feb }), aN = I.arrow({ color: 0x2e7d32 }), aG = I.arrow({ color: 0x6d4c41 });
  [aF, aT, aN, aG].forEach((a) => lab.add(a.group));
  const sf = () => SURF[P.surf];
  const need = () => Math.max(sf()[2] * P.m * G_EARTH, P.F);

  function buildScene() {
    if (plate) lab.scene.remove(plate.group);
    plate = I.surfacePlate(sf()[3], { L: 0.9, W: 0.14 }); plate.group.position.set(-0.08, TABLE_Y, Z); lab.add(plate.group);
    if (blk) lab.scene.remove(blk.group);
    blk = I.block({ w: 0.1, h: 0.04, d: 0.06 });
    const sole = sf()[4];
    if (sole === 'steel') blk.group.children[0].material = lab.MAT.metal('steel');
    if (sole === 'rubber') { const s = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.004, 0.06), lab.MAT.rubber(0x202224)); s.position.y = 0.002; blk.group.children[0].position.y += 0.004; blk.group.add(s); }
    lab.add(blk.group);
    buildWeights();
  }
  function buildWeights() {
    if (wts) blk.group.remove(wts.group);
    wts = I.weightStack(Math.max(0, P.m - M_BLOCK)); wts.group.position.y = blk.h + (sf()[4] === 'rubber' ? 0.004 : 0); wts.group.scale.setScalar(1);
    blk.group.add(wts.group);
  }
  function buildDyn() {
    const spec = DYNS.find(([mx]) => mx >= need() * 1.15) || DYNS[DYNS.length - 1];
    if (spec === dynSpec) return;
    if (dyn) lab.scene.remove(dyn.group);
    dynSpec = spec; dyn = I.dynamometer({ max: spec[0], k: spec[0] / 0.1, div: spec[1], every: spec[2] });
    dyn.group.rotation.z = -Math.PI / 2; lab.add(dyn.group);
    lab.draggable(dyn.group, {
      normal: new THREE.Vector3(0, 1, 0),
      onStart(p) { this.F0 = P.F; this.x0 = p.x; },
      onDrag(p) { const F = Math.min(40, Math.max(0, this.F0 + (p.x - this.x0) * dyn.k)); lab.setP('F', Math.round(F * 5) / 5); P.F = Math.round(F * 5) / 5; if (P.F > dyn.max) buildDyn(); },
    });
  }

  // ---------- физика ----------
  lab.onStep((dt) => {
    if (S.end) return;
    const n = Math.max(1, Math.ceil(dt / 0.002)), h = dt / n, muK = sf()[1], muS = sf()[2];
    for (let i = 0; i < n; i++) {
      const r = frictionStep([S.x, S.v], h, { m: P.m, F: P.F, muS, muK });
      S.x = r.y[0]; S.v = r.y[1]; S.f = r.f; S.moving = r.moving; S.t += h;
      if (S.x >= X_END) { S.x = X_END; S.v = 0; S.end = true; break; }
    }
    chV.push(0, S.t, S.v);
  });
  function draw() {
    const yb = TABLE_Y + plate.T;
    blk.group.position.set(S.x, yb, Z);
    // динамометр: ілмегі білікшенің оң ілмегінде, серіппесі F-ке созылған
    dyn.set(P.F);
    dyn.group.position.set(0, 0, 0); dyn.group.updateMatrixWorld(true);
    const hw = dyn.hook.getWorldPosition(new THREE.Vector3());
    blk.group.updateMatrixWorld(true);
    const tip = blk.group.localToWorld(blk.tip(1));
    dyn.group.position.copy(tip).sub(hw).add(new THREE.Vector3(0.006, 0, 0)); dyn.group.position.z = Z + 0.004;
    dyn.group.updateMatrixWorld(true);
    const hw2 = dyn.hook.getWorldPosition(new THREE.Vector3());
    const mid = tip.clone().lerp(hw2, 0.5), len = Math.max(0.001, tip.distanceTo(hw2));
    thread.position.copy(mid); thread.scale.set(1, len, 1); thread.rotation.set(0, 0, Math.PI / 2);
    // күш векторлары (масштаб 1 Н = 1 см, 5 Н-нан асса — кішірейтілген)
    const sc = 0.01 / Math.max(1, (P.m * G_EARTH) / 12), c = blk.group.position.clone().add(new THREE.Vector3(0, blk.h / 2, 0.045));
    const on = P.vec;
    [aF, aT, aN, aG].forEach((a) => (a.group.visible = on));
    if (on) {
      aF.set(c.clone().add(new THREE.Vector3(blk.w / 2, 0, 0)), new THREE.Vector3(P.F, 0, 0), sc);
      aT.set(c.clone().add(new THREE.Vector3(-blk.w / 2, -blk.h / 2 + 0.002, 0)), new THREE.Vector3(S.f, 0, 0), sc);
      aN.set(c.clone().add(new THREE.Vector3(0, blk.h / 2, 0)), new THREE.Vector3(0, P.m * G_EARTH, 0), sc);
      aG.set(c.clone().add(new THREE.Vector3(0, -blk.h / 2, 0)), new THREE.Vector3(0, -P.m * G_EARTH, 0), sc);
    }
  }
  lab.onFrame(draw);
  function theory() {
    const N = P.m * G_EARTH, fs = sf()[2] * N, fk = sf()[1] * N;
    chF.set(0, [[0, 0], [Math.min(40, fs), Math.min(40, fs)], [Math.min(40, fs) + 0.001, fs <= 40 ? fk : Math.min(40, fs)], [40, fs <= 40 ? fk : 40]]);
  }
  function changed(key) {
    if (key === 'surf') { buildScene(); S.v = 0; }
    if (key === 'm') buildWeights();
    buildDyn(); theory();
  }
  function read() {
    const N = P.m * G_EARTH, fs = sf()[2] * N, ftr = Math.abs(S.f);
    chF.set(1, [[P.F, ftr]]);
    return {
      N, fmax: fs, dyn: P.F, ftr, a: S.moving && !S.end ? Math.max(0, (P.F - sf()[1] * N) / P.m) : 0, v: S.v,
      st: S.end ? 'Тақта шетіне жетті' : S.moving ? 'Сырғанайды' : 'Тыныштықта',
    };
  }
  lab.onReset(() => { S.x = X0; S.v = 0; S.t = 0; S.f = 0; S.moving = false; S.end = false; lab.setP('F', 0); P.F = 0; lab.play(); });
  lab.view('Динамометр', { target: () => dyn.group.position.clone().add(new THREE.Vector3(0.08, 0, 0)), r: 0.3, th: 0, ph: 1.2 });
  lab.view('Жоғарыдан', { target: new THREE.Vector3(-0.08, TABLE_Y, Z), r: 0.9, th: 0, ph: 0.2 });
  buildScene(); buildDyn(); theory(); draw();
  lab.play();
}
