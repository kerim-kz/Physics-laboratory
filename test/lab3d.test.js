// 3D зертхананың физикалық ядросын теориялық формулалармен салыстыру (браузерсіз, таза Node).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  G_EARTH, integrate, rk4, pendulum, periodSmall, periodExact, periodPhysical, springOsc, springPeriod,
  submerged, hungBody, apparentWeight, floatFraction, circuit, lampR, periodMeter, kSeries, kParallel, linfit,
} from '../public/js/lab3d/physics.js';

// Берілген туынды функциясымен модельдеп, периодты periodMeter арқылы «өлшейді» (оқушы секундомермен өлшейтіндей)
function measure(f, y0, { dt = 0.002, tMax = 30, idx = 0, sign = 1 } = {}) {
  const pm = periodMeter(); let y = y0, t = 0;
  while (t < tMax) { y = integrate(f, t, y, dt, 0.001); t += dt; pm.push(t, sign * y[idx]); }
  return { T: pm.T, n: pm.n, y };
}
const rel = (a, b) => Math.abs(a - b) / Math.abs(b);

describe('сандық интегралдау', () => {
  test('RK4 гармоникалық осцилляторда энергияны сақтайды (10 период, қате < 1e-6)', () => {
    const f = (t, [x, v]) => [v, -x];
    let y = [1, 0];
    for (let i = 0; i < 62832; i++) y = rk4(f, 0, y, 0.001);
    assert.ok(Math.abs(0.5 * (y[0] ** 2 + y[1] ** 2) - 0.5) < 1e-6);
  });
});

describe('математикалық маятник', () => {
  test('кіші амплитуда (2°): T = 2π√(l/g), қате < 0,1 %', () => {
    const L = 1, f = pendulum({ L, g: G_EARTH, m: 0.1, r: 1e-4, air: false });
    const { T } = measure(f, [2 * Math.PI / 180, 0]);
    assert.ok(rel(T, periodSmall(L, G_EARTH)) < 1e-3, `T = ${T}`);
  });
  test('үлкен амплитуда (60°): эллипстік интегралдағы дәл период, қате < 0,05 %', () => {
    const L = 0.8, th0 = Math.PI / 3, f = pendulum({ L, g: G_EARTH, m: 0.1, r: 1e-4, air: false });
    const { T } = measure(f, [th0, 0]);
    assert.ok(rel(T, periodExact(L, G_EARTH, th0)) < 5e-4, `T = ${T}, дәл = ${periodExact(L, G_EARTH, th0)}`);
    assert.ok(T > periodSmall(L, G_EARTH) * 1.06); // 60°-та период ~7 %-ға ұзарады
  });
  test('физикалық маятник (шар r = 3 см): T = 2π√((l² + 0,4r²)/(gl))', () => {
    const L = 0.3, r = 0.03, f = pendulum({ L, g: G_EARTH, m: 0.2, r, air: false });
    const { T } = measure(f, [1 * Math.PI / 180, 0]);
    assert.ok(rel(T, periodPhysical(L, G_EARTH, r)) < 1e-3);
  });
  test('Айда период √(9,81/1,62) ≈ 2,46 есе ұзақ', () => {
    assert.ok(Math.abs(periodSmall(1, 1.62) / periodSmall(1, 9.81) - Math.sqrt(9.81 / 1.62)) < 1e-12);
  });
  test('ауа кедергісімен амплитуда баяу кемиді, бірақ энергия өспейді', () => {
    const f = pendulum({ L: 1, m: 0.03, r: 0.0125, air: true });
    const E = ([th, w]) => 0.5 * w * w + G_EARTH * (1 - Math.cos(th));
    let y = [0.3, 0], t = 0, prev = E(y);
    for (let i = 0; i < 100; i++) { y = integrate(f, t, y, 0.2); t += 0.2; const e = E(y); assert.ok(e <= prev + 1e-9); prev = e; }
    assert.ok(prev < E([0.3, 0]) * 0.999);
  });
});

describe('серіппелі маятник және Гук заңы', () => {
  test('T = 2π√(m/k): m = 0,2 кг, k = 40 Н/м', () => {
    const f = springOsc({ k: 40, m: 0.2, b: 0, area: 0 });
    const { T } = measure(f, [0.05, 0]);
    assert.ok(rel(T, springPeriod(40, 0.2)) < 1e-3);
  });
  test('серіппенің өз массасы m_с/3 ретінде қосылады', () => {
    const f = springOsc({ k: 25, m: 0.1, ms: 0.03, b: 0, area: 0 });
    const { T } = measure(f, [0.03, 0]);
    assert.ok(rel(T, 2 * Math.PI * Math.sqrt(0.11 / 25)) < 1e-3);
  });
  test('период амплитудаға тәуелді емес (изохрондылық)', () => {
    const a = measure(springOsc({ k: 40, m: 0.3, b: 0, area: 0 }), [0.01, 0]).T;
    const b = measure(springOsc({ k: 40, m: 0.3, b: 0, area: 0 }), [0.09, 0]).T;
    assert.ok(rel(a, b) < 1e-3);
  });
  test('серіппелерді жалғау: тізбектей 1/k = 1/k₁ + 1/k₂, параллель k₁ + k₂', () => {
    assert.equal(kSeries(40, 40), 20); assert.equal(kParallel(40, 60), 100);
    assert.ok(Math.abs(kSeries(30, 60) - 20) < 1e-12);
  });
  test('F(Δl) нүктелерінің түзу сызығы k-ны береді', () => {
    const k = 55, xs = [0.01, 0.02, 0.035, 0.05], ys = xs.map((x) => k * x);
    const fit = linfit(xs, ys);
    assert.ok(Math.abs(fit.k - k) < 1e-9 && Math.abs(fit.b) < 1e-9);
  });
});

