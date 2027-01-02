// Дененің салмағы және салмақсыздық: лифттегі еден таразысы. P = m(g + a) (үдеу жоғары оң).
// Қозғалыс кестелері 2D нұсқамен бірдей: [ұзақтық, үдеу]: көтерілу/түсу ±2 м/с², еркін түсу (сынақ мұнарасы) a = −g, тежелу +2g.
// Шахта макеті 1 : 40 масштабта, лифт орны нақты y(t)-дан есептеледі.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { liftPhase } from '../physics.js';

export const meta = {
  title: 'Лифттегі салмақ: асқын салмақ және салмақсыздық',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.3, 0), r: 1.35, th: 0.35, ph: 1.35 },
  tip: '«Бастау» бас: лифт жылдамдағанда, бірқалыпты қозғалғанда және тежелгенде таразы нені көрсетеді? Салмақсыздық қашан болады?',
};
const Y = TABLE_Y, g = 9.81, SC = {
  up: ['Жоғары көтерілу', [[1, 0], [1.6, 2], [2.4, 0], [1.6, -2], [1, 0]]],
  down: ['Төмен түсу', [[1, 0], [1.6, -2], [2.4, 0], [1.6, 2], [1, 0]]],
  fall: ['Еркін түсу (сынақ мұнарасы)', [[1, 0], [2.2, -g], [1.1, 2 * g], [1, 0]]],
};
export const phase = (sc, t) => liftPhase(SC[sc][1], t);
const K = 1 / 40, SH = 0.62, CW = 0.14, CH = 0.11, CD = 0.12; // макет масштабы, шахта биіктігі, кабина өлшемдері

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'sc', label: 'Қозғалыс', value: 'up', options: Object.keys(SC).map((k) => [k, SC[k][0]]) },
    { type: 'range', key: 'm', label: 'Адамның массасы m', min: 30, max: 90, step: 5, value: 50, unit: 'кг', digits: 0 },
  ], () => { lab.pause(); init(); });
  const S = { t: 0, done: false };
  const state = (f) => (Math.abs(f.a) < 1e-6 ? (Math.abs(f.v) < 1e-6 ? 'тыныштық: P = mg' : 'бірқалыпты қозғалыс: P = mg') : f.a > 0 ? 'асқын салмақ: P > mg' : f.a <= -g + 1e-6 ? 'САЛМАҚСЫЗДЫҚ: P = 0' : 'салмақ кеміді: P < mg');
  lab.readouts([
    { key: 'a', label: 'Лифттің үдеуі (жоғары +)', unit: 'м/с²', digits: 2 },
    { key: 'v', label: 'Лифттің жылдамдығы', unit: 'м/с', digits: 2 },
    { key: 'P', label: 'Салмақ P = m(g + a)', unit: 'Н', digits: 0 },
    { key: 'kg', label: 'Таразы көрсетуі P / g', unit: 'кг', digits: 1 },
    { key: 'st', label: 'Күй' },
  ], () => { const f = phase(P.sc, S.t), W = P.m * (g + f.a); return { a: f.a, v: f.v, P: W, kg: W / g, st: state(f) }; });
  lab.charts();
  const ch = lab.chart({ title: 'Салмақ уақыт бойынша (көк) және mg (пунктир)', x: { label: 't, с', min: 0, max: 8 }, y: { label: 'P, Н', min: 0, minSpan: 200 }, series: [{ name: 'P(t)', color: '#0b8a7a', width: 2 }, { name: 'mg', color: '#1f5fd1', width: 1.5, dash: [6, 4] }] });
  lab.note('Таразы адамның оған әсер ететін күшін — салмағын көрсетеді. Ньютонның II заңы: N − mg = ma, ал P = N, сондықтан P = m(g + a). Үдеу жоғары бағытталса (көтеріле бастағанда немесе түсуді тежегенде) — асқын салмақ; үдеу төмен болса — салмақ азаяды; a = −g болғанда (еркін түсу) P = 0 — салмақсыздық. Жылдамдықтың бағыты емес, үдеудің бағыты маңызды!');

  // ---------- шахта ----------
  const frameM = lab.MAT.painted(0x5a636b, 0.5);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.24), lab.MAT.painted(0x3a4249, 0.6)); base.position.set(0, Y + 0.01, 0); lab.add(base);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.008, SH + 0.1, 0.008), frameM); p.position.set((x * (CW + 0.02)) / 2, Y + 0.02 + (SH + 0.1) / 2, (z * (CD + 0.02)) / 2); lab.add(p); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(CW + 0.04, 0.03, CD + 0.04), frameM); top.position.set(0, Y + 0.02 + SH + 0.1, 0); lab.add(top);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 32), lab.MAT.metal('steel')); wheel.rotation.x = Math.PI / 2; wheel.position.set(0, Y + 0.02 + SH + 0.14, 0); lab.add(wheel);
  for (let i = 0; i <= 6; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.002, 0.004), lab.MAT.painted(0xf2c230, 0.5)); f.position.set(CW / 2 + 0.02, Y + 0.02 + (i * SH) / 6, CD / 2 + 0.012); lab.add(f); }
  const hT = lab.tag(top, '', new THREE.Vector3(0.18, 0.02, 0));
  // ---------- кабина ----------
  const cab = new THREE.Group(); lab.add(cab);
  const wallM = new THREE.MeshPhysicalMaterial({ color: 0xcfd6dc, metalness: 0.6, roughness: 0.3, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(CW, 0.006, CD), lab.MAT.painted(0x6b7278, 0.6)); cab.add(floor);
  const roof = floor.clone(); roof.position.y = CH; cab.add(roof);
  for (const [x, z, w, d] of [[-CW / 2, 0, 0.003, CD], [CW / 2, 0, 0.003, CD], [0, -CD / 2, CW, 0.003]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, CH, d), wallM); m.position.set(x, CH / 2, z); m.userData.shadow = false; cab.add(m); }
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 1, 8), lab.MAT.metal('steel')); lab.add(rope);
  // таразы
  const scale = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.05), lab.MAT.painted(0xeef1f3, 0.4)); scale.position.set(0, 0.007, 0.01); cab.add(scale);
  const disp = lab.MAT.drawTexture(256, 96, (c, w, h, txt) => { c.fillStyle = '#0c1a12'; c.fillRect(0, 0, w, h); c.fillStyle = '#7dffa3'; c.font = '700 56px ui-monospace, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt || '0,0 кг', w / 2, h / 2 + 2); });
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.0225), new THREE.MeshBasicMaterial({ map: disp.tex })); lcd.position.set(0, 0.06, CD / 2 - 0.004); cab.add(lcd);
  const lcdT = lab.tag(lcd, 'Таразы көрсетуі', new THREE.Vector3(0, 0.02, 0));
  // адам
  const man = new THREE.Group(); man.position.set(0, 0.011, 0.01); cab.add(man);
  const skin = lab.MAT.painted(0xe9c39b, 0.6), shirt = lab.MAT.painted(0x2f6fd1, 0.6), pants = lab.MAT.painted(0x2b3138, 0.7);
  const legs = [-1, 1].map((s) => { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.03, 4, 8), pants); l.position.set(s * 0.006, 0.019, 0); man.add(l); return l; });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.02, 4, 10), shirt); torso.position.y = 0.05; man.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 16, 12), skin); head.position.y = 0.077; man.add(head);
  const arms = [-1, 1].map((s) => { const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.003, 0.025, 4, 8), shirt); a.position.set(s * 0.014, 0.05, 0); man.add(a); return a; });

  // күш векторлары
  const arN = (() => { const a = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 0.05, 0x0b8a7a, 0.012, 0.008); lab.add(a); return a; })();
  const arA = (() => { const a = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 0.05, 0xe0761b, 0.012, 0.008); lab.add(a); return a; })();
  const tN = lab.tag(arN, 'N', new THREE.Vector3(0.012, 0.02, 0)), tA = lab.tag(arA, 'a', new THREE.Vector3(0.012, 0, 0));
  let yRange = [0, 1];
  function init() {
    S.t = 0; S.done = false; ch.clear();
    // шахтаға сыятындай ең төменгі/ең жоғары нүкте
    let lo = 0, hi = 0; for (let t = 0; t < 12; t += 0.05) { const f = phase(P.sc, t); lo = Math.min(lo, f.y); hi = Math.max(hi, f.y); if (f.done) break; }
    yRange = [lo, hi];
    ch.set(1, [[0, P.m * g], [8, P.m * g]]);
    ch.config({ y: { label: 'P, Н', min: 0, max: Math.max(1200, P.m * g * 2.2) } });
    ch.set(1, [[0, P.m * g], [8, P.m * g]]);
  }
  lab.onStep((dt) => {
    if (S.done) init();
    S.t += dt; const f = phase(P.sc, S.t); ch.push(0, S.t, P.m * (g + f.a));
    if (f.done) { S.done = true; lab.pause(); }
  });
  lab.onFrame(() => {
    const f = phase(P.sc, S.t), span = Math.max(1e-6, yRange[1] - yRange[0]);
    const kk = Math.min(K, (SH - CH - 0.02) / span), y0 = Y + 0.024 + (-yRange[0]) * kk;
    const cy = y0 + f.y * kk; cab.position.set(0, cy, 0);
    const topY = Y + 0.02 + SH + 0.14; rope.scale.y = Math.max(0.001, topY - (cy + CH)); rope.position.set(0, (topY + cy + CH) / 2, 0);
    const W = Math.max(0, P.m * (g + f.a)), free = f.a <= -g + 1e-6;
    disp.redraw(fmt(W / g, 1) + ' кг');
    // адамның пішіні: салмақсыздықта сәл көтеріледі, асқын салмақта сәл қысылады
    const sq = Math.max(-0.06, Math.min(0.06, f.a / 60)), hs = Math.cbrt(P.m / 60);
    man.scale.set(hs, hs * (1 - sq), hs); man.position.y = 0.011 + (free ? Math.min(0.02, S.t * 0.004) : 0);
    arms.forEach((a, i) => { a.rotation.z = free ? (i ? 1 : -1) * 1.9 : 0; a.position.y = free ? 0.062 : 0.05; });
    const sN = W * 0.00006; arN.visible = sN > 0.003; tN.hidden = !arN.visible; if (arN.visible) { arN.position.set(0.035, cy + 0.011, 0.02); arN.setLength(sN, Math.min(0.012, sN * 0.4), 0.008); }
    const sA = Math.min(0.06, Math.abs(f.a) * 0.005); arA.visible = sA > 0.002; tA.hidden = !arA.visible; if (arA.visible) { arA.position.set(CW / 2 + 0.04, cy + CH / 2, 0); arA.setDirection(new THREE.Vector3(0, Math.sign(f.a), 0)); arA.setLength(sA, Math.min(0.012, sA * 0.4), 0.008); }
    hT.set(`Биіктігі: ${fmt(f.y, 1)} м · макет 1 : ${Math.round(1 / kk)}`);
    lcdT.set(state(f));
  });
  lab.onReset(init);
  lab.view('Кабина ішінде', { target: new THREE.Vector3(0, Y + 0.1, 0.02), r: 0.38, th: 0.05, ph: 1.4 });
  init();
}
