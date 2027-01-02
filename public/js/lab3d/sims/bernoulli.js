// Бернулли теңдеуі. 1) Вентури құбыры: тұрақты деңгейлі бактан су көлденең мөлдір құбырмен ағады; кең, тар және шығыс бөліктеріндегі
// үш манометрлік түтікте су бағандарының биіктігі статикалық қысымды көрсетеді. S₁v₁ = S₂v₂, Δp = ρ(v₂² − v₁²)/2, Δh = Δp/(ρg).
// Кіріс түтігіндегі баған биіктігі 42 см деп алынған; үйкеліс шығыны ескерілмейді (шығыс түтігі кіріспен тең).
// 2) Ұшақ қанаты аэродинамикалық құбырда: жұқа профиль теориясы C_L = 2πα (ағын үзілмейтін кіші бұрыштар), F = C_L ρv²S/2.
// Түтін сызықтары сапалық көрсетілім (қанаттың үстінде жиі — жылдамдық үлкен, қысым аз).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH, venturi, thinWingLift } from '../physics.js';

export const meta = {
  title: 'Бернулли теңдеуі',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.22, 0.0), r: 1.2, th: 0.0, ph: 1.32 },
  tip: '«Бастау» — ағын (баяулатылған) · жылдамдықты және қималар қатынасын өзгертіп, манометрлердегі деңгейлерді бақыла',
};
const Y = TABLE_Y, RHO = 1000, H1 = 0.42, AY = Y + 0.1, R1 = 0.022, TL = 0.9, TUBE_H = 0.5;
const XS = [-0.3, 0, 0.3]; // манометрлердің орны: кіріс, тар бөлік, шығыс

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Тәжірибе', value: 'venturi', options: [['venturi', 'Вентури құбыры'], ['wing', 'Ұшақ қанаты (аэродинамикалық құбыр)']] },
    { type: 'range', key: 'v1', label: 'Кең бөліктегі жылдамдық v₁', min: 0.2, max: 1.2, step: 0.1, value: 0.6, unit: 'м/с', digits: 1, when: (p) => p.mode === 'venturi' },
    { type: 'range', key: 'ratio', label: 'Қималардың қатынасы S₁/S₂', min: 1, max: 4, step: 0.5, value: 2.5, digits: 1, when: (p) => p.mode === 'venturi' },
    { type: 'range', key: 'v', label: 'Ауа ағынының жылдамдығы v', min: 2, max: 20, step: 1, value: 12, unit: 'м/с', digits: 0, when: (p) => p.mode === 'wing' },
    { type: 'range', key: 'alpha', label: 'Шабуыл бұрышы α', min: 0, max: 12, step: 1, value: 6, unit: '°', digits: 0, when: (p) => p.mode === 'wing' },
  ], changed);
  lab.readouts([
    { key: 'a', label: '' }, { key: 'b', label: '' }, { key: 'c', label: '' }, { key: 'd', label: '' }, { key: 'e', label: '' },
  ], read);
  lab.charts();
  const ch1 = lab.chart({ title: 'Манометрлердегі деңгейлер (құбыр бойымен)', x: { label: 'x, см', min: -45, max: 45 }, y: { label: 'h, см', min: 0, max: 50 }, series: [{ name: 'h(x) — теория', color: '#1f6feb' }, { name: 'Манометрлер', color: '#111', dots: true }] });
  const ch2 = lab.chart({ title: 'Деңгейлер айырымының жылдамдыққа тәуелділігі Δh(v₁)', x: { label: 'v₁, м/с', min: 0, max: 1.2 }, y: { label: 'Δh, см', min: 0, minSpan: 10 }, series: [{ name: 'Δh = v₁²((S₁/S₂)² − 1)/(2g)', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Қазір', color: '#d4531a', dots: true }] });
  lab.note('Құбыр тарылған жерде су жылдамырақ ағады (үзіліссіздік теңдеуі), ал оның статикалық қысымы азаяды — манометрдегі баған төмендейді. Қанаттың үстіңгі бетінде ағын жылдамырақ, сондықтан қысым аз: астынан үстіне бағытталған көтергіш күш пайда болады.');

  // ============ Вентури құбыры ============
  const ven = new THREE.Group(); lab.add(ven);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(TL + 0.1, 0.012, 0.12), lab.MAT.wood({ tone: [160, 116, 74] })); stand.position.set(0, Y + 0.006, 0); ven.add(stand);
  for (const x of [-0.38, 0.38]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.03, AY - Y - R1, 0.03), lab.MAT.painted(0x3a4249, 0.6)); p.position.set(x, Y + (AY - Y - R1) / 2, 0); ven.add(p); }
  // артқы тақта + шкала (см)
  const board = lab.MAT.drawTexture(1024, 700, (c, w, h) => {
    c.fillStyle = '#f3f1e9'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1a14'; c.textAlign = 'left';
    const ppc = (h - 40) / 52; // пиксель/см, 0 — құбыр осі
    for (let cm = 0; cm <= 50; cm++) { const yy = h - 20 - (cm + 2) * ppc, big = cm % 5 === 0; c.fillRect(0, yy - 1, big ? 60 : 30, big ? 3 : 1.5); c.fillRect(w - (big ? 60 : 30), yy - 1, big ? 60 : 30, big ? 3 : 1.5); if (big) { c.font = '600 28px "IBM Plex Mono", monospace'; c.fillText(String(cm), 66, yy + 10); } }
  });
  const bm = new THREE.Mesh(new THREE.PlaneGeometry(TL, 0.52 + 0.04), new THREE.MeshStandardMaterial({ map: board.tex, roughness: 0.7 })); bm.position.set(0, AY - 0.02 + 0.28 - 0.02 + 0.0, -0.045); ven.add(bm);
  // құбыр: радиусы x бойымен өзгереді (кіріс → конфузор → тар бөлік → диффузор → шығыс)
  let tubeMesh = null, waterMesh = null;
  const r = (x) => { const r2 = R1 / Math.sqrt(P.ratio); const ax = Math.abs(x); if (ax < 0.05) return r2; if (ax < 0.2) { const u = (ax - 0.05) / 0.15, s = u * u * (3 - 2 * u); return r2 + (R1 - r2) * s; } return R1; };
  function buildTube() {
    for (const m of [tubeMesh, waterMesh]) if (m) ven.remove(m);
    const pts = []; for (let i = 0; i <= 120; i++) { const x = -TL / 2 + (TL * i) / 120; pts.push(new THREE.Vector2(r(x) + 0.0025, x)); }
    const g = new THREE.LatheGeometry(pts, 40); g.rotateZ(-Math.PI / 2);
    tubeMesh = new THREE.Mesh(g, lab.MAT.glass('low')); tubeMesh.position.set(0, AY, 0); tubeMesh.renderOrder = 2; ven.add(tubeMesh);
    const wp = pts.map((p) => new THREE.Vector2(p.x - 0.003, p.y)); const gw = new THREE.LatheGeometry(wp, 40); gw.rotateZ(-Math.PI / 2);
    waterMesh = new THREE.Mesh(gw, lab.MAT.liquid('low', { color: 0x7fb9e6, opacity: 0.5 })); waterMesh.position.set(0, AY, 0); waterMesh.renderOrder = 1; ven.add(waterMesh);
  }
  // манометрлік түтіктер
  const manos = XS.map((x) => {
    const g = new THREE.Group(); g.position.set(x, AY, 0); ven.add(g);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, TUBE_H, 20, 1, true), lab.MAT.glass('low')); gl.position.y = TUBE_H / 2; gl.renderOrder = 2; g.add(gl);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 1, 16), lab.MAT.liquid('low', { color: 0x2f7fd6, opacity: 0.8 })); col.renderOrder = 1; g.add(col);
    const tag = lab.tag(g, '', new THREE.Vector3(0.03, 0.05, 0));
    return { g, col, tag };
  });
  // бак пен шелек
  const tank = I.beaker('low', { r: 0.07, h: 0.34, vmax: 5000, step: 250, big: 1000, midStep: 500 }); tank.group.children[0].renderOrder = 2; tank.group.position.set(-0.6, Y, 0); ven.add(tank.group);
  tank.setLiquid(lab.MAT.liquid('low', { color: 0x7fb9e6, opacity: 0.5 })); tank.setLevel(0.3);
  const bucket = I.beaker('low', { r: 0.07, h: 0.16, vmax: 2000, step: 250, big: 1000, midStep: 500 }); bucket.group.children[0].renderOrder = 2; bucket.group.position.set(0.62, Y, 0.0); ven.add(bucket.group);
  bucket.setLiquid(lab.MAT.liquid('low', { color: 0x7fb9e6, opacity: 0.5 }));
  const pipeIn = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 16), lab.MAT.plastic(0x607d8b)); pipeIn.rotation.z = Math.PI / 2; pipeIn.position.set(-0.52, AY, 0); ven.add(pipeIn);
  const pipeOut = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 16), lab.MAT.plastic(0x607d8b)); pipeOut.position.set(0.55, AY - 0.0, 0); pipeOut.rotation.z = -0.9; ven.add(pipeOut);
  // ағын көрсеткіш бөлшектер (бояу тамшылары)
  const tracers = []; const trM = new THREE.MeshBasicMaterial({ color: 0xd4531a });
  for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 8, 6), trM); m.userData.shadow = false; ven.add(m); tracers.push({ m, x: -TL / 2 + Math.random() * TL, a: Math.random() * Math.PI * 2, k: Math.sqrt(Math.random()) * 0.75 }); }

  // ============ аэродинамикалық құбыр мен қанат ============
  const tun = new THREE.Group(); lab.add(tun);
  const TLEN = 0.8, TW = 0.22, TH = 0.26, TY = Y + 0.05 + TH / 2;
  const box = new THREE.Mesh(new THREE.BoxGeometry(TLEN, TH, TW), lab.MAT.glass('low')); box.position.set(0, TY, 0); box.renderOrder = 2; tun.add(box);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(TLEN + 0.02, 0.05, TW + 0.04), lab.MAT.painted(0x37474f, 0.5)); frame.position.set(0, Y + 0.025, 0); tun.add(frame);
  const fanBox = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 40, 1, true), lab.MAT.painted(0x455a64, 0.5)); fanBox.rotation.z = Math.PI / 2; fanBox.position.set(-TLEN / 2 - 0.04, TY, 0); tun.add(fanBox);
  const fan = new THREE.Group(); fan.position.set(-TLEN / 2 - 0.03, TY, 0); tun.add(fan);
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.12, 0.03), lab.MAT.metal('aluminum')); b.position.y = 0.065; const h = new THREE.Group(); h.rotation.x = (i / 5) * Math.PI * 2; b.rotation.y = 0.5; h.add(b); fan.add(h); }
  // қанат профилі (NACA 2412-ге ұқсас пішін), тіректе; тірек электрондық динамометрге бекітілген
  const CH = 0.16, SPAN = TW - 0.02;
  const prof = new THREE.Shape();
  const yt = (x) => 0.12 / 0.2 * CH * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4);
  const yc = (x) => (x < 0.4 ? (0.02 / 0.16) * (0.8 * x - x * x) : (0.02 / 0.36) * (0.2 + 0.8 * x - x * x)) * CH;
  const N = 40, up = [], lo = [];
  for (let i = 0; i <= N; i++) { const x = (1 - Math.cos((Math.PI * i) / N)) / 2; up.push([x * CH, yc(x) + yt(x)]); lo.push([x * CH, yc(x) - yt(x)]); }
  prof.moveTo(up[0][0], up[0][1]); up.forEach(([x, y]) => prof.lineTo(x, y)); lo.reverse().forEach(([x, y]) => prof.lineTo(x, y));
  const wgeo = new THREE.ExtrudeGeometry(prof, { depth: SPAN, bevelEnabled: false }); wgeo.translate(-CH * 0.25, 0, -SPAN / 2);
  const wing = new THREE.Mesh(wgeo, lab.MAT.painted(0xe8a33a, 0.35)); const wingG = new THREE.Group(); wingG.position.set(0.0, TY, 0); wingG.add(wing); tun.add(wingG);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, TY - Y - 0.05, 12), lab.MAT.metal('chrome')); rod.position.set(0, (TY + Y + 0.05) / 2, TW / 2 + 0.03); tun.add(rod);
  const rodArm = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 12), lab.MAT.metal('chrome')); rodArm.rotation.x = Math.PI / 2; rodArm.position.set(0, TY, TW / 2 + 0.005); tun.add(rodArm);
  const dyn = I.multimeter({ unit: 'Н', color: 0x2e9e4f }); dyn.group.position.set(0.2, Y, TW / 2 + 0.1); dyn.group.rotation.y = -0.3; tun.add(dyn.group);
  const dynTag = lab.tag(dyn.group, 'Көтергіш күш датчигі', new THREE.Vector3(0, 0.1, 0));
  const liftArrow = I.arrow({ color: 0x2e9e4f, radius: 0.004 }); tun.add(liftArrow.group);
  // түтін сызықтары
  const smokeM = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  const smoke = []; for (let i = 0; i < 9; i++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(120 * 3), 3)); const l = new THREE.Line(g, smokeM); tun.add(l); smoke.push(l); }
  const puffs = []; const puffM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
  for (let i = 0; i < 9 * 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 8, 6), puffM); m.userData.shadow = false; tun.add(m); puffs.push({ m, line: i % 9, u: Math.random() }); }
  // ағын сызығы (сапалық модель): қанаттың маңында сызықтар профильді айналып өтеді, үстінде жиілейді
  function streamY(y0, x) {
    const a = (P.alpha * Math.PI) / 180, d = y0, xx = (x + CH * 0.25) / CH; // d > 0 — үстінде
    const near = Math.exp(-Math.abs(d) / 0.05) * Math.exp(-(((xx - 0.35) / 0.55) ** 2));
    const bump = d >= 0 ? 0.022 + 0.18 * a : -0.004 + 0.08 * a;
    return TY + d + near * bump * (d >= 0 ? 1 : 0.6) - 0.5 * a * Math.max(0, x - 0.1) * Math.exp(-Math.abs(d) / 0.08);
  }
  const speedAt = (y0, x) => { const xx = (x + CH * 0.25) / CH, near = Math.exp(-Math.abs(y0) / 0.05) * Math.exp(-(((xx - 0.35) / 0.5) ** 2)), a = (P.alpha * Math.PI) / 180; return 1 + near * (y0 >= 0 ? 0.25 + 2.2 * a : -(0.05 + 1.2 * a)); };
  const Y0S = [-0.1, -0.07, -0.045, -0.025, 0.02, 0.035, 0.055, 0.08, 0.105];
  function drawSmoke() {
    smoke.forEach((l, i) => { const arr = l.geometry.attributes.position.array; for (let k = 0; k < 120; k++) { const x = -TLEN / 2 + (TLEN * k) / 119; arr[k * 3] = x; arr[k * 3 + 1] = streamY(Y0S[i], x); arr[k * 3 + 2] = -0.02 + 0.005 * (i % 3); } l.geometry.attributes.position.needsUpdate = true; });
  }

  // ---------- күй ----------
  const calcV = () => venturi({ v1: P.v1, ratio: P.ratio, rho: RHO });
  const lift = () => thinWingLift({ v: P.v, alpha: (P.alpha * Math.PI) / 180, S: CH * SPAN });
  function heights() { const c = calcV(), h2 = H1 - c.dh; return [H1, Math.max(0, h2), H1, h2 < 0]; }
  lab.onStep((dt) => {
    if (P.mode === 'venturi') {
      const slow = 1 / 6;
      for (const t of tracers) { const rr = r(t.x), v = P.v1 * (R1 / rr) ** 2; t.x += v * dt * slow; if (t.x > TL / 2) t.x = -TL / 2; }
      const lv = Math.min(0.15, bucket.level + dt * 0.001 * P.v1); bucket.setLevel(lv);
    } else {
      fan.rotation.x += dt * P.v * 3;
      for (const p of puffs) { const x = -TLEN / 2 + p.u * TLEN; p.u += (dt * P.v * 0.04 * speedAt(Y0S[p.line], x)) / TLEN * 4; if (p.u > 1) p.u -= 1; }
    }
  });
  lab.onFrame(() => {
    if (P.mode === 'venturi') {
      for (const t of tracers) { const rr = r(t.x) * t.k; t.m.position.set(t.x, AY + rr * Math.sin(t.a), rr * Math.cos(t.a)); }
    } else {
      for (const p of puffs) { const x = -TLEN / 2 + p.u * TLEN; p.m.position.set(x, streamY(Y0S[p.line], x), -0.02 + 0.005 * (p.line % 3)); }
    }
  });
  function update() {
    const isV = P.mode === 'venturi'; ven.visible = isV; tun.visible = !isV;
    manos.forEach((m) => (m.tag.hidden = !isV)); dynTag.hidden = isV;
    if (isV) {
      buildTube();
      const [h1, h2, h3, air] = heights();
      [h1, h2, h3].forEach((h, i) => { const m = manos[i]; const hh = Math.max(0.001, h + r(XS[i])); m.col.scale.y = hh; m.col.position.y = hh / 2 - r(XS[i]); m.tag.set(`h${['₁', '₂', '₃'][i]} = ${fmt(h * 100, 1)} см${i === 1 && air ? ' (ауа сорылады!)' : ''}`); });
      const c = calcV(), a = [];
      for (let x = -0.45; x <= 0.45; x += 0.005) { const v = P.v1 * (R1 / r(x)) ** 2; a.push([x * 100, Math.max(0, (H1 - (RHO * (v * v - P.v1 * P.v1)) / 2 / (RHO * G_EARTH)) * 100)]); }
      ch1.set(0, a); ch1.set(1, XS.map((x, i) => [x * 100, [h1, h2, h3][i] * 100]));
      const b = []; for (let v = 0; v <= 1.2001; v += 0.02) b.push([v, venturi({ v1: v, ratio: P.ratio }).dh * 100]); ch2.set(0, b); ch2.set(1, [[P.v1, c.dh * 100]]);
    } else {
      wingG.rotation.z = -(P.alpha * Math.PI) / 180; // ағын −x жақтан келеді: алдыңғы жиегі жоғары көтеріледі
      drawSmoke();
      const F = lift(); dyn.show(fmt(F, 2));
      liftArrow.set(new THREE.Vector3(0, TY + 0.03, 0), new THREE.Vector3(0, 1, 0), Math.min(0.12, 0.015 * F + 0.005));
      const a = [], b = []; for (let v = 0; v <= 20; v += 0.5) a.push([v, thinWingLift({ v, alpha: (P.alpha * Math.PI) / 180, S: CH * SPAN })]);
      for (let al = 0; al <= 12; al += 0.5) b.push([al, thinWingLift({ v: P.v, alpha: (al * Math.PI) / 180, S: CH * SPAN })]);
      ch1.set(0, a); ch1.set(1, [[P.v, F]]); ch2.set(0, b); ch2.set(1, [[P.alpha, F]]);
    }
  }
  function changed(key) {
    if (key === 'mode') modeCharts();
    update();
  }
  function modeCharts() {
    const isV = P.mode === 'venturi';
    ch1.config({ title: isV ? 'Манометрлердегі деңгейлер (құбыр бойымен)' : 'Көтергіш күштің жылдамдыққа тәуелділігі F(v)', x: isV ? { label: 'x, см', min: -45, max: 45 } : { label: 'v, м/с', min: 0, max: 20 }, y: isV ? { label: 'h, см', min: 0, max: 50 } : { label: 'F, Н', min: 0, minSpan: 1 }, names: isV ? ['h(x) — теория', 'Манометрлер'] : ['F = πα ρv²S', 'Қазір'] });
    ch2.config({ title: isV ? 'Деңгейлер айырымының жылдамдыққа тәуелділігі Δh(v₁)' : 'Көтергіш күштің шабуыл бұрышына тәуелділігі F(α)', x: isV ? { label: 'v₁, м/с', min: 0, max: 1.2 } : { label: 'α, °', min: 0, max: 12 }, y: isV ? { label: 'Δh, см', min: 0, minSpan: 10 } : { label: 'F, Н', min: 0, minSpan: 1 }, names: isV ? ['Δh = v₁²((S₁/S₂)² − 1)/(2g)', 'Қазір'] : ['F ∝ α (ағын үзілмесе)', 'Қазір'] });
  }
  function read() {
    if (P.mode === 'venturi') {
      const c = calcV(), [, h2, , air] = heights();
      return { a: ['Тар бөліктегі жылдамдық v₂ = v₁S₁/S₂', `${fmt(c.v2, 2)} м/с`], b: ['Қысымдар айырымы Δp = ρ(v₂² − v₁²)/2', `${fmt(c.dp, 0)} Па`], c: ['Манометрлердегі деңгейлер айырымы Δh = Δp/(ρg)', `${fmt(c.dh * 100, 1)} см`], d: ['Тар бөліктегі баған h₂', air ? '0 — қысым атмосферадан аз, ауа сорылады' : `${fmt(h2 * 100, 1)} см`], e: ['Көлемдік шығын Q = S₁v₁', `${fmt(Math.PI * (R1 - 0.0005) ** 2 * P.v1 * 1e6 / 1000, 2)} л/с`] };
    }
    const F = lift(), dp = F / (CH * SPAN);
    return { a: ['Көтергіш күш F = C_L ρv²S/2', `${fmt(F, 2)} Н`], b: ['Көтергіш күш коэффициенті C_L = 2πα', fmt((2 * Math.PI * P.alpha * Math.PI) / 180, 3)], c: ['Қанаттың астымен үстінің қысым айырымы Δp = F/S', `${fmt(dp, 0)} Па`], d: ['Қанат ауданы S (хорда × ұзындық)', `${fmt(CH * 100, 0)} × ${fmt(SPAN * 100, 0)} см`], e: ['Ескерту', P.alpha > 10 ? 'α > 10° — нақты қанатта ағын үзіле бастайды' : 'кіші бұрыш, теория қолданылады'] };
  }
  lab.view('Манометрлер', { target: new THREE.Vector3(0, AY + 0.22, 0), r: 0.75, th: 0.0, ph: 1.5 });
  lab.view('Қанат', { target: new THREE.Vector3(0, Y + 0.18, 0), r: 0.6, th: 0.0, ph: 1.45 });
  modeCharts(); update();
}
