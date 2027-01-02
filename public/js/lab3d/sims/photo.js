// Фотоэффект: вакуумдық фотоэлемент, монохроматор, тежеуші кернеу көзі, микроамперметр және вольтметр (physics.js: photoEffect).
// hν = A + E_k max; электрондар анодқа тежеуші өрісте жетеді, егер E_k > eU. Фототок — шартты бірлікте (қарқындылыққа пропорционал).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { photoEffect } from '../physics.js';

const METALS = { cs: [1.9, 'Цезий'], k: [2.2, 'Калий'], na: [2.3, 'Натрий'], li: [2.4, 'Литий'], zn: [4.2, 'Мырыш'], ag: [4.3, 'Күміс'], pt: [5.3, 'Платина'] };
const Y = TABLE_Y, C = new THREE.Vector3(0.05, Y + 0.2, 0), RB = 0.075;
function rgb(nm) {
  let r = 0, g = 0, b = 0;
  if (nm < 380) return [0.6, 0.35, 0.9]; if (nm > 750) return [0.6, 0.08, 0.08];
  if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
  return [r, g, b];
}

export const meta = {
  title: 'Фотоэффект: Эйнштейн теңдеуі',
  view: { target: new THREE.Vector3(0, Y + 0.16, 0), r: 1.0, th: 0.1, ph: 1.3 },
  tip: 'Толқын ұзындығын қысқарт: электрондар қашан ұша бастайды? · тежеуші кернеуді ток нөлге түскенше арттыр да, «U_т өлшеу» бас',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'lam', label: 'Жарықтың толқын ұзындығы λ', min: 200, max: 800, step: 5, value: 400, unit: 'нм', digits: 0 },
    { type: 'range', key: 'I', label: 'Жарық қарқындылығы', min: 0, max: 100, step: 5, value: 60, unit: '%', digits: 0 },
    { type: 'select', key: 'metal', label: 'Катод металы', value: 'na', options: Object.keys(METALS).map((k) => [k, `${METALS[k][1]} (A ≈ ${fmt(METALS[k][0], 1)} эВ)`]) },
    { type: 'range', key: 'U', label: 'Тежеуші кернеу U', min: 0, max: 5, step: 0.05, value: 0, unit: 'В', digits: 2 },
    { type: 'button', key: 'rec', label: 'U_т өлшеу (нүкте қосу)' },
    { type: 'button', key: 'clr', label: 'Өлшеулерді тазалау' },
  ], (k) => {
    if (k === 'rec') { const c = q(); if (c.Ek > 0) { recs.push([c.nu / 1e14, c.Ut]); chE.set(1, recs.slice()); fitLine(); } return; }
    if (k === 'clr') { recs.length = 0; chE.set(1, []); chE.set(2, []); return; }
    update();
  });
  const recs = []; let hMeas = null;
  const q = () => photoEffect(P.lam, METALS[P.metal][0], P.U);
  const Isat = () => P.I * 0.01; // шартты бірлік: 100 % қарқындылықта 1,0 мкА
  lab.readouts([
    { key: 'E', label: 'Фотон энергиясы hν', unit: 'эВ', digits: 2 },
    { key: 'A', label: 'Шығу жұмысы A', unit: 'эВ', digits: 2 },
    { key: 'Ek', label: 'Электронның ең үлкен энергиясы E_k', unit: 'эВ', digits: 2 },
    { key: 'Ut', label: 'Тежеуші кернеу U_т = E_k/e', unit: 'В', digits: 2 },
    { key: 'red', label: 'Қызыл шекара λ_max = hc/A', unit: 'нм', digits: 0 },
    { key: 'cur', label: 'Фототок (шартты)', unit: 'мкА', digits: 3 },
    { key: 'h', label: 'Өлшенген h = e·Δ U_т / Δν', unit: '10⁻³⁴ Дж·с', digits: 2 },
  ], () => { const c = q(); return { E: c.E, A: c.A, Ek: c.Ek, Ut: c.Ek > 0 ? c.Ut : null, red: c.red, cur: Isat() * c.frac, h: hMeas }; });
  lab.charts();
  const chI = lab.chart({ title: 'Вольт-амперлік сипаттама I(U) (тежеуші кернеу)', x: { label: 'U, В', min: 0, max: 5 }, y: { label: 'I, мкА', min: 0, max: 1.05 }, series: [{ name: 'I(U)', color: '#1f5fd1', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  const chE = lab.chart({ title: 'Эйнштейн түзуі: U_т(ν)', x: { label: 'ν, 10¹⁴ Гц', min: 3, max: 15 }, y: { label: 'U_т, В', min: 0, max: 5 }, series: [{ name: 'теория (h/e)ν − A/e', color: '#8a94a0', width: 1.5, dash: [5, 4] }, { name: 'өлшеулер', color: '#d2382b', width: 0, dots: true }, { name: 'түзу (ең кіші квадраттар)', color: '#2b8a3e', width: 1.5 }] });
  lab.note('Эйнштейн теңдеуі: hν = A + mv²/2. Фотон энергиясы тек жиілікке тәуелді, сондықтан жарық қаншалық жарық болса да, ν < ν_min = A/h (λ > λ_max) болса, электрондар ұшып шықпайды — бұл фотоэффектінің қызыл шекарасы. Қарқындылық тек фотондар санын, демек фототокты арттырады, ал электрондардың ең үлкен энергиясын өзгертпейді. Тежеуші кернеу U_т электрондардың ең жылдамын тоқтатады: eU_т = E_k. U_т(ν) графигі — көлбеулігі h/e болатын түзу (Милликен тәжірибесі): оны өлшеп, Планк тұрақтысын табуға болады.');

  // ---------- фотоэлемент ----------
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(RB, 48, 32), new THREE.MeshStandardMaterial({ color: 0xdfefff, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.1, depthWrite: false })); bulb.position.copy(C); lab.add(bulb);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.05, 24), new THREE.MeshStandardMaterial({ color: 0xdfefff, transparent: true, opacity: 0.25, depthWrite: false })); neck.position.set(C.x, C.y - RB - 0.015, C.z); lab.add(neck);
  const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.03, 24), lab.MAT.plastic(0x1d2226)); sock.position.set(C.x, C.y - RB - 0.05, C.z); lab.add(sock);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, C.y - RB - 0.065 - Y, 12), lab.MAT.metal('steel')); post.position.set(C.x, (Y + C.y - RB - 0.065) / 2, C.z); lab.add(post);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.012, 24), lab.MAT.painted(0x3a4249, 0.5)); foot.position.set(C.x, Y + 0.006, C.z); lab.add(foot);
  // катод: иілген жарты цилиндр (жарық сол жақтан −x түседі, катод оң жақта)
  const RC = 0.055, HC = 0.07;
  const cathM = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide });
  const cath = new THREE.Mesh(new THREE.CylinderGeometry(RC, RC, HC, 32, 1, true, -Math.PI * 0.35 + Math.PI / 2, Math.PI * 0.7), cathM); cath.position.copy(C); lab.add(cath);
  const anode = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0015, 8, 24), lab.MAT.metal('nickel')); anode.rotation.y = Math.PI / 2; anode.position.copy(C).add(new THREE.Vector3(-0.005, 0, 0)); lab.add(anode);
  const arod = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, RB + 0.02, 8), lab.MAT.metal('nickel')); arod.position.set(C.x - 0.005, C.y - (RB + 0.02) / 2, C.z); lab.add(arod);
  lab.tag(cath, 'Катод (−)', new THREE.Vector3(0.07, 0.05, 0)); lab.tag(anode, 'Анод (+)', new THREE.Vector3(-0.01, 0.05, 0.03));
  const elT = lab.tag(bulb, '', new THREE.Vector3(0, RB + 0.03, 0));
  // жарық көзі + монохроматор
  const lampG = new THREE.Group(); lampG.position.set(-0.42, Y, 0); lab.add(lampG);
  const lb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.1), lab.MAT.painted(0x2f3a44, 0.5)); lb.position.y = C.y - Y; lampG.add(lb);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 20), lab.MAT.metal('iron')); tube.rotation.z = Math.PI / 2; tube.position.set(0.11, C.y - Y, 0); lampG.add(tube);
  const lleg = new THREE.Mesh(new THREE.BoxGeometry(0.04, C.y - Y - 0.05, 0.04), lab.MAT.painted(0x3a4249, 0.5)); lleg.position.y = (C.y - Y - 0.05) / 2; lampG.add(lleg);
  const lDisp = lab.MAT.drawTexture(256, 96, (c, w, h, t = '') => { c.fillStyle = '#0d1317'; c.fillRect(0, 0, w, h); c.fillStyle = '#7dff9a'; c.font = '700 44px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, h / 2); });
  const ld = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.03), new THREE.MeshBasicMaterial({ map: lDisp.tex })); ld.position.set(0, C.y - Y + 0.02, 0.0505); lampG.add(ld);
  lab.tag(lampG, 'Жарық көзі + монохроматор', new THREE.Vector3(0, C.y - Y + 0.09, 0));
  const beamM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending });
  const x0 = -0.42 + 0.14, x1 = C.x + RC * 0.9, beam = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, x1 - x0, 24, 1, true), beamM); beam.rotation.z = Math.PI / 2; beam.position.set((x0 + x1) / 2, C.y, C.z); lab.add(beam);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.022, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); spot.rotation.y = -Math.PI / 2; spot.position.set(C.x + RC * 0.98, C.y, C.z); lab.add(spot);
  // аспаптар
  const am = I.meter({ kind: 'A', max: 1, minor: 0.02, labels: 0.2, unitLabel: 'мкА' }); am.group.position.set(0.3, Y, 0.12); am.group.rotation.y = -0.35; lab.add(am.group);
  const vm = I.meter({ kind: 'V', max: 5, minor: 0.1, labels: 1 }); vm.group.position.set(0.3, Y, -0.12); vm.group.rotation.y = -0.6; lab.add(vm.group);
  const ps = I.powerSupply(); ps.group.position.set(-0.05, Y, 0.24); lab.add(ps.group);
  lab.tag(ps.group, 'Тежеуші кернеу көзі', new THREE.Vector3(0, 0.15, 0));
  const w = [0xb71c1c, 0x1b1b1b, 0xb71c1c, 0x1b1b1b].map((c) => { const x = I.wire({ color: c }); lab.add(x.group); return x; });
  const wp = (o) => o.getWorldPosition(new THREE.Vector3());
  // электрондар
  const NE = 160, el = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0022, 8, 6), new THREE.MeshBasicMaterial({ color: 0x3fa9ff }), NE); el.frustumCulled = false; lab.add(el);
  const E = Array.from({ length: NE }, () => ({ on: false, s: 0, v: 0, a: 0, p0: new THREE.Vector3() }));
  const dm = new THREE.Object3D(), A0 = anode.position.clone();
  let acc = 0, head = 0;
  function fitLine() {
    if (recs.length < 2) { chE.set(2, []); hMeas = null; return; }
    const n = recs.length, sx = recs.reduce((s, p) => s + p[0], 0), sy = recs.reduce((s, p) => s + p[1], 0), sxx = recs.reduce((s, p) => s + p[0] * p[0], 0), sxy = recs.reduce((s, p) => s + p[0] * p[1], 0);
    const k = (n * sxy - sx * sy) / (n * sxx - sx * sx), b = (sy - k * sx) / n; hMeas = (k / 1e14) * 1.602176634e-19 / 1e-34;
    chE.set(2, [[3, k * 3 + b], [15, k * 15 + b]].map(([x, y]) => [x, y]));
  }
  function update() {
    const c = q(), [r, g, b] = rgb(P.lam), vis = P.I / 100;
    beamM.color.setRGB(r, g, b); beamM.opacity = 0.08 + 0.35 * vis; spot.material.color.setRGB(r, g, b); spot.material.opacity = 0.1 + 0.5 * vis;
    beam.visible = spot.visible = P.I > 0;
    lDisp.redraw(`${P.lam} нм`); ps.setU(P.U);
    const A = METALS[P.metal][0]; cathM.color.set({ cs: 0xd9c38a, k: 0xcfd2d6, na: 0xd6d8da, li: 0xc3c6c9, zn: 0xb9c0c8, ag: 0xe4e6e8, pt: 0xd3d5d8 }[P.metal]); void A;
    const pts = []; for (let u = 0; u <= 5.0001; u += 0.05) pts.push([u, Isat() * photoEffect(P.lam, METALS[P.metal][0], u).frac]); chI.set(0, pts); chI.set(1, [[P.U, Isat() * c.frac]]);
    const th = []; for (let nu = 3; nu <= 15; nu += 0.1) { const E0 = (4.135667696e-15 * nu * 1e14) - METALS[P.metal][0]; th.push([nu, E0 > 0 ? E0 : NaN]); } chE.set(0, th);
    elT.set(c.Ek > 0 ? (P.I > 0 ? `электрондар ұшып шығады: E_k = ${fmt(c.Ek, 2)} эВ` : 'жарық жоқ') : `λ > λ_max = ${fmt(c.red, 0)} нм: фотоэффект жоқ`);
  }
  // сымдар: катод → амперметр → ток көзі → анод; вольтметр ток көзіне параллель
  function wiresSet() {
    const cB = new THREE.Vector3(C.x + 0.01, Y + 0.02, C.z + 0.03), aB = new THREE.Vector3(C.x - 0.01, Y + 0.02, C.z - 0.03);
    w[0].set(cB, wp(am.terms[0]), Y); w[1].set(wp(am.terms[1]), wp(ps.terms[0]), Y); w[2].set(wp(ps.terms[1]), aB, Y); w[3].set(wp(vm.terms[0]), wp(ps.terms[1]), Y);
  }
  lab.onStep((dt) => {
    const c = q();
    if (c.Ek > 0 && P.I > 0) { acc += dt * P.I * 0.9; while (acc > 1) { acc -= 1; const d = E[head]; head = (head + 1) % NE; const th = (Math.random() - 0.5) * Math.PI * 0.5, yy = (Math.random() - 0.5) * 0.04;
      d.on = true; d.s = 0; d.p0.set(C.x + RC * Math.cos(th) * 0.98, C.y + yy, C.z + RC * Math.sin(th) * 0.98); const e0 = Math.random() * c.Ek; d.v = 1.1 * Math.sqrt(e0); d.a = (1.1 * 1.1 * P.U) / 2; } } else acc = 0;
    for (let i = 0; i < NE; i++) {
      const d = E[i];
      if (d.on) { d.v -= d.a * dt; d.s += d.v * dt; if (d.s >= 1 || d.s < 0) d.on = false; }
      if (d.on) dm.position.copy(d.p0).lerp(A0, Math.max(0, d.s)); dm.scale.setScalar(d.on ? 1 : 1e-5); dm.updateMatrix(); el.setMatrixAt(i, dm.matrix);
    }
    el.instanceMatrix.needsUpdate = true;
    am.update(Isat() * c.frac, dt); vm.update(P.U, dt);
  });
  lab.view('Фотоэлемент (жақыннан)', { target: C.clone(), r: 0.32, th: -0.5, ph: 1.35 });
  wiresSet(); update(); lab.play();
}
