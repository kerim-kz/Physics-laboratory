// Кавендиш тәжірибесі: бұралмалы таразы. Вольфрам жіпке ілінген иінтірек ұштарында кіші қорғасын шарлар (m = 15 г, иіні L = 5 см),
// шыны корпустан тыс бұрылмалы ұстағышта екі үлкен қорғасын шар (M). Иінтіректегі айнадан шағылған лазер сәулесі D қашықтықтағы
// шкалаға түседі: дақтың ығысуы x ≈ 2θD. Параметрлер (2D нұсқадағыдай): κ = 2·10⁻⁸ Н·м/рад, өшу коэффициенті 1,2·10⁻⁷ Н·м·с.
// Жорамал: әр үлкен шар тек жақын кіші шарды тартады (алыс шардың әсері ескерілмейді). Уақыт 40 есе жылдам.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { torsionBalance, gFromTorsion, G_GRAV } from '../physics.js';

export const meta = {
  title: 'Кавендиш тәжірибесі: гравитациялық тұрақтыны өлшеу',
  view: { target: new THREE.Vector3(0.4, TABLE_Y + 0.17, 0.0), r: 1.35, th: 0.0, ph: 1.15 },
  tip: '«Бастау» — таразы баяу тербеліп жаңа тепе-теңдікке келеді · үлкен шарларды B жағдайына бұрып, шкаладағы дақтың жылжуын өлше',
};
const Y = TABLE_Y, m = 0.015, Lr = 0.05, KAP = 2e-8, DAMP = 1.2e-7, FAST = 40, RHO = 11340, D = 0.8;
const YC = Y + 0.2; // иінтірек биіктігі
const rad = (mass) => Math.cbrt((3 * mass) / (4 * Math.PI * RHO));

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'M', label: 'Үлкен шардың массасы M', min: 0.5, max: 3, step: 0.5, value: 1.5, unit: 'кг', digits: 1 },
    { type: 'range', key: 'r', label: 'Шарлар центрлерінің арақашықтығы r', min: 4, max: 8, step: 0.5, value: 4.5, unit: 'см', digits: 1 },
    { type: 'select', key: 'pos', label: 'Үлкен шарлардың орны', value: 'A', options: [['A', 'A жағдайы'], ['B', 'B жағдайы (қарама-қарсы)']] },
  ], changed);
  const rEff = () => Math.max(P.r / 100, rad(P.M) + 0.013); // шарлар шыны корпусқа тірелмейтін ең кіші арақашықтық
  const S = { th: 0, w: 0, t: 0, swing: 1, swingTo: 1 };
  const eqTh = () => S.swing * torsionBalance({ M: P.M, r: rEff(), m, L: Lr, kappa: KAP }).theta;
  lab.readouts([
    { key: 'r', label: 'Центрлер арақашықтығы r', unit: 'см', digits: 2 },
    { key: 'F', label: 'Тартылыс күші F = GMm/r²', unit: 'нН', digits: 3 },
    { key: 'th', label: 'Бұралу бұрышы θ', unit: 'мрад', digits: 2 },
    { key: 'x', label: 'Дақтың ығысуы x ≈ 2θD (D = 0,8 м)', unit: 'мм', digits: 1 },
    { key: 'T', label: 'Тербеліс периоды T = 2π√(I/κ)', unit: 'мин', digits: 2 },
    { key: 't', label: 'Уақыт', unit: 'мин', digits: 1 },
    { key: 'xe', label: 'Дақтың орташа орны (соңғы период бойынша)', unit: 'мм', digits: 1 },
    { key: 'G', label: 'Орташа орыннан есептелген G = κθr²/(2LMm)', unit: '10⁻¹¹ Н·м²/кг²', digits: 2 },
  ], () => {
    const b = torsionBalance({ M: P.M, r: rEff(), m, L: Lr, kappa: KAP }), x = spotX();
    return { r: rEff() * 100, F: b.F * 1e9, th: S.th * 1000, x: x * 1000, T: b.T / 60, t: S.t / 60, xe: S.xe, G: S.xe != null && Math.abs(S.xe) > 0.01 ? (gFromTorsion({ theta: Math.abs(S.xe) / 1000 / (2 * D), r: rEff(), M: P.M, m, L: Lr, kappa: KAP }) * 1e11) : null };
  });
  lab.charts();
  const ch = lab.chart({ title: 'Шкаладағы жарық дағының орны x(t)', x: { label: 't, мин', min: 0, window: 60 }, y: { label: 'x, мм', sym: true, minSpan: 14 }, series: [{ name: 'Дақ', color: '#d2382b', width: 2 }, { name: 'Тепе-теңдік (A)', color: '#1f6feb', dash: [6, 4], width: 1.5 }, { name: 'Тепе-теңдік (B)', color: '#2e7d32', dash: [6, 4], width: 1.5 }] });
  lab.note(`Кіші шарларға әсер ететін тартылыс күші өте аз (наноньютондар), бірақ жіңішке жіптің бұралу қатаңдығы да өте аз. Тепе-теңдікте тартылыс моменті серпімділік моментіне тең: 2FL = κθ, сондықтан G = κθr²/(2LMm). A және B жағдайларындағы дақ орындарының айырмасы S = 4θD бойынша өлшеу дәлірек. Кестедегі мәні G = ${(G_GRAV * 1e11).toFixed(3)}·10⁻¹¹ Н·м²/кг².`);

  // ---------- таразы корпусы ----------
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.025, 48), lab.MAT.painted(0x2f3a44, 0.45)); base.position.set(0, Y + 0.0125, 0); lab.add(base);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2, f = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.012, 16), lab.MAT.metal('brass')); f.position.set(0.09 * Math.cos(a), Y + 0.006, 0.09 * Math.sin(a)); lab.add(f); }
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, YC - Y - 0.06, 20), lab.MAT.metal('aluminum')); post.position.set(0, (Y + 0.025 + YC - 0.035) / 2, 0); lab.add(post);
  const CASE_X = 0.011, CASE_Z = 0.085, CASE_H = 0.06;
  const frameM = lab.MAT.metal('aluminum'), glassM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const g = new THREE.Mesh(new THREE.BoxGeometry(0.002, CASE_H, 2 * CASE_Z), glassM); g.position.set(s * CASE_X, YC, 0); lab.add(g); }
  for (const [w, h, d, x, y, z] of [[2 * CASE_X + 0.006, 0.006, 2 * CASE_Z + 0.006, 0, YC + CASE_H / 2, 0], [2 * CASE_X + 0.006, 0.006, 2 * CASE_Z + 0.006, 0, YC - CASE_H / 2, 0], [2 * CASE_X + 0.006, CASE_H, 0.006, 0, YC, CASE_Z], [2 * CASE_X + 0.006, CASE_H, 0.006, 0, YC, -CASE_Z]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameM); b.position.set(x, y, z); lab.add(b); }
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 20), lab.MAT.metal('aluminum')); tube.position.set(0, YC + CASE_H / 2 + 0.17, 0); lab.add(tube);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 24), lab.MAT.metal('brass')); head.position.set(0, YC + CASE_H / 2 + 0.35, 0); lab.add(head);
  const fiber = new THREE.Mesh(new THREE.CylinderGeometry(0.0003, 0.0003, CASE_H / 2 - 0.004, 6), new THREE.MeshBasicMaterial({ color: 0x222222 })); fiber.position.set(0, YC + CASE_H / 4, 0); lab.add(fiber);
  lab.tag(head, 'Вольфрам жіп (κ = 2·10⁻⁸ Н·м/рад)', new THREE.Vector3(0, 0.04, 0));
  // иінтірек, кіші шарлар, айна
  const beam = new THREE.Group(); beam.position.set(0, YC, 0); lab.add(beam);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 2 * Lr, 10), lab.MAT.metal('aluminum')); rod.rotation.x = Math.PI / 2; beam.add(rod);
  const rs = rad(m), leadM = new THREE.MeshStandardMaterial({ color: 0x6e7479, metalness: 0.55, roughness: 0.45 });
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(rs, 24, 16), leadM); b.position.set(0, 0, s * Lr); beam.add(b); }
  const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.001, 0.016, 0.016), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.02 })); mirror.position.set(0.0025, 0, 0); beam.add(mirror);
  lab.tag(mirror, 'Айна', new THREE.Vector3(0, -0.018, 0.02));
  // үлкен шарлар және бұрылмалы ұстағыш (корпус астында)
  const swivel = new THREE.Group(); swivel.position.set(0, YC, 0); lab.add(swivel);
  const bigM = new THREE.MeshStandardMaterial({ color: 0x5d6368, metalness: 0.6, roughness: 0.4 });
  const bigs = [1, -1].map((s) => { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), bigM); swivel.add(b); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 12), lab.MAT.metal('steel')); swivel.add(p); return { b, p, s }; });
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1, 0.008, 0.016), lab.MAT.painted(0x37474f, 0.4)); swivel.add(arm);
  const bigTag = lab.tag(bigs[0].b, '', new THREE.Vector3(0, 0.05, 0));
  // лазер және шкала (D = 0,8 м)
  const lz = new THREE.Group(); lz.position.set(D + 0.02, YC - 0.025, 0); lab.add(lz);
  const lbody = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 20), lab.MAT.painted(0x222831, 0.35)); lbody.rotation.z = Math.PI / 2; lbody.position.x = 0.05; lz.add(lbody);
  const lstand = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, YC - 0.025 - Y, 12), lab.MAT.metal('chrome')); lstand.position.set(0.05, -(YC - 0.025 - Y) / 2, 0); lz.add(lstand);
  const lfoot = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 24), lab.MAT.painted(0x2f3a44, 0.4)); lfoot.position.set(0.05, -(YC - 0.025 - Y) + 0.005, 0); lz.add(lfoot);
  lab.tag(lbody, 'Лазер', new THREE.Vector3(0.04, -0.03, 0.03));
  const scT = lab.MAT.drawTexture(1024, 128, (c, w, h) => {
    c.fillStyle = '#f7f5ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; c.textAlign = 'center'; c.font = '600 26px "IBM Plex Mono", monospace';
    for (let i = -100; i <= 100; i++) { const x = w / 2 + (i / 100) * (w / 2) * 0.98, L = i % 10 === 0 ? 46 : i % 5 === 0 ? 32 : 18; c.fillRect(x - 1, 0, 2, L); if (i % 20 === 0) c.fillText(String(Math.abs(i)), x, 88); }
    c.font = '600 22px "IBM Plex Sans", sans-serif'; c.fillText('мм', w / 2 + 40, 120);
  });
  const scale = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.025), new THREE.MeshStandardMaterial({ map: scT.tex, roughness: 0.7 })); scale.rotation.y = -Math.PI / 2; scale.position.set(D, YC + 0.025 + 0.004, 0); lab.add(scale);
  const sbar = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.22), lab.MAT.painted(0x37474f, 0.5)); sbar.position.set(D + 0.006, YC + 0.037, 0); lab.add(sbar);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.0025, 20), new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false })); spot.rotation.y = -Math.PI / 2; lab.add(spot);
  const spotTag = lab.tag(spot, '', new THREE.Vector3(-0.01, 0.025, 0));
  const beamIn = I.beam({ color: 0xff2a1a, radius: 0.0007 }), beamOut = I.beam({ color: 0xff2a1a, radius: 0.0007 }); lab.add(beamIn.group); lab.add(beamOut.group);

  const LASER = new THREE.Vector3(D, YC - 0.025, 0), MIR = new THREE.Vector3(0.003, YC, 0);
  let x0 = 0; // θ = 0 кездегі дақ орны (шкала нөлі)
  function spotPos(th) {
    const n = new THREE.Vector3(Math.cos(th), 0, -Math.sin(th)), d = MIR.clone().sub(LASER).normalize(), r = d.clone().addScaledVector(n, -2 * d.dot(n));
    const k = (D - MIR.x) / r.x; return MIR.clone().addScaledVector(r, k);
  }
  const spotX = () => -(spotPos(S.th).z - x0); // шкала бойымен, мм-ге айналдыру — оқу кезінде
  function draw() {
    beam.rotation.y = S.th;
    const re = rEff(), Rb = rad(P.M), ang = S.swing; // S.swing: +1 — A, −1 — B (аралық мәндерде бұрылып жатыр)
    for (const bb of bigs) {
      const px = bb.s * re * ang, pz = bb.s * Lr; // A: z = +L шарының қасында x = +r
      bb.b.scale.setScalar(Rb); bb.b.position.set(px, 0, pz);
      const ph = 0.1; bb.p.scale.y = ph; bb.p.position.set(px, -Rb - ph / 2, pz);
    }
    const span = Math.hypot(re, Lr) * 2; arm.scale.x = span; arm.position.y = -Rb - 0.1; arm.rotation.y = Math.atan2(-Lr, re * ang);
    bigTag.set(`M = ${fmt(P.M, 1)} кг · ${P.pos} жағдайы`);
    const sp = spotPos(S.th); spot.position.copy(sp).add(new THREE.Vector3(-0.0005, 0, 0));
    beamIn.set(LASER, MIR, 1); beamOut.set(MIR, sp, 1);
    spotTag.set(`x = ${fmt(spotX() * 1000, 1)} мм`);
  }
  function eqLines() {
    const b = torsionBalance({ M: P.M, r: rEff(), m, L: Lr, kappa: KAP });
    S.xA = -(spotPos(b.theta).z - x0) * 1000; S.xB = -(spotPos(-b.theta).z - x0) * 1000;
  }
  lab.onStep((dt) => {
    const n = 40, h = (dt * FAST) / n;
    S.swing += Math.sign(S.swingTo - S.swing) * Math.min(Math.abs(S.swingTo - S.swing), dt * 1.6);
    const te = eqTh(), Iin = 2 * m * Lr * Lr;
    for (let i = 0; i < n; i++) { const a = (-KAP * (S.th - te) - DAMP * S.w) / Iin; S.w += a * h; S.th += S.w * h; S.t += h; }
    ch.push(0, S.t / 60, spotX() * 1000); ch.push(1, S.t / 60, S.xA); ch.push(2, S.t / 60, S.xB);
    // тепе-теңдік орнын бір толық периодтағы орта мәнмен бағалау (өшетін тербеліс үшін жақсы жуықтау)
    const T = torsionBalance({ M: P.M, r: rEff(), m, L: Lr, kappa: KAP }).T;
    S.buf.push([S.t, spotX() * 1000]); while (S.buf.length && S.buf[0][0] < S.t - T) S.buf.shift();
    S.xe = S.t - S.tSwitch > T && S.buf.length > 5 ? S.buf.reduce((a, b) => a + b[1], 0) / S.buf.length : null;
  });
  lab.onFrame(() => draw());
  function changed(key) {
    if (key === 'pos') { S.swingTo = P.pos === 'A' ? 1 : -1; S.tSwitch = S.t; S.buf = []; if (!lab.clock.running) lab.play(); eqLines(); return; }
    S.tSwitch = S.t; S.buf = [];
    eqLines();
  }
  function init() { Object.assign(S, { th: 0, w: 0, t: 0, buf: [], xe: null, tSwitch: 0, swing: P.pos === 'A' ? 1 : -1, swingTo: P.pos === 'A' ? 1 : -1 }); x0 = spotPos(0).z; eqLines(); ch.clear(); draw(); }
  lab.onReset(init);
  lab.view('Таразы', { target: new THREE.Vector3(0, YC, 0), r: 0.42, th: 0.5, ph: 1.25 });
  lab.view('Шкала', { target: new THREE.Vector3(D, YC + 0.03, 0), r: 0.22, th: -1.35, ph: 1.5 });
  init();
}
