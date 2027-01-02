// Жылу процестерінің қайтымсыздығы: шыны ыдыстың ортасындағы перде алынғанда екі газ өздігінен араласады;
// ыстық (шапшаң) және суық (баяу) газ жанасқанда соқтығысулар арқылы орташа энергиялар теңеседі. Кері процесс өздігінен жүрмейді.
// Модель: 200 серпімді шар (3D, шартты бірліктер), бір-бірімен және қабырғалармен серпімді соқтығысады.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { gasCollide } from '../physics.js';

export const meta = {
  title: 'Жылу процестерінің қайтымсыздығы',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.12, 0), r: 0.75, th: 0.2, ph: 1.25 },
  tip: '«Бастау» — перде көтеріледі · газдар қайта бөлініп шыға ма? Бөлшектер санын графиктен бақыла',
};
const N = 200, BX = 0.44, BY = 0.2, BZ = 0.16, R = 0.006, Y0 = TABLE_Y + 0.02;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Тәжірибе', value: 'mix', options: [['mix', 'Екі газдың араласуы (диффузия)'], ['heat', 'Ыстық және суық газдың жанасуы']] },
    { type: 'button', key: 'wall', label: 'Пердені қайта түсіру' },
  ], (k) => { if (k === 'wall') { S.wall = true; S.lift = 0; S.locked = true; return; } lab.pause(); init(); });
  const S = {};
  const stats = () => { let bl = 0, nb = 0, el = 0, nl = 0, er = 0, nr = 0; S.p.forEach((p) => { const e = 0.5 * (p.v.x ** 2 + p.v.y ** 2 + p.v.z ** 2) * 100; if (p.c === 0) { nb++; if (p.x.x < 0) bl++; } if (p.x.x < 0) { el += e; nl++; } else { er += e; nr++; } }); return { bl: (100 * bl) / nb, el: nl ? el / nl : 0, er: nr ? er / nr : 0 }; };
  lab.readouts([
    { key: 't', label: 'Уақыт (шартты)', digits: 1 },
    { key: 'left', label: 'Сол жақтағы көк бөлшектер', unit: '%', digits: 0 },
    { key: 'el', label: 'Сол жақтың орташа энергиясы (шартты)', digits: 2 },
    { key: 'er', label: 'Оң жақтың орташа энергиясы (шартты)', digits: 2 },
  ], () => { const s = stats(); return { t: S.t, left: s.bl, el: s.el, er: s.er }; });
  lab.charts();
  const ch = lab.chart({ title: 'Сол жақтағы көк бөлшектердің үлесі', x: { label: 't', min: 0, window: 30 }, y: { label: '%', min: 0, max: 100 }, series: [{ name: 'көк, сол жақта', color: '#1f5fd1', width: 2 }, { name: '50 % (тепе-теңдік)', color: '#8a94a0', dash: [5, 4], width: 1 }] });
  const chE = lab.chart({ title: 'Жақтардың орташа энергиясы', x: { label: 't', min: 0, window: 30 }, y: { label: 'E', min: 0, minSpan: 1 }, series: [{ name: 'сол жақ', color: '#d2382b', width: 2 }, { name: 'оң жақ', color: '#1f5fd1', width: 2 }] });
  lab.note('Табиғи (өздігінен жүретін) процестер бір бағытта ғана жүреді: газдар араласады, температуралар теңеседі, бірақ керісінше ешқашан өздігінен болмайды. Себебі — ықтималдық: араласқан күйлер саны бөлінген күйлерден өлшеусіз көп. 200 бөлшекте барлық көк бөлшектің кездейсоқ сол жаққа жиналу ықтималдығы ≈ (1/2)¹⁰⁰ ≈ 10⁻³⁰. Бұл — термодинамиканың екінші заңы: жылу өздігінен тек ыстық денеден суыққа беріледі. Модельде бірліктер шартты.');

  // ---------- шыны ыдыс, перде ----------
  const glass = new THREE.Mesh(new THREE.BoxGeometry(BX + 0.008, BY + 0.008, BZ + 0.008), lab.MAT.glass(lab.quality)); glass.position.set(0, Y0 + BY / 2, 0); lab.add(glass);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: 0x9fb0c0 })); edges.position.copy(glass.position); lab.add(edges);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(BX + 0.04, 0.02, BZ + 0.04), lab.MAT.wood()); stand.position.set(0, TABLE_Y + 0.01, 0); lab.add(stand);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.004, BY, BZ), new THREE.MeshStandardMaterial({ color: 0x6b7680, metalness: 0.6, roughness: 0.35, transparent: true, opacity: 0.85 })); lab.add(wall);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.03, 12), lab.MAT.plastic(0x222222)); lab.add(knob);
  const wT = lab.tag(wall, 'Перде', new THREE.Vector3(0, BY / 2 + 0.05, 0));
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(R, 12, 8), new THREE.MeshStandardMaterial({ roughness: 0.35 }), N); balls.frustumCulled = false; lab.add(balls);
  const lT = lab.tag(glass, '', new THREE.Vector3(-BX / 4, BY / 2 + 0.03, 0)), rT = lab.tag(glass, '', new THREE.Vector3(BX / 4, BY / 2 + 0.03, 0));

  function init() {
    const heat = P.mode === 'heat'; S.t = 0; S.wall = true; S.lift = 0; S.locked = false; S.p = []; ch.clear(); chE.clear();
    let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < N; i++) {
      const left = i < N / 2, sp = heat ? (left ? 0.32 : 0.1) : 0.2, u = rnd() * 2 - 1, f = rnd() * 6.283, k = Math.sqrt(1 - u * u);
      S.p.push({ x: new THREE.Vector3((left ? -1 : 1) * (R + 0.004 + rnd() * (BX / 2 - 2 * R - 0.006)), -BY / 2 + R + rnd() * (BY - 2 * R), -BZ / 2 + R + rnd() * (BZ - 2 * R)), v: new THREE.Vector3(k * Math.cos(f), u, k * Math.sin(f)).multiplyScalar(sp), c: left ? 0 : 1 });
    }
  }
  lab.onStep((dt) => {
    S.t += dt; if (S.t > 0.3 && S.wall && S.lift === 0 && !S.locked) S.lift = 1e-6; // «Бастау» басылғаннан кейін перде көтеріледі
    if (S.lift > 0) { S.lift = Math.min(1, S.lift + dt * 2); if (S.lift >= 1) S.wall = false; }
    const n = 3, h = dt / n; for (let s = 0; s < n; s++) gasCollide(S.p, h, R, [BX / 2, BY / 2, BZ / 2], S.wall && S.lift < 0.5);
    const st = stats(); ch.push(0, S.t, st.bl); ch.set(1, [[0, 50], [Math.max(30, S.t), 50]]); chE.push(0, S.t, st.el); chE.push(1, S.t, st.er);
  });
  const dm = new THREE.Object3D(), col = new THREE.Color();
  lab.onFrame(() => {
    const heat = P.mode === 'heat';
    S.p.forEach((p, i) => { dm.position.set(p.x.x, Y0 + BY / 2 + p.x.y, p.x.z); dm.updateMatrix(); balls.setMatrixAt(i, dm.matrix); if (heat) { const e = Math.min(1, p.v.length() / 0.4); col.setRGB(0.2 + 0.8 * e, 0.25, 0.9 - 0.7 * e); } else col.setHex(p.c ? 0xe0a800 : 0x1f5fd1); balls.setColorAt(i, col); });
    balls.instanceMatrix.needsUpdate = true; if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
    const up = S.wall ? S.lift * BY : BY; wall.position.set(0, Y0 + BY / 2 + up, 0); knob.position.set(0, Y0 + BY + up + 0.018, 0); wall.visible = knob.visible = S.wall;
    lT.set(heat ? 'Ыстық газ' : 'Көк газ'); rT.set(heat ? 'Суық газ' : 'Сары газ'); wT.set(S.locked ? 'Перде қайта түсірілді' : S.wall && S.lift === 0 ? 'Перде' : 'Перде көтерілді');
  });
  lab.onReset(init);
  init();
}
