// Критикалық масса: уран-235 шары (нақты өлшемі, r = 2…12 см) және бериллий шағылдырғыш. Шар кішкентай болса, нейтрондардың
// көбі бетінен ұшып шығады (k < 1). Бір топты диффузиялық жуықтау: k = k∞/(1 + (πM/r_эфф)²), M ≈ 3,16 см (2D нұсқамен бірдей).
// Нейтрондардың қозғалысы — сапалық модель: әр нейтрон кездейсоқ уақыт өмір сүріп, k/2,5 ықтималдықпен бөлінуге (2–3 жаңа нейтрон) әкеледі.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { critK } from '../physics.js';

export const meta = {
  title: 'Критикалық масса: уран-235 шары',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.16, 0), r: 0.5, th: 0.3, ph: 1.35 },
  tip: 'Шардың радиусын біртіндеп арттырып, нейтрондар саны тұрақты болатын (k ≈ 1) өлшемді тап · шағылдырғышты қосып көр',
};
const Y = TABLE_Y, C = new THREE.Vector3(0, Y + 0.17, 0), MAXN = 700;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'r', label: 'Шардың радиусы r', min: 2, max: 12, step: 0.5, value: 6, unit: 'см', digits: 1 },
    { type: 'range', key: 'enr', label: 'Уран-235 үлесі (байыту)', min: 20, max: 95, step: 5, value: 90, unit: '%', digits: 0 },
    { type: 'check', key: 'refl', label: 'Нейтрон шағылдырғыш (бериллий қабық)', value: false },
  ], () => rebuild());
  const S = { nn: [], esc: [], fl: [], t: 0, N: 0, lastH: 0 };
  const k = () => critK(P);
  const massKg = () => (4 / 3) * Math.PI * P.r ** 3 * 19 / 1000;
  const critR = () => { let lo = 0.5, hi = 200; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (critK({ ...P, r: m }) < 1) lo = m; else hi = m; } return (lo + hi) / 2; };
  lab.readouts([
    { key: 'm', label: 'Шардың массасы (ρ = 19 г/см³)', unit: 'кг', digits: 1 },
    { key: 'k', label: 'Көбею коэффициенті k', digits: 2 },
    { key: 'N', label: 'Нейтрондар саны', digits: 0 },
    { key: 'rc', label: 'Критикалық радиус (осы байытуда)', unit: 'см', digits: 1 },
    { key: 'mc', label: 'Критикалық масса', unit: 'кг', digits: 1 },
    { key: 'st', label: 'Күйі' },
  ], () => { const kk = k(), rc = critR(); return { m: massKg(), k: kk, N: S.N, rc: rc > 150 ? null : rc, mc: rc > 150 ? null : (4 / 3) * Math.PI * rc ** 3 * 19 / 1000, st: kk < 0.97 ? 'субкритикалық: реакция сөнеді' : kk < 1.03 ? 'критикалық: нейтрондар саны тұрақты' : 'суперкритикалық: нейтрондар саны күрт өседі' }; });
  lab.charts();
  const ch = lab.chart({ title: 'Шардағы нейтрондар саны', x: { label: 't, с', min: 0, window: 20 }, y: { label: 'N', min: 0, minSpan: 50 }, series: [{ name: 'N(t)', color: '#1f8fb8', width: 2 }] });
  lab.note('Әр бөлінуде 2–3 нейтрон туады. Олардың бір бөлігі келесі ядроны бөледі, бір бөлігі шар бетінен ұшып шығады. Шардың радиусы артса, көлемі (r³) беті (r²) ауданынан тез өседі — ұшып кететін нейтрондардың үлесі азаяды. k = 1 болатын масса — критикалық масса. Бериллий шағылдырғыш нейтрондарды кері қайтарып, критикалық массаны азайтады. Шынайы уран-235 үшін критикалық масса ≈ 52 кг (шағылдырғышсыз); модель 2D нұсқадағы жуықтаумен есептейді.');

  // ---------- қондырғы ----------
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.03, 48), lab.MAT.painted(0x262c33, 0.5)); stand.position.set(0, Y + 0.015, 0); lab.add(stand);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 24), lab.MAT.metal('steel')); post.position.set(0, Y + 0.045, 0); lab.add(post);
  const uM = new THREE.MeshPhysicalMaterial({ color: 0x8e9296, metalness: 0.9, roughness: 0.35, transparent: true, opacity: 0.45, depthWrite: false });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), uM); ball.position.copy(C); ball.userData.shadow = false; lab.add(ball);
  const beM = new THREE.MeshPhysicalMaterial({ color: 0xd8dde0, metalness: 0.5, roughness: 0.45, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), beM); shell.position.copy(C); shell.userData.shadow = false; lab.add(shell);
  const tagU = lab.tag(ball, '', new THREE.Vector3(0, 0.15, 0)), tagBe = lab.tag(shell, 'Бериллий шағылдырғыш', new THREE.Vector3(0.12, -0.05, 0));
  const dummy = new THREE.Object3D();
  const nM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.003, 8, 6), new THREE.MeshBasicMaterial({ color: 0x3fd0ff }), MAXN); nM.frustumCulled = false; lab.add(nM);
  const eM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.003, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9fe7ff, transparent: true, opacity: 0.6 }), 250); eM.frustumCulled = false; lab.add(eM);
  const fM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffd58a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }), 150); fM.frustumCulled = false; lab.add(fM);
  const rnd = () => { const u = Math.random() * 2 - 1, f = Math.random() * 6.283, s = Math.sqrt(1 - u * u); return new THREE.Vector3(s * Math.cos(f), u, s * Math.sin(f)); };
  const spawn = (p) => S.nn.push({ p: p.clone(), v: rnd(), life: -0.5 * Math.log(Math.random() + 1e-9) });
  function rebuild() {
    const r = P.r / 100; ball.scale.setScalar(r); shell.scale.setScalar(r + 0.03); shell.visible = P.refl; tagBe.hidden = !P.refl;
    tagU.offset.set(0, r + (P.refl ? 0.045 : 0.02), 0); tagU.set(`Уран-235, r = ${fmt(P.r, 1)} см, m = ${fmt(massKg(), 1)} кг`);
    S.nn = S.nn.filter((n) => n.p.length() < r); if (!S.nn.length) for (let i = 0; i < 6; i++) spawn(new THREE.Vector3());
  }
  lab.onStep((dt) => {
    S.t += dt; const kk = k(), r = P.r / 100, born = [];
    for (const n of S.nn) {
      n.p.addScaledVector(n.v, dt * 0.25 * r * 2); n.life -= dt;
      if (n.p.length() > r * 0.95) { n.p.setLength(r * 0.94); n.v.negate(); }
      if (n.life <= 0) {
        n.dead = true;
        if (Math.random() < kk / 2.5) { S.fl.push({ p: n.p.clone(), a: 1 }); const m = Math.random() < 0.5 ? 2 : 3; for (let j = 0; j < m; j++) born.push(n.p.clone()); }
        else S.esc.push({ p: n.p.clone().setLength(r), v: n.p.clone().normalize(), a: 1 });
      }
    }
    S.nn = S.nn.filter((n) => !n.dead); born.forEach((b) => { if (S.nn.length < MAXN) spawn(b); });
    if (!S.nn.length) for (let i = 0; i < 3; i++) spawn(new THREE.Vector3()); // сыртқы көз (ғарыш сәулелері, өздігінен бөліну)
    S.fl.forEach((f) => { f.a -= dt * 3; }); S.fl = S.fl.filter((f) => f.a > 0).slice(-150);
    S.esc.forEach((e) => { e.p.addScaledVector(e.v, dt * 0.12); e.a -= dt; }); S.esc = S.esc.filter((e) => e.a > 0).slice(-250);
    S.N = S.nn.length;
    if (S.t - S.lastH > 0.2) { S.lastH = S.t; ch.push(0, S.t, S.N); }
  });
  lab.onFrame(() => {
    S.nn.forEach((n, i) => { dummy.position.copy(C).add(n.p); dummy.scale.setScalar(1); dummy.updateMatrix(); nM.setMatrixAt(i, dummy.matrix); }); nM.count = S.nn.length; nM.instanceMatrix.needsUpdate = true;
    S.esc.forEach((e, i) => { dummy.position.copy(C).add(e.p); dummy.scale.setScalar(1); dummy.updateMatrix(); eM.setMatrixAt(i, dummy.matrix); }); eM.count = S.esc.length; eM.instanceMatrix.needsUpdate = true;
    S.fl.forEach((f, i) => { dummy.position.copy(C).add(f.p); dummy.scale.setScalar(0.004 + 0.01 * (1 - f.a)); dummy.updateMatrix(); fM.setMatrixAt(i, dummy.matrix); }); fM.count = S.fl.length; fM.instanceMatrix.needsUpdate = true;
  });
  function init() { S.nn = []; S.esc = []; S.fl = []; S.t = 0; S.lastH = 0; ch.clear(); rebuild(); }
  lab.onReset(() => { init(); lab.play(); });
  lab.view('Жақыннан', { target: C.clone(), r: 0.38, th: 0.3, ph: 1.35 });
  init(); lab.play();
}
