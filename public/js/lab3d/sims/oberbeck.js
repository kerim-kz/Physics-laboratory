// Обербек маятнигі: айналмалы қозғалыс динамикасының негізгі теңдеуі M = Iε (physics.js: oberbeck). Шкивке (r = 2 см) оралған жіпке
// ілінген жүк h = 0,8 м түседі; айқастағы төрт жүктің (m₀ = 100 г) осьтен қашықтығы R өзгергенде инерция моменті I = I₀ + 4m₀R² өзгереді.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { OBER, oberbeck } from '../physics.js';

export const meta = {
  title: 'Обербек маятнигі: M = Iε',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.58, 0.0), r: 1.8, th: 0.25, ph: 1.38 },
  tip: '«Бастау» — жүк түседі, секундомер уақытты өлшейді · айқастағы жүктерді осьтен алыстатып қайтала: I(R²) графигі түзу ме?',
};
const Y = TABLE_Y, AXY = Y + 0.95, Z0 = 0.0;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'Rw', label: 'Айқастағы жүктердің осьтен қашықтығы R', min: 5, max: 25, step: 1, value: 15, unit: 'см', digits: 0 },
    { type: 'range', key: 'm', label: 'Түсетін жүктің массасы m', min: 50, max: 300, step: 25, value: 150, unit: 'г', digits: 0 },
  ], () => init());
  const S = { t: 0, done: false };
  const c = () => oberbeck(P.Rw / 100, P.m / 1000);
  lab.readouts([
    { key: 't', label: 'Түсу уақыты t (h = 0,8 м)', unit: 'с', digits: 2 },
    { key: 'a', label: 'Жүктің үдеуі a = 2h/t²', unit: 'м/с²', digits: 3 },
    { key: 'eps', label: 'Бұрыштық үдеу ε = a/r', unit: 'рад/с²', digits: 2 },
    { key: 'M', label: 'Жіптің күш моменті M = m(g − a)r', unit: 'Н·м', digits: 4 },
    { key: 'I', label: 'Инерция моменті I = M/ε', unit: 'кг·м²', digits: 4 },
    { key: 'It', label: 'Теория I = I₀ + 4m₀R²', unit: 'кг·м²', digits: 4 },
  ], () => { const q = c(), fin = S.t >= q.t - 1e-9, a = fin ? (2 * OBER.H) / (q.t * q.t) : null; return { t: S.t, a, eps: fin ? a / OBER.r : null, M: fin ? (P.m / 1000) * (9.81 - a) * OBER.r : null, I: fin ? q.Im : null, It: q.I }; });
  lab.charts();
  const chH = lab.chart({ title: 'Жүктің жүрген жолы s(t) = at²/2', x: { label: 't, с', min: 0, minSpan: 2 }, y: { label: 's, м', min: 0, max: 0.85 }, series: [{ name: 's(t)', color: '#1f5fd1', width: 2 }] });
  const chI = lab.chart({ title: 'Инерция моментінің R²-ге тәуелділігі', x: { label: 'R², см²', min: 0, max: 650 }, y: { label: 'I, 10⁻³ кг·м²', min: 0 }, series: [{ name: 'теория I₀ + 4m₀R²', color: '#8a94a0', width: 1.5, dash: [5, 4] }, { name: 'өлшеулер', color: '#d2382b', width: 0, dots: true }] });
  chI.set(0, [[0, OBER.I0 * 1e3], [650, (OBER.I0 + 4 * OBER.m0 * 0.065) * 1e3]]);
  lab.note('Жүктің ауырлық күші жіп арқылы шкивке күш моментін M = T·r береді, мұндағы T = m(g − a) — жіптің керілуі. Айқас ε = M/I бұрыштық үдеумен айналады, ал жүк a = εr үдеумен түседі. Түсу уақытын өлшеп (h = at²/2), инерция моментін тәжірибеден табамыз: I = m(g − a)r²/a. Жүктерді осьтен алыстатқанда I = I₀ + 4m₀R² артады — жүйе «жалқауланып», жүк баяуырақ түседі. I(R²) графигі — түзу, оның көлбеулігі 4m₀.');

  // ---------- қондырғы ----------
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.04, AXY - Y + 0.08, 0.04), lab.MAT.painted(0x3a4249, 0.5)); col.position.set(0, (AXY + Y + 0.08) / 2, -0.06); lab.add(col);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.24), lab.MAT.painted(0x2f3a44, 0.5)); foot.position.set(0, Y + 0.01, -0.02); lab.add(foot);
  const brk = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.05), lab.MAT.painted(0x3a4249, 0.5)); brk.position.set(0, AXY, -0.025); lab.add(brk);
  const rot = new THREE.Group(); rot.position.set(0, AXY, Z0); lab.add(rot);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 32), lab.MAT.metal('brass')); hub.rotation.x = Math.PI / 2; rot.add(hub);
  const pul = new THREE.Mesh(new THREE.CylinderGeometry(OBER.r, OBER.r, 0.012, 32), lab.MAT.metal('aluminum')); pul.rotation.x = Math.PI / 2; pul.position.z = 0.025; rot.add(pul);
  const coil = new THREE.Mesh(new THREE.CylinderGeometry(OBER.r + 0.0012, OBER.r + 0.0012, 0.008, 32), new THREE.MeshStandardMaterial({ color: 0xf2ede0, roughness: 0.9 })); coil.rotation.x = Math.PI / 2; coil.position.z = 0.025; rot.add(coil);
  const wts = [];
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2; rot.add(arm);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.28, 12), lab.MAT.metal('steel')); rod.rotation.z = -Math.PI / 2; rod.position.x = 0.14 + 0.015; arm.add(rod);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 24), lab.MAT.metal('brass')); w.rotation.z = Math.PI / 2; arm.add(w); wts.push(w);
  }
  const hm = { g: null };
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, 1, 6), new THREE.MeshStandardMaterial({ color: 0xf5f0e0 })); lab.add(thread);
  // фотоқақпалар (бастапқы және соңғы) және сызғыш
  const gate = (y, txt) => { const g = new THREE.Group(); g.position.set(OBER.r, y, Z0 + 0.025); lab.add(g); for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.02), lab.MAT.painted(0x2f3a44, 0.4)); b.position.set(sx * 0.03, 0, 0); g.add(b); } const led = new THREE.Mesh(new THREE.SphereGeometry(0.003, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3020 })); led.position.set(-0.024, 0.01, 0.011); g.add(led); lab.tag(g, txt, new THREE.Vector3(0.08, 0, 0)); return g; };
  const Y0 = AXY - 0.09, Y1 = Y0 - OBER.H;
  gate(Y0 - 0.03, 'фотоқақпа 1'); gate(Y1 - 0.03, 'фотоқақпа 2');
  const rl = I.ruler({ length: 0.9 }); rl.group.position.set(OBER.r + 0.06, Y0 + 0.02, Z0 + 0.03); lab.add(rl.group);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 24), lab.MAT.rubber()); pad.position.set(OBER.r, Y1 - 0.08, Z0 + 0.025); lab.add(pad);
  const sw = I.stopwatch(); sw.group.position.set(-0.2, Y, 0.14); lab.add(sw.group); lab.tag(sw.group, 'Секундомер', new THREE.Vector3(0, 0.06, 0));
  const rT = lab.tag(wts[0], '', new THREE.Vector3(0, 0.04, 0));

  const recs = [];
  function init() {
    S.t = 0; S.done = false;
    if (hm.g) lab.scene.remove(hm.g);
    const h = I.hookMass(P.m / 1000, 0.016); hm.g = h.group; lab.add(hm.g);
    wts.forEach((w) => (w.position.x = P.Rw / 100));
    rT.set(`R = ${P.Rw} см`);
    chH.set(0, [[0, 0]]);
    place();
  }
  function place() {
    const q = c(), s = (q.a * S.t * S.t) / 2, y = Y0 - s;
    rot.rotation.z = -s / OBER.r;
    hm.g.position.set(OBER.r, y, Z0 + 0.025); thread.position.set(OBER.r, (AXY + y) / 2, Z0 + 0.025); thread.scale.y = AXY - y;
    sw.set(S.t);
  }
  lab.onStep((dt) => {
    if (S.done) init();
    const q = c(); S.t = Math.min(q.t, S.t + dt); chH.push(0, S.t, (q.a * S.t * S.t) / 2); place();
    if (S.t >= q.t - 1e-9) { S.done = true; lab.pause(); recs.push([P.Rw * P.Rw, q.Im * 1e3]); chI.set(1, recs.slice()); }
  });
  lab.view('Айқас (жақыннан)', { target: new THREE.Vector3(0, AXY, 0), r: 0.75, th: 0, ph: 1.5 });
  init();
}
