// Молекулалардың жылдамдықтар бойынша таралуы (Максвелл). Ыдыстағы N серпімді шар-молекула бір-бірімен және қабырғалармен
// серпімді соқтығысады (physics.js: gasCollide). Бастапқыда барлығының жылдамдығы бірдей болса да, соқтығыстар нәтижесінде
// таралу өздігінен Максвелл таралуына f(v) = 4π(M/2πRT)^{3/2} v² e^{−Mv²/2RT} келеді. Экрандағы жылдамдық нақтыдан
// K есе баяу (K бекітілген: азот, 300 К → v_кв ≈ 0,25 м/с экранда), гистограмма нақты жылдамдықпен салынады.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { gasCollide, maxwellF, maxwellSpeeds } from '../physics.js';

export const meta = {
  title: 'Молекулалардың жылдамдықтар бойынша таралуы (Максвелл)',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.2, 0), r: 0.95, th: 0.3, ph: 1.2 },
  tip: '«Бірдей жылдамдық» күйінен баста: соқтығыстар таралуды Максвелл қисығына қалай келтіреді? · температураны өзгертіп, шыңның жылжуын бақыла',
};
const GAS = { he: ['Гелий (M = 4 г/моль)', 0.004], n2: ['Азот (M = 28 г/моль)', 0.028], co2: ['Көмірқышқыл газы (M = 44 г/моль)', 0.044] };
const HB = 0.14, R = 0.0055, N = 260, K = 0.25 / 516.8, NB = 32, Y0 = TABLE_Y + 0.06 + HB;
const kB = 1.380649e-23;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'T', label: 'Температура T', min: 100, max: 1000, step: 50, value: 300, unit: 'К', digits: 0 },
    { type: 'select', key: 'gas', label: 'Газ', value: 'n2', options: Object.keys(GAS).map((k) => [k, GAS[k][0]]) },
    { type: 'select', key: 'start', label: 'Бастапқы күй', value: 'same', options: [['same', 'Барлық молекула жылдамдығы бірдей'], ['mx', 'Тепе-теңдік (Максвелл)']] },
  ], changed);
  const S = { hist: new Array(NB).fill(0), T: 300, t: 0 };
  const sp = () => maxwellSpeeds(P.T, GAS[P.gas][1]), vmax = () => 3.2 * sp().vp;
  lab.readouts([
    { key: 'vp', label: 'Ең ықтимал жылдамдық √(2RT/M)', unit: 'м/с', digits: 0 },
    { key: 'vav', label: 'Орташа жылдамдық √(8RT/πM)', unit: 'м/с', digits: 0 },
    { key: 'vrms', label: 'Орташа квадраттық √(3RT/M)', unit: 'м/с', digits: 0 },
    { key: 'vm', label: 'Модельдегі орташа квадраттық', unit: 'м/с', digits: 0 },
    { key: 'E', label: 'Орташа кинетикалық энергия 3kT/2', unit: '·10⁻²¹ Дж', digits: 2 },
    { key: 't', label: 'Уақыт (модельде)', unit: 'с', digits: 1 },
  ], () => { const s = sp(); let v2 = 0; mol.forEach((m) => (v2 += m.v.lengthSq())); return { ...s, vm: Math.sqrt(v2 / mol.length) / K, E: 1.5 * kB * P.T * 1e21, t: S.t }; });
  lab.charts();
  const ch = lab.chart({ title: 'Жылдамдықтар бойынша таралу: модель (гистограмма) және Максвелл теориясы', x: { label: 'v, м/с', min: 0 }, y: { label: 'f(v), 10⁻³ с/м', min: 0, minSpan: 1 }, series: [{ name: 'модель', color: '#d2382b', width: 2 }, { name: 'Максвелл f(v)', color: '#1f5fd1', width: 2, dash: [6, 4] }, { name: 'v_ы, ⟨v⟩, v_кв', color: '#8a94a0', width: 1 }] });
  lab.note('Газ молекулаларының жылдамдықтары әртүрлі: көбі орташа жылдамдыққа жақын, өте баяу және өте жылдамдары аз. Бұл таралуды Дж. Максвелл (1860) теориялық түрде тапқан, ал О. Штерн тәжірибесі (1920) растаған. Модельде молекулалар тек серпімді соқтығысады — бастапқыда бәрінің жылдамдығы бірдей болса да, бірнеше соқтығыстан кейін таралу Максвелл қисығына келеді (хаос → статистикалық заңдылық). Температура артқанда қисық оңға жылжып, жайылады; ауыр газдың молекулалары баяуырақ.');

  // ---------- ыдыс, қыздырғыш, термометр ----------
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2 * HB + 0.01, 2 * HB + 0.01, 2 * HB + 0.01), lab.MAT.glass(0.2)); glass.position.set(0, Y0, 0); lab.add(glass);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: 0x9fb4c4 })); edges.position.copy(glass.position); lab.add(edges);
  const heater = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.34), lab.MAT.painted(0x3a4249, 0.5)); heater.position.set(0, TABLE_Y + 0.025, 0); lab.add(heater);
  const coil = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.004, 0.3), new THREE.MeshStandardMaterial({ color: 0x552211, emissive: 0xff5a1a, emissiveIntensity: 0.3 })); coil.position.set(0, TABLE_Y + 0.052, 0); lab.add(coil);
  lab.tag(heater, 'Термостат (температураны тұрақты ұстайды)', new THREE.Vector3(0, -0.01, 0.22));
  const th = I.thermometer({ L: 0.3, min: 0, max: 1000 }); th.group.position.set(0.22, TABLE_Y + 0.05, 0.05); lab.add(th.group);
  const thT = lab.tag(th.group, '', new THREE.Vector3(0, 0.34, 0));
  lab.tag(glass, 'түс: көк — баяу, қызыл — жылдам', new THREE.Vector3(0, HB + 0.04, 0));

  // ---------- молекулалар ----------
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(R, 12, 8), new THREE.MeshStandardMaterial({ roughness: 0.4 }), N); mesh.frustumCulled = false; lab.add(mesh);
  let mol = [];
  function gauss() { return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); }
  function init() {
    S.t = 0; S.hist.fill(0); S.T = P.T;
    const s = sp(), sig = Math.sqrt((8.314 * P.T) / GAS[P.gas][1]) * K; mol = [];
    const n = Math.ceil(Math.cbrt(N)), d = (2 * (HB - R)) / n;
    for (let i = 0; i < N; i++) {
      const x = new THREE.Vector3(-HB + R + d * (0.5 + (i % n)), -HB + R + d * (0.5 + (Math.floor(i / n) % n)), -HB + R + d * (0.5 + Math.floor(i / (n * n))));
      let v;
      if (P.start === 'same') { v = new THREE.Vector3(gauss(), gauss(), gauss()).normalize().multiplyScalar(s.vrms * K); }
      else v = new THREE.Vector3(gauss() * sig, gauss() * sig, gauss() * sig);
      mol.push({ x, v });
    }
  }
  function changed(k) {
    if (k === 'T') { const f = Math.sqrt(P.T / S.T); mol.forEach((m) => m.v.multiplyScalar(f)); S.T = P.T; S.hist.fill(0); }
    else init();
    theory();
  }
  function theory() {
    const vm = vmax(), M = GAS[P.gas][1], a = [];
    ch.config({ x: { label: 'v, м/с', min: 0, max: vm } });
    for (let i = 0; i <= 120; i++) { const v = (vm * i) / 120; a.push([v, maxwellF(v, P.T, M) * 1e3]); }
    ch.set(1, a);
    const s = sp(), top = (maxwellF(s.vp, P.T, M) * 1e3) * 1.05, l = [];
    for (const v of [s.vp, s.vav, s.vrms]) l.push([v, 0], [v, top], [v, NaN]);
    ch.set(2, l);
    th.set(P.T); thT.set(`T = ${P.T} К`);
    coil.material.emissiveIntensity = 0.15 + (0.85 * (P.T - 100)) / 900;
  }
  let acc = 0;
  lab.onStep((dt) => {
    S.t += dt;
    let vmx = 0; for (const m of mol) vmx = Math.max(vmx, m.v.length());
    const n = Math.min(12, Math.max(1, Math.ceil((vmx * dt) / R))), h = dt / n;
    for (let k = 0; k < n; k++) gasCollide(mol, h, R, [HB, HB, HB], false);
    // гистограмма: экспоненциалды «жады» ~ 3 с
    acc += dt; if (acc < 0.05) return; acc = 0;
    const decay = Math.exp(-0.05 / 3), vm = vmax(), bw = vm / NB;
    for (let i = 0; i < NB; i++) S.hist[i] *= decay;
    for (const m of mol) { const b = Math.floor(m.v.length() / K / bw); if (b < NB) S.hist[b] += 1; }
    const tot = S.hist.reduce((a, b) => a + b, 0) || 1, pts = [];
    S.hist.forEach((c, i) => { const f = (c / tot / bw) * 1e3; pts.push([i * bw, f], [(i + 1) * bw, f]); });
    ch.set(0, pts);
  });
  const dm = new THREE.Object3D(), col = new THREE.Color();
  lab.onFrame(() => {
    const s = sp();
    mol.forEach((m, i) => {
      dm.position.set(m.x.x, Y0 + m.x.y, m.x.z); dm.updateMatrix(); mesh.setMatrixAt(i, dm.matrix);
      const u = Math.min(1, m.v.length() / K / (2 * s.vp)); col.setHSL(0.66 * (1 - u), 0.85, 0.5); mesh.setColorAt(i, col);
    });
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  init(); theory();
  lab.play();
}
