// Жазық конденсатор: C = ε₀εS/d. Оқшаулағыш тіректердегі екі дөңгелек пластина, ток көзі, кілт және электрометр
// (электростатикалық вольтметр). Кілт тұйық — U = const; кілт ажыратылған — пластиналардағы заряд q = const.
// Арақашықтық шын масштабпен (1–10 мм). Диэлектрик пластиналар арасын толық толтырады деп алынған; шеткі өріс ескерілмейді.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { flatCap } from '../physics.js';

export const meta = {
  title: 'Жазық конденсатордың электр сыйымдылығы',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.15, 0.0), r: 1.0, th: 0.35, ph: 1.2 },
  tip: 'Оң жақ пластинаны сүйреп жылжыт · кілтті ажыратып (q = const), пластиналарды алшақтатқанда электрометр көрсетуі қалай өзгеретінін бақыла',
};
const Y = TABLE_Y, HC = 0.2, UMAX = 1000; // HC — пластина центрінің биіктігі
const DIEL = { air: ['Ауа', 1, null], paper: ['Парафинделген қағаз', 2.2, 0xe8dcb0], glass: ['Шыны', 7, 0x9fd4c8], mica: ['Слюда', 6, 0xc9a96e] };

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'conn', label: 'Кілт (ток көзі)', value: 'on', options: [['on', 'Тұйық — U = const'], ['off', 'Ажыратылған — q = const']] },
    { type: 'range', key: 'U', label: 'Ток көзінің кернеуі U', min: 50, max: 500, step: 10, value: 300, unit: 'В', digits: 0, when: (p) => p.conn === 'on' },
    { type: 'range', key: 'q0', label: 'Пластинадағы заряд q', min: 1, max: 20, step: 1, value: 20, unit: 'нКл', digits: 0, when: (p) => p.conn === 'off' },
    { type: 'range', key: 'S', label: 'Пластина ауданы S', min: 100, max: 600, step: 20, value: 300, unit: 'см²', digits: 0 },
    { type: 'range', key: 'd', label: 'Арақашықтық d', min: 1, max: 10, step: 0.5, value: 4, unit: 'мм', digits: 1 },
    { type: 'select', key: 'diel', label: 'Пластиналар арасы', value: 'air', options: Object.keys(DIEL).map((k) => [k, `${DIEL[k][0]} (ε = ${fmt(DIEL[k][1], 1)})`]) },
  ], changed);
  const calc = () => flatCap({ S: P.S / 1e4, d: P.d / 1000, eps: DIEL[P.diel][1], U: P.U, q: P.q0 * 1e-9, conn: P.conn });
  lab.readouts([
    { key: 'C', label: 'Сыйымдылық C = ε₀εS/d', unit: 'пФ', digits: 1 },
    { key: 'q', label: 'Заряд q = CU', unit: 'нКл', digits: 2 },
    { key: 'U', label: 'Кернеу U = q/C', unit: 'В', digits: 0 },
    { key: 'E', label: 'Өріс кернеулігі E = U/d', unit: 'кВ/м', digits: 1 },
    { key: 'W', label: 'Өріс энергиясы W = CU²/2', unit: 'мкДж', digits: 2 },
  ], () => { const c = calc(); return { C: c.C * 1e12, q: c.q * 1e9, U: c.U, E: c.E / 1000, W: c.W * 1e6 }; });
  lab.charts();
  const ch1 = lab.chart({ title: 'Сыйымдылықтың арақашықтыққа тәуелділігі C(d)', x: { label: 'd, мм', min: 0, max: 10 }, y: { label: 'C, пФ', min: 0, minSpan: 50 }, series: [{ name: 'C = ε₀εS/d', color: '#1f6feb', width: 2 }, { name: 'Ауа (ε = 1)', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Қазіргі күй', color: '#d2382b', dots: true, width: 0 }] });
  const ch2 = lab.chart({ title: '', x: { label: 'd, мм', min: 0, max: 10 }, y: { label: '', min: 0, minSpan: 10 }, series: [{ name: '', color: '#d4531a', width: 2 }, { name: 'Қазіргі күй', color: '#d2382b', dots: true, width: 0 }] });
  lab.note('Ток көзіне қосулы конденсатордың кернеуі тұрақты: пластиналарды алшақтатқанда сыйымдылық кемиді де, заряд ток көзіне қайтады (q = CU кемиді). Ажыратылған конденсатордың заряды тұрақты: сыйымдылық кемігенде кернеу U = q/C артады, ал өріс энергиясы артады — ол пластиналарды тартылысқа қарсы алшақтатқан қолдың жұмысы есебінен.');

  // ---------- оптикалық орындық тәрізді бағыттауыш және пластиналар ----------
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.05), lab.MAT.metal('aluminum')); rail.position.set(0.02, Y + 0.01, 0); lab.add(rail);
  const scaleT = lab.MAT.drawTexture(1024, 64, (c, w, h) => { c.fillStyle = '#eef1f3'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; c.font = '600 22px "IBM Plex Mono", monospace'; c.textAlign = 'center'; for (let i = 0; i <= 200; i++) { const x = (i / 200) * w, L = i % 10 === 0 ? 30 : i % 5 === 0 ? 20 : 11; c.fillRect(x - 1, 0, 2, L); if (i % 20 === 0 && i > 0 && i < 200) c.fillText(String(i), x, 56); } });
  const scale = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.0125), new THREE.MeshStandardMaterial({ map: scaleT.tex, roughness: 0.6 })); scale.rotation.x = -Math.PI / 2; scale.position.set(0.1, Y + 0.0202, 0.018); lab.add(scale);
  const plateMat = lab.MAT.metal('aluminum');
  function mkPlate() {
    const g = new THREE.Group(); lab.add(g);
    const car = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.06), lab.MAT.painted(0x2f3a44, 0.5)); car.position.y = 0.03; g.add(car);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 16), lab.MAT.plastic(0x1a1a1a)); g.add(rod);
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.002, 64), plateMat); disk.rotation.z = Math.PI / 2; g.add(disk);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 64), plateMat); rim.rotation.y = Math.PI / 2; g.add(rim);
    const term = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 12), lab.MAT.metal('brass')); g.add(term);
    return { g, rod, disk, rim, term, car };
  }
  const PL = mkPlate(), PR = mkPlate();
  const slab = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, transparent: true, opacity: 0.75 })); lab.add(slab);
  // заряд белгілері (+ қызыл, − көк)
  const NQ = 160, dotG = new THREE.SphereGeometry(0.0011, 8, 6);
  const qPos = new THREE.InstancedMesh(dotG, new THREE.MeshBasicMaterial({ color: 0xe53935 }), NQ), qNeg = new THREE.InstancedMesh(dotG, new THREE.MeshBasicMaterial({ color: 0x1e63d6 }), NQ);
  [qPos, qNeg].forEach((m) => { m.userData.shadow = false; lab.add(m); });
  const grid = []; // бірлік дөңгелектегі біркелкі нүктелер (Фибоначчи)
  for (let i = 0; i < NQ; i++) { const r = Math.sqrt((i + 0.5) / NQ), a = i * 2.39996; grid.push([r * Math.cos(a), r * Math.sin(a)]); }
  const tagL = lab.tag(PL.g, '', new THREE.Vector3(0, 0.0, 0)), tagR = lab.tag(PR.g, '', new THREE.Vector3(0, 0.0, 0));
  const tagGap = lab.tag(slab, '', new THREE.Vector3(0, 0, 0));

  // ---------- электрометр ----------
  const em = new THREE.Group(); em.position.set(0.32, Y, -0.02); em.rotation.y = -0.35; lab.add(em);
  const emBase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.015, 32), lab.MAT.painted(0x2f3a44, 0.5)); emBase.position.y = 0.0075; em.add(emBase);
  const emStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 16), lab.MAT.metal('steel')); emStem.position.y = 0.04; em.add(emStem);
  const EC = 0.14; // корпус центрі
  const emBody = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.035, 48, 1, true), lab.MAT.metal('steel')); emBody.rotation.x = Math.PI / 2; emBody.position.y = EC; em.add(emBody);
  const emBack = new THREE.Mesh(new THREE.CircleGeometry(0.075, 48), new THREE.MeshStandardMaterial({ map: null, color: 0xffffff, roughness: 0.7 })); emBack.position.set(0, EC, -0.016); em.add(emBack);
  const dialT = lab.MAT.drawTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#f4f1e8'; c.fillRect(0, 0, w, h); const cx = w / 2, cy = h * 0.62, R = w * 0.4; c.strokeStyle = '#222'; c.fillStyle = '#222'; c.textAlign = 'center'; c.font = '600 26px "IBM Plex Mono", monospace';
    for (let v = 0; v <= UMAX; v += 50) { const a = ((v / UMAX) * 100 - 50) * (Math.PI / 180), L = v % 200 === 0 ? 30 : v % 100 === 0 ? 20 : 11; c.lineWidth = v % 100 === 0 ? 3 : 2; c.beginPath(); c.moveTo(cx + R * Math.sin(a), cy - R * Math.cos(a)); c.lineTo(cx + (R - L) * Math.sin(a), cy - (R - L) * Math.cos(a)); c.stroke(); if (v % 200 === 0) c.fillText(String(v), cx + (R - 52) * Math.sin(a), cy - (R - 52) * Math.cos(a) + 9); }
    c.font = '700 30px "IBM Plex Sans", sans-serif'; c.fillText('В', cx, cy + 70); c.font = '500 20px "IBM Plex Sans", sans-serif'; c.fillText('ЭЛЕКТРОМЕТР', cx, cy + 110);
  });
  emBack.material.map = dialT.tex; emBack.material.needsUpdate = true;
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.075, 48), lab.MAT.glass('low')); glass.position.set(0, EC, 0.0176); em.add(glass);
  const rimF = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.004, 8, 48), lab.MAT.metal('chrome')); rimF.position.set(0, EC, 0.0176); em.add(rimF);
  const pivotY = EC - 0.018; // шкала центрі (текстурадағы cy = 0,62h → UV v = 0,38)
  const needle = new THREE.Group(); needle.position.set(0, pivotY, -0.006); em.add(needle);
  const nd = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.054, 0.0012), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.3, roughness: 0.5 })); nd.position.y = 0.027; needle.add(nd);
  const rodV = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.09, 12), lab.MAT.metal('brass')); rodV.position.set(0, EC + 0.04, -0.004); em.add(rodV);
  const emTop = new THREE.Mesh(new THREE.SphereGeometry(0.008, 16, 12), lab.MAT.metal('brass')); emTop.position.set(0, EC + 0.088, -0.004); em.add(emTop);
  const emTag = lab.tag(em, '', new THREE.Vector3(0, 0.27, 0));

  // ---------- ток көзі және кілт ----------
  const src = new THREE.Group(); src.position.set(-0.36, Y, -0.04); src.rotation.y = 0.35; lab.add(src);
  const sbx = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.13), lab.MAT.painted(0x37474f, 0.5)); sbx.position.y = 0.05; src.add(sbx);
  const sdT = lab.MAT.drawTexture(512, 256, (c, w, h, U) => { c.fillStyle = '#10161a'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.fillStyle = '#7fe0a0'; c.font = '700 80px "IBM Plex Mono", monospace'; c.fillText(`${U ?? 300} В`, w / 2, 130); c.font = '500 30px "IBM Plex Sans", sans-serif'; c.fillStyle = '#9fb3bf'; c.fillText('ЖОҒАРЫ ВОЛЬТТЫ ТОК КӨЗІ', w / 2, 215); });
  const sd = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.065), new THREE.MeshBasicMaterial({ map: sdT.tex, toneMapped: false })); sd.position.set(0, 0.055, 0.0655); src.add(sd);
  const sT = [0, 1].map((i) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.014, 16), lab.MAT.plastic(i ? 0xb71c1c : 0x1d1f22)); t.position.set(i ? 0.05 : -0.05, 0.107, 0.03); src.add(t); return t; });
  const sw = new THREE.Group(); sw.position.set(-0.2, Y, 0.16); lab.add(sw);
  const swB = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.04), lab.MAT.wood({ tone: [120, 80, 50] })); swB.position.y = 0.006; sw.add(swB);
  const swP = [-0.035, 0.035].map((x) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.02, 0.012), lab.MAT.metal('copper')); p.position.set(x, 0.022, 0); sw.add(p); return p; });
  const lever = new THREE.Group(); lever.position.set(-0.035, 0.03, 0); sw.add(lever);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.004, 0.008), lab.MAT.metal('copper')); blade.position.x = 0.0375; lever.add(blade);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.025, 12), lab.MAT.plastic(0x1a1a1a)); handle.position.set(0.075, 0.012, 0); lever.add(handle);
  lab.tag(sw, 'Кілт', new THREE.Vector3(0, 0.07, 0));
  lab.tag(src, 'Ток көзі', new THREE.Vector3(0, 0.16, 0));
  const W = [I.wire({ color: 0xb71c1c }), I.wire({ color: 0xb71c1c }), I.wire({ color: 0x222222 }), I.wire({ color: 0xb71c1c }), I.wire({ color: 0x222222 })];
  W.forEach((w) => lab.add(w.group));
  const wp = (o) => o.getWorldPosition(new THREE.Vector3());

  let needleA = -50, gap = 0.004, drag0 = null;
  function layout() {
    const R = Math.sqrt(P.S / 1e4 / Math.PI), d = P.d / 1000, dv = DIEL[P.diel], c = calc();
    gap = d;
    for (const [pl, s] of [[PL, -1], [PR, 1]]) {
      const xf = s * (d / 2 + 0.001); // пластина қалыңдығы 2 мм, ішкі беті ±d/2-де pl.g.position.set(xf + s * 0.0, Y, 0);
      pl.disk.scale.set(R, 1, R); pl.disk.position.set(0, HC, 0);
      pl.rim.scale.set(R, R, R); pl.rim.position.set(0, HC, 0);
      const rodH = HC - R - 0.04; pl.rod.scale.y = Math.max(0.01, rodH); pl.rod.position.set(s * 0.001, 0.04 + rodH / 2, 0);
      pl.car.position.x = s * 0.02; pl.rod.position.x = s * 0.02;
      pl.term.position.set(s * 0.004, HC + R + 0.006, 0); pl.term.rotation.z = 0;
    }
    // тірек тұтқалары пластиналардан сыртқа қарай ығысқан, өзек пластинаның төменгі жиегіне дейін
    slab.visible = !!dv[2]; if (dv[2]) { slab.material.color.setHex(dv[2]); slab.scale.set(d, 2 * R * 1.08, 2 * R * 1.08); slab.position.set(0, Y + HC, 0); }
    if (!slab.visible) slab.position.set(0, Y + HC, 0);
    // заряд белгілері — саны беттік тығыздыққа пропорционал (σ = 100 нКл/м² ≈ 12 белгі)
    const n = Math.min(NQ, Math.round((c.sigma / 1e-6) * 120)), m = new THREE.Matrix4(), off = Math.min(0.0012, d * 0.3);
    for (let i = 0; i < NQ; i++) {
      const [u, v] = grid[i], on = i < n;
      m.makeTranslation(on ? -d / 2 + off : 0, on ? Y + HC + v * R * 0.92 : -10, on ? u * R * 0.92 : 0); qPos.setMatrixAt(i, m);
      m.makeTranslation(on ? d / 2 - off : 0, on ? Y + HC + v * R * 0.92 : -10, on ? u * R * 0.92 : 0); qNeg.setMatrixAt(i, m);
    }
    qPos.instanceMatrix.needsUpdate = true; qNeg.instanceMatrix.needsUpdate = true;
    tagL.offset.set(-0.07, HC + R + 0.03, 0); tagR.offset.set(0.07, HC + R + 0.03, 0);
    tagL.set(`+${fmt(c.q * 1e9, 1)} нКл`); tagR.set(`−${fmt(c.q * 1e9, 1)} нКл`);
    tagGap.offset.set(0, -R - 0.03, 0.0); tagGap.set(`d = ${fmt(P.d, 1)} мм · ${dv[0]}`);
    // кілт
    lever.rotation.z = P.conn === 'on' ? 0 : 1.0;
    sdT.redraw(P.U);
    // сымдар
    lab.scene.updateMatrixWorld(true);
    const tl = wp(PL.term), tr = wp(PR.term);
    W[0].set(wp(sT[1]), wp(swP[0]).add(new THREE.Vector3(0, 0.01, 0)), Y);
    W[1].set(wp(swP[1]).add(new THREE.Vector3(0, 0.01, 0)), tl, Y);
    W[2].set(wp(sT[0]), tr, Y);
    W[3].set(tl.clone(), wp(emTop), Y);
    W[4].set(tr.clone(), em.localToWorld(new THREE.Vector3(0, 0.01, 0.05)), Y);
    // графиктер
    const eps = dv[1], S = P.S / 1e4, th = [], air = [], th2 = [];
    const q0 = P.q0 * 1e-9;
    for (let i = 1; i <= 60; i++) {
      const dd = 0.5 + (i / 60) * 9.5, C = (8.8541878e-12 * eps * S) / (dd / 1000);
      th.push([dd, C * 1e12]); air.push([dd, (C / eps) * 1e12]);
      th2.push([dd, P.conn === 'on' ? C * P.U * 1e9 : q0 / C]);
    }
    ch1.set(0, th); ch1.set(1, eps > 1 ? air : []); ch1.set(2, [[P.d, c.C * 1e12]]);
    ch2.set(0, th2); ch2.set(1, [[P.d, P.conn === 'on' ? c.q * 1e9 : c.U]]);
  }
  function modeCharts() {
    ch2.config(P.conn === 'on'
      ? { title: 'U = const: заряд q(d) = CU', y: { label: 'q, нКл', min: 0, minSpan: 10 }, names: ['q = ε₀εSU/d', 'Қазіргі күй'] }
      : { title: 'q = const: кернеу U(d) = q/C', y: { label: 'U, В', min: 0, minSpan: 100 }, names: ['U = qd/(ε₀εS)', 'Қазіргі күй'] });
  }
  let lastConn = null;
  function changed(key) {
    if (P.conn !== lastConn) {
      // кілтті ажыратқанда пластиналарда сол сәттегі заряд қалады
      if (lastConn === 'on' && P.conn === 'off') { const q = Math.max(1, Math.min(20, Math.round(flatCap({ S: P.S / 1e4, d: P.d / 1000, eps: DIEL[P.diel][1], U: P.U }).q * 1e9))); lab.setP('q0', q); }
      lastConn = P.conn; modeCharts();
    }
    layout();
  }
  lab.onFrame((dt) => {
    const U = calc().U, tgt = Math.min(1.04, U / UMAX) * 100 - 50; needleA += (tgt - needleA) * Math.min(1, dt * 6);
    needle.rotation.z = -needleA * (Math.PI / 180);
    emTag.set(U > UMAX ? `Электрометр: ${fmt(U, 0)} В — шкаладан асты` : `Электрометр: ${fmt(U, 0)} В`);
  });
  // оң пластинаны сүйреу (микрометрлік берілісі: 3 см жылжу = 1 см арақашықтық)
  lab.draggable(PR.disk, {
    normal: new THREE.Vector3(0, 0, 1),
    onStart() { drag0 = null; },
    onDrag(p) { if (!drag0) drag0 = [p.x, P.d]; const d = Math.round(Math.min(10, Math.max(1, drag0[1] + ((p.x - drag0[0]) * 1000) / 3)) * 2) / 2; if (d !== P.d) { lab.setP('d', d); changed('d'); } },
  });
  lab.view('Пластиналар', { target: new THREE.Vector3(0, Y + HC, 0), r: 0.45, th: 0.5, ph: 1.35 });
  lab.view('Электрометр', { target: new THREE.Vector3(0.32, Y + 0.14, -0.02), r: 0.4, th: -0.35, ph: 1.5 });
  changed();
}
