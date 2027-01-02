// Бор моделі: сутек атомы. Eₙ = −13,6 эВ/n², rₙ = 0,0529 нм·n², hν = E_k − E_n, λ = hc/ΔE (hc ≈ 1240 эВ·нм).
// Модель-макет: орбиталардың радиустары масштабпен (r ∝ n²) салынған; ядро мен электронның өлшемі, электронның айналу
// жылдамдығы және фотонның «толқыны» — шартты көрсетілім. Спектр тақтасында шығарылған сызықтар жиналады.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { bohrE, bohrR, bohrTransition } from '../physics.js';
import { spectrumRGB } from '../materials.js';

export const meta = {
  title: 'Бор моделі',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.3, 0.0), r: 1.05, th: 0.0, ph: 1.42 },
  tip: '«Бастау» — электрон бір деңгейден екіншісіне өтеді · «Газ разряды» режимінде көптеген атомның сызықтары спектр тақтасына жиналады',
};
const Y = TABLE_Y, C = new THREE.Vector3(0, Y + 0.3, 0), K = 0.0062; // K — бірінші орбитаның радиусы модельде, м
const PV = 0.13, PD = 0.22; // фотонның модельдегі жылдамдығы (м/с) мен жүретін жолы — шартты
const NMAX = 6, SER = { 1: 'Лайман', 2: 'Бальмер', 3: 'Пашен', 4: 'Брэкет', 5: 'Пфунд' };
const region = (l) => (l < 380 ? 'ультракүлгін' : l > 750 ? 'инфрақызыл' : 'көрінетін жарық');
function lineColor(l) {
  if (l < 380) return [0.55, 0.35, 0.85];
  if (l > 750) return [0.6, 0.12, 0.1];
  const c = spectrumRGB(Math.min(700, l)); const m = Math.max(...c) || 1; return c.map((x) => Math.max(0, x / m));
}
const css = (c, a = 1) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;

