// Қозғалыс графиктері: велосипедшінің жолы s(t) және жылдамдығы v(t) әртүрлі қозғалыс түрлерінде (20 с).
// s(t) жылдамдықты уақыт бойынша сандық интегралдау арқылы есептеледі; жол макеті 0–165 м масштабпен, велосипедші — көрнекі модель.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';

const SC = {
  rest: { name: 'Тыныштық', v: () => 0 },
  uniform: { name: 'Бірқалыпты (5 м/с)', v: () => 5 },
  fast: { name: 'Екі жылдамдықпен: 3 м/с, кейін 8 м/с', v: (t) => (t < 10 ? 3 : 8) },
  stop: { name: 'Аялдамамен: 6 м/с → тұрады → 4 м/с', v: (t) => (t < 7 ? 6 : t < 12 ? 0 : 4) },
  speedup: { name: 'Біртіндеп жылдамдайды (a = 0,5 м/с²)', v: (t) => 0.5 * t },
};
const Y = TABLE_Y, RL = 1.5, T = 20, SMAX = 165;

export const meta = {
  title: 'Қозғалыс графиктері s(t) және v(t)',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.03, 0.03), r: 1.65, th: 0.0, ph: 0.5 },
  tip: 'Қозғалыс түрін таңда да, «Бастау» бас · график неғұрлым тік болса, жылдамдық соғұрлым үлкен; көлденең s(t) — тыныштық',
};

export default function (lab) {
  const P = lab.controls([{ type: 'select', key: 'sc', label: 'Қозғалыс', value: 'fast', options: Object.keys(SC).map((k) => [k, SC[k].name]) }], () => init());
  const S = { t: 0, s: 0, done: false };
  lab.readouts([
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 1 },
    { key: 's', label: 'Жол s', unit: 'м', digits: 1 },
    { key: 'v', label: 'Жылдамдық v', unit: 'м/с', digits: 1 },
    { key: 'va', label: 'Орташа жылдамдық s/t', unit: 'м/с', digits: 2 },
  ], () => ({ t: S.t, s: S.s, v: SC[P.sc].v(S.t), va: S.t > 0.05 ? S.s / S.t : null }));
  lab.charts();
  const chS = lab.chart({ title: 'Жол s(t)', x: { label: 't, с', min: 0, max: T }, y: { label: 's, м', min: 0, max: SMAX }, series: [{ name: 's(t)', color: '#1f5fd1', width: 2.5 }] });
  const chV = lab.chart({ title: 'Жылдамдық v(t)', x: { label: 't, с', min: 0, max: T }, y: { label: 'v, м/с', min: 0, max: 11 }, series: [{ name: 'v(t)', color: '#d2382b', width: 2.5 }] });
  lab.note('s(t) графигінің көлбеулігі жылдамдықты көрсетеді: график неғұрлым тік болса, жылдамдық соғұрлым үлкен. Бірқалыпты қозғалыста s(t) — түзу, v(t) — көлденең түзу. Тыныштықта (аялдамада) s(t) көлденең, v = 0. Жылдамдық біртіндеп өссе, s(t) қисық (парабола), v(t) — көлбеу түзу. v(t) графигінің астындағы аудан жүрілген жолға тең: s = vt.');

  const rd = I.road({ L: RL, W: 0.16 }); rd.group.position.set(0, Y, 0); lab.add(rd.group); rd.redraw(-5, SMAX + 5, 's, м');
  // велосипедші (көрнекі модель)
  const bike = new THREE.Group(); lab.add(bike);
  const tyre = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8 }), frameM = lab.MAT.painted(0xe0761b, 0.3);
  const wheels = [-0.022, 0.022].map((x) => { const w = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0022, 8, 28), tyre); w.position.set(x, 0.016, 0); bike.add(w); const sp = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.001, 0.001), lab.MAT.metal('steel')); w.add(sp); return w; });
  const bar = (a, b, r = 0.0016, m = frameM) => { const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); bike.add(c); };
  const V = (x, y) => new THREE.Vector3(x, y, 0);
  bar(V(-0.022, 0.016), V(-0.002, 0.016)); bar(V(-0.002, 0.016), V(0.016, 0.034)); bar(V(-0.022, 0.016), V(-0.008, 0.036)); bar(V(-0.008, 0.036), V(0.016, 0.034)); bar(V(-0.002, 0.016), V(-0.008, 0.036)); bar(V(0.022, 0.016), V(0.016, 0.04));
  const skin = new THREE.MeshStandardMaterial({ color: 0xe0b48c, roughness: 0.7 }), shirt = lab.MAT.painted(0x1f5fd1, 0.6);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.018, 4, 10), shirt); torso.position.set(-0.002, 0.05, 0); torso.rotation.z = -0.6; bike.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 16, 12), skin); head.position.set(0.008, 0.066, 0); bike.add(head);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.007, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), lab.MAT.painted(0xd2382b, 0.4)); helm.position.copy(head.position); helm.position.y += 0.001; bike.add(helm);
  bar(V(0.004, 0.056), V(0.016, 0.041), 0.0022, shirt); bar(V(-0.008, 0.04), V(0.0, 0.026), 0.0026, lab.MAT.painted(0x2f3a44, 0.6)); bar(V(0.0, 0.026), V(-0.002, 0.016), 0.0024, lab.MAT.painted(0x2f3a44, 0.6));
  bike.scale.setScalar(1.5);
  const sw = I.stopwatch(); sw.group.position.set(-0.62, Y, 0.2); lab.add(sw.group); lab.tag(sw.group, 'Секундомер', new THREE.Vector3(0, 0.06, 0));
  const vT = lab.tag(bike, '', new THREE.Vector3(0, 0.15, 0));
  const xOf = (s) => -RL / 2 + ((s + 5) / (SMAX + 10)) * RL;
  const marks = Array.from({ length: 20 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.02, 10), new THREE.MeshStandardMaterial({ color: 0xffffff })); m.visible = false; lab.add(m); return m; });
  const mT = lab.tag(new THREE.Object3D(), 'ақ белгілер — әр 1 с сайынғы орындар', new THREE.Vector3(-0.35, Y + 0.05, -0.09));

  function init() { S.t = 0; S.s = 0; S.done = false; chS.set(0, [[0, 0]]); chV.set(0, [[0, SC[P.sc].v(0)]]); marks.forEach((m) => (m.visible = false)); place(); }
  function place() { bike.position.set(xOf(S.s), Y + 0.013, 0.02); wheels.forEach((w) => (w.rotation.z = -S.s * 4)); vT.set(`v = ${fmt(SC[P.sc].v(S.t), 1)} м/с`); sw.set(S.t); }
  lab.onStep((dt) => {
    if (S.done) init();
    const f = SC[P.sc].v, n = 8, t0 = S.t; dt = Math.min(dt, T - S.t);
    for (let i = 0; i < n; i++) { const h = dt / n; S.s += ((f(S.t) + f(S.t + h)) / 2) * h; S.t += h; }
    for (let k = Math.floor(t0) + 1; k <= Math.floor(S.t + 1e-9) && k <= T; k++) { const m = marks[k - 1]; m.visible = true; m.position.set(xOf(S.s - f(S.t) * (S.t - k)), Y + 0.022, -0.05); }
    chS.push(0, S.t, S.s); chV.push(0, S.t, f(S.t));
    place();
    if (S.t >= T - 1e-9) { S.done = true; lab.pause(); }
  });
  lab.view('Велосипедші (жақыннан)', { target: () => bike.position.clone().add(new THREE.Vector3(0, 0.05, 0)), r: 0.4, th: 0.0, ph: 1.2 });
  init();
}
