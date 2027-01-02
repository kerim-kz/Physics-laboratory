// Кулон заңы: оқшаулағыш штативке жібек жіппен ілінген екі жеңіл шарик (фольгамен қапталған). Зарядтар өзгергенде шариктер
// тербеліп, жаңа тепе-теңдікке келеді: tg α = F/(mg), F = k|q₁q₂|/r². Әр аттас зарядталған шариктер тиіп кетсе, зарядтары теңеседі.
// Динамика: әр шарик — математикалық маятник: mLθ″ = F⃗·τ⃗ − mg sin θ − bLθ′. Жорамалдар: m = 2 г, L = 30 см, шарик радиусы 1 см,
// ауаның кедергісі b = 0,004 кг/с (тербеліс бірнеше секундта басылады).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { coulombF, coulombEq, G_EARTH } from '../physics.js';

export const meta = {
  title: 'Кулон заңы: зарядталған шариктердің өзара әрекеттесуі',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.3, 0), r: 0.78, th: 0.0, ph: 1.45 },
  tip: 'Зарядтардың шамасы мен таңбасын өзгерт · әр аттас зарядтарда шариктер тиіп кетуі мүмкін — сонда не болады?',
};
const Y = TABLE_Y, L = 0.3, M = 0.002, RB = 0.01, B = 0.004, TOP = Y + 0.52;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'q1', label: 'Сол жақ шариктің заряды q₁', min: -60, max: 60, step: 5, value: 50, unit: 'нКл', digits: 0 },
    { type: 'range', key: 'q2', label: 'Оң жақ шариктің заряды q₂', min: -60, max: 60, step: 5, value: 50, unit: 'нКл', digits: 0 },
    { type: 'range', key: 'd', label: 'Ілу нүктелерінің арақашықтығы d', min: 4, max: 20, step: 1, value: 4, unit: 'см', digits: 0 },
    { type: 'check', key: 'forces', label: 'Күштерді көрсету: қызыл — F, көк — mg, сұр — T (1 мН — 6 мм)', value: true },
    { type: 'button', key: 'ground', label: 'Шариктерді разрядтау (жерге қосу)' },
  ], changed);
  const S = { th: [0, 0], w: [0, 0], msg: '', msgT: 0 };
  const pos = (i) => { const s = i ? 1 : -1, th = S.th[i]; return new THREE.Vector3(s * (P.d / 200 + L * Math.sin(th)), TOP - L * Math.cos(th), 0); };
  const force = () => { const a = pos(0), b = pos(1), r = a.distanceTo(b); return { r, F: coulombF(P.q1 * 1e-9, P.q2 * 1e-9, r), u: b.clone().sub(a).divideScalar(r) }; };
  lab.readouts([
    { key: 'F', label: 'Кулон күші F = k|q₁q₂|/r²', unit: 'мН', digits: 3 },
    { key: 'r', label: 'Шариктер центрлерінің арақашықтығы r', unit: 'см', digits: 1 },
    { key: 'a', label: 'Жіптің тіктен ауытқуы α', unit: '°', digits: 1 },
    { key: 'tg', label: 'Тексеру: tg α және F/(mg)' },
    { key: 'kind', label: 'Өзара әрекеттесу' },
    { key: 'N', label: 'q₁-дегі артық (жетіспейтін) электрондар саны', digits: 0 },
    { key: 'msg', label: 'Хабар' },
  ], () => {
    const f = force(), a = (Math.abs(S.th[1]) * 180) / Math.PI;
    return { F: Math.abs(f.F) * 1000, r: f.r * 100, a, tg: `${fmt(Math.tan(Math.abs(S.th[1])), 3)} ≈ ${fmt(Math.abs(f.F) / (M * G_EARTH), 3)}`, kind: P.q1 * P.q2 > 0 ? 'тебіледі (аттас зарядтар)' : P.q1 * P.q2 < 0 ? 'тартылады (әр аттас зарядтар)' : 'әрекеттеспейді (бір шарик зарядсыз)', N: Math.abs(P.q1) * 1e-9 / 1.602e-19, msg: S.msg || '—' };
  });
  lab.charts();
  const ch = lab.chart({ title: 'Кулон күшінің арақашықтыққа тәуелділігі (қазіргі зарядтар үшін)', x: { label: 'r, см', min: 0, max: 30 }, y: { label: 'F, мН', min: 0, minSpan: 0.5 }, series: [{ name: 'F = k|q₁q₂|/r²', color: '#1f6feb', width: 2 }, { name: 'Қазіргі күй', color: '#d2382b', dots: true, width: 0 }] });
  lab.note('Шарик тыныштықта болғанда оған үш күш әсер етеді: ауырлық күші mg, жіптің керілу күші T және Кулон күші F. Олардың қосындысы нөлге тең болғандықтан tg α = F/(mg). Арақашықтықты 2 есе азайтсаң, күш 4 есе артады. Әр аттас зарядталған шариктер бір-біріне тиіп кетсе, заряд екеуіне тең бөлінеді: q = (q₁ + q₂)/2.');

  // ---------- штатив: табан, екі тірек, оқшаулағыш (органикалық шыны) көлденең білік ----------
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.16), lab.MAT.painted(0x2b3138, 0.45)); base.position.set(0, Y + 0.01, -0.02); lab.add(base);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, TOP - Y + 0.02, 16), lab.MAT.metal('steel')); p.position.set(s * 0.28, (Y + TOP + 0.02) / 2, -0.02); lab.add(p); }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 24), new THREE.MeshPhysicalMaterial({ color: 0xdce9ee, transparent: true, opacity: 0.55, roughness: 0.1, clearcoat: 1 }));
  bar.rotation.z = Math.PI / 2; bar.position.set(0, TOP + 0.008, -0.02); lab.add(bar);
  const hooks = [0, 1].map(() => { const h = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.0012, 8, 20), lab.MAT.metal('brass')); lab.add(h); return h; });
  lab.tag(bar, 'Оқшаулағыш білік (органикалық шыны)', new THREE.Vector3(0.2, 0.03, 0));
  // шариктер мен жіптер
  const threadM = lab.MAT.thread();
  const balls = [0, 1].map((i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(RB, 40, 28), new THREE.MeshPhysicalMaterial({ color: 0xd9dde1, metalness: 0.85, roughness: 0.35, emissive: 0x000000 }));
    const th = new THREE.Mesh(new THREE.CylinderGeometry(0.0004, 0.0004, 1, 6), threadM);
    lab.add(m, th); const t = lab.tag(m, '', new THREE.Vector3(0, -0.035, 0)); return { m, th, t, i };
  });
  const arF = [0, 1].map(() => { const a = I.arrow({ color: 0xd2382b, radius: 0.0014 }); lab.add(a.group); return a; });
  const arG = [0, 1].map(() => { const a = I.arrow({ color: 0x1f5fd1, radius: 0.0022 }); lab.add(a.group); return a; });
  const arT = [0, 1].map(() => { const a = I.arrow({ color: 0x5b6670, radius: 0.0022 }); lab.add(a.group); return a; });
  const gTag = lab.tag(balls[0].m, 'mg', new THREE.Vector3(0.012, -0.07, 0));
  // миллиметрлік сызғыш (артта, қашықтықты өлшеуге)
  const rl = I.ruler({ length: 0.4, width: 0.03, vertical: false }); rl.group.position.set(-0.2, TOP - L - 0.04, -0.045); lab.add(rl.group);

  function step(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.002)), h = dt / n;
    for (let k = 0; k < n; k++) {
      const f = force(), Fv = f.u.clone().multiplyScalar(f.F); // шарик 2-ге әсер ететін күш (тебілуде сыртқа)
      for (let i = 0; i < 2; i++) {
        const th = S.th[i], s = i ? 1 : -1, tau = new THREE.Vector3(s * Math.cos(th), Math.sin(th), 0), Fi = i ? Fv : Fv.clone().negate();
        const acc = (Fi.dot(tau) - M * G_EARTH * Math.sin(th) - B * L * S.w[i]) / (M * L);
        S.w[i] += acc * h; S.th[i] += S.w[i] * h;
      }
      const f2 = force();
      if (f2.r < 2 * RB) { // шариктер тиісті: серпімсіз соқтығыс + зарядтардың теңесуі
        const q = (P.q1 + P.q2) / 2;
        if (P.q1 !== q || P.q2 !== q) { lab.setP('q1', Math.round(q * 10) / 10); lab.setP('q2', Math.round(q * 10) / 10); S.msg = `шариктер тиісті: зарядтар теңесті, әрқайсысында ${fmt(q, 1)} нКл`; }
        const m0 = (S.w[0] + S.w[1]) / 2; S.w = [m0 * 0.3, m0 * 0.3];
        // түйіскен күйден сәл ажырату
        const need = 2 * RB - f2.r + 1e-5; S.th[0] += need / (2 * L); S.th[1] += need / (2 * L);
      }
    }
  }
  lab.onStep(step);
  lab.onFrame(() => {
    for (const b of balls) {
      const p = pos(b.i), hk = new THREE.Vector3((b.i ? 1 : -1) * (P.d / 200), TOP, 0), q = b.i ? P.q2 : P.q1;
      b.m.position.copy(p); hooks[b.i].position.copy(hk).add(new THREE.Vector3(0, 0.002, 0));
      const mid = hk.clone().add(p).multiplyScalar(0.5), len = hk.distanceTo(p) - RB;
      b.th.position.copy(hk.clone().lerp(p, (len / 2) / hk.distanceTo(p))); b.th.scale.y = len; b.th.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), hk.clone().sub(p).normalize()); void mid;
      b.m.material.emissive.setHex(q > 0 ? 0x5a0c06 : q < 0 ? 0x061c5a : 0x000000);
      b.t.set(`${q > 0 ? '+' : q < 0 ? '−' : ''}${fmt(Math.abs(q), Math.abs(q) % 1 ? 1 : 0)} нКл`);
    }
    const f = force(), sc = 6; // күш масштабы: 1 мН → 6 мм
    for (let i = 0; i < 2; i++) {
      const p = pos(i), Fi = f.u.clone().multiplyScalar(i ? f.F : -f.F), dir = Fi.clone().normalize();
      arF[i].set(p.clone().add(dir.multiplyScalar(RB)), Fi, sc); arG[i].set(p.clone().add(new THREE.Vector3(0, -RB, 0)), new THREE.Vector3(0, -M * G_EARTH, 0), sc);
      const hk = new THREE.Vector3((i ? 1 : -1) * (P.d / 200), TOP, 0), T = Fi.clone().add(new THREE.Vector3(0, -M * G_EARTH, 0)).negate(); // тепе-теңдікте T = −(F + mg)
      const tu = hk.clone().sub(p).normalize(); arT[i].set(p.clone().add(tu.clone().multiplyScalar(RB)), tu.multiplyScalar(T.dot(tu)), sc);
      for (const a of [arF[i], arG[i], arT[i]]) a.group.visible = a.group.visible && P.forces;
    }
    gTag.hidden = !P.forces;
    ch.set(1, [[f.r * 100, Math.abs(f.F) * 1000]]);
  });
  function curve() {
    const pts = []; for (let r = 1; r <= 30; r += 0.5) pts.push([r, Math.abs(coulombF(P.q1 * 1e-9, P.q2 * 1e-9, r / 100)) * 1000]);
    ch.set(0, pts.filter((p) => p[1] < 60));
  }
  function changed(key) {
    if (key === 'ground') { lab.setP('q1', 0); lab.setP('q2', 0); S.msg = 'шариктер разрядталды: зарядтар жерге кетті'; }
    else if (key === 'q1' || key === 'q2') S.msg = '';
    curve(); lab.play();
  }
  function init() {
    const e = coulombEq({ q1: P.q1 * 1e-9, q2: P.q2 * 1e-9, d: P.d / 100, L, m: M, rb: RB });
    S.th = [e.th, e.th]; S.w = [0, 0]; S.msg = ''; curve();
  }
  lab.onReset(() => { init(); lab.play(); });
  lab.view('Жақыннан', { target: new THREE.Vector3(0, TOP - L - 0.01, 0), r: 0.28, th: 0.0, ph: 1.52 });
  init(); lab.play();
}
