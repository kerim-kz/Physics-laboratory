// Массалар центрінің қозғалысы: салют снаряды траекторияның ең жоғарғы нүктесінде екі жарқыншаққа бөлінеді. Жарылыс — ішкі күш,
// сондықтан жүйенің импульсі өзгермейді және массалар центрі бұрынғы парабола бойымен қозғала береді (жарқыншақтар жерге түскенше).
// Үстелдегі макет масштабпен кішірейтілген (масштаб параметрлерге қарай автоматты таңдалады), ал өлшеулер нақты метрмен.
// Жорамал: ауаның кедергісі ескерілмейді. Жарылыс бағытын траектория жазықтығынан бұруға болады — 3D-де де ереже орындалады.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { shellBurst, G_EARTH } from '../physics.js';

export const meta = {
  title: 'Массалар центрінің қозғалысы: жарылған снаряд',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.2, 0.0), r: 1.45, th: 0.35, ph: 1.25 },
  tip: '«Бастау» — снаряд ұшады · жарылыстан кейін сары нүкте (массалар центрі) қандай сызықпен қозғалады?',
};
const Y = TABLE_Y, BX = 1.5, BZ = 0.72, X0 = -0.62, GY = Y + 0.03, NT = 1200;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'v0', label: 'Бастапқы жылдамдық v₀', min: 15, max: 35, step: 1, value: 25, unit: 'м/с', digits: 0 },
    { type: 'range', key: 'ang', label: 'Лақтыру бұрышы α', min: 30, max: 75, step: 5, value: 55, unit: '°', digits: 0 },
    { type: 'range', key: 'ratio', label: 'Бірінші (қызыл) жарқыншақтың массалық үлесі', min: 20, max: 80, step: 5, value: 30, unit: '%', digits: 0 },
    { type: 'range', key: 'dv', label: 'Жарылыстың «серпіні» (жарқыншақтардың салыстырмалы жылдамдығы)', min: 4, max: 20, step: 2, value: 10, unit: 'м/с', digits: 0 },
    { type: 'range', key: 'az', label: 'Жарылыс бағыты (траектория жазықтығынан бұрылуы)', min: 0, max: 90, step: 15, value: 0, unit: '°', digits: 0 },
  ], changed);
  const par = () => ({ v0: P.v0, ang: P.ang, f: P.ratio / 100, dv: P.dv, az: P.az });
  const S = { t: 0, done: false, k: 0.01, tr: [[], [], [], []] };
  const vcx = (t) => { const a = shellBurst(par(), t), b = shellBurst(par(), t + 1e-3); return (b.c[0] - a.c[0]) / 1e-3; };
  lab.readouts([
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 2 },
    { key: 'xc', label: 'Массалар центрі: x_c', unit: 'м', digits: 1 },
    { key: 'yc', label: 'Массалар центрі: y_c (биіктігі)', unit: 'м', digits: 1 },
    { key: 'zc', label: 'Массалар центрі: z_c (бүйірге)', unit: 'м', digits: 2 },
    { key: 'xp', label: 'Жарылмаған снаряд: x = v₀t cos α', unit: 'м', digits: 1 },
    { key: 'dev', label: 'Массалар центрінің параболадан ауытқуы', unit: 'м', digits: 2 },
    { key: 'vx', label: 'Массалар центрі жылдамдығының горизонталь құраушысы', unit: 'м/с', digits: 2 },
    { key: 'st', label: 'Күйі' },
  ], () => {
    const p = par(), s = shellBurst(p, S.t), a = (P.ang * Math.PI) / 180, xp = P.v0 * Math.cos(a) * S.t, yp = P.v0 * Math.sin(a) * S.t - (G_EARTH * S.t * S.t) / 2;
    const landed = s.boom && (S.t >= s.land1 || S.t >= s.land2);
    return { t: S.t, xc: s.c[0], yc: s.c[1], zc: s.c[2], xp, dev: Math.hypot(s.c[0] - xp, s.c[1] - yp, s.c[2]), vx: vcx(S.t), st: !s.boom ? 'снаряд ұшып келеді' : landed ? 'жарқыншақтың бірі жерге түсті: жердің реакция күші — сыртқы күш, массалар центрі параболадан ауытқиды' : 'жарылыстан кейін: массалар центрі сол парабола бойымен қозғалады' };
  });
  lab.charts();
  const ch = lab.chart({ title: 'Траекториялар (траектория жазықтығындағы проекциясы)', x: { label: 'x, м', min: 0, max: 80 }, y: { label: 'y, м', min: 0, minSpan: 10 }, series: [{ name: 'Жарылмаған снаряд', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Массалар центрі', color: '#d4a106', width: 2.5 }, { name: 'Қызыл жарқыншақ', color: '#d2382b', width: 1.5 }, { name: 'Көк жарқыншақ', color: '#1f6feb', width: 1.5 }] });
  lab.note('Жарылыс кезінде жарқыншақтарға тек ішкі күштер әсер етеді: m₁u⃗₁ + m₂u⃗₂ = 0. Сондықтан жүйенің импульсі және массалар центрінің үдеуі (g) өзгермейді — центр жарылмаған снарядтың параболасымен қозғалады. Тек бір жарқыншақ жерге түскенде сыртқы күш (жердің реакциясы) пайда болады. Жарылыс бағытын бұрсаң, жарқыншақтар траектория жазықтығынан шығады, бірақ центр сол жазықтықта қалады.');

  // ---------- макет: алаң ----------
  const fieldT = lab.MAT.drawTexture(1024, 512, (c, w, h) => {
    c.fillStyle = '#3f6b35'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${30 + Math.random() * 40},${80 + Math.random() * 60},${30 + Math.random() * 30},.35)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 5); }
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(BX, 0.03, BZ), [lab.MAT.wood({ tone: [120, 86, 52] }), lab.MAT.wood({ tone: [120, 86, 52] }), new THREE.MeshStandardMaterial({ map: fieldT.tex, roughness: 0.95 }), lab.MAT.wood({ tone: [120, 86, 52] }), lab.MAT.wood({ tone: [120, 86, 52] }), lab.MAT.wood({ tone: [120, 86, 52] })]);
  base.position.set(0, Y + 0.015, 0); lab.add(base);
  // қашықтық белгілері (10 м сайын)
  const marks = new THREE.Group(); lab.add(marks);
  const scaleTag = lab.tag(base, '', new THREE.Vector3(0.55, 0.02, BZ / 2));
  // миномёт (ұшыру қондырғысы)
  const gun = new THREE.Group(); gun.position.set(X0, GY, 0); lab.add(gun);
  gun.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.012, 24), lab.MAT.painted(0x3b4a2f, 0.5)));
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.07, 20), lab.MAT.painted(0x2a3322, 0.45)); tube.position.y = 0.035; const tubeG = new THREE.Group(); tubeG.add(tube); tubeG.position.y = 0.006; gun.add(tubeG);
  lab.tag(gun, 'Ұшыру қондырғысы', new THREE.Vector3(0, -0.02, 0.07));
  // снаряд, жарқыншақтар, массалар центрі
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.012, 24, 16), lab.MAT.painted(0xd9d2bf, 0.4)); lab.add(shell);
  const frag = [0xd2382b, 0x1f6feb].map((c) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.8 })); lab.add(m); return m; });
  const cm = new THREE.Group(); lab.add(cm);
  const cmM = new THREE.MeshBasicMaterial({ color: 0xffd23f });
  cm.add(new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0022, 8, 32), cmM));
  for (const r of [0, Math.PI / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.003, 0.003), cmM); b.rotation.z = r; cm.add(b); }
  const cmTag = lab.tag(cm, 'массалар центрі', new THREE.Vector3(0, 0.03, 0));
  const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); lab.add(flash);
  // іздер
  const mkLine = (color, dashed) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NT * 3), 3));
    const l = new THREE.Line(g, dashed ? new THREE.LineDashedMaterial({ color, dashSize: 0.02, gapSize: 0.014, transparent: true, opacity: 0.8 }) : new THREE.LineBasicMaterial({ color })); l.frustumCulled = false; lab.add(l); return l;
  };
  const para = mkLine(0xe8ecef, true), lines = [mkLine(0xffd23f), mkLine(0xff6b5a), mkLine(0x6bb8ff)];
  const W = (p) => new THREE.Vector3(X0 + p[0] * S.k, GY + Math.max(0, p[1]) * S.k, p[2] * S.k);
  const setLine = (l, pts) => { const a = l.geometry.attributes.position.array, n = Math.min(NT, pts.length); for (let i = 0; i < n; i++) { const v = W(pts[i]); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; } l.geometry.attributes.position.needsUpdate = true; l.geometry.setDrawRange(0, n); return n; };

  function layout() {
    const p = par(), a = (P.ang * Math.PI) / 180, T = (2 * P.v0 * Math.sin(a)) / G_EARTH, H = (P.v0 * Math.sin(a)) ** 2 / (2 * G_EARTH);
    let xmax = P.v0 * Math.cos(a) * T, zmax = 1;
    for (let t = 0; t <= T * 1.6; t += 0.05) { const s = shellBurst(p, t); xmax = Math.max(xmax, s.p1[0], s.p2[0]); zmax = Math.max(zmax, Math.abs(s.p1[2]), Math.abs(s.p2[2])); }
    S.k = Math.min((BX - 0.18) / xmax, 0.55 / H, (BZ / 2 - 0.04) / zmax);
    const pts = []; for (let i = 0; i <= 120; i++) { const t = (T * i) / 120; pts.push([P.v0 * Math.cos(a) * t, P.v0 * Math.sin(a) * t - (G_EARTH * t * t) / 2, 0]); }
    setLine(para, pts); para.computeLineDistances();
    tubeG.rotation.z = -(Math.PI / 2 - a);
    // 10 м белгілері
    while (marks.children.length) { const c = marks.children.pop(); c.geometry.dispose(); }
    for (let x = 10; x * S.k < BX - 0.15; x += 10) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.001, 0.05), new THREE.MeshBasicMaterial({ color: 0xf2f2e8 })); m.position.set(X0 + x * S.k, GY + 0.0006, BZ / 2 - 0.05); marks.add(m); }
    scaleTag.set(`Макет масштабы 1 : ${Math.round(1 / S.k)} · ақ сызықтар — 10 м сайын`);
    ch.config({ x: { label: 'x, м', min: 0, max: Math.ceil(xmax / 10) * 10 }, y: { label: 'y, м', min: 0, max: Math.ceil((H * 1.25) / 5) * 5 } });
    ch.set(0, pts.map((q) => [q[0], q[1]]));
  }
  lab.onStep((dt) => {
    if (S.done) init();
    const p = par();
    S.t += dt; const s = shellBurst(p, S.t);
    S.tr[0].push(s.c); if (s.boom) { S.tr[1].push(s.p1); S.tr[2].push(s.p2); }
    if (s.c[1] >= 0) ch.push(1, s.c[0], s.c[1]);
    if (s.boom) { if (S.t <= s.land1 + 0.05) ch.push(2, s.p1[0], s.p1[1]); if (S.t <= s.land2 + 0.05) ch.push(3, s.p2[0], s.p2[1]); }
    if (s.boom && S.t > s.land1 && S.t > s.land2) { S.done = true; lab.pause(); }
  });
  lab.onFrame(() => {
    const p = par(), s = shellBurst(p, S.t);
    shell.visible = !s.boom; shell.position.copy(W(s.c)).add(new THREE.Vector3(0, 0.012, 0));
    frag.forEach((m, i) => { m.visible = s.boom; m.position.copy(W(i ? s.p2 : s.p1)); m.scale.setScalar(0.005 + 0.012 * (i ? 1 - p.f : p.f)); });
    const cv = W(s.c); cm.position.copy(cv); cm.visible = s.boom; cmTag.hidden = !s.boom;
    const landed = s.boom && (S.t >= s.land1 || S.t >= s.land2); cmM.color.setHex(landed ? 0xb0a070 : 0xffd23f);
    cm.quaternion.copy(lab.camera.quaternion);
    const fb = S.t - s.tb; flash.visible = s.boom && fb < 0.6; if (flash.visible) { flash.position.copy(W(shellBurst(p, s.tb).c)); flash.scale.setScalar(0.01 + 0.08 * fb); flash.material.opacity = 0.9 * (1 - fb / 0.6); }
    setLine(lines[0], S.tr[0]); setLine(lines[1], S.tr[1]); setLine(lines[2], S.tr[2]);
  });
  function init() { S.t = 0; S.done = false; S.tr = [[], [], [], []]; ch.clear(); layout(); }
  function changed() { init(); }
  lab.onReset(init);
  lab.view('Бүйірден', { target: new THREE.Vector3(0, Y + 0.2, 0), r: 1.6, th: 0.0, ph: 1.5 });
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0, Y, 0), r: 1.6, th: 0.0, ph: 0.02 });
  init();
}
