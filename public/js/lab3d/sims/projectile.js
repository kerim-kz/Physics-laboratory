// Көкжиекке бұрыш жасай лақтыру: үстел шетіне бекітілген серіппелі баллистикалық зеңбірек болат шарды атады,
// шар еденге (көшіргі қағазға) түседі. Траектория ауа кедергісімен интегралданады (Стокс + квадраттық кедергі),
// есептелген мәндер кедергісіз формуладан: L = v₀cosα·T, T = (v₀sinα + √(v₀²sin²α + 2gh₀))/g.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { G_EARTH, integrate, projectile, ballFlight } from '../physics.js';

export const meta = {
  title: 'Көкжиекке бұрыш жасай лақтыру',
  view: { target: new THREE.Vector3(1.6, 0.5, 0.0), r: 2.5, th: 0.18, ph: 1.32 },
  tip: '«Бастау» — атылады · зеңбірек ұңғысын тышқанмен жоғары-төмен сүйреп бұрышын өзгертуге болады · түскен жерлер қағазда қалады',
};
const PX = 0.82, PZ = 0.0, PIV = TABLE_Y + 0.11, BAR = 0.2, RB = 0.0125, MB = 7800 * (4 / 3) * Math.PI * RB ** 3, STROBE = 0.04;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'v0', label: 'Бастапқы жылдамдық v₀ (серіппе)', min: 1, max: 4, step: 0.1, value: 3, unit: 'м/с', digits: 1 },
    { type: 'range', key: 'angle', label: 'Лақтыру бұрышы α', min: 0, max: 70, step: 1, value: 45, unit: '°', digits: 0 },
    { type: 'check', key: 'air', label: 'Ауа кедергісін ескеру', value: true },
    { type: 'check', key: 'strobe', label: 'Стробоскоп (әр 0,04 с)', value: true },
    { type: 'button', key: 'clr', label: 'Қағаздағы белгілерді өшіру' },
  ], changed);
  lab.readouts([
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 3 },
    { key: 'x', label: 'Қашықтық x', unit: 'м', digits: 3 },
    { key: 'y', label: 'Биіктік (еденнен) y', unit: 'м', digits: 3 },
    { key: 'v', label: 'Жылдамдық модулі', unit: 'м/с', digits: 2 },
    { key: 'h0', label: 'Ату биіктігі h₀', unit: 'м', digits: 3 },
    { key: 'T', label: 'Ұшу уақыты (есеп)', unit: 'с', digits: 3 },
    { key: 'L', label: 'Ұшу қашықтығы (есеп)', unit: 'м', digits: 3 },
    { key: 'Lm', label: 'Ұшу қашықтығы (өлшеу)', unit: 'м', digits: 3 },
    { key: 'H', label: 'Ең үлкен биіктік (есеп)', unit: 'м', digits: 3 },
  ], read);
  lab.charts();
  const chY = lab.chart({ title: 'Траектория y(x)', x: { label: 'x, м', min: 0, minSpan: 1 }, y: { label: 'y, м', min: 0, minSpan: 1 }, series: [{ name: 'Кедергісіз (есеп)', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Шар', color: '#d4531a' }] });
  const chL = lab.chart({ title: 'Ұшу қашықтығының бұрышқа тәуелділігі L(α)', x: { label: 'α, °', min: 0, max: 70 }, y: { label: 'L, м', min: 0, minSpan: 1 }, series: [{ name: 'Есеп (v₀ тұрақты)', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшеу', color: '#1f6feb', dots: true }] });
  lab.note('Бұрышты 5° сайын өзгертіп ат: ең алыс түсу бұрышы 45°-тан сәл кіші, өйткені шар еденнен биік нүктеден атылады. Ауа кедергісі 3 м/с жылдамдықта өте аз — бірнеше миллиметр ғана.');

  // ---------- зеңбірек ----------
  const steel = lab.MAT.metal('steel');
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.06), lab.MAT.painted(0x3a4249, 0.6)); clamp.position.set(0.86, TABLE_Y - 0.03, PZ - 0.06); lab.add(clamp);
  const baseB = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.09), lab.MAT.painted(0x2f3a44, 0.5)); baseB.position.set(PX - 0.02, TABLE_Y + 0.01, PZ); lab.add(baseB);
  for (const z of [-0.028, 0.028]) { const br = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.006), lab.MAT.painted(0x2f3a44, 0.5)); br.position.set(PX, TABLE_Y + 0.07, PZ + z); lab.add(br); }
  const barrel = new THREE.Group(); barrel.position.set(PX, PIV, PZ); lab.add(barrel);
  const tubeG = new THREE.CylinderGeometry(0.019, 0.019, BAR, 32, 1, true); tubeG.rotateZ(-Math.PI / 2); tubeG.translate(BAR / 2 - 0.04, 0, 0);
  const tube = new THREE.Mesh(tubeG, lab.MAT.painted(0xc8a030, 0.4)); tube.material.side = THREE.DoubleSide; barrel.add(tube);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 16), steel); axle.rotation.x = Math.PI / 2; barrel.add(axle);
  const rear = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 32), lab.MAT.painted(0x2f3a44, 0.5)); rear.rotation.z = Math.PI / 2; rear.position.x = -0.046; barrel.add(rear);
  const knobL = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.05, 12), steel); knobL.rotation.z = Math.PI / 2; knobL.position.x = -0.075; barrel.add(knobL);
  // бұрыш шкаласы (ширек шеңбер, 0°–90°), ұңғымен бірге айналмайды; ұңғыдағы қызыл сызық көрсетеді
  const sc = lab.MAT.drawTexture(512, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(240,244,246,0.92)'; c.beginPath(); c.moveTo(0, h); c.arc(0, h, w - 4, -Math.PI / 2, 0); c.closePath(); c.fill();
    c.strokeStyle = '#123'; c.fillStyle = '#123'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let d = 0; d <= 90; d++) { const a = (-d * Math.PI) / 180, R = w - 8, L = d % 10 === 0 ? 46 : d % 5 === 0 ? 30 : 16; c.lineWidth = d % 10 === 0 ? 4 : 2; c.beginPath(); c.moveTo(Math.cos(a) * R, h + Math.sin(a) * R); c.lineTo(Math.cos(a) * (R - L), h + Math.sin(a) * (R - L)); c.stroke(); if (d % 10 === 0) { c.font = '600 34px "IBM Plex Mono", monospace'; c.fillText(String(d), Math.cos(a) * (R - 76), h + Math.sin(a) * (R - 76)); } }
  });
  const scale = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), new THREE.MeshBasicMaterial({ map: sc.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  scale.position.set(PX + 0.055, PIV + 0.055, PZ + 0.032); scale.userData.shadow = false; lab.add(scale);
  const ptr = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.0015, 0.001), new THREE.MeshBasicMaterial({ color: 0xc0202a })); ptr.geometry.translate(0.05, 0, 0); ptr.position.set(PX, PIV, PZ + 0.0335); lab.add(ptr);
  // шар
  const ball = new THREE.Mesh(new THREE.SphereGeometry(RB, 32, 20), steel); lab.add(ball);
  const NS = 80, ghosts = new THREE.InstancedMesh(new THREE.SphereGeometry(RB, 14, 10), new THREE.MeshStandardMaterial({ color: 0xc9ced3, transparent: true, opacity: 0.6, roughness: 0.4 }), NS);
  ghosts.count = 0; ghosts.frustumCulled = false; ghosts.userData.shadow = false; lab.add(ghosts);
  // ---------- еден: өлшеуіш лента және көшіргі қағаз ----------
  const tapeT = lab.MAT.drawTexture(4096, 96, (c, w, h) => {
    c.fillStyle = '#f2d34a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1c1a12'; c.fillStyle = '#1c1a12'; c.textBaseline = 'top';
    for (let i = 0; i <= 300; i++) { const x = (i / 300) * w, big = i % 10 === 0; c.lineWidth = big ? 4 : 2; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, big ? 44 : i % 5 ? 18 : 30); c.stroke(); if (big) { c.font = '600 40px "IBM Plex Mono", monospace'; c.fillText(String(i / 100).replace('.', ','), x + 6, 48); } }
  });
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.03), new THREE.MeshStandardMaterial({ map: tapeT.tex, roughness: 0.6 })); tape.rotation.x = -Math.PI / 2; tape.userData.shadow = false; lab.add(tape);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.297, 0.21), new THREE.MeshStandardMaterial({ color: 0xf8f8f4, roughness: 0.9 })); paper.rotation.x = -Math.PI / 2; paper.position.y = 0.0015; paper.userData.shadow = false; lab.add(paper);
  const marks = new THREE.InstancedMesh(new THREE.CircleGeometry(0.004, 12), new THREE.MeshBasicMaterial({ color: 0x1b2a6b }), 60);
  marks.count = 0; marks.frustumCulled = false; marks.userData.shadow = false; lab.add(marks);
  const plumb = new THREE.Mesh(new THREE.CylinderGeometry(0.0005, 0.0005, 1, 6), lab.MAT.thread()); plumb.geometry.translate(0, -0.5, 0); lab.add(plumb);
  const bob = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.016, 16), lab.MAT.metal('brass')); bob.rotation.x = Math.PI; lab.add(bob);
  const tagL = lab.tag(paper, '', new THREE.Vector3(0, 0.03, 0));

  // ---------- күй ----------
  const S = { y: null, t: 0, fly: false, done: false, lastG: 0, Lm: null };
  const a = () => (P.angle * Math.PI) / 180;
  const muzzle = () => new THREE.Vector3(PX + (BAR - 0.04) * Math.cos(a()), PIV + (BAR - 0.04) * Math.sin(a()), PZ);
  const x0 = () => muzzle().x; // лента мен есептің басы — ауыз астындағы нүкте (тіктеуішпен белгіленген)
  // шар еденге өзінің төменгі нүктесімен тиеді: центрі RB биіктікте болғанда
  const theory = () => projectile({ v0: P.v0, a: a(), h0: muzzle().y - RB, g: G_EARTH });
  function restart() {
    const m = muzzle(); S.y = [m.x, m.y, P.v0 * Math.cos(a()), P.v0 * Math.sin(a())]; S.t = 0; S.fly = false; S.done = false; S.lastG = -1; ghosts.count = 0;
    chY.set(1, []);
  }
  function place() {
    const m = muzzle(), th = theory();
    barrel.rotation.z = a(); ptr.rotation.z = a();
    tape.position.set(x0() + 1.5, 0.001, PZ + 0.09);
    paper.position.x = x0() + th.L; paper.position.z = PZ;
    plumb.position.set(m.x, m.y - 0.02, PZ); plumb.scale.y = m.y - 0.03; bob.position.set(m.x, 0.012, PZ);
    const pts = []; for (let i = 0; i <= 60; i++) { const t = (th.T * i) / 60; pts.push([th.vx * t, m.y + th.vy * t - (G_EARTH * t * t) / 2]); }
    chY.set(0, pts);
    const lp = []; for (let d = 0; d <= 70; d++) lp.push([d, projectile({ v0: P.v0, a: (d * Math.PI) / 180, h0: PIV + (BAR - 0.04) * Math.sin((d * Math.PI) / 180) - RB, g: G_EARTH }).L]);
    chL.set(0, lp);
  }
  const f = () => ballFlight({ m: MB, r: RB, g: G_EARTH, air: P.air });
  const mtx = new THREE.Matrix4();
  lab.onStep((dt) => {
    if (S.done) restart();
    S.fly = true;
    const F = f(), n = Math.max(1, Math.ceil(dt / 5e-4)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const prev = S.y; S.y = integrate(F, S.t, S.y, h, h); S.t += h;
      if (P.strobe && Math.floor(S.t / STROBE) > S.lastG && ghosts.count < NS) { S.lastG = Math.floor(S.t / STROBE); mtx.makeTranslation(S.y[0], S.y[1], PZ); ghosts.setMatrixAt(ghosts.count++, mtx); ghosts.instanceMatrix.needsUpdate = true; }
      if (S.y[1] <= RB) {
        // еденге тию сәтін сызықтық интерполяциямен нақтылау
        const k = (prev[1] - RB) / (prev[1] - S.y[1]); S.y = prev.map((v, j) => v + (S.y[j] - v) * k); S.t -= h * (1 - k);
        S.done = true; S.fly = false; S.Lm = S.y[0] - x0();
        if (marks.count < 60) { mtx.makeRotationX(-Math.PI / 2).setPosition(S.y[0], 0.002, PZ); marks.setMatrixAt(marks.count++, mtx); marks.instanceMatrix.needsUpdate = true; }
        chL.push(1, P.angle, S.Lm);
        lab.pause(); break;
      }
    }
    chY.push(1, S.y[0] - x0(), S.y[1]);
  });
  lab.onFrame(() => {
    ball.position.set(S.y[0], S.y[1], PZ);
    tagL.set(S.Lm !== null ? `L = ${fmt(S.Lm, 3)} м` : '');
  });
  lab.draggable(barrel, {
    normal: new THREE.Vector3(0, 0, 1),
    onStart() { lab.pause(); },
    onDrag(p) { const d = Math.round((Math.atan2(p.y - PIV, p.x - PX) * 180) / Math.PI); const v = Math.min(70, Math.max(0, d)); if (v !== P.angle) { lab.setP('angle', v); P.angle = v; place(); restart(); } },
  });
  function changed(key) {
    if (key === 'clr') { marks.count = 0; chL.set(1, []); S.Lm = null; return; }
    if (key === 'strobe') { if (!P.strobe) ghosts.count = 0; return; }
    lab.pause(); place(); restart();
  }
  function read() {
    const th = theory(), v = Math.hypot(S.y[2], S.y[3]);
    return { t: S.t, x: S.y[0] - x0(), y: S.y[1], v, h0: muzzle().y, T: th.T, L: th.L, Lm: S.Lm, H: th.H };
  }
  lab.onReset(() => restart());
  lab.view('Зеңбірек', { target: new THREE.Vector3(PX + 0.05, PIV + 0.04, PZ), r: 0.45, th: 0.0, ph: 1.45 });
  lab.view('Көшіргі қағаз', { target: () => paper.position.clone(), r: 0.6, th: 0.0, ph: 0.6 });
  place(); restart();
}
