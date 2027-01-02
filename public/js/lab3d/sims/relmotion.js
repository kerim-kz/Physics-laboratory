// Қозғалыстың салыстырмалылығы: тас жолдағы екі көлік (physics.js: relMotion). Бақылаушы — жол бойында немесе көк көлікте.
// Көлемді модельдер көрнекілік үшін үлкейтілген; жол бойындағы бағаналар арасы 50 м. Қозғалыс нақты уақытта.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { relMotion } from '../physics.js';

const Y = TABLE_Y + 0.004, HW = 0.78;
export const meta = {
  title: 'Қозғалыстың салыстырмалылығы: екі көлік',
  view: { target: new THREE.Vector3(0, Y + 0.03, 0), r: 1.35, th: 0, ph: 1.0 },
  tip: 'Бақылаушыны ауыстыр: көк көліктен қарағанда қызыл көліктің жылдамдығы қандай? · Көліктер көрнекілік үшін үлкейтілген, бағаналар арасы 50 м',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'dir', label: 'Қозғалыс бағыты', value: 'same', options: [['same', 'Бір бағытта (қуып жету)'], ['opp', 'Қарама-қарсы (кездесу)']] },
    { type: 'range', key: 'v1', label: 'Көк көліктің жылдамдығы v₁', min: 30, max: 120, step: 5, value: 60, unit: 'км/сағ', digits: 0 },
    { type: 'range', key: 'v2', label: 'Қызыл көліктің жылдамдығы v₂', min: 30, max: 120, step: 5, value: 90, unit: 'км/сағ', digits: 0 },
    { type: 'range', key: 'd0', label: 'Бастапқы арақашықтық', min: 100, max: 400, step: 10, value: 250, unit: 'м', digits: 0 },
    { type: 'select', key: 'obs', label: 'Бақылаушы', value: 'ground', options: [['ground', 'Жол бойында'], ['car1', 'Көк көлікте']] },
  ], (k) => { if (k !== 'obs') init(); else scale(); });
  const S = {};
  const c = () => relMotion(P.v1, P.v2, P.d0, P.dir);
  lab.readouts([
    { key: 'vrel', label: 'Қызыл көліктің көк көлікке қатысты жылдамдығы', unit: 'км/сағ', digits: 0 },
    { key: 'vrelms', label: 'Сол, м/с', unit: 'м/с', digits: 1 },
    { key: 'gap', label: 'Арақашықтық', unit: 'м', digits: 0 },
    { key: 't', label: 'Уақыт', unit: 'с', digits: 1 },
    { key: 'tm', label: 'Кездесу (қуып жету) уақыты d₀ / v_сал', unit: 'с', digits: 1 },
  ], () => { const r = c(); return { vrel: r.vrel, vrelms: r.vrel / 3.6, gap: Math.abs(S.x2 - S.x1), t: S.t, tm: Number.isFinite(r.tm) ? r.tm : null }; });
  lab.charts();
  const ch = lab.chart({ title: 'Көліктердің координаталары x(t) таңдалған санақ жүйесінде', x: { label: 't, с', min: 0, minSpan: 10 }, y: { label: 'x, м', minSpan: 100 }, series: [{ name: 'көк көлік', color: '#1f5fd1', width: 2.5 }, { name: 'қызыл көлік', color: '#d2382b', width: 2.5 }, { name: 'кездесу', color: '#1b2329', width: 0, dots: true }] });
  lab.note('Жылдамдық санақ жүйесіне тәуелді. Жол бойындағы бақылаушыға көліктер v₁ және v₂ жылдамдықпен қозғалады. Көк көліктегі жолаушыға көк көлік тыныштықта, ал жол мен ағаштар артқа қарай v₁ жылдамдықпен «жүгіреді». Қызыл көліктің көк көлікке қатысты жылдамдығы — жылдамдықтарды қосудың классикалық заңы: v⃗₂₁ = v⃗₂ − v⃗₁. Бір бағытта қозғалғанда v_сал = v₂ − v₁ (баяу жақындайды), қарама-қарсы бағытта v_сал = v₁ + v₂ (тез жақындайды). Сондықтан кездесу уақыты t = d₀ / v_сал. Жол бойында басып озу кезінде қауіп осыдан: 90 км/сағ пен 60 км/сағ көліктердің салыстырмалы жылдамдығы небәрі 30 км/сағ.');

  // ---------- жол, бағаналар, ағаштар ----------
  const road = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.004, 0.2), new THREE.MeshStandardMaterial({ color: 0x3b3f44, roughness: 0.95 })); road.position.set(0, TABLE_Y + 0.002, 0); lab.add(road);
  const grass = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.003, 0.5), new THREE.MeshStandardMaterial({ color: 0x6f9a4f, roughness: 0.95 })); grass.position.set(0, TABLE_Y + 0.0015, 0); lab.add(grass);
  const ND = 60, dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.001, 0.005), new THREE.MeshBasicMaterial({ color: 0xf2f2f2 }), ND); dashes.frustumCulled = false; lab.add(dashes);
  const NP = 40, posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.004, 0.004, 0.04, 8), lab.MAT.painted(0xf2f2f2, 0.5), NP); posts.frustumCulled = false; lab.add(posts);
  const NTR = 30, trees = new THREE.InstancedMesh(new THREE.ConeGeometry(0.02, 0.07, 10), new THREE.MeshStandardMaterial({ color: 0x2f6b34, roughness: 0.9 }), NTR); trees.frustumCulled = false; lab.add(trees);
  const postT = [];
  for (let i = 0; i < 4; i++) postT.push(lab.tag(new THREE.Object3D(), '', new THREE.Vector3()));
  const obs = new THREE.Group(); lab.add(obs);
  const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.06, 14), lab.MAT.painted(0x2b8a3e, 0.5)); ob.position.y = 0.03; obs.add(ob);
  const oh = new THREE.Mesh(new THREE.SphereGeometry(0.009, 14, 10), lab.MAT.painted(0xf1c8a4, 0.6)); oh.position.y = 0.07; obs.add(oh);
  const obsT = lab.tag(obs, 'Жолдағы бақылаушы', new THREE.Vector3(0, 0.1, 0));
  function mkCar(col) {
    const g = new THREE.Group(); lab.add(g);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.042), lab.MAT.painted(col, 0.35)); b.position.y = 0.02; g.add(b);
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.018, 0.038), new THREE.MeshPhysicalMaterial({ color: 0x9ec5e6, transparent: true, opacity: 0.6, roughness: 0.05 })); cb.position.set(-0.005, 0.04, 0); g.add(cb);
    const wh = []; for (const x of [-0.03, 0.03]) for (const z of [-0.022, 0.022]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.008, 16), new THREE.MeshStandardMaterial({ color: 0x1a1a1a })); w.rotation.x = Math.PI / 2; w.position.set(x, 0.01, z); g.add(w); wh.push(w); }
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.006, 0.03), new THREE.MeshBasicMaterial({ color: 0xfff3b0 })); hl.position.set(0.046, 0.022, 0); g.add(hl);
    return { g, wh };
  }
  const car1 = mkCar(0x1f5fd1), car2 = mkCar(0xd2382b);
  const t1 = lab.tag(car1.g, '', new THREE.Vector3(0, 0.08, 0)), t2 = lab.tag(car2.g, '', new THREE.Vector3(0, 0.08, 0));
  const gapLine = new THREE.Mesh(new THREE.BoxGeometry(1, 0.002, 0.002), new THREE.MeshBasicMaterial({ color: 0xffd400 })); lab.add(gapLine); const gapT = lab.tag(gapLine, '', new THREE.Vector3(0, 0.03, 0));
  let k = 1, xc = 0; const h1 = [], h2 = [];
  function init() {
    const v1 = P.v1 / 3.6, v2 = (P.dir === 'same' ? 1 : -1) * P.v2 / 3.6, r = c();
    Object.assign(S, { t: 0, x1: 0, x2: P.dir === 'same' ? -P.d0 : P.d0, met: false, prevGap: undefined, tmet: null, done: false, v1, v2 });
    S.x20 = S.x2; S.tEnd = Number.isFinite(r.tm) ? r.tm + 4 : 30; h1.length = h2.length = 0; ch.set(2, []); scale(); lab.play();
  }
  function scale() {
    const x20 = S.x20, xs = P.obs === 'ground' ? [0, x20, S.v1 * S.tEnd, x20 + S.v2 * S.tEnd] : [0, x20, x20 + (S.v2 - S.v1) * S.tEnd];
    const lo = Math.min(...xs) - 60, hi = Math.max(...xs) + 60; k = (2 * HW) / (hi - lo); xc = (lo + hi) / 2;
    ch.config({ title: `Көліктердің координаталары x(t): ${P.obs === 'ground' ? 'жолға' : 'көк көлікке'} қатысты`, x: { label: 't, с', min: 0, minSpan: 10 }, y: { label: 'x, м', minSpan: 100 } });
    h1.length = h2.length = 0; obsT.set(P.obs === 'ground' ? 'Жолдағы бақылаушы' : 'Жолдағы адам (артқа «жүгіреді»)');
  }
  const M = (x, y, z, sx = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, 1, 1));
  function draw() {
    const ref = P.obs === 'car1' ? S.x1 : 0, X = (x) => (x - ref - xc) * k;
    const lanes = P.dir === 'same' ? [0.045, 0.045] : [0.045, -0.045];
    car1.g.position.set(X(S.x1), Y, lanes[0]); car2.g.position.set(X(S.x2), Y, lanes[1]); car2.g.rotation.y = P.dir === 'same' ? 0 : Math.PI;
    [car1, car2].forEach((cr, i) => cr.wh.forEach((w) => (w.rotation.y = -(i ? S.x2 : S.x1) * 0.4)));
    t1.set(`v₁ = ${P.v1} км/сағ${P.obs === 'car1' ? ' (бақылаушы: v = 0)' : ''}`);
    const v2o = P.obs === 'ground' ? P.v2 : c().vrel; t2.set(`${P.obs === 'ground' ? 'v₂' : 'v₂₁'} = ${v2o} км/сағ`);
    // жол белгілері: жолмен бірге жылжиды (көлік жүйесінде артқа)
    const step = 12, first = Math.floor((ref + xc - HW / k) / step) * step;
    for (let i = 0; i < ND; i++) { const xm = first + i * step * 2, x = X(xm); dashes.setMatrixAt(i, Math.abs(x) < HW ? M(x, TABLE_Y + 0.0045, 0, Math.min(6 * k, 0.05)) : M(0, -5, 0)); }
    dashes.instanceMatrix.needsUpdate = true;
    const pf = Math.floor((ref + xc - HW / k) / 50) * 50; let tg = 0;
    for (let i = 0; i < NP; i++) { const xm = pf + i * 50, x = X(xm); const ok = Math.abs(x) < HW; posts.setMatrixAt(i, ok ? M(x, TABLE_Y + 0.02, -0.11) : M(0, -5, 0)); if (ok && xm % 200 === 0 && tg < 4) { postT[tg].hidden = false; postT[tg].offset.set(x, TABLE_Y + 0.05, -0.12); postT[tg].set(`${xm} м`); tg++; } }
    for (; tg < 4; tg++) postT[tg].hidden = true; posts.instanceMatrix.needsUpdate = true;
    const tf = Math.floor((ref + xc - HW / k) / 37) * 37; for (let i = 0; i < NTR; i++) { const xm = tf + i * 37, x = X(xm); trees.setMatrixAt(i, Math.abs(x) < HW ? M(x, TABLE_Y + 0.035, -0.19 - ((xm / 37) % 3 + 3) % 3 * 0.02) : M(0, -5, 0)); } trees.instanceMatrix.needsUpdate = true;
    obs.position.set(X(0), TABLE_Y, -0.14); obs.visible = Math.abs(X(0)) < HW;
    const a = car1.g.position.x, b = car2.g.position.x; gapLine.scale.x = Math.max(0.001, Math.abs(b - a)); gapLine.position.set((a + b) / 2, Y + 0.06, 0); gapT.set(`${fmt(Math.abs(S.x2 - S.x1), 0)} м`);
  }
  lab.onStep((dt) => {
    if (S.done) init();
    S.t += dt; S.x1 += S.v1 * dt; S.x2 += S.v2 * dt;
    const gap = S.x2 - S.x1;
    if (S.prevGap !== undefined && S.prevGap * gap <= 0 && !S.met) { S.met = true; S.tmet = S.t; const xm = P.obs === 'ground' ? S.x1 : 0; ch.set(2, [[S.t, xm]]); }
    S.prevGap = gap;
    const ref = P.obs === 'car1' ? S.x1 : 0; h1.push([S.t, S.x1 - ref]); h2.push([S.t, S.x2 - ref]); ch.set(0, h1); ch.set(1, h2);
    draw();
    if ((S.met && S.t - S.tmet > 4) || (S.t > 30 && !S.met)) { S.done = true; lab.pause(); }
  });
  lab.view('Жақыннан (көліктер)', { target: () => car1.g.position.clone().add(new THREE.Vector3(0, 0.03, 0)), r: 0.45, th: 0.4, ph: 1.2 });
  init(); draw();
}
