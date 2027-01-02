// Ядролық реакциялар: зарядтық (Z) және массалық (A) сандардың сақталуы, энергетикалық шығым Q = (Σm_баст − Σm_соң)·c²
// (physics.js: reactionQ; атомдық массалар, м.а.б.). Ядролар нуклондардың тығыз шоғыры ретінде (p — қызыл, n — сұр) көрсетілген;
// өлшемдері r ∝ A^(1/3), қозғалыс жылдамдықтары көрнекі (масштабсыз).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { NUCL, reactionQ } from '../physics.js';

const RX = {
  ruth: ['Резерфорд, 1919: азоттан протон алу', ['n14', 'a'], ['o17', 'p']],
  chad: ['Чедвик, 1932: нейтронның ашылуы', ['be9', 'a'], ['c12', 'n']],
  fis: ['Уран-235-тің бөлінуі', ['u235', 'n'], ['ba141', 'kr92', 'n', 'n', 'n']],
  dt: ['Термоядролық синтез: дейтерий + тритий', ['d', 't'], ['a', 'n']],
  li: ['Кокрофт — Уолтон, 1932: литийдің ыдырауы', ['li7', 'p'], ['a', 'a']],
  alpha: ['Радийдің α-ыдырауы', ['ra226'], ['rn222', 'a']],
  beta: ['Көміртек-14-тің β-ыдырауы', ['c14'], ['n14', 'e']],
};
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', SUB = '₀₁₂₃₄₅₆₇₈₉', sup = (n) => String(n).split('').map((c) => SUP[c]).join(''), sub = (n) => (n < 0 ? '₋' : '') + String(Math.abs(n)).split('').map((c) => SUB[c]).join('');
const label = (k) => { const [s, Z, A] = NUCL[k]; return k === 'e' ? '⁰₋₁e' : `${sup(A)}${sub(Z)}${s}`; };
const C0 = new THREE.Vector3(0, TABLE_Y + 0.36, -0.05), RN = 0.0062;

