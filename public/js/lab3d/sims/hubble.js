// Әлемнің кеңеюі: «мейізді нан» моделі. Галактикалар кеңістікпен бірге «тартылады»: кез келген галактикадан қарағанда
// басқалары қашықтыққа пропорционал жылдамдықпен алыстайды — Хаббл заңы v = H·r. Қай галактика бақылаушы болса да, сурет бірдей (центр жоқ).
// Модель: 40 галактика, бастапқы ара қашықтықтар ~100 Мпк; масштаб факторы a(t) шартты жылдамдықпен өседі (2,2-ден кейін қайта басталады).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { hubble } from '../physics.js';

export const meta = {
  title: 'Әлемнің кеңеюі: Хаббл заңы',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.42, -0.1), r: 1.0, th: 0.3, ph: 1.3 },
  tip: 'Кез келген галактиканы басып, бақылаушы етіп таңда: одан қараса да басқалары қашықтыққа пропорционал жылдамдықпен алыстайды',
};
const C0 = new THREE.Vector3(0, TABLE_Y + 0.42, -0.1), RS = 0.42, K = 0.12, MPC = 100; // 1 шартты бірлік = 100 Мпк (a = 1)

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'H', label: 'Хаббл тұрақтысы H', min: 50, max: 100, step: 1, value: 70, unit: 'км/(с·Мпк)', digits: 0 },
    { type: 'check', key: 'grid', label: 'Кеңістік торы', value: true },
    { type: 'button', key: 'again', label: 'Кеңеюді басынан бастау (a = 1)' },
  ], (k) => { if (k === 'again') S.a = 1; });
  const S = { a: 1, obs: 0 };
  let sd = 17; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const G = []; for (let i = 0; i < 40; i++) G.push(new THREE.Vector3((rnd() - 0.5) * 2, (rnd() - 0.5) * 1.2, (rnd() - 0.5) * 1.2));
  G[0].set(0, 0, 0);
  const rel = () => { const o = G[S.obs]; return G.map((g, i) => ({ i, r: g.distanceTo(o) * S.a * MPC })).filter((q) => q.i !== S.obs); };
  lab.readouts([
    { key: 'age', label: 'Хаббл уақыты t ≈ 1/H (Әлемнің жасының бағасы)', unit: 'млрд жыл', digits: 1 },
    { key: 'a', label: 'Масштаб факторы a(t)', digits: 2 },
    { key: 'obs', label: 'Бақылаушы галактика' },
    { key: 'far', label: 'Ең алыс галактикаға дейін r', unit: 'Мпк', digits: 0 },
    { key: 'v', label: 'Оның алыстау жылдамдығы v = H·r', unit: 'км/с', digits: 0 },
    { key: 'z', label: 'Қызыл ығысу z ≈ v/c', digits: 3 },
  ], () => { const q = rel().sort((x, y) => y.r - x.r)[0], h = hubble(P.H, q.r); return { age: h.tH, a: S.a, obs: `№ ${S.obs + 1}`, far: q.r, v: h.v, z: h.z }; });
  lab.charts();
  const ch = lab.chart({ title: 'Хаббл диаграммасы: v = H·r', x: { label: 'r, Мпк', min: 0, max: 400 }, y: { label: 'v, км/с', min: 0, max: 40000 }, series: [{ name: 'v = H·r', color: '#7a3fb0', width: 2 }, { name: 'галактикалар', color: '#d2382b', width: 0, dots: true }] });
  lab.note('1929 жылы Э. Хаббл алыс галактикалардың спектріндегі сызықтар қызыл жаққа ығысқанын, ығысу қашықтыққа пропорционал екенін анықтады: v = H·r. Бұл — Әлемнің кеңеюінің дәлелі. Кеңеюдің центрі жоқ: қай галактикадан қарасаң да, басқалары сол заңмен алыстайды (бақылаушыны ауыстырып көр). t ≈ 1/H — Әлемнің жасының бағасы: H = 70 км/(с·Мпк) болғанда ≈ 14 млрд жыл. Қазіргі өлшеулер: H ≈ 67–73 км/(с·Мпк). Модельде a(t) өсу қарқыны шартты; z ≈ v/c тек z ≪ 1 үшін дұрыс.');

  // ---------- сфера-диорама ----------
  const dome = I.spaceDome({ R: RS, center: C0, stars: 350, seed: 9 }); lab.add(dome.group);
  const tex = lab.MAT.drawTexture(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(0.18, 'rgba(255,225,170,0.9)'); g.addColorStop(0.5, 'rgba(160,170,255,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(200,210,255,0.45)'; c.lineWidth = 3; for (let arm = 0; arm < 2; arm++) { c.beginPath(); for (let t = 0; t < 3.2; t += 0.05) { const r = 6 + t * 15, a = t + arm * Math.PI; c.lineTo(w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a) * 0.55); } c.stroke(); } }).tex;
  const gal = G.map((g, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: new THREE.Color().setHSL(0.08 + rnd() * 0.55, 0.4, 0.75), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.material.rotation = rnd() * 6.28; const s = 0.022 + rnd() * 0.014; m.scale.set(s, s, 1); m.userData.s = s; lab.add(m); return m; });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.018, 0.022, 32), new THREE.MeshBasicMaterial({ color: 0x38d96b, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthTest: false })); lab.add(ring);
  const oT = lab.tag(ring, 'Бақылаушы', new THREE.Vector3(0, 0.035, 0));
  const vel = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9 })); vel.frustumCulled = false; lab.add(vel);
  const vPos = new Float32Array(39 * 2 * 3), vCol = new Float32Array(39 * 2 * 3); vel.geometry.setAttribute('position', new THREE.BufferAttribute(vPos, 3)); vel.geometry.setAttribute('color', new THREE.BufferAttribute(vCol, 3));
  // кеңістік торы (xz жазықтығы, y = ±0,6 деңгейде емес, центрде) — бірге созылады
  const gridL = []; for (let k = -1; k <= 1.0001; k += 0.25) { gridL.push([-1, 0, k * 0.6], [1, 0, k * 0.6]); } for (let k = -1; k <= 1.0001; k += 0.25) gridL.push([k, 0, -0.6], [k, 0, 0.6]);
  const grid = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x4a6a9a, transparent: true, opacity: 0.45 })); grid.frustumCulled = false; lab.add(grid);
  const gPos = new Float32Array(gridL.length * 3); grid.geometry.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  // галактиканы таңдау (басу)
  const pickGroup = new THREE.Group(); gal.forEach((m) => pickGroup.add(m)); lab.add(pickGroup);
  lab.draggable(pickGroup, { onStart(p) { let b = 0, bd = 1e9; gal.forEach((m, i) => { const d = m.position.distanceTo(p); if (d < bd) { bd = d; b = i; } }); S.obs = b; }, onDrag() {} });
  const world = (g, out) => out.copy(g).sub(G[S.obs]).multiplyScalar(S.a * K).add(C0); // бақылаушы центрде
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  lab.onStep((dt) => { S.a *= 1 + (dt * P.H * 0.06) / 70; if (S.a > 2.2) S.a = 1; });
  lab.onFrame(() => {
    gal.forEach((m, i) => { world(G[i], m.position); m.visible = m.position.distanceTo(C0) < RS * 0.93; m.scale.setScalar(m.userData.s); m.scale.z = 1; });
    ring.position.copy(gal[S.obs].position); ring.quaternion.copy(lab.camera.quaternion);
    let j = 0; const vmax = P.H * 2.2 * 2.3 * MPC, pts = [];
    G.forEach((g, i) => {
      if (i === S.obs) return; world(g, tmp); const d = tmp.clone().sub(C0), r = g.distanceTo(G[S.obs]) * S.a * MPC, v = P.H * r, on = tmp.distanceTo(C0) < RS * 0.93;
      tmp2.copy(tmp).addScaledVector(d.normalize(), on ? 0.02 + (0.09 * v) / vmax : 0);
      vPos.set([tmp.x, tmp.y, tmp.z, tmp2.x, tmp2.y, tmp2.z], j * 6); const red = Math.min(1, v / 25000); vCol.set([1, 0.75 - 0.5 * red, 0.6 - 0.5 * red, 1, 0.35 - 0.3 * red, 0.25 - 0.2 * red], j * 6); j++;
      if (r <= 400) pts.push([r, v]);
    });
    vel.geometry.attributes.position.needsUpdate = vel.geometry.attributes.color.needsUpdate = true;
    gridL.forEach((q, i) => { tmp.set(q[0], q[1], q[2]).sub(G[S.obs]).multiplyScalar(S.a * K).add(C0); gPos.set([tmp.x, tmp.y, tmp.z], i * 3); }); grid.geometry.attributes.position.needsUpdate = true; grid.visible = P.grid;
    ch.set(0, [[0, 0], [400, 400 * P.H]]); ch.set(1, pts);
  });
  lab.onReset(() => { S.a = 1; });
  lab.view('Жоғарыдан', { target: C0, r: 0.9, th: 0, ph: 0.05 });
  lab.play();
}
