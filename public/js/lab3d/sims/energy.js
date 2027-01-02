// Скейт-трек: дене y(x) қисығы бойымен сырғанайды. Лагранж теңдеуі: x'' = −(g + y''·x'²)·y' / (1 + y'²) − c·x'.
// Тұтқырлық үйкеліс (c) механикалық энергияны ішкі энергияға (жылуға) айналдырады. Трек пішіндері 2D нұсқамен бірдей,
// макет 1 : 10 (нақты трек 12,6 м). Энергия бағаналары нақты джоульмен.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { skateStep } from '../physics.js';

export const meta = {
  title: 'Энергияның сақталуы: скейт-трек',
  view: { target: new THREE.Vector3(0.03, TABLE_Y + 0.22, 0), r: 2.1, th: 0, ph: 1.32 },
  tip: 'Энергия бағаналарын бақыла: E = Eк + Eп + Q тұрақты · скейтерді сүйреп бастапқы орнын таңда',
};
const Y = TABLE_Y + 0.03, g = 9.8, K = 0.1, XM = -0.15; // макет масштабы және трек центрі
const TRACKS = {
  u: { y: (x) => (x * x) / 9, d: (x) => (2 * x) / 9, dd: () => 2 / 9 },
  w: { y: (x) => { const q = x * x - 16; return (q * q) / 120 + 0.2; }, d: (x) => (4 * x * (x * x - 16)) / 120, dd: (x) => (12 * x * x - 64) / 120 },
  v: { y: (x) => 4 - 3.6 * Math.exp(-((x + 2) ** 2) / 4) - 2.2 * Math.exp(-((x - 3) ** 2) / 2) + 0.03 * x * x, d: (x) => ((3.6 * (x + 2)) / 2) * Math.exp(-((x + 2) ** 2) / 4) + 2.2 * (x - 3) * Math.exp(-((x - 3) ** 2) / 2) + 0.06 * x },
};
TRACKS.v.dd = (x) => (TRACKS.v.d(x + 1e-3) - TRACKS.v.d(x - 1e-3)) / 2e-3;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'track', label: 'Жол пішіні', value: 'u', options: [['u', 'U-тәрізді'], ['w', 'W-тәрізді'], ['v', 'Төбешікті']] },
    { type: 'range', key: 'x0', label: 'Бастапқы орны x₀', min: -6, max: -1, step: 0.1, value: -5, unit: 'м', digits: 1 },
    { type: 'range', key: 'c', label: 'Үйкеліс (кедергі коэффициенті)', min: 0, max: 0.5, step: 0.01, value: 0, unit: '1/с', digits: 2 },
    { type: 'range', key: 'm', label: 'Масса m', min: 20, max: 80, step: 5, value: 50, unit: 'кг', digits: 0 },
  ], (k) => { lab.pause(); if (k === 'track') buildTrack(); init(); });
  const S = { x: 0, u: 0, E0: 0, t: 0 };
  const T = () => TRACKS[P.track];
  const en = () => { const yp = T().d(S.x), v = Math.abs(S.u) * Math.sqrt(1 + yp * yp), h = T().y(S.x), ek = (P.m * v * v) / 2, ep = P.m * g * h; return { h, v, ek, ep, q: Math.max(0, S.E0 - ek - ep), e: S.E0 }; };
  lab.readouts([
    { key: 'h', label: 'Биіктік h', unit: 'м', digits: 2 },
    { key: 'v', label: 'Жылдамдық v', unit: 'м/с', digits: 2 },
    { key: 'ek', label: 'Кинетикалық энергия Eк', unit: 'Дж', digits: 0 },
    { key: 'ep', label: 'Потенциалдық энергия Eп', unit: 'Дж', digits: 0 },
    { key: 'q', label: 'Ішкі энергия (жылу) Q', unit: 'Дж', digits: 0 },
    { key: 'e', label: 'Толық энергия Eк + Eп + Q', unit: 'Дж', digits: 0 },
  ], en);
  lab.charts();
  const ch = lab.chart({ title: 'Энергиялар уақыт бойынша', x: { label: 't, с', min: 0, minSpan: 10 }, y: { label: 'E, Дж', min: 0, minSpan: 100 }, series: [{ name: 'Eк', color: '#e0761b', width: 2 }, { name: 'Eп', color: '#7b3fe0', width: 2 }, { name: 'Q', color: '#d2382b', width: 2 }, { name: 'E', color: '#1d7a45', width: 2, dash: [6, 4] }] });
  lab.note('Үйкеліс болмаса, механикалық энергия сақталады: Eк + Eп = const — төменде жылдамдық ең үлкен, жоғарғы нүктелерде ең аз. Үйкеліс болса, механикалық энергияның бір бөлігі ішкі энергияға (Q, жылу) айналады, бірақ толық энергия Eк + Eп + Q бәрібір сақталады. Масса өзгергенде энергиялар өзгереді, ал жылдамдық пен қозғалыс өзгермейді — неге?');

  // ---------- трек ----------
  const track = new THREE.Group(); lab.add(track);
  const trackM = lab.MAT.painted(0xa7b0b8, 0.45), sideM = lab.MAT.painted(0x3a4249, 0.5); trackM.side = THREE.DoubleSide;
  function buildTrack() {
    track.children.forEach((c) => c.geometry && c.geometry.dispose()); track.clear();
    const f = T(), shape = new THREE.Shape(), xs = [];
    for (let x = -6.3; x <= 6.3001; x += 0.05) xs.push(x);
    shape.moveTo(XM + -6.3 * K, -0.03); xs.forEach((x) => shape.lineTo(XM + x * K, f.y(x) * K)); shape.lineTo(XM + 6.3 * K, -0.03); shape.closePath();
    const side = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false }), sideM); side.position.set(0, Y, -0.06); track.add(side);
    const side2 = side.clone(); side2.position.z = 0.048; track.add(side2);
    // жүретін бет
    const pos = [], idx = [], W = 0.108;
    xs.forEach((x, i) => { const y = Y + f.y(x) * K + 0.001; pos.push(XM + x * K, y, -W / 2, XM + x * K, y, W / 2); if (i) { const a = 2 * (i - 1); idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals();
    const surf = new THREE.Mesh(gg, trackM); track.add(surf);
    // биіктік белгілері (әр 1 м)
    for (let h = 0; h <= 5; h++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.002, 0.004), lab.MAT.painted(0x222222, 0.6)); m.position.set(XM - 6.3 * K - 0.03, Y + h * K, 0.054); track.add(m); }
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.006, 5 * K, 0.004), lab.MAT.painted(0xf4efe2, 0.6)); pole.position.set(XM - 6.3 * K - 0.03, Y + 2.5 * K, 0.052); track.add(pole);
  }
  const hTag = new THREE.Object3D(); hTag.position.set(XM - 6.3 * K - 0.03, Y + 5 * K + 0.02, 0.05); lab.add(hTag); lab.tag(hTag, 'h: 0…5 м (бөлік 1 м)', new THREE.Vector3());
  // ---------- скейтер ----------
  const sk = new THREE.Group(); lab.add(sk);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.004, 0.018), lab.MAT.wood({ tone: [180, 130, 80] })); deck.position.y = 0.007; sk.add(deck);
  for (const x of [-0.016, 0.016]) for (const z of [-0.007, 0.007]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.004, 12), lab.MAT.plastic(0xf2c230)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.004, z); sk.add(w); }
  const rider = new THREE.Group(); rider.position.y = 0.009; sk.add(rider);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.022, 4, 10), lab.MAT.painted(0x2f6fd1, 0.6)); body.position.y = 0.03; rider.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.006, 14, 10), lab.MAT.painted(0xe9c39b, 0.6)); head.position.y = 0.053; rider.add(head);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.003, 0.014, 4, 8), lab.MAT.painted(0x2b3138, 0.7)); l.position.set(s * 0.004, 0.01, 0); rider.add(l); }
  lab.draggable(deck, { normal: new THREE.Vector3(0, 0, 1), onDrag: (p) => { if (lab.clock.running) return; const x = Math.max(-6, Math.min(-1, (p.x - XM) / K)); lab.setP('x0', Math.round(x * 10) / 10); init(); } });
  const skTag = lab.tag(sk, '', new THREE.Vector3(0, 0.09, 0));
  // ---------- энергия бағаналары ----------
  const BX = 0.56, BH = 0.42, bars = [['Eк', 0xe0761b], ['Eп', 0x7b3fe0], ['Q', 0xd2382b], ['E', 0x1d7a45]].map(([n, c], i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1, 0.045), lab.MAT.painted(c, 0.45)); m.position.set(BX + i * 0.085, 0, 0); lab.add(m);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.05, BH, 0.05), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.1, depthWrite: false })); glass.position.set(BX + i * 0.085, TABLE_Y + BH / 2, 0); lab.add(glass);
    const t = lab.tag(glass, n, new THREE.Vector3(0, BH / 2 + 0.02 + (i % 2) * 0.035, 0)); return { m, t, n };
  });
  function init() { S.x = P.x0; S.u = 0; S.t = 0; S.E0 = P.m * g * T().y(P.x0); ch.clear(); }
  lab.onStep((dt) => {
    const n = 20, h = dt / n; for (let i = 0; i < n; i++) { const r = skateStep(T(), S.x, S.u, P.c, h, g); S.x = r.x; S.u = r.u; }
    if (S.x < -6.2) { S.x = -6.2; S.u = Math.abs(S.u) * 0.2; } if (S.x > 6.2) { S.x = 6.2; S.u = -Math.abs(S.u) * 0.2; }
    S.t += dt; const e = en(); ch.push(0, S.t, e.ek); ch.push(1, S.t, e.ep); ch.push(2, S.t, e.q); ch.push(3, S.t, e.e);
  });
  lab.onFrame(() => {
    const f = T(), yp = f.d(S.x), e = en();
    sk.position.set(XM + S.x * K, Y + f.y(S.x) * K, 0); sk.rotation.z = Math.atan(yp);
    rider.rotation.z = -Math.atan(yp) * 0.7;
    skTag.set(`v = ${fmt(e.v, 1)} м/с`);
    const E = Math.max(1, S.E0);
    [e.ek, e.ep, e.q, e.e].forEach((v, i) => { const h = Math.max(0.0005, (v / E) * (BH - 0.01)); bars[i].m.scale.y = h; bars[i].m.position.y = TABLE_Y + h / 2; bars[i].t.set(`${bars[i].n} ${fmt(v, 0)} Дж`); });
  });
  lab.onReset(init);
  lab.view('Бағаналар', { target: new THREE.Vector3(BX + 0.1, TABLE_Y + 0.2, 0), r: 0.6, th: 0, ph: 1.4 });
  buildTrack(); init();
}