describe('Архимед заңы', () => {
  const beaker = { H0: 0.08, A: Math.PI * 0.05 ** 2, a: Math.PI * 0.02 ** 2, h: 0.064 };
  test('батқан көлем ыдыстағы деңгейді a·s/A-ға көтереді', () => {
    const r = submerged({ ...beaker, yb: 0.05 });
    assert.ok(r.s > 0 && r.s < beaker.h);
    assert.ok(Math.abs(r.H - (beaker.H0 + (beaker.a * r.s) / beaker.A)) < 1e-12);
    assert.ok(Math.abs(r.H - (0.05 + r.s)) < 1e-12); // дененің табаны + батқан биіктік = сұйық деңгейі
    assert.ok(Math.abs(r.V - beaker.a * r.s) < 1e-15);
  });
  test('толық батқан алюминий: динамометр P = mg − ρ_с g V', () => {
    const V = beaker.a * beaker.h, m = 2700 * V, k = 50, top = 0.1; // ілмек тепе-теңдікте дене түбінен ~1 см жоғары
    const f = hungBody({ k, m, rhoL: 1000, ...beaker, top, bSpring: 0.6 * Math.sqrt(k * m) });
    let y = [0.03, 0];
    for (let i = 0; i < 4000; i++) y = integrate(f, 0, y, 0.002);
    const sub = submerged({ ...beaker, yb: y[0] });
    assert.ok(y[0] > 0.001, 'дене ыдыс түбіне тимеуі керек');
    assert.equal(sub.s, beaker.h);
    const P = k * (top - y[0] - beaker.h);
    assert.ok(Math.abs(P - apparentWeight(m, 1000, V)) < 1e-4, `P = ${P}`);
  });
  test('қарағай суда жүзеді: батқан бөлігі ρ_дене/ρ_сұйық', () => {
    const V = beaker.a * beaker.h, m = 500 * V;
    const f = hungBody({ k: 50, m, rhoL: 1000, ...beaker, top: 0, hooked: false });
    let y = [0.03, 0];
    for (let i = 0; i < 20000; i++) y = integrate(f, 0, y, 0.002);
    const sub = submerged({ ...beaker, yb: y[0] });
    assert.ok(Math.abs(sub.V / V - floatFraction(500, 1000)) < 2e-3, `үлес = ${sub.V / V}`);
  });
  test('темір суда батады, сынапта жүзеді', () => {
    assert.equal(floatFraction(7800, 1000), 1);
    assert.ok(Math.abs(floatFraction(7800, 13600) - 0.5735) < 1e-3);
  });
});

describe('Ом заңы', () => {
  test('идеал жағдайда I = U/R', () => {
    const c = circuit({ E: 6, r: 0, RA: 0, RV: 1e12, Rrh: 0, load: 'res', R: 10 });
    assert.ok(Math.abs(c.I - 0.6) < 1e-9 && Math.abs(c.U - 6) < 1e-9);
  });
  test('ішкі кедергі мен амперметр ескерілгенде: I = ℰ/(R + r + R_A + R_рх)', () => {
    const c = circuit({ E: 4, r: 0.2, RA: 0.05, RV: 1e12, Rrh: 5, load: 'res', R: 10 });
    assert.ok(Math.abs(c.I - 4 / 15.25) < 1e-9);
    assert.ok(Math.abs(c.U - 10 * c.I) < 1e-9);
  });
  test('вольтметр кедергісі өлшенген R-ді аздап кемітеді: R_өлш = R·R_V/(R + R_V)', () => {
    const c = circuit({ E: 12, R: 100, RV: 1e4 });
    assert.ok(Math.abs(c.Rmeas - (100 * 1e4) / (100 + 1e4)) < 1e-9);
  });
  test('шам: U = I·R(U) шарты орындалады, ВАС иілген (R өседі)', () => {
    const a = circuit({ E: 2, load: 'lamp' }), b = circuit({ E: 10, load: 'lamp' });
    for (const c of [a, b]) assert.ok(Math.abs(c.IL * lampR(c.U) - c.U) < 1e-6);
    assert.ok(b.U / b.IL > a.U / a.IL * 1.5);
  });
});