export const meta = {
  title: 'Ядролық реакциялар: сақталу заңдары',
  view: { target: C0.clone(), r: 0.68, th: 0.0, ph: 1.4 },
  tip: 'Реакцияны таңдап, «Бастау» бас · реакцияға дейінгі және кейінгі Z мен A қосындыларын салыстыр · ойын режимінде «?» бөлшекті тап',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'rx', label: 'Реакция', value: 'ruth', options: Object.keys(RX).map((k) => [k, RX[k][0]]) },
    { type: 'check', key: 'quiz', label: 'Ойын: бір өнімді жасыру («?» бөлшекті тап)', value: false },
  ], () => init());
  const S = { t: 0, done: false };
  const q = () => reactionQ(RX[P.rx][1], RX[P.rx][2]);
  const hide = () => P.quiz && S.t < 2.39;
  lab.readouts([
    { key: 'eq', label: 'Теңдеу' },
    { key: 'Z', label: 'ΣZ: дейін → кейін' },
    { key: 'A', label: 'ΣA: дейін → кейін' },
    { key: 'dm', label: 'Масса өзгерісі Σm_баст − Σm_соң', unit: 'м.а.б.', digits: 6 },
    { key: 'Q', label: 'Энергетикалық шығым Q', unit: 'МэВ', digits: 2 },
    { key: 'kind', label: 'Реакция түрі' },
  ], () => {
    const c = q(), r = RX[P.rx];
    const eq = r[1].map(label).join(' + ') + ' → ' + r[2].map((k, i) => (hide() && i === 0 ? '?' : label(k))).join(' + ');
    if (hide()) return { eq, Z: `${c.Z0} → ?`, A: `${c.A0} → ?`, dm: null, Q: null, kind: 'ойын: «?» бөлшекті тап (Z мен A сақталады)' };
    return { eq, Z: `${c.Z0} → ${c.Z1}`, A: `${c.A0} → ${c.A1}`, dm: c.dm, Q: c.Q, kind: c.Q > 0 ? 'энергия бөлінеді (экзотермиялық)' : 'энергия жұтылады (эндотермиялық)' };
  });
  lab.note('Кез келген ядролық реакцияда электр заряды (зарядтық сандардың қосындысы ΣZ) және нуклондар саны (массалық сандардың қосындысы ΣA) сақталады. Бұл белгісіз бөлшекті анықтауға мүмкіндік береді. Реакция өнімдерінің массасы бастапқы бөлшектердің массасынан аз болса, айырма энергияға айналады: Q = Δm·c², 1 м.а.б. ↔ 931,5 МэВ. Мысалы, D + T синтезінде ≈ 17,6 МэВ, ал ²³⁵U бөлінуінде ≈ 170–200 МэВ энергия бөлінеді (өнімдердің нақты жиынына байланысты).');

  // ---------- вакуум камерасы ----------
  const dome = I.spaceDome({ R: 0.42, center: C0, stars: 200, seed: 17 }); lab.add(dome.group);
  const MAXN = 520, geo = new THREE.SphereGeometry(RN, 12, 9), nuc = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.05 }), MAXN); nuc.frustumCulled = false; lab.add(nuc);
  const flashT = lab.MAT.drawTexture(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,250,210,1)'); g.addColorStop(0.35, 'rgba(255,220,120,0.6)'); g.addColorStop(1, 'rgba(255,200,80,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashT.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); flash.position.copy(C0); lab.add(flash);
  const eqT = lab.tag(new THREE.Object3D(), '', C0.clone().add(new THREE.Vector3(0, 0.24, 0)));
  const tags = Array.from({ length: 8 }, () => lab.tag(new THREE.Object3D(), '', new THREE.Vector3()));
  // тығыз шоғыр: ГЦК тор нүктелері центрден қашықтығы бойынша
  const LAT = []; const a = 2 * RN * 1.02 * Math.SQRT2;
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) for (let k = -5; k <= 5; k++) for (const [u, v, w] of [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]]) LAT.push(new THREE.Vector3((i + u) * a, (j + v) * a, (k + w) * a));
  LAT.sort((p, q2) => p.lengthSq() - q2.lengthSq());
  const shapes = {};
  function shape(k) {
    if (shapes[k]) return shapes[k];
    const [, Z, A] = NUCL[k];
    if (k === 'e') return (shapes[k] = { pts: [new THREE.Vector3()], isP: [null], r: RN * 0.5 });
    const pts = LAT.slice(0, A), cen = pts.reduce((s, p) => s.clone().add(p), new THREE.Vector3()).divideScalar(A), pp = pts.map((p) => p.clone().sub(cen));
    let sd = A * 31 + Z; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const idx = pp.map((_, i) => i).sort(() => rnd() - 0.5), isP = Array(A).fill(false); idx.slice(0, Z).forEach((i) => (isP[i] = true));
    return (shapes[k] = { pts: pp, isP, r: Math.max(RN, pp.reduce((m, p) => Math.max(m, p.length()), 0) + RN) });
  }
  const RED = new THREE.Color(0xd2382b), GRAY = new THREE.Color(0x8d99a6), BLUE = new THREE.Color(0x3f8fff), dm = new THREE.Object3D();
  let bodies = [];
  function init() {
    S.t = 0; S.done = false;
    const r = RX[P.rx], bf = r[1], af = r[2];
    // бастапқы: 1 бөлшек — центрде; 2 бөлшек — сол және оң жақтан жақындайды (ауыры баяу)
    bodies = [];
    bf.forEach((k, i) => { const sh = shape(k), dir = bf.length === 1 ? 0 : i === 0 ? 1 : -1; bodies.push({ k, sh, phase: 0, from: C0.clone().add(new THREE.Vector3(-dir * 0.3, 0, 0)), to: C0.clone().add(new THREE.Vector3(-dir * sh.r * 0.6, 0, 0)), spin: new THREE.Euler(0.3 * i, 0.5 * i, 0) }); });
    // өнімдер: импульс сақталатындай бағыттар (жеңілдері жылдам)
    const n = af.length;
    af.forEach((k, i) => { const sh = shape(k), ang = (i / n) * Math.PI * 2 + 0.4, A = Math.max(0.5, NUCL[k][2]), sp = 0.32 / Math.sqrt(A) + 0.03; bodies.push({ k, sh, phase: 1, dir: new THREE.Vector3(Math.cos(ang), Math.sin(ang) * 0.6, Math.sin(ang) * 0.4).normalize(), sp, spin: new THREE.Euler(i, i * 0.7, 0), idx: i }); });
    eqT.set(bf.map(label).join(' + ') + '  →  ' + af.map((k, i) => (P.quiz && i === 0 ? '?' : label(k))).join(' + '));
    render();
  }
  function render() {
    const t = S.t, pre = t < 1, k1 = Math.min(1, t); let n = 0;
    tags.forEach((g) => (g.hidden = true));
    bodies.forEach((b) => {
      if ((b.phase === 0) !== pre) return;
      let c;
      if (b.phase === 0) c = b.from.clone().lerp(b.to, k1 * k1 * (3 - 2 * k1));
      else { const tt = t - 1; c = C0.clone().addScaledVector(b.dir, Math.min(0.3, b.sp * tt + b.sh.r * 0.5)); }
      const rot = new THREE.Quaternion().setFromEuler(b.spin);
      b.sh.pts.forEach((p, i) => { if (n >= MAXN) return; dm.position.copy(p).applyQuaternion(rot).add(c); dm.scale.setScalar(b.k === 'e' ? 0.5 : 1); dm.updateMatrix(); nuc.setMatrixAt(n, dm.matrix); nuc.setColorAt(n, b.k === 'e' ? BLUE : b.sh.isP[i] ? RED : GRAY); n++; });
      const tg = b.phase === 0 ? tags[bodies.indexOf(b)] : tags[2 + b.idx];
      if (tg) { tg.hidden = false; tg.offset.copy(c).add(new THREE.Vector3(0, b.sh.r + 0.02, 0)); tg.set(b.phase === 1 && b.idx === 0 && hide() ? '?' : label(b.k)); }
    });
    nuc.count = n; nuc.instanceMatrix.needsUpdate = true; if (nuc.instanceColor) nuc.instanceColor.needsUpdate = true;
    const f = t >= 1 ? Math.max(0, 1 - (t - 1) * 2.5) : 0; flash.visible = f > 0; flash.scale.setScalar(0.05 + 0.35 * f); flash.material.opacity = f;
    if (!hide()) eqT.set(RX[P.rx][1].map(label).join(' + ') + '  →  ' + RX[P.rx][2].map(label).join(' + '));
  }
  lab.onStep((dt) => { if (S.done) init(); S.t = Math.min(2.4, S.t + dt * 0.8); render(); if (S.t >= 2.4) { S.done = true; lab.pause(); } });
  init();
}
