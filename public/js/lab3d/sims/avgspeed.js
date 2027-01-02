// Орташа жылдамдық: жол макеті үстелде, жолдың екі бөлігі әртүрлі жылдамдықпен жүріледі. v_орт = (s₁ + s₂)/(t₁ + t₂).
// Жол белгілері (км) масштабпен; автокөлік көрнекілік үшін масштабсыз. Уақыт жылдамдатылған: 1 сағат ↔ 4 с.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { avgSpeed } from '../physics.js';

export const meta = {
  title: 'Орташа жылдамдық',
  view: { target: new THREE.Vector3(-0.02, TABLE_Y + 0.05, 0.0), r: 1.7, th: 0.0, ph: 0.85 },
  tip: '«Бастау» — автокөлік жолға шығады (1 сағат = 4 с) · жол бөліктерінің ұзындығы мен жылдамдықтарды өзгертіп, орташа жылдамдықты (v₁ + v₂)/2-мен салыстыр',
};
const Y = TABLE_Y, RL = 1.5, X0 = -0.72, HOUR = 4;
const hm = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} сағ ${String(m % 60).padStart(2, '0')} мин`; };

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 's1', label: 'Бірінші бөлік s₁', min: 10, max: 120, step: 5, value: 60, unit: 'км', digits: 0 },
    { type: 'range', key: 'v1', label: 'Бірінші бөліктегі жылдамдық v₁', min: 20, max: 120, step: 5, value: 90, unit: 'км/сағ', digits: 0 },
    { type: 'range', key: 's2', label: 'Екінші бөлік s₂', min: 10, max: 120, step: 5, value: 60, unit: 'км', digits: 0 },
    { type: 'range', key: 'v2', label: 'Екінші бөліктегі жылдамдық v₂', min: 20, max: 120, step: 5, value: 45, unit: 'км/сағ', digits: 0 },
  ], changed);
  lab.readouts([
    { key: 't1', label: 't₁ = s₁/v₁', unit: 'сағ', digits: 2 },
    { key: 't2', label: 't₂ = s₂/v₂', unit: 'сағ', digits: 2 },
    { key: 'vavg', label: 'v_орт = (s₁ + s₂)/(t₁ + t₂)', unit: 'км/сағ', digits: 1 },
    { key: 'mean', label: '(v₁ + v₂)/2 (қате тәсіл)', unit: 'км/сағ', digits: 1 },
    { key: 'clock', label: 'Жолдағы уақыт' },
    { key: 's', label: 'Жүрген жолы', unit: 'км', digits: 1 },
  ], read);
  lab.charts();
  const ch1 = lab.chart({ title: 'Жүрілген жол s(t)', x: { label: 't, сағ', min: 0, span: 1 }, y: { label: 's, км', min: 0, minSpan: 50 }, series: [{ name: 'Теория', color: '#8a94a0', width: 1.5 }, { name: 'v_орт бойынша', color: '#2e7d32', dash: [6, 4], width: 1.5 }, { name: 'Қозғалыс', color: '#d4531a', width: 2.5 }] });
  const ch2 = lab.chart({ title: 'Жылдамдық v(t)', x: { label: 't, сағ', min: 0, span: 1 }, y: { label: 'v, км/сағ', min: 0, max: 130 }, series: [{ name: 'v(t)', color: '#1f6feb', width: 2 }, { name: 'v_орт', color: '#2e7d32', dash: [6, 4], width: 1.5 }, { name: '(v₁ + v₂)/2', color: '#d2382b', dash: [2, 4], width: 1.5 }] });
  lab.note('Орташа жылдамдық — бүкіл жолдың бүкіл уақытқа қатынасы. Жылдамдықтардың арифметикалық ортасы тек екі бөліктегі уақыттар тең болғанда ғана дұрыс шығады. Баяу бөлікте автокөлік ұзағырақ жүреді, сондықтан орташа жылдамдық баяу жылдамдыққа жақынырақ.');
  const c = () => avgSpeed(P);

  // ---------- жол макеті ----------
  const bed = new THREE.Mesh(new THREE.BoxGeometry(RL + 0.12, 0.012, 0.3), lab.MAT.painted(0x5f7f4a, 0.9)); bed.position.set(0, Y + 0.006, 0); lab.add(bed);
  let kpm = 160; // км / модель-метр
  const roadT = lab.MAT.drawTexture(4096, 256, (cx, w, h) => {
    const s1 = P.s1, s2 = P.s2, ppk = w / (RL * kpm), x1 = ((X0 + RL / 2) / RL) * w, xm = x1 + s1 * ppk, x2 = xm + s2 * ppk;
    cx.fillStyle = '#3b3f44'; cx.fillRect(0, 0, w, h);
    cx.fillStyle = 'rgba(31,111,235,.45)'; cx.fillRect(x1, 0, xm - x1, h); cx.fillStyle = 'rgba(230,120,20,.45)'; cx.fillRect(xm, 0, x2 - xm, h);
    cx.fillStyle = 'rgba(255,255,255,.85)'; cx.fillRect(0, 10, w, 6); cx.fillRect(0, h - 16, w, 6);
    for (let x = 0; x < w; x += 90) cx.fillRect(x, h / 2 - 3, 50, 6);
    cx.fillStyle = '#ffd84a'; cx.font = '700 34px "IBM Plex Mono", monospace'; cx.textAlign = 'center';
    const step = kpm <= 100 ? 10 : 20; for (let k = 0; x1 + k * ppk <= x2 + 1; k += step) { const x = x1 + k * ppk; cx.fillRect(x - 2, 18, 4, 30); cx.fillText(`${k}`, x, 80); }
    cx.fillStyle = '#fff'; cx.fillRect(xm - 4, 0, 8, h); cx.fillRect(x2 - 6, 0, 12, h);
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(RL + 0.08, 0.16), new THREE.MeshStandardMaterial({ map: roadT.tex, roughness: 0.85 })); road.rotation.x = -Math.PI / 2; road.position.set(0, Y + 0.0125, 0); lab.add(road);
  const xOf = (km) => X0 + km / kpm;
  const sign = (txt) => { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.06, 8), lab.MAT.painted(0x555555, 0.5)); p.position.y = 0.03; g.add(p); lab.add(g); const t = lab.tag(g, txt, new THREE.Vector3(0, 0.07, 0)); return { g, t }; };
  const sgA = sign('A'), sgM = sign(''), sgB = sign('B');
  const scaleTag = lab.tag(bed, '', new THREE.Vector3(-RL / 2 + 0.1, 0.03, 0.15));
  // автокөлік
  const car = new THREE.Group(); car.scale.setScalar(1.6); lab.add(car);
  const paint = lab.MAT.painted(0x1565c0, 0.3);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.011, 0.019), paint); body.position.y = 0.0095; car.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.009, 0.017), lab.MAT.painted(0x1b2a36, 0.1)); cab.position.set(-0.003, 0.019, 0); car.add(cab);
  for (const x of [-0.014, 0.014]) for (const z of [-0.0095, 0.0095]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 16), lab.MAT.rubber()); w.rotation.x = Math.PI / 2; w.position.set(x, 0.0055, z); car.add(w); }
  const carTag = lab.tag(car, '', new THREE.Vector3(0, 0.045, 0));
  // сағат (жолдағы уақыт) және спидометр
  const clock = new THREE.Group(); clock.position.set(-0.45, Y, -0.24); clock.rotation.y = 0.15; lab.add(clock);
  const face = lab.MAT.drawTexture(512, 512, (cx, w, h) => {
    cx.fillStyle = '#f6f3ea'; cx.beginPath(); cx.arc(w / 2, h / 2, w / 2 - 6, 0, 7); cx.fill(); cx.lineWidth = 14; cx.strokeStyle = '#2f3a44'; cx.stroke();
    cx.fillStyle = '#1b1a14'; cx.font = '700 52px "IBM Plex Sans", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; cx.fillText(String(i), w / 2 + Math.sin(a) * 190, h / 2 - Math.cos(a) * 190); }
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, r1 = i % 5 ? 228 : 218; cx.fillRect(w / 2 + Math.sin(a) * r1 - 2, h / 2 - Math.cos(a) * r1 - 2, 4, 4); }
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.015, 48), [lab.MAT.painted(0x2f3a44, 0.4), new THREE.MeshStandardMaterial({ map: face.tex, roughness: 0.6 }), lab.MAT.painted(0x2f3a44, 0.4)]);
  disc.rotation.x = Math.PI / 2; disc.position.set(0, 0.11, 0); clock.add(disc); // бет алға (+z) қарайды
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.04), lab.MAT.painted(0x2f3a44, 0.4)); stand.position.y = 0.02; clock.add(stand);
  const hand = (len, wd, col) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(wd, len, 0.002), lab.MAT.painted(col, 0.4)); m.position.y = len / 2; g.add(m); g.position.set(0, 0.11, 0.0095); clock.add(g); return g; };
  const hH = hand(0.035, 0.005, 0x1b1a14), hM = hand(0.055, 0.003, 0x1b1a14);
  lab.tag(clock, 'Жолдағы уақыт', new THREE.Vector3(0, 0.2, 0));
  const spd = I.meter({ kind: 'v', max: 140, minor: 5, labels: 20, unitLabel: 'км/сағ' }); spd.group.position.set(0.5, Y, -0.22); spd.group.rotation.y = -0.2; lab.add(spd.group);
  lab.tag(spd.group, 'Спидометр', new THREE.Vector3(0, 0.14, 0));

  // ---------- күй ----------
  const S = { t: 0, s: 0, done: false, hist: [], vh: [] };
  const vAt = (s) => (s < P.s1 ? P.v1 : P.v2);
  function layout() {
    kpm = [100, 160, 200].find((k) => (P.s1 + P.s2) / k < RL * 0.95) || 200;
    roadT.redraw(); scaleTag.set(`Масштаб: модельдегі 1 см = ${fmt(kpm / 100, 1)} км`);
    sgA.g.position.set(xOf(0), Y + 0.012, -0.095); sgM.g.position.set(xOf(P.s1), Y + 0.012, -0.095); sgB.g.position.set(xOf(P.s1 + P.s2), Y + 0.012, -0.095);
    sgM.t.set(`v₁ = ${P.v1} → v₂ = ${P.v2} км/сағ`); sgA.t.set('A'); sgB.t.set('B');
  }
  function init() { Object.assign(S, { t: 0, s: 0, done: false, hist: [[0, 0]], vh: [] }); ch1.set(2, S.hist); theory(); draw(); }
  lab.onStep((dt) => {
    if (S.done) init();
    const L = P.s1 + P.s2; let h = dt / HOUR;
    // бөліктер шекарасын дәл өту
    while (h > 1e-9 && S.s < L) { const v = vAt(S.s), lim = S.s < P.s1 ? P.s1 : L, need = (lim - S.s) / v, d = Math.min(h, need); S.s += v * d; S.t += d; h -= d; if (d === need) S.s = lim; }
    S.hist.push([S.t, S.s]); ch1.set(2, S.hist);
    if (S.s >= L - 1e-9) { S.done = true; lab.pause(); }
    draw();
  });
  function draw() {
    car.position.set(xOf(S.s), Y + 0.0125, 0.035); // автокөліктің ортасы — оның жолдағы орны
    const v = S.done ? 0 : S.s > 0 || lab.clock.running ? vAt(S.s) : 0; spd.update(v, 0.05);
    carTag.set(S.done ? 'B нүктесіне жетті' : `${v} км/сағ`);
    hM.rotation.z = -((S.t * 60) % 60) / 60 * Math.PI * 2; hH.rotation.z = -((S.t % 12) / 12) * Math.PI * 2;
  }
  function theory() {
    const r = c(), T = r.t1 + r.t2;
    ch1.set(0, [[0, 0], [r.t1, P.s1], [T, P.s1 + P.s2]]); ch1.set(1, [[0, 0], [T, P.s1 + P.s2]]);
    ch2.set(0, [[0, P.v1], [r.t1, P.v1], [r.t1, P.v2], [T, P.v2]]); ch2.set(1, [[0, r.v], [T, r.v]]); ch2.set(2, [[0, r.mean], [T, r.mean]]);
  }
  lab.onFrame(() => draw());
  function changed() { lab.pause(); layout(); init(); }
  lab.onReset(() => { layout(); init(); });
  function read() { const r = c(); return { t1: r.t1, t2: r.t2, vavg: r.v, mean: r.mean, clock: `${hm(S.t)} (барлығы ${hm(r.t1 + r.t2)})`, s: S.s }; }
  lab.view('Автокөлік', { target: () => car.position.clone(), r: 0.35, th: -0.5, ph: 1.1 });
  lab.view('Сағат пен спидометр', { target: new THREE.Vector3(0.02, Y + 0.1, -0.22), r: 1.35, th: 0.0, ph: 1.35 });
  layout(); init();
}
