// Термоядролық синтез: токамак макеті. D + T → ⁴He (3,5 МэВ) + n (14,1 МэВ), барлығы 17,6 МэВ.
// Реакция жиілігі ⟨σv⟩ ∝ T^(−2/3)·exp(−19,94/T^(1/3)) (T — кэВ, Гамов шыңы жуықтауы), 150 млн К-де ≈ 3 реакция/с болатындай нормаланған.
// Бөлшектер саны (70) және қозғалыс жылдамдығы шартты; магнит өрісі зарядталған бөлшектерді ұстайды, нейтрондар (зарядсыз) ұшып шығады.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { fusionRate, K_B_EV } from '../physics.js';

export const meta = {
  title: 'Термоядролық синтез: токамак',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.15, 0), r: 0.9, th: 0.2, ph: 1.0 },
  tip: 'Плазманың температурасын арттыр: қай температурадан бастап синтез жиі жүреді? Магнит өрісін өшіріп көр',
};
const Y = TABLE_Y + 0.15, R0 = 0.2, AM = 0.07, NP = 70, MAXF = 30, MAXN = 30;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'T', label: 'Плазманың температурасы', min: 1, max: 200, step: 1, value: 20, unit: 'млн К', digits: 0 },
    { type: 'check', key: 'B', label: 'Магнит өрісі плазманы ұстап тұр', value: true },
  ], (k) => { if (k === 'B' && P.B) init(); mark(); });
  const S = { p: [], n: 0, fl: [], neu: [], t: 0, lost: 0 };
  const EkeV = () => (1.5 * K_B_EV * P.T * 1e6) / 1000;
  lab.readouts([
    { key: 'E', label: 'Бөлшектің орташа энергиясы 3/2·kT', unit: 'кэВ', digits: 2 },
    { key: 'r', label: 'Реакция жиілігі (модельде)', unit: '1/с', digits: 3 },
    { key: 'n', label: 'Синтез реакциялары (барлығы)', digits: 0 },
    { key: 'W', label: 'Бөлінген энергия 17,6 МэВ · n', unit: 'МэВ', digits: 1 },
    { key: 'st', label: 'Күй' },
  ], () => ({ E: EkeV(), r: fusionRate(P.T) * (S.p.length / NP), n: S.n, W: S.n * 17.6, st: !P.B && S.lost > 5 ? 'Плазма қабырғаға тиіп суыды — синтез тоқтады' : P.T < 50 ? 'Температура жеткіліксіз: Кулон тосқауылы жеңілмейді' : P.T < 100 ? 'Синтез сирек жүреді' : 'Синтез жиі жүреді (ИТЭР деңгейі ~150 млн К)' }));
  lab.charts();
  const chR = lab.chart({ title: 'D–T реакция жиілігінің температураға тәуелділігі (салыстырмалы)', x: { label: 'T, млн К', min: 0, max: 200 }, y: { label: 'реакция/с', min: 0, minSpan: 1 }, series: [{ name: 'теория ⟨σv⟩(T)', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  const chN = lab.chart({ title: 'Реакциялар саны n(t)', x: { label: 't, с', min: 0, minSpan: 10 }, y: { label: 'n', min: 0, minSpan: 5 }, series: [{ name: 'n', color: '#1d7a45', width: 2 }] });
  lab.note('Ядролар оң зарядталған, сондықтан бір-бірін тебеді (Кулон тосқауылы). Жақындап, ядролық күштер әсер ететіндей болуы үшін плазма 100 млн К-нен жоғары қызуы керек. Мұндай ыстық плазманы ешбір қабырға ұстай алмайды — токамакта оны тороид пішінді магнит өрісі ұстайды: зарядталған бөлшектер магнит сызықтары бойымен айналады. Нейтрондардың заряды жоқ, олар өрістен ұшып шығып, қабырғаны қыздырады — осы жылу электр энергиясына айналады.');

  // ---------- токамак ----------
  const tok = new THREE.Group(); tok.position.set(0, Y, 0); lab.add(tok);
  const ch = new THREE.Mesh(new THREE.TorusGeometry(R0, AM + 0.006, 32, 96), new THREE.MeshPhysicalMaterial({ color: 0xc6cdd4, metalness: 0.3, roughness: 0.2, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
  ch.rotation.x = Math.PI / 2; tok.add(ch);
  const plasmaM = new THREE.MeshBasicMaterial({ color: 0xff6ad5, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false });
  const plasma = new THREE.Mesh(new THREE.TorusGeometry(R0, AM * 0.75, 24, 96), plasmaM); plasma.rotation.x = Math.PI / 2; plasma.userData.shadow = false; tok.add(plasma);
  const coilM = lab.MAT.metal('copper');
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, c = new THREE.Mesh(new THREE.TorusGeometry(AM + 0.02, 0.008, 10, 40), coilM); c.position.set(Math.cos(a) * R0, 0, Math.sin(a) * R0); c.rotation.y = -a; tok.add(c); }
  const sol = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 32), coilM); tok.add(sol);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.35, 0.04, 48), lab.MAT.painted(0x2f3a44)); base.position.set(0, TABLE_Y + 0.02, 0); lab.add(base);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4, p = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, Y - TABLE_Y - AM - 0.03, 12), lab.MAT.metal('steel')); p.position.set(Math.cos(a) * R0, (Y - AM - 0.03 + TABLE_Y + 0.04) / 2, Math.sin(a) * R0); lab.add(p); }
  lab.tag(sol, 'Орталық соленоид', new THREE.Vector3(0, 0.15, 0));
  lab.tag(ch, 'Вакуумдық камера (тороид)', new THREE.Vector3(R0, 0.1, 0.1));
  lab.tag(tok.children[2], 'Магнит катушкалары', new THREE.Vector3(0.05, 0.11, 0));
  // бөлшектер
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  const pM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.005, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), NP + 10); pM.frustumCulled = false; tok.add(pM);
  const fM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }), MAXF); fM.frustumCulled = false; fM.count = 0; tok.add(fM);
  const nM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.004, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9aa0a6 }), MAXN); nM.frustumCulled = false; nM.count = 0; tok.add(nM);
  const KC = { d: 0x3b82f6, t: 0x22c55e, he: 0xfacc15 };
  const legend = lab.tag(base, 'көк — дейтерий, жасыл — тритий, сары — гелий, сұр — нейтрон', new THREE.Vector3(0, -0.02, 0.36));
  let sd = 5; const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  function init() { S.p = []; S.n = 0; S.fl = []; S.neu = []; S.t = 0; S.lost = 0; chN.clear(); for (let i = 0; i < NP; i++) S.p.push({ a: rr() * 6.283, r: rr() * 0.8, b: rr() * 6.283, va: rr() - 0.5, vr: rr() - 0.5, k: i % 2 ? 'd' : 't' }); }
  const pos = (a, r, b, v = new THREE.Vector3()) => { const rho = r * AM, RR = R0 + rho * Math.cos(b); return v.set(RR * Math.cos(a), rho * Math.sin(b), RR * Math.sin(a)); };
  lab.onStep((dt) => {
    const sp = Math.sqrt(P.T) * 0.12; S.t += dt;
    for (const q of S.p) {
      q.a += q.va * sp * dt * 2; q.b += sp * dt * 1.5 * (q.k === 'd' ? 1 : -1); q.r += q.vr * sp * dt * 0.6;
      if (q.r > 0.95) { if (P.B) { q.r = 0.95; q.vr = -Math.abs(q.vr); } else q.gone = true; }
      if (q.r < 0.05) { q.r = 0.05; q.vr = Math.abs(q.vr); }
    }
    const before = S.p.length; S.p = S.p.filter((q) => !q.gone); S.lost += before - S.p.length;
    if (Math.random() < fusionRate(P.T) * dt * (S.p.length / NP)) {
      const d = S.p.find((q) => q.k === 'd'), t = S.p.find((q) => q.k === 't');
      if (d && t) {
        S.fl.push({ a: d.a, r: d.r, b: d.b, t: S.t }); const out = pos(d.a, d.r, d.b); S.neu.push({ p: out.clone(), v: new THREE.Vector3(out.x, (Math.random() - 0.5) * 0.2, out.z).normalize().multiplyScalar(0.5) });
        S.n++; d.k = 'he'; t.gone = true; S.p = S.p.filter((q) => !q.gone);
        S.p.push({ a: Math.random() * 6.283, r: Math.random() * 0.8, b: Math.random() * 6.283, va: Math.random() - 0.5, vr: Math.random() - 0.5, k: Math.random() < 0.5 ? 'd' : 't' }); // отын толықтырылады
      }
    }
    S.fl = S.fl.filter((f) => S.t - f.t < 0.5);
    for (const q of S.neu) q.p.addScaledVector(q.v, dt); S.neu = S.neu.filter((q) => q.p.length() < 0.6);
    for (const q of S.p) if (q.k === 'he' && Math.random() < dt * 0.3) q.k = Math.random() < 0.5 ? 'd' : 't'; // гелий («күл») біртіндеп шығарылып, отынмен алмастырылады
    chN.push(0, S.t, S.n);
  });
  const v = new THREE.Vector3();
  lab.onFrame(() => {
    S.p.forEach((q, i) => { dummy.position.copy(pos(q.a, q.r, q.b, v)); dummy.scale.setScalar(q.k === 'he' ? 1.3 : 1); dummy.updateMatrix(); pM.setMatrixAt(i, dummy.matrix); pM.setColorAt(i, col.setHex(KC[q.k])); });
    pM.count = S.p.length; pM.instanceMatrix.needsUpdate = true; if (pM.instanceColor) pM.instanceColor.needsUpdate = true;
    S.fl.forEach((f, i) => { dummy.position.copy(pos(f.a, f.r, f.b, v)); dummy.scale.setScalar(0.4 + (S.t - f.t) * 2.5); dummy.updateMatrix(); fM.setMatrixAt(i, dummy.matrix); }); fM.count = Math.min(MAXF, S.fl.length); fM.instanceMatrix.needsUpdate = true;
    S.neu.forEach((q, i) => { if (i >= MAXN) return; dummy.position.copy(q.p); dummy.scale.setScalar(1); dummy.updateMatrix(); nM.setMatrixAt(i, dummy.matrix); }); nM.count = Math.min(MAXN, S.neu.length); nM.instanceMatrix.needsUpdate = true;
    const h = Math.min(1, P.T / 150); plasmaM.opacity = S.p.length > 10 ? 0.04 + 0.16 * h : 0.01; plasmaM.color.setHSL(0.85 - 0.15 * h, 0.9, 0.55);
  });
  function mark() { chR.set(1, [[P.T, fusionRate(P.T)]]); }
  const th = []; for (let T = 1; T <= 200; T += 1) th.push([T, fusionRate(T)]); chR.set(0, th);
  lab.onReset(init);
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0, Y, 0), r: 0.75, th: 0, ph: 0.15 });
  init(); mark(); lab.play();
}