export default function (lab) {
  const lvl = [1, 2, 3, 4, 5, 6].map((n) => [String(n), `n = ${n}`]);
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Режим', value: 'one', options: [['one', 'Бір атом: таңдалған өту'], ['gas', 'Газ разряды: кездейсоқ өтулер']] },
    { type: 'select', key: 'a', label: 'Бастапқы деңгей', value: '3', options: lvl, when: (p) => p.mode === 'one' },
    { type: 'select', key: 'b', label: 'Соңғы деңгей', value: '2', options: lvl, when: (p) => p.mode === 'one' },
    { type: 'button', key: 'clr', label: 'Спектр тақтасын тазалау' },
  ], changed);
  lab.readouts([
    { key: 'e1', label: 'Бастапқы энергия E_a = −13,6/n_a²', unit: 'эВ', digits: 2 },
    { key: 'e2', label: 'Соңғы энергия E_b = −13,6/n_b²', unit: 'эВ', digits: 2 },
    { key: 'de', label: 'Фотон энергиясы hν = |E_a − E_b|', unit: 'эВ', digits: 3 },
    { key: 'lam', label: 'Толқын ұзындығы λ = hc/hν', unit: 'нм', digits: 1 },
    { key: 'ser', label: 'Серия / аймақ' },
    { key: 'rr', label: 'Орбита радиустары r = 0,0529 нм·n²' },
  ], read);
  lab.charts();
  const ch1 = lab.chart({ title: 'Сутек атомының энергия деңгейлері Eₙ', x: { label: 'n', min: 0.5, max: 6.5 }, y: { label: 'E, эВ', min: -14.5, max: 0.5 }, series: [{ name: 'Eₙ = −13,6/n²', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Деңгейлер', color: '#1f6feb', dots: true }, { name: 'Өту', color: '#d2382b', width: 2.5 }] });
  const ch2 = lab.chart({ title: 'Ридберг формуласы: 1/λ = R(1/n_b² − 1/n_a²)', x: { label: '1/n_b² − 1/n_a²', min: 0, max: 1 }, y: { label: '1/λ, мкм⁻¹', min: 0, max: 11.5 }, series: [{ name: 'R = 10,97 мкм⁻¹', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Шығарылған сызықтар', color: '#d4531a', dots: true }] });
  ch1.set(0, Array.from({ length: 61 }, (_, i) => { const n = 0.5 + i / 10; return [n, Math.max(-14.5, bohrE(n))]; }));
  ch1.set(1, [1, 2, 3, 4, 5, 6].map((n) => [n, bohrE(n)]));
  ch2.set(0, [[0, 0], [1, 10.9678]]);
  lab.note('Электрон тек рұқсат етілген (стационар) орбиталарда ғана бола алады және онда сәуле шығармайды. Жоғары деңгейден төменге өткенде энергиясы hν = E_a − E_b фотон шығарылады, төменнен жоғарыға өту үшін дәл сондай фотон жұтылуы керек.');

  // ---------- макет: тұғыр, мөлдір панель, орбиталар ----------
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.025, 48), lab.MAT.painted(0x2f3a44, 0.4)); ped.position.set(0, Y + 0.0125, 0); lab.add(ped);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, C.y - Y - 0.245, 16), lab.MAT.metal('chrome')); rod.position.set(0, Y + 0.025 + (C.y - Y - 0.27) / 2, -0.01); lab.add(rod);
  const panel = new THREE.Mesh(new THREE.CircleGeometry(0.245, 96), new THREE.MeshPhysicalMaterial({ color: 0xdfe9f2, roughness: 0.15, transparent: true, opacity: 0.16, depthWrite: false })); panel.position.set(C.x, C.y, C.z - 0.01); panel.renderOrder = 1; lab.add(panel);
  const orbits = [];
  for (let n = 1; n <= NMAX; n++) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(K * n * n, n === 1 ? 0.0007 : 0.0011, 8, 160), new THREE.MeshStandardMaterial({ color: 0x7f8a96, roughness: 0.5, metalness: 0.3, emissive: 0x000000 }));
    m.position.copy(C); lab.add(m); orbits.push(m);
    const t = lab.tag(m, `n = ${n}`, new THREE.Vector3(K * n * n * 0.71 + 0.004, K * n * n * 0.71 + 0.004, 0)); if (n === 1) t.hidden = true; orbits[n - 1].tagRec = t;
  }
  const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.003, 24, 16), new THREE.MeshStandardMaterial({ color: 0xd2382b, roughness: 0.35, emissive: 0x5a0d08 })); nuc.position.copy(C); lab.add(nuc);
  const elec = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 20, 14), new THREE.MeshStandardMaterial({ color: 0x2f7fff, roughness: 0.3, emissive: 0x0c3d99 })); lab.add(elec);
  const eLight = new THREE.PointLight(0x5b9bff, 0.15, 0.15, 2); elec.add(eLight);
  lab.tag(nuc, 'ядро (протон)', new THREE.Vector3(-0.045, -0.02, 0));

  // ---------- энергия деңгейлерінің тақтасы ----------
  const diag = lab.MAT.drawTexture(640, 900, (c, w, h, tr) => {
    c.fillStyle = '#1d2a24'; c.fillRect(0, 0, w, h); c.strokeStyle = '#6d5a3e'; c.lineWidth = 16; c.strokeRect(0, 0, w, h);
    c.fillStyle = '#eef3ee'; c.font = '700 34px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.fillText('Энергия деңгейлері', w / 2, 56);
    const yE = (E) => 110 + (-E / 13.6) ** 0.55 * (h - 170); // масштаб сығылған, жоғарғы деңгейлер ажырасын
    c.font = '500 26px "IBM Plex Mono", monospace';
    for (let n = 1; n <= NMAX; n++) { const y = yE(bohrE(n)); c.strokeStyle = '#e9efe9'; c.lineWidth = 3; c.beginPath(); c.moveTo(150, y); c.lineTo(w - 40, y); c.stroke(); c.textAlign = 'left'; c.fillStyle = '#e9efe9'; c.fillText(`n=${n}`, 24, y + 9); c.textAlign = 'right'; c.fillText(`${fmt(bohrE(n), 2)} эВ`, w - 44, y - 10); }
    c.strokeStyle = 'rgba(233,239,233,.5)'; c.setLineDash([8, 8]); c.beginPath(); c.moveTo(150, yE(0)); c.lineTo(w - 40, yE(0)); c.stroke(); c.setLineDash([]); c.textAlign = 'right'; c.fillStyle = '#e9efe9'; c.fillText('0 эВ (n → ∞)', w - 44, yE(0) - 10);
    if (tr && tr.a !== tr.b) {
      const y1 = yE(bohrE(tr.a)), y2 = yE(bohrE(tr.b)), x = 250, col = css(lineColor(tr.lam));
      c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 7; c.beginPath(); c.moveTo(x, y1); c.lineTo(x, y2 + (y2 > y1 ? -20 : 20)); c.stroke();
      c.beginPath(); c.moveTo(x, y2); c.lineTo(x - 15, y2 + (y2 > y1 ? -26 : 26)); c.lineTo(x + 15, y2 + (y2 > y1 ? -26 : 26)); c.fill();
      c.textAlign = 'left'; c.font = '600 26px "IBM Plex Sans", sans-serif'; c.fillText(`${tr.emit ? 'шығару' : 'жұтылу'}: ${fmt(tr.lam, 0)} нм`, x + 24, (y1 + y2) / 2 + 8);
    }
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.365, 0.012), [lab.MAT.wood({ tone: [110, 90, 60] }), lab.MAT.wood({ tone: [110, 90, 60] }), lab.MAT.wood({ tone: [110, 90, 60] }), lab.MAT.wood({ tone: [110, 90, 60] }), new THREE.MeshStandardMaterial({ map: diag.tex, roughness: 0.8 }), lab.MAT.wood({ tone: [110, 90, 60] })]);
  board.position.set(0.44, Y + 0.24, -0.05); board.rotation.y = -0.35; lab.add(board);
  const easel = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.08), lab.MAT.painted(0x3a4249, 0.6)); easel.position.set(0.44, Y + 0.03, -0.05); easel.rotation.y = -0.35; lab.add(easel);

  // ---------- жиналған спектр тақтасы (УК | көрінетін | ИҚ) ----------
  const lines = new Map(); // λ → саны
  const X_OF = (l) => (l < 380 ? 0.2 * Math.log(l / 90) / Math.log(380 / 90) : l <= 750 ? 0.2 + (0.6 * (l - 380)) / 370 : 0.8 + 0.2 * Math.min(1, Math.log(l / 750) / Math.log(7500 / 750)));
  const spec = lab.MAT.drawTexture(1400, 260, (c, w, h) => {
    c.fillStyle = '#07090b'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#8e99a4'; c.font = '600 24px "IBM Plex Sans", sans-serif'; c.textAlign = 'center';
    c.fillText('ультракүлгін', 0.1 * w, 30); c.fillText('көрінетін жарық', 0.5 * w, 30); c.fillText('инфрақызыл', 0.9 * w, 30);
    c.strokeStyle = '#3a444e'; c.lineWidth = 2; for (const f of [0.2, 0.8]) { c.beginPath(); c.moveTo(f * w, 40); c.lineTo(f * w, h - 40); c.stroke(); }
    c.font = '500 20px "IBM Plex Mono", monospace'; c.fillStyle = '#6b7783';
    for (const l of [100, 200, 300, 400, 500, 600, 700, 1000, 2000, 4000]) { const x = X_OF(l) * w; c.fillRect(x - 1, h - 38, 2, 10); c.fillText(String(l), x, h - 8); }
    for (const [l, n] of lines) { const x = X_OF(l) * w, col = lineColor(l), a = Math.min(1, 0.45 + 0.12 * n); c.fillStyle = css(col, a); c.shadowColor = css(col, 1); c.shadowBlur = 14; c.fillRect(x - 3, 46, 6, h - 96); c.shadowBlur = 0; }
  });
  const specM = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.104), new THREE.MeshBasicMaterial({ map: spec.tex, toneMapped: false })); specM.position.set(0, Y + 0.002, 0.2); specM.rotation.x = -Math.PI / 2 + 0.5; lab.add(specM);
  const specBase = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.012, 0.13), lab.MAT.painted(0x20262c, 0.5)); specBase.position.set(0, Y + 0.004, 0.19); lab.add(specBase);
  specM.position.y = Y + 0.03; specBase.position.y = Y + 0.006;
  lab.tag(specM, 'Спектр тақтасы: шығарылған сызықтар жиналады', new THREE.Vector3(0, 0.055, 0));

  // ---------- фотон ----------
  const NP = 160, phPts = Array.from({ length: NP }, () => new THREE.Vector3());
  const phM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); const photon = new THREE.Mesh(new THREE.BufferGeometry(), phM); photon.visible = false; lab.add(photon);
  const phTag = lab.tag(photon, '', new THREE.Vector3(0, 0.03, 0)); phTag.hidden = true;

  // ---------- күй ----------
  // ph: 0 — орбитада (өтуге дейін), 1 — өту, 2 — аяқталды; gas режимінде циклдер қайталанады
  const S = { ph: 0, t: 0, n: 3, from: 3, to: 2, ang: 0, r: bohrR(3), u: 0, pdir: new THREE.Vector3(1, 0, 0), pt: -1, lam: 656, emit: true, done: false, rnd: 11 };
  const rand = () => ((S.rnd = (S.rnd * 16807) % 2147483647) / 2147483647);
  const rad = (n) => K * n * n;
  function start(a, b) {
    S.from = a; S.to = b; S.n = a; S.ph = 0; S.t = 0; S.u = 0; S.pt = -1;
    const tr = bohrTransition(a, b); S.lam = tr.lam; S.emit = tr.emit;
    if (a !== b) { const col = lineColor(tr.lam); phM.color.setRGB(col[0], col[1], col[2]); }
    diag.redraw(a === b ? null : { a, b, lam: tr.lam, emit: tr.emit });
    highlight();
  }
  function highlight() {
    orbits.forEach((o, i) => { const n = i + 1, on = n === S.from || n === S.to; o.material.color.setHex(on ? 0xffc04d : 0x7f8a96); o.material.emissive.setHex(on ? 0x553300 : 0x000000); });
    ch1.set(2, S.from === S.to ? [] : [[S.from, bohrE(S.from)], [S.to, bohrE(S.to)]]);
  }
  function pickGas() { const a = 2 + Math.floor(rand() * (NMAX - 1)); const b = 1 + Math.floor(rand() * (a - 1)); start(a, b); }
  function addLine() {
    const l = Math.round(S.lam * 10) / 10; lines.set(l, (lines.get(l) || 0) + 1); spec.redraw();
    const pts = []; for (let a = 2; a <= NMAX; a++) for (let b = 1; b < a; b++) { const l2 = Math.round(bohrTransition(a, b).lam * 10) / 10; if (lines.has(l2)) pts.push([1 / (b * b) - 1 / (a * a), 1000 / l2]); }
    ch2.set(1, pts);
  }
  lab.onStep((dt) => {
    if (S.done) { S.done = false; if (P.mode === 'one') start(+P.a, +P.b); else pickGas(); }
    S.t += dt; S.ang += dt * 5 / S.n ** 1.5; // айналу жылдамдығы шартты
    const a = S.from, b = S.to, still = a === b;
    if (S.ph === 0) {
      if (!S.emit && !still && S.pt < 0) { S.pt = 0; S.pdir.set(Math.cos(S.ang), Math.sin(S.ang), 0); } // жұтылатын фотон сырттан келеді
      const arrived = !S.emit && !still ? S.pt * PV >= PD : S.t > (P.mode === 'gas' ? 0.35 : 0.9); // жұтылу: фотон электронға жеткенде
      if (arrived) { S.ph = still ? 2 : 1; S.t = 0; if (!S.emit) S.pt = -1; if (still) finish(); }
    } else if (S.ph === 1) {
      S.u = Math.min(1, S.t / 0.35);
      if (S.emit && S.pt < 0) { S.pt = 0; S.pdir.set(Math.cos(S.ang), Math.sin(S.ang), 0.25).normalize(); addLine(); }
      if (S.u >= 1) { S.n = b; S.ph = 2; S.t = 0; }
    } else if (P.mode === 'gas' ? S.t > 0.4 : S.pt < 0 && S.t > 0.3) finish();
    if (S.pt >= 0) S.pt += dt;
  });
  function finish() {
    S.done = true;
    if (P.mode === 'gas') { S.done = false; pickGas(); } else lab.pause();
  }
  lab.onFrame(() => {
    const rr = S.ph === 1 ? rad(S.from) + (rad(S.to) - rad(S.from)) * (S.u * S.u * (3 - 2 * S.u)) : rad(S.n);
    elec.position.set(C.x + rr * Math.cos(S.ang), C.y + rr * Math.sin(S.ang), C.z);
    // фотон: толқын пакеті, шығарылғанда электроннан сыртқа, жұтылғанда сырттан электронға қарай қозғалады
    const on = S.pt >= 0 && S.from !== S.to; photon.visible = on; phTag.hidden = !on;
    if (on) {
      const L = 0.12, lamD = 0.004 + 0.012 * Math.min(1, Math.log10(S.lam / 90) / 1.9), A = 0.006;
      const d = S.pdir, side = new THREE.Vector3(-d.y, d.x, 0).normalize();
      const s0 = S.emit ? 0.01 + S.pt * PV : Math.max(0.0, PD - S.pt * PV);
      const org = S.emit ? new THREE.Vector3(C.x + rad(S.to) * d.x / Math.hypot(d.x, d.y), C.y + rad(S.to) * d.y / Math.hypot(d.x, d.y), C.z) : elec.position;
      for (let i = 0; i < NP; i++) {
        const f = i / (NP - 1), s = s0 + f * L, env = Math.sin(Math.PI * f) ** 2, w = A * env * Math.sin((2 * Math.PI * f * L) / lamD - S.pt * 30);
        phPts[i].set(org.x + d.x * s + side.x * w, org.y + d.y * s + side.y * w, org.z + d.z * s);
      }
      photon.geometry.dispose(); photon.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(phPts), NP, 0.0011, 5, false);
      phTag.offset.set(0, 0, 0); photon.position.set(0, 0, 0);
      phTag.obj = { getWorldPosition: (v) => v.set(org.x + d.x * (s0 + L / 2), org.y + d.y * (s0 + L / 2) + 0.02, org.z + d.z * (s0 + L / 2)) };
      phTag.set(`фотон: ${fmt(S.lam, 0)} нм (${region(S.lam)})`);
      if (S.emit && s0 > PD + 0.05) S.pt = -1;
    }
  });
  function changed(key) {
    if (key === 'clr') { lines.clear(); spec.redraw(); ch2.set(1, []); return; }
    lab.pause(); S.done = false;
    if (P.mode === 'one') start(+P.a, +P.b); else pickGas();
  }
  lab.onReset(() => { lab.pause(); S.done = false; ch1.set(0, Array.from({ length: 61 }, (_, i) => { const n = 0.5 + i / 10; return [n, Math.max(-14.5, bohrE(n))]; })); ch1.set(1, [1, 2, 3, 4, 5, 6].map((n) => [n, bohrE(n)])); ch2.set(0, [[0, 0], [1, 10.9678]]); lines.clear(); spec.redraw(); if (P.mode === 'one') start(+P.a, +P.b); else pickGas(); });
  function read() {
    const a = S.from, b = S.to, tr = bohrTransition(a, b);
    return {
      e1: bohrE(a), e2: bohrE(b), de: Math.abs(tr.dE), lam: a === b ? null : tr.lam,
      ser: a === b ? 'деңгей өзгермейді' : `${tr.emit ? 'шығару' : 'жұтылу'} · ${SER[Math.min(a, b)] || '—'} сериясы · ${region(tr.lam)}`,
      rr: `r${a} = ${fmt(bohrR(a), 3)} нм, r${b} = ${fmt(bohrR(b), 3)} нм`,
    };
  }
  lab.view('Тақталар', { target: new THREE.Vector3(0.2, Y + 0.17, 0.05), r: 0.8, th: 0.25, ph: 1.25 });
  lab.view('Ішкі орбиталар', { target: C.clone(), r: 0.28, th: 0.0, ph: Math.PI / 2 - 0.02 });
  start(+P.a, +P.b);
}
