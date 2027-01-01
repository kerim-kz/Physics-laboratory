// Атвуд машинасы: штативтің басындағы блок арқылы асылған екі жүк. Блок — біртекті диск (J = ½M_б R²):
// a = (m₁ − m₂)g / (m₁ + m₂ + M_б/2). Салмақсыз блокта a = (m₁ − m₂)g/(m₁ + m₂), T = 2m₁m₂g/(m₁ + m₂).
// Электрондық таймер босатқан сәттен ауыр жүк резеңке төсенішке тиген сәтке дейінгі уақытты өлшейді: a = 2s/t².
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { PLANETS, atwood } from '../physics.js';

export const meta = {
  title: 'Атвуд машинасы',
  view: { target: new THREE.Vector3(0.04, TABLE_Y + 0.56, 0.05), r: 1.3, th: 0.16, ph: 1.45 },
  tip: '«Бастау» — жүйе тыныштықтан босатылады · жүктерді тышқанмен жоғары-төмен жылжытып, бастапқы орнын таңда',
};
const Z = 0.05, R = 0.05, PY = TABLE_Y + 1.08, YH0 = TABLE_Y + 0.5, YTOP = PY - R - 0.035, PAD = TABLE_Y + 0.012;
// блок түрлері: [атауы, массасы кг, түсі]
const PULLEYS = { ideal: ['Жеңіл пластик блок (≈ 0)', 0, 0xe8e4da], al: ['Алюминий блок, 100 г', 0.1, 0xb9c2cc], steel: ['Болат блок, 400 г', 0.4, 0x6f7880] };

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'm1', label: 'Сол жақ жүк m₁', min: 0.05, max: 1, step: 0.01, value: 0.3, unit: 'кг', digits: 2 },
    { type: 'range', key: 'm2', label: 'Оң жақ жүк m₂', min: 0.05, max: 1, step: 0.01, value: 0.2, unit: 'кг', digits: 2 },
    { type: 'select', key: 'pul', label: 'Блок', value: 'ideal', options: Object.entries(PULLEYS).map(([k, v]) => [k, v[0]]) },
    { type: 'select', key: 'planet', label: 'Планета', value: 'earth', options: [['earth', 'Жер (9,81 м/с²)'], ['moon', 'Ай (1,62 м/с²)'], ['mars', 'Марс (3,71 м/с²)']] },
    { type: 'check', key: 'vec', label: 'Күш векторлары (1 Н = 2 см)', value: true },
  ], changed);
  lab.readouts([
    { key: 'a', label: 'Үдеу a (формула, жеңіл блок)', unit: 'м/с²', digits: 3 },
    { key: 'T', label: 'Жіптің керілуі T', unit: 'Н', digits: 3 },
    { key: 't', label: 'Таймер t', unit: 'с', digits: 3 },
    { key: 's', label: 'Жол s', unit: 'м', digits: 3 },
    { key: 'am', label: 'Өлшенген a = 2s/t²', unit: 'м/с²', digits: 3 },
    { key: 'v', label: 'Жылдамдық v', unit: 'м/с', digits: 2 },
  ], read);
  lab.charts();
  const chS = lab.chart({ title: 'Жүрілген жол s(t)', x: { label: 't, с', min: 0, max: 1.5 }, y: { label: 's, м', min: 0, max: 0.5 }, series: [{ name: 's = at²/2 (формула)', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшеу', color: '#1f6feb' }] });
  const chA = lab.chart({ title: 'Үдеудің (m₁ − m₂)/(m₁ + m₂) қатынасына тәуелділігі', x: { label: '|m₁ − m₂| / (m₁ + m₂)', min: 0, max: 1 }, y: { label: 'a, м/с²', min: 0, minSpan: 2 }, series: [{ name: 'a = g·x (көлбеулігі g)', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Тәжірибе', color: '#d4531a', dots: true }] });
  lab.note('Әр тәжірибеден кейін нүкте графикке түседі — түзудің көлбеулігі g-ге тең. Ауыр блокты таңдасаң, нүктелер түзуден төмен түседі: блокты айналдыруға да күш жұмсалады.');

  // ---------- штатив және блок ----------
  const iron = lab.MAT.painted(0x3a4249, 0.6);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.022, 0.2), iron); base.position.set(0, TABLE_Y + 0.011, Z - 0.1); lab.add(base);
  const rodH = PY - TABLE_Y + 0.06;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, rodH, 24), lab.MAT.metal('chrome')); rod.position.set(0, TABLE_Y + rodH / 2, Z - 0.13); lab.add(rod);
  const armZ = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.13, 16), lab.MAT.metal('steel')); armZ.rotation.x = Math.PI / 2; armZ.position.set(0, PY, Z - 0.065); lab.add(armZ);
  const muff = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.03), lab.MAT.metal('aluminum')); muff.position.set(0, PY, Z - 0.13); lab.add(muff);
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.03), lab.MAT.metal('aluminum')); fork.position.set(0, PY + 0.005, Z - 0.02); lab.add(fork);
  const pulley = new THREE.Group(); pulley.position.set(0, PY, Z); lab.add(pulley);
  const pMat = new THREE.MeshStandardMaterial({ color: PULLEYS.ideal[2], roughness: 0.45, metalness: 0.2 });
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.008, 64), pMat); hub.rotation.x = Math.PI / 2; pulley.add(hub);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.006, R + 0.006, 0.002, 64), pMat); f.rotation.x = Math.PI / 2; f.position.z = s * 0.005; pulley.add(f); }
  const mark = new THREE.Mesh(new THREE.BoxGeometry(0.006, R * 1.7, 0.0015), lab.MAT.plastic(0xc0392b)); mark.position.z = 0.0065; pulley.add(mark); // айналуы көрінуі үшін
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 16), lab.MAT.metal('steel')); axle.rotation.x = Math.PI / 2; axle.position.z = -0.008; pulley.add(axle);
  // жіп: блоктың үстіндегі доға + екі тік бөлік
  const arc = new THREE.Mesh(new THREE.TorusGeometry(R + 0.0006, 0.0006, 6, 48, Math.PI), lab.MAT.thread()); arc.position.set(0, PY, Z); lab.add(arc);
  const legs = [0, 1].map(() => { const s = I.string(1); lab.add(s.mesh); return s; });
  // резеңке төсеніштер және сызғыш
  for (const x of [-R, R]) { const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 32), lab.MAT.rubber(0x8b1c1c)); pad.position.set(x, TABLE_Y + 0.006, Z); lab.add(pad); }
  const ruler = I.ruler({ length: 0.5 }); ruler.group.position.z = Z - 0.035; lab.add(ruler.group);
  // жүктер
  let w = [null, null];
  function buildWeights() {
    w.forEach((x) => x && lab.scene.remove(x.group));
    w = [I.hookMass(P.m1, 0.018), I.hookMass(P.m2, 0.018)];
    w.forEach((x) => lab.add(x.group));
    w.forEach((x, i) => lab.draggable(x.group, {
      normal: new THREE.Vector3(0, 0, 1),
      onStart(p) { this.s0 = S.s; this.y0 = p.y; },
      onDrag(p) { if (S.t > 0 && !S.done) return; const sg = i === 0 ? -1 : 1; S.s = clamp(this.s0 + sg * (p.y - this.y0)); S.s0 = S.s; S.t = 0; S.v = 0; S.done = false; chS.set(1, []); disp.redraw(null); },
    }));
  }
  // электрондық таймер
  const tmr = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.11), lab.MAT.painted(0xd9d6cc, 0.5)); box.position.y = 0.035; tmr.add(box);
  const disp = lab.MAT.drawTexture(512, 160, (c, wd, h, t = null) => {
    c.fillStyle = '#0c1410'; c.fillRect(0, 0, wd, h);
    c.font = '700 92px "IBM Plex Mono", monospace'; c.fillStyle = '#ff5a3a'; c.shadowColor = '#ff3b1f'; c.shadowBlur = 10; c.textAlign = 'right'; c.textBaseline = 'middle';
    c.fillText(t === null ? '0.000' : t.toFixed(3), wd - 70, h / 2 + 4); c.shadowBlur = 0; c.font = '600 40px "IBM Plex Sans", sans-serif'; c.fillStyle = '#e8ecef'; c.fillText('с', wd - 24, h / 2 + 6);
  });
  const dm = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.044), new THREE.MeshBasicMaterial({ map: disp.tex })); dm.position.set(0, 0.038, 0.0555); tmr.add(dm);
  tmr.position.set(0.32, TABLE_Y, 0.16); tmr.rotation.y = -0.3; lab.add(tmr);
  lab.draggable(tmr, { normal: new THREE.Vector3(0, 1, 0), onStart(p) { this.o = tmr.position.clone().sub(p); }, onDrag(p) { const q = p.clone().add(this.o); tmr.position.set(Math.min(0.8, Math.max(-0.8, q.x)), TABLE_Y, Math.min(0.34, Math.max(-0.34, q.z))); } });
  const arrows = [I.arrow({ color: 0xd2382b }), I.arrow({ color: 0x2e9e4f }), I.arrow({ color: 0xd2382b }), I.arrow({ color: 0x2e9e4f })];
  arrows.forEach((a) => lab.add(a.group));

  // ---------- физика ----------
  const S = { s: 0, s0: 0, v: 0, t: 0, done: false };
  const g = () => PLANETS[P.planet];
  const dynam = () => atwood({ m1: P.m1, m2: P.m2, g: g(), Mp: PULLEYS[P.pul][1] });
  const ideal = () => atwood({ m1: P.m1, m2: P.m2, g: g() });
  // s — сол жүктің төмен жылжуы; шектеулер: төсенішке тию, блокқа жету
  const lims = () => [Math.max(-(YH0 - w[1].height - PAD), YH0 - YTOP), Math.min(YH0 - w[0].height - PAD, YTOP - YH0)];
  const clamp = (s) => { const [lo, hi] = lims(); return Math.min(hi, Math.max(lo, s)); };
  lab.onStep((dt) => {
    if (S.done) restart();
    const { a } = dynam(), [lo, hi] = lims();
    let t = S.t + dt;
    if (Math.abs(a) < 1e-12) { S.t = t; if (S.t > 3) finish(); return; }
    const edge = a > 0 ? hi : lo, tEnd = Math.sqrt((2 * (edge - S.s0)) / a); // жүк төсенішке тиетін дәл уақыт
    if (t >= tEnd) { t = tEnd; S.done = true; }
    S.t = t; S.s = S.s0 + (a * t * t) / 2; S.v = a * t;
    chS.push(1, S.t, Math.abs(S.s - S.s0));
    disp.redraw(S.t);
    if (S.done) finish();
  });
  const recs = [];
  function finish() {
    S.done = true; lab.pause();
    const s = Math.abs(S.s - S.s0);
    if (S.t > 0.05 && s > 0.01) { recs.push([Math.abs(P.m1 - P.m2) / (P.m1 + P.m2), (2 * s) / (S.t * S.t)]); chA.set(1, recs.slice()); }
  }
  function restart() { S.s = S.s0; S.v = 0; S.t = 0; S.done = false; chS.set(1, []); disp.redraw(null); }
  function draw() {
    const yL = YH0 - S.s, yR = YH0 + S.s;
    w[0].group.position.set(-R, yL, Z); w[1].group.position.set(R, yR, Z);
    legs[0].mesh.position.set(-R, PY, Z); legs[0].set(PY - yL - 0.004);
    legs[1].mesh.position.set(R, PY, Z); legs[1].set(PY - yR - 0.004);
    pulley.rotation.z = -S.s / R;
    // сызғыштың нөлі — ауыр жүктің астыңғы бетінің бастапқы деңгейінде
    const heavy = P.m1 >= P.m2 ? 0 : 1, x = heavy === 0 ? -R - 0.05 : R + 0.05;
    const y0 = heavy === 0 ? YH0 - S.s0 - w[0].height : YH0 + S.s0 - w[1].height;
    ruler.group.position.set(x, y0, Z - 0.035);
    const gg = g(), { T1, T2 } = dynam(), sc = 0.02;
    arrows.forEach((a) => (a.group.visible = P.vec));
    if (P.vec) {
      const c0 = new THREE.Vector3(-R - 0.03, yL + w[0].bottom / 2, Z + 0.025), c1 = new THREE.Vector3(R + 0.03, yR + w[1].bottom / 2, Z + 0.025);
      arrows[0].set(c0, new THREE.Vector3(0, -P.m1 * gg, 0), sc); arrows[1].set(c0, new THREE.Vector3(0, T1, 0), sc);
      arrows[2].set(c1, new THREE.Vector3(0, -P.m2 * gg, 0), sc); arrows[3].set(c1, new THREE.Vector3(0, T2, 0), sc);
    }
  }
  lab.onFrame(draw);
  function theory() {
    const { a } = ideal(), aa = Math.abs(a), pts = [];
    for (let t = 0; t <= 1.5001; t += 0.02) pts.push([t, (aa * t * t) / 2]);
    chS.set(0, pts.filter((p) => p[1] <= 0.5));
    chA.set(0, [[0, 0], [1, g()]]);
  }
  function changed(key) {
    if (key === 'vec') return;
    if (key === 'm1' || key === 'm2') buildWeights();
    if (key === 'planet') { recs.length = 0; chA.set(1, []); }
    if (key === 'pul') pMat.color.setHex(PULLEYS[P.pul][2]);
    lab.pause(); S.s0 = clamp(S.s0); restart(); theory();
  }
  function read() {
    const { a, T1 } = ideal(), s = Math.abs(S.s - S.s0);
    return { a: Math.abs(a), T: T1, t: S.t, s, am: S.t > 0.05 ? (2 * s) / (S.t * S.t) : null, v: Math.abs(S.v) };
  }
  lab.onReset(() => { restart(); });
  lab.view('Блок', { target: new THREE.Vector3(0, PY - 0.03, Z), r: 0.35, th: 0.1, ph: 1.5 });
  lab.view('Таймер', { target: () => tmr.position.clone().add(new THREE.Vector3(0, 0.04, 0)), r: 0.35, th: -0.3, ph: 1.3 });
  buildWeights(); theory(); restart(); draw();
}
