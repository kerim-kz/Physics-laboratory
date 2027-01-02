// Ламинарлы және турбулентті ағыс: шыны құбырдағы сұйыққа бояу ағызылады (Рейнольдс тәжірибесі). Re = ρvd/η.
// Re < 2000 — ламинарлы, 2000…4000 — өтпелі, > 4000 — турбулентті. Бояу бөлшектерінің қозғалысы — 2D нұсқадағы сапалық модель
// (ламинарлыда параболалық профиль, турбулентте кездейсоқ көлденең ауытқулар). Құбыр ұзындығы 1,05 м, қимасы 3 есе үлкейтілген.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { reynolds } from '../physics.js';

export const meta = {
  title: 'Ламинарлы және турбулентті ағыс: Рейнольдс тәжірибесі',
  view: { target: new THREE.Vector3(0.05, TABLE_Y + 0.13, 0), r: 1.45, th: 0.12, ph: 1.38 },
  tip: 'Ағын жылдамдығын біртіндеп арттыр · бояу ағыны қай кезде шашырап, иірімдер пайда болады? Рейнольдс санына қара',
};
const Y = TABLE_Y + 0.15, X0 = -0.45, X1 = 0.6, LIQ = { water: ['Су (20 °C)', 1000, 0.001, 0xcfe8f5], oil: ['Күнбағыс майы', 920, 0.05, 0xe8c85a], glyc: ['Глицерин', 1260, 1.4, 0xf3f0dc] }, MAXP = 5000;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'liq', label: 'Сұйық', value: 'water', options: Object.keys(LIQ).map((k) => [k, LIQ[k][0]]) },
    { type: 'range', key: 'v', label: 'Ағын жылдамдығы v', min: 1, max: 30, step: 1, value: 4, unit: 'см/с', digits: 0 },
    { type: 'range', key: 'd', label: 'Құбырдың диаметрі d', min: 10, max: 40, step: 5, value: 20, unit: 'мм', digits: 0 },
  ], (k) => { if (k !== 'v') build(); });
  const S = { t: 0, p: [] };
  const Re = () => { const L = LIQ[P.liq]; return reynolds(L[1], P.v / 100, P.d / 1000, L[2]); };
  lab.readouts([
    { key: 'Re', label: 'Рейнольдс саны Re = ρvd/η', digits: 0 },
    { key: 'kind', label: 'Ағыс түрі' },
  ], () => { const re = Re(); return { Re: re, kind: re < 2000 ? 'ламинарлы (қабатты)' : re < 4000 ? 'өтпелі' : 'турбулентті (құйынды)' }; });
  lab.charts();
  const ch = lab.chart({ title: 'Құбыр қимасындағы жылдамдық профилі u(r)/u_max', x: { label: 'r / R', min: -1, max: 1 }, y: { label: 'u / u_max', min: 0, max: 1.1 }, series: [{ name: 'профиль', color: '#2f7fd1', width: 2 }] });
  lab.note('Рейнольдс саны Re = ρvd/η инерция күштерінің тұтқырлық күштеріне қатынасын көрсетеді. Аз жылдамдықта немесе тұтқыр сұйықта (май, глицерин) ағыс қабатты — ламинарлы: бояу жіңішке түзу жіп болып ағады, жылдамдық профилі параболалық. Re ≈ 2000-нан асқанда ағыс тұрақсызданып, құйындар пайда болады — турбулентті ағыс: бояу бүкіл қимаға тез араласады, профиль тегістеледі.');

  // ---------- қондырғы ----------
  const tankM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.14), tankM); tank.position.set(X0 - 0.07, TABLE_Y + 0.12, 0); lab.add(tank);
  const liqM = new THREE.MeshPhysicalMaterial({ color: 0xcfe8f5, transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false });
  const tankLiq = new THREE.Mesh(new THREE.BoxGeometry(0.134, 0.2, 0.134), liqM); tankLiq.position.set(X0 - 0.07, TABLE_Y + 0.1, 0); lab.add(tankLiq);
  lab.tag(tank, 'Сұйық ыдысы', new THREE.Vector3(0, 0.15, 0));
  const pipeG = new THREE.Group(); lab.add(pipeG);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, X1 - X0, 40, 1, true), tankM); pipe.rotation.z = Math.PI / 2; pipe.position.set((X0 + X1) / 2, Y, 0); pipeG.add(pipe);
  const pipeLiq = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, X1 - X0, 32), liqM); pipeLiq.rotation.z = Math.PI / 2; pipeLiq.position.copy(pipe.position); pipeG.add(pipeLiq);
  lab.tag(pipe, 'Шыны құбыр', new THREE.Vector3(0.2, 0.06, 0));
  for (const x of [X0 + 0.1, X1 - 0.1]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, Y - TABLE_Y, 10), lab.MAT.metal('chrome')); s.position.set(x, TABLE_Y + (Y - TABLE_Y) / 2, -0.03); lab.add(s); }
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.04, 16), lab.MAT.metal('brass')); valve.position.set(X1 + 0.02, Y, 0); valve.rotation.z = Math.PI / 2; lab.add(valve);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.05, 0.01), lab.MAT.painted(0xd2382b, 0.5)); handle.position.set(X1 + 0.02, Y + 0.03, 0); lab.add(handle);
  lab.tag(valve, 'Кран (ағын жылдамдығы)', new THREE.Vector3(0.02, 0.07, 0));
  const inkBottle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 20), new THREE.MeshStandardMaterial({ color: 0x1e46aa, transparent: true, opacity: 0.8 })); inkBottle.position.set(X0 - 0.07, Y + 0.18, 0); lab.add(inkBottle);
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.2, 8), lab.MAT.metal('steel')); lab.add(needle);
  lab.tag(inkBottle, 'Бояу', new THREE.Vector3(0, 0.04, 0));
  const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.06, 24, 1, true), tankM); drain.position.set(X1 + 0.08, TABLE_Y + 0.03, 0); lab.add(drain);
  // бояу бөлшектері
  const pm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: 0x1e46aa, transparent: true, opacity: 0.75 }), MAXP); pm.frustumCulled = false; pm.count = 0; lab.add(pm);
  const dummy = new THREE.Object3D();
  // жылдамдық профилі (бағыттауыштар)
  const profArrows = []; for (let j = -4; j <= 4; j++) { const a = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 0.05, 0xd2382b, 0.008, 0.005); lab.add(a); profArrows.push([j / 5, a]); }
  let rr = 0.02;
  function build() {
    rr = (1.5 * P.d) / 1000; /* құбыр қимасы 3 есе үлкейтілген */ pipe.scale.set(rr, 1, rr); pipeLiq.scale.set(rr * 0.97, 1, rr * 0.97); liqM.color.setHex(LIQ[P.liq][3]);
    needle.position.set(X0 - 0.03, Y + 0.09, 0); needle.rotation.z = 0.35;
    S.p = [];
  }
  lab.onStep((dt) => {
    const re = Re(), turb = Math.max(0, Math.min(1, (re - 2000) / 2000));
    S.t += dt;
    const vx0 = (0.07 + (0.55 * P.v) / 30) * 1.4 * (1 - turb * 0.3), nNew = Math.max(3, Math.ceil((vx0 * dt) / 0.002)); // бояу жібі үзілмейтіндей тығыздық
    for (let i = 0; i < nNew; i++) S.p.push({ x: (i / nNew) * vx0 * dt, y: 0, z: 0, vy: 0, vz: 0 });
    for (const q of S.p) {
      const r2 = q.y * q.y + q.z * q.z, prof = 1 - r2;
      q.x += (0.07 + (0.55 * P.v) / 30) * dt * (0.4 + prof) * (1 - turb * 0.3);
      if (turb > 0) { q.vy += (Math.random() - 0.5) * turb * 60 * dt; q.vz += (Math.random() - 0.5) * turb * 60 * dt; q.vy *= 0.9; q.vz *= 0.9; q.y += q.vy * dt + Math.sin(q.x * 25 + S.t * 3) * turb * 0.01; q.z += q.vz * dt + Math.cos(q.x * 21 + S.t * 2.6) * turb * 0.01; }
      const r = Math.hypot(q.y, q.z); if (r > 0.95) { q.y *= 0.95 / r; q.z *= 0.95 / r; }
    }
    S.p = S.p.filter((q) => q.x < 1).slice(-MAXP);
  });
  lab.onFrame(() => {
    const re = Re(), lam = re < 2000, s = 0.0024;
    S.p.forEach((q, i) => { dummy.position.set(X0 + q.x * (X1 - X0), Y + q.y * rr * 0.95, q.z * rr * 0.95); dummy.scale.setScalar(s); dummy.updateMatrix(); pm.setMatrixAt(i, dummy.matrix); });
    pm.count = S.p.length; pm.instanceMatrix.needsUpdate = true;
    const u = (y) => (lam ? 1 - y * y : Math.min(1, 1.15 * (1 - Math.abs(y) ** 6)));
    profArrows.forEach(([y, a]) => { a.position.set(X1 - 0.12, Y + y * rr, 0); a.setLength(Math.max(0.01, u(y) * 0.08), 0.008, 0.005); });
    const pts = []; for (let j = -20; j <= 20; j++) pts.push([j / 20, u(j / 20)]); ch.set(0, pts);
    handle.rotation.x = (P.v / 30) * 1.2;
  });
  lab.onReset(() => { S.p = []; });
  lab.view('Құбыр (жақын)', { target: new THREE.Vector3(0.1, Y, 0), r: 0.4, th: 0, ph: 1.5 });
  build(); lab.play();
}
