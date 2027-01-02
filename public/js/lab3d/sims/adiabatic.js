// Адиабаталық процесс: пневматикалық тұтандырғыш (қалың қабырғалы мөлдір цилиндр, поршень, түбінде мақта).
// Тез сығу — жылу алмасуға уақыт жоқ: pVᵞ = const, TV^(γ−1) = const (ауа, γ = 1,4). Баяу сығу — изотермалық: pV = const.
// Жорамалдар: мақтаның тұтану температурасы ≈ 230 °C (2D нұсқадағыдай); сығылған соң газ қабырғалар арқылы
// τ = 4 с уақыт тұрақтысымен бөлме температурасына дейін суиды (V тұрақты). Анимация баяулатылған.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { gasCompress } from '../physics.js';

export const meta = {
  title: 'Адиабаталық процесс',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.19, 0.0), r: 0.72, th: 0.3, ph: 1.22 },
  rMin: 0.15,
  tip: '«Бастау» — поршень басылады · сығу дәрежесін және жылдамдығын өзгертіп, мақтаның тұтанатын-тұтанбайтынын бақыла',
};
const Y = TABLE_Y, T0 = 293, P0 = 101.3e3, GAM = 1.4, RI = 0.006, L1 = 0.15, TAU = 4, FIRE_C = 230;
const V1 = Math.PI * RI * RI * L1; // м³
const Y0 = Y + 0.03 + 0.014; // газ бағанының түбі

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'k', label: 'Сығу дәрежесі V₁/V₂', min: 2, max: 20, step: 1, value: 12, digits: 0 },
    { type: 'select', key: 'speed', label: 'Сығу', value: 'fast', options: [['fast', 'Тез (адиабаталық)'], ['slow', 'Баяу (изотермалық)']] },
    { type: 'check', key: 'cool', label: 'Сығылғаннан кейін газ қабырға арқылы суиды', value: true },
  ], changed);
  lab.readouts([
    { key: 'r', label: 'Көлемнің кемуі V₁/V', digits: 1 },
    { key: 'p', label: 'Газ қысымы p', unit: 'кПа', digits: 0 },
    { key: 'T', label: 'Газ температурасы t', unit: '°C', digits: 0 },
    { key: 'A', label: 'Поршеннің газға жасаған жұмысы A', unit: 'Дж', digits: 2 },
    { key: 'f', label: 'Мақта' },
  ], read);
  lab.charts();
  const ch1 = lab.chart({ title: 'Газ күйінің диаграммасы p(V)', x: { label: 'V, мл', min: 0, max: V1 * 1e6 * 1.02 }, y: { label: 'p, кПа', min: 0, minSpan: 300 }, series: [{ name: 'Адиабата pVᵞ = const', color: '#d2382b', dash: [6, 4], width: 1.5 }, { name: 'Изотерма pV = const', color: '#1f6feb', dash: [6, 4], width: 1.5 }, { name: 'Процесс', color: '#111', width: 2.5 }] });
  const ch2 = lab.chart({ title: 'Газ температурасы t(τ)', x: { label: 'τ, с', min: 0, span: 6 }, y: { label: 't, °C', min: 0, minSpan: 300 }, series: [{ name: 'Газ', color: '#d4531a', width: 2.5 }, { name: 'Мақтаның тұтануы ≈ 230 °C', color: '#8a94a0', dash: [5, 4], width: 1.5 }] });
  lab.note('Поршень тез басылғанда газ жылуды сыртқа беріп үлгермейді (Q = 0): жасалған жұмыс түгел ішкі энергияға айналады, ΔU = A, газ қатты қызады. Баяу басқанда газ қабырғалар арқылы суып үлгереді — температура тұрақты.');

  // ---------- тұтандырғыш ----------
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.12), lab.MAT.wood({ tone: [150, 104, 62] })); base.position.set(0, Y + 0.015, 0); lab.add(base);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.021, 0.014, 40), lab.MAT.metal('brass')); cap.position.set(0, Y + 0.03 + 0.007, 0); lab.add(cap);
  const TH = 0.17;
  const tubeO = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, TH, 48, 1, true), lab.MAT.glass('low')); tubeO.position.set(0, Y0 + TH / 2, 0); tubeO.renderOrder = 2; lab.add(tubeO);
  const tubeI = new THREE.Mesh(new THREE.CylinderGeometry(RI, RI, TH, 32, 1, true), lab.MAT.glass('low')); tubeI.position.copy(tubeO.position); tubeI.renderOrder = 2; lab.add(tubeI);
  const ring = new THREE.Mesh(new THREE.RingGeometry(RI, 0.017, 48), lab.MAT.glass('low')); ring.rotation.x = -Math.PI / 2; ring.position.set(0, Y0 + TH, 0); ring.renderOrder = 2; lab.add(ring);
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 40, 1, false), lab.MAT.metal('brass')); topCap.position.set(0, Y0 + TH + 0.005, 0); lab.add(topCap);
  // шкала (мл) — цилиндрдің алдыңғы бетінде
  const scaleTex = lab.MAT.drawTexture(128, 1024, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = '#1b1a14'; c.font = '600 30px "IBM Plex Mono", monospace';
    const ml = V1 * 1e6, ppm = h / (TH / L1 * ml); // пиксель / мл
    for (let v = 0; v <= Math.floor(ml); v++) { const y = h - v * ppm; c.fillRect(0, y - 2, v % 5 === 0 ? 46 : 24, 3); if (v % 5 === 0 && v) c.fillText(String(v), 52, y + 10); }
  });
  const scale = new THREE.Mesh(new THREE.CylinderGeometry(0.0172, 0.0172, TH, 24, 1, true, -0.35, 0.7), new THREE.MeshBasicMaterial({ map: scaleTex.tex, transparent: true, depthWrite: false }));
  scale.position.copy(tubeO.position); scale.renderOrder = 3; lab.add(scale);
  // газ (түсі — температураның шартты көрсеткіші)
  const gasM = new THREE.MeshBasicMaterial({ color: 0x9fc8ff, transparent: true, opacity: 0.12, depthWrite: false });
  const gas = new THREE.Mesh(new THREE.CylinderGeometry(RI - 0.0004, RI - 0.0004, 1, 24), gasM); gas.renderOrder = 1; lab.add(gas);
  // поршень, шток, тұтқа
  const piston = new THREE.Group(); lab.add(piston);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(RI - 0.0002, RI - 0.0002, 0.012, 32), lab.MAT.rubber(0x1c1c1c)); head.position.y = 0.006; piston.add(head);
  for (const dy of [0.003, 0.009]) { const o = new THREE.Mesh(new THREE.TorusGeometry(RI - 0.0006, 0.0008, 8, 32), lab.MAT.rubber(0x5b1d1d)); o.rotation.x = Math.PI / 2; o.position.y = dy; piston.add(o); }
  const ROD = 0.165; const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, ROD, 16), lab.MAT.metal('chrome')); rod.position.y = 0.012 + ROD / 2; piston.add(rod);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.08, 24), lab.MAT.wood({ tone: [120, 70, 40] })); handle.rotation.z = Math.PI / 2; handle.position.y = 0.012 + ROD + 0.008; piston.add(handle);
  // мақта
  const cotton = new THREE.Group(); cotton.position.set(0, Y0, 0); lab.add(cotton);
  const cotM = new THREE.MeshStandardMaterial({ color: 0xf6f4ee, roughness: 1 });
  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.0016 + rnd() * 0.0012, 1), cotM); m.position.set((rnd() - 0.5) * 0.007, 0.0015 + rnd() * 0.004, (rnd() - 0.5) * 0.007); cotton.add(m); }
  const flameM = new THREE.MeshBasicMaterial({ color: 0xffa531, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const flame = new THREE.Mesh(new THREE.SphereGeometry(RI * 0.95, 20, 16), flameM); flame.scale.set(1, 1.6, 1); flame.position.set(0, Y0 + 0.008, 0); flame.renderOrder = 4; lab.add(flame);
  const fireLight = new THREE.PointLight(0xff8a2a, 0, 0.6, 2); fireLight.position.set(0, Y0 + 0.01, 0.02); lab.add(fireLight);
  const cotTag = lab.tag(cotton, 'мақта', new THREE.Vector3(0.03, 0.0, 0.02));
  // датчиктер
  const pm = I.multimeter({ unit: 'кПа', color: 0x2e7d32 }); pm.group.position.set(0.18, Y, 0.08); pm.group.rotation.y = -0.5; lab.add(pm.group);
  const tm = I.multimeter({ unit: '°C', color: 0xc0392b }); tm.group.position.set(-0.17, Y, 0.09); tm.group.rotation.y = 0.5; lab.add(tm.group);
  lab.tag(pm.group, 'Қысым датчигі', new THREE.Vector3(0, 0.1, 0));
  lab.tag(tm.group, 'Газ температурасы (есептелген)', new THREE.Vector3(0, 0.1, 0));
  const hose = I.wire({ color: 0x9aa4ad, radius: 0.0022 }); lab.add(hose.group); hose.set(new THREE.Vector3(0.02, Y + 0.037, 0), pm.group.position.clone().add(new THREE.Vector3(-0.03, 0.03, -0.03)), Y);
  const tw = I.wire({ color: 0x333333 }); lab.add(tw.group); tw.set(new THREE.Vector3(-0.02, Y + 0.037, 0), tm.group.position.clone().add(new THREE.Vector3(0.03, 0.03, -0.03)), Y);
  const press = I.arrow({ color: 0x2e7d32, radius: 0.004 }); lab.add(press.group);

  // ---------- күй ----------
  // фаза: 0 — бастапқы, 1 — сығу, 2 — ұстап тұру (суу), s ∈ [0; 1] — поршень жүрісі
  const S = { ph: 0, s: 0, t: 0, T: T0, p: P0, T2: T0, p2: P0, fire: false, burn: 0, path: [], hist: [] };
  const fast = () => P.speed === 'fast';
  const rOf = (s) => 1 / (1 - (1 - 1 / P.k) * s);
  function init() {
    Object.assign(S, { ph: 0, s: 0, t: 0, T: T0, p: P0, T2: T0, p2: P0, fire: false, burn: 0, done: false, path: [], hist: [] });
    ch1.set(2, []); ch2.set(0, []); theory(); draw();
  }
  function reset() { lab.pause(); init(); }
  const finish = () => { S.done = true; lab.pause(); };
  lab.onStep((dt) => {
    if (S.done) init(); // тәжірибе аяқталған соң «Бастау» — жаңа сығу
    S.t += dt;
    if (S.ph < 2) {
      S.ph = 1; S.s = Math.min(1, S.s + dt / (fast() ? 0.6 : 5));
      const g = gasCompress({ r: rOf(S.s), p0: P0, T0, gamma: GAM, adiabatic: fast() }); S.T = g.T; S.p = g.p;
      if (S.s >= 1) { S.ph = 2; S.T2 = S.T; S.p2 = S.p; S.t0 = S.t; }
    } else if (P.cool && fast()) {
      S.T = T0 + (S.T2 - T0) * Math.exp(-(S.t - S.t0) / TAU); S.p = (S.p2 * S.T) / S.T2;
      if (S.t - S.t0 > 6) finish();
    } else if (S.t - S.t0 > 1) finish();
    if (S.T - 273 > FIRE_C) S.fire = true;
    if (S.fire) S.burn = Math.min(1, S.burn + dt / 0.35);
    S.path.push([(V1 / rOf(S.s)) * 1e6, S.p / 1e3]); S.hist.push([S.t, S.T - 273]);
    ch1.set(2, S.path); ch2.set(0, S.hist); ch2.set(1, [[0, FIRE_C], [Math.max(6, S.t), FIRE_C]]);
    draw();
  });
  lab.onFrame(() => {
    // жалын: тұтанған сәтте жарқ етеді де, мақта жанып біткенде сөнеді
    const f = S.fire ? Math.sin(Math.PI * Math.min(1, S.burn)) : 0;
    flameM.opacity = 0.85 * f; fireLight.intensity = 1.6 * f; flame.scale.set(1, 1.2 + 1.6 * f, 1);
  });
  function draw() {
    const L = L1 / rOf(S.s); piston.position.set(0, Y0 + L, 0);
    gas.scale.y = L; gas.position.set(0, Y0 + L / 2, 0);
    const u = Math.min(1, Math.max(0, (S.T - T0) / 500)); gasM.color.setRGB(0.62 + 0.38 * u, 0.78 - 0.35 * u, 1 - 0.85 * u); gasM.opacity = 0.1 + 0.3 * u;
    const b = S.burn; cotM.color.setRGB(0.965 - 0.9 * b, 0.957 - 0.9 * b, 0.93 - 0.88 * b); cotton.scale.setScalar(1 - 0.75 * b);
    cotTag.set(S.fire ? (b < 1 ? 'мақта тұтанды!' : 'мақта жанып кетті') : 'мақта');
    pm.show(fmt(S.p / 1e3, 0)); tm.show(fmt(S.T - 273, 0));
    const pushing = S.ph === 1; press.group.visible = pushing;
    if (pushing) press.set(new THREE.Vector3(0.025, Y0 + L + ROD + 0.08, 0), new THREE.Vector3(0, -1, 0), 0.06);
  }
  function theory() {
    const a = [], iso = [];
    for (let i = 0; i <= 100; i++) { const r = 1 + ((P.k - 1) * i) / 100, V = (V1 / r) * 1e6; a.push([V, gasCompress({ r, p0: P0, T0 }).p / 1e3]); iso.push([V, gasCompress({ r, p0: P0, T0, adiabatic: false }).p / 1e3]); }
    ch1.set(0, a); ch1.set(1, iso); ch2.set(1, [[0, FIRE_C], [6, FIRE_C]]);
  }
  function changed() { reset(); }
  lab.onReset(() => reset());
  function read() {
    const r = rOf(S.s), A = fast() ? (P0 * V1 * (r ** (GAM - 1) - 1)) / (GAM - 1) : P0 * V1 * Math.log(r);
    return { r, p: S.p / 1e3, T: S.T - 273, A: S.ph ? A : 0, f: S.fire ? 'тұтанды!' : S.ph === 2 ? 'тұтанбады' : '—' };
  }
  lab.view('Мақта', { target: new THREE.Vector3(0, Y0 + 0.01, 0), r: 0.2, th: 0.2, ph: 1.45 });
  reset();
}
