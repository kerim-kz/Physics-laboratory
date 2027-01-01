// Екі арбашаның бір өлшемді соқтығысуы. Импульс сақталады: m₁v₁ + m₂v₂ = m₁u₁ + m₂u₂.
// Серпімді соқтығыста кинетикалық энергия да сақталады; серпімсізде арбашалар жабысып, бірге қозғалады.
// Қалпына келу коэффициенті e = (u₂ − u₁)/(v₁ − v₂). Жолдағы үйкеліс ескерілмейді.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { collide } from '../physics.js';

export const meta = {
  title: 'Арбашалардың соқтығысуы: импульстің сақталуы',
  view: { target: new THREE.Vector3(0.02, TABLE_Y + 0.03, 0.05), r: 2.05, th: 0.0, ph: 1.08 },
  tip: '«Бастау» — арбашалар берілген жылдамдықпен жүреді · тоқтап тұрғанда арбашаларды тышқанмен жол бойымен жылжытуға болады',
};
const Z = 0.05, XL = -0.74, XR = 0.78, M_CART = 0.5, BUMP = 0.012;
const KINDS = { elastic: ['Серпімді (серіппелі бамперлер)', 1], real: ['Серпімділігі аз (e = 0,6)', 0.6], inelastic: ['Серпімсіз (жабысқақ липучка)', 0] };

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'm1', label: 'Бірінші арбаша массасы m₁', min: 0.5, max: 2.5, step: 0.1, value: 1, unit: 'кг', digits: 1 },
    { type: 'range', key: 'v1', label: 'Бірінші арбаша жылдамдығы v₁', min: 0, max: 1, step: 0.05, value: 0.6, unit: 'м/с', digits: 2 },
    { type: 'range', key: 'm2', label: 'Екінші арбаша массасы m₂', min: 0.5, max: 2.5, step: 0.1, value: 1, unit: 'кг', digits: 1 },
    { type: 'range', key: 'v2', label: 'Екінші арбаша жылдамдығы v₂', min: -1, max: 0.3, step: 0.05, value: 0, unit: 'м/с', digits: 2 },
    { type: 'select', key: 'kind', label: 'Соқтығысу түрі', value: 'elastic', options: Object.entries(KINDS).map(([k, v]) => [k, v[0]]) },
  ], changed);
  lab.readouts([
    { key: 'p0', label: 'Импульс соқтығысуға дейін', unit: 'кг·м/с', digits: 3 },
    { key: 'p1', label: 'Импульс қазір', unit: 'кг·м/с', digits: 3 },
    { key: 'e0', label: 'Кинетикалық энергия дейін', unit: 'Дж', digits: 3 },
    { key: 'e1', label: 'Кинетикалық энергия қазір', unit: 'Дж', digits: 3 },
    { key: 'u1', label: 'v₁ қазір', unit: 'м/с', digits: 3 },
    { key: 'u2', label: 'v₂ қазір', unit: 'м/с', digits: 3 },
    { key: 'msg', label: 'Күйі' },
  ], read);
  lab.charts();
  const chV = lab.chart({ title: 'Қозғалыс датчиктері: v(t)', x: { label: 't, с', min: 0, minSpan: 2 }, y: { label: 'v, м/с', min: -1, max: 1 }, series: [{ name: 'Арбаша 1', color: '#1f6feb' }, { name: 'Арбаша 2', color: '#d4531a' }] });
  const chP = lab.chart({ title: 'Импульс пен кинетикалық энергия', x: { label: 't, с', min: 0, minSpan: 2 }, y: { label: 'p, кг·м/с;  E, Дж', minSpan: 0.5 }, series: [{ name: 'p = m₁v₁ + m₂v₂', color: '#2e9e4f' }, { name: 'E = m₁v₁²/2 + m₂v₂²/2', color: '#8a4fd6', dash: [5, 4] }] });
  lab.note('Соқтығысу кезінде p графигі көлденең түзу болып қалады: жүйенің импульсі сақталады. Энергия графигі серпімді соқтығыста өзгермейді, серпімсізде секіріп төмендейді: энергияның бір бөлігі ішкі энергияға айналады.');

  // ---------- жол ----------
  const L = XR - XL;
  const track = I.surfacePlate('metal', { L, W: 0.1, T: 0.008 }); track.group.position.set((XL + XR) / 2, TABLE_Y, Z); lab.add(track.group);
  for (const x of [XL + 0.006, XR - 0.006]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.04, 0.1), lab.MAT.rubber(0x8b1c1c)); st.position.set(x, TABLE_Y + 0.028, Z); lab.add(st); }
  const ruler = I.ruler({ length: 1.5, vertical: false }); ruler.group.position.set(XL, TABLE_Y + 0.0005, Z + 0.075); lab.add(ruler.group);
  // ультрадыбыстық қозғалыс датчиктері (жолдың екі ұшында)
  for (const [x, s] of [[XL - 0.05, 1], [XR + 0.05, -1]]) {
    const g = new THREE.Group(); g.position.set(x, TABLE_Y, Z); lab.add(g);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.07), lab.MAT.plastic(0x2a5fa8, 0.45)); b.position.y = 0.03; g.add(b);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.004, 32), new THREE.MeshStandardMaterial({ color: 0xcfd3d6, roughness: 0.5 })); cone.rotation.z = Math.PI / 2; cone.position.set(s * 0.026, 0.032, 0); g.add(cone);
  }
  // ---------- арбашалар ----------
  const carts = [I.cart(), I.cart()];
  carts[1].group.children[0].material = lab.MAT.plastic(0x1f5fb0, 0.45);
  carts.forEach((c) => lab.add(c.group));
  const bumpers = carts.map((c, i) => {
    const g = new THREE.Group(); c.group.add(g); const s = i === 0 ? 1 : -1;
    const spring = I.helix({ R: 0.006, wire: 0.0008, turns: 6, L: BUMP, rad: 6, seg: 10 }); spring.mesh.rotation.z = s * Math.PI / 2; spring.mesh.position.set(s * (c.L / 2), c.hookY, 0); g.add(spring.mesh);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.003, 20), lab.MAT.metal('steel')); plate.rotation.z = Math.PI / 2; plate.position.set(s * (c.L / 2 + BUMP), c.hookY, 0); g.add(plate);
    const velcro = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.03, 0.05), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 1 })); velcro.position.set(s * (c.L / 2 + 0.002), c.hookY, 0); c.group.add(velcro);
    return { g, velcro };
  });
  let stacks = [null, null];
  function buildWeights() {
    carts.forEach((c, i) => {
      if (stacks[i]) c.group.remove(stacks[i].group);
      const extra = Math.round(([P.m1, P.m2][i] - M_CART) * 10) / 10;
      stacks[i] = extra > 0 ? I.weightStack(extra) : null;
      if (stacks[i]) { stacks[i].group.position.y = c.topY; c.group.add(stacks[i].group); }
    });
  }
  const tags = carts.map((c) => lab.tag(c.group, '', new THREE.Vector3(0, 0.16, 0)));
  const arrows = carts.map((_, i) => { const a = I.arrow({ color: i ? 0xd4531a : 0x1f6feb, radius: 0.004 }); lab.add(a.group); return a; });

  // ---------- күй ----------
  const S = { x: [-0.42, 0.22], v: [0, 0], t: 0, hit: false, stuck: false, done: false, p0: 0, e0: 0 };
  const m = () => [P.m1, P.m2];
  const gap = () => (S.x[1] - carts[1].L / 2 - (P.kind === 'inelastic' ? 0.004 : BUMP)) - (S.x[0] + carts[0].L / 2 + (P.kind === 'inelastic' ? 0.004 : BUMP));
  function restart() {
    S.v = [P.v1, P.v2]; S.t = 0; S.hit = false; S.stuck = false; S.done = false;
    const [a, b] = m(); S.p0 = a * P.v1 + b * P.v2; S.e0 = (a * P.v1 ** 2 + b * P.v2 ** 2) / 2;
    chV.set(0, []); chV.set(1, []); chP.set(0, []); chP.set(1, []);
  }
  lab.onStep((dt) => {
    if (S.done) { S.x = [...S.x0]; restart(); }
    if (S.t === 0) S.x0 = [...S.x];
    const n = Math.max(1, Math.ceil(dt / 0.001)), h = dt / n;
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < 2; i++) { const dx = S.v[i] * h; S.x[i] += dx; carts[i].roll(dx); }
      if (!S.hit && gap() <= 0 && S.v[0] > S.v[1]) {
        const e = KINDS[P.kind][1], u = collide({ m1: P.m1, v1: S.v[0], m2: P.m2, v2: S.v[1], e });
        S.v = [u.u1, u.u2]; S.hit = true; S.stuck = e === 0;
      }
      const lim0 = XL + 0.012 + carts[0].L / 2, lim1 = XR - 0.012 - carts[1].L / 2;
      if (S.x[0] <= lim0 || S.x[1] >= lim1 || S.x[0] > lim1 || S.x[1] < lim0) { S.done = true; break; }
    }
    S.t += dt;
    const [a, b] = m();
    chV.push(0, S.t, S.v[0]); chV.push(1, S.t, S.v[1]);
    chP.push(0, S.t, a * S.v[0] + b * S.v[1]); chP.push(1, S.t, (a * S.v[0] ** 2 + b * S.v[1] ** 2) / 2);
    if (S.done || S.t > 8) { S.done = true; lab.pause(); }
  });
  lab.onFrame(() => {
    carts.forEach((c, i) => {
      c.group.position.set(S.x[i], TABLE_Y + track.T, Z);
      bumpers[i].g.visible = P.kind !== 'inelastic'; bumpers[i].velcro.visible = P.kind === 'inelastic';
      tags[i].set(`v${i ? '₂' : '₁'} = ${fmt(S.v[i], 2)} м/с`);
      arrows[i].set(new THREE.Vector3(S.x[i], TABLE_Y + 0.11, Z), new THREE.Vector3(S.v[i], 0, 0), 0.15);
    });
  });
  // тоқтап тұрғанда арбашаларды жылжыту (бастапқы орын)
  carts.forEach((c, i) => lab.draggable(c.group, {
    normal: new THREE.Vector3(0, 1, 0),
    onStart(p) { lab.pause(); if (S.done || S.t > 0) { restart(); } this.o = S.x[i] - p.x; },
    onDrag(p) {
      const lo = i === 0 ? XL + 0.1 : S.x[0] + c.L + 0.05, hi = i === 0 ? S.x[1] - c.L - 0.05 : XR - 0.1;
      S.x[i] = Math.min(hi, Math.max(lo, p.x + this.o));
    },
  }));
  function changed(key) {
    if (key === 'm1' || key === 'm2') buildWeights();
    lab.pause(); if (S.x0) S.x = [...S.x0]; restart();
  }
  function read() {
    const [a, b] = m(), p = a * S.v[0] + b * S.v[1], e = (a * S.v[0] ** 2 + b * S.v[1] ** 2) / 2;
    const msg = !S.hit ? (P.v1 <= P.v2 ? 'Арбашалар кездеспейді: v₁ > v₂ болуы керек' : 'Соқтығысқа дейін') : `Соқтығыстан кейін: ΔE = ${fmt(e - S.e0, 3)} Дж`;
    return { p0: S.p0, p1: p, e0: S.e0, e1: e, u1: S.v[0], u2: S.v[1], msg };
  }
  lab.onReset(() => { if (S.x0) S.x = [...S.x0]; restart(); });
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0.03, TABLE_Y, Z), r: 1.5, th: 0, ph: 0.2 });
  lab.view('Соқтығыс орны', { target: () => new THREE.Vector3((S.x[0] + S.x[1]) / 2, TABLE_Y + 0.05, Z), r: 0.55, th: 0.3, ph: 1.2 });
  buildWeights(); restart();
}
