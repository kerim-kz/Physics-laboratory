// Сфералық айналар: оптикалық скамьяның шетінде ойыс не дөңес айна, алдында жарық берілген нәрсе («F» әрпі, осьтен жоғары),
// осьтен төмен — кішкене экран (шын кескін төңкерілген, сондықтан ол ось астында пайда болады және нәрсенің жарығын бөгемейді).
// 1/F = 1/d + 1/f, F = R/2; ойыс айнада F > 0, дөңес айнада F < 0. Γ = −f/d. Параксиаль жуықтау (сфералық аберрация ескерілмейді).
// Экранда кескін s = f болғанда ғана анық, басқа жерде әр нүкте диаметрі c = D·|s − f|/f болатын дақ (D — айна диаметрі).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { thinLens } from '../physics.js';

export const meta = {
  title: 'Сфералық айналар',
  view: { target: new THREE.Vector3(0.36, TABLE_Y + 0.2, 0.0), r: 0.72, th: 0.42, ph: 1.3 },
  rMin: 0.08,
  tip: 'Нәрсені не экранды скамья бойымен тышқанмен жылжытып, анық кескінді тап · дөңес айнада кескінді «Айнаға қарау» көрінісінен қара',
};
const AX = 0.16, XM = 0.62, BENCH = 1.02, CM = 0.01, AP = 0.045; // AP — айна радиусы (диаметрі 9 см)
const SW = 0.12, SH = 0.1;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'type', label: 'Айна', value: 'concave', options: [['concave', 'Ойыс (жинағыш)'], ['convex', 'Дөңес (шашыратқыш)']] },
    { type: 'range', key: 'F', label: 'Фокус аралығы |F| = R/2', min: 6, max: 20, step: 1, value: 12, unit: 'см', digits: 0 },
    { type: 'range', key: 'd', label: 'Айнадан нәрсеге дейін d', min: 4, max: 60, step: 0.5, value: 30, unit: 'см', digits: 1 },
    { type: 'range', key: 'h', label: 'Нәрсе биіктігі h', min: 1, max: 4, step: 0.5, value: 2, unit: 'см', digits: 1 },
    { type: 'range', key: 's', label: 'Айнадан экранға дейін s', min: 3, max: 80, step: 0.1, value: 25, unit: 'см', digits: 1 },
    { type: 'check', key: 'rays', label: 'Сипаттамалық сәулелерді көрсету', value: true },
    { type: 'check', key: 'dark', label: 'Бөлмені күңгірттеу', value: true },
  ], changed);
  lab.readouts([
    { key: 'f', label: 'Айнадан кескінге дейін f' },
    { key: 'R', label: 'Қисықтық радиусы R = 2|F|', unit: 'см', digits: 0 },
    { key: 'G', label: 'Ұлғайту Γ = |f|/d', digits: 2 },
    { key: 'H', label: 'Кескін биіктігі' },
    { key: 'kind', label: 'Кескін сипаты' },
    { key: 'scr', label: 'Экрандағы кескін' },
  ], read);
  lab.charts();
  const chL = lab.chart({ title: 'Айна формуласы: 1/f-тің 1/d-ға тәуелділігі', x: { label: '1/d, дптр', min: 0, max: 26 }, y: { label: '1/f, дптр', sym: true, minSpan: 20 }, series: [{ name: '1/f = 1/F − 1/d', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Экранда табылған', color: '#111', dots: true }] });
  const chG = lab.chart({ title: 'Ұлғайтудың нәрсе орнына тәуелділігі Γ(d)', x: { label: 'd, см', min: 0, max: 60 }, y: { label: 'Γ', min: 0, max: 5 }, series: [{ name: 'Γ = |f|/d', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Қазір', color: '#d4531a', dots: true }] });
  lab.note('Ойыс айнада: d > 2F — кішірейген, d = 2F — тең, F < d < 2F — үлкейген шын кескін; d < F — жорамал, тура, үлкейген (бет айнасы). Дөңес айнада кескін әрқашан жорамал, тура, кішірейген (көліктің бүйір айнасы).');

  // ---------- скамья ----------
  const Z = 0, Y0 = TABLE_Y;
  const bench = I.opticalBench({ L: BENCH }); bench.group.position.set(XM + 0.1 - BENCH / 2, Y0, Z); lab.add(bench.group);
  const yA = Y0 + bench.top + AX;
  const mkRider = () => { const r = I.rider(AX); r.group.position.y = Y0 + bench.top - 0.03; lab.add(r.group); return r; };
  const rObj = mkRider(), rMir = mkRider(), rScr = mkRider();
  rMir.group.position.x = XM + 0.01;
  const obj = I.lightObject(); lab.add(obj.group);
  obj.group.children[0].position.y = 0.042; // жарық қорабы тек ось үстінде: астында экран тұрады, шағылған жарық оған кедергісіз жетеді
  { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.056, 12), lab.MAT.metal('chrome')); rod.position.set(-0.04, -0.026, 0); obj.group.add(rod); }
  // экран: ось астында, айнаға қарап тұр
  const scr = I.screen({ w: SW, h: SH }); scr.group.rotation.y = Math.PI; lab.add(scr.group);
  let mirror = null;
  const ghost = new THREE.Group(); lab.add(ghost);
  const rays = [0, 1, 2].map(() => [I.beam({ color: 0xffc83a, radius: 0.0007 }), I.beam({ color: 0xffc83a, radius: 0.0007 }), I.beam({ color: 0xffe9a8, radius: 0.0004 })]);
  rays.flat().forEach((b) => lab.add(b.group));
  const fMarks = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.003, 12, 8), new THREE.MeshBasicMaterial({ color: 0x1f6feb })); lab.add(m); return m; });
  const fTag = lab.tag(fMarks[0], 'F', new THREE.Vector3(0, 0.012, 0)), cTag = lab.tag(fMarks[1], 'C', new THREE.Vector3(0, 0.012, 0));
  const lights = []; lab.scene.traverse((o) => { if (o.isLight && !o.isPointLight) lights.push([o, o.intensity]); });
  const RANGE = { d: [4, 60], s: [3, 80] };
  const dragU = (key) => ({
    normal: new THREE.Vector3(0, 0, 1),
    onDrag(p) { const v = Math.round(((XM - p.x) / CM) * 10) / 10; const c = Math.min(RANGE[key][1], Math.max(RANGE[key][0], v)); lab.setP(key, c); P[key] = c; update(); },
  });
  lab.draggable(rObj.group, dragU('d')); lab.draggable(obj.group, dragU('d'));
  lab.draggable(rScr.group, dragU('s')); lab.draggable(scr.group, dragU('s'));

  // сфералық айна (шағылдырғыш беті + артқы қабығы + жиегі), осі — x, беті −x жаққа қарайды
  function buildMirror() {
    if (mirror) lab.scene.remove(mirror);
    mirror = new THREE.Group();
    const R = 2 * P.F * CM, conc = P.type === 'concave', sagf = (r) => R - Math.sqrt(R * R - r * r);
    const prof = []; for (let i = 0; i <= 24; i++) { const r = Math.max(1e-4, (AP * i) / 24); prof.push(new THREE.Vector2(r, conc ? sagf(r) : -sagf(r))); }
    const mk = (pts, mat, dx) => { const g = new THREE.LatheGeometry(pts, 64); g.rotateZ(Math.PI / 2); const m = new THREE.Mesh(g, mat); m.position.x = dx; return m; };
    // айна беті трафарет буферіне 1 жазады: жорамал кескін тек айнаның ішінде (көрінетін шегінде) салынады
    const face = mk(prof, new THREE.MeshStandardMaterial({ color: 0xf2f4f6, metalness: 1, roughness: 0.06, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }), 0); mirror.add(face);
    mirror.add(mk(prof, new THREE.MeshStandardMaterial({ color: 0x2f3a44, roughness: 0.6, side: THREE.DoubleSide }), 0.0025));
    const edge = conc ? -sagf(AP) : sagf(AP);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(AP + 0.001, 0.0025, 10, 48), lab.MAT.painted(0x263238)); rim.rotation.y = Math.PI / 2; rim.position.x = edge + 0.001; mirror.add(rim);
    const lbl = lab.MAT.drawTexture(256, 64, (c, w, h) => { c.fillStyle = '#e8ecef'; c.font = '600 30px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${conc ? 'Ойыс' : 'Дөңес'}, F = ${conc ? '' : '−'}${P.F} см`, w / 2, h / 2); });
    const lm = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.02), new THREE.MeshBasicMaterial({ map: lbl.tex, transparent: true })); lm.rotation.y = -Math.PI / 2; lm.position.set(edge - 0.004, -AP - 0.014, 0); lm.scale.setScalar(0.75); mirror.add(lm);
    mirror.position.set(XM, yA, Z); lab.add(mirror);
  }
  const Fm = () => (P.type === 'concave' ? 1 : -1) * P.F * CM;
  const calc = () => thinLens(Fm(), P.d * CM);
  const W = (u, y) => new THREE.Vector3(XM - u, yA + y, Z); // u — айнадан нәрсе жаққа қарай қашықтық

  function drawScreen(c) {
    const s = P.s * CM;
    scr.img.redraw((ctx, Wp, Hp) => {
      const ppm = Wp / SW, cx = Wp / 2, cy = (0.004 / SH) * Hp;
      ctx.fillStyle = P.dark ? '#5c5a56' : '#b9b6ae'; ctx.fillRect(0, 0, Wp, Hp);
      ctx.fillStyle = 'rgba(31,111,235,0.5)'; ctx.fillRect(0, cy - 1, Wp, 2); // осьтің белгісі
      if (!c.real || c.inf) return;
      const blur = (2 * AP * Math.abs(s - c.f)) / c.f, G = c.G, h = P.h * CM;
      const bright = Math.min(1, 0.9 / (0.35 + G * G * 0.5 + (blur * ppm) / 40));
      ctx.save(); ctx.filter = `blur(${Math.max(0, (blur * ppm) / 2.2).toFixed(1)}px)`;
      ctx.fillStyle = `rgba(255,246,220,${bright.toFixed(3)})`; ctx.shadowColor = 'rgba(255,220,150,0.8)'; ctx.shadowBlur = 6;
      const t = Math.max(0.002, h * 0.14);
      // айнадан шағылғанда кескін (y, z) → (G·y, −G·z): экранға айна жақтан қараймыз, сондықтан z бағыты тағы бір рет ауысады
      const rect = (z0, y0, zw, yh) => {
        const zA = -G * z0, zB = -G * (z0 + zw), yA2 = G * y0, yB = G * (y0 + yh);
        ctx.fillRect(cx - Math.max(zA, zB) * ppm, cy - Math.max(yA2, yB) * ppm, Math.abs(zB - zA) * ppm, Math.abs(yB - yA2) * ppm);
      };
      rect(-t / 2, 0, t, h); rect(-t / 2, h - t, h * 0.55, t); rect(-t / 2, h * 0.55 - t / 2, h * 0.38, t);
      ctx.restore();
    });
  }
  function setRay(b, p, q, on = true, I0 = 0.9) { if (on) b.set(p, q, I0); else b.group.visible = false; }
  function update() {
    const c = calc(), F = Fm(), d = P.d * CM, h = P.h * CM, s = P.s * CM;
    rObj.group.position.x = XM - d; obj.setH(h); obj.group.position.set(XM - d, yA, Z);
    rScr.group.position.x = XM - s - 0.014; scr.group.position.set(XM - s - 0.004, yA - SH / 2 + 0.004, Z);
    drawScreen(c);
    fMarks[0].position.copy(W(F, 0)); fMarks[1].position.copy(W(2 * F, 0));
    // жорамал кескін — айнаның артындағы «елес»
    while (ghost.children.length) ghost.remove(ghost.children[0]);
    if (!c.real && !c.inf && Math.abs(c.f) < 0.6) {
      // айна беті мөлдір емес, бірақ жорамал кескін «айнаның ішінде» көрінуі керек — тереңдік тексерісін өшіреміз
      const m = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.8, depthWrite: false, depthTest: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.KeepStencilOp });
      const t = Math.max(0.002, h * 0.14), G = c.G;
      for (const [z0, y0, zw, yh] of [[-t / 2, 0, t, h], [-t / 2, h - t, h * 0.55, t], [-t / 2, h * 0.55 - t / 2, h * 0.38, t]]) {
        const bx = new THREE.Mesh(new THREE.BoxGeometry(0.0015, Math.abs(yh * G), Math.abs(zw * G)), m);
        bx.position.set(XM - c.f, yA + G * (y0 + yh / 2), Z + G * (z0 + zw / 2)); bx.userData.shadow = false; bx.renderOrder = 6; ghost.add(bx);
      }
    }
    // сипаттамалық сәулелер нәрсенің жоғарғы нүктесінен: 1) оське параллель, 2) полюсқа, 3) фокус арқылы
    const P0 = W(d, h), yI = c.inf ? 0 : c.G * h;
    const uEnd = c.real && !c.inf ? Math.min(0.8, Math.max(s, c.f, d) + 0.03) : Math.min(0.8, d + 0.05);
    const hits = [h, 0, Math.abs(F - d) < 1e-6 ? null : (h * F) / (F - d)];
    const outY = [(u) => h - (h / F) * u, (u) => (-h / d) * u, () => hits[2]];
    hits.forEach((y1, i) => {
      const [bIn, bOut, bVirt] = rays[i];
      const on = P.rays && y1 != null && Math.abs(y1) < AP;
      // шағылған сәуле экранға (ось астындағы SW × SH) тиса, сонда тоқтайды
      const ys = on ? outY[i](s) : 1, ue = s < uEnd && ys <= 0.004 && ys >= -SH + 0.004 ? s : uEnd;
      setRay(bIn, P0, W(0, on ? y1 : 0), on);
      setRay(bOut, W(0, on ? y1 : 0), W(ue, on ? outY[i](ue) : 0), on);
      setRay(bVirt, W(0, on ? y1 : 0), c.real || c.inf ? W(0, 0) : W(c.f, yI), on && !c.real && !c.inf, 0.35);
    });
    chG.set(1, [[P.d, c.inf ? 5 : Math.min(5, Math.abs(c.G))]]);
    if (c.real && !c.inf && Math.abs(s - c.f) < 0.0025) { const k = `${P.d}|${P.type}|${P.F}`; if (!seen.has(k)) { seen.add(k); recs.push([1 / d, 1 / s]); chL.set(1, recs.slice()); } }
  }
  const recs = [], seen = new Set();
  function theory() {
    const F = Fm(), a = [], g = [];
    for (let x = 1.6; x <= 26; x += 0.2) a.push([x, 1 / F - x]);
    for (let dd = 4; dd <= 60; dd += 0.25) { const c = thinLens(F, dd * CM); g.push([dd, c.inf ? 5 : Math.min(5, Math.abs(c.G))]); }
    chL.set(0, a); chG.set(0, g);
  }
  function changed(key) {
    if (key === 'dark') { lights.forEach(([l, i0]) => (l.intensity = P.dark ? i0 * 0.3 : i0)); update(); return; }
    if (key === 'type' || key === 'F') { buildMirror(); theory(); recs.length = 0; seen.clear(); chL.set(1, []); }
    update();
  }
  function read() {
    const c = calc(), s = P.s * CM;
    const blur = c.real && !c.inf ? (2 * AP * Math.abs(s - c.f)) / c.f : null;
    return {
      f: c.inf ? '∞ (шағылған сәулелер параллель)' : `${fmt(Math.abs(c.f) / CM, 1)} см${c.real ? ' (айнаның алдында)' : ' (айнаның артында, жорамал)'}`,
      R: 2 * P.F, G: c.inf ? null : Math.abs(c.G),
      H: c.inf ? '—' : `${fmt(Math.abs(c.G) * P.h, 2)} см`,
      kind: c.inf ? 'Кескін жоқ (шексіздікте)' : `${c.real ? 'Шын' : 'Жорамал'}, ${c.G < 0 ? 'төңкерілген' : 'тура'}, ${Math.abs(c.G) > 1.001 ? 'үлкейген' : Math.abs(c.G) < 0.999 ? 'кішірейген' : 'өлшемі тең'}`,
      scr: !c.real || c.inf ? 'Кескін жоқ (тек жарық дағы)' : c.f > 0.8 ? 'Кескін скамьядан тыс' : blur < 0.0008 ? 'Анық ✓' : `Бұлыңғыр (дақ ${fmt(blur * 1000, 1)} мм)`,
    };
  }
  lab.view('Экран', { target: () => scr.group.position.clone(), r: 0.22, th: 1.15, ph: 1.45 });
  // айнаға нәрсе мен айнаның арасынан, осьтен сәл шетке шығып қараймыз (бет айнасына қарағандай)
  const look = () => { const u = Math.max(0.06, 0.9 * P.d * CM), dz = 0.02, dy = 0.004; return { u, dz, dy, r: Math.hypot(u, dz, dy) }; };
  lab.view('Айнаға қарау', {
    target: () => { const c = calc(); return new THREE.Vector3(XM, yA + (c.real || c.inf ? 0.01 : Math.min(0.035, (c.G * P.h * CM) / 2)), Z); },
    get r() { return look().r; }, get th() { const l = look(); return Math.atan2(-l.u, l.dz); }, get ph() { const l = look(); return Math.acos(l.dy / l.r); },
  });
  lab.view('Жоғарыдан', { target: new THREE.Vector3(XM - 0.35, yA, Z), r: 0.85, th: 0, ph: 0.2 });
  buildMirror(); theory(); changed('dark');
}
