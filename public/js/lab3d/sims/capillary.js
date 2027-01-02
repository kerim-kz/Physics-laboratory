// Капиллярлық құбылыстар: штативке бекітілген төрт шыны капилляр (ішкі радиусы r, 2r, 3r, 4r) кең шыны ыдыстағы сұйыққа батырылады.
// Жюрен заңы: h = 2σ cos θ / (ρ g r). Жұғатын сұйық (су, спирт; θ ≈ 0°) көтеріледі, мениск ойыс; жұқпайтын сынап (θ ≈ 140°)
// төмендейді, мениск дөңес. Су көрінуі үшін сиямен боялған (σ өзгермейді деп алынған). Сынап ыдыста көрнекілік үшін жартылай мөлдір.
// Бағанның көтерілу қарқыны (τ ≈ 0,6 с) — көрнекілік жорамалы; соңғы биіктік — Жюрен заңы бойынша.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { jurin } from '../physics.js';

export const meta = {
  title: 'Капиллярлық құбылыстар',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.15, 0.0), r: 0.75, th: 0.0, ph: 1.35 },
  tip: '«Бастау» — капиллярлар сұйыққа батырылады · түтік жіңішкерген сайын сұйық биігірек көтеріледі; сынапта — төмендейді',
};
const Y = TABLE_Y, LV = 0.07, TUBE_BOT = 0.025, TUBE_LEN = 0.25, TAU = 0.6;
const DEG = Math.PI / 180;
const LIQ = {
  water: { name: 'Су (сиямен боялған)', sigma: 0.073, rho: 1000, theta: 0, color: 0x2f7fd8, op: 0.75 },
  spirit: { name: 'Этил спирті', sigma: 0.022, rho: 790, theta: 0, color: 0xcfe3f5, op: 0.55 },
  merc: { name: 'Сынап', sigma: 0.47, rho: 13600, theta: 140 * DEG, color: 0xc3c9cf, op: 0.3, metal: true },
};
const K = [1, 2, 3, 4], XS = [-0.09, -0.03, 0.03, 0.09];

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'liq', label: 'Сұйық', value: 'water', options: Object.keys(LIQ).map((k) => [k, LIQ[k].name]) },
    { type: 'range', key: 'r', label: 'Ең жіңішке капиллярдың радиусы r', min: 0.15, max: 0.6, step: 0.05, value: 0.25, unit: 'мм', digits: 2 },
  ], changed);
  const H = (k) => { const L = LIQ[P.liq]; return jurin({ sigma: L.sigma, rho: L.rho, r: (P.r * k) / 1000, theta: L.theta }); };
  lab.readouts([
    { key: 'h1', label: 'r капиллярында h = 2σcosθ/(ρgr)', unit: 'см', digits: 2 },
    { key: 'h2', label: '2r капиллярында', unit: 'см', digits: 2 },
    { key: 'h4', label: '4r капиллярында', unit: 'см', digits: 2 },
    { key: 'th', label: 'Жұғу бұрышы θ', unit: '°', digits: 0 },
    { key: 'dp', label: 'Лаплас қысымы Δp = 2σcosθ/r (r-де)', unit: 'Па', digits: 0 },
  ], () => { const L = LIQ[P.liq]; return { h1: H(1) * 100, h2: H(2) * 100, h4: H(4) * 100, th: L.theta / DEG, dp: (2 * L.sigma * Math.cos(L.theta)) / (P.r / 1000) }; });
  lab.charts();
  const ch1 = lab.chart({ title: 'Бағанның биіктігі h және радиус r', x: { label: 'r, мм', min: 0, max: 2.5 }, y: { label: 'h, см', sym: false, minSpan: 4 }, series: [{ name: 'h = 2σcosθ/(ρgr)', color: '#1f6feb', width: 2 }, { name: 'Өлшенген (капиллярлар)', color: '#d2382b', dots: true, width: 0 }] });
  const ch2 = lab.chart({ title: 'h және 1/r — түзу сызық', x: { label: '1/r, мм⁻¹', min: 0, max: 7 }, y: { label: 'h, см', minSpan: 4 }, series: [{ name: 'Теория', color: '#1f6feb', width: 2 }, { name: 'Өлшенген', color: '#d2382b', dots: true, width: 0 }] });
  lab.note('Жұғатын сұйықтың беттік керілу күштері түтік қабырғасы бойымен жоғары тартады, бағанның ауырлығы F = 2πrσcosθ күшімен теңескенде көтерілу тоқтайды: ρg·πr²h = 2πrσcosθ. Радиус 2 есе кемісе, биіктік 2 есе артады. Өсімдік сабағындағы су, майшам білтесі, сүлгінің суды сіңіруі — капиллярлық құбылыстар.');

  // ---------- ыдыс ----------
  const VW = 0.3, VD = 0.12, VH = 0.1;
  const vessel = new THREE.Group(); vessel.position.set(0, Y, 0); lab.add(vessel);
  const gm = lab.MAT.glass('low');
  for (const [w, h, d, x, y, z] of [[VW, VH, 0.004, 0, VH / 2, VD / 2], [VW, VH, 0.004, 0, VH / 2, -VD / 2], [0.004, VH, VD, VW / 2, VH / 2, 0], [0.004, VH, VD, -VW / 2, VH / 2, 0], [VW, 0.006, VD, 0, 0.003, 0]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), gm); m.position.set(x, y, z); vessel.add(m);
  }
  const liqMat = lab.MAT.liquid('low', { color: 0x2f7fd8, opacity: 0.75 });
  const bath = new THREE.Mesh(new THREE.BoxGeometry(VW - 0.008, 1, VD - 0.008), liqMat); bath.scale.y = LV - 0.006; bath.position.set(0, 0.006 + (LV - 0.006) / 2, 0); vessel.add(bath);
  const colMat = new THREE.MeshStandardMaterial({ color: 0x1565c0, roughness: 0.2, side: THREE.DoubleSide });

  // ---------- штатив, ұстағыш және капиллярлар ----------
  const st = I.stand({ height: 0.42, armLen: 0.05 }); st.group.position.set(-st.rodX, Y, -0.15); lab.add(st.group);
  const holder = new THREE.Group(); lab.add(holder);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.018, 0.014), lab.MAT.painted(0x37474f, 0.45)); bar.position.set(0, TUBE_LEN / 2 - 0.02, 0); holder.add(bar);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 12), lab.MAT.metal('steel')); arm.rotation.x = Math.PI / 2; arm.position.set(0, TUBE_LEN / 2 - 0.02, -0.075); holder.add(arm);
  // миллиметрлік шкала тақтасы
  const boardT = lab.MAT.drawTexture(512, 1024, (c, w, h) => {
    c.fillStyle = '#fbfbf7'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; c.textAlign = 'right'; c.font = '600 26px "IBM Plex Mono", monospace';
    const mm = h / 200; // 200 мм: төменнен −40 мм … +160 мм (сұйық беті 0-де)
    for (let i = 0; i <= 200; i++) { const y = h - i * mm, v = i - 40, L = v % 10 === 0 ? 40 : v % 5 === 0 ? 26 : 14; c.fillRect(0, y - 1, L, 2); c.fillRect(w - L, y - 1, L, 2); if (v % 10 === 0) { c.fillText(String(v / 10), 76, y + 9); c.textAlign = 'left'; c.fillText(String(v / 10), w - 76, y + 9); c.textAlign = 'right'; } }
    c.fillStyle = '#d2382b'; c.fillRect(0, h - 40 * mm - 2, w, 3); c.font = '600 24px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.fillText('см', w / 2, 30);
    c.fillStyle = '#333'; c.font = '700 30px "IBM Plex Sans", sans-serif'; ['r', '2r', '3r', '4r'].forEach((t, i) => c.fillText(t, ((XS[i] + 0.145) / 0.29) * w, 105));
  });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.2), new THREE.MeshStandardMaterial({ map: boardT.tex, roughness: 0.75 })); board.position.set(0, Y + LV + 0.06, -0.03); lab.add(board);
  const tubes = K.map((k, i) => {
    const g = new THREE.Group(); g.position.x = XS[i]; holder.add(g);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, TUBE_LEN, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.9, thickness: 0.002, transparent: true, opacity: 0.35, side: THREE.DoubleSide })); g.add(tube);
    const col = new THREE.Mesh(new THREE.BufferGeometry(), colMat); g.add(col);
    const rec = { g, tube, col, k, hNow: 0 };
    rec.t = lab.tag(col, '', new THREE.Vector3(0, 0, 0)); rec.t.obj = { getWorldPosition: (v) => v.set(XS[i], Y + LV + rec.hNow, 0.01) };
    return rec;
  });
  const S = { dip: 0, t: 0, started: false }; // dip: 0 — жоғарыда, 1 — батырылған

  function colGeo(rr, h, L) {
    // түтік ішіндегі сұйық (ішкі радиус rr): түтік түбінен (жергілікті y = −TUBE_LEN/2) менискке дейін
    const y0 = -TUBE_LEN / 2, wallTop = h, cosT = Math.cos(L.theta);
    const Rm = rr / Math.max(0.05, Math.abs(cosT)), cap = Rm - Math.sqrt(Math.max(0, Rm * Rm - rr * rr));
    const pts = [new THREE.Vector2(0, y0), new THREE.Vector2(rr, y0), new THREE.Vector2(rr, wallTop)];
    for (let i = 1; i <= 10; i++) { const x = rr * (1 - i / 10), yy = Rm - Math.sqrt(Math.max(0, Rm * Rm - x * x)); pts.push(new THREE.Vector2(x, cosT >= 0 ? wallTop - (cap - yy) : wallTop + (cap - yy))); }
    return new THREE.LatheGeometry(pts, 28);
  }
  function place() {
    const L = LIQ[P.liq], yb = Y + LV - 0.045 + 0.08 * (1 - S.dip); // батырғанда түтік түбі сұйық бетінен 4,5 см төмен
    holder.position.set(0, yb + TUBE_LEN / 2, 0);
    for (const tb of tubes) {
      const rr = (P.r * tb.k) / 1000, wallR = rr + 0.0012 + rr * 0.3;
      tb.tube.scale.set(wallR, 1, wallR); tb.g.position.y = 0;
      // сұйық деңгейі (жергілікті): сыртқы бет — Y + LV; түтік центрі — holder.position.y
      const surfLocal = Y + LV - holder.position.y, bottomLocal = -TUBE_LEN / 2;
      const submerged = surfLocal > bottomLocal;
      tb.col.visible = submerged;
      if (submerged) { tb.col.geometry.dispose(); tb.col.geometry = colGeo(rr, surfLocal + tb.hNow, L); }
      tb.t.set(S.started && S.dip >= 1 ? `h = ${fmt(tb.hNow * 100, 2)} см` : `${tb.k === 1 ? '' : tb.k}r = ${fmt(P.r * tb.k, 2)} мм`);
      tb.t.offset.set(0, (S.started && S.dip >= 1 ? (L.theta > 1.6 ? -0.012 : 0.012) : 0.1) + (tb.k % 2) * 0.012, 0);
    }
    st.setClamp(holder.position.y + TUBE_LEN / 2 - 0.02 - Y);
  }
  function look() {
    const L = LIQ[P.liq];
    for (const m of [liqMat, colMat]) { m.color.setHex(L.color); m.metalness = L.metal ? 0.9 : 0; m.roughness = L.metal ? 0.25 : 0.05; }
    liqMat.opacity = L.op; colMat.color.setHex(L.metal ? 0x9aa3ab : P.liq === 'spirit' ? 0x7fa8d0 : 0x1565c0);
  }
  function theory() {
    const L = LIQ[P.liq], th = [], th2 = [];
    for (let i = 1; i <= 80; i++) { const r = 0.1 + (i / 80) * 2.4; th.push([r, jurin({ sigma: L.sigma, rho: L.rho, r: r / 1000, theta: L.theta }) * 100]); }
    for (let i = 0; i <= 40; i++) { const inv = 0.4 + (i / 40) * 6.6; th2.push([inv, jurin({ sigma: L.sigma, rho: L.rho, r: 1 / inv / 1000, theta: L.theta }) * 100]); }
    ch1.set(0, th); ch2.set(0, th2);
  }
  function measured() {
    ch1.set(1, tubes.map((tb) => [P.r * tb.k, tb.hNow * 100])); ch2.set(1, tubes.map((tb) => [1 / (P.r * tb.k), tb.hNow * 100]));
  }
  function init() { S.dip = 0; S.t = 0; S.started = false; S.done = false; tubes.forEach((tb) => (tb.hNow = 0)); ch1.set(1, []); ch2.set(1, []); place(); }
  lab.onStep((dt) => {
    if (S.done) init();
    S.started = true; S.t += dt;
    S.dip = Math.min(1, S.t / 1.2);
    if (S.dip >= 1) { const f = 1 - Math.exp(-(S.t - 1.2) / TAU); for (const tb of tubes) tb.hNow = H(tb.k) * f; measured(); if (S.t > 1.2 + 6 * TAU) { S.done = true; lab.pause(); } }
    place();
  });
  function changed() { lab.pause(); look(); theory(); init(); }
  lab.onReset(() => { theory(); init(); });
  lab.view('Капиллярлар', { target: new THREE.Vector3(0, Y + LV + 0.04, 0), r: 0.3, th: 0.0, ph: 1.5 });
  lab.view('Мениск', { target: () => new THREE.Vector3(XS[0], Y + LV + (S.started ? tubes[0].hNow : 0.02), 0), r: 0.06, th: 0.0, ph: 1.5 });
  changed();
}
