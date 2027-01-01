// Жарықтың шағылуы мен сынуы: оптикалық диск (Гартль дискісі), екі жартылай цилиндр орта, қызыл лазер (650 нм).
// Сәуле дискінің шеті бойынша центрге бағытталады: дөңес бетке радиус бойымен түскендіктен ол жерде сынбайды,
// тек центрдегі жазық шекарада сынады: n₁ sin α = n₂ sin β. Шағылған/сынған сәуле жарықтығы — Френель формулалары.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { snell, fresnelR } from '../physics.js';

export const meta = {
  title: 'Жарықтың шағылуы мен сынуы',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.2, 0.05), r: 0.75, th: 0.0, ph: 1.45 },
  tip: 'Лазерді тышқанмен диск шеті бойымен жылжыт — түсу бұрышы өзгереді',
};
// 2D нұсқадағы орталар: [n, атауы, түсі]
const MED = { air: [1.0, 'Ауа'], water: [1.33, 'Су'], ice: [1.31, 'Мұз'], glyc: [1.47, 'Глицерин'], glass: [1.5, 'Шыны'], diamond: [2.42, 'Алмаз'] };
const OPTS = Object.entries(MED).map(([k, [n, t]]) => [k, `${t} (n = ${fmt(n, 2)})`]);
const R = 0.15, RS = 0.1, TH = 0.024, DEG = Math.PI / 180;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'm1', label: 'Бірінші орта (жоғарғы)', value: 'air', options: OPTS },
    { type: 'select', key: 'm2', label: 'Екінші орта (төменгі)', value: 'glass', options: OPTS },
    { type: 'range', key: 'alpha', label: 'Түсу бұрышы α', min: 0, max: 89, step: 0.5, value: 40, unit: '°', digits: 1 },
    { type: 'check', key: 'dark', label: 'Бөлмені күңгірттеу (сәуле жақсы көрінеді)', value: true },
  ], changed);
  lab.readouts([
    { key: 'a', label: 'Түсу бұрышы α', unit: '°', digits: 1 },
    { key: 'g', label: 'Шағылу бұрышы γ', unit: '°', digits: 1 },
    { key: 'b', label: 'Сыну бұрышы β', unit: '°', digits: 1 },
    { key: 'ratio', label: 'sin α / sin β', digits: 3 },
    { key: 'n21', label: 'n₂ / n₁', digits: 3 },
    { key: 'crit', label: 'Шекті бұрыш α₀', unit: '°', digits: 1 },
    { key: 'Rf', label: 'Шағылған жарық үлесі (Френель)', unit: '%', digits: 1 },
  ], read);
  lab.charts();
  const chS = lab.chart({ title: 'Сыну заңы: sin β-ның sin α-ға тәуелділігі', x: { label: 'sin α', min: 0, max: 1 }, y: { label: 'sin β', min: 0, max: 1 }, series: [{ name: 'sin β = (n₁/n₂) sin α', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшеулер', color: '#d4531a', dots: true }] });
  const chR = lab.chart({ title: 'Шағылған жарық үлесі R(α)', x: { label: 'α, °', min: 0, max: 90 }, y: { label: 'R, %', min: 0, max: 100 }, series: [{ name: 'Френель формулалары', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Қазір', color: '#d4531a', dots: true }] });
  lab.note('Тығыздығы үлкен ортадан (мысалы, шыныдан) ауаға өткенде α шекті бұрыштан асса — сынған сәуле жоғалады: толық ішкі шағылу.');

  // ---------- оптикалық диск ----------
  const Z = 0.05, C = new THREE.Vector3(0, TABLE_Y + 0.2, Z);
  const discTex = lab.MAT.drawTexture(1024, 1024, (c, w) => {
    const cx = w / 2, r = w / 2 - 6;
    c.fillStyle = '#f5f4ef'; c.beginPath(); c.arc(cx, cx, r, 0, 2 * Math.PI); c.fill();
    c.strokeStyle = '#1b1a14'; c.fillStyle = '#1b1a14'; c.lineWidth = 2;
    for (let d = 0; d < 360; d++) {
      const a = (d * Math.PI) / 180, big = d % 10 === 0, mid = d % 5 === 0, L = big ? 34 : mid ? 22 : 12;
      c.lineWidth = big ? 3 : 1.5; c.beginPath(); c.moveTo(cx + r * Math.sin(a), cx - r * Math.cos(a)); c.lineTo(cx + (r - L) * Math.sin(a), cx - (r - L) * Math.cos(a)); c.stroke();
      if (big) { const lab = d <= 90 ? d : d <= 180 ? 180 - d : d <= 270 ? d - 180 : 360 - d; c.font = '600 26px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(lab), cx + (r - 56) * Math.sin(a), cx - (r - 56) * Math.cos(a)); }
    }
    c.lineWidth = 2; c.setLineDash([10, 8]); c.strokeStyle = '#5a6470';
    c.beginPath(); c.moveTo(cx, cx - r + 70); c.lineTo(cx, cx + r - 70); c.stroke(); // нормаль
    c.setLineDash([]); c.strokeStyle = '#1b1a14'; c.beginPath(); c.moveTo(cx - r + 70, cx); c.lineTo(cx + r - 70, cx); c.stroke(); // шекара
    c.font = '600 28px "IBM Plex Sans", sans-serif'; c.fillStyle = '#5a6470'; c.fillText('нормаль', cx + 62, cx - r + 96);
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 96), new THREE.MeshStandardMaterial({ map: discTex.tex, roughness: 0.75 }));
  disc.position.copy(C); lab.add(disc);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.004, R + 0.004, 0.008, 96), lab.MAT.painted(0x2f3a44)); back.rotation.x = Math.PI / 2; back.position.set(C.x, C.y, Z - 0.0045); lab.add(back);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, C.y - TABLE_Y - R + 0.02, 16), lab.MAT.metal('chrome')); post.position.set(C.x, (TABLE_Y + C.y - R) / 2, Z - 0.012); lab.add(post);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.12), lab.MAT.painted(0x2f3a44)); foot.position.set(C.x, TABLE_Y + 0.01, Z - 0.012); lab.add(foot);
  // жартылай цилиндр орталар
  function halfCyl(upper) {
    const sh = new THREE.Shape(); sh.moveTo(-RS, 0); sh.absarc(0, 0, RS, upper ? Math.PI : Math.PI, upper ? 0 : 2 * Math.PI, upper); sh.lineTo(-RS, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: TH, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 2, curveSegments: 64 });
    geo.translate(0, 0, 0.001);
    const m = new THREE.Mesh(geo); m.position.copy(C); m.userData.shadow = false; lab.add(m); return m;
  }
  const halves = [halfCyl(true), halfCyl(false)];
  function matFor(k) {
    const n = MED[k][0];
    if (k === 'air') return null;
    if (k === 'water' || k === 'glyc') return lab.MAT.liquid(lab.quality, { ior: n, color: k === 'water' ? 0xe4f4f6 : 0xf3f0dc, attenuation: k === 'water' ? 0x9fd3d6 : 0xe8dca8, dist: 0.4, opacity: 0.45 });
    const m = lab.MAT.glass(lab.quality, { thickness: TH, tint: k === 'ice' ? 0xeef7fb : 0xffffff });
    m.ior = Math.min(2.333, n); if (k === 'ice') { m.roughness = 0.18; } if (k === 'diamond') { m.dispersion = 0.044 * 60; m.iridescence = 0.2; }
    return m;
  }
  // лазер
  const las = I.laserBox(); lab.add(las.group);
  const bI = I.beam(), bR = I.beam(), bT = I.beam();
  [bI, bR, bT].forEach((b) => lab.add(b.group));
  const spotM = () => new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const spots = [0, 1].map(() => { const s = new THREE.Mesh(new THREE.CircleGeometry(0.004, 20), spotM()); lab.add(s); return s; });
  const tagB = lab.tag(spots[1], '', new THREE.Vector3(0.03, -0.01, 0)), tagG = lab.tag(spots[0], '', new THREE.Vector3(0.03, 0.01, 0));
  lab.draggable(las.group, {
    normal: new THREE.Vector3(0, 0, 1),
    onDrag(p) { const d = p.clone().sub(C); const a = Math.atan2(-d.x, d.y) / DEG; const v = Math.round(Math.min(89, Math.max(0, Math.abs(a))) * 2) / 2; lab.setP('alpha', v); P.alpha = v; update(); },
  });
  // бөлме жарығы
  const lights = []; lab.scene.traverse((o) => { if (o.isLight && !o.isPointLight) lights.push([o, o.intensity]); });

  // ---------- есептеу және сызу ----------
  const zb = Z + 0.002 + TH + 0.003; // сәуле орта бетінің алдымен өтеді (шыныдағы сәуле көрінуі үшін)
  const onRim = (ang, r) => new THREE.Vector3(C.x + r * Math.sin(ang), C.y + r * Math.cos(ang), zb); // ang — жоғарғы нормальдан сағат тілімен
  const recs = [];
  function calc() { const n1 = MED[P.m1][0], n2 = MED[P.m2][0], a = P.alpha * DEG; return { n1, n2, a, ...snell(n1, n2, a), Rf: fresnelR(n1, n2, a) }; }
  function update() {
    const c = calc(), O = new THREE.Vector3(C.x, C.y, zb);
    halves[0].material = matFor(P.m1) || halves[0].material; halves[0].visible = P.m1 !== 'air';
    halves[1].material = matFor(P.m2) || halves[1].material; halves[1].visible = P.m2 !== 'air';
    // лазер — сол жақ жоғарғы ширекте, центрге қарайды
    const src = onRim(-c.a, R + 0.045);
    las.group.position.copy(src); las.group.rotation.set(0, 0, Math.atan2(O.y - src.y, O.x - src.x)); // корпустың +x осі центрге қарайды
    bI.set(onRim(-c.a, R + 0.033), O, 1);
    const pR = onRim(c.a, R), pT = c.tir ? null : onRim(Math.PI - c.b, R);
    bR.set(O, pR, Math.max(0.05, c.Rf));
    if (pT) bT.set(O, pT, 1 - c.Rf); else bT.group.visible = false;
    spots[0].position.copy(pR); spots[0].material.opacity = Math.max(0.15, c.Rf);
    spots[1].visible = !!pT; if (pT) spots[1].position.copy(pT);
    tagG.set('γ = ' + fmt(P.alpha, 1) + '°'); tagB.set(pT ? 'β = ' + fmt(c.b / DEG, 1) + '°' : '');
    chR.set(1, [[P.alpha, c.Rf * 100]]);
  }
  function theory() {
    const n1 = MED[P.m1][0], n2 = MED[P.m2][0], a = [], r = [];
    for (let i = 0; i <= 100; i++) { const sa = i / 100, sb = (n1 * sa) / n2; if (sb > 1) { a.push([n2 / n1, 1]); break; } a.push([sa, sb]); }
    for (let d = 0; d <= 90; d += 0.5) r.push([d, fresnelR(n1, n2, d * DEG) * 100]);
    chS.set(0, a); chR.set(0, r);
  }
  function record() { const c = calc(); if (!c.tir && P.alpha > 0) { recs.push([Math.sin(c.a), Math.sin(c.b)]); chS.set(1, recs.slice()); } }
  let recT = null;
  function changed(key) {
    if (key === 'dark') { lights.forEach(([l, i0]) => (l.intensity = P.dark ? i0 * 0.22 : i0)); return; }
    if (key === 'm1' || key === 'm2') { recs.length = 0; chS.set(1, []); theory(); }
    update(); clearTimeout(recT); recT = setTimeout(record, 400); // бұрышты таңдап болған соң өлшеу кестеге жазылады
  }
  function read() {
    const c = calc();
    return { a: P.alpha, g: P.alpha, b: c.tir ? 'Толық ішкі шағылу' : c.b / DEG, ratio: c.tir || P.alpha === 0 ? null : Math.sin(c.a) / Math.sin(c.b), n21: c.n2 / c.n1, crit: c.crit ? c.crit / DEG : 'жоқ (n₁ < n₂)', Rf: c.Rf * 100 };
  }
  lab.onReset(() => { recs.length = 0; chS.set(1, []); });
  lab.view('Диск (жақын)', { target: C.clone(), r: 0.45, th: 0, ph: Math.PI / 2 });
  lab.view('Бүйірден', { target: C.clone(), r: 0.6, th: 0.7, ph: 1.35 });
  theory(); update(); changed('dark'); record();
}
