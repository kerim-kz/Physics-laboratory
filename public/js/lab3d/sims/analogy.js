// Механикалық және электрмагниттік тербелістердің ұқсастығы: ауа жастықты жолдағы серіппелі маятник пен тербелмелі контур қатар.
// m·x″ + b·x′ + k·x = 0  ↔  L·q″ + R·q′ + q/C = 0. Ығысу x ↔ заряд q, жылдамдық v ↔ ток i, масса m ↔ L, қатаңдық k ↔ 1/C, үйкеліс b ↔ R.
// Сандық мәндер ұқсастық бойынша бірдей алынған (2D нұсқадағыдай): x₀ = 0,5 м ↔ q₀ = 0,5 Кл; L = 0,5…4 Гн, C = 1/k = 0,025…0,25 Ф
// (үлкен сыйымдылықты конденсатор — ионистор). Осындай баяу контурды көрсету үшін ғана; нақты контурлар әлдеқайда жиі тербеледі.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { damped } from '../physics.js';

export const meta = {
  title: 'Механикалық және электрмагниттік тербелістердің ұқсастығы',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.08, 0.04), r: 1.7, th: 0.0, ph: 1.0 },
  tip: '«Бастау» — жүк пен конденсатор бір мезгілде босатылады · екі жүйенің шамалары мен энергияларын салыстыр',
};
const Y = TABLE_Y, X0 = 0.5, XE = -0.2, TRK = -0.17; // XE — тепе-теңдік күйі, TRK — жолдың z координатасы

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'm', label: 'Масса m ↔ индуктивтілік L', min: 0.5, max: 4, step: 0.5, value: 1, unit: 'кг ↔ Гн', digits: 1 },
    { type: 'range', key: 'k', label: 'Қатаңдық k ↔ 1/C', min: 4, max: 40, step: 2, value: 16, unit: 'Н/м ↔ 1/Ф', digits: 0 },
    { type: 'range', key: 'b', label: 'Үйкеліс b ↔ кедергі R', min: 0, max: 1, step: 0.05, value: 0.1, unit: 'кг/с ↔ Ом', digits: 2 },
  ], changed);
  lab.readouts([
    { key: 'T', label: 'Период T = 2π√(m/k) = 2π√(LC)', unit: 'с', digits: 2 },
    { key: 'x', label: 'Ығысу x, м ↔ заряд q, Кл', digits: 3 },
    { key: 'v', label: 'Жылдамдық v, м/с ↔ ток i, А', digits: 3 },
    { key: 'Ep', label: 'kx²/2 ↔ q²/(2C)', unit: 'Дж', digits: 3 },
    { key: 'Ek', label: 'mv²/2 ↔ Li²/2', unit: 'Дж', digits: 3 },
    { key: 'E', label: 'Толық энергия', unit: 'Дж', digits: 3 },
  ], read);
  lab.charts();
  const ch1 = lab.chart({ title: 'Ығысу x(t) және заряд q(t)', x: { label: 't, с', min: 0, window: 10 }, y: { label: 'x, м; q, Кл', sym: true, minSpan: 0.55 }, series: [{ name: 'x(t) — маятник', color: '#1f6feb', width: 3 }, { name: 'q(t) — контур', color: '#d4531a', dash: [6, 5], width: 2 }] });
  const ch2 = lab.chart({ title: 'Энергиялар', x: { label: 't, с', min: 0, window: 10 }, y: { label: 'E, Дж', min: 0, minSpan: 0.5 }, series: [{ name: 'kx²/2 ↔ q²/2C', color: '#1f6feb', width: 2 }, { name: 'mv²/2 ↔ Li²/2', color: '#d2382b', width: 2 }, { name: 'Толық', color: '#111', width: 1.5 }] });
  lab.note('Екі жүйе бір теңдеумен сипатталады, сондықтан олардың тербелістері бірдей: серіппенің потенциалдық энергиясы конденсатордың электр өрісінің энергиясына, жүктің кинетикалық энергиясы катушканың магнит өрісінің энергиясына сәйкес. Үйкеліс пен кедергі энергияны жылуға айналдырады — тербеліс өшеді.');

  // ---------- ауа жастықты жол және серіппелі маятник ----------
  const track = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.03, 0.05), lab.MAT.metal('aluminum')); track.position.set(-0.1, Y + 0.04, TRK); lab.add(track);
  for (const x of [-0.7, 0.5]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.08), lab.MAT.painted(0x2f3a44, 0.5)); f.position.set(x, Y + 0.0125, TRK); lab.add(f); }
  const holesT = lab.MAT.drawTexture(1024, 64, (c, w, h) => { c.fillStyle = '#c9cfd4'; c.fillRect(0, 0, w, h); c.fillStyle = '#5b6670'; for (let x = 8; x < w; x += 16) for (const y of [18, 46]) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.05), new THREE.MeshStandardMaterial({ map: holesT.tex, metalness: 0.6, roughness: 0.35 })); top.rotation.x = -Math.PI / 2; top.position.set(-0.1, Y + 0.0552, TRK); lab.add(top);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.07), lab.MAT.painted(0x37474f, 0.5)); wall.position.set(-0.75, Y + 0.08, TRK); lab.add(wall);
  const spring = I.helix({ R: 0.012, wire: 0.0012, turns: 22, L: 0.5 }); spring.mesh.rotation.z = Math.PI / 2; spring.mesh.position.set(-0.74, Y + 0.075, TRK); lab.add(spring.mesh);
  const glider = new THREE.Group(); lab.add(glider);
  const gb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, 0.065), lab.MAT.painted(0x1f6feb, 0.35)); gb.position.y = 0.0175; glider.add(gb);
  const massBlock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.04), lab.MAT.metal('brass')); massBlock.position.y = 0.05; glider.add(massBlock);
  const gTag = lab.tag(glider, '', new THREE.Vector3(0, 0.11, 0));
  const ruler = I.ruler({ length: 1.2, vertical: false }); if (ruler.group) { ruler.group.position.set(-0.7, Y + 0.056, TRK + 0.04); lab.add(ruler.group); }
  const eqMark = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.002, 0.06), new THREE.MeshBasicMaterial({ color: 0xd2382b })); eqMark.position.set(XE, Y + 0.057, TRK); lab.add(eqMark);
  lab.tag(eqMark, 'x = 0', new THREE.Vector3(0, 0.0, 0.05));

  // ---------- тербелмелі контур ----------
  const brd = new THREE.Group(); brd.position.set(0.1, Y, 0.2); lab.add(brd);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.015, 0.16), lab.MAT.wood({ tone: [180, 140, 96] })); base.position.y = 0.0075; brd.add(base);
  // катушка (L)
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 32), lab.MAT.painted(0x555555, 0.5)); core.rotation.z = Math.PI / 2; core.position.set(-0.13, 0.04, 0); brd.add(core);
  const coil = I.helix({ R: 0.026, wire: 0.0022, turns: 18, L: 0.085, material: lab.MAT.metal('copper') }); coil.mesh.rotation.z = Math.PI / 2; coil.mesh.position.set(-0.1725, 0.04, 0); brd.add(coil.mesh);
  const lTag = lab.tag(core, '', new THREE.Vector3(0, 0.06, 0));
  // конденсатор (C) — пластиналар заряд белгісімен жарқырайды
  const cap = new THREE.Group(); cap.position.set(0.12, 0.015, 0); brd.add(cap);
  const capBox = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.006, 0.06), lab.MAT.plastic(0x222222)); cap.add(capBox);
  const plM = [new THREE.MeshStandardMaterial({ color: 0x999999, emissive: 0x000000, metalness: 0.6, roughness: 0.3 }), new THREE.MeshStandardMaterial({ color: 0x999999, emissive: 0x000000, metalness: 0.6, roughness: 0.3 })];
  const plates = [-1, 1].map((s, i) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.06, 0.05), plM[i]); p.position.set(s * 0.012, 0.033, 0); cap.add(p); return p; });
  const cTag = lab.tag(cap, '', new THREE.Vector3(0, 0.09, 0));
  const res = I.resistorBoard(1); res.group.scale.setScalar(0.7); res.group.position.set(0.0, 0.015, -0.055); brd.add(res.group);
  // амперметр (нөлі ортада) және вольтметр
  const amm = I.meter({ kind: 'A', max: 5, min: -5, minor: 0.25, labels: 1, unitLabel: 'i, А' }); amm.group.position.set(0.6, Y, 0.3); amm.group.rotation.y = -0.45; lab.add(amm.group);
  const vm = I.meter({ kind: 'V', max: 20, min: -20, minor: 1, labels: 10, unitLabel: 'U_C, В' }); vm.group.position.set(0.52, Y, 0.08); vm.group.rotation.y = -0.35; lab.add(vm.group);
  lab.tag(amm.group, 'Ток i ↔ жылдамдық v', new THREE.Vector3(0, 0.14, 0)); lab.tag(vm.group, 'U_C = q/C', new THREE.Vector3(0, 0.14, 0));
  // контур сымдары және ток бөлшектері
  brd.updateMatrixWorld();
  const loop = [new THREE.Vector3(-0.22, 0.02, 0.05), new THREE.Vector3(-0.22, 0.02, -0.06), new THREE.Vector3(0.2, 0.02, -0.06), new THREE.Vector3(0.2, 0.02, 0.05), new THREE.Vector3(-0.22, 0.02, 0.05)].map((v) => brd.localToWorld(v));
  const loopCurve = new THREE.CatmullRomCurve3(loop, false, 'catmullrom', 0.05);
  const loopMesh = new THREE.Mesh(new THREE.TubeGeometry(loopCurve, 120, 0.0018, 6, false), lab.MAT.metal('copper')); lab.add(loopMesh);
  const dots = []; const dM = new THREE.MeshBasicMaterial({ color: 0xffd54a });
  for (let i = 0; i < 24; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 10, 8), dM); d.userData.shadow = false; lab.add(d); dots.push({ d, u: i / 24 }); }
  const w1 = I.wire({ color: 0xb71c1c }), w2 = I.wire({ color: 0x222222 }); [w1, w2].forEach((w) => lab.add(w.group));
  w1.set(brd.localToWorld(new THREE.Vector3(0.2, 0.02, 0.05)), amm.group.position.clone().add(new THREE.Vector3(-0.03, 0.03, -0.03)), Y);
  w2.set(brd.localToWorld(new THREE.Vector3(0.14, 0.05, 0.0)), vm.group.position.clone().add(new THREE.Vector3(-0.03, 0.03, -0.03)), Y);
  // энергия бағандары
  const bars = [];
  const mkBar = (x, z, col, label) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1, 0.03), lab.MAT.painted(col, 0.35)); m.position.set(x, Y, z); lab.add(m); const t = lab.tag(m, label, new THREE.Vector3(0, -0.0, 0.04)); bars.push(m); return { m, t }; };
  const bMp = mkBar(0.64, TRK, 0x1f6feb, 'kx²/2'), bMk = mkBar(0.71, TRK, 0xd2382b, 'mv²/2');
  const bEc = mkBar(-0.38, 0.2, 0x1f6feb, 'q²/2C'), bEl = mkBar(-0.31, 0.2, 0xd2382b, 'Li²/2');
  const setBar = (b, E, E0) => { const h = Math.max(0.0005, (0.16 * E) / Math.max(E0, 1e-6)); b.m.scale.y = h; b.m.position.y = Y + h / 2; b.t.offset.set(0, h / 2 + 0.015, 0.0); };

  // ---------- күй ----------
  const S = { x: X0, v: 0, t: 0, done: false };
  const E0 = () => 0.5 * P.k * X0 * X0;
  function init() { Object.assign(S, { x: X0, v: 0, t: 0 }); ch1.clear(); ch2.clear(); draw(); }
  lab.onStep((dt) => {
    const n = 20, h = dt / n;
    for (let i = 0; i < n; i++) { const a = (-P.k * S.x - P.b * S.v) / P.m; S.v += a * h; S.x += S.v * h; S.t += h; }
    ch1.push(0, S.t, S.x); ch1.push(1, S.t, S.x);
    const Ep = 0.5 * P.k * S.x * S.x, Ek = 0.5 * P.m * S.v * S.v; ch2.push(0, S.t, Ep); ch2.push(1, S.t, Ek); ch2.push(2, S.t, Ep + Ek);
    for (const d of dots) { d.u = (d.u + (S.v * dt) / 0.9 + 1) % 1; }
  });
  lab.onFrame((dt) => draw(dt));
  function draw(dt = 0.016) {
    const gx = XE + S.x; glider.position.set(gx, Y + 0.0552, TRK);
    spring.set(Math.max(0.05, gx - 0.05 - (-0.74)));
    gTag.set(`m = ${fmt(P.m, 1)} кг · x = ${fmt(S.x, 2)} м`);
    massBlock.scale.set(1, 0.5 + P.m / 4, 1); massBlock.position.y = 0.035 + 0.015 * (0.5 + P.m / 4);
    const C = 1 / P.k, U = S.x / C, f = Math.min(1, Math.abs(S.x) / X0);
    plM[0].emissive.setRGB(S.x > 0 ? 0.9 * f : 0, 0, S.x < 0 ? 0.9 * f : 0); plM[1].emissive.setRGB(S.x < 0 ? 0.9 * f : 0, 0, S.x > 0 ? 0.9 * f : 0);
    cTag.set(`C = ${fmt(C, 3)} Ф · q = ${fmt(S.x, 2)} Кл`); lTag.set(`L = ${fmt(P.m, 1)} Гн`);
    amm.update(S.v, dt); vm.update(U, dt);
    for (const d of dots) d.d.position.copy(loopCurve.getPointAt(d.u)).add(new THREE.Vector3(0, 0.004, 0));
    const Ep = 0.5 * P.k * S.x * S.x, Ek = 0.5 * P.m * S.v * S.v, e0 = E0();
    setBar(bMp, Ep, e0); setBar(bMk, Ek, e0); setBar(bEc, Ep, e0); setBar(bEl, Ek, e0);
  }
  function changed() { lab.pause(); init(); }
  lab.onReset(init);
  function read() {
    const d = damped({ m: P.m, k: P.k, b: P.b }), Ep = 0.5 * P.k * S.x * S.x, Ek = 0.5 * P.m * S.v * S.v;
    return { T: (2 * Math.PI) / d.w0, x: S.x, v: S.v, Ep, Ek, E: Ep + Ek };
  }
  lab.view('Контур', { target: new THREE.Vector3(0.2, Y + 0.05, 0.15), r: 0.6, th: 0.0, ph: 1.0 });
  lab.view('Маятник', { target: new THREE.Vector3(-0.2, Y + 0.07, TRK), r: 0.75, th: 0.0, ph: 1.2 });
  init();
}
