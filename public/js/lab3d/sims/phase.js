// Мұзды қыздыру: −20 °C мұз → балқу (0 °C) → су → қайнау (100 °C) → бу (120 °C). Қыздырғыш қуаты тұрақты, жылу шығыны ескерілмейді
// (physics.js: phaseState). Ыдыс жабық (қақпағы бар), сондықтан бу да қызады. Уақыт 100 есе жылдамдатылған.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { PHASE, phaseStages, phaseState } from '../physics.js';

const Y = TABLE_Y, NAMES = ['мұзды қыздыру', 'балқу (0 °C)', 'суды қыздыру', 'қайнау (100 °C)', 'буды қыздыру'], SPEED = 100;
export const meta = {
  title: 'Заттың агрегаттық күйінің өзгеруі: мұз → су → бу',
  view: { target: new THREE.Vector3(0.02, Y + 0.12, 0), r: 0.75, th: 0.15, ph: 1.3 },
  tip: 'Графиктегі горизонталь бөліктерге назар аудар: балқу мен қайнау кезінде жылу беріледі, бірақ температура өзгермейді',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'm', label: 'Мұздың массасы m', min: 0.1, max: 2, step: 0.1, value: 0.5, unit: 'кг', digits: 1 },
    { type: 'range', key: 'P', label: 'Қыздырғыш қуаты P', min: 500, max: 3000, step: 100, value: 2000, unit: 'Вт', digits: 0 },
  ], () => init());
  const S = { t: 0, Q: 0, done: false };
  lab.readouts([
    { key: 'tm', label: 'Уақыт', unit: 'мин', digits: 1 },
    { key: 'T', label: 'Температура', unit: '°C', digits: 1 },
    { key: 'st', label: 'Процесс' },
    { key: 'Q', label: 'Берілген жылу Q = Pt', unit: 'кДж', digits: 0 },
    { key: 'tl', label: 'Балқу уақыты (есеп λm/P)', unit: 'мин', digits: 1 },
    { key: 'tb', label: 'Қайнау уақыты (есеп Lm/P)', unit: 'мин', digits: 1 },
  ], () => { const s = phaseState(S.Q, P.m); return { tm: S.t / 60, T: s.T, st: NAMES[s.i], Q: S.Q / 1000, tl: (PHASE.lam * P.m) / P.P / 60, tb: (PHASE.L * P.m) / P.P / 60 }; });
  lab.charts();
  const ch = lab.chart({ title: 'Қыздыру графигі T(t)', x: { label: 't, мин', min: 0 }, y: { label: 'T, °C', min: -30, max: 130 }, series: [{ name: 'теория', color: '#8a94a0', width: 1.5, dash: [5, 4] }, { name: 'термометр', color: '#d2382b', width: 2.5 }] });
  const chQ = lab.chart({ title: 'Жылу мөлшерінің кезеңдерге бөлінуі', x: { label: 'кезең: 1 мұз, 2 балқу, 3 су, 4 қайнау, 5 бу', min: 0.5, max: 5.5 }, y: { label: 'Q, кДж', min: 0 }, series: [{ name: 'Q кезеңі', color: '#1f5fd1', width: 0, dots: true }] });
  lab.note('Қыздырғыш әр секунд сайын бірдей жылу береді (Q = Pt). Мұз бен су қызғанда температура сызықты өседі: Q = cmΔT. Ал балқу (0 °C) мен қайнау (100 °C) кезінде берілген жылу молекулалар арасындағы байланыстарды үзуге жұмсалады — температура өзгермейді: Q = λm және Q = Lm. Графиктегі горизонталь бөліктер — фазалық ауысулар. Қайнау балқудан әлдеқайда ұзақ, себебі L = 2,3 МДж/кг меншікті булану жылуы λ = 0,34 МДж/кг балқу жылуынан ≈ 7 есе үлкен.');

  // ---------- қыздырғыш, ыдыс ----------
  const hp = new THREE.Group(); hp.position.set(0, Y, 0); lab.add(hp);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.18), lab.MAT.painted(0xe9ecef, 0.4)); hb.position.y = 0.025; hp.add(hb);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.006, 40), lab.MAT.metal('iron')); disc.position.y = 0.053; hp.add(disc);
  const coilM = new THREE.MeshStandardMaterial({ color: 0x331111, emissive: 0xff3300, emissiveIntensity: 0 });
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.004, 8, 48), coilM); coil.rotation.x = Math.PI / 2; coil.position.y = 0.057; hp.add(coil);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 20), lab.MAT.plastic(0x1d2226)); knob.rotation.x = Math.PI / 2; knob.position.set(0.06, 0.025, 0.095); hp.add(knob);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.004, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3020 })); led.position.set(-0.06, 0.03, 0.091); hp.add(led);
  lab.tag(hp, 'Электр қыздырғыш', new THREE.Vector3(-0.12, 0.04, 0.08));
  const bk = I.beaker('low', { r: 0.06, h: 0.15, vmax: 1500, step: 100, big: 500 }); bk.group.position.set(0, Y + 0.056, 0); lab.add(bk.group);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.005, 40), lab.MAT.glass('low')); lid.position.set(0, Y + 0.056 + 0.155, 0); lab.add(lid);
  const iceM = new THREE.MeshStandardMaterial({ color: 0xe6f4ff, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.85 });
  const NI = 28, ice = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), iceM, NI); ice.frustumCulled = false; lab.add(ice);
  const iceP = []; { let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < NI; i++) iceP.push([(r() - 0.5) * 0.07, (r() - 0.5) * 0.07, r(), r() * 3, 0.018 + r() * 0.008]); }
  const NB = 160, bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, roughness: 0.05 }), NB); bub.frustumCulled = false; lab.add(bub);
  const B = Array.from({ length: NB }, () => ({ on: false, x: 0, y: 0, z: 0, r: 0 }));
  const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.057, 1, 32), new THREE.MeshStandardMaterial({ color: 0xf4f7fa, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, roughness: 1 })); fog.renderOrder = 3; lab.add(fog);
  const th = I.thermometer({ L: 0.22, min: -30, max: 130 }); th.group.position.set(0.03, Y + 0.062, 0.015); th.group.rotation.z = -0.12; lab.add(th.group);
  const sw = I.stopwatch(); sw.group.position.set(0.2, Y, 0.1); lab.add(sw.group);
  const stT = lab.tag(bk.group, '', new THREE.Vector3(0, 0.2, 0));
  const dm = new THREE.Object3D(), A = bk.A;
  let theo = [];
  function init() {
    Object.assign(S, { t: 0, Q: 0, done: false, hl: 0 });
    const st = phaseStages(P.m); let acc = 0; theo = [[0, PHASE.T0]]; const T = [0, 0, 100, 100, PHASE.TE];
    st.forEach((q, i) => { acc += q; theo.push([acc / P.P / 60, T[i]]); });
    ch.config({ x: { label: 't, мин', min: 0, max: theo[theo.length - 1][0] * 1.02 }, y: { label: 'T, °C', min: -30, max: 130 } });
    ch.set(0, theo); ch.set(1, [[0, PHASE.T0]]);
    chQ.config({ x: { label: 'кезең: 1 мұз, 2 балқу, 3 су, 4 қайнау, 5 бу', min: 0.5, max: 5.5 }, y: { label: 'Q, кДж', min: 0, max: (Math.max(...st) / 1000) * 1.15 } });
    chQ.set(0, st.map((q, i) => [i + 1, q / 1000]));
    render(0);
  }
  function render(dt) {
    const s = phaseState(S.Q, P.m), m = P.m;
    const iceFrac = s.i === 0 ? 1 : s.i === 1 ? 1 - s.f : 0, water = s.i === 0 ? 0 : s.i === 1 ? s.f : s.i === 2 ? 1 : s.i === 3 ? 1 - s.f : 0;
    const lvl = (water * m) / 1000 / A; bk.setLevel(lvl);
    // мұз кесектері: саны массаға, өлшемі балқу үлесіне сай
    const n = Math.max(1, Math.round((NI * Math.min(2, m)) / 2)), sc = Math.cbrt(Math.max(0, iceFrac));
    for (let i = 0; i < NI; i++) {
      const [x, z, yy, rot, a] = iceP[i], on = i < n && iceFrac > 0.002, lay = Math.floor((i * 9) / NI) * 0.02;
      const y = Y + 0.058 + (water > 0 ? Math.max(a * sc * 0.5, lvl - a * sc * 0.3) : a * sc * 0.5 + lay * sc);
      dm.position.set(x, y + yy * 0.004, z); dm.rotation.set(rot * 0.3, rot, rot * 0.2); dm.scale.setScalar(on ? a * sc : 1e-5); dm.updateMatrix(); ice.setMatrixAt(i, dm.matrix);
    }
    ice.instanceMatrix.needsUpdate = true;
    // көпіршіктер: қайнау кезінде көп, 90 °C-тан бастап сирек
    const boil = s.i === 3 ? 1 : s.i === 2 && s.T > 85 ? (s.T - 85) / 60 : 0;
    for (const b of B) {
      if (!b.on && lvl > 0.005 && Math.random() < boil * 0.15) { b.on = true; b.x = (Math.random() - 0.5) * 0.08; b.z = (Math.random() - 0.5) * 0.08; b.y = Y + 0.058; b.r = 0.0015 + Math.random() * 0.002; }
      if (b.on) { b.y += dt * (0.08 + b.r * 20); b.r += dt * 0.002; if (b.y > Y + 0.058 + lvl || lvl < 0.005) b.on = false; }
    }
    B.forEach((b, i) => { dm.position.set(b.x, b.y, b.z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(b.on ? b.r : 1e-5); dm.updateMatrix(); bub.setMatrixAt(i, dm.matrix); });
    bub.instanceMatrix.needsUpdate = true;
    // бу: ыдыстың бос бөлігін толтырады
    const vap = s.i === 3 ? s.f : s.i === 4 ? 1 : boil * 0.1, top = 0.15 - 0.004, hv = top - lvl;
    fog.visible = vap > 0.01 && hv > 0.005; fog.scale.y = Math.max(0.001, hv); fog.position.set(0, Y + 0.058 + lvl + hv / 2, 0); fog.material.opacity = 0.12 + vap * 0.45;
    th.set(s.T); sw.set(S.t / SPEED);
    coilM.emissiveIntensity = S.done ? 0 : 0.5 + (P.P / 3000) * 1.5;
    stT.set(`${NAMES[s.i]} · ${fmt(s.T, 1)} °C`);
    return s;
  }
  lab.onStep((dt) => {
    if (S.done) init();
    S.t += dt * SPEED; S.Q = P.P * S.t;
    const s = render(dt);
    if (S.t - S.hl > 5 || s.end) { S.hl = S.t; ch.push(1, S.t / 60, s.T); }
    if (s.end) { S.done = true; lab.pause(); }
  });
  lab.view('Ыдыс (жақыннан)', { target: new THREE.Vector3(0, Y + 0.12, 0), r: 0.35, th: 0.1, ph: 1.35 });
  init();
}
