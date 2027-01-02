// Біздің Галактика: спираль галактиканың айналуы және айналу қисығы v(r) = √(G·M(<r)/r).
// Масса моделі (2D нұсқадағыдай): экспоненциал диск 6·10¹⁰ M☉ (шкаласы 3 кпк), балдж 1,5·10¹⁰ M☉, NFW қараңғы материя гало 1,2·10¹² M☉ (r_s = 20 кпк).
// Макет: 30 кпк ≈ 0,26 м; айналу анимациясы өте баяулатылған (1 с ≈ 1 млн жылдың шамасы емес — шартты).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { galaxyV, G_KPC } from '../physics.js';

export const meta = {
  title: 'Галактиканың айналуы және қараңғы материя',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.36, -0.08), r: 0.8, th: 0, ph: 1.12 },
  tip: 'Ішкі және сыртқы жұлдыздардың айналуын салыстыр · қараңғы материяны өшірсең, шеткі жұлдыздар баяулайды — бірақ бақылауда олай емес',
};
const Y = TABLE_Y + 0.4, SC = 0.26 / 30, NS = 900;

export default function (lab) {
  const P = lab.controls([
    { type: 'check', key: 'dm', label: 'Қараңғы материя гало', value: true },
    { type: 'range', key: 'r', label: 'Таңдалған жұлдыздың қашықтығы r', min: 1, max: 30, step: 0.5, value: 8, unit: 'кпк', digits: 1 },
  ], () => { curve(); sel(); });
  const S = { t: 0 };
  lab.readouts([
    { key: 'v', label: 'Айналу жылдамдығы (модель)', unit: 'км/с', digits: 0 },
    { key: 'vk', label: 'Тек көрінетін зат бойынша', unit: 'км/с', digits: 0 },
    { key: 'vo', label: 'Бақылау (қараңғы материямен)', unit: 'км/с', digits: 0 },
    { key: 'T', label: 'Айналу периоды 2πr/v', unit: 'млн жыл', digits: 0 },
    { key: 'M', label: 'r ішіндегі масса M = v²r/G', unit: '·10¹⁰ M☉', digits: 1 },
  ], () => { const v = galaxyV(P.r, P.dm), vo = galaxyV(P.r, true); return { v: v.tot, vk: v.vis, vo: vo.tot, T: (2 * Math.PI * P.r * 3.086e16) / v.tot / 3.156e13, M: (v.tot * v.tot * P.r) / G_KPC / 1e10 }; });
  lab.charts();
  const ch = lab.chart({ title: 'Айналу қисығы v(r)', x: { label: 'r, кпк', min: 0, max: 30 }, y: { label: 'v, км/с', min: 0, max: 320 }, series: [{ name: 'тек көрінетін зат', color: '#e0a800', dash: [5, 4], width: 2 }, { name: 'модель', color: '#2f7fd1', width: 2 }, { name: '«бақылау»', color: '#d2382b', width: 0, dots: true }, { name: 'таңдалған жұлдыз', color: '#1b2329', width: 0, dots: true }] });
  lab.note('Кеплер заңы бойынша массаның көбі центрде болса, шеткі жұлдыздар баяу айналуы керек: v ∝ 1/√r (сары үзік сызық). Бірақ бақылауда Галактиканың айналу қисығы шетке дейін дерлік тегіс (~220–240 км/с). Демек, көрінбейтін қосымша масса — қараңғы материя гало — бар. Қызыл нүктелер — «бақылау» ретінде модельдің өзі (нақты өлшеулер емес).');

  // ---------- «ғарыш» қорабы ----------
  // қараңғы сфера-планетарий: галактика кез келген бұрыштан қара аспан аясында көрінеді
  const RS = 0.32, C0 = new THREE.Vector3(0, Y, -0.1);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(RS, 48, 32), new THREE.MeshBasicMaterial({ color: 0x03050b, side: THREE.BackSide })); dome.position.copy(C0); lab.add(dome);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, Y - RS - TABLE_Y, 16), lab.MAT.metal('chrome')); stand.position.set(0, TABLE_Y + (Y - RS - TABLE_Y) / 2, -0.1); lab.add(stand);
  let sd = 21; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const bg = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0012, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), 260); bg.frustumCulled = false;
  const dm = new THREE.Object3D(); for (let i = 0; i < 260; i++) { const u = rnd() * 2 - 1, f = rnd() * Math.PI * 2, k = Math.sqrt(1 - u * u); dm.position.set(C0.x + RS * 0.985 * k * Math.cos(f), C0.y + RS * 0.985 * u, C0.z + RS * 0.985 * k * Math.sin(f)); dm.updateMatrix(); bg.setMatrixAt(i, dm.matrix); } lab.add(bg);
  // жұлдыздар
  const stars = []; for (let i = 0; i < NS; i++) { const arm = i % 2, r = 0.5 + rnd() ** 0.7 * 28, a = arm * Math.PI + Math.log(r) * 1.9 + (rnd() - 0.5) * (0.5 + 3 / r), z = (rnd() - 0.5) * (r < 3 ? 1.6 : 0.5); stars.push({ r, a, z, b: 0.5 + rnd() * 0.5 }); }
  const geo = new THREE.BufferGeometry(), posA = new Float32Array(NS * 3), colA = new Float32Array(NS * 3);
  stars.forEach((s, i) => { const c = s.r < 4 ? [1, 0.86, 0.66] : [0.66, 0.78, 1]; colA.set(c.map((x) => x * s.b), i * 3); });
  geo.setAttribute('position', new THREE.BufferAttribute(posA, 3)); geo.setAttribute('color', new THREE.BufferAttribute(colA, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.004, vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })); pts.frustumCulled = false; pts.position.set(0, Y, -0.1); lab.add(pts);
  const bulge = new THREE.Mesh(new THREE.SphereGeometry(3 * SC, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); bulge.scale.set(1, 0.6, 1); bulge.position.copy(pts.position); lab.add(bulge);
  lab.tag(bulge, 'Балдж (ядро)', new THREE.Vector3(0, 0.03, 0));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(30 * SC, 32, 20), new THREE.MeshBasicMaterial({ color: 0x9a78ff, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.BackSide })); halo.position.copy(pts.position); lab.add(halo);
  const haloW = new THREE.Mesh(new THREE.TorusGeometry(30 * SC, 0.0008, 6, 120), new THREE.MeshBasicMaterial({ color: 0xb59cff, transparent: true, opacity: 0.5 })); haloW.rotation.x = Math.PI / 2; haloW.position.copy(pts.position); lab.add(haloW);
  const haloTag = lab.tag(haloW, 'Қараңғы материя гало (көрінбейді)', new THREE.Vector3(0.2, 0.03, 0.15));
  const sunMark = new THREE.Mesh(new THREE.SphereGeometry(0.006, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff5b4a })); lab.add(sunMark);
  const selOrbit = new THREE.Mesh(new THREE.TorusGeometry(1, 0.0006, 6, 120), new THREE.MeshBasicMaterial({ color: 0xff5b4a, transparent: true, opacity: 0.6 })); selOrbit.rotation.x = Math.PI / 2; selOrbit.position.copy(pts.position); lab.add(selOrbit);
  const sTag = lab.tag(sunMark, '', new THREE.Vector3(0, 0.02, 0));
  // жылдамдықтар кесте ретінде сақталады: кадр сайын 900 жұлдызға v(r) қайта есептелмейді
  const om = new Float32Array(NS); let selA = 0;
  function sel() { selOrbit.scale.setScalar(P.r * SC); const v = galaxyV(P.r, P.dm); ch.set(3, [[P.r, v.tot]]); sTag.set(`${fmt(P.r, 1)} кпк, ${fmt(v.tot, 0)} км/с${Math.abs(P.r - 8.2) < 0.6 ? ' (Күн шамасында)' : ''}`); }
  function curve() {
    const vis = [], tot = [], obs = []; for (let r = 0.3; r <= 30.01; r += 0.3) { const v = galaxyV(r, P.dm); vis.push([r, v.vis]); tot.push([r, v.tot]); } for (let r = 2.4; r <= 30; r += 2.4) obs.push([r, galaxyV(r, true).tot]);
    ch.set(0, vis); ch.set(1, tot); ch.set(2, obs);
    stars.forEach((s, i) => (om[i] = (galaxyV(s.r, P.dm).tot / s.r) * 0.02));
    halo.visible = haloW.visible = P.dm; haloTag.hidden = !P.dm;
  }
  lab.onStep((dt) => { S.t += dt; stars.forEach((s, i) => (s.a += om[i] * dt)); selA += (galaxyV(P.r, P.dm).tot / P.r) * 0.02 * dt; });
  lab.onFrame(() => {
    stars.forEach((s, i) => { posA[i * 3] = Math.cos(s.a) * s.r * SC; posA[i * 3 + 1] = s.z * SC; posA[i * 3 + 2] = Math.sin(s.a) * s.r * SC; });
    geo.attributes.position.needsUpdate = true;
    sunMark.position.set(Math.cos(selA) * P.r * SC, Y, -0.1 + Math.sin(selA) * P.r * SC);
  });
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0, Y, -0.1), r: 0.6, th: 0, ph: 0.02 });
  lab.view('Қырынан', { target: new THREE.Vector3(0, Y, -0.1), r: 0.6, th: 0, ph: Math.PI / 2 });
  curve(); sel(); lab.play();
}
