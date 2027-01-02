// Фазалық диаграмма (p–T): қатты, сұйық, газ күйлері, үштік және кризистік нүктелер (physics.js: PHSUB, phaseCurves, phaseOf).
// Жоғары қысымды оптикалық ұяшық: ішіндегі молекулалар моделі таңдалған (T, p) күйін көрсетеді; қабырғадағы тақтада — диаграмма.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { PHSUB, phaseCurves, phaseOf } from '../physics.js';

const Y = TABLE_Y, NAMES = { solid: 'қатты (кристалл)', liq: 'сұйық', gas: 'газ (бу)', sc: 'асқынкризистік флюид' };
const COL = { solid: '#5fc2a8', liq: '#3f8fd8', gas: '#f1c27d', sc: '#b58ad8' };
const CX = -0.14, BW = 0.2, BH = 0.16, BD = 0.08, B0 = new THREE.Vector3(CX, Y + 0.12, 0.02);

export const meta = {
  title: 'Заттың фазалық диаграммасы (p–T)',
  view: { target: new THREE.Vector3(0.05, Y + 0.2, 0), r: 0.95, th: 0.05, ph: 1.38 },
  tip: 'Температура мен қысымды өзгертіп, ұяшықтағы заттың күйін бақыла · үштік нүктені және кризистік нүктені тап',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'sub', label: 'Зат', value: 'h2o', options: Object.keys(PHSUB).map((k) => [k, PHSUB[k].n]) },
    { type: 'range', key: 't', label: 'Температура t', min: -120, max: 450, step: 1, value: 20, unit: '°C', digits: 0 },
    { type: 'range', key: 'lp', label: 'Қысым lg(p / Па)', min: 1, max: 8.5, step: 0.05, value: 5, digits: 2 },
    { type: 'button', key: 'tp', label: 'Үштік нүктеге қою' },
    { type: 'button', key: 'cp', label: 'Кризистік нүктеден жоғары' },
  ], (k) => {
    const s = PHSUB[P.sub];
    if (k === 'tp') { set('t', Math.round(s.Tt - 273.15)); set('lp', Math.round(Math.log10(s.pt) * 20) / 20); }
    if (k === 'cp') { set('t', Math.round(s.Tc - 273.15 + 20)); set('lp', Math.round(Math.log10(s.pc * 1.6) * 20) / 20); }
    build();
  });
  function set(k, v) { lab.setP(k, v); P[k] = v; }
  const st = () => { const s = PHSUB[P.sub], T = P.t + 273.15, p = 10 ** P.lp; return { s, T, p, ph: phaseOf(s, T, p), c: phaseCurves(s) }; };
  lab.readouts([
    { key: 'ph', label: 'Заттың күйі' },
    { key: 'p', label: 'Қысым p', unit: 'кПа', digits: 2 },
    { key: 'atm', label: 'Қысым атмосферамен', unit: 'атм', digits: 3 },
    { key: 'co', label: 'Шекараға жақындық' },
    { key: 'tt', label: 'Үштік нүкте' },
    { key: 'tc', label: 'Кризистік нүкте' },
  ], () => { const q = st(); return { ph: coexist(q) === 'үштік' ? 'үштік нүкте: кристалл + сұйық + бу' : NAMES[q.ph] + (coexist(q) ? ' + ' + coexist(q) : ''), p: q.p / 1000, atm: q.p / 101325, co: coexist(q) === 'үштік' ? 'үш фаза қатар тұрады' : coexist(q) ? 'фазалық тепе-теңдік қисығында' : '—', tt: `${fmt(q.s.Tt - 273.15, 2)} °C; ${fmt(q.s.pt / 1000, 2)} кПа`, tc: `${fmt(q.s.Tc - 273.15, 0)} °C; ${fmt(q.s.pc / 1e6, 2)} МПа` }; });
  function coexist(q) { // қисыққа жақын болса (lg p бойынша ±0,06), екі фаза қатар
    const { s, T, p, c } = q, lp = Math.log10(p);
    if (Math.abs(T - s.Tt) < 1.5 && Math.abs(lp - Math.log10(s.pt)) < 0.08) return 'үштік';
    if (T > s.Tt && T < s.Tc && Math.abs(lp - Math.log10(c.pv(T))) < 0.06) return q.ph === 'liq' ? 'бу' : 'сұйық';
    if (T < s.Tt && Math.abs(lp - Math.log10(c.ps(T))) < 0.06) return q.ph === 'solid' ? 'бу' : 'кристалл';
    if (p > s.pt && Math.abs(T - c.Tm(p)) < 1.5) return q.ph === 'solid' ? 'сұйық' : 'кристалл';
    return '';
  }
  lab.charts();
  const ch = lab.chart({ title: 'Фазалық диаграмма: lg p(t)', x: { label: 't, °C' }, y: { label: 'lg(p/Па)', min: 1, max: 8.5 }, series: [{ name: 'булану', color: '#3f8fd8', width: 2 }, { name: 'сублимация', color: '#5fc2a8', width: 2 }, { name: 'балқу', color: '#2b8a3e', width: 2 }, { name: 'үштік / кризистік', color: '#111', width: 0, dots: true }, { name: 'күй', color: '#d2382b', width: 0, dots: true }, { name: '1 атм', color: '#8a94a0', width: 1, dash: [4, 4] }] });
  lab.note('Фазалық диаграммадағы әр нүкте (T, p) заттың тепе-тең күйін көрсетеді. Қисықтар — екі фазаның қатар өмір сүру шарттары: булану (сұйық ↔ бу), сублимация (кристалл ↔ бу) және балқу (кристалл ↔ сұйық). Үш қисық үштік нүктеде қиылысады — онда үш фаза қатар тұрады (су үшін 0,01 °C, 611,7 Па). Булану қисығы кризистік нүктеде бітеді: одан жоғары сұйық пен бу арасындағы айырма жойылады — асқынкризистік флюид. Судың балқу қисығы солға көлбеу: қысым артса мұз төменірек температурада ериді (мұздың тығыздығы судан аз). CO₂-нің үштік нүктесі 5,18 атм, сондықтан қалыпты қысымда «құрғақ мұз» ерімей, бірден буға айналады.');

  // ---------- оптикалық ұяшық ----------
  const steel = lab.MAT.metal('steel');
  const body = new THREE.Group(); body.position.copy(B0); lab.add(body);
  const frameT = 0.018;
  for (const [w, h, d, x, y] of [[BW + 2 * frameT, frameT, BD + 0.03, 0, BH / 2 + frameT / 2], [BW + 2 * frameT, frameT, BD + 0.03, 0, -BH / 2 - frameT / 2], [frameT, BH, BD + 0.03, BW / 2 + frameT / 2, 0], [frameT, BH, BD + 0.03, -BW / 2 - frameT / 2, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), steel); m.position.set(x, y, 0); body.add(m); }
  const back = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, 0.006), lab.MAT.painted(0x1a2128, 0.6)); back.position.z = -BD / 2 - 0.003; body.add(back);
  const win = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, 0.004), new THREE.MeshStandardMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.1 })); win.position.z = BD / 2 + 0.002; body.add(win);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.008, 6), lab.MAT.metal('chrome')); b.rotation.x = Math.PI / 2; b.position.set(sx * (BW / 2 + frameT / 2), sy * (BH / 2 + frameT / 2), BD / 2 + 0.017); body.add(b); }
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.12, B0.y - Y - BH / 2 - frameT, 0.06), lab.MAT.painted(0x3a4249, 0.5)); legs.position.set(CX, (Y + B0.y - BH / 2 - frameT) / 2, 0.02); lab.add(legs);
  lab.tag(body, 'Жоғары қысымды ұяшық', new THREE.Vector3(0, BH / 2 + 0.05, 0));
  // манометр мен термостат дисплейлері
  const mkDisp = (x, lbl) => { const d = lab.MAT.drawTexture(256, 96, (c, w, h, txt = '') => { c.fillStyle = '#0d1317'; c.fillRect(0, 0, w, h); c.fillStyle = '#7dff9a'; c.font = '700 40px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2); });
    const g = new THREE.Group(); g.position.set(x, Y, 0.06); lab.add(g); const bx = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.06), lab.MAT.painted(0xe9ecef, 0.4)); bx.position.y = 0.025; g.add(bx);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.034), new THREE.MeshBasicMaterial({ map: d.tex })); sc.position.set(0, 0.03, 0.0305); g.add(sc); lab.tag(g, lbl, new THREE.Vector3(0, 0.08, 0)); return d; };
  const dT = mkDisp(CX - 0.21, 'Термостат'), dP = mkDisp(CX + 0.21, 'Манометр');
  // молекулалар
  const NM = 216, mol = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ roughness: 0.35 }), NM); mol.frustumCulled = false; lab.add(mol);
  const M = Array.from({ length: NM }, (_, i) => ({ p: new THREE.Vector3((Math.random() - 0.5) * BW, (Math.random() - 0.5) * BH, (Math.random() - 0.5) * BD), v: new THREE.Vector3(), ph: Math.random() * 6.28, i }));
  const haze = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.002, BH - 0.002, BD - 0.002), new THREE.MeshStandardMaterial({ color: 0xb58ad8, transparent: true, opacity: 0, depthWrite: false })); body.add(haze);
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(BW - 0.002, BD - 0.002), new THREE.MeshStandardMaterial({ color: 0x3f8fd8, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); surf.rotation.x = -Math.PI / 2; body.add(surf);
  // қабырғадағы тақта: диаграмма
  const TW = 640, TH = 480; let ready = false;
  const board = lab.MAT.drawTexture(TW, TH, (c, w, h) => { if (ready) paint(c, w, h); });
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), new THREE.MeshBasicMaterial({ map: board.tex })); bd.position.set(0.2, Y + 0.25, -0.12); lab.add(bd);
  const bframe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.01), lab.MAT.wood({ tone: [120, 85, 55] })); bframe.position.set(0.2, Y + 0.25, -0.126); lab.add(bframe);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.02), lab.MAT.painted(0x3a4249, 0.5)); stand.position.set(0.2, Y + 0.05, -0.128); lab.add(stand);
  function paint(c, w, h) {
    const q = st(), { s } = q, c0 = q.c, tmin = s.Tmin - 273.15, tmax = s.Tmax - 273.15, gx = 70, gy = 20, gw = w - 90, gh = h - 70;
    const X = (t) => gx + ((t - tmin) / (tmax - tmin)) * gw, Yp = (lp) => gy + gh - ((lp - 1) / 7.5) * gh;
    c.fillStyle = '#f7f9fb'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < gw; i += 4) for (let j = 0; j < gh; j += 4) { const t = tmin + (i / gw) * (tmax - tmin), lp = 8.5 - (j / gh) * 7.5; c.fillStyle = COL[phaseOf(s, t + 273.15, 10 ** lp)]; c.globalAlpha = 0.35; c.fillRect(gx + i, gy + j, 4, 4); }
    c.globalAlpha = 1; c.strokeStyle = '#1b2329'; c.lineWidth = 2; c.strokeRect(gx, gy, gw, gh);
    const line = (pts, col) => { c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); pts.forEach(([t, lp], i) => (i ? c.lineTo(X(t), Yp(lp)) : c.moveTo(X(t), Yp(lp)))); c.stroke(); };
    line(curve(s, c0, 'pv'), '#1f5fd1'); line(curve(s, c0, 'ps'), '#1f8a6a'); line(curve(s, c0, 'm'), '#2b8a3e');
    c.fillStyle = '#111'; for (const [t, p] of [[s.Tt, s.pt], [s.Tc, s.pc]]) { c.beginPath(); c.arc(X(t - 273.15), Yp(Math.log10(p)), 7, 0, 7); c.fill(); }
    c.strokeStyle = '#8a94a0'; c.setLineDash([8, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(gx, Yp(Math.log10(101325))); c.lineTo(gx + gw, Yp(Math.log10(101325))); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#d2382b'; c.beginPath(); c.arc(X(P.t), Yp(P.lp), 10, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#1b2329'; c.font = '600 22px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.fillText('t, °C', gx + gw / 2, h - 12);
    c.save(); c.translate(22, gy + gh / 2); c.rotate(-Math.PI / 2); c.fillText('lg (p / Па)', 0, 0); c.restore();
    c.font = '18px "IBM Plex Mono", monospace'; for (let t = Math.ceil(tmin / 100) * 100; t <= tmax; t += 100) c.fillText(String(t), X(t), gy + gh + 22);
    c.textAlign = 'right'; for (let lp = 2; lp <= 8; lp += 2) c.fillText(String(lp), gx - 8, Yp(lp) + 6);
    c.textAlign = 'left'; c.font = '700 20px "IBM Plex Sans", sans-serif'; c.fillStyle = '#1b2329'; const co = coexist(q); c.fillText(`${s.n}: ${co === 'үштік' ? 'үштік нүкте' : NAMES[q.ph] + (co ? ' + ' + co : '')}`, gx + 10, gy + 26);
  }
  function curve(s, c0, k) {
    const out = [];
    if (k === 'pv') { for (let T = s.Tt; T <= s.Tc; T += 2) out.push([T - 273.15, Math.log10(c0.pv(T))]); out.push([s.Tc - 273.15, Math.log10(s.pc)]); }
    if (k === 'ps') { for (let T = s.Tmin; T <= s.Tt; T += 2) { const v = c0.ps(T); if (v > 10) out.push([T - 273.15, Math.log10(v)]); } out.push([s.Tt - 273.15, Math.log10(s.pt)]); }
    if (k === 'm') { for (let lp = Math.log10(s.pt); lp <= 8.5; lp += 0.05) out.push([c0.Tm(10 ** lp) - 273.15, lp]); }
    return out;
  }
  function build() {
    const q = st(), { s } = q, c0 = q.c;
    ch.config({ x: { label: 't, °C', min: s.Tmin - 273.15, max: s.Tmax - 273.15 }, y: { label: 'lg(p/Па)', min: 1, max: 8.5 } });
    ch.set(0, curve(s, c0, 'pv')); ch.set(1, curve(s, c0, 'ps')); ch.set(2, curve(s, c0, 'm'));
    ch.set(3, [[s.Tt - 273.15, Math.log10(s.pt)], [s.Tc - 273.15, Math.log10(s.pc)]]); ch.set(4, [[P.t, P.lp]]);
    ch.set(5, [[s.Tmin - 273.15, Math.log10(101325)], [s.Tmax - 273.15, Math.log10(101325)]]);
    board.redraw(); dT.redraw(`${fmt(P.t, 0)} °C`); dP.redraw(q.p >= 1e6 ? `${fmt(q.p / 1e6, 2)} МПа` : `${fmt(q.p / 1000, 2)} кПа`);
  }
  // молекулалар қозғалысы (сапалық модель)
  const dm = new THREE.Object3D(), colr = new THREE.Color(), L3 = 6, a = BW / 9.6;
  let t = 0;
  lab.onStep((dt) => {
    t += dt; const q = st(), co = coexist(q), T = q.T, sp = 0.02 * Math.sqrt(T / 300);
    const ph = q.ph, two = co !== '';
    // фазалар үлесі: екі фаза қатар болса — жартысы-жартысы
    let nSolid = 0, nLiq = 0, nGas = 0;
    const map = { solid: 'solid', liq: 'liq', gas: 'gas', sc: 'sc' }, other = { сұйық: 'liq', бу: 'gas', кристалл: 'solid' }[co];
    const tri = co === 'үштік', phs = tri ? ['solid', 'liq', 'gas'] : two ? [map[ph], other] : [map[ph]];
    colr.set(COL[ph]); mol.material.color.set(0xffffff);
    haze.material.opacity = ph === 'sc' ? 0.18 : 0; surf.visible = false;
    const liqH = BH * 0.45;
    M.forEach((m, i) => {
      const k = tri ? phs[i % 3] : two ? (i < NM / 2 ? phs[0] : phs[1]) : phs[0];
      let r = 0.0055, show = true;
      if (k === 'solid') {
        const j = i % (L3 * L3 * L3), ix = j % L3, iy = Math.floor(j / L3) % L3, iz = Math.floor(j / (L3 * L3));
        const base = new THREE.Vector3((ix - 2.5) * a * 1.6, -BH / 2 + 0.006 + iy * a * (two ? 0.8 : 1.6) , (iz - 2.5) * a * 0.55);
        if (two && k === 'solid') base.y = -BH / 2 + 0.006 + (iy % 3) * a * 1.2;
        const amp = 0.0006 * (T / 273);
        m.p.copy(base).add(new THREE.Vector3(Math.sin(t * 17 + m.ph) * amp, Math.sin(t * 13 + m.ph * 2) * amp, Math.sin(t * 11 + m.ph * 3) * amp));
        if (tri) { m.p.x = m.p.x * 0.45 - BW * 0.25; m.p.y = -BH / 2 + 0.008 + (iy % 3) * a * 0.9; }
        if (i >= (two && !tri ? NM / 2 : NM)) show = false;
        colr.set(COL.solid);
      } else {
        const top = k === 'liq' ? -BH / 2 + liqH : BH / 2, bot = k === 'gas' && (tri || (two && other !== 'gas') || (two && ph !== 'gas')) ? -BH / 2 + liqH : -BH / 2;
        const v = k === 'liq' ? sp * 0.5 : k === 'gas' ? sp * 3 : sp * 2;
        if (m.v.lengthSq() < 1e-12 || Math.random() < (k === 'liq' ? 0.15 : 0.02)) m.v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(v);
        m.v.setLength(v); m.p.addScaledVector(m.v, dt);
        const lo = new THREE.Vector3(-BW / 2 + r, bot + r, -BD / 2 + r), hi = new THREE.Vector3(BW / 2 - r, top - r, BD / 2 - r);
        for (const ax of ['x', 'y', 'z']) { if (m.p[ax] < lo[ax]) { m.p[ax] = lo[ax]; m.v[ax] = Math.abs(m.v[ax]); } if (m.p[ax] > hi[ax]) { m.p[ax] = hi[ax]; m.v[ax] = -Math.abs(m.v[ax]); } }
        if (k === 'gas') show = tri ? i % 6 === 2 : i % (two ? 4 : 6) === 0; // газ — сирек
        if (k === 'sc') show = i % 2 === 0;
        colr.set(COL[k]);
        if (k === 'liq') { surf.visible = true; surf.position.y = -BH / 2 + liqH; }
      }
      dm.position.copy(m.p).add(B0); dm.scale.setScalar(show ? r : 1e-5); dm.updateMatrix(); mol.setMatrixAt(i, dm.matrix); mol.setColorAt(i, colr);
    });
    mol.instanceMatrix.needsUpdate = true; if (mol.instanceColor) mol.instanceColor.needsUpdate = true;
  });
  lab.view('Ұяшық (жақыннан)', { target: B0.clone(), r: 0.32, th: 0, ph: 1.45 });
  lab.view('Диаграмма тақтасы', { target: new THREE.Vector3(0.2, Y + 0.25, -0.12), r: 0.45, th: 0, ph: 1.5 });
  ready = true; build(); lab.play();
}
