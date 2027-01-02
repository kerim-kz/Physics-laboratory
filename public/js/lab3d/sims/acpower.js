// Айнымалы ток тізбегіндегі қуат: желі көзі (50 Гц) → амперметр → ваттметр → жүктеме (шам + катушка не шам + конденсатор); вольтметр жүктемеге параллель.
// u = U√2 sin ωt, i = I√2 sin(ωt − φ), p = ui. P = UI cos φ (ваттметр), Q = UI sin φ, S = UI. U, I, φ — 2D нұсқадағыдай еркін параметрлер
// (жүктеменің R, L, C мәндері олардан кері есептеледі). Энергия ағыны 100 есе баяулатылып көрсетіледі: p > 0 — көзден жүктемеге, p < 0 — кері.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { acPower } from '../physics.js';

export const meta = {
  title: 'Айнымалы ток қуаты',
  view: { target: new THREE.Vector3(-0.04, TABLE_Y + 0.07, -0.02), r: 1.3, th: 0.0, ph: 1.02 },
  tip: '«Бастау» — энергия ағыны 100 есе баяулатылып көрсетіледі · φ-ді өзгертіп, ваттметрдің көрсетуін бақыла',
};
const Y = TABLE_Y, W50 = 2 * Math.PI * 50, SLOW = 100;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'U', label: 'Әсерлік кернеу U', min: 50, max: 220, step: 10, value: 220, unit: 'В', digits: 0 },
    { type: 'range', key: 'I', label: 'Әсерлік ток I', min: 0.5, max: 5, step: 0.5, value: 2, unit: 'А', digits: 1 },
    { type: 'range', key: 'phi', label: 'Фазалар ығысуы φ (+ индуктивтік, − сыйымдылық)', min: -90, max: 90, step: 5, value: 30, unit: '°', digits: 0 },
  ], changed);
  lab.readouts([
    { key: 'S', label: 'Толық қуат S = UI', unit: 'В·А', digits: 0 },
    { key: 'P', label: 'Активті қуат P = UI cos φ (ваттметр)', unit: 'Вт', digits: 0 },
    { key: 'Q', label: 'Реактивті қуат Q = UI sin φ', unit: 'вар', digits: 0 },
    { key: 'cos', label: 'Қуат коэффициенті cos φ', digits: 3 },
    { key: 'load', label: 'Жүктеме' },
    { key: 'p', label: 'Лездік қуат p = ui (баяулатылған)', unit: 'Вт', digits: 0 },
    { key: 'dir', label: 'Энергия ағыны' },
  ], read);
  lab.charts();
  const chO = lab.chart({ title: 'u(t), i(t) және лездік қуат p(t) (бір период)', x: { label: 't, мс', min: 0, max: 20 }, y: { label: 'шартты бірлік', sym: true, minSpan: 2.2 }, series: [{ name: 'u/U_m', color: '#1f6feb' }, { name: 'i/I_m', color: '#d4531a' }, { name: 'p/(U_m I_m)', color: '#2e9e4f', width: 2.2 }, { name: 'P (орташа)', color: '#2e9e4f', dash: [5, 4], width: 1.2 }, { name: 'қазір', color: '#111', dots: true }] });
  const chP = lab.chart({ title: 'Активті және реактивті қуаттың φ-ге тәуелділігі', x: { label: 'φ, °', min: -90, max: 90 }, y: { label: 'Вт, вар', sym: true, minSpan: 100 }, series: [{ name: 'P = S cos φ', color: '#2e9e4f' }, { name: 'Q = S sin φ', color: '#8e44ad', dash: [5, 4] }, { name: 'қазір', color: '#111', dots: true }] });
  lab.note('φ = 0 болғанда p әрқашан оң: бүкіл энергия жүктемеде жылуға айналады. φ = ±90° болғанда p-ның орташа мәні нөл: катушка (конденсатор) энергияны жарты периодта алып, келесі жартысында көзге қайтарады — ваттметр 0 көрсетеді, ал амперметр ток бар екенін көрсетеді.');

  // ---------- айнымалы ток көзі ----------
  const src = new THREE.Group(); src.position.set(-0.46, Y, -0.04); src.rotation.y = 0.15; lab.add(src);
  const sb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.16), lab.MAT.painted(0xd9d6cc, 0.5)); sb.position.y = 0.06; src.add(sb);
  const sf = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.11, 0.003), lab.MAT.plastic(0x2a3036, 0.45)); sf.position.set(0, 0.06, 0.0815); src.add(sf);
  const slbl = lab.MAT.drawTexture(512, 192, (c, w, h, U = 220) => { c.fillStyle = '#e8ecef'; c.font = '600 40px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.fillText('АЙНЫМАЛЫ ТОК КӨЗІ', w / 2, 52); c.font = '700 52px "IBM Plex Mono", monospace'; c.fillStyle = '#ffb347'; c.fillText(`~ ${U} В · 50 Гц`, w / 2, 140); });
  const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.071), new THREE.MeshBasicMaterial({ map: slbl.tex, transparent: true })); sl.position.set(0, 0.075, 0.0835); src.add(sl);
  const sterms = [-0.04, 0.04].map((x, i) => { const t = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.0065, 0.016, 20), lab.MAT.plastic(i ? 0xb71c1c : 0x1a1a1a, 0.35)); b.rotation.x = Math.PI / 2; b.position.z = 0.008; t.add(b); t.position.set(x, 0.022, 0.0815); src.add(t); return t; });
  // ---------- жүктеме тақтасы ----------
  const load = new THREE.Group(); load.position.set(0.36, Y, -0.1); lab.add(load);
  const lb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.18), lab.MAT.wood({ tone: [170, 126, 82] })); lb.position.y = 0.01; load.add(lb);
  const lamp = I.lamp(); lamp.group.position.set(-0.11, 0.02, 0); load.add(lamp.group);
  const coil = new THREE.Group(); coil.position.set(0.04, 0.02, -0.03); load.add(coil);
  const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 36), new THREE.MeshStandardMaterial({ color: 0x9c4b26, roughness: 0.45, metalness: 0.5 })); cb.rotation.z = Math.PI / 2; cb.position.y = 0.035; coil.add(cb);
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.024), lab.MAT.metal('steel')); core.position.y = 0.035; coil.add(core);
  const capG = new THREE.Group(); capG.position.set(0.11, 0.02, 0.04); load.add(capG);
  const cc = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.06, 28), new THREE.MeshStandardMaterial({ color: 0x1f3b63, roughness: 0.35, metalness: 0.3 })); cc.position.y = 0.03; capG.add(cc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.002, 8, 40), new THREE.MeshBasicMaterial({ color: 0x2e9e4f })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.022; load.add(ring);
  const lterms = [-0.15, 0.15].map((x) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.014, 12), lab.MAT.metal('brass'))); t.position.set(x, 0.027, 0.07); load.add(t); return t; });
  const loadTag = lab.tag(load, '', new THREE.Vector3(0, 0.14, 0));
  // ---------- аспаптар ----------
  let amm = null, ar = 0, wat = null, wr = 0;
  function mkAmm(max) { if (amm) lab.scene.remove(amm.group); amm = I.meter({ kind: 'A', max, minor: max / 20, labels: max / 5, unitLabel: 'A ~' }); amm.group.position.set(-0.27, Y, -0.22); lab.add(amm.group); ar = max; }
  function mkWat(max) { if (wat) lab.scene.remove(wat.group); wat = I.meter({ kind: 'W', max, minor: max / 20, labels: max / 5, unitLabel: 'W' }); wat.group.position.set(0.02, Y, -0.24); lab.add(wat.group); wr = max; }
  const vm = I.meter({ kind: 'V', max: 250, minor: 10, labels: 50, unitLabel: 'V ~' }); vm.group.position.set(0.36, Y, 0.18); vm.group.rotation.y = -0.2; lab.add(vm.group);
  lab.tag(vm.group, 'Вольтметр', new THREE.Vector3(0, 0.15, 0));
  // ---------- сымдар ----------
  const tp = (t, d = 0.009) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, d, 0));
  const front = (t) => t.localToWorld(new THREE.Vector3(0, 0, 0.018));
  const Wr = []; for (let i = 0; i < 6; i++) { const w = I.wire({ color: i >= 4 ? 0xe0a800 : i === 3 ? 0x1d1f22 : 0xb71c1c, slack: 1.15, radius: i >= 4 ? 0.0013 : 0.0018 }); lab.add(w.group); Wr.push(w); }
  // энергия ағыны: сым бойымен жылжитын жарқыраған нүктелер
  const flowM = new THREE.MeshBasicMaterial({ color: 0xffd54a }), flow = [];
  for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 10, 8), flowM); m.userData.shadow = false; lab.add(m); flow.push({ m, u: i / 18 }); }
  const flowPath = () => [front(sterms[1]), tp(amm.terms[1]), tp(amm.terms[0]), tp(wat.terms[1]), tp(wat.terms[0]), tp(lterms[0])];
  function along(pts, u) {
    const seg = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); seg.push(l); tot += l; }
    let d = u * tot; for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) return pts[i].clone().lerp(pts[i + 1], d / seg[i]).add(new THREE.Vector3(0, 0.02, 0)); d -= seg[i]; }
    return pts[pts.length - 1].clone();
  }
  // ---------- күй ----------
  const S = { t: 0 };
  const phi = () => (P.phi * Math.PI) / 180;
  const calc = (t = S.t) => acPower({ U: P.U, I: P.I, phi: phi(), w: W50, t });
  lab.onStep((dt) => { S.t += dt / SLOW; });
  lab.onFrame((dt) => {
    const c = calc(), pm = P.U * P.I * 2;
    const pts = flowPath();
    flow.forEach((f) => { f.u = (f.u + ((c.p / pm) * dt * 0.9 * (lab.clock.running ? 1 : 0)) + 1) % 1; f.m.position.copy(along(pts, f.u)); f.m.scale.setScalar(0.6 + 0.8 * Math.abs(c.p) / pm); });
    flowM.color.setHex(c.p >= 0 ? 0xffd54a : 0x8e44ad);
    Wr[0].set(front(sterms[1]), tp(amm.terms[1]), Y); Wr[1].set(tp(amm.terms[0]), tp(wat.terms[1]), Y); Wr[2].set(tp(wat.terms[0]), tp(lterms[0]), Y);
    Wr[3].set(tp(lterms[1]), front(sterms[0]), Y); Wr[4].set(tp(lterms[0], 0.014), tp(vm.terms[1]), Y); Wr[5].set(tp(lterms[1], 0.014), tp(vm.terms[0]), Y);
    amm.update(P.I, dt); wat.update(c.P, dt); vm.update(P.U, dt);
    // шамның жарықтылығы — активті қуатқа сай (шартты масштаб)
    lamp.glow(3 * Math.max(0, c.P) / 440);
    if (lab.clock.running) chO.set(4, [[((S.t * 1000) % 20), c.p / (2 * P.U * P.I)]]);
  });
  function changed() {
    const need = [1, 2, 5].find((m) => m >= P.I * 1.02) || 5; if (need !== ar) mkAmm(need);
    const S0 = P.U * P.I, wn = [100, 200, 500, 1000, 1500].find((m) => m >= S0 * 1.02) || 1500; if (wn !== wr) mkWat(wn);
    const f = phi();
    coil.visible = P.phi > 0; capG.visible = P.phi < 0; ring.visible = P.phi === 0; lamp.group.visible = Math.abs(P.phi) < 90; // φ = ±90° — таза реактивті жүктеме, шам жоқ
    slbl.redraw(P.U);
    // жүктеменің параметрлері (кері есеп): Z = U/I, R = Z cos φ, X = Z sin φ
    const Z = P.U / P.I, R = Z * Math.cos(f), X = Z * Math.sin(f);
    loadTag.set(P.phi > 0 ? `R = ${fmt(R, 0)} Ом, L = ${fmt(X / W50, 3)} Гн` : P.phi < 0 ? `R = ${fmt(R, 0)} Ом, C = ${fmt(1e6 / (W50 * -X), 0)} мкФ` : `R = ${fmt(R, 0)} Ом (тек актив)`);
    const a = [], b = [], p = [], m = [];
    for (let i = 0; i <= 200; i++) { const t = (0.02 * i) / 200, c = acPower({ U: P.U, I: P.I, phi: f, w: W50, t }), k = 2 * P.U * P.I; a.push([t * 1000, c.u / (P.U * Math.SQRT2)]); b.push([t * 1000, c.i / (P.I * Math.SQRT2)]); p.push([t * 1000, c.p / k]); m.push([t * 1000, c.P / k]); }
    chO.set(0, a); chO.set(1, b); chO.set(2, p); chO.set(3, m);
    const pp = [], qq = []; for (let d = -90; d <= 90; d += 2) { pp.push([d, S0 * Math.cos((d * Math.PI) / 180)]); qq.push([d, S0 * Math.sin((d * Math.PI) / 180)]); }
    chP.set(0, pp); chP.set(1, qq); chP.set(2, [[P.phi, S0 * Math.cos(f)]]);
  }
  function read() {
    const c = calc(), f = phi();
    return {
      S: P.U * P.I, P: P.U * P.I * Math.cos(f), Q: P.U * P.I * Math.sin(f), cos: Math.cos(f),
      load: Math.abs(P.phi) === 90 ? (P.phi > 0 ? 'тек катушка (R = 0)' : 'тек конденсатор (R = 0)') : P.phi > 0 ? 'шам + катушка (ток кернеуден қалады)' : P.phi < 0 ? 'шам + конденсатор (ток кернеуден озады)' : 'тек шам (фазалас)',
      p: c.p, dir: c.p >= 0 ? 'көзден жүктемеге →' : '← жүктемеден көзге қайтады',
    };
  }
  lab.onReset(() => { S.t = 0; });
  lab.view('Аспаптар', { target: new THREE.Vector3(-0.12, Y + 0.06, -0.2), r: 0.6, th: 0.0, ph: 1.2 });
  mkAmm(2); mkWat(500); changed();
}
