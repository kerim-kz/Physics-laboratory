// Механикалық жұмыс және қуат: мұнаралы кранның макеті (масштаб 1 : 50) жүкті тұрақты жылдамдықпен көтереді.
// Тұрақты жылдамдықта арқанның керілуі F = mg, қозғалтқыш қуаты N = Fv, жұмыс A = Fh, уақыт t = A/N. g = 9,8 м/с² (2D-мен бірдей).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { craneLift } from '../physics.js';

export const meta = {
  title: 'Механикалық жұмыс және қуат: құрылыс краны',
  view: { target: new THREE.Vector3(0.05, TABLE_Y + 0.3, 0), r: 1.35, th: 0.35, ph: 1.32 },
  tip: '«Бастау» — кран жүкті көтереді · қозғалтқыштың қуатын өзгертіп, бірдей жұмыс қанша уақытта атқарылатынын салыстыр',
};
const Y = TABLE_Y, SC = 1 / 50, MAST = 0.6, JX = 0.42;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'm', label: 'Жүктің массасы m', min: 100, max: 2000, step: 100, value: 800, unit: 'кг', digits: 0 },
    { type: 'range', key: 'h', label: 'Көтеру биіктігі h', min: 4, max: 24, step: 1, value: 15, unit: 'м', digits: 0 },
    { type: 'range', key: 'N', label: 'Қозғалтқыштың қуаты N', min: 2, max: 30, step: 1, value: 10, unit: 'кВт', digits: 0 },
  ], () => init());
  const S = { y: 0, t: 0, done: false };
  const K = () => craneLift({ m: P.m, N: P.N * 1000, h: P.h });
  lab.readouts([
    { key: 'F', label: 'Көтеру күші F = mg', unit: 'Н', digits: 0 },
    { key: 'y', label: 'Көтерілген биіктік', unit: 'м', digits: 1 },
    { key: 'A', label: 'Атқарылған жұмыс A = F·s', unit: 'кДж', digits: 1 },
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 1 },
    { key: 'T', label: 'Толық көтеру уақыты t = A / N', unit: 'с', digits: 1 },
    { key: 'v', label: 'Көтеру жылдамдығы v = N / F', unit: 'м/с', digits: 2 },
  ], () => { const k = K(); return { F: k.F, y: S.y, A: (k.F * S.y) / 1000, t: S.t, T: k.T, v: k.v }; });
  lab.charts();
  const ch = lab.chart({ title: 'Атқарылған жұмыс уақытқа тәуелді: A = N·t', x: { label: 't, с', min: 0, max: 30 }, y: { label: 'A, кДж', min: 0, minSpan: 50 }, series: [{ name: 'A(t)', color: '#d4531a', width: 2.5 }, { name: 'Көтеру аяқталатын жұмыс A = mgh', color: '#8a94a0', dash: [6, 4], width: 1.5 }] });
  lab.note('Жүк тұрақты жылдамдықпен көтерілгенде арқанның керілу күші ауырлық күшіне тең: F = mg. Қуат — жұмыстың уақыт бірлігінде атқарылуы: N = A/t = Fv. Қуаты 2 есе үлкен қозғалтқыш сол жұмысты 2 есе тез атқарады, ал жұмыстың өзі өзгермейді. Кран макеті 1 : 50 масштабта.');

  // ---------- кран макеті ----------
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.02, 0.6), lab.MAT.painted(0x6f6a5e, 0.9)); base.position.set(0.15, Y + 0.01, 0); lab.add(base);
  const yel = lab.MAT.painted(0xf0b400, 0.5), dark = lab.MAT.painted(0x2d3136, 0.5);
  const tower = new THREE.Group(); tower.position.set(-0.3, Y + 0.02, 0); lab.add(tower);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.12), lab.MAT.painted(0x9a9a92, 0.8)); foot.position.y = 0.015; tower.add(foot);
  // торлы мұнара: 4 тірек + диагональдар
  const bar = (a, b, r = 0.0025, m = yel) => { const v = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, v.length(), 6), m); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); return c; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), w = 0.03;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) tower.add(bar(V(sx * w, 0.03, sz * w), V(sx * w, MAST, sz * w), 0.004));
  for (let y = 0.03; y < MAST - 0.02; y += 0.05) for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) tower.add(bar(V(a[0] * w, y, a[1] * w), V(b[0] * w, y + 0.05, b[1] * w)));
  // жебе және қарсы жебе
  const jy = MAST + 0.01;
  tower.add(bar(V(-0.2, jy, 0), V(JX + 0.08, jy, 0), 0.006));
  tower.add(bar(V(0, jy, 0), V(0, jy + 0.09, 0), 0.005));
  tower.add(bar(V(0, jy + 0.09, 0), V(JX, jy, 0), 0.0015, dark), bar(V(0, jy + 0.09, 0), V(-0.2, jy, 0), 0.0015, dark));
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.045), new THREE.MeshPhysicalMaterial({ color: 0xf0b400, roughness: 0.4, clearcoat: 0.5 })); cab.position.set(0.045, MAST - 0.025, 0); tower.add(cab);
  const cw = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.05), lab.MAT.painted(0x8c8c86, 0.9)); cw.position.set(-0.17, jy - 0.03, 0); tower.add(cw);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.035, 20), dark); drum.rotation.x = Math.PI / 2; drum.position.set(-0.1, jy + 0.016, 0); tower.add(drum);
  lab.tag(drum, 'Қозғалтқыш және барабан', V(0, 0.04, 0));
  const trolley = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.014, 0.03), dark); trolley.position.set(JX, jy - 0.012, 0); tower.add(trolley);
  // арқан, ілмек, жүк
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.0008, 0.0008, 1, 6), lab.MAT.metal('steel')); lab.add(rope);
  const hook = new THREE.Group(); lab.add(hook);
  hook.add(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.012), lab.MAT.painted(0xd2382b, 0.5)));
  const load = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), lab.MAT.painted(0x8d9aa5, 0.8)); lab.add(load);
  const loadTag = lab.tag(load, '', V(-0.09, 0.0, 0));
  const arF = I.arrow({ color: 0xd2382b, radius: 0.003 }), arG = I.arrow({ color: 0x1f5fd1, radius: 0.003 }); lab.add(arF.group, arG.group);
  // биіктік шкаласы (1 м сайын белгі, 5 м сайын жазу)
  const scaleT = lab.MAT.drawTexture(128, 1024, (c, W, H) => { c.fillStyle = '#f4f1e6'; c.fillRect(0, 0, W, H); c.fillStyle = '#222'; c.font = '600 30px sans-serif'; for (let m = 0; m <= 26; m++) { const y = H - (m / 26) * H; c.fillRect(0, y - 1.5, m % 5 ? 30 : 60, 3); if (m % 5 === 0 && m) c.fillText(m + ' м', 66, y + 10); } });
  const scale = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 26 * SC), new THREE.MeshBasicMaterial({ map: scaleT.tex })); scale.position.set(0.24, Y + 0.02 + (26 * SC) / 2, -0.07); lab.add(scale);
  const hx = -0.3 + JX, topY = Y + 0.02 + jy - 0.02;
  lab.onStep((dt) => {
    if (S.done) init();
    const k = K(); S.t += dt; S.y = Math.min(P.h, S.y + k.v * dt);
    ch.push(0, S.t, (k.F * S.y) / 1000);
    if (S.y >= P.h) { S.done = true; lab.pause(); }
  });
  lab.onFrame(() => {
    const s = Math.cbrt(P.m / 800) * 0.04, ly = Y + 0.02 + S.y * SC;
    load.scale.set(s * 1.3, s, s); load.position.set(hx, ly + s / 2, 0);
    hook.position.set(hx, ly + s + 0.012, 0);
    const top = new THREE.Vector3(hx, topY, 0), bot = hook.position.clone();
    rope.position.copy(top).add(bot).multiplyScalar(0.5); rope.scale.y = top.y - bot.y;
    drum.rotation.y = -S.y * 3;
    const k = K(), c = load.position.clone();
    arF.set(hook.position.clone().add(V(0.025, 0, 0)), V(0, k.F, 0), 0.06 / 7840); arG.set(c.clone().add(V(0.025, -s / 2, 0)), V(0, -k.F, 0), 0.06 / 7840);
    loadTag.set(`${P.m} кг · ${fmt(S.y, 1)} м`);
  });
  function init() {
    S.y = 0; S.t = 0; S.done = false; ch.clear();
    const k = K(); ch.config({ x: { label: 't, с', min: 0, max: Math.ceil(k.T * 1.1) } }); ch.set(1, [[0, k.A / 1000], [k.T * 1.1, k.A / 1000]]);
  }
  lab.onReset(init);
  lab.view('Жүк', { target: () => new THREE.Vector3(hx, Y + 0.05 + S.y * SC, 0), r: 0.5, th: 0.4, ph: 1.35 });
  init();
}
