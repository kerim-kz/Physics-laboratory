// Қатынас ыдыстар. Біртекті сұйықтың бос беттері бір деңгейде (пішінге тәуелсіз).
// Әртекті (араласпайтын) сұйықтар U-түтікте: шекара деңгейіндегі қысымдар тең, ρ₁gh₁ = ρ₂gh₂.
// Құйғанда сұйық бағаны тербеліп барып тынышталады: ω² = 2g/L (L — сұйық бағанының толық ұзындығы), өшу ζ ≈ 0,12.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { G_EARTH, uTubeH1, uTubeOmega } from '../physics.js';

export const meta = {
  title: 'Қатынас ыдыстар',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.28, 0.0), r: 1.1, th: 0.0, ph: 1.4 },
  tip: '«Бастау» — сұйық құйылады · U-түтікте оң жақ иінге басқа сұйық құйып, бағандардың биіктігін тақтадағы сызғышпен өлше',
};
// [атауы, ρ (жоғарғы), ρ (астыңғы), жоғарғы сұйықтың түсі, астыңғы сұйық]
const PAIRS = {
  none: ['Тек су', 0, 1000, null, 'water'],
  oil: ['Су + күнбағыс майы', 920, 1000, 0xe6b834, 'water'],
  kero: ['Су + керосин', 800, 1000, 0xf0e6b0, 'water'],
  wm: ['Сынап + су', 1000, 13600, 0xbfe3ee, 'merc'],
};
const S_ARM = 0.06, RI = 0.0065, WALLT = 0.0018, HARM = 0.42, W0 = 0.14, YB = TABLE_Y + 0.1, ZETA = 0.15;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'shape', label: 'Ыдыстар', value: 'u', options: [['u', 'U тәрізді түтік'], ['forms', 'Әртүрлі пішінді ыдыстар'], ['teapot', 'Шәйнек']] },
    { type: 'select', key: 'pair', when: (p) => p.shape === 'u', label: 'U-түтіктегі сұйықтар', value: 'oil', options: Object.entries(PAIRS).map(([k, v]) => [k, v[0]]) },
    { type: 'range', key: 'h2', when: (p) => p.shape === 'u' && p.pair !== 'none', label: 'Құйылған бағанның биіктігі h₂', min: 2, max: 18, step: 1, value: 12, unit: 'см', digits: 0 },
  ], changed);
  lab.readouts([
    { key: 'h1', label: 'Астыңғы сұйық бағаны h₁ (шекарадан)', unit: 'см', digits: 1 },
    { key: 'h2', label: 'Құйылған сұйық бағаны h₂', unit: 'см', digits: 1 },
    { key: 'rat', label: 'h₂ / h₁ = ρ₁ / ρ₂', digits: 2 },
    { key: 'lv', label: 'Деңгейлер', unit: 'см', digits: 1 },
    { key: 'st', label: 'Күйі' },
  ], read);
  lab.charts();
  const chL = lab.chart({ title: 'Иіндердегі бос беттердің деңгейі', x: { label: 't, с', min: 0, minSpan: 6 }, y: { label: 'y, см', min: 0, max: 40 }, series: [{ name: 'Сол жақ', color: '#1f6feb' }, { name: 'Оң жақ', color: '#d4531a' }] });
  const chH = lab.chart({ title: 'h₁-дің h₂-ге тәуелділігі', x: { label: 'h₂, см', min: 0, max: 18 }, y: { label: 'h₁, см', min: 0, max: 18 }, series: [{ name: 'Теория h₁ = ρ₂h₂/ρ₁', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшеулер', color: '#d4531a', dots: true }] });
  lab.note('Біртекті сұйықта бос беттер ыдыстың пішініне қарамай бір деңгейде тұрады. U-түтікке судан жеңіл сұйық құйсаң, оның бағаны биігірек болады: h₂/h₁ = ρ₁/ρ₂. Тұзды су сумен араласып кетеді, сондықтан ауыр сұйық ретінде сынап алынды.');

  // шыны мөлдір (transmission емес), әйтпесе ішіндегі мөлдір сұйық көрінбейді; сұйық шыныдан бұрын сызылады
  const glassM = lab.MAT.glass('low'); glassM.opacity = 0.18;
  const waterM = lab.MAT.liquid('low', { color: 0x7fb9e6, opacity: 0.62 });
  const mercM = new THREE.MeshPhysicalMaterial({ color: 0xd8dde2, metalness: 1, roughness: 0.08 });
  const topM = new THREE.MeshPhysicalMaterial({ color: 0xe6b834, transparent: true, opacity: 0.75, roughness: 0.05, depthWrite: false });
  const mk = (geo, mat, parent) => { const m = new THREE.Mesh(geo, mat); m.userData.shadow = false; m.renderOrder = mat === glassM ? 2 : 1; (parent || lab.scene).add(m); return m; };

  // ================= U-түтік =================
  const U = new THREE.Group(); lab.add(U);
  // тақта + сызғыш (0 — иіндердің түзу бөлігінің басы)
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.56, 0.018), lab.MAT.painted(0xf1efe8, 0.7)); board.position.set(0, TABLE_Y + 0.28 + 0.02, -0.03); U.add(board);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.14), lab.MAT.painted(0x2f3a44, 0.5)); foot.position.set(0, TABLE_Y + 0.01, 0.0); U.add(foot);
  const scale = lab.MAT.drawTexture(256, 2048, (c, w, h) => {
    c.fillStyle = '#f5e6b0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1c1a12'; c.fillStyle = '#1c1a12'; c.textBaseline = 'middle';
    const L = 0.42, y = (mm) => h - (mm / (L * 1000)) * h;
    for (let i = 0; i <= 420; i++) { const big = i % 10 === 0, mid = i % 5 === 0; c.lineWidth = big ? 4 : 2; c.beginPath(); c.moveTo(0, y(i)); c.lineTo(w * (big ? 0.42 : mid ? 0.3 : 0.18), y(i)); c.stroke(); if (big) { c.font = '600 44px "IBM Plex Mono", monospace'; c.fillText(String(i / 10), w * 0.48, y(i) - (i === 0 ? 20 : 0)); } }
    c.font = '700 40px "IBM Plex Sans", sans-serif'; c.fillText('см', w * 0.5, 40);
  });
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.045, HARM), new THREE.MeshStandardMaterial({ map: scale.tex, roughness: 0.6 })); sc.position.set(0, YB + HARM / 2, -0.02); U.add(sc);
  // шыны түтік
  const path = new THREE.CurvePath();
  path.add(new THREE.LineCurve3(new THREE.Vector3(-S_ARM, YB + HARM, 0), new THREE.Vector3(-S_ARM, YB, 0)));
  path.add(arc3(Math.PI, 2 * Math.PI));
  path.add(new THREE.LineCurve3(new THREE.Vector3(S_ARM, YB, 0), new THREE.Vector3(S_ARM, YB + HARM, 0)));
  function arc3(a, b) {
    const c = new THREE.Curve(); c.getPoint = (t, v = new THREE.Vector3()) => { const f = a + (b - a) * t; return v.set(Math.cos(f) * S_ARM, YB + Math.sin(f) * S_ARM, 0); }; return c;
  }
  mk(new THREE.TubeGeometry(path, 160, RI + WALLT, 20, false), glassM, U);
  for (const sx of [-1, 1]) { const cl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 0.024), lab.MAT.metal('aluminum')); cl.position.set(sx * S_ARM, YB + HARM - 0.05, -0.012); U.add(cl); }
  // сұйықтар: иілген бөлігі әрдайым астыңғы сұйыққа толы
  const bendL = mk(new THREE.TorusGeometry(S_ARM, RI - 0.0004, 14, 48, Math.PI), waterM, U); bendL.rotation.z = Math.PI; bendL.position.set(0, YB, 0);
  const cyl = () => { const g = new THREE.CylinderGeometry(RI - 0.0004, RI - 0.0004, 1, 20); g.translate(0, 0.5, 0); return g; };
  const lBase = mk(cyl(), waterM, U), rBase = mk(cyl(), waterM, U), rTop = mk(cyl(), topM, U);
  lBase.position.set(-S_ARM, YB, 0); rBase.position.set(S_ARM, YB, 0); rTop.position.x = S_ARM;
  // құю тамшуыры (оң иіннің үстінде)
  const drop = new THREE.Group(); drop.position.set(S_ARM, YB + HARM + 0.05, 0); U.add(drop);
  mk(new THREE.CylinderGeometry(0.006, 0.0022, 0.07, 16), lab.MAT.glass('low'), drop);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.013, 20, 14), lab.MAT.rubber(0xb8322a)); bulb.position.y = 0.045; drop.add(bulb);
  const stream = mk(new THREE.CylinderGeometry(0.0012, 0.0012, 1, 8), topM, U); stream.geometry.translate(0, -0.5, 0);
  const tagL = lab.tag(lBase, ''), tagR = lab.tag(rTop, '');

  // ================= әртүрлі пішінді ыдыстар =================
  const F = new THREE.Group(); lab.add(F);
  const FY = TABLE_Y + 0.06, FH = 0.3;
  const shapes = [(y) => 0.024, (y) => 0.008 + 0.13 * y, (y) => 0.045 - 0.11 * y, (y) => 0.012 + 0.03 * Math.sin((Math.PI * y) / FH)];
  const FX = [-0.24, -0.08, 0.08, 0.24];
  const fLiq = [];
  const prof = (fn, top, off) => { const pts = [new THREE.Vector2(0.0001, 0)]; for (let i = 0; i <= 30; i++) { const y = (top * i) / 30; pts.push(new THREE.Vector2(fn(y) + off, y)); } return pts; };
  const fBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.035, 0.1), lab.MAT.painted(0x2f3a44, 0.5)); fBase.position.set(0, TABLE_Y + 0.0175, 0); F.add(fBase);
  mk(new THREE.CylinderGeometry(0.008, 0.008, 0.52, 20).rotateZ(Math.PI / 2), glassM, F).position.set(0, FY - 0.012, 0);
  const fPipe = mk(new THREE.CylinderGeometry(0.0065, 0.0065, 0.52, 20).rotateZ(Math.PI / 2), waterM, F); fPipe.position.set(0, FY - 0.012, 0);
  shapes.forEach((fn, i) => {
    const pts = prof(fn, FH, WALLT); pts.shift();
    const g = mk(new THREE.LatheGeometry(pts, 48), glassM, F); g.position.set(FX[i], FY, 0); g.material.side = THREE.DoubleSide;
    const neck = mk(new THREE.CylinderGeometry(0.009, 0.009, 0.014, 16), glassM, F); neck.position.set(FX[i], FY - 0.006, 0);
    const l = mk(new THREE.BufferGeometry(), waterM, F); l.position.set(FX[i], FY, 0); fLiq.push([l, fn]);
  });
  let fLevel = -1;
  function setFormsLevel(h) {
    if (Math.abs(h - fLevel) < 1e-4) return; fLevel = h;
    for (const [l, fn] of fLiq) { l.geometry.dispose(); l.geometry = h > 0.001 ? new THREE.LatheGeometry(prof(fn, h, -0.0004).concat([new THREE.Vector2(0.0001, h)]), 40) : new THREE.BufferGeometry(); }
  }
  const tagF = lab.tag(fBase, '', new THREE.Vector3(0, 0.36, 0));

  // ================= шыны шәйнек =================
  const T = new THREE.Group(); lab.add(T);
  const TX = -0.04, TY = TABLE_Y, TH = 0.16, tr = (y) => 0.03 + 0.055 * Math.sin((Math.PI * (y + 0.02)) / (TH + 0.04));
  const tpts = prof(tr, TH, WALLT); tpts.shift();
  const tb = mk(new THREE.LatheGeometry(tpts, 64), glassM, T); tb.position.set(TX, TY, 0);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(tr(TH) + 0.004, tr(TH) + 0.004, 0.008, 48), lab.MAT.metal('steel')); lid.position.set(TX, TY + TH + 0.004, 0); T.add(lid);
  const knobT = new THREE.Mesh(new THREE.SphereGeometry(0.01, 16, 12), lab.MAT.plastic(0x1d2226)); knobT.position.set(TX, TY + TH + 0.014, 0); T.add(knobT);
  // шүмек: түбіне жақын жерден көлбеу жоғары (ұшы қақпақтан биік)
  const sp0 = new THREE.Vector3(TX + tr(0.03) - 0.004, TY + 0.03, 0), sp1 = new THREE.Vector3(TX + 0.2, TY + TH + 0.025, 0);
  const sdir = sp1.clone().sub(sp0), slen = sdir.length(); sdir.normalize();
  const sq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), sdir);
  const spout = mk(new THREE.CylinderGeometry(0.008, 0.011, slen, 20, 1, true), glassM, T); spout.position.copy(sp0).addScaledVector(sdir, slen / 2); spout.quaternion.copy(sq);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.007, 12, 32, Math.PI), lab.MAT.plastic(0x1d2226)); handle.rotation.z = Math.PI / 2; handle.position.set(TX - tr(0.08) - 0.002, TY + 0.085, 0); T.add(handle);
  const tLiq = mk(new THREE.BufferGeometry(), waterM, T); tLiq.position.set(TX, TY, 0);
  const sLiq = mk(new THREE.CylinderGeometry(0.0065, 0.0085, 1, 16), waterM, T); sLiq.geometry.translate(0, 0.5, 0); sLiq.quaternion.copy(sq);
  let tLevel = -1;
  function setTeaLevel(h) {
    if (Math.abs(h - tLevel) < 1e-4) return; tLevel = h;
    tLiq.geometry.dispose(); tLiq.geometry = h > 0.001 ? new THREE.LatheGeometry(prof(tr, h, -0.0004).concat([new THREE.Vector2(0.0001, h)]), 48) : new THREE.BufferGeometry();
    const yIn = TY + h - sp0.y, L = yIn > 0 ? yIn / sdir.y : 0; // шүмектегі су: деңгейге дейін
    sLiq.visible = L > 0.002; sLiq.position.copy(sp0); sLiq.scale.set(1, Math.max(0.001, Math.min(slen, L)), 1);
  }
  const tagT = lab.tag(knobT, '', new THREE.Vector3(0.1, 0.06, 0));

  // ================= күй және динамика =================
  const S = { t: 0, f: 0, x: 0, v: 0, lvl: 0, rec: false, phase: 'ready' };
  const pair = () => PAIRS[P.pair];
  const topH = () => (P.pair === 'none' ? 0 : (P.h2 / 100) * S.f);
  // тепе-теңдіктегі сол иіндегі деңгейдің ығысуы: x = h₁/2
  const xEq = () => (P.pair === 'none' ? 0 : uTubeH1(pair()[2], pair()[1], topH()) / 2);
  function restart() { S.t = 0; S.f = 0; S.x = 0; S.v = 0; S.lvl = 0; S.rec = false; S.phase = 'ready'; chL.set(0, []); chL.set(1, []); }
  lab.onStep((dt) => {
    if (S.phase === 'done') restart();
    S.phase = 'run';
    if (P.shape === 'u') {
      if (P.pair !== 'none') S.f = Math.min(1, S.f + dt / 2.5);
      // U-түтік тербелісі: x'' = −ω²(x − x_eq) − 2ζωx'
      const L = 2 * W0 + Math.PI * S_ARM + topH() * (pair()[1] / pair()[2]), w = uTubeOmega(L, G_EARTH);
      const n = Math.ceil(dt / 0.002), h = dt / n;
      for (let i = 0; i < n; i++) { const a = -w * w * (S.x - xEq()) - 2 * ZETA * w * S.v; S.v += a * h; S.x += S.v * h; }
      S.t += dt;
      const lv = levels(); chL.push(0, S.t, lv.L * 100); chL.push(1, S.t, lv.R * 100);
      if ((S.f >= 1 || P.pair === 'none') && S.t > 1 && Math.abs(S.x - xEq()) < 5e-4 && Math.abs(S.v) < 5e-3) {
        S.x = xEq(); S.v = 0; S.phase = 'done'; lab.pause();
        if (P.pair !== 'none') { const r = read(); meas.push([r.h2, r.h1]); chH.set(1, meas); }
      }
    } else {
      S.lvl = Math.min(1, S.lvl + dt / 3); S.t += dt;
      if (S.lvl >= 1) { S.phase = 'done'; lab.pause(); }
    }
  });
  const meas = [];
  function levels() { const yL = W0 + S.x, yi = W0 - S.x; return { L: yL, i: yi, R: yi + topH() }; }
  lab.onFrame(() => {
    if (P.shape !== 'u') { tagL.set(''); tagR.set(''); }
    if (P.shape !== 'forms') tagF.set('');
    if (P.shape !== 'teapot') tagT.set('');
    U.visible = P.shape === 'u'; F.visible = P.shape === 'forms'; T.visible = P.shape === 'teapot';
    if (P.shape === 'u') {
      const lv = levels();
      lBase.scale.y = lv.L; rBase.scale.y = Math.max(0.001, lv.i);
      rTop.visible = topH() > 0.0005; rTop.position.y = YB + lv.i; rTop.scale.y = Math.max(0.001, topH());
      const pouring = P.pair !== 'none' && S.phase === 'run' && S.f < 1;
      stream.visible = pouring; if (pouring) { stream.position.set(S_ARM, YB + HARM + 0.015, 0); stream.scale.y = YB + HARM + 0.015 - (YB + lv.R); }
      drop.visible = P.pair !== 'none';
      tagL.set(P.pair === 'none' || topH() < 0.002 ? '' : `h₁ = ${fmt((lv.L - lv.i) * 100, 1)} см`);
      tagR.set(topH() > 0.002 ? `h₂ = ${fmt(topH() * 100, 1)} см` : '');
      tagL.offset.set(-0.05, lv.L, 0); tagR.offset.set(0.05, lv.i + topH(), 0);
    } else if (P.shape === 'forms') {
      setFormsLevel(0.03 + 0.19 * S.lvl);
      tagF.set(S.lvl > 0 ? 'Деңгейлер бірдей' : '');
    } else {
      setTeaLevel(0.02 + 0.12 * S.lvl);
      tagT.set(S.lvl > 0 ? 'Шәйнек пен шүмектегі деңгей бірдей' : '');
    }
  });
  function materials() {
    const pr = pair(), base = pr[4] === 'merc' ? mercM : waterM;
    lBase.material = rBase.material = bendL.material = base;
    if (pr[3] !== null) { topM.color.setHex(pr[3]); topM.opacity = pr[4] === 'merc' ? 0.55 : 0.75; }
  }
  function theory() {
    const pr = pair();
    chH.set(0, P.pair === 'none' ? [] : [[0, 0], [18, (18 * pr[1]) / pr[2]]]);
  }
  function changed(key) {
    if (key === 'pair') { meas.length = 0; chH.set(1, []); }
    lab.pause(); restart(); materials(); theory();
  }
  function read() {
    if (P.shape !== 'u') {
      const h = P.shape === 'forms' ? 0.03 + 0.19 * S.lvl : 0.02 + 0.12 * S.lvl;
      return { h1: 0, h2: 0, rat: 1, lv: h * 100, st: 'Біртекті сұйық: барлық бос бет бір деңгейде' };
    }
    const lv = levels(), h2 = topH() * 100, h1 = (lv.L - lv.i) * 100;
    return {
      h1, h2, rat: h1 > 0.05 ? h2 / h1 : 1, lv: lv.L * 100,
      st: P.pair === 'none' ? 'Тек су: деңгейлер бірдей' : S.phase === 'done' ? `Тепе-теңдік: ρ₁/ρ₂ = ${fmt(pair()[2] / pair()[1], 2)}` : S.phase === 'run' ? 'Сұйық тербеліп тұр…' : '«Бастау» бас',
    };
  }
  lab.onReset(() => restart());
  lab.view('Сызғыш (жақын)', { target: new THREE.Vector3(0, YB + 0.16, 0), r: 0.5, th: 0, ph: 1.55 });
  restart(); materials(); theory();
}
