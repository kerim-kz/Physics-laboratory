// Призмадағы жарықтың дисперсиясы. n(λ) = A + B/λ² (Коши формуласы). Ақ жарық спектрге жіктеледі.
// Сәуле бас қимада (көлденең жазықтықта) векторлық Снеллиус заңымен жүргізіледі; призманың жағына шағылу (Френель) есепке алынбайды.
// Айналмалы үстелдің осі призманың бірінші жағының ортасында — сәуле әрдайым сол нүктеге түседі.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { cauchy, prismDev, prismMinDev } from '../physics.js';

export const meta = {
  title: 'Призмадағы жарықтың дисперсиясы',
  view: { target: new THREE.Vector3(0.12, TABLE_Y + 0.03, -0.12), r: 0.95, th: 0.0, ph: 0.72 },
  tip: 'Призманы үстелімен бірге бұра (сүйре) — түсу бұрышы өзгереді · ең кіші ауытқу бұрышын тап',
};
// [атауы, A, B (мкм²)] — 2D нұсқамен бірдей
const MAT = { crown: ['Крон шыны', 1.5046, 0.0042], flint: ['Флинт шыны', 1.62, 0.0105], water: ['Су (қуыс шыны призмада)', 1.324, 0.0031], diamond: ['Алмас', 2.38, 0.0128] };
const Y = TABLE_Y, TT = 0.014, PH = 0.045, BY = Y + TT + PH / 2, LF = 0.075, DS = 0.4; // үстел қалыңдығы, призма биіктігі, сәуле биіктігі, жақ ұзындығы, экранға дейін
const LAMS = Array.from({ length: 13 }, (_, i) => 400 + i * 25);
const d2r = Math.PI / 180;
function rgb(nm) {
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = -(nm - 440) / 40; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = -(nm - 645) / 65; } else r = 1;
  const f = nm < 420 ? 0.3 + (0.7 * (nm - 380)) / 40 : nm > 680 ? 0.3 + (0.7 * (720 - nm)) / 40 : 1;
  return [r * f, g * f, b * f];
}
const hex = (c) => new THREE.Color(c[0], c[1], c[2]);

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'light', label: 'Жарық', value: 'white', options: [['white', 'Ақ жарық (спектр)'], ['mono', 'Түсті сүзгі (бір толқын ұзындығы)']] },
    { type: 'range', key: 'lam', label: 'Толқын ұзындығы λ', min: 400, max: 700, step: 10, value: 600, unit: 'нм', digits: 0, when: (p) => p.light === 'mono' },
    { type: 'select', key: 'mat', label: 'Призма заты', value: 'crown', options: Object.entries(MAT).map(([k, v]) => [k, v[0]]) },
    { type: 'range', key: 'apex', label: 'Сындыру бұрышы A', min: 30, max: 70, step: 1, value: 60, unit: '°', digits: 0 },
    { type: 'range', key: 'inc', label: 'Түсу бұрышы i', min: 5, max: 85, step: 1, value: 50, unit: '°', digits: 0 },
  ], changed);
  lab.readouts([
    { key: 'nr', label: 'n (қызыл, 700 нм)', digits: 4 },
    { key: 'nv', label: 'n (күлгін, 400 нм)', digits: 4 },
    { key: 'dr', label: 'Қызыл сәуленің ауытқуы δ', unit: '°', digits: 2 },
    { key: 'dv', label: 'Күлгін сәуленің ауытқуы δ', unit: '°', digits: 2 },
    { key: 'disp', label: 'Спектрдің бұрыштық ені', unit: '°', digits: 2 },
    { key: 'dmin', label: 'δ_min (сары, 589 нм) — теория', unit: '°', digits: 2 },
    { key: 'msg', label: 'Ескерту' },
  ], read);
  lab.charts();
  const chD = lab.chart({ title: 'Ауытқу бұрышының түсу бұрышына тәуелділігі δ(i)', x: { label: 'i, °', min: 0, max: 90 }, y: { label: 'δ, °', minSpan: 20, auto: true }, series: [{ name: 'Қызыл 700 нм', color: '#d62828', width: 1.5 }, { name: 'Күлгін 400 нм', color: '#7b2cbf', width: 1.5 }, { name: 'Қазір', color: '#111', dots: true }] });
  const chN = lab.chart({ title: 'Сыну көрсеткішінің толқын ұзындығына тәуелділігі n(λ)', x: { label: 'λ, нм', min: 380, max: 720 }, y: { label: 'n', minSpan: 0.02, auto: true }, series: [{ name: 'n(λ) = A + B/λ²', color: '#1f6feb' }, { name: 'Қазір', color: '#111', dots: true }] });
  lab.note('Күлгін сәуленің сыну көрсеткіші қызылдікінен үлкен, сондықтан ол көбірек ауытқиды. Призманы бұрағанда ауытқу бұрышы алдымен азаяды, сосын артады — ең кіші ауытқу сәуле призманың ішінде табанына параллель жүргенде болады: n = sin((A + δ_min)/2)/sin(A/2).');

  // ---------- жарық көзі (саңылаулы шам) ----------
  const src = new THREE.Group(); src.position.set(-0.36, Y, 0); lab.add(src);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.07), lab.MAT.painted(0x263238, 0.5)); hb.position.set(-0.05, BY - Y, 0); src.add(hb);
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, BY - Y - 0.035, 0.05), lab.MAT.painted(0x37474f)); leg.position.set(-0.05, (BY - Y - 0.035) / 2, 0); src.add(leg);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.08, 24), lab.MAT.painted(0x263238)); tube.rotation.z = Math.PI / 2; tube.position.set(0.04, BY - Y, 0); src.add(tube);
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.036, 0.036), lab.MAT.metal('steel')); slit.position.set(0.081, BY - Y, 0); src.add(slit);
  const glowM = new THREE.MeshBasicMaterial({ color: 0xffffff }); const gl = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.02, 0.0015), glowM); gl.position.set(0.0815, BY - Y, 0); src.add(gl);
  const filt = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.55 })); filt.position.set(0.09, BY - Y, 0); src.add(filt);
  const vents = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.004, 0.072), lab.MAT.painted(0x1d2226)); vents.position.set(-0.05, BY - Y + 0.036, 0); src.add(vents);

  // ---------- айналмалы үстел (шкаласы бар) + призма ----------
  const turn = new THREE.Group(); turn.position.set(0, Y, 0); lab.add(turn);
  const scale = lab.MAT.drawTexture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#e9e6dc'; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 2 * Math.PI); c.fill(); c.fillStyle = '#1b1a14'; c.strokeStyle = '#1b1a14';
    for (let a = 0; a < 360; a += 2) { const big = a % 10 === 0, r0 = w / 2 - (big ? 44 : 24); const t = a * d2r; c.lineWidth = big ? 4 : 2; c.beginPath(); c.moveTo(w / 2 + r0 * Math.cos(t), h / 2 + r0 * Math.sin(t)); c.lineTo(w / 2 + (w / 2 - 4) * Math.cos(t), h / 2 + (w / 2 - 4) * Math.sin(t)); c.stroke(); if (a % 30 === 0) { c.font = '600 36px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(a), w / 2 + (w / 2 - 80) * Math.cos(t), h / 2 + (w / 2 - 80) * Math.sin(t)); } }
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, TT, 64), [lab.MAT.metal('aluminum'), new THREE.MeshStandardMaterial({ map: scale.tex, roughness: 0.7 }), lab.MAT.metal('aluminum')]); disc.position.y = TT / 2; turn.add(disc);
  const fixedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.004, 32), lab.MAT.painted(0x2f3a44)); fixedBase.position.set(0, Y + 0.002, 0); lab.add(fixedBase);
  const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.02, 12), lab.MAT.painted(0xd32f2f)); pointer.rotation.z = Math.PI / 2; pointer.position.set(-0.112, Y + TT, 0); lab.add(pointer);
  let prism = null;
  const prismGroup = new THREE.Group(); turn.add(prismGroup);
  function buildPrism() {
    if (prism) { prismGroup.remove(prism); prism.geometry.dispose(); }
    // жергілікті координаттар (x, z): бірінші жақтың ортасы — координат басы, жақ бойымен z, сыртқы нормаль −x
    const A = P.apex * d2r, apex = [0, LF / 2], bl = [0, -LF / 2], br = [apex[0] + LF * Math.sin(A), apex[1] - LF * Math.cos(A)];
    const sh = new THREE.Shape(); sh.moveTo(apex[0], -apex[1]); sh.lineTo(bl[0], -bl[1]); sh.lineTo(br[0], -br[1]); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: PH, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
    const gm = lab.MAT.glass('low'); gm.opacity = 0.32; gm.color = new THREE.Color(P.mat === 'water' ? 0xd7eef5 : P.mat === 'diamond' ? 0xf4f8ff : 0xe6f2f0);
    prism = new THREE.Mesh(geo, gm); prism.position.y = TT; prism.renderOrder = 2; prism.userData.shadow = false; prismGroup.add(prism);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x9fb4bb, transparent: true, opacity: 0.7 })); edges.position.y = TT; prism.add(edges); edges.position.y = 0;
    prismGroup.userData.tri = { apex, bl, br };
  }
  // ---------- экран ----------
  const scr = new THREE.Group(); lab.add(scr);
  const SW = 0.14, SH = 0.08;
  const stex = lab.MAT.drawTexture(1024, 512, (c, w, h, hits = []) => {
    c.fillStyle = '#d9d6cc'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'lighter';
    for (const [u, col, I0] of hits) { const x = (u / SW + 0.5) * w; if (x < -40 || x > w + 40) continue; const gr = c.createLinearGradient(x - 12, 0, x + 12, 0); const cs = `rgba(${Math.round(col[0] * 255)},${Math.round(col[1] * 255)},${Math.round(col[2] * 255)},`; gr.addColorStop(0, cs + '0)'); gr.addColorStop(0.5, cs + Math.min(1, 1.4 * I0) + ')'); gr.addColorStop(1, cs + '0)'); c.fillStyle = gr; c.fillRect(x - 12, h * 0.3, 24, h * 0.4); }
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = '#8a857a'; c.lineWidth = 2; for (let i = 0; i <= 14; i++) { const x = (i / 14) * w; c.beginPath(); c.moveTo(x, h - 30); c.lineTo(x, h - (i % 5 === 0 ? 60 : 44)); c.stroke(); }
    c.fillStyle = '#5a564c'; c.font = '600 26px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.fillText('1 см', w / 14 / 2 + 4, h - 70);
  });
  const sface = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshStandardMaterial({ map: stex.tex, emissive: 0xffffff, emissiveMap: stex.tex, emissiveIntensity: 0.6, roughness: 0.9 })); scr.add(sface);
  const sback = new THREE.Mesh(new THREE.BoxGeometry(SW + 0.01, SH + 0.01, 0.005), lab.MAT.painted(0x2f3a44)); sback.position.z = -0.004; scr.add(sback);
  const spost = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, BY - Y - SH / 2, 12), lab.MAT.metal('chrome')); spost.position.set(0, -(BY - Y) / 2 - SH / 4, -0.004); scr.add(spost);
  const sfoot = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.008, 24), lab.MAT.painted(0x2f3a44)); sfoot.position.set(0, -(BY - Y) + 0.004, -0.004); scr.add(sfoot);

  // ---------- сәулелер ----------
  const inBeam = I.beam({ color: 0xffffff, radius: 0.0013 }); lab.add(inBeam.group);
  const rays = LAMS.map((nm) => { const c = hex(rgb(nm)); const a = I.beam({ color: c, radius: 0.0009 }), b = I.beam({ color: c, radius: 0.0009 }), r = I.beam({ color: c, radius: 0.0009 }); lab.add(a.group, b.group, r.group); return { nm, a, b, r }; });
  const monoRay = (() => { const a = I.beam({ color: 0xff0000, radius: 0.0012 }), b = I.beam({ color: 0xff0000, radius: 0.0012 }), r = I.beam({ color: 0xff0000, radius: 0.0012 }); lab.add(a.group, b.group, r.group); return { a, b, r }; })();

  // ---------- сәулені жүргізу (x, z жазықтығында, әлем координаттары) ----------
  const nOf = (nm) => cauchy(MAT[P.mat][1], MAT[P.mat][2], nm);
  function worldTri() {
    const { apex, bl, br } = prismGroup.userData.tri, ang = turn.rotation.y, c = Math.cos(ang), s = Math.sin(ang);
    // жергілікті (x, z) → әлем: y осі бойымен бұру
    const w = ([x, z]) => [x * c + z * s, -x * s + z * c];
    return { A: w(apex), B: w(bl), C: w(br) };
  }
  function refract(d, nrm, n1, n2) {
    const cosi = -(d[0] * nrm[0] + d[1] * nrm[1]), eta = n1 / n2, k = 1 - eta * eta * (1 - cosi * cosi);
    if (k < 0) return null;
    const c = eta * cosi - Math.sqrt(k); return [eta * d[0] + c * nrm[0], eta * d[1] + c * nrm[1]];
  }
  function hit(p, d, a, b) {
    const ex = b[0] - a[0], ey = b[1] - a[1], den = d[0] * ey - d[1] * ex;
    if (Math.abs(den) < 1e-12) return null;
    const t = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / den, s = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / den;
    return t > 1e-7 && s >= -1e-9 && s <= 1 + 1e-9 ? { t, p: [p[0] + d[0] * t, p[1] + d[1] * t] } : null;
  }
  const outN = (a, b, inside) => { let n = [b[1] - a[1], -(b[0] - a[0])]; const l = Math.hypot(n[0], n[1]); n = [n[0] / l, n[1] / l]; const m = [(a[0] + b[0]) / 2 - inside[0], (a[1] + b[1]) / 2 - inside[1]]; return n[0] * m[0] + n[1] * m[1] < 0 ? [-n[0], -n[1]] : n; };
  function trace(nm) {
    const T = worldTri(), cen = [(T.A[0] + T.B[0] + T.C[0]) / 3, (T.A[1] + T.B[1] + T.C[1]) / 3], n = nOf(nm);
    const faces = [[T.A, T.B], [T.A, T.C], [T.B, T.C]];
    let p = [0, 0], d = [1, 0];
    const d1 = refract(d, outN(T.A, T.B, cen), 1, n); if (!d1) return null;
    const pts = [p]; d = d1; let face = 0, tir = false;
    for (let k = 0; k < 4; k++) {
      let best = null;
      faces.forEach((f, j) => { if (j === face) return; const h = hit(p, d, f[0], f[1]); if (h && (!best || h.t < best.t)) best = { ...h, j }; });
      if (!best) return null;
      p = best.p; pts.push(p); face = best.j;
      const N = outN(faces[face][0], faces[face][1], cen), o = refract(d, [-N[0], -N[1]], n, 1);
      if (o) return { pts, out: o, tir };
      tir = true; const dn = d[0] * N[0] + d[1] * N[1]; d = [d[0] - 2 * dn * N[0], d[1] - 2 * dn * N[1]];
    }
    return { pts, out: null, tir: true };
  }
  const v3 = ([x, z]) => new THREE.Vector3(x, BY, z);
  const S = { res: {} };
  function update() {
    // түсу бұрышы i: бірінші жақтың сыртқы нормалі (жергілікті −x) мен сәулеге қарсы бағыт (−x) арасындағы бұрыш
    turn.rotation.y = P.inc * d2r;
    inBeam.set(new THREE.Vector3(-0.27, BY, 0), new THREE.Vector3(0, BY, 0), 1);
    const mid = trace(560), hits = [];
    // экран: орташа (560 нм) шыққан сәулеге перпендикуляр, шығу нүктесінен DS қашықтықта
    let sc = null;
    if (mid && mid.out) { const e = mid.pts[mid.pts.length - 1], o = mid.out; sc = { c: [e[0] + o[0] * DS, e[1] + o[1] * DS], n: o, t: [-o[1], o[0]] }; S.sn = o; scr.visible = true; scr.position.set(sc.c[0], BY, sc.c[1]); scr.lookAt(new THREE.Vector3(e[0], BY, e[1])); }
    else scr.visible = false;
    const draw = (R, nm, I0 = 1) => {
      const r = trace(nm); if (!r) { R.a.set(v3([0, 0]), v3([0, 0]), 0); R.b.set(v3([0, 0]), v3([0, 0]), 0); R.r.set(v3([0, 0]), v3([0, 0]), 0); return null; }
      const last = r.pts[r.pts.length - 1];
      R.a.set(v3(r.pts[0]), v3(r.pts[1]), I0); R.b.set(v3(r.pts[1]), v3(r.pts[Math.min(2, r.pts.length - 1)]), r.pts.length > 2 ? I0 : 0);
      if (r.out) {
        let L = 0.6;
        if (sc) { const den = r.out[0] * sc.n[0] + r.out[1] * sc.n[1]; if (den > 1e-3) { L = ((sc.c[0] - last[0]) * sc.n[0] + (sc.c[1] - last[1]) * sc.n[1]) / den; const q = [last[0] + r.out[0] * L, last[1] + r.out[1] * L]; const u = (q[0] - sc.c[0]) * sc.t[0] + (q[1] - sc.c[1]) * sc.t[1]; hits.push([u, rgb(nm), I0]); } }
        R.r.set(v3(last), v3([last[0] + r.out[0] * L, last[1] + r.out[1] * L]), I0);
      } else R.r.set(v3(last), v3(last), 0);
      return r;
    };
    const mono = P.light === 'mono';
    filt.visible = mono; if (mono) { const c = rgb(P.lam); filt.material.color.setRGB(c[0], c[1], c[2]); inBeam.group.children.forEach((m) => m.material.color.setRGB(c[0], c[1], c[2])); glowM.color.setRGB(1, 1, 1); }
    else inBeam.group.children.forEach((m) => m.material.color.setRGB(1, 1, 1));
    rays.forEach((R) => { if (mono) { R.a.set(v3([0, 0]), v3([0, 0]), 0); R.b.set(v3([0, 0]), v3([0, 0]), 0); R.r.set(v3([0, 0]), v3([0, 0]), 0); } else draw(R, R.nm, 0.55); });
    if (mono) { const c = rgb(P.lam); [monoRay.a, monoRay.b, monoRay.r].forEach((b) => b.group.children.forEach((m) => m.material.color.setRGB(c[0], c[1], c[2]))); S.tr = draw(monoRay, P.lam, 1); }
    else { [monoRay.a, monoRay.b, monoRay.r].forEach((b) => b.set(v3([0, 0]), v3([0, 0]), 0)); S.tr = mid; }
    stex.redraw(hits);
    charts();
  }
  function charts() {
    const A = P.apex * d2r, nr = nOf(700), nv = nOf(400), a = [], b = [];
    for (let i = 1; i <= 89.5; i += 0.5) { const r = prismDev({ n: nr, A, i: i * d2r }), v = prismDev({ n: nv, A, i: i * d2r }); if (!r.tir) a.push([i, r.dev / d2r]); if (!v.tir) b.push([i, v.dev / d2r]); }
    chD.set(0, a); chD.set(1, b);
    const nm = P.light === 'mono' ? P.lam : 700, cur = prismDev({ n: nOf(nm), A, i: P.inc * d2r });
    chD.set(2, cur.tir ? [] : [[P.inc, cur.dev / d2r]]);
    const nl = []; for (let l = 380; l <= 720; l += 5) nl.push([l, nOf(l)]); chN.set(0, nl); chN.set(1, P.light === 'mono' ? [[P.lam, nOf(P.lam)]] : [[400, nOf(400)], [700, nOf(700)]]);
  }
  // үстелді сүйреп бұру
  lab.draggable(disc, {
    normal: new THREE.Vector3(0, 1, 0),
    onStart(p) { this.a0 = Math.atan2(-p.z, p.x); this.i0 = P.inc; },
    onDrag(p) { const a = Math.atan2(-p.z, p.x), v = Math.round(Math.min(85, Math.max(5, this.i0 + (a - this.a0) / d2r))); if (v !== P.inc) { lab.setP('inc', v); P.inc = v; update(); } },
  });
  lab.draggable(prismGroup, { normal: new THREE.Vector3(0, 1, 0), onStart(p) { this.a0 = Math.atan2(-p.z, p.x); this.i0 = P.inc; }, onDrag(p) { const a = Math.atan2(-p.z, p.x), v = Math.round(Math.min(85, Math.max(5, this.i0 + (a - this.a0) / d2r))); if (v !== P.inc) { lab.setP('inc', v); P.inc = v; update(); } } });
  function changed(key) { if (key === 'apex' || key === 'mat') buildPrism(); update(); }
  function read() {
    const A = P.apex * d2r, r = prismDev({ n: nOf(700), A, i: P.inc * d2r }), v = prismDev({ n: nOf(400), A, i: P.inc * d2r });
    const tir = r.tir || v.tir;
    return {
      nr: nOf(700), nv: nOf(400), dr: r.tir ? null : r.dev / d2r, dv: v.tir ? null : v.dev / d2r, disp: tir ? null : (v.dev - r.dev) / d2r,
      dmin: prismMinDev(nOf(589), A) / d2r,
      msg: tir ? 'Екінші жақта толық ішкі шағылу — сәуле шықпайды' : Math.abs(r.r2 - r.r1) < 0.03 ? 'Ең кіші ауытқуға жақын' : '—',
    };
  }
  // камера экранның алдына (призма жағына) шығады: бағыт = −(шыққан сәуленің бағыты)
  lab.view('Экран', { target: () => scr.position.clone(), r: 0.3, get th() { return S.sn ? Math.atan2(-S.sn[0], -S.sn[1]) + 0.7 : 0; }, ph: 1.05 });
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0.05, Y, -0.1), r: 0.9, th: 0, ph: 0.05 });
  buildPrism(); update();
}
