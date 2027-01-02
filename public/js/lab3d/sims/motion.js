// Бірқалыпты үдемелі қозғалыс: x(t) = x₀ + v₀t + at²/2, v(t) = v₀ + at (physics.js: uam). Жол макеті масштабпен: жол белгілері
// t ∈ [0; 10 с] аралығындағы координаталар ауқымына сәйкес автоматты түрде таңдалады; автокөлік — масштабсыз көрнекі модель.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { uam } from '../physics.js';

export const meta = {
  title: 'Бірқалыпты үдемелі қозғалыс',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.03, 0.03), r: 1.65, th: 0.0, ph: 0.5 },
  tip: 'Алдымен x(t) мен v(t) графиктерін болжап көр, содан кейін «Бастау» бас · мөлдір көліктер — әр 1 с сайынғы орындар (стробоскоп)',
};
const Y = TABLE_Y, RL = 1.5, TMAX = 10;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'x0', label: 'Бастапқы координата x₀', min: -20, max: 20, step: 1, value: 0, unit: 'м', digits: 0 },
    { type: 'range', key: 'v0', label: 'Бастапқы жылдамдық v₀', min: -10, max: 20, step: 0.5, value: 2, unit: 'м/с', digits: 1 },
    { type: 'range', key: 'a', label: 'Үдеу a', min: -4, max: 4, step: 0.1, value: 1, unit: 'м/с²', digits: 1 },
  ], () => init());
  const S = { t: 0, done: false, xmin: 0, xmax: 1 };
  const st = () => uam(P.x0, P.v0, P.a, S.t);
  lab.readouts([
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 2 },
    { key: 'x', label: 'Координата x', unit: 'м', digits: 2 },
    { key: 'v', label: 'Жылдамдық v', unit: 'м/с', digits: 2 },
    { key: 's', label: 'Орын ауыстыру s = x − x₀', unit: 'м', digits: 2 },
    { key: 'l', label: 'Жүрілген жол l', unit: 'м', digits: 2 },
  ], () => { const q = st(); return { t: S.t, x: q.x, v: q.v, s: q.x - P.x0, l: q.l }; });
  lab.charts();
  const chX = lab.chart({ title: 'Координата x(t)', x: { label: 't, с', min: 0, max: TMAX }, y: { label: 'x, м', minSpan: 5 }, series: [{ name: 'болжам (теория)', color: '#8a94a0', width: 1.5, dash: [5, 4] }, { name: 'x(t)', color: '#1f5fd1', width: 2.5 }] });
  const chV = lab.chart({ title: 'Жылдамдық v(t)', x: { label: 't, с', min: 0, max: TMAX }, y: { label: 'v, м/с', minSpan: 4 }, series: [{ name: 'болжам (теория)', color: '#8a94a0', width: 1.5, dash: [5, 4] }, { name: 'v(t)', color: '#d2382b', width: 2.5 }] });
  lab.note('Бірқалыпты үдемелі қозғалыста жылдамдық тең уақыт аралықтарында бірдей шамаға өзгереді: v = v₀ + at — v(t) графигі түзу, оның көлбеулігі — үдеу. Координата x = x₀ + v₀t + at²/2 — x(t) графигі парабола. v(t) графигінің астындағы аудан — орын ауыстыру. Егер a мен v₀ таңбалары қарама-қарсы болса, дене тежеліп, тоқтайды да, кері бағытта қозғалады: сол кезде жүрілген жол орын ауыстырудан үлкен болады.');

  // ---------- жол, көлік, стробоскоп ----------
  const rd = I.road({ L: RL, W: 0.16 }); rd.group.position.set(0, Y, 0); lab.add(rd.group);
  const car = I.toyCar({ color: 0x1565c0 }); car.group.scale.setScalar(1.3); lab.add(car.group);
  const ghosts = Array.from({ length: TMAX }, () => { const c = I.toyCar({ color: 0x5a9ae0, opacity: 0.28 }); c.group.scale.setScalar(1.3); c.group.visible = false; lab.add(c.group); return c; });
  const aV = I.arrow({ color: 0x1f5fd1, radius: 0.003 }), aA = I.arrow({ color: 0xe0761b, radius: 0.003 }); lab.add(aV.group); lab.add(aA.group);
  const vT = lab.tag(new THREE.Object3D(), 'v', new THREE.Vector3()), aT = lab.tag(new THREE.Object3D(), 'a', new THREE.Vector3());
  const x0M = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.002, 0.18), new THREE.MeshBasicMaterial({ color: 0xffffff })); lab.add(x0M);
  const x0T = lab.tag(x0M, 'x₀', new THREE.Vector3(0, 0.02, -0.1));
  const sw = I.stopwatch(); sw.group.position.set(-0.62, Y, 0.2); lab.add(sw.group); lab.tag(sw.group, 'Секундомер', new THREE.Vector3(0, 0.06, 0));
  const xOf = (x) => -RL / 2 + ((x - S.xmin) / (S.xmax - S.xmin)) * RL;

  function init() {
    S.t = 0; S.done = false;
    const xs = []; for (let i = 0; i <= 100; i++) xs.push(uam(P.x0, P.v0, P.a, i / 10).x);
    S.xmin = Math.min(...xs); S.xmax = Math.max(...xs); const pad = Math.max(2, (S.xmax - S.xmin) * 0.06); S.xmin -= pad; S.xmax += pad;
    rd.redraw(S.xmin, S.xmax, 'x, м');
    const a = [], b = []; for (let i = 0; i <= 100; i++) { const q = uam(P.x0, P.v0, P.a, i / 10); a.push([i / 10, q.x]); b.push([i / 10, q.v]); }
    chX.set(0, a); chV.set(0, b); chX.set(1, [[0, P.x0]]); chV.set(1, [[0, P.v0]]);
    ghosts.forEach((g) => (g.group.visible = false));
    x0M.position.set(xOf(P.x0), Y + 0.0135, 0);
    place();
  }
  function place() {
    const q = st(), px = xOf(q.x), dir = q.v < -1e-9 || (Math.abs(q.v) < 1e-9 && P.a < 0) ? -1 : 1;
    car.group.position.set(px, Y + 0.013, 0.02); car.group.rotation.y = dir < 0 ? Math.PI : 0; car.spin(-(q.x - P.x0) * 3 * dir);
    const y = Y + 0.09;
    aV.group.visible = Math.abs(q.v) > 0.05; vT.hidden = !aV.group.visible;
    if (aV.group.visible) { aV.set(new THREE.Vector3(px, y, 0.02), new THREE.Vector3(Math.sign(q.v), 0, 0), Math.min(0.3, Math.abs(q.v) * 0.012)); vT.offset.set(px + Math.sign(q.v) * Math.min(0.3, Math.abs(q.v) * 0.012) + 0.02 * Math.sign(q.v), y + 0.02, 0.02); vT.set(`v = ${fmt(q.v, 1)} м/с`); }
    aA.group.visible = Math.abs(P.a) > 0.05; aT.hidden = !aA.group.visible;
    if (aA.group.visible) { aA.set(new THREE.Vector3(px, y + 0.05, 0.02), new THREE.Vector3(Math.sign(P.a), 0, 0), Math.abs(P.a) * 0.04); aT.offset.set(px + P.a * 0.04 + 0.02 * Math.sign(P.a), y + 0.07, 0.02); aT.set(`a = ${fmt(P.a, 1)} м/с²`); }
    sw.set(S.t);
  }
  lab.onStep((dt) => {
    if (S.done) init();
    const t0 = S.t; S.t = Math.min(TMAX, S.t + dt);
    for (let k = Math.floor(t0) + 1; k <= Math.floor(S.t + 1e-9) && k <= TMAX; k++) { const g = ghosts[k - 1], q = uam(P.x0, P.v0, P.a, k); g.group.visible = true; g.group.position.set(xOf(q.x), Y + 0.013, -0.045); g.group.rotation.y = q.v < 0 ? Math.PI : 0; }
    const q = st(); chX.push(1, S.t, q.x); chV.push(1, S.t, q.v);
    place();
    if (S.t >= TMAX) { S.done = true; lab.pause(); }
  });
  lab.view('Көлік (жақыннан)', { target: () => car.group.position.clone().add(new THREE.Vector3(0, 0.03, 0)), r: 0.45, th: 0.0, ph: 1.15 });
  init();
}
