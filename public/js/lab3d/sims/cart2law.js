// Ньютонның II заңы: арбаша үстелдің шетіндегі блок арқылы асылған жүкпен тартылады.
// M a = T − μMg, m a = mg − T ⇒ a = (m − μM)g/(M + m). Күш датчигі жіптің керілуін T өлшейді.
// Тикер-таймер таспаға әр 0,1 с сайын нүкте қояды: көрші аралықтардың айырмасы Δs = aT² (T = 0,1 с).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH, cartHanging } from '../physics.js';

export const meta = {
  title: 'Ньютонның II заңы: арбаша мен жүк',
  view: { target: new THREE.Vector3(0.2, TABLE_Y - 0.08, 0.05), r: 1.85, th: 0.3, ph: 1.08 },
  tip: '«Бастау» — арбаша босатылады · арбашаны тышқанмен жол бойымен жылжытып, бастапқы орнын таңда',
};
const Z = 0.05, M_CART = 0.4, MU = 0.003, TICK = 0.1, PR = 0.025, PX = 0.9, XEND = 0.64, TRAVEL = 0.6, XH = -0.42;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'M', label: 'Арбаша + үстіндегі жүктер M', min: 0.4, max: 2, step: 0.2, value: 0.8, unit: 'кг', digits: 1 },
    { type: 'range', key: 'mh', label: 'Асылған жүктің массасы m', min: 20, max: 200, step: 10, value: 80, unit: 'г', digits: 0 },
    { type: 'check', key: 'fr', label: 'Домалау үйкелісі (μ = 0,003)', value: true },
    { type: 'check', key: 'vec', label: 'Күш векторлары (1 Н = 10 см)', value: true },
  ], changed);
  lab.readouts([
    { key: 'F', label: 'Күш датчигі: арбашаға әсер ететін күш F', unit: 'Н', digits: 3 },
    { key: 'a', label: 'Таспа бойынша үдеу a = Δs / T²', unit: 'м/с²', digits: 3 },
    { key: 'Fm', label: 'F / M', unit: 'м/с²', digits: 3 },
    { key: 't', label: 'Уақыт', unit: 'с', digits: 2 },
    { key: 'v', label: 'Жылдамдық', unit: 'м/с', digits: 2 },
  ], read);
  lab.charts();
  const chV = lab.chart({ title: 'Арбашаның жылдамдығы v(t)', x: { label: 't, с', min: 0, max: 2.5 }, y: { label: 'v, м/с', min: 0, minSpan: 1 }, series: [{ name: 'v = at', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшеу', color: '#1f6feb' }] });
  const chA = lab.chart({ title: 'Үдеудің күшке тәуелділігі a(F), M = const', x: { label: 'F, Н', min: 0, max: 2 }, y: { label: 'a, м/с²', min: 0, minSpan: 1 }, series: [{ name: 'a = F/M', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Таспа бойынша', color: '#d4531a', dots: true }] });
  lab.note('Асылған жүкті өзгертіп, бірнеше рет өлше: a(F) нүктелері бір түзудің бойында жатады, көлбеулігі 1/M. Үйкеліс қосулы болса, нүктелер түзуден сәл төмен түседі (a = (F − μMg)/M).');

  // ---------- жол, блок, тикер-таймер ----------
  const XL = -0.52, L = PX - 0.03 - XL;
  const track = I.surfacePlate('metal', { L, W: 0.1, T: 0.008 }); track.group.position.set(XL + L / 2, TABLE_Y, Z); lab.add(track.group);
  const stop = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.035, 0.1), lab.MAT.rubber(0x8b1c1c)); stop.position.set(XEND + 0.135, TABLE_Y + 0.025, Z); lab.add(stop);
  const ruler = I.ruler({ length: 1.0, vertical: false }); ruler.group.position.set(-0.35, TABLE_Y + 0.0005, Z + 0.075); lab.add(ruler.group);
  const ct = I.cart(); lab.add(ct.group);
  const yHook = TABLE_Y + track.T + ct.hookY; // жіп көлденең — арбаша ілгегінің биіктігінде
  // блок үстелдің шетіне қысқышпен бекітілген
  const clampB = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.05), lab.MAT.painted(0x3a4249, 0.6)); clampB.position.set(PX - 0.01, TABLE_Y - 0.02, Z - 0.05); lab.add(clampB);
  const pBracket = new THREE.Mesh(new THREE.BoxGeometry(0.012, yHook - TABLE_Y + 0.02, 0.03), lab.MAT.metal('aluminum')); pBracket.position.set(PX, (yHook + TABLE_Y) / 2 - 0.01, Z - 0.02); lab.add(pBracket);
  const pulley = new THREE.Group(); pulley.position.set(PX, yHook - PR, Z); lab.add(pulley);
  const pw = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, 0.01, 48), lab.MAT.plastic(0xe8e4da, 0.45)); pw.rotation.x = Math.PI / 2; pulley.add(pw);
  const pmk = new THREE.Mesh(new THREE.BoxGeometry(0.004, PR * 1.7, 0.001), lab.MAT.plastic(0xc0392b)); pmk.position.z = 0.0056; pulley.add(pmk);
  const pArc = new THREE.Mesh(new THREE.TorusGeometry(PR + 0.0006, 0.0006, 6, 24, Math.PI / 2), lab.MAT.thread()); pArc.position.copy(pulley.position); lab.add(pArc);
  // тикер-таймер
  const tt = new THREE.Group();
  const ttB = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.08), lab.MAT.painted(0x3a4148, 0.5)); ttB.position.y = 0.025; tt.add(ttB);
  const ttL = lab.MAT.drawTexture(256, 96, (c, w, h) => { c.fillStyle = '#e8ecef'; c.font = '700 44px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ТТ · 10 Гц', w / 2, h / 2); });
  const ttLm = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.03), new THREE.MeshBasicMaterial({ map: ttL.tex, transparent: true })); ttLm.position.set(0, 0.03, 0.0405); tt.add(ttLm);
  tt.position.set(XH - 0.03, TABLE_Y + track.T, Z); lab.add(tt);
  const tapeY = TABLE_Y + track.T + 0.012;
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.02), new THREE.MeshStandardMaterial({ color: 0xf4efe1, roughness: 0.9, side: THREE.DoubleSide })); tape.rotation.x = -Math.PI / 2; tape.userData.shadow = false; lab.add(tape);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.022, 32), new THREE.MeshStandardMaterial({ color: 0xf4efe1, roughness: 0.9 })); roll.rotation.x = Math.PI / 2; roll.position.set(XH - 0.12, TABLE_Y + 0.03, Z); lab.add(roll);
  const MAXD = 40, dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.0018, 10), new THREE.MeshBasicMaterial({ color: 0x141414 }), MAXD);
  dots.count = 0; dots.userData.shadow = false; dots.frustumCulled = false; lab.add(dots);
  // күш датчигі (арбашаның алдында), үстінде сандық дисплей
  const sens = new THREE.Group();
  const sb = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.04), lab.MAT.plastic(0xe7b92f, 0.45)); sens.add(sb);
  const sd = lab.MAT.drawTexture(256, 96, (c, w, h, F = 0) => { c.fillStyle = '#0c1410'; c.fillRect(0, 0, w, h); c.font = '700 60px "IBM Plex Mono", monospace'; c.fillStyle = '#5aff8a'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(F.toFixed(3), w - 50, h / 2 + 2); c.font = '700 36px "IBM Plex Sans", sans-serif'; c.fillText('Н', w - 12, h / 2 + 4); });
  const sdm = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.019), new THREE.MeshBasicMaterial({ map: sd.tex })); sdm.position.set(0, 0.024, 0.0); sdm.rotation.x = -0.6;
  const sdBox = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.024, 0.012), lab.MAT.plastic(0x1d2226)); sdBox.position.set(0, 0.024, -0.007); sdBox.rotation.x = -0.6;
  sdm.position.z = 0.0; sens.add(sdBox, sdm);
  const sHook = new THREE.Mesh(new THREE.TorusGeometry(0.004, 0.001, 8, 16), lab.MAT.metal('steel')); sHook.position.set(0.021, 0, 0); sHook.rotation.x = Math.PI / 2; sens.add(sHook);
  lab.add(sens);
  const threadH = I.string(1); threadH.mesh.rotation.z = Math.PI / 2; lab.add(threadH.mesh);
  const threadV = I.string(1); lab.add(threadV.mesh);
  let hw = null, wts = null;
  function buildWeights() {
    if (wts) ct.group.remove(wts.group);
    wts = I.weightStack(P.M - M_CART); wts.group.position.y = ct.topY; ct.group.add(wts.group);
    if (hw) lab.scene.remove(hw.group);
    hw = I.hookMass(P.mh / 1000, 0.0125); lab.add(hw.group);
  }
  const aT = I.arrow({ color: 0x2e9e4f }), aG = I.arrow({ color: 0xd2382b }), aT2 = I.arrow({ color: 0x2e9e4f });
  [aT, aG, aT2].forEach((a) => lab.add(a.group));
  lab.draggable(ct.group, {
    normal: new THREE.Vector3(0, 1, 0),
    onStart(p) { this.x0 = S.x0; this.px = p.x; },
    onDrag(p) { if (S.t > 0 && !S.done) return; S.x0 = Math.min(XEND - 0.1, Math.max(XEND - TRAVEL, this.x0 + p.x - this.px)); restart(); },
  });

  // ---------- физика ----------
  const S = { x0: XEND - TRAVEL, s: 0, v: 0, t: 0, done: false, ticks: [] };
  const dyn = () => cartHanging({ M: P.M, m: P.mh / 1000, mu: P.fr ? MU : 0 });
  lab.onStep((dt) => {
    if (S.done) restart();
    const { a } = dyn(), len = XEND - S.x0;
    if (a <= 0) { S.t += dt; if (S.t > 2) finish(); return; }
    let t = S.t + dt; const tEnd = Math.sqrt((2 * len) / a);
    if (t >= tEnd) { t = tEnd; S.done = true; }
    // тикер нүктелері: әр 0,1 с сайын (дәл уақыттарда)
    while ((S.ticks.length) * TICK <= t + 1e-9 && S.ticks.length < MAXD) { const ti = S.ticks.length * TICK; S.ticks.push((a * ti * ti) / 2); }
    S.t = t; S.s = (a * t * t) / 2; S.v = a * t;
    ct.roll(S.s - (S.sPrev || 0)); S.sPrev = S.s;
    chV.push(1, S.t, S.v);
    if (S.done) finish();
  });
  const recs = [];
  function tapeA() { const n = S.ticks.length; if (n < 3) return null; const s = S.ticks; return ((s[n - 1] - s[n - 2]) - (s[n - 2] - s[n - 3])) / (TICK * TICK); }
  function finish() {
    S.done = true; lab.pause();
    const a = tapeA(); if (a !== null) { recs.push([dyn().T, a]); chA.set(1, recs.slice()); }
  }
  function restart() { S.s = 0; S.sPrev = 0; S.v = 0; S.t = 0; S.done = false; S.ticks = []; chV.set(1, []); }
  const m4 = new THREE.Matrix4();
  function draw() {
    const xc = S.x0 + S.s; // арбаша центрі
    ct.group.position.set(xc, TABLE_Y + track.T, Z);
    const front = xc + ct.L / 2, back = xc - ct.L / 2;
    sens.position.set(front + 0.018, yHook, Z);
    const hx = front + 0.04; // датчик ілгегі
    // датчик: қозғалыс кезінде T = m(g − a); арбаша ұсталып тұрғанда не тірекке тірелгенде T = mg
    const { T } = dyn(), Ts = S.t > 0 && !S.done ? T : (P.mh / 1000) * G_EARTH;
    sd.redraw(Ts);
    // жіп: датчиктен блокқа, блоктан жүкке
    threadH.mesh.position.set(hx, yHook, Z); threadH.set(PX - hx); // rotation.z = π/2: жіп +x бағытында
    const yw = TABLE_Y - 0.02 - S.s; // жүктің ілгегі
    hw.group.position.set(PX + PR, yw, Z);
    threadV.mesh.position.set(PX + PR, yHook - PR, Z); threadV.set(yHook - PR - yw);
    pulley.rotation.z = -S.s / PR;
    // таспа: орамнан → таймер → арбашаның артына
    const x1 = XH - 0.12, x2 = back - 0.004;
    tape.scale.x = x2 - x1; tape.position.set((x1 + x2) / 2, tapeY, Z);
    dots.count = S.ticks.length;
    S.ticks.forEach((si, i) => { m4.makeRotationX(-Math.PI / 2); m4.setPosition(XH + (S.s - si), tapeY + 0.0005, Z); dots.setMatrixAt(i, m4); });
    dots.instanceMatrix.needsUpdate = true;
    [aT, aG, aT2].forEach((a) => (a.group.visible = P.vec));
    if (P.vec) {
      const sc = 0.1;
      aT.set(new THREE.Vector3(hx + 0.01, yHook, Z + 0.03), new THREE.Vector3(Ts, 0, 0), sc);
      aT2.set(new THREE.Vector3(PX + PR + 0.03, yw - 0.01, Z), new THREE.Vector3(0, Ts, 0), sc);
      aG.set(new THREE.Vector3(PX + PR + 0.03, yw - 0.01, Z), new THREE.Vector3(0, -(P.mh / 1000) * G_EARTH, 0), sc);
    }
  }
  lab.onFrame(draw);
  function theory() {
    const { a } = dyn(), pts = [];
    for (let t = 0; t <= 2.5001; t += 0.05) { if ((a * t * t) / 2 > XEND - S.x0) { pts.push([Math.sqrt((2 * (XEND - S.x0)) / a), Math.sqrt(2 * a * (XEND - S.x0))]); break; } pts.push([t, a * t]); }
    chV.set(0, pts); chA.set(0, [[0, 0], [2, 2 / P.M]]);
  }
  function changed(key) {
    if (key === 'vec') return;
    if (key === 'M') { recs.length = 0; chA.set(1, []); }
    if (key === 'M' || key === 'mh') buildWeights();
    lab.pause(); restart(); theory();
  }
  function read() {
    const { T } = dyn();
    return { F: T, a: tapeA(), Fm: T / P.M, t: S.t, v: S.v };
  }
  lab.onReset(() => { restart(); });
  lab.view('Таспа', { target: new THREE.Vector3(XH + 0.2, tapeY, Z), r: 0.45, th: 0, ph: 0.55 });
  lab.view('Күш датчигі', { target: () => sens.position.clone(), r: 0.25, th: 0.2, ph: 1.0 });
  lab.view('Блок және жүк', { target: new THREE.Vector3(PX, TABLE_Y - 0.2, Z), r: 0.9, th: 0.5, ph: 1.45 });
  buildWeights(); theory(); restart(); draw();
}
