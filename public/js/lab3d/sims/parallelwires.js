// Параллель токтардың өзара әрекеттесуі (Ампер тәжірибесі): екі тік алюминий фольга жолағы, L = 0,4 м. Бір бағыттағы токтар тартылады,
// қарама-қарсы — тебіледі; F/l = μ₀I₁I₂/(2πd) (physics.js: parallelForce). Жолақтардың иілуі көрнекілік үшін үлкейтілген.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { parallelForce } from '../physics.js';

const Y = TABLE_Y, L = 0.4, Y0 = Y + 0.08, NS = 24, W = 0.022;
export const meta = {
  title: 'Параллель токтардың өзара әрекеттесуі',
  view: { target: new THREE.Vector3(0, Y + 0.28, 0), r: 0.9, th: 0.7, ph: 1.3 },
  tip: 'Токтардың бағытын өзгерт: жолақтар тартыла ма, әлде тебіле ме? · магнит өрісінің сызықтары ортадағы әйнек тақтада',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'I1', label: 'Ток I₁', min: 0, max: 50, step: 5, value: 30, unit: 'А', digits: 0 },
    { type: 'range', key: 'I2', label: 'Ток I₂', min: 0, max: 50, step: 5, value: 30, unit: 'А', digits: 0 },
    { type: 'select', key: 'dir', label: 'Токтардың бағыты', value: 'same', options: [['same', 'Бір бағытта'], ['opp', 'Қарама-қарсы']] },
    { type: 'range', key: 'd', label: 'Арақашықтық d', min: 1, max: 10, step: 0.5, value: 3, unit: 'см', digits: 1 },
  ], () => update());
  const q = () => parallelForce(P.I1, P.I2, P.d / 100);
  lab.readouts([
    { key: 'B', label: 'I₁ тогының I₂ орнындағы өрісі B = μ₀I₁/(2πd)', unit: 'мТл', digits: 3 },
    { key: 'Fl', label: '1 м-ге әсер ететін күш F/l', unit: 'мН/м', digits: 2 },
    { key: 'F', label: 'Жолаққа (L = 0,4 м) әсер ететін күш F', unit: 'мН', digits: 2 },
    { key: 'kind', label: 'Әрекеттесу' },
  ], () => { const c = q(); return { B: c.B * 1e3, Fl: c.Fl * 1e3, F: c.Fl * L * 1e3, kind: P.I1 * P.I2 === 0 ? 'жоқ' : P.dir === 'same' ? 'тартылады' : 'тебіледі' }; });
  lab.charts();
  const ch = lab.chart({ title: 'Күштің арақашықтыққа тәуелділігі F/l(d)', x: { label: 'd, см', min: 0, max: 10 }, y: { label: 'F/l, мН/м', min: 0, minSpan: 1 }, series: [{ name: 'μ₀I₁I₂/(2πd)', color: '#8a94a0', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  lab.note('Әр ток өз айналасында концентрлі шеңберлер түріндегі магнит өрісін тудырады: B = μ₀I/(2πr). Екінші өткізгіш осы өрісте тұр, оған Ампер күші F = BIl әсер етеді. Сол қол ережесі бойынша бір бағыттағы токтар тартылады, қарама-қарсы токтар тебіледі. Күш токтардың көбейтіндісіне тура, арақашықтыққа кері пропорционал. 1 А-дің бұрынғы анықтамасы осы әрекеттесуге негізделген: 1 м қашықтықтағы екі ток 1 м ұзындыққа 2·10⁻⁷ Н күшпен әсер етсе, әрқайсысы 1 А.');

  // ---------- қондырғы: жақтау, фольга жолақтар ----------
  const frameM = lab.MAT.painted(0x3a4249, 0.5);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.16), lab.MAT.wood({ tone: [150, 110, 70] })); base.position.set(0, Y + 0.015, 0); lab.add(base);
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, L + 0.12, 12), lab.MAT.metal('steel')); p.position.set(sx * 0.15, Y + 0.03 + (L + 0.12) / 2, -0.05); lab.add(p); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.03), frameM); top.position.set(0, Y0 + L + 0.02, -0.04); lab.add(top);
  const bot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.03), frameM); bot.position.set(0, Y0 - 0.02, -0.04); lab.add(bot);
  const foil = new THREE.MeshStandardMaterial({ color: 0xe3e7ea, metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide });
  const strips = [0, 1].map(() => {
    const g = new THREE.PlaneGeometry(W, L, 1, NS); const m = new THREE.Mesh(g, foil); m.rotation.y = Math.PI / 2; lab.add(m);
    const base0 = Float32Array.from(g.attributes.position.array); return { m, g, base0, bend: 0, tgt: 0 };
  });
  const clamps = [];
  for (const s of strips) for (const y of [Y0, Y0 + L]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.016, 0.03), lab.MAT.metal('brass')); lab.add(c); clamps.push([c, s, y]); }
  // ток көзі мен сымдар
  const ps = I.powerSupply(); ps.group.position.set(-0.42, Y, 0.05); ps.group.rotation.y = 0.35; lab.add(ps.group); ps.setU(6);
  lab.tag(ps.group, 'Ток көзі (үлкен ток)', new THREE.Vector3(0, 0.16, 0));
  const wires = [0xb71c1c, 0x1b1b1b, 0xb71c1c, 0x1b1b1b].map((c) => { const w = I.wire({ color: c, radius: 0.0022 }); lab.add(w.group); return w; });
  // ток тасушылар (сары нүктелер) және күш бағыттамалары
  const NQ = 8, qm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.003, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd400 }), 2 * NQ); qm.frustumCulled = false; lab.add(qm);
  const arrF = [0, 1].map(() => { const a = I.arrow({ color: 0xd2382b, radius: 0.003 }); lab.add(a.group); return a; });
  const arrI = [0, 1].map(() => { const a = I.arrow({ color: 0xffb300, radius: 0.0025 }); lab.add(a.group); return a; });
  const tI = [0, 1].map((i) => lab.tag(new THREE.Object3D(), '', new THREE.Vector3()));
  const tF = lab.tag(new THREE.Object3D(), '', new THREE.Vector3());
  // ортадағы әйнек тақта: магнит өрісінің сызықтары (A = I₁·ln r₁ + I₂·ln r₂ изосызықтары)
  const PW = 0.28, PD = 0.2, TW = 384, TH = 274;
  let fieldPts = null;
  const fT = lab.MAT.drawTexture(TW, TH, (c, w, h) => { if (fieldPts) paintField(c, w, h); });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(PW, 0.004, PD), new THREE.MeshStandardMaterial({ color: 0xffffff, map: fT.tex, transparent: true, opacity: 0.92, roughness: 0.2 })); plate.position.set(0, Y0 + 0.1, 0); lab.add(plate);
  lab.tag(plate, 'Өріс сызықтары (жоғарыдан)', new THREE.Vector3(0.12, 0.02, 0.1));
  function paintField(c, w, h) {
    const { x1, x2, I1, I2s } = fieldPts, img = c.createImageData(w, h), D = img.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = (i / w - 0.5) * PW, z = (j / h - 0.5) * PD, r1 = Math.hypot(x - x1, z) + 0.002, r2 = Math.hypot(x - x2, z) + 0.002;
      const A = I1 * Math.log(r1) + I2s * Math.log(r2), k = (A * 4 / Math.max(1, Math.abs(I1), Math.abs(I2s))) % 1, band = Math.abs(((k + 1) % 1) - 0.5) < 0.06;
      const o = (j * w + i) * 4; D[o] = band ? 40 : 236; D[o + 1] = band ? 52 : 240; D[o + 2] = band ? 64 : 236; D[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    [[x1, I1, 1], [x2, I2s, 1]].forEach(([x, Ii]) => { if (!Ii) return; const px = (x / PW + 0.5) * w, py = h / 2; c.fillStyle = '#c8ccd0'; c.fillRect(px - 4, py - 10, 8, 20); c.fillStyle = Ii > 0 ? '#d2382b' : '#1f5fd1'; c.font = '700 20px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(Ii > 0 ? '⊙' : '⊗', px, py - 24); });
  }
  let S = { t: 0 };
  const xs = () => [-P.d / 200, P.d / 200];
  function shape(s, x, b) { const pos = s.g.attributes.position, a = s.base0; for (let i = 0; i < pos.count; i++) { const yy = a[i * 3 + 1], u = yy / L + 0.5; pos.setXYZ(i, a[i * 3], yy, a[i * 3 + 2] - b * 4 * u * (1 - u)); } pos.needsUpdate = true; s.g.computeVertexNormals(); s.m.position.set(x, Y0 + L / 2, 0); }
  // жолақ rotation.y = π/2 болғандықтан жергілікті z → әлемдік −x: b > 0 болса жолақ +x жаққа иіледі
  function update() {
    const [x1, x2] = xs(), c = q(), sg = P.dir === 'same' ? 1 : -1, F = c.Fl;
    const vis = Math.min(sg > 0 ? 0.42 * (x2 - x1) / 2 : 0.025, F * 2.5); // көрнекі иілу (үлкейтілген)
    strips[0].tgt = P.I1 && P.I2 ? sg * vis : 0; strips[1].tgt = P.I1 && P.I2 ? -sg * vis : 0;
    fieldPts = { x1, x2, I1: P.I1, I2s: sg * P.I2 }; fT.redraw();
    const th = []; for (let d = 0.8; d <= 10; d += 0.1) th.push([d, parallelForce(P.I1, P.I2, d / 100).Fl * 1e3]);
    ch.set(0, th); ch.set(1, [[P.d, F * 1e3]]);
    tF.set(P.I1 * P.I2 === 0 ? 'ток жоқ — күш жоқ' : sg > 0 ? `тартылады: F/l = ${fmt(F * 1e3, 2)} мН/м` : `тебіледі: F/l = ${fmt(F * 1e3, 2)} мН/м`);
    tF.offset.set(0, Y0 + L + 0.07, 0);
    ps.setU(Math.max(P.I1, P.I2) / 5);
    place();
  }
  function place() {
    const [x1, x2] = xs();
    shape(strips[0], x1, strips[0].bend); shape(strips[1], x2, strips[1].bend);
    clamps.forEach(([c, s, y]) => c.position.set(s.m.position.x, y, 0));
    const tl = (i) => new THREE.Vector3(strips[i].m.position.x, Y0 + L + 0.008, 0), bl = (i) => new THREE.Vector3(strips[i].m.position.x, Y0 - 0.008, 0);
    const t0 = ps.terms[0].getWorldPosition(new THREE.Vector3()), t1 = ps.terms[1].getWorldPosition(new THREE.Vector3());
    wires[0].set(t0, tl(0), Y); wires[1].set(bl(0), t1, Y); wires[2].set(t0, P.dir === 'same' ? tl(1) : bl(1), Y); wires[3].set(P.dir === 'same' ? bl(1) : tl(1), t1, Y);
    const mid = (i) => new THREE.Vector3(strips[i].m.position.x + strips[i].bend, Y0 + L / 2, 0);
    const on = P.I1 > 0 && P.I2 > 0, sg = P.dir === 'same' ? 1 : -1, F = q().Fl, len = Math.min(0.08, 0.02 + F * 2);
    arrF[0].group.visible = arrF[1].group.visible = on;
    if (on) { arrF[0].set(mid(0).add(new THREE.Vector3(0, -0.06, 0.012)), new THREE.Vector3(sg, 0, 0), len); arrF[1].set(mid(1).add(new THREE.Vector3(0, -0.06, 0.012)), new THREE.Vector3(-sg, 0, 0), len); }
    [0, 1].forEach((i) => { const Ii = i ? P.I2 : P.I1, up = i === 0 || sg > 0; arrI[i].group.visible = Ii > 0; if (Ii > 0) arrI[i].set(new THREE.Vector3(strips[i].m.position.x + (i ? 0.03 : -0.03), Y0 + L / 2 + (up ? -0.05 : 0.05) + 0.1, 0), new THREE.Vector3(0, up ? 1 : -1, 0), 0.07);
      tI[i].hidden = Ii === 0; tI[i].offset.set(strips[i].m.position.x + (i ? 0.045 : -0.045), Y0 + L / 2 + 0.2, 0); tI[i].set(`I${i ? '₂' : '₁'} = ${Ii} А`); });
  }
  const dm = new THREE.Object3D();
  lab.onStep((dt) => {
    S.t += dt; strips.forEach((s) => (s.bend += (s.tgt - s.bend) * Math.min(1, dt * 4)));
    place();
    const sg = P.dir === 'same' ? 1 : -1;
    for (let i = 0; i < 2; i++) { const Ii = i ? P.I2 : P.I1, up = i === 0 || sg > 0, s = strips[i];
      for (let k = 0; k < NQ; k++) { let u = ((k / NQ + S.t * 0.02 * Ii * 0.1 * (up ? 1 : -1)) % 1 + 1) % 1; const yy = (u - 0.5) * L; dm.position.set(s.m.position.x - (-s.bend * 4 * u * (1 - u)) * 1, Y0 + L / 2 + yy, 0.0); dm.position.x = s.m.position.x + s.bend * 4 * u * (1 - u); dm.scale.setScalar(Ii ? 1 : 0.001); dm.updateMatrix(); qm.setMatrixAt(i * NQ + k, dm.matrix); } }
    qm.instanceMatrix.needsUpdate = true;
  });
  lab.view('Өріс тақтасы (жоғарыдан)', { target: new THREE.Vector3(0, Y0 + 0.1, 0.02), r: 0.36, th: 0, ph: 0.5 });
  update(); lab.play();
}
