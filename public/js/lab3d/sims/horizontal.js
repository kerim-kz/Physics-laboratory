// Горизонталь лақтыру: үстел шетіндегі атқыш допты горизонталь v₀ жылдамдықпен атады, сол мезетте екінші доп еркін түседі.
// x = v₀t, y = h − gt²/2; ұшу уақыты t = √(2h/g) — v₀-ге тәуелсіз, сондықтан екі доп еденге бір мезгілде түседі.
// Нақты зертхана шамалары (h ≈ 0,8…1,2 м); «баяу қозғалыс» тек көрсетуді баяулатады, t оқуы — нақты уақыт.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH, horizThrow } from '../physics.js';

export const meta = {
  title: 'Горизонталь лақтырылған дененің қозғалысы',
  view: { target: new THREE.Vector3(1.35, 0.55, 0), r: 2.3, th: 0.05, ph: 1.42 },
  tip: 'Екі доп бір мезгілде еденге түсе ме? · стробоскоп іздерінің горизонталь және вертикаль аралықтарын салыстыр',
};
const XE = 0.9, DT_S = 0.05;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'v0', label: 'Бастапқы горизонталь жылдамдық v₀', min: 0, max: 3, step: 0.1, value: 2, unit: 'м/с', digits: 1 },
    { type: 'range', key: 'st', label: 'Атқыш тұғырының биіктігі (үстелден)', min: 0.04, max: 0.44, step: 0.04, value: 0.24, unit: 'м', digits: 2 },
    { type: 'check', key: 'twin', label: 'Екінші доп сол мезетте еркін түседі', value: true },
    { type: 'check', key: 'vec', label: 'Жылдамдық векторы және құраушылары', value: true },
    { type: 'check', key: 'strobe', label: `Стробоскоп іздері (әр ${fmt(DT_S, 2)} с) және проекциялар`, value: true },
    { type: 'check', key: 'slow', label: 'Баяу қозғалыс (×0,2)', value: true },
  ], (k) => { if (k === 'v0' || k === 'st') { lab.pause(); init(); } });
  const S = { t: 0, done: false };
  const h = () => TABLE_Y + P.st + 0.03; // доптың центрі еденнен
  const fl = () => horizThrow(P.v0, h(), 0);
  lab.readouts([
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 3 },
    { key: 'x', label: 'x = v₀t', unit: 'м', digits: 3 },
    { key: 'y', label: 'Биіктік y = h − gt²/2', unit: 'м', digits: 3 },
    { key: 'v', label: 'Жылдамдық v = √(v₀² + (gt)²)', unit: 'м/с', digits: 2 },
    { key: 'tf', label: 'Ұшу уақыты √(2h/g)', unit: 'с', digits: 3 },
    { key: 'L', label: 'Ұшу қашықтығы v₀√(2h/g)', unit: 'м', digits: 3 },
  ], () => { const q = horizThrow(P.v0, h(), S.t); return { t: S.t, x: q.x, y: q.y, v: q.v, tf: q.tf, L: q.L }; });
  lab.charts();
  const ch = lab.chart({ title: 'Координаталардың уақытқа тәуелділігі', x: { label: 't, с', min: 0, minSpan: 0.5 }, y: { label: 'м', min: 0, minSpan: 1.2 }, series: [{ name: 'x(t) = v₀t (бірқалыпты)', color: '#2f7fd1', width: 2 }, { name: 'y(t) = h − gt²/2 (бірқалыпты үдемелі)', color: '#d2382b', width: 2 }, { name: 'еркін түскен доп y(t)', color: '#e0a800', dash: [4, 4], width: 1.5 }] });
  lab.note('Горизонталь лақтырылған дене екі қозғалысқа қатысады: горизонталь бойымен — бірқалыпты (vₓ = v₀ өзгермейді, стробоскоп іздерінің x аралықтары тең), тік бойымен — еркін түсу (аралықтар 1 : 3 : 5 : … қатынасында өседі). Тік қозғалыс горизонталь жылдамдыққа тәуелсіз, сондықтан атылған доп пен еркін түскен доп еденге бір мезгілде түседі.');

  // ---------- қондырғы ----------
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1, 0.08), lab.MAT.wood({ tone: [150, 110, 70] })); lab.add(stand);
  const lnch = new THREE.Group(); lab.add(lnch);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.12, 24, 1, true), lab.MAT.painted(0x2f3a44, 0.5)); barrel.rotation.z = Math.PI / 2; barrel.material = barrel.material.clone(); barrel.material.side = THREE.DoubleSide; barrel.position.set(-0.06, 0, 0); lnch.add(barrel);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.004, 0.05), lab.MAT.metal('aluminum')); shelf.position.set(0.03, -0.015, -0.05); lnch.add(shelf);
  lab.tag(barrel, 'Серіппелі атқыш', new THREE.Vector3(-0.02, 0.05, 0));
  const ballA = new THREE.Mesh(new THREE.SphereGeometry(0.012, 24, 16), lab.MAT.painted(0xd2382b, 0.35)), ballB = new THREE.Mesh(new THREE.SphereGeometry(0.012, 24, 16), lab.MAT.painted(0xe0a800, 0.35)); lab.add(ballA, ballB);
  const rul = I.ruler({ length: 1.0, width: 0.04, vertical: true }); rul.group.position.set(XE + 0.02, 0, -0.35); lab.add(rul.group);
  const rul2 = I.ruler({ length: 1.0, width: 0.04, vertical: true }); rul2.group.position.set(XE + 0.02, 1.0, -0.35); lab.add(rul2.group);
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.05), new THREE.MeshStandardMaterial({ map: lab.MAT.drawTexture(2048, 64, (c, w, hh) => { c.fillStyle = '#f3eccf'; c.fillRect(0, 0, w, hh); c.fillStyle = '#222'; c.font = '600 26px monospace'; c.textAlign = 'center'; for (let i = 0; i <= 160; i++) { const x = (i / 160) * w; c.fillRect(x - 1, 0, 2, i % 10 ? (i % 5 ? 14 : 22) : 32); if (i % 10 === 0 && i < 160) c.fillText(String(i / 100).replace('.', ','), x + 18, 54); } }).tex, roughness: 0.8 })); tape.rotation.x = -Math.PI / 2; tape.position.set(XE + 0.8, 0.002, 0.06); lab.add(tape);
  lab.tag(tape, 'Еденге жабыстырылған өлшеу таспасы, м', new THREE.Vector3(0.3, 0.02, 0.08));
  const land = new THREE.Mesh(new THREE.RingGeometry(0.012, 0.02, 24), new THREE.MeshBasicMaterial({ color: 0xd2382b })); land.rotation.x = -Math.PI / 2; lab.add(land); const landT = lab.tag(land, '', new THREE.Vector3(0, 0.05, 0));
  // стробоскоп іздері
  const NG = 40, ghostA = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 14, 10), new THREE.MeshStandardMaterial({ color: 0xd2382b, transparent: true, opacity: 0.35 }), NG), ghostB = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 14, 10), new THREE.MeshStandardMaterial({ color: 0xe0a800, transparent: true, opacity: 0.35 }), NG);
  const projX = new THREE.InstancedMesh(new THREE.BoxGeometry(0.004, 0.002, 0.03), new THREE.MeshBasicMaterial({ color: 0x2f7fd1 }), NG), projY = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.004, 0.004), new THREE.MeshBasicMaterial({ color: 0xd2382b }), NG);
  [ghostA, ghostB, projX, projY].forEach((m) => { m.frustumCulled = false; m.count = 0; lab.add(m); });
  const trail = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0xd2382b, dashSize: 0.02, gapSize: 0.015 })); trail.frustumCulled = false; lab.add(trail);
  const aV = I.arrow({ color: 0x1d7a45, radius: 0.004 }), aX = I.arrow({ color: 0x2f7fd1, radius: 0.003 }), aY = I.arrow({ color: 0xd2382b, radius: 0.003 }); [aV, aX, aY].forEach((a) => lab.add(a.group));
  const vT = lab.tag(aV.group, '', new THREE.Vector3());
  const dm = new THREE.Object3D();
  function init() { S.t = 0; S.done = false; ch.clear(); }
  lab.onStep((dt) => {
    if (S.done) init();
    const q = fl(); S.t = Math.min(q.tf, S.t + dt * (P.slow ? 0.2 : 1));
    const r = horizThrow(P.v0, h(), S.t); ch.push(0, S.t, r.x); ch.push(1, S.t, r.y); ch.push(2, S.t, r.y);
    if (S.t >= q.tf) { S.done = true; lab.pause(); }
  });
  lab.onFrame(() => {
    const H0 = h(), q = horizThrow(P.v0, H0, S.t), x0 = XE - 0.012;
    stand.scale.y = P.st; stand.position.set(XE - 0.06, TABLE_Y + P.st / 2, 0); lnch.position.set(x0, H0, 0);
    ballA.position.set(x0 + q.x, Math.max(0.012, q.y), 0);
    ballB.visible = P.twin; ballB.position.set(x0 + 0.03, Math.max(0.012, q.y), -0.05);
    // стробоскоп
    const n = Math.min(NG, Math.floor(S.t / DT_S + 1e-9) + 1), on = P.strobe;
    for (let i = 0; i < n; i++) { const r = horizThrow(P.v0, H0, i * DT_S); dm.position.set(x0 + r.x, r.y, 0); dm.scale.setScalar(1); dm.updateMatrix(); ghostA.setMatrixAt(i, dm.matrix); dm.position.set(x0 + 0.03, r.y, -0.05); dm.updateMatrix(); ghostB.setMatrixAt(i, dm.matrix); dm.position.set(x0 + r.x, 0.004, 0.06); dm.updateMatrix(); projX.setMatrixAt(i, dm.matrix); dm.position.set(XE + 0.02, r.y, -0.31); dm.updateMatrix(); projY.setMatrixAt(i, dm.matrix); }
    ghostA.count = on ? n : 0; ghostB.count = on && P.twin ? n : 0; projX.count = projY.count = on ? n : 0;
    [ghostA, ghostB, projX, projY].forEach((m) => (m.instanceMatrix.needsUpdate = true));
    const pts = []; for (let i = 0; i <= 40; i++) { const r = horizThrow(P.v0, H0, (q.tf * i) / 40); pts.push(new THREE.Vector3(x0 + r.x, r.y, 0)); } trail.geometry.setFromPoints(pts); trail.computeLineDistances(); trail.visible = S.t === 0 || S.done;
    const L = q.L; land.position.set(x0 + L, 0.003, 0); land.visible = S.done || S.t === 0; landT.hidden = !land.visible; landT.set(`L = ${fmt(L, 2)} м`);
    const vis = P.vec && S.t > 0 && !S.done; [aV, aX, aY].forEach((a) => (a.group.visible = vis)); vT.hidden = !vis;
    if (vis) { const vy = -G_EARTH * S.t, k = 0.08; aV.set(ballA.position, new THREE.Vector3(P.v0, vy, 0), k); aX.set(ballA.position, new THREE.Vector3(P.v0, 0, 0), k); aY.set(ballA.position, new THREE.Vector3(0, vy, 0), k); vT.set(`v = ${fmt(q.v, 2)} м/с`); vT.offset.set(P.v0 * k + 0.02, vy * k, 0); }
  });
  lab.onReset(init);
  lab.view('Атқыш (жақын)', { target: new THREE.Vector3(XE, TABLE_Y + 0.25, 0), r: 0.7, th: 0.2, ph: 1.35 });
  lab.view('Қону нүктесі', { target: () => new THREE.Vector3(XE + fl().L, 0.1, 0), r: 0.8, th: 0.3, ph: 1.1 });
  init();
}
