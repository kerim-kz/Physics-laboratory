// Карно циклі: поршеньді цилиндрдегі 1 моль бір атомды идеал газ (γ = 5/3, V₁ = 10 л) кезекпен қыздырғышқа,
// жылу өткізбейтін тірекке, суытқышқа және қайтадан тірекке қойылады: 1→2 изотерма T₁, 2→3 адиабата, 3→4 изотерма T₂, 4→1 адиабата.
// η = 1 − T₂/T₁. Процестер квазистатикалық (баяу) деп алынған; цилиндр масштабсыз — поршень биіктігі V/V_max-қа пропорционал.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { carnotCycle, carnotPoint, R_GAS } from '../physics.js';

export const meta = {
  title: 'Карно циклі',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.15, 0.0), r: 1.05, th: 0.0, ph: 1.2 },
  tip: '«Бастау» — цилиндр қыздырғыш, тірек және суытқыш арасында жылжып, цикл қайталанады · ПӘК тек T₁ мен T₂-ге тәуелді',
};
const Y = TABLE_Y, V1 = 0.01, NU = 1, GAM = 5 / 3, PH_T = 2.6, MOVE_T = 0.7;
const STATION = [-0.3, 0, 0.3, 0]; // әр фазадағы орын: қыздырғыш, тірек, суытқыш, тірек
const NAMES = ['1→2: изотермалық ұлғаю — қыздырғыштан Q₁ алады', '2→3: адиабаталық ұлғаю — газ суиды', '3→4: изотермалық сығылу — суытқышқа Q₂ береді', '4→1: адиабаталық сығылу — газ қызады'];
const COLS = ['#d2382b', '#d4531a', '#1f6feb', '#7a4fd0'];

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'T1', label: 'Қыздырғыштың температурасы T₁', min: 400, max: 900, step: 50, value: 600, unit: 'К', digits: 0 },
    { type: 'range', key: 'T2', label: 'Суытқыштың температурасы T₂', min: 250, max: 400, step: 25, value: 300, unit: 'К', digits: 0 },
    { type: 'range', key: 'r', label: 'Изотермалық ұлғаю V₂/V₁', min: 1.5, max: 3, step: 0.25, value: 2, digits: 2 },
  ], changed);
  const cyc = () => carnotCycle({ T1: P.T1, T2: P.T2, V1, r: P.r, nu: NU, gamma: GAM });
  const S = { u: 0, move: 0, from: 0, n: 0 }; // u ∈ [0, 4) — цикл фазасы; move > 0 — цилиндр келесі орынға жылжып жатыр
  lab.readouts([
    { key: 'ph', label: 'Процесс' },
    { key: 'p', label: 'Қысым p', unit: 'кПа', digits: 0 },
    { key: 'V', label: 'Көлем V', unit: 'л', digits: 1 },
    { key: 'T', label: 'Температура T', unit: 'К', digits: 0 },
    { key: 'Q1', label: 'Қыздырғыштан алынған жылу Q₁', unit: 'кДж', digits: 2 },
    { key: 'Q2', label: 'Суытқышқа берілген жылу Q₂', unit: 'кДж', digits: 2 },
    { key: 'A', label: 'Пайдалы жұмыс A = Q₁ − Q₂', unit: 'кДж', digits: 2 },
    { key: 'eta', label: 'ПӘК η = A/Q₁ = 1 − T₂/T₁', unit: '%', digits: 1 },
    { key: 'dS', label: 'ΔS = Q₁/T₁ = Q₂/T₂', unit: 'Дж/К', digits: 2 },
  ], () => { const c = cyc(), q = carnotPoint(c, P.T1, P.T2, S.u, NU, GAM); return { ph: S.move > 0 ? 'цилиндр келесі орынға ауыстырылуда' : NAMES[q.ph], p: q.p / 1000, V: q.V * 1000, T: q.T, Q1: c.Q1 / 1000, Q2: c.Q2 / 1000, A: c.A / 1000, eta: c.eta * 100, dS: c.dS }; });
  lab.charts();
  const ch1 = lab.chart({ title: 'pV диаграммасы (цикл ауданы — жұмыс A)', x: { label: 'V, л', min: 0, minSpan: 20 }, y: { label: 'p, кПа', min: 0, minSpan: 100 }, series: [...NAMES.map((n, i) => ({ name: ['Изотерма T₁', 'Адиабата', 'Изотерма T₂', 'Адиабата'][i], color: COLS[i], width: 2 })), { name: 'Газ күйі', color: '#111', dots: true, width: 0 }] });
  const ch2 = lab.chart({ title: 'TS диаграммасы — тіктөртбұрыш', x: { label: 'S − S₁, Дж/К', min: -0.5, minSpan: 8 }, y: { label: 'T, К', min: 0, max: 1000 }, series: [{ name: 'Цикл', color: '#1f6feb', width: 2 }, { name: 'Газ күйі', color: '#111', dots: true, width: 0 }] });
  lab.note('Карно циклінде жылу тек екі температурада алмасады. Қыздырғыштан алынған Q₁ жылудың бір бөлігі ғана жұмысқа айналады, қалған Q₂ міндетті түрде суытқышқа беріледі. Берілген T₁ мен T₂ аралығында жұмыс істейтін ешбір жылу қозғалтқышының ПӘК-і Карно циклінің ПӘК-інен артық бола алмайды.');

  // ---------- қыздырғыш, тірек, суытқыш ----------
  const mkStation = (x, col, emiss, label) => {
    const g = new THREE.Group(); g.position.set(x, Y, 0); lab.add(g);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.18), lab.MAT.painted(col, 0.5)); b.position.y = 0.03; g.add(b);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.006, 0.15), new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.7, roughness: 0.35, emissive: emiss, emissiveIntensity: 0 })); top.position.y = 0.063; g.add(top);
    const t = lab.tag(g, label, new THREE.Vector3(0, 0.0, 0.13)); return { g, top, t };
  };
  const hot = mkStation(STATION[0], 0x8a2f23, 0xff4a1a, ''), ins = mkStation(0, 0xd8d2c4, 0x000000, 'Жылу өткізбейтін тірек'), cold = mkStation(STATION[2], 0x1f4f8a, 0x3aa0ff, '');
  ins.top.material.color.setHex(0xe9e4d8); ins.top.material.metalness = 0; ins.top.material.roughness = 0.9;
  // суытқышта мұз кесектері
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 0.025), new THREE.MeshPhysicalMaterial({ color: 0xdff3ff, roughness: 0.15, transparent: true, opacity: 0.8 })); c.position.set(-0.08 + (i % 3) * 0.08 + (i > 2 ? 0.0 : 0), 0.07, i > 2 ? 0.06 : -0.06); c.rotation.y = i; cold.g.add(c); }
  const coils = []; for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.02 + i * 0.016, 0.0025, 8, 48), new THREE.MeshStandardMaterial({ color: 0x552211, emissive: 0xff3a10, emissiveIntensity: 0.6 })); c.rotation.x = Math.PI / 2; c.position.y = 0.067; hot.g.add(c); coils.push(c); }

  // ---------- цилиндр, поршень, газ ----------
  const CR = 0.055, CH = 0.3, HMIN = 0.03;
  const cyl = new THREE.Group(); lab.add(cyl);
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(CR + 0.006, CR + 0.006, 0.012, 48), lab.MAT.metal('copper')); bottom.position.y = 0.072; cyl.add(bottom);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(CR + 0.003, CR + 0.003, CH, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })); wall.position.y = 0.078 + CH / 2; cyl.add(wall);
  const gasMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, emissive: 0xff5a2a, emissiveIntensity: 0.4, depthWrite: false });
  const gas = new THREE.Mesh(new THREE.CylinderGeometry(CR, CR, 1, 40), gasMat); cyl.add(gas);
  const piston = new THREE.Group(); cyl.add(piston);
  const pd = new THREE.Mesh(new THREE.CylinderGeometry(CR - 0.001, CR - 0.001, 0.016, 48), lab.MAT.metal('steel')); piston.add(pd);
  for (const dy of [-0.004, 0.004]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(CR - 0.001, 0.0015, 6, 48), lab.MAT.rubber(0x222222)); ring.rotation.x = Math.PI / 2; ring.position.y = dy; piston.add(ring); }
  const prod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 16), lab.MAT.metal('chrome')); prod.position.y = 0.108; piston.add(prod);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), lab.MAT.plastic(0x222222)); knob.position.y = 0.21; piston.add(knob);
  const man = I.meter({ kind: 'p', max: 800, minor: 20, labels: 200, unitLabel: 'кПа' }); man.group.scale.setScalar(0.75); man.group.position.set(0.075, 0.072, 0.04); man.group.rotation.y = -0.6; cyl.add(man.group);
  const th = I.multimeter({ unit: 'К', color: 0x3a7bd5 }); th.group.scale.setScalar(0.8); th.group.position.set(-0.085, 0.072, 0.045); th.group.rotation.y = 0.5; cyl.add(th.group);
  const gTag = lab.tag(cyl, '', new THREE.Vector3(0, 0.0, 0));
  const qIn = I.arrow({ color: 0xd2382b, radius: 0.005 }), qOut = I.arrow({ color: 0x1f6feb, radius: 0.005 }); lab.add(qIn.group); lab.add(qOut.group);
  const qInTag = lab.tag(qIn.group, '', new THREE.Vector3(0, 0, 0)), qOutTag = lab.tag(qOut.group, '', new THREE.Vector3(0, -0.03, 0));
  const aArrow = I.arrow({ color: 0x2e7d32, radius: 0.004 }); lab.add(aArrow.group);
  const aTag = lab.tag(aArrow.group, '', new THREE.Vector3(0, 0, 0));

  let trail = [];
  function drawCycle() {
    const c = cyc(), pts = [[], [], [], []], ts = [];
    ch1.config({ x: { label: 'V, л', min: 0, max: Math.ceil((c.V[2] * 1000 * 1.05) / 10) * 10 }, y: { label: 'p, кПа', min: 0, max: Math.ceil((NU * R_GAS * P.T1) / V1 / 1000 / 100 + 0.1) * 100 } });
    for (let ph = 0; ph < 4; ph++) for (let i = 0; i <= 40; i++) { const q = carnotPoint(c, P.T1, P.T2, ph + (i / 40) * 0.9999, NU, GAM); pts[ph].push([q.V * 1000, q.p / 1000]); }
    pts.forEach((p, i) => ch1.set(i, p));
    const dS = c.dS; ts.push([0, P.T1], [dS, P.T1], [dS, P.T2], [0, P.T2], [0, P.T1]); ch2.set(0, ts);
    hot.t.set(`Қыздырғыш T₁ = ${P.T1} К`); cold.t.set(`Суытқыш T₂ = ${P.T2} К`);
  }
  function sOf(q, c) { // энтропия өзгерісі 1-күйден бастап
    return NU * (R_GAS / (GAM - 1)) * Math.log(q.T / P.T1) + NU * R_GAS * Math.log(q.V / V1);
  }
  function draw() {
    const c = cyc(), q = carnotPoint(c, P.T1, P.T2, S.u, NU, GAM), Vmax = c.V[2];
    // орны: фазаның станциясы, ауысу кезінде — сызықтық жылжу
    const phNow = Math.floor(S.u) % 4; let x = STATION[phNow], lift = 0;
    if (S.move > 0) { const f = 1 - S.move / MOVE_T, a = STATION[S.from], b = STATION[phNow], e = f * f * (3 - 2 * f); x = a + (b - a) * e; lift = Math.sin(Math.PI * f) * 0.03; }
    cyl.position.set(x, Y + lift, 0);
    const h = HMIN + (CH - HMIN - 0.03) * (q.V / Vmax);
    gas.scale.y = h; gas.position.y = 0.078 + h / 2; piston.position.y = 0.078 + h + 0.008;
    const tn = (q.T - 250) / 650; gasMat.emissive.setRGB(0.2 + 0.8 * tn, 0.25 * (1 - tn) + 0.15, 0.9 * (1 - tn)); gasMat.emissiveIntensity = 0.5;
    man.update(q.p / 1000, 0.05); th.show(fmt(q.T, 0));
    gTag.offset.set(0, 0.078 + h + 0.26, 0); gTag.set(`p = ${fmt(q.p / 1000, 0)} кПа · V = ${fmt(q.V * 1000, 1)} л · T = ${fmt(q.T, 0)} К`);
    const heating = S.move <= 0 && phNow === 0, cooling = S.move <= 0 && phNow === 2;
    hot.top.material.emissiveIntensity = 0.15 + 0.35 * ((P.T1 - 400) / 500); coils.forEach((cc) => (cc.material.emissiveIntensity = 0.3 + 0.9 * ((P.T1 - 400) / 500)));
    cold.top.material.emissiveIntensity = 0.1;
    qIn.set(new THREE.Vector3(x, Y + 0.03, 0.14), new THREE.Vector3(0, 1, -0.7).normalize(), 0.08); qIn.group.visible = heating; qInTag.hidden = !heating; qInTag.set(`Q₁ = ${fmt(c.Q1 / 1000, 2)} кДж`);
    qOut.set(new THREE.Vector3(x, Y + 0.1, 0.085), new THREE.Vector3(0, -1, 0.7).normalize(), 0.08); qOut.group.visible = cooling; qOutTag.hidden = !cooling; qOutTag.set(`Q₂ = ${fmt(c.Q2 / 1000, 2)} кДж`);
    const expanding = S.move <= 0 && phNow < 2;
    aArrow.set(new THREE.Vector3(x + 0.03, Y + 0.078 + h + (expanding ? 0.2 : 0.26), 0), new THREE.Vector3(0, expanding ? 1 : -1, 0), 0.06);
    aArrow.group.visible = S.move <= 0; aTag.hidden = S.move > 0;
    aTag.offset.set(0.06, 0, 0); aTag.set(expanding ? 'газ жұмыс жасайды' : 'газды сығады');
    ch1.set(4, [[q.V * 1000, q.p / 1000]]); ch2.set(1, [[sOf(q, c), q.T]]);
  }
  lab.onStep((dt) => {
    if (S.move > 0) { S.move -= dt; if (S.move <= 0) S.move = 0; draw(); return; }
    const before = Math.floor(S.u) % 4; S.u += dt / PH_T;
    if (S.u >= 4) { S.u -= 4; S.n++; }
    const after = Math.floor(S.u) % 4;
    if (after !== before) { S.u = Math.floor(S.u); S.from = before; S.move = MOVE_T; }
    draw();
  });
  function changed() { lab.pause(); S.u = 0; S.move = 0; drawCycle(); draw(); }
  lab.onReset(() => { S.u = 0; S.move = 0; S.n = 0; drawCycle(); draw(); });
  lab.view('Цилиндр', { target: () => new THREE.Vector3(cyl.position.x, Y + 0.2, 0), r: 0.55, th: 0.0, ph: 1.35 });
  changed();
}
