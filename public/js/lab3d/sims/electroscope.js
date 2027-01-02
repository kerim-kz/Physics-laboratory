// Денелердің электрленуі және электроскоп. Таяқшаны үйкеп зарядта, электроскопқа жақындат (индукция) немесе тигіз (заряд беру).
// Жапырақшалардың ажырау бұрышы зарядқа тәуелді. Зарядтар шартты бірлікпен; модель 2D нұсқамен бірдей: үйкегенде +3 бірлік (ең көбі 10),
// тигізгенде таяқша зарядының 40 %-ы өтеді, индукция ∝ q·(1 − d/30 см)·0,6, бұрыш = 14°·q (ең көбі 80°).
import { THREE, TABLE_Y, fmt } from '../engine.js';

export const meta = {
  title: 'Денелердің электрленуі және электроскоп',
  view: { target: new THREE.Vector3(0.05, TABLE_Y + 0.2, 0), r: 0.75, th: 0.15, ph: 1.35 },
  tip: 'Таяқшаны үйкеп, электроскоптың шарына жақындат (жүгірткімен немесе таяқшаны сүйреп), сосын тигіз · қолмен ұстау — жерге қосу',
};
const Y = TABLE_Y, BY = Y + 0.34, RODS = { ebonite: ['Эбонит таяқша + жүн', -1, 0x2a2a2a], glass: ['Шыны таяқша + жібек', 1, 0xd8eef7] };

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'rod', label: 'Таяқша', value: 'ebonite', options: Object.keys(RODS).map((k) => [k, RODS[k][0]]) },
    { type: 'range', key: 'd', label: 'Таяқшадан шарға дейінгі қашықтық', min: 0, max: 30, step: 1, value: 25, unit: 'см', digits: 0 },
    { type: 'button', key: 'rub', label: 'Таяқшаны үйкеу' },
    { type: 'button', key: 'touch', label: 'Шарға тигізу' },
    { type: 'button', key: 'gnd', label: 'Электроскопты қолмен ұстау (жерге қосу)' },
  ], (k) => {
    const s = RODS[P.rod][1];
    if (k === 'rod') { S.q = 0; buildRod(); }
    if (k === 'rub') { S.q = Math.min(10, S.q + 3); S.rubT = 0.8; }
    if (k === 'touch') { const t = S.q * 0.4; S.e += s * t; S.q -= t; lab.setP('d', 0); }
    if (k === 'gnd') { S.e = 0; S.gT = 0.8; }
  });
  const S = { q: 0, e: 0, rubT: 0, gT: 0, ang: 0 };
  const induced = () => S.q * Math.max(0, 1 - P.d / 30) * 0.6;
  const angle = (q) => Math.min(80, q * 14);
  const name = (v) => (Math.abs(v) < 0.05 ? 'зарядталмаған' : (v > 0 ? 'оң (+) ' : 'теріс (−) ') + fmt(Math.abs(v), 1) + ' шартты бірлік');
  lab.readouts([
    { key: 'rq', label: 'Таяқшаның заряды' },
    { key: 'eq', label: 'Электроскоптың заряды' },
    { key: 'ang', label: 'Жапырақшалардың ажырау бұрышы', unit: '°', digits: 0 },
  ], () => ({ rq: name(RODS[P.rod][1] * S.q), eq: name(S.e), ang: angle(Math.abs(S.e) + induced()) }));
  lab.note('Үйкелгенде электрондар бір денеден екіншісіне ауысады: эбонит жүннен электрон алып теріс, шыны жібекке электрон беріп оң зарядталады. Зарядталған таяқшаны жақындатқанда электроскоптағы зарядтар қайта таралады (электростатикалық индукция): шарға таяқшаға қарама-қарсы, жапырақшаларға аттас заряд жиналады — олар тебіледі. Таяқшаны алыстатсаң, жапырақшалар қайта түседі. Тигізгенде заряд электроскопқа өтеді, жерге қосқанда кетеді.');

  // ---------- электроскоп ----------
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 40), lab.MAT.wood({ tone: [120, 84, 50] })); base.position.set(0, Y + 0.01, 0); lab.add(base);
  const caseG = new THREE.Group(); caseG.position.set(0, Y + 0.02, 0); lab.add(caseG);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.008, 12, 48), lab.MAT.metal('brass')); ring.rotation.x = 0; ring.position.y = 0.16; caseG.add(ring);
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xe8f2f3, transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 48, 1, true), lab.MAT.metal('brass')); body.rotation.x = Math.PI / 2; body.position.y = 0.16; caseG.add(body);
  for (const z of [-0.015, 0.015]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.086, 48), glassM); w.position.set(0, 0.16, z); w.userData.shadow = false; caseG.add(w); }
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.07, 20), lab.MAT.metal('brass')); leg.position.y = 0.035; caseG.add(leg);
  const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 20), lab.MAT.plastic(0xf2efe6)); ins.position.y = 0.26; caseG.add(ins);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.16, 12), lab.MAT.metal('steel')); stem.position.y = 0.22; caseG.add(stem);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.018, 32, 20), lab.MAT.metal('steel')); ball.position.y = BY - Y - 0.02; caseG.add(ball);
  const leafM = new THREE.MeshStandardMaterial({ color: 0xd8b64a, metalness: 0.9, roughness: 0.35, side: THREE.DoubleSide });
  const leaves = [-1, 1].map((s) => { const piv = new THREE.Group(); piv.position.set(0, 0.16, 0); caseG.add(piv); const l = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.055), leafM); l.position.y = -0.0275; piv.add(l); piv.userData.s = s; return piv; });
  lab.tag(ball, 'Электроскоп', new THREE.Vector3(0, 0.04, 0));
  // зарядтар
  const mk = (col) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.003, 10, 8), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.4 }), 40); m.frustumCulled = false; m.count = 0; lab.add(m); return m; };
  const topP = mk(0xd2382b), topM = mk(0x1f5fd1), leafP = mk(0xd2382b), leafN = mk(0x1f5fd1), rodC = mk(0xd2382b), rodN = mk(0x1f5fd1);
  const dummy = new THREE.Object3D();
  const put = (m, pts) => { pts.forEach((p, i) => { dummy.position.copy(p); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); m.count = pts.length; m.instanceMatrix.needsUpdate = true; };
  // ---------- таяқша ----------
  const rod = new THREE.Group(); lab.add(rod);
  const rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.26, 24)); rodMesh.rotation.z = Math.PI / 2; rodMesh.position.x = 0.13; rod.add(rodMesh);
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.03)); cloth.position.x = 0.24; rod.add(cloth);
  const glassRod = new THREE.MeshPhysicalMaterial({ color: RODS.glass[2], transparent: true, opacity: 0.6, roughness: 0.05 }), eboRod = new THREE.MeshStandardMaterial({ color: RODS.ebonite[2], roughness: 0.25, metalness: 0.1 });
  const silk = lab.MAT.painted(0xf1ecf8, 1), wool = lab.MAT.painted(0x9c7c58, 1);
  function buildRod() { rodMesh.material = P.rod === 'glass' ? glassRod : eboRod; cloth.material = P.rod === 'glass' ? silk : wool; }
  lab.draggable(rodMesh, { normal: new THREE.Vector3(0, 0, 1), onDrag: (p) => lab.setP('d', Math.round(Math.max(0, Math.min(30, (p.x - 0.148) * 100)))) });
  const rodTag = lab.tag(rod, '', new THREE.Vector3(0.13, 0.03, 0));
  buildRod();
  lab.onFrame((dt, t) => {
    const ind = induced(), target = (angle(Math.abs(S.e) + ind) * Math.PI) / 180;
    S.ang += (target - S.ang) * Math.min(1, dt * 5);
    leaves.forEach((p) => { p.rotation.z = (p.userData.s * S.ang) / 2; });
    rod.position.set(0.018 + P.d / 100, BY, 0);
    cloth.visible = S.rubT > 0; if (S.rubT > 0) { S.rubT -= dt; cloth.position.x = 0.13 + 0.08 * Math.sin(t * 18); }
    if (S.gT > 0) S.gT -= dt;
    const s = RODS[P.rod][1];
    rodTag.set(`${RODS[P.rod][0].split(' + ')[0]}: ${name(s * S.q)}`);
    // таяқшадағы зарядтар
    const nq = Math.round(S.q * 2), rp = [];
    for (let i = 0; i < nq; i++) rp.push(new THREE.Vector3(rod.position.x + 0.02 + i * 0.011, BY + 0.011 * (i % 2 ? 1 : -1), 0.004));
    put(s > 0 ? rodC : rodN, rp); put(s > 0 ? rodN : rodC, []);
    // электроскоптағы зарядтар: меншікті заряд (S.e) біркелкі + индукциялық бөліну (шар ↔ жапырақшалар)
    const ne = Math.round(Math.abs(S.e) * 2), ni = Math.round(ind * 2), se = Math.sign(S.e), top = [[], []], low = [[], []];
    const addTop = (sg) => { const a = top[sg > 0 ? 0 : 1], k = a.length; a.push(new THREE.Vector3(0.019 * Math.cos(k * 1.3), BY - 0.02 + 0.019 * Math.sin(k * 1.3) * 0.8, 0.012)); };
    const addLow = (sg) => { const a = low[sg > 0 ? 0 : 1], k = a.length, sd = k % 2 ? 1 : -1, u = 0.012 + (Math.floor(k / 2) % 4) * 0.011; const ang = (sd * S.ang) / 2; a.push(new THREE.Vector3(Math.sin(ang) * u, Y + 0.18 - Math.cos(ang) * u, 0.004)); };
    for (let i = 0; i < ne; i++) (i % 2 ? addTop : addLow)(se);
    for (let i = 0; i < ni; i++) { addTop(-s); addLow(s); }
    put(topP, top[0]); put(topM, top[1]); put(leafP, low[0]); put(leafN, low[1]);
  });
  lab.view('Жапырақшалар', { target: new THREE.Vector3(0, Y + 0.17, 0), r: 0.3, th: 0, ph: 1.5 });
}
