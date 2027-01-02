// Радиоактивті ыдырау: әр ядро dt уақытта p = 1 − 2^(−dt/T) ықтималдықпен ыдырайды (кездейсоқ процесс).
// Үлгі — қорғасын табақшадағы ядролар моделі (бір шар — бір ядро); Гейгер санағышы соңғы секундтағы ыдыраулар санын көрсетеді.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { decayP, decayN } from '../physics.js';

export const meta = {
  title: 'Радиоактивті ыдырау заңы',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.05, 0), r: 0.7, th: 0.15, ph: 0.9 },
  tip: '«Бастау» бас: әр жартылай ыдырау периоды T сайын ыдырамаған ядролар саны қалай өзгереді?',
};
const Y = TABLE_Y, GW = 0.26;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'N0', label: 'Бастапқы ядролар саны N₀', value: '400', options: [['100', '100'], ['400', '400'], ['1600', '1600'], ['2500', '2500']] },
    { type: 'range', key: 'T', label: 'Жартылай ыдырау периоды T', min: 1, max: 8, step: 0.5, value: 3, unit: 'с', digits: 1 },
  ], () => { lab.pause(); init(); });
  const S = { t: 0, alive: null, N: 0, fresh: [], clicks: [], done: false, flashes: [] };
  lab.readouts([
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 1 },
    { key: 'tt', label: 't / T', digits: 2 },
    { key: 'N', label: 'Ыдырамаған ядролар N', digits: 0 },
    { key: 'Nt', label: 'Заң бойынша N₀·2^(−t/T)', digits: 0 },
    { key: 'pct', label: 'N / N₀', unit: '%', digits: 1 },
    { key: 'A', label: 'Активтілік (соңғы 1 с ішінде)', unit: 'ыдырау/с', digits: 0 },
  ], () => ({ t: S.t, tt: S.t / P.T, N: S.N, Nt: decayN(+P.N0, S.t, P.T), pct: (S.N / +P.N0) * 100, A: S.clicks.length }));
  lab.charts();
  const ch = lab.chart({ title: 'Ыдырамаған ядролар саны N(t)', x: { label: 't, с', min: 0, max: 18 }, y: { label: 'N', min: 0 }, series: [{ name: 'Тәжірибе', color: '#1f8fb8', width: 2.5 }, { name: 'Заң N₀·2^(−t/T)', color: '#8a94a0', dash: [6, 4], width: 1.5 }] });
  lab.note('Қай ядроның қашан ыдырайтынын алдын ала айту мүмкін емес — бұл кездейсоқ оқиға. Бірақ ядролар көп болса, олардың жартысы T уақытта ыдырайды: N = N₀·2^(−t/T). Ядролар аз болса (N₀ = 100), нүктелер заң қисығынан едәуір ауытқиды — статистикалық заңдылық көп бөлшекке ғана дәл орындалады.');

  // ---------- қорғасын табақша ----------
  const lead = lab.MAT.painted(0x6b7177, 0.55);
  const dish = new THREE.Mesh(new THREE.BoxGeometry(GW + 0.04, 0.016, GW + 0.04), lead); dish.position.set(0, Y + 0.008, 0); lab.add(dish);
  for (const [x, z, w, d] of [[0, (GW + 0.04) / 2, GW + 0.05, 0.01], [0, -(GW + 0.04) / 2, GW + 0.05, 0.01], [(GW + 0.04) / 2, 0, 0.01, GW + 0.04], [-(GW + 0.04) / 2, 0, 0.01, GW + 0.04]]) { const w2 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.026, d), lead); w2.position.set(x, Y + 0.013, z); lab.add(w2); }
  lab.tag(dish, 'Радиоактивті үлгі: жасыл — ыдырамаған, сұр — ыдыраған ядролар', new THREE.Vector3(0, 0.03, -GW / 2 - 0.03));
  const MAXN = 2500, dummy = new THREE.Object3D();
  const nuc = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.05 }), MAXN); lab.add(nuc);
  const cA = new THREE.Color(0x7bd040), cD = new THREE.Color(0x70777e);
  const flash = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff6b0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), 300); flash.frustumCulled = false; lab.add(flash);
  // ---------- Гейгер санағышы ----------
  const gc = new THREE.Group(); gc.position.set(0.26, Y, 0.02); gc.rotation.y = -0.5; lab.add(gc);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.08), lab.MAT.plastic(0xe7b92f, 0.45)); box.position.y = 0.025; gc.add(box);
  const disp = lab.MAT.drawTexture(320, 112, (c, w, h, n = 0, on = false) => { c.fillStyle = on ? '#e9f7c0' : '#b8d0a0'; c.fillRect(0, 0, w, h); c.font = '700 60px "IBM Plex Mono", monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = '#1b2a10'; c.fillText(`${n} /с`, w - 14, h / 2 + 4); });
  const dm = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.028), new THREE.MeshBasicMaterial({ map: disp.tex })); dm.rotation.x = -Math.PI / 2; dm.position.y = 0.0506; gc.add(dm);
  const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 24), lab.MAT.metal('aluminum')); probe.rotation.z = Math.PI / 2; probe.position.set(-0.13, 0.09, -0.02); gc.add(probe);
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.011, 24), lab.MAT.painted(0x2b2f33, 0.6)); win.rotation.y = -Math.PI / 2; win.position.set(-0.196, 0.09, -0.02); gc.add(win);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 12), lab.MAT.metal('steel')); post.position.set(-0.08, 0.045, -0.02); gc.add(post);
  lab.tag(box, 'Гейгер санағышы', new THREE.Vector3(0, 0.05, 0));
  let side = 20, cell = GW / 20, pos = [];
  function layout() {
    const n = +P.N0; side = Math.round(Math.sqrt(n)); cell = GW / side; pos = [];
    let s = n * 7 + 1; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const rad = Math.max(0.0018, cell * 0.38);
    for (let i = 0; i < n; i++) { const p = new THREE.Vector3(-GW / 2 + ((i % side) + 0.5) * cell + (r() - 0.5) * cell * 0.25, Y + 0.016 + rad, -GW / 2 + (Math.floor(i / side) + 0.5) * cell + (r() - 0.5) * cell * 0.25); pos.push(p); dummy.position.copy(p); dummy.scale.setScalar(rad); dummy.updateMatrix(); nuc.setMatrixAt(i, dummy.matrix); nuc.setColorAt(i, cA); }
    nuc.count = n; nuc.instanceMatrix.needsUpdate = true; nuc.instanceColor.needsUpdate = true;
  }
  lab.onStep((dt) => {
    if (S.done) init();
    const p = decayP(dt, P.T);
    for (let i = 0; i < S.alive.length; i++) if (S.alive[i] && Math.random() < p) { S.alive[i] = 0; S.N--; nuc.setColorAt(i, cD); S.flashes.push({ i, a: 1 }); S.clicks.push(S.t); }
    nuc.instanceColor.needsUpdate = true;
    S.t += dt; S.clicks = S.clicks.filter((c) => c > S.t - 1);
    ch.push(0, S.t, S.N);
    if (S.N === 0 || S.t >= 6 * P.T) { S.done = true; lab.pause(); }
  });
  lab.onFrame((dt) => {
    S.flashes.forEach((f) => { f.a -= dt * 2.5; }); S.flashes = S.flashes.filter((f) => f.a > 0).slice(-300);
    S.flashes.forEach((f, k) => { dummy.position.copy(pos[f.i]); dummy.scale.setScalar(cell * 0.6 * f.a); dummy.updateMatrix(); flash.setMatrixAt(k, dummy.matrix); });
    flash.count = S.flashes.length; flash.instanceMatrix.needsUpdate = true;
    disp.redraw(S.clicks.length, S.flashes.some((f) => f.a > 0.8));
  });
  function init() {
    const n = +P.N0; S.t = 0; S.alive = new Uint8Array(n).fill(1); S.N = n; S.flashes = []; S.clicks = []; S.done = false;
    layout(); ch.clear(); ch.config({ x: { label: 't, с', min: 0, max: 6 * P.T }, y: { label: 'N', min: 0, max: n * 1.05 } });
    const th = []; for (let t = 0; t <= 6 * P.T + 1e-9; t += P.T / 20) th.push([t, decayN(n, t, P.T)]); ch.set(1, th); ch.push(0, 0, n);
  }
  lab.onReset(init);
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0, Y, 0), r: 0.5, th: 0, ph: 0.05 });
  init();
}
