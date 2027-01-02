// Электролиз: тұз ерітіндісіндегі екі металл пластина (анод «+», катод «−»). Тізбек: ток көзі (12 В) → амперметр → реостат → ванна.
// Фарадейдің бірінші заңы m = kIt, екінші заңы k = M/(zF). Катодты кез келген сәтте шығарып, электрондық таразыда (0,01 г) өлшеуге болады.
// Модель жорамалдары: ваннаның кедергісі 1,5 Ом, ток тұрақты (реостатпен ұсталады), электролиздің шығымы 100 %. Катодтың бастапқы массасы 14,34 г.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { electroK, linfit } from '../physics.js';

export const meta = {
  title: 'Электролиз. Фарадей заңы',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.08, 0.0), r: 1.12, th: 0.0, ph: 1.05 },
  tip: '«Бастау» — ток жүреді · «Катодты өлшеу» — катод таразыға қойылады · ток күші мен уақытты өзгертіп, m = kIt заңын тексер',
};
// [атауы, M (г/моль), z, тұнба түсі, ерітінді түсі, мөлдірлігі, ион белгісі]
const EL = {
  cu: ['Мыс (CuSO₄ ерітіндісі)', 63.546, 2, 0xb5623a, 0x3f8fe0, 0.55, 'Cu²⁺', 'SO₄²⁻'],
  ag: ['Күміс (AgNO₃ ерітіндісі)', 107.868, 1, 0xdfe3e8, 0xe4eef2, 0.35, 'Ag⁺', 'NO₃⁻'],
  zn: ['Мырыш (ZnSO₄ ерітіндісі)', 65.38, 2, 0x9aa4ab, 0xe4eef2, 0.35, 'Zn²⁺', 'SO₄²⁻'],
};
const Y = TABLE_Y, U0 = 12, RCELL = 1.5, M0 = 14.34, RMAX = 30;
const CX = 0.12, CZ = 0.02, BR = 0.065, BH = 0.14, LEVEL = 0.105;
const SCALE = [[60, '1 с = 1 мин'], [300, '1 с = 5 мин'], [1200, '1 с = 20 мин']];

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'el', label: 'Ерітінді', value: 'cu', options: Object.entries(EL).map(([k, v]) => [k, v[0]]) },
    { type: 'range', key: 'I', label: 'Ток күші I', min: 0.5, max: 5, step: 0.25, value: 2, unit: 'А', digits: 2 },
    { type: 'select', key: 'ts', label: 'Уақыт жылдамдығы', value: '1', options: SCALE.map(([, l], i) => [String(i), l]) },
    { type: 'button', key: 'weigh', label: 'Катодты өлшеу (таразыға қою / қайтару)' },
    { type: 'button', key: 'new', label: 'Жаңа катод (тәжірибені басынан)' },
  ], changed);
  lab.readouts([
    { key: 't', label: 'Уақыт t', unit: 'мин', digits: 1 },
    { key: 'q', label: 'Өткен заряд q = It', unit: 'Кл', digits: 0 },
    { key: 'k', label: 'Электрохимиялық эквивалент k = M/(zF)', unit: 'мг/Кл', digits: 4 },
    { key: 'm', label: 'Бөлінген масса m = kIt', unit: 'г', digits: 3 },
    { key: 'bal', label: 'Таразының көрсетуі' },
    { key: 'km', label: 'k (өлшенген: Δm/q, график көлбеулігі)', unit: 'мг/Кл', digits: 3 },
    { key: 'R', label: 'Реостат кедергісі', unit: 'Ом', digits: 1 },
  ], read);
  lab.charts();
  const chM = lab.chart({ title: 'Катодта бөлінген масса m(t)', x: { label: 't, мин', min: 0, minSpan: 10 }, y: { label: 'm, г', min: 0, minSpan: 0.5 }, series: [{ name: 'm = kIt', color: '#d4531a' }] });
  const chQ = lab.chart({ title: 'Фарадей заңы: m(q) — таразыдағы өлшеулер', x: { label: 'q, Кл', min: 0, minSpan: 2000 }, y: { label: 'Δm, г', min: 0, minSpan: 0.5 }, series: [
    { name: 'Cu: k = 0,329 мг/Кл', color: '#b5623a', dash: [5, 4], width: 1.2 }, { name: 'Ag: k = 1,118 мг/Кл', color: '#8a94a0', dash: [5, 4], width: 1.2 }, { name: 'Zn: k = 0,339 мг/Кл', color: '#4f7b9a', dash: [2, 3], width: 1.2 }, { name: 'Өлшенген', color: '#111', dots: true }] });
  lab.note('Катодты бірнеше рет өлшеп, Δm-нің q = It-ға тәуелділігін сал: түзудің көлбеулігі — k. Ток күшін екі есе арттырсаң, сол уақытта масса да екі есе артады. Күміс пен мыстың k-сы M/z-ке пропорционал (Фарадейдің екінші заңы).');

  // ---------- электролиттік ванна ----------
  const cell = I.beaker('low', { r: BR, h: BH, vmax: 1500, step: 100, big: 500, midStep: 250 }); cell.group.children[0].renderOrder = 2;
  cell.group.position.set(CX, Y, CZ); lab.add(cell.group); cell.setLevel(LEVEL);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.01, 0.03), lab.MAT.plastic(0xeef2f4, 0.3)); lid.position.set(CX, Y + BH + 0.012, CZ); lab.add(lid);
  const PW = 0.045, PH = 0.12, PT = 0.002;
  const mkPlate = (col) => { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.BoxGeometry(PT, PH, PW), new THREE.MeshStandardMaterial({ color: col, metalness: 0.85, roughness: 0.35 })); p.position.y = -PH / 2; g.add(p); const tab = new THREE.Mesh(new THREE.BoxGeometry(PT, 0.03, 0.01), p.material); tab.position.y = 0.012; g.add(tab); g.plate = p; return g; };
  const anode = mkPlate(0xb87333), cathode = mkPlate(0xb87333);
  const AX = CX - 0.035, KX = CX + 0.035, PY = Y + BH + 0.007;
  anode.position.set(AX, PY, CZ); cathode.position.set(KX, PY, CZ); lab.add(anode, cathode);
  const clip = (x) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.014, 16), lab.MAT.metal('brass'))); t.position.set(x, Y + BH + 0.024, CZ); lab.add(t); return t; };
  const tA = clip(AX), tK = clip(KX);
  const signTex = (s, col) => lab.MAT.drawTexture(64, 64, (c, w, h) => { c.fillStyle = col; c.beginPath(); c.arc(w / 2, h / 2, 30, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '700 48px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, w / 2, h / 2 + 2); }).tex;
  for (const [x, s, col] of [[AX, '+', '#b71c1c'], [KX, '−', '#1d1f22']]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.014, 0.014), new THREE.MeshBasicMaterial({ map: signTex(s, col), transparent: true })); m.position.set(x, Y + BH + 0.018, CZ + 0.0155); lab.add(m); }
  lab.tag(anode, 'Анод (+)', new THREE.Vector3(-0.03, 0.05, 0)); const kTag = lab.tag(cathode, 'Катод (−)', new THREE.Vector3(0.03, 0.05, 0));

  // иондар (жылжуы ток күшіне пропорционал; саны шартты)
  const ions = [], ionG = new THREE.Group(); lab.add(ionG);
  const catM = new THREE.MeshStandardMaterial({ color: 0xe0532f, emissive: 0x6a1a0a, roughness: 0.4 }), anM = new THREE.MeshStandardMaterial({ color: 0x2d6fd6, emissive: 0x0a1f5a, roughness: 0.4 });
  for (let i = 0; i < 36; i++) { const s = i % 2 ? 1 : -1, m = new THREE.Mesh(new THREE.SphereGeometry(s > 0 ? 0.0028 : 0.0036, 10, 8), s > 0 ? catM : anM); m.userData.shadow = false; ions.push({ m, s, x: Math.random(), y: Math.random(), z: Math.random() }); ionG.add(m); }
  const ionTag = lab.tag(ionG, '', new THREE.Vector3(CX, Y + 0.02, CZ + BR + 0.02));

  // ---------- ток көзі, амперметр, реостат ----------
  const ps = I.powerSupply(); ps.group.position.set(-0.5, Y, -0.1); lab.add(ps.group); ps.setU(U0);
  let amm = null, arange = 0;
  function mkAmm(max) { if (amm) lab.scene.remove(amm.group); amm = I.meter({ kind: 'A', max, minor: max / 20, labels: max / 5 }); amm.group.position.set(-0.24, Y, -0.24); lab.add(amm.group); arange = max; }
  const rh = I.rheostat({ Rmax: RMAX }); rh.group.position.set(-0.24, Y, 0.17); lab.add(rh.group);
  lab.draggable(rh.slider, {
    normal: new THREE.Vector3(0, 1, 0),
    onDrag(q) { const u = Math.min(1, Math.max(0, (q.x - rh.group.position.x + rh.L / 2) / rh.L)); const I0 = Math.round(Math.min(5, Math.max(0.5, U0 / (RCELL + u * RMAX))) * 4) / 4; if (I0 !== P.I) { lab.setP('I', I0); P.I = I0; setCurrent(); } },
  });
  const sw = I.stopwatch(); sw.group.position.set(0.44, Y, -0.22); sw.group.rotation.y = -0.4; lab.add(sw.group);
  const swTag = lab.tag(sw.group, '0,0 мин', new THREE.Vector3(0, 0.03, 0));

  // ---------- электрондық тараза ----------
  const bal = new THREE.Group(); bal.position.set(0.44, Y, 0.14); bal.rotation.y = -0.35; lab.add(bal);
  const bbody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.17), lab.MAT.painted(0xe4e6e3, 0.4)); bbody.position.y = 0.0175; bal.add(bbody);
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.004, 48), lab.MAT.metal('steel')); pan.position.set(0, 0.04, -0.015); bal.add(pan);
  const bdisp = lab.MAT.drawTexture(256, 80, (c, w, h, v = null) => { c.fillStyle = '#9fb59a'; c.fillRect(0, 0, w, h); c.fillStyle = '#17210f'; c.font = '700 52px "IBM Plex Mono", monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(v == null ? '0.00' : v.toFixed(2), w - 46, h / 2 + 2); c.font = '700 30px sans-serif'; c.fillText('г', w - 12, h / 2 + 4); });
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.022), new THREE.MeshBasicMaterial({ map: bdisp.tex })); bd.rotation.x = -0.5; bd.position.set(0, 0.032, 0.075); bal.add(bd);

  // сымдар: ПС(+) → амперметр → реостат → анод; катод → ПС(−)
  const Wr = [0xb71c1c, 0xb71c1c, 0xb71c1c, 0x1d1f22].map((c) => { const w = I.wire({ color: c, slack: 1.15 }); lab.add(w.group); return w; });
  const tp = (t, d = 0.009) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, d, 0));
  const front = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0, 0.018));

  // ---------- күй ----------
  const S = { t: 0, q: 0, m: 0, weighing: 0, wTarget: 0, pts: [] };
  const k = () => electroK(EL[P.el][1] / 1000, EL[P.el][2]); // кг/Кл
  function setCurrent() {
    const R = Math.max(0, U0 / P.I - RCELL); rh.set(R / RMAX);
    const need = [0.5, 1, 2, 5].find((m) => m >= P.I * 1.02) || 5; if (need !== arange) mkAmm(need);
  }
  function deposit() {
    const e = EL[P.el], f = Math.min(1, S.m / 0.4); // 0,4 г-нан кейін катод толық тұнбамен жабылады
    cathode.plate.material.color.setHex(0xb87333).lerp(new THREE.Color(e[3]), f);
    cathode.plate.material.roughness = 0.35 + 0.4 * f;
  }
  function electrolyte() {
    const e = EL[P.el];
    cell.setLiquid(lab.MAT.liquid('low', { color: e[4], opacity: e[5] }));
    anode.plate.material.color.setHex(P.el === 'cu' ? 0xb87333 : e[3]);
    ionTag.set(`${e[6]} → катодқа · ${e[7]} → анодқа`);
  }
  const live = () => S.weighing === 0 && S.wTarget === 0;
  lab.onStep((dt) => {
    if (!live()) return;
    const h = dt * SCALE[+P.ts][0];
    S.t += h; S.q += P.I * h; S.m = k() * S.q * 1000;
    chM.push(0, S.t / 60, S.m);
    deposit();
    sw.set(S.t / 60); swTag.set(`${fmt(S.t / 60, 1)} мин`);
    if (S.t >= 120 * 60) lab.pause();
  });
  lab.onFrame((dt) => {
    // катодты таразыға апару / қайтару
    S.weighing += Math.sign(S.wTarget - S.weighing) * Math.min(Math.abs(S.wTarget - S.weighing), dt * 1.6);
    const w = S.weighing, home = new THREE.Vector3(KX, PY, CZ), onPan = pan.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, PH + 0.004, 0));
    const p = home.clone().lerp(onPan, w); p.y += Math.sin(Math.PI * w) * 0.12; cathode.position.copy(p);
    if (w > 0.97) { cathode.rotation.z = Math.PI / 2; cathode.position.copy(pan.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(-PH / 2, PT / 2 + 0.004, 0))); }
    else cathode.rotation.z = 0;
    bdisp.redraw(w > 0.97 ? Math.round((M0 + S.m) * 100) / 100 : null);
    // иондар
    const moving = lab.clock.running && live(), v = moving ? 0.02 * P.I * Math.min(4, SCALE[+P.ts][0] / 60) ** 0.3 : 0;
    const x0 = AX + 0.004, x1 = KX - 0.004;
    for (const o of ions) {
      o.x += o.s * (v * dt) / (x1 - x0) + (Math.random() - 0.5) * 0.004;
      if (o.x > 1) o.x = 0; if (o.x < 0) o.x = 1;
      o.y = Math.min(1, Math.max(0, o.y + (Math.random() - 0.5) * 0.01));
      o.m.position.set(x0 + o.x * (x1 - x0), Y + 0.012 + o.y * (LEVEL - 0.02), CZ + (o.z - 0.5) * 0.08);
    }
    const W = [[front(ps.terms[1]), tp(amm.terms[1])], [tp(amm.terms[0]), tp(rh.terms[0])], [tp(rh.terms[1]), tp(tA)], [tp(tK), front(ps.terms[0])]];
    Wr.forEach((wr, i) => wr.set(W[i][0], W[i][1], Y));
    amm.update(moving ? P.I : 0, dt);
    kTag.hidden = w > 0.02;
  });
  function changed(key) {
    if (key === 'weigh') {
      if (S.wTarget === 0) { S.wTarget = 1; if (S.q > 0 && !S.pts.some((p) => Math.abs(p[0] - S.q) < 1)) { S.pts.push([S.q, Math.round(S.m * 100) / 100]); chQ.set(3, S.pts.slice()); theory(); } }
      else S.wTarget = 0;
      return;
    }
    if (key === 'I') { setCurrent(); return; }
    if (key === 'ts') return;
    // жаңа катод немесе басқа ерітінді — тәжірибені басынан бастаймыз
    if (key === 'el') { S.pts = []; chQ.set(3, []); theory(); }
    reset();
  }
  function reset() { lab.pause(); S.t = 0; S.q = 0; S.m = 0; S.wTarget = 0; S.weighing = 0; chM.clear(); sw.set(0); swTag.set('0,0 мин'); electrolyte(); deposit(); }
  function read() {
    const kk = k() * 1e6;
    const pts = S.pts.filter((p) => p[0] > 0);
    const km = pts.length >= 2 ? linfit([0, ...pts.map((p) => p[0])], [0, ...pts.map((p) => p[1])]).k * 1000 : pts.length === 1 ? (pts[0][1] / pts[0][0]) * 1000 : null;
    return {
      t: S.t / 60, q: S.q, k: kk, m: S.m,
      bal: S.weighing > 0.97 ? `${fmt(M0 + S.m, 2)} г (бастапқы ${fmt(M0, 2)} г, Δm = ${fmt(Math.round(S.m * 100) / 100, 2)} г)` : 'катод ваннада',
      km, R: rh.R,
    };
  }
  // теориялық түзулер өлшенген нүктелердің аралығына дейін ғана (әйтпесе масштаб тым ірі болады)
  function theory() { const qx = Math.max(2000, ...S.pts.map((p) => p[0] * 1.2)); ['cu', 'ag', 'zn'].forEach((e, i) => chQ.set(i, [[0, 0], [qx, electroK(EL[e][1] / 1000, EL[e][2]) * qx * 1000]])); }
  lab.onReset(() => reset());
  lab.view('Ванна', { target: new THREE.Vector3(CX, Y + 0.08, CZ), r: 0.42, th: 0.0, ph: 1.35 });
  lab.view('Тараза', { target: () => bal.position.clone().add(new THREE.Vector3(0, 0.05, 0)), r: 0.32, th: -0.35, ph: 0.75 });
  mkAmm(2); setCurrent(); theory(); reset();
}
