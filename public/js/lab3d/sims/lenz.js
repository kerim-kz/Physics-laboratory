// Ленц ережесі: ине үстінде еркін айналатын жеңіл алюминий иінтірек, ұштарында тұтас және кесігі бар сақиналар.
// Магнитті тұтас сақинаға жақындатқанда сақина тебіледі, алыстатқанда соңынан ереді; кесігі бар сақинада ток жоқ — әсер жоқ.
// Модель: Φ(z) — полюстер моделі (physics.js: lenzFlux), ℰ = −dΦ/dt, I = ℰ/R (R = 0,57 мОм, алюминий жолақ 3×2 мм),
// F = (∂Φ/∂z)²(ż − ẋ)/R; иінтірек: I_b·θ̈ = F·a·cos θ − c·θ̇. Сақина индуктивтілігі ескерілмейді (L/R ~ 0,2 мс).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { LENZ, lenzFlux, lenzForce } from '../physics.js';

export const meta = {
  title: 'Ленц ережесі',
  view: { target: new THREE.Vector3(0.1, TABLE_Y + 0.17, 0.08), r: 0.6, th: 0.3, ph: 1.15 },
  tip: 'Магнитті тышқанмен сақинаға кіргізіп-шығар (немесе «Автоматты қозғалыс») · тұтас сақина магниттен қашады, кесігі бар сақина қозғалмайды',
};
const Y = TABLE_Y + 0.2, Z0 = 0.25, ZMIN = 0.015;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'ring', label: 'Магнит жақындайтын сақина', value: 'solid', options: [['solid', 'Тұтас сақина'], ['cut', 'Кесігі бар сақина']] },
    { type: 'select', key: 'pole', label: 'Сақинаға қараған полюс', value: 'N', options: [['N', 'Солтүстік (N)'], ['S', 'Оңтүстік (S)']] },
    { type: 'check', key: 'auto', label: 'Автоматты қозғалыс (кіргізу–шығару)', value: true },
    { type: 'range', key: 'sp', label: 'Магниттің жылдамдығы', min: 0.1, max: 1.5, step: 0.05, value: 0.6, unit: 'м/с', digits: 2, when: (p) => p.auto },
  ], (k) => { if (k === 'ring' || k === 'pole') reset(); });
  const S = { t: 0, th: 0, w: 0, z: Z0, zd: 0, ph: 0, r: {}, tgt: Z0 };
  const pole = () => (P.pole === 'N' ? 1 : -1), solid = () => P.ring === 'solid', side = () => (solid() ? 1 : -1);
  lab.readouts([
    { key: 'd', label: 'Магнит ұшынан сақинаға дейін', unit: 'см', digits: 1 },
    { key: 'phi', label: 'Сақина арқылы магнит ағыны Φ', unit: 'мкВб', digits: 2 },
    { key: 'emf', label: 'Индукция ЭҚК-і ℰ = −ΔΦ/Δt', unit: 'мВ', digits: 3 },
    { key: 'I', label: 'Сақинадағы ток I = ℰ/R', unit: 'А', digits: 3 },
    { key: 'F', label: 'Сақинаға күш F', unit: 'мН', digits: 3 },
    { key: 'act', label: 'Сақина' },
  ], () => {
    const r = S.r, rel = S.zd - S.xd;
    const act = !solid() ? 'қозғалмайды — кесік болғандықтан ток жоқ' : Math.abs(r.F || 0) < 2e-5 ? 'ток жоқ (ағын өзгермейді)' : rel < 0 ? 'тебіледі (ағынның өсуіне қарсы)' : 'магниттің соңынан тартылады (ағынның кемуіне қарсы)';
    return { d: (S.z - LENZ.Lm / 2 - S.x) * 100, phi: S.ph * 1e6, emf: (r.emf || 0) * 1e3, I: r.I || 0, F: (r.F || 0) * 1e3 * side(), act };
  });
  lab.charts();
  const ch = lab.chart({ title: 'Ағын мен индукция ЭҚК-і', x: { label: 't, с', min: 0, window: 8 }, y: { label: 'Φ (мкВб), ℰ (мВ)', sym: true, minSpan: 20 }, series: [{ name: 'Φ, мкВб', color: '#1f5fd1', width: 2 }, { name: 'ℰ × 20, мВ', color: '#d2382b', width: 2 }] });
  const chX = lab.chart({ title: 'Магнит пен сақинаның орны', x: { label: 't, с', min: 0, window: 8 }, y: { label: 'x, см', minSpan: 5 }, series: [{ name: 'магниттің ұшы', color: '#c62828', width: 2 }, { name: 'сақина', color: '#8a94a0', width: 2 }] });
  lab.note('Ленц ережесі: индукциялық ток өзін тудырған магнит ағынының өзгерісіне қарсы әрекет ететін магнит өрісін туғызады. Магнит жақындағанда ағын өседі — сақина магнитпен аттас полюсті болып, тебіледі; магнит алыстағанда ағын кемиді — сақина магнитті «ұстап қалуға» тырысып, соңынан ереді. Кесігі бар сақинада тұйық тізбек жоқ: ЭҚК пайда болады, бірақ ток жүрмейді, сондықтан күш те жоқ. Бұл — энергияның сақталу заңының салдары. Автоматты режимде әр циклдің басында иінтірек қолмен бастапқы орнына қойылады (нақты құралда ол еркін айналады).');

  // ---------- ине тірегі, иінтірек, сақиналар ----------
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.02, 40), lab.MAT.painted(0x2f3a44, 0.5)); base.position.set(0, TABLE_Y + 0.01, 0); lab.add(base);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, Y - TABLE_Y - 0.02, 16), lab.MAT.metal('steel')); post.position.set(0, (Y + TABLE_Y) / 2, 0); lab.add(post);
  const needle = new THREE.Mesh(new THREE.ConeGeometry(0.004, 0.015, 16), lab.MAT.metal('steel')); needle.position.set(0, Y + 0.002, 0); lab.add(needle);
  const rocker = new THREE.Group(); rocker.position.set(0, Y + 0.01, 0); lab.add(rocker);
  const alu = new THREE.MeshStandardMaterial({ color: 0xd9dee3, metalness: 0.75, roughness: 0.28 });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.003, 2 * (LENZ.arm - LENZ.a)), alu); rocker.add(bar);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 16), lab.MAT.metal('brass')); rocker.add(cap);
  const ringGeo = (cut) => new THREE.TorusGeometry(LENZ.a, 0.0022, 12, 64, cut ? Math.PI * 2 - 0.35 : Math.PI * 2);
  const mkRing = (z, cut) => { const m = new THREE.Mesh(ringGeo(cut), alu); m.rotation.y = Math.PI / 2; if (cut) m.rotation.x = 0.175 + Math.PI / 2; m.position.set(0, 0, z); m.castShadow = true; rocker.add(m); return m; };
  const rSolid = mkRing(LENZ.arm, false), rCut = mkRing(-LENZ.arm, true);
  lab.tag(rSolid, 'Тұтас сақина', new THREE.Vector3(0, 0.04, 0)); lab.tag(rCut, 'Кесігі бар сақина', new THREE.Vector3(0, 0.04, 0));
  // индукциялық ток (сары нүктелер) және сақинаның «полюстері»
  const NQ = 14, qd = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0025, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd33a }), NQ); qd.frustumCulled = false; rSolid.add(qd);
  const ringPole = lab.tag(rSolid, '', new THREE.Vector3(0.0, -0.045, 0));
  const handT = lab.tag(rocker, 'иінтірек қолмен орнына қойылуда', new THREE.Vector3(0, 0.07, 0));
  // магнит және оның бағыттауышы
  const mag = I.barMagnet({ L: LENZ.Lm, T: 0.014 }); lab.add(mag.group);
  const vA = I.arrow({ color: 0x2fa84f, radius: 0.0022 }), fA = I.arrow({ color: 0xd2382b, radius: 0.0026 }); lab.add(vA.group, fA.group);
  const magT = lab.tag(mag.group, 'Жолақ магнит', new THREE.Vector3(0, 0.035, 0));
  lab.draggable(mag.group, { normal: new THREE.Vector3(0, 1, 0), onStart() { if (P.auto) { P.auto = false; lab.setP('auto', false); } }, onDrag(p) { S.tgt = Math.min(0.3, Math.max(ZMIN, p.x - S.x)); } });

  const rz = () => side() * LENZ.arm;
  function reset() { Object.assign(S, { t: 0, th: 0, w: 0, z: Z0, zd: 0, x: 0, xd: 0, ph: lenzFlux(Z0, pole()), r: {}, tgt: Z0 }); ch.clear(); chX.clear(); }
  reset();
  lab.onStep((dt) => {
    const n = Math.max(1, Math.ceil(dt / 0.0005)), h = dt / n;
    for (let k = 0; k < n; k++) {
      S.t += h;
      // магниттің қозғалысы (сақина координатасына қатысты z)
      let zT;
      if (P.auto) { const span = Z0 - ZMIN, per = (2 * span) / P.sp + 2.0, u = S.t % per, tt = Math.max(0, u - 1.0); zT = tt < span / P.sp ? Z0 - P.sp * tt : Math.max(ZMIN, ZMIN + P.sp * (tt - span / P.sp)); if (u > per - 1.0) zT = Z0; zT = Math.min(Z0, zT); S.hand = u < 0.8 && Math.abs(S.th) > 0.002; if (S.hand) { S.th *= 1 - Math.min(1, 6 * h); S.w = 0; } }
      else zT = S.tgt;
      const zAbs = zT, zdAbs = (zAbs - (S.zAbs ?? zAbs)) / h; S.zAbs = zAbs; S.zdw = zdAbs;
      // сақина координатасы: x = a·sin θ (тұтас), −a·sin θ (кесігі бар)
      S.x = side() * LENZ.arm * Math.sin(S.th);
      S.xd = side() * LENZ.arm * Math.cos(S.th) * S.w;
      S.z = zAbs - S.x; S.zd = zdAbs - S.xd;
      S.r = lenzForce(S.z, S.zd, 0, pole(), solid());
      // F сақинаға x бағытында: F = −I·∂Φ/∂z (z = x_магнит − x_сақина)
      const Fx = S.r.F, tau = side() * Fx * LENZ.arm * Math.cos(S.th);
      S.w += ((tau - LENZ.c * S.w) / LENZ.Ib) * h; S.th = Math.max(-0.6, Math.min(0.6, S.th + S.w * h));
      if (Math.abs(S.th) >= 0.6) S.w = 0;
      S.ph = lenzFlux(S.z, pole());
    }
    ch.push(0, S.t, S.ph * 1e6); ch.push(1, S.t, (S.r.emf || 0) * 1e3 * 20);
    chX.push(0, S.t, (S.zAbs - LENZ.Lm / 2) * 100); chX.push(1, S.t, S.x * 100);
  });
  const dm = new THREE.Object3D();
  lab.onFrame((rdt, t) => {
    rocker.rotation.y = S.th;
    // магнит сақина осінде, сақинаның бастапқы орнына қатысты
    const zr = rz(), ax = new THREE.Vector3(1, 0, 0), zAbs = S.zAbs ?? Z0;
    mag.group.position.set(zAbs, Y + 0.01, zr); mag.group.rotation.y = P.pole === 'N' ? Math.PI : 0;
    vA.set(new THREE.Vector3(zAbs + LENZ.Lm / 2 + 0.01, Y + 0.01, zr), ax.clone().multiplyScalar(S.zdw || 0), 0.05);
    const rw = (solid() ? rSolid : rCut).getWorldPosition(new THREE.Vector3());
    fA.set(rw.clone().add(new THREE.Vector3(0, 0.03, 0)), ax.clone().multiplyScalar(S.r.F || 0), 20);
    // ток нүктелері
    const I0 = solid() ? S.r.I || 0 : 0; S.qa = (S.qa || 0) + I0 * rdt * 2;
    for (let k = 0; k < NQ; k++) { const a = (k / NQ) * Math.PI * 2 + S.qa; dm.position.set(LENZ.a * Math.cos(a), LENZ.a * Math.sin(a), 0); dm.scale.setScalar(Math.abs(I0) > 0.02 ? 1 : 0.0001); dm.updateMatrix(); qd.setMatrixAt(k, dm.matrix); }
    qd.instanceMatrix.needsUpdate = true;
    // сақинаның магнитке қараған беті: ағын өссе — магнитпен аттас полюс (тебілу)
    const near = P.pole, opp = near === 'N' ? 'S' : 'N';
    ringPole.set(!solid() || Math.abs(I0) < 0.02 ? '' : `магнитке қараған беті: ${S.zd < 0 ? near : opp} полюс`); ringPole.hidden = !solid() || Math.abs(I0) < 0.02;
    magT.set(`Жолақ магнит (${P.pole} полюсі сақинаға қарай)`);
    handT.hidden = !S.hand;
  });
}
