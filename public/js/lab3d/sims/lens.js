// Жұқа линза: оптикалық скамьяда жарық берілген нәрсе («F» әрпі), линза және экран.
// Кескін орны: 1/F = 1/d + 1/f; ұлғайту Γ = f/d. Экранда кескін тек s = f болғанда анық:
// басқа жерде әр нүкте диаметрі c = D·|s − f|/f болатын шашырау дағына айналады (D — линза диаметрі).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { thinLens } from '../physics.js';

export const meta = {
  title: 'Жұқа линза',
  view: { target: new THREE.Vector3(-0.02, TABLE_Y + 0.2, 0.05), r: 0.62, th: 0.12, ph: 1.4 },
  tip: 'Экранды (не нәрсені) скамья бойымен тышқанмен жылжытып, анық кескінді тап',
};
const AX = 0.16, BENCH = 1.0, LX = -0.05, SMAX = 0.5, CM = 0.01;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'type', label: 'Линза түрі', value: 'conv', options: [['conv', 'Жинағыш линза'], ['div', 'Шашыратқыш линза']] },
    { type: 'range', key: 'F', label: 'Фокус аралығы |F|', min: 2, max: 12, step: 0.5, value: 6, unit: 'см', digits: 1 },
    { type: 'range', key: 'd', label: 'Нәрседен линзаға дейін d', min: 1, max: 40, step: 0.5, value: 15, unit: 'см', digits: 1 },
    { type: 'range', key: 'h', label: 'Нәрсе биіктігі h', min: 1, max: 4, step: 0.5, value: 2, unit: 'см', digits: 1 },
    { type: 'range', key: 's', label: 'Линзадан экранға дейін s', min: 2, max: 50, step: 0.1, value: 20, unit: 'см', digits: 1 },
    { type: 'check', key: 'rays', label: 'Сипаттамалық сәулелерді көрсету', value: true },
    { type: 'check', key: 'dark', label: 'Бөлмені күңгірттеу', value: true },
  ], changed);
  lab.readouts([
    { key: 'f', label: 'Линзадан кескінге дейін f' },
    { key: 'D', label: 'Оптикалық күш D = 1/F', unit: 'дптр', digits: 1 },
    { key: 'G', label: 'Ұлғайту Γ = |f|/d', digits: 2 },
    { key: 'H', label: 'Кескін биіктігі' },
    { key: 'kind', label: 'Кескін сипаты' },
    { key: 'scr', label: 'Экрандағы кескін' },
  ], read);
  lab.charts();
  const chL = lab.chart({ title: 'Линза формуласы: 1/f-тің 1/d-ға тәуелділігі', x: { label: '1/d, дптр', min: 0, max: 100 }, y: { label: '1/f, дптр', sym: true, minSpan: 20 }, series: [{ name: '1/f = 1/F − 1/d', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Экранда анық кескін (1/s)', color: '#d4531a', dots: true }] });
  const chG = lab.chart({ title: 'Ұлғайтудың нәрсе орнына тәуелділігі Γ(d)', x: { label: 'd, см', min: 0, max: 40 }, y: { label: 'Γ', min: 0, max: 5 }, series: [{ name: 'Γ = |f|/d', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Қазір', color: '#d4531a', dots: true }] });
  lab.note('Экранды жылжытып, кескін ең анық болған жерді тап — сол кезде s = f. Нәрсе фокустан жақын болса (d < F), экранда кескін шықпайды: жорамал кескінді линза арқылы ғана көруге болады.');

  // ---------- оптикалық скамья ----------
  const Z = 0.05, Y0 = TABLE_Y;
  const bench = I.opticalBench({ L: BENCH }); bench.group.position.set(0, Y0, Z); lab.add(bench.group);
  const yA = Y0 + bench.top + AX; // оптикалық ось биіктігі
  const mkRider = () => { const r = I.rider(AX); r.group.position.y = Y0 + bench.top - 0.03; lab.add(r.group); return r; };
  const rObj = mkRider(), rLens = mkRider(), rScr = mkRider();
  const obj = I.lightObject(); lab.add(obj.group);
  let lens = null;
  const scr = I.screen({ w: 0.12, h: 0.1 }); lab.add(scr.group);
  const ghost = new THREE.Group(); lab.add(ghost);
  const rays = [0, 1, 2].map(() => [I.beam({ color: 0xffc83a, radius: 0.0007 }), I.beam({ color: 0xffc83a, radius: 0.0007 }), I.beam({ color: 0xffe9a8, radius: 0.0004 })]);
  rays.flat().forEach((b) => lab.add(b.group));
  const lights = []; lab.scene.traverse((o) => { if (o.isLight && !o.isPointLight) lights.push([o, o.intensity]); });
  // нәрсе мен экранды сүйреу
  const RANGE = { d: [1, 40], s: [2, 50] };
  const dragX = (key, sign) => ({
    normal: new THREE.Vector3(0, 0, 1),
    onDrag(p) { const v = Math.round(((sign * (p.x - LX)) / CM) * 10) / 10; const c = Math.min(RANGE[key][1], Math.max(RANGE[key][0], v)); lab.setP(key, c); P[key] = c; update(); },
  });
  lab.draggable(rObj.group, dragX('d', -1)); lab.draggable(obj.group, dragX('d', -1));
  lab.draggable(rScr.group, dragX('s', 1)); lab.draggable(scr.group, dragX('s', 1));

  function buildLens() {
    if (lens) lab.scene.remove(lens.group);
    lens = I.lensModel(lab.quality, { F: P.F * CM, conv: P.type === 'conv', D: 0.04 });
    lens.group.position.set(LX, yA, Z); lab.add(lens.group);
  }
  const Fm = () => (P.type === 'conv' ? 1 : -1) * P.F * CM;
  const calc = () => thinLens(Fm(), P.d * CM);

  // экрандағы кескін: «F» пішіні Γ есе ұлғайтылған (төңкерілген), шашырау дағының өлшеміне сай бұлыңғыр
  function drawScreen(c) {
    const s = P.s * CM, a = lens.a;
    scr.img.redraw((ctx, W, H) => {
      const ppm = W / scr.w, cx = W / 2, cy = H / 2;
      // линзадан өткен жарықтың жалпы жарықтандыруы (фон)
      // күңгірт экран + линзадан өткен жарықтың жалпы дағы
      ctx.fillStyle = P.dark ? '#5c5a56' : '#b9b6ae'; ctx.fillRect(0, 0, W, H);
      const gl = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.6); gl.addColorStop(0, 'rgba(255,225,170,0.22)'); gl.addColorStop(1, 'rgba(255,225,170,0)'); ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
      if (!c.real || c.inf) return;
      const blur = (2 * a * Math.abs(s - c.f)) / c.f; // шашырау дағының диаметрі, м
      const G = c.G, h = P.h * CM;
      const bright = Math.min(1, 0.9 / (0.35 + G * G * 0.5 + (blur * ppm) / 40));
      ctx.save(); ctx.filter = `blur(${Math.max(0, (blur * ppm) / 2.2).toFixed(1)}px)`;
      ctx.fillStyle = `rgba(255,246,220,${bright.toFixed(3)})`; ctx.shadowColor = 'rgba(255,220,150,0.8)'; ctx.shadowBlur = 6;
      const t = Math.max(0.002, h * 0.14);
      const rect = (z0, y0, zw, yh) => { // нәрсе жазықтығындағы тіктөртбұрышты кескін жазықтығына көшіреміз: (y, z) → (G·y, G·z)
        const zA = G * z0, zB = G * (z0 + zw), yA2 = G * y0, yB = G * (y0 + yh);
        ctx.fillRect(cx + Math.min(zA, zB) * ppm, cy - Math.max(yA2, yB) * ppm, Math.abs(zB - zA) * ppm, Math.abs(yB - yA2) * ppm);
      };
      rect(-t / 2, 0, t, h); rect(-t / 2, h - t, h * 0.55, t); rect(-t / 2, h * 0.55 - t / 2, h * 0.38, t);
      ctx.restore();
    });
  }
  function setRay(b, p, q, on = true, I0 = 0.9) { if (on) b.set(p, q, I0); else b.group.visible = false; }
  function update() {
    const c = calc(), F = Fm(), d = P.d * CM, h = P.h * CM, s = P.s * CM;
    rLens.group.position.x = LX; rObj.group.position.x = LX - d; rScr.group.position.x = LX + s;
    rObj.group.position.z = rLens.group.position.z = rScr.group.position.z = Z;
    obj.setH(h); obj.group.position.set(LX - d, yA, Z);
    scr.group.position.set(LX + s, yA, Z);
    drawScreen(c);
    // жорамал кескін — линза арқылы көрінетін «елес»
    while (ghost.children.length) ghost.remove(ghost.children[0]);
    if (!c.real && !c.inf && Math.abs(c.f) < 0.6) {
      const m = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.35, depthWrite: false });
      const t = Math.max(0.002, h * 0.14), G = c.G;
      for (const [z0, y0, zw, yh] of [[-t / 2, 0, t, h], [-t / 2, h - t, h * 0.55, t], [-t / 2, h * 0.55 - t / 2, h * 0.38, t]]) {
        const bx = new THREE.Mesh(new THREE.BoxGeometry(0.0015, Math.abs(yh * G), Math.abs(zw * G)), m);
        bx.position.set(LX + c.f, yA + G * (y0 + yh / 2), Z + G * (z0 + zw / 2)); bx.userData.shadow = false; ghost.add(bx);
      }
    }
    // сипаттамалық сәулелер (нәрсенің жоғарғы нүктесінен)
    const W = (x, y) => new THREE.Vector3(LX + x, yA + y, Z);
    const P0 = W(-d, h), xEnd = c.real && !c.inf ? Math.min(SMAX, Math.max(s, c.f)) : 0.3;
    const yI = c.inf ? 0 : c.G * h;
    const ends = [[0, h], [0, 0], [0, (h * F) / (F - d)]]; // сәулелердің линзаға түсетін нүктелері
    ends.forEach(([, y1], i) => {
      const [bIn, bOut, bVirt] = rays[i];
      const on = P.rays && !(i === 2 && Math.abs(F - d) < 1e-6);
      const yOut = (x) => (i === 0 ? h - (h / F) * x : i === 1 ? (-h / d) * x : (h * F) / (F - d));
      setRay(bIn, P0, W(0, y1), on);
      const xe = Math.min(xEnd, c.real ? (s < c.f ? s : xEnd) : xEnd);
      setRay(bOut, W(0, y1), W(xe, yOut(xe)), on);
      // жорамал кескінде — сынған сәулелердің артқа созындысы (күңгірт)
      setRay(bVirt, W(0, y1), c.real || c.inf ? W(0, y1) : W(c.f, yI), on && !c.real && !c.inf, 0.35);
    });
    chG.set(1, [[P.d, c.inf ? 5 : Math.min(5, Math.abs(c.G))]]);
    // экранда анық кескін табылса — өлшеу нүктесі
    if (c.real && !c.inf && Math.abs(s - c.f) < 0.0025) { const k = `${P.d}|${P.type}|${P.F}`; if (!seen.has(k)) { seen.add(k); recs.push([1 / d, 1 / s]); chL.set(1, recs.slice()); } }
  }
  const recs = [], seen = new Set();
  function theory() {
    const F = Fm(), a = [], g = [];
    for (let x = 2.5; x <= 100; x += 0.5) a.push([x, 1 / F - x]);
    for (let d = 1; d <= 40; d += 0.25) { const c = thinLens(F, d * CM); g.push([d, c.inf ? 5 : Math.min(5, Math.abs(c.G))]); }
    chL.set(0, a); chG.set(0, g);
  }
  function changed(key) {
    if (key === 'dark') { lights.forEach(([l, i0]) => (l.intensity = P.dark ? i0 * 0.3 : i0)); update(); return; }
    if (key === 'type' || key === 'F') { buildLens(); theory(); if (key === 'type') { recs.length = 0; seen.clear(); chL.set(1, []); } }
    update();
  }
  function read() {
    const c = calc(), s = P.s * CM;
    const blur = c.real && !c.inf ? (2 * lens.a * Math.abs(s - c.f)) / c.f : null;
    return {
      f: c.inf ? '∞ (сәулелер параллель)' : `${fmt(c.f / CM, 1)} см${c.real ? '' : ' (жорамал)'}`,
      D: 1 / Fm(), G: c.inf ? null : Math.abs(c.G),
      H: c.inf ? '—' : `${fmt(Math.abs(c.G) * P.h, 2)} см`,
      kind: c.inf ? 'Кескін жоқ' : `${c.real ? 'Шын' : 'Жорамал'}, ${c.G < 0 ? 'төңкерілген' : 'тура'}, ${Math.abs(c.G) > 1.001 ? 'үлкейген' : Math.abs(c.G) < 0.999 ? 'кішірейген' : 'өлшемі тең'}`,
      scr: !c.real || c.inf ? 'Кескін жоқ (тек жарық дағы)' : c.f > SMAX ? 'Кескін скамьядан тыс' : blur < 0.0008 ? 'Анық ✓' : `Бұлыңғыр (дақ ${fmt(blur * 1000, 1)} мм)`,
    };
  }
  lab.view('Экран (алдынан)', { target: () => scr.group.position.clone(), r: 0.26, th: -0.85, ph: 1.48 });
  lab.view('Линза арқылы қарау', { target: () => new THREE.Vector3(LX - 0.05, yA, Z), r: 0.45, th: 1.5, ph: 1.52 });
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0, yA, Z), r: 0.8, th: 0, ph: 0.25 });
  buildLens(); theory(); changed('dark'); update();
}
