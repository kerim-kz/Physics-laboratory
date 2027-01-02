// Науадағы шар (Галилей тәжірибесі): көлбеу алюминий науамен болат шар домалайды; тоқтатқыш цилиндрге соғылғанда
// электрондық секундомер тоқтайды. a = 2s/t². Тұтас шар сырғанаусыз домалайды: a = (5/7) g sin α (науаның екі жиегіндегі
// тірек нүктелері мен үйкеліс шығыны ескерілмейді — 2D нұсқамен бірдей модель).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH, rollAccel, linfit } from '../physics.js';

export const meta = {
  title: 'Науадағы шардың үдеуі',
  view: { target: new THREE.Vector3(-0.02, TABLE_Y + 0.08, 0.05), r: 1.2, th: 0.18, ph: 1.25 },
  tip: '«Бастау» — шар босатылады · тоқтатқыш цилиндрді науа бойымен тышқанмен жылжытып, s-ті өзгерт',
};
const L = 1.2, XB = 0.62, R = 0.0125, S0 = 0.05, STROBE = 0.2;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'h', label: 'Науа ұшының биіктігі h', min: 4, max: 30, step: 1, value: 12, unit: 'см', digits: 0 },
    { type: 'range', key: 's', label: 'Тоқтатқыш цилиндрге дейінгі жол s', min: 0.2, max: 1.1, step: 0.05, value: 0.9, unit: 'м', digits: 2 },
    { type: 'check', key: 'strobe', label: 'Стробоскоп: шардың орны әр 0,2 с сайын', value: true },
  ], changed);
  lab.readouts([
    { key: 'sin', label: 'sin α = h / l', digits: 3 },
    { key: 't', label: 'Секундомер көрсетуі t', unit: 'с', digits: 3 },
    { key: 'a', label: 'Үдеу a = 2s / t²', unit: 'м/с²', digits: 3 },
    { key: 'v', label: 'Соңғы жылдамдық v = 2s / t', unit: 'м/с', digits: 2 },
    { key: 'at', label: 'Теория: a = (5/7) g sin α (домалау)', unit: 'м/с²', digits: 3 },
    { key: 'ag', label: 'Салыстыру: g sin α (үйкеліссіз сырғанау)', unit: 'м/с²', digits: 3 },
    { key: 'gm', label: 'Өлшенген a-дан g = 7a / (5 sin α)', unit: 'м/с²', digits: 2 },
  ], read);
  lab.charts();
  const chS = lab.chart({ title: 'Жол s(t) — стробоскоп нүктелері', x: { label: 't, с', min: 0, minSpan: 1 }, y: { label: 's, м', min: 0, max: 1.15 }, series: [{ name: 's = at²/2', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Шардың орны', color: '#d4531a', dots: true }] });
  const chT = lab.chart({ title: 'Жолдың уақыт квадратына тәуелділігі s(t²) — әр жіберу бір нүкте', x: { label: 't², с²', min: 0, minSpan: 1 }, y: { label: 's, м', min: 0, max: 1.15 }, series: [{ name: 's = (a/2)·t²', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшенген', color: '#111', dots: true }] });
  lab.note('Цилиндрді әр түрлі қашықтыққа қойып, шарды бірнеше рет жібер: s(t²) нүктелері бір түзудің бойында жатады, оның көлбеулігі a/2. Стробоскоптағы көрші орындардың арасы 1 : 3 : 5 : 7 … қатынасында артады (Галилей заңы).');

  // ---------- науа ----------
  const ramp = new THREE.Group(); lab.add(ramp);
  const alu = lab.MAT.metal('aluminum');
  const base = new THREE.Mesh(new THREE.BoxGeometry(L, 0.004, 0.04), alu); base.position.set(L / 2, -0.002, 0); ramp.add(base);
  for (const z of [-0.018, 0.018]) { const w = new THREE.Mesh(new THREE.BoxGeometry(L, 0.022, 0.004), alu); w.position.set(L / 2, 0.009, z); ramp.add(w); }
  // миллиметрлік шкала науаның алдыңғы қабырғасында (0 — шардың бастапқы орны)
  const sc = lab.MAT.drawTexture(4096, 64, (c, w, h) => {
    c.fillStyle = '#f3f1e9'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1a14';
    for (let mm = 0; mm <= 1200; mm += 5) { const x = (mm / 1200) * w, s = mm - S0 * 1000, big = s % 100 === 0, mid = s % 50 === 0; if (s < 0) continue; c.fillRect(x - 0.6, 0, 1.4, big ? 30 : mid ? 22 : 12); if (big) { c.font = '600 26px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.fillText(String(s / 1000).replace('.', ','), Math.min(w - 20, Math.max(20, x)), 58); } }
  });
  const scm = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.018), new THREE.MeshStandardMaterial({ map: sc.tex, roughness: 0.6 })); scm.position.set(L / 2, 0.009, 0.0205); ramp.add(scm);
  // босату тілшесі (старт)
  const gate = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.03, 0.036), lab.MAT.plastic(0xc62828)); gate.position.set(S0 + R + 0.002, 0.02, 0); ramp.add(gate);
  // тоқтатқыш цилиндр + датчик
  const stopper = new THREE.Group(); ramp.add(stopper);
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.034, 24), lab.MAT.metal('brass')); cyl.rotation.x = Math.PI / 2; cyl.position.set(0.014, 0.016, 0); stopper.add(cyl);
  const stopTag = lab.tag(stopper, '', new THREE.Vector3(0.01, 0.05, 0));
  // тірек: ағаш брусоктар бағанасы (жоғарғы ұшта)
  const support = new THREE.Group(); lab.add(support);
  // ---------- шар және стробоскоп елестері ----------
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 16), lab.MAT.metal('chrome')); lab.add(ball);
  const ghostM = new THREE.MeshStandardMaterial({ color: 0xd4531a, transparent: true, opacity: 0.45, roughness: 0.4, depthWrite: false });
  const ghosts = []; for (let i = 0; i < 20; i++) { const g = new THREE.Mesh(new THREE.SphereGeometry(R * 0.98, 20, 10), ghostM); g.userData.shadow = false; g.visible = false; lab.add(g); ghosts.push(g); }

  // ---------- электрондық секундомер ----------
  const tmr = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.11), lab.MAT.painted(0xd9d6cc, 0.5)); box.position.y = 0.035; tmr.add(box);
  const disp = lab.MAT.drawTexture(512, 160, (c, wd, h, t = null) => {
    c.fillStyle = '#0c1410'; c.fillRect(0, 0, wd, h);
    c.font = '700 92px "IBM Plex Mono", monospace'; c.fillStyle = '#ff5a3a'; c.shadowColor = '#ff3b1f'; c.shadowBlur = 10; c.textAlign = 'right'; c.textBaseline = 'middle';
    c.fillText(t === null ? '0.000' : t.toFixed(3), wd - 70, h / 2 + 4); c.shadowBlur = 0; c.font = '600 40px "IBM Plex Sans", sans-serif'; c.fillStyle = '#e8ecef'; c.fillText('с', wd - 24, h / 2 + 6);
  });
  const dm = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.044), new THREE.MeshBasicMaterial({ map: disp.tex })); dm.position.set(0, 0.038, 0.0555); tmr.add(dm);
  tmr.position.set(0.3, TABLE_Y, 0.27); tmr.rotation.y = -0.2; lab.add(tmr);
  const wires = [0, 1].map(() => { const w = I.wire({ color: 0x1d1f22, slack: 1.15, radius: 0.0012 }); lab.add(w.group); return w; });

  // ---------- геометрия ----------
  let sinA = 0, cosA = 1, top = new THREE.Vector3();
  const along = (s) => top.clone().add(new THREE.Vector3(s * cosA, -s * sinA, 0)); // науа түбіндегі нүкте
  const ballPos = (s) => along(S0 + s).add(new THREE.Vector3(R * sinA, R * cosA, 0));
  function layout() {
    sinA = P.h / 100 / L; cosA = Math.sqrt(1 - sinA * sinA);
    top.set(XB - L * cosA, TABLE_Y + 0.004 + P.h / 100, 0);
    ramp.position.copy(top); ramp.rotation.z = -Math.asin(sinA);
    while (support.children.length) support.remove(support.children[0]);
    // тірек ағаш брусоктардан: биіктігі h-қа сай
    const hh = P.h / 100 + 0.002, bw = lab.MAT.wood({ tone: [176, 128, 80] });
    const blk = new THREE.Mesh(new THREE.BoxGeometry(0.06, hh, 0.07), bw); blk.position.set(top.x + 0.03, TABLE_Y + hh / 2, 0); support.add(blk);
    stopper.position.set(S0 + P.s + R, 0, 0);
    stopTag.set(`s = ${fmt(P.s, 2)} м`);
  }
  // ---------- күй ----------
  const S = { t: 0, x: 0, v: 0, done: false, tStop: null };
  const a = () => rollAccel(sinA);
  lab.onStep((dt) => {
    if (S.done) { S.t = 0; S.x = 0; S.done = false; S.tStop = null; } // «Бастау» қайта басылды — жаңа жіберу
    S.t += dt; S.x = 0.5 * a() * S.t * S.t; S.v = a() * S.t;
    if (S.x >= P.s) {
      // соғылу сәті: секундомер тоқтайды (дәл уақыт)
      S.tStop = Math.sqrt((2 * P.s) / a()); S.x = P.s; S.v = 0; S.done = true; S.t = S.tStop;
      record();
      lab.pause();
    }
    chS.set(1, strobePts());
    disp.redraw(S.done ? S.tStop : S.t);
  });
  function strobePts() { const pts = []; for (let t = 0; t <= S.t + 1e-9; t += STROBE) pts.push([t, Math.min(P.s, 0.5 * a() * t * t)]); return pts; }
  const recs = [];
  function record() {
    const t = Math.round(S.tStop * 1000) / 1000;
    const k = `${P.h}|${P.s}`; if (!recs.some((r) => r.k === k)) { recs.push({ k, h: P.h, p: [t * t, P.s] }); theoryT(); }
  }
  function theoryT() {
    chT.set(1, recs.filter((r) => r.h === P.h).map((r) => r.p));
    const A = a(), tm = Math.sqrt((2 * 1.1) / A); chT.set(0, [[0, 0], [tm * tm, 1.1]]);
  }
  lab.onFrame(() => {
    const p = ballPos(S.x); ball.position.copy(p); ball.rotation.z = -S.x / R;
    gate.rotation.z = lab.clock.running || S.t > 0 ? -1.2 : 0; gate.position.y = lab.clock.running || S.t > 0 ? 0.035 : 0.02;
    ghosts.forEach((g, i) => { const t = (i + 1) * STROBE; const on = P.strobe && t <= S.t + 1e-9 && 0.5 * a() * t * t < P.s; g.visible = on; if (on) g.position.copy(ballPos(0.5 * a() * t * t)).add(new THREE.Vector3(0, 0, 0)); });
    const sp = stopper.getWorldPosition(new THREE.Vector3()), gp = gate.getWorldPosition(new THREE.Vector3());
    wires[0].set(gp.clone().add(new THREE.Vector3(0, 0.015, 0.02)), tmr.position.clone().add(new THREE.Vector3(-0.07, 0.05, -0.055)), TABLE_Y);
    wires[1].set(sp.clone().add(new THREE.Vector3(0.01, 0.03, 0.02)), tmr.position.clone().add(new THREE.Vector3(0.07, 0.05, -0.055)), TABLE_Y);
  });
  // цилиндрді науа бойымен сүйреу
  lab.draggable(stopper, {
    normal: new THREE.Vector3(0, 0, 1),
    onStart() { lab.pause(); },
    onDrag(p) { const s = Math.round(Math.min(1.1, Math.max(0.2, (p.x - top.x) / cosA - S0 - R)) * 20) / 20; if (s !== P.s) { lab.setP('s', s); P.s = s; changed('s'); } },
  });
  function reset() { lab.pause(); S.t = 0; S.x = 0; S.v = 0; S.done = false; S.tStop = null; disp.redraw(null); chS.set(1, []); }
  function changed(key) {
    if (key === 'strobe') return;
    layout(); reset();
    const A = a(), T = Math.sqrt((2 * P.s) / A), th = []; for (let i = 0; i <= 60; i++) { const t = (T * i) / 60; th.push([t, 0.5 * A * t * t]); } chS.set(0, th);
    theoryT();
  }
  lab.onReset(() => reset());
  function read() {
    const t = S.tStop, A = a();
    const fit = recs.filter((r) => r.h === P.h);
    return {
      sin: sinA, t: S.done ? t : S.t > 0 ? S.t : null,
      a: S.done ? (2 * P.s) / (t * t) : null, v: S.done ? (2 * P.s) / t : null,
      at: A, ag: G_EARTH * sinA,
      gm: fit.length >= 2 ? (7 * 2 * linfit(fit.map((r) => r.p[0]), fit.map((r) => r.p[1])).k) / (5 * sinA) : S.done ? (7 * ((2 * P.s) / (t * t))) / (5 * sinA) : null,
    };
  }
  lab.view('Секундомер', { target: () => tmr.position.clone().add(new THREE.Vector3(0, 0.04, 0)), r: 0.35, th: -0.2, ph: 1.25 });
  lab.view('Науа бойымен', { target: () => along(S0 + P.s / 2), r: 0.75, th: 0.9, ph: 1.3 });
  changed();
}
