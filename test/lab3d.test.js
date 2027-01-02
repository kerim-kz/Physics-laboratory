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

// ================= 2-топ =================
import { frictionStep, inclineAccel, fallBody, snell, fresnelR, thinLens } from '../public/js/lab3d/physics.js';

describe('үйкеліс', () => {
  const opt = { m: 2, muS: 0.4, muK: 0.3 };
  test('F ≤ μ_т N болса, білікше қозғалмайды, үйкеліс F-ке тең', () => {
    const r = frictionStep([0, 0], 0.01, { ...opt, F: 7.8 });
    assert.equal(r.moving, false); assert.equal(r.y[1], 0); assert.ok(Math.abs(Math.abs(r.f) - 7.8) < 1e-12);
  });
  test('F > μ_т N: сырғанау, a = (F − μ_с N)/m', () => {
    let y = [0, 0], t = 0;
    for (let i = 0; i < 500; i++) { y = frictionStep(y, 0.002, { ...opt, F: 8 }).y; t += 0.002; }
    const a = (8 - 0.3 * 2 * G_EARTH) / 2;
    assert.ok(rel(y[1], a * t) < 1e-9 && rel(y[0], (a * t * t) / 2) < 1e-6);
  });
  test('тарту тоқтаса, білікше s = v²/(2μg) жолдан кейін тоқтайды', () => {
    let y = [0, 0.5], moving = true, n = 0;
    while (moving && n++ < 1e5) { const r = frictionStep(y, 0.001, { ...opt, F: 0 }); y = r.y; moving = r.moving; }
    assert.ok(rel(y[0], 0.25 / (2 * 0.3 * G_EARTH)) < 1e-6);
  });
});

describe('көлбеу жазықтық', () => {
  test('a = g(sin α − μ cos α), tg α ≤ μ болса — тыныштық', () => {
    const a = (30 * Math.PI) / 180;
    assert.ok(Math.abs(inclineAccel(a, 0.3) - G_EARTH * (0.5 - 0.3 * Math.cos(a))) < 1e-12);
    assert.equal(inclineAccel((15 * Math.PI) / 180, 0.3), 0);
    assert.equal(inclineAccel(Math.atan(0.3), 0.3), 0);
  });
});

describe('еркін түсу', () => {
  const fallTime = (f, h) => { let y = [0, 0], t = 0; const dt = 1e-4; while (y[0] < h) { y = rk4(f, t, y, dt); t += dt; } return t; };
  test('ауасыз t = √(2h/g)', () => {
    const t = fallTime(fallBody({ m: 0.1, r: 0.02, air: false }), 1.2);
    assert.ok(Math.abs(t - Math.sqrt(2.4 / G_EARTH)) < 2e-4);
  });
  test('ауада қағаз шар тастан кеш түседі, бірақ шекті жылдамдықтан асып кетпейді', () => {
    const stone = fallTime(fallBody({ m: 0.1, r: 0.02 }), 1.2), paper = fallTime(fallBody({ m: 0.004, r: 0.03, cd: 0.5 }), 1.2);
    assert.ok(paper > stone * 1.03 && stone < Math.sqrt(2.4 / G_EARTH) * 1.005);
    let y = [0, 0]; const f = fallBody({ m: 0.004, r: 0.03, cd: 0.5 });
    for (let i = 0; i < 20000; i++) y = rk4(f, 0, y, 1e-3);
    const vt = Math.sqrt((2 * 0.004 * G_EARTH) / (1.2 * 0.5 * Math.PI * 0.03 ** 2)); // квадраттық кедергі ғана
    assert.ok(y[1] < vt && y[1] > vt * 0.97);
  });
});

describe('жарықтың сынуы', () => {
  test('n₁ sin α = n₂ sin β', () => {
    const a = (40 * Math.PI) / 180, { b } = snell(1, 1.5, a);
    assert.ok(Math.abs(Math.sin(a) - 1.5 * Math.sin(b)) < 1e-12);
  });
  test('шыны → ауа: шекті бұрыш arcsin(1/1,5) = 41,8°, одан асса толық ішкі шағылу', () => {
    assert.ok(Math.abs((snell(1.5, 1, 0.1).crit * 180) / Math.PI - 41.81) < 0.01);
    assert.equal(snell(1.5, 1, (45 * Math.PI) / 180).tir, true);
    assert.equal(fresnelR(1.5, 1, (45 * Math.PI) / 180), 1);
  });
  test('Френель: тік түскенде R = ((n₁ − n₂)/(n₁ + n₂))², Брюстер бұрышында R_p = 0', () => {
    assert.ok(Math.abs(fresnelR(1, 1.5, 0) - 0.04) < 1e-12);
    const aB = Math.atan(1.5), { b } = snell(1, 1.5, aB), rs = (Math.cos(aB) - 1.5 * Math.cos(b)) / (Math.cos(aB) + 1.5 * Math.cos(b));
    assert.ok(Math.abs(fresnelR(1, 1.5, aB) - (rs * rs) / 2) < 1e-12);
  });
});

describe('жұқа линза', () => {
  test('F = 6 см, d = 15 см: f = 10 см, Γ = −2/3 (шын, төңкерілген)', () => {
    const c = thinLens(0.06, 0.15);
    assert.ok(Math.abs(c.f - 0.1) < 1e-12 && Math.abs(c.G + 2 / 3) < 1e-12 && c.real);
  });
  test('d < F: жорамал, тура, үлкейген; шашыратқыш линзада әрдайым жорамал, кішірейген', () => {
    const a = thinLens(0.06, 0.04); assert.ok(!a.real && a.G > 1 && Math.abs(a.f + 0.12) < 1e-12);
    const b = thinLens(-0.06, 0.15); assert.ok(!b.real && b.G > 0 && b.G < 1);
  });
  test('d = 2F болса, f = 2F, Γ = −1', () => {
    const c = thinLens(0.05, 0.1); assert.ok(Math.abs(c.f - 0.1) < 1e-12 && Math.abs(c.G + 1) < 1e-12);
  });
});

// ================= 3-топ =================
import { atwood, leverEq, leverAccel, cartHanging, fullCircuit } from '../public/js/lab3d/physics.js';

describe('Атвуд машинасы', () => {
  test('жеңіл блок: a = (m₁ − m₂)g/(m₁ + m₂), T = 2m₁m₂g/(m₁ + m₂)', () => {
    const { a, T1, T2 } = atwood({ m1: 0.3, m2: 0.2 });
    assert.ok(rel(a, (0.1 * G_EARTH) / 0.5) < 1e-12 && rel(T1, (2 * 0.06 * G_EARTH) / 0.5) < 1e-12 && rel(T1, T2) < 1e-12);
  });
  test('массалы блок (диск) үдеуді азайтады: a = (m₁ − m₂)g/(m₁ + m₂ + M/2), T₁ − T₂ = (M/2)a', () => {
    const { a, T1, T2 } = atwood({ m1: 0.3, m2: 0.2, Mp: 0.4 });
    assert.ok(rel(a, (0.1 * G_EARTH) / 0.7) < 1e-12 && rel(T1 - T2, 0.2 * a) < 1e-9);
  });
});

describe('иінтірек', () => {
  const base = { mb: 0.3, L: 1.24, e: 0.018 };
  test('M₁ = M₂ болса, тепе-теңдік бұрышы 0 және көлденең күйде үдеу жоқ', () => {
    assert.equal(leverEq({ ...base, m1: 1, l1: 0.4, m2: 2, l2: 0.2 }), 0);
    assert.ok(Math.abs(leverAccel(0, 0, { ...base, m1: 1, l1: 0.4, m2: 2, l2: 0.2 })) < 1e-12);
  });
  test('ауырлау жақ төмен бұрылады, бұрылған иінтірек қайта көлденеңге оралуға ұмтылады', () => {
    assert.ok(leverAccel(0, 0, { ...base, m1: 1, l1: 0.4, m2: 2, l2: 0.3 }) > 0);
    assert.ok(leverAccel(0.1, 0, { ...base, m1: 1, l1: 0.3, m2: 1, l2: 0.3 }) < 0);
  });
});

describe('арбаша мен асылған жүк', () => {
  test('үйкеліссіз: a = mg/(M + m), датчик күші T = Ma', () => {
    const { a, T } = cartHanging({ M: 0.8, m: 0.08 });
    assert.ok(rel(a, (0.08 * G_EARTH) / 0.88) < 1e-12 && rel(T, 0.8 * a) < 1e-12);
  });
  test('үйкеліспен: T − μMg = Ma, mg − T = ma', () => {
    const { a, T } = cartHanging({ M: 0.8, m: 0.08, mu: 0.003 });
    assert.ok(Math.abs(T - 0.003 * 0.8 * G_EARTH - 0.8 * a) < 1e-12 && Math.abs(0.08 * G_EARTH - T - 0.08 * a) < 1e-12);
  });
});

describe('толық тізбек', () => {
  test('I = ε/(R + r), U = ε − Ir, εI = I²R + I²r', () => {
    const c = fullCircuit({ E: 12, r: 1, R: 5 });
    assert.ok(rel(c.I, 2) < 1e-12 && rel(c.U, 12 - 2 * 1) < 1e-12 && rel(c.Ptot, c.Pout + 4 * 1) < 1e-12);
  });
  test('пайдалы қуат R = r болғанда ең үлкен: P_max = ε²/(4r)', () => {
    let best = 0, Rb = 0;
    for (let R = 0; R <= 50; R += 0.01) { const p = fullCircuit({ E: 12, r: 1, R }).Pout; if (p > best) { best = p; Rb = R; } }
    assert.ok(Math.abs(Rb - 1) < 0.011 && rel(best, 36) < 1e-6);
  });
});

// ================= 4-топ =================
import { resistorPair, mixTemp, calorimeter, hydraulic, uTubeH1, uTubeOmega, pulleyForce } from '../public/js/lab3d/physics.js';

describe('резисторларды жалғау', () => {
  test('тізбектей: R = R₁ + R₂, ток бірдей, U = U₁ + U₂', () => {
    const c = resistorPair({ U: 12, R1: 4, R2: 8, mode: 'series' });
    assert.ok(rel(c.R, 12) < 1e-12 && rel(c.I1, c.I2) < 1e-12 && rel(c.U1 + c.U2, 12) < 1e-12 && rel(c.U1 / c.U2, 0.5) < 1e-12);
  });
  test('параллель: 1/R = 1/R₁ + 1/R₂, I = I₁ + I₂, R жалпы ең кіші кедергіден кіші', () => {
    const c = resistorPair({ U: 12, R1: 4, R2: 8, mode: 'parallel' });
    assert.ok(rel(1 / c.R, 1 / 4 + 1 / 8) < 1e-12 && rel(c.I, c.I1 + c.I2) < 1e-12 && c.R < 4 && rel(c.P, 54) < 1e-12);
  });
});

describe('жылу балансы', () => {
  test('соңғы температура: c₁m₁(θ − t₁) + c₂m₂(θ − t₂) = 0', () => {
    const C1 = 4200 * 0.5, C2 = 920 * 0.5, th = mixTemp(C1, 20, C2, 80);
    assert.ok(Math.abs(C1 * (th - 20) + C2 * (th - 80)) < 1e-9 && Math.abs(th - 30.78) < 0.01);
  });
  test('шығынсыз калориметрде температуралар θ-ға ұмтылады, Q₁ = Q₂ әр сәтте', () => {
    const C1 = 2100, C2 = 460, f = calorimeter({ C1, C2, k: 10 });
    let y = [20, 80];
    for (let i = 0; i < 20000; i++) { y = rk4(f, 0, y, 0.05); const q1 = C1 * (y[0] - 20), q2 = C2 * (80 - y[1]); assert.ok(Math.abs(q1 - q2) < 1e-6); }
    assert.ok(Math.abs(y[0] - mixTemp(C1, 20, C2, 80)) < 1e-6 && Math.abs(y[1] - y[0]) < 1e-6);
  });
  test('жылу шығынымен су бөлме температурасына қарай суыйды', () => {
    const f = calorimeter({ C1: 2100, C2: 460, k: 10, k0: 0.3, Troom: 20 });
    let y = [20, 80]; for (let i = 0; i < 20000; i++) y = rk4(f, 0, y, 0.05);
    assert.ok(y[0] < mixTemp(2100, 20, 460, 80) - 0.5);
  });
});

describe('гидравликалық пресс', () => {
  test('F₂/F₁ = S₂/S₁, жұмыс сақталады: F₁h₁ = F₂h₂', () => {
    const c = hydraulic({ S1: 5e-4, S2: 2e-2, F1: 50, h1: 0.1 });
    assert.ok(rel(c.p, 1e5) < 1e-12 && rel(c.F2, 2000) < 1e-12 && rel(50 * 0.1, c.F2 * c.h2) < 1e-12);
  });
});

describe('қатынас ыдыстар', () => {
  test('ρ₁h₁ = ρ₂h₂: 12 см майға (920) 11,04 см су, 12 см суға 0,88 см сынап', () => {
    assert.ok(Math.abs(uTubeH1(1000, 920, 0.12) - 0.1104) < 1e-12 && Math.abs(uTubeH1(13600, 1000, 0.12) - 0.12 / 13.6) < 1e-12);
  });
  test('U-түтіктегі сұйық бағанының периоды T = 2π√(L/2g)', () => {
    assert.ok(rel((2 * Math.PI) / uTubeOmega(0.5, 9.81), 2 * Math.PI * Math.sqrt(0.5 / (2 * 9.81))) < 1e-12);
  });
});

describe('блоктар', () => {
  test('n тармақ: F = P/n; жылжымалы блоктың массасы ПӘК-ті азайтады', () => {
    assert.ok(rel(pulleyForce({ m: 1, n: 1 }), G_EARTH) < 1e-12 && rel(pulleyForce({ m: 1, n: 4 }), G_EARTH / 4) < 1e-12);
    const F = pulleyForce({ m: 1, n: 4, mMov: 0.2 }), eta = (1 * G_EARTH * 0.1) / (F * 4 * 0.1);
    assert.ok(Math.abs(eta - 1 / 1.2) < 1e-12);
  });
});

// ================= 5-топ =================
import { collide, projectile, ballFlight, electromagnet, heatSubstance, rc } from '../public/js/lab3d/physics.js';

describe('соқтығысу', () => {
  test('серпімді: импульс пен энергия сақталады; массалары тең болса жылдамдықтар алмасады', () => {
    const { u1, u2 } = collide({ m1: 1, v1: 0.6, m2: 1, v2: -0.5, e: 1 });
    assert.ok(Math.abs(u1 + 0.5) < 1e-12 && Math.abs(u2 - 0.6) < 1e-12);
    const c = collide({ m1: 1.3, v1: 0.8, m2: 0.7, v2: -0.2, e: 1 });
    assert.ok(Math.abs(1.3 * c.u1 + 0.7 * c.u2 - (1.3 * 0.8 - 0.7 * 0.2)) < 1e-12 && Math.abs(1.3 * c.u1 ** 2 + 0.7 * c.u2 ** 2 - (1.3 * 0.64 + 0.7 * 0.04)) < 1e-12);
  });
  test('серпімсіз: бірге қозғалады u = (m₁v₁ + m₂v₂)/(m₁ + m₂)', () => {
    const { u1, u2 } = collide({ m1: 1, v1: 0.6, m2: 2, v2: 0, e: 0 });
    assert.ok(Math.abs(u1 - 0.2) < 1e-12 && Math.abs(u2 - 0.2) < 1e-12);
  });
});

describe('көкжиекке бұрыш жасай лақтыру', () => {
  test('h₀ = 0 болса L = v₀²sin2α/g, ең алыс 45°-та', () => {
    const p = projectile({ v0: 3, a: Math.PI / 4, g: 9.81 });
    assert.ok(rel(p.L, 9 / 9.81) < 1e-12);
  });
  test('ауа кедергісінсіз интегралдау формуламен сәйкес келеді', () => {
    const v0 = 3, a = Math.PI / 6, h0 = 0.95, th = projectile({ v0, a, h0 });
    const f = ballFlight({ m: 0.064, r: 0.0125, air: false });
    let y = [0, h0, v0 * Math.cos(a), v0 * Math.sin(a)], t = 0;
    while (y[1] > 0) { y = rk4(f, t, y, 1e-4); t += 1e-4; }
    assert.ok(Math.abs(t - th.T) < 2e-4 && Math.abs(y[0] - th.L) < 1e-3);
  });
});

describe('электромагнит', () => {
  test('өзекпен I·N артқан сайын қыстырғыш көбейеді, өзексіз бірде-біреуі көтерілмейді', () => {
    const n = (N, I, core = true) => electromagnet({ N, I, core }).n;
    assert.ok(n(50, 1) <= n(100, 1) && n(100, 1) < n(200, 1) && n(100, 2) > n(100, 1) && n(200, 2, false) === 0);
  });
  test('қанығу: B өсуі баяулайды, B < B_s', () => {
    const B = (I) => electromagnet({ N: 200, I }).B;
    assert.ok(B(2) < 1.6 && B(2) - B(1.5) < B(1) - B(0.5));
  });
});

describe('меншікті жылусыйымдылық', () => {
  test('Δt = Q/(cm)', () => {
    assert.ok(Math.abs(heatSubstance(5200, { c: 4200, m: 0.2 }) - (20 + 5200 / 840)) < 1e-12);
  });
  test('мұз: 0 °C-та балқу кезінде температура тұрақты, одан кейін су ретінде қызады', () => {
    const o = { c: 2100, m: 0.2, t0: -20, ice: true };
    assert.ok(heatSubstance(8400, o) === 0 && heatSubstance(8400 + 30000, o) === 0 && Math.abs(heatSubstance(8400 + 66000 + 8400, o) - 10) < 1e-9);
  });
});

describe('RC тізбегі', () => {
  test('t = τ: зарядталу 63,2 %, разрядталу 36,8 %; I(0) = E/R', () => {
    const p = { E: 9, R: 1e4, C: 5e-4 };
    assert.ok(Math.abs(rc({ ...p, t: 5 }).U / 9 - (1 - Math.exp(-1))) < 1e-12);
    assert.ok(Math.abs(rc({ ...p, t: 5, mode: 'discharge', U0: 9 }).U / 9 - Math.exp(-1)) < 1e-12);
    assert.ok(rel(rc({ ...p, t: 0 }).I, 9e-4) < 1e-12);
  });
});

// ================= 6-топ =================
import { transformer, coilFlux, cauchy, prismDev, prismMinDev, twoSources, jouleLenz, MU0 as MU0_ } from '../public/js/lab3d/physics.js';

describe('трансформатор', () => {
  test('U₂ = U₁N₂/N₁; P₁ = P₂/η', () => {
    const t = transformer({ U1: 12, N1: 400, N2: 100, Rl: 10, eta: 0.96 });
    assert.ok(Math.abs(t.U2 - 3) < 1e-12 && Math.abs(t.I2 - 0.3) < 1e-12 && Math.abs(t.I1 * 12 * 0.96 - t.P2) < 1e-12);
  });
  test('жүктемесіз: екінші реттік ток 0', () => {
    assert.equal(transformer({ U1: 12, N1: 100, N2: 800, Rl: Infinity }).I2, 0);
  });
});

describe('электромагниттік индукция', () => {
  const o = { m: 3.67, l: 0.08, a: 0.027, Lc: 0.06, N: 200 };
  test('dΦ/dd аналитикалық туындысы сандық туындымен сәйкес', () => {
    for (const d of [-0.12, -0.05, 0.01, 0.07]) { const h = 1e-6, num = (coilFlux({ ...o, d: d + h }).phi - coilFlux({ ...o, d: d - h }).phi) / (2 * h); assert.ok(Math.abs(num - coilFlux({ ...o, d }).dphi) < 1e-6 * Math.max(1, Math.abs(num))); }
  });
  test('ағын симметриялы, ортада максимум, ЭҚК N-ге пропорционал', () => {
    const f = (d, N = 200) => coilFlux({ ...o, d, N });
    assert.ok(Math.abs(f(0.05).phi - f(-0.05).phi) < 1e-15 && f(0).phi > f(0.03).phi && Math.abs(f(0).dphi) < 1e-15);
    assert.ok(Math.abs(f(0.04, 400).dphi - 2 * f(0.04).dphi) < 1e-12);
  });
  test('жіңішке орам, нүктелік диполь шегі: Φ = μ₀ma²/(2(a² + z²)^{3/2})', () => {
    const a = 0.03, z = 0.1, m = 1, r = coilFlux({ d: z, m, l: 1e-4, a, Lc: 1e-4, N: 1 });
    assert.ok(rel(r.phi, (MU0_ * m * a * a) / (2 * (a * a + z * z) ** 1.5)) < 1e-6);
  });
});

describe('призмадағы дисперсия', () => {
  test('крон шыны, 589 нм: n ≈ 1,517; ең кіші ауытқуда δ формуламен дәл', () => {
    const n = cauchy(1.5046, 0.0042, 589), A = Math.PI / 3;
    assert.ok(Math.abs(n - 1.5167) < 1e-3);
    const i = Math.asin(n * Math.sin(A / 2)), d = prismDev({ n, A, i });
    assert.ok(Math.abs(d.dev - prismMinDev(n, A)) < 1e-12 && Math.abs(d.r1 - A / 2) < 1e-12);
  });
  test('күлгін қызылдан көбірек ауытқиды; δ(i) минимумы δ_min-ға тең', () => {
    const A = Math.PI / 3, nr = cauchy(1.5046, 0.0042, 700), nv = cauchy(1.5046, 0.0042, 400), i = 50 * Math.PI / 180;
    assert.ok(prismDev({ n: nv, A, i }).dev > prismDev({ n: nr, A, i }).dev);
    let mn = Infinity; for (let k = 20; k < 89; k += 0.01) { const r = prismDev({ n: nr, A, i: k * Math.PI / 180 }); if (!r.tir) mn = Math.min(mn, r.dev); }
    assert.ok(Math.abs(mn - prismMinDev(nr, A)) < 1e-6);
  });
  test('толық ішкі шағылу: алмас, кіші түсу бұрышы', () => {
    assert.ok(prismDev({ n: 2.42, A: Math.PI / 3, i: 0.2 }).tir);
  });
});

describe('Кирхгоф ережелері', () => {
  test('түйін ережесі, екі контур ережесі және қуат балансы', () => {
    for (const p of [{ E1: 9, E2: 4.5, R1: 4, R2: 6, R3: 10 }, { E1: 2, E2: 12, R1: 1, R2: 20, R3: 3 }]) {
      const c = twoSources(p);
      assert.ok(Math.abs(c.I1 + c.I2 - c.I3) < 1e-12);
      assert.ok(Math.abs(c.I1 * p.R1 + c.I3 * p.R3 - p.E1) < 1e-12 && Math.abs(c.I2 * p.R2 + c.I3 * p.R3 - p.E2) < 1e-12);
      assert.ok(Math.abs(p.E1 * c.I1 + p.E2 * c.I2 - (c.I1 ** 2 * p.R1 + c.I2 ** 2 * p.R2 + c.I3 ** 2 * p.R3)) < 1e-9);
    }
  });
});

describe('Джоуль–Ленц заңы', () => {
  test('Q = I²Rt; тізбектей Q₁/Q₂ = R₁/R₂; Δt = Q/(cm + C)', () => {
    const r = jouleLenz({ U: 12, R1: 4, R2: 2, t: 300, m: 0.15, Ccal: 80 });
    assert.ok(Math.abs(r.I - 2) < 1e-12 && Math.abs(r.Q1 - 4800) < 1e-9 && Math.abs(r.Q1 / r.Q2 - 2) < 1e-12);
    assert.ok(Math.abs(r.T1 - (20 + 4800 / 710)) < 1e-9);
  });
  test('ток екі есе артса, жылу төрт есе артады', () => {
    const a = jouleLenz({ U: 6, R1: 3, R2: 3, t: 100, m: 0.2 }), b = jouleLenz({ U: 12, R1: 3, R2: 3, t: 100, m: 0.2 });
    assert.ok(Math.abs(b.Q1 / a.Q1 - 4) < 1e-12);
  });
});

// ================= 7-топ =================
import { damped, dampedX, generator, electroK, FARADAY, grating, integrate as integrate7 } from '../public/js/lab3d/physics.js';

describe('еркін өшетін тербелістер', () => {
  test('аналитикалық x(t) қозғалыс теңдеуін сандық шешіммен сәйкес (периодты, апериодты, кризистік)', () => {
    for (const b of [0.25, 0.9, 9, 4]) { // 4 кг/с — m = 0,2, k = 20 үшін кризистік: b = 2√(mk)
      const m = 0.2, k = 20, f = (t, [x, v]) => [v, (-k * x - b * v) / m];
      let y = [0.06, 0], t = 0;
      for (let i = 0; i < 2000; i++) { y = integrate7(f, t, y, 0.001, 0.0002); t += 0.001; }
      assert.ok(Math.abs(y[0] - dampedX({ m, k, b, x0: 0.06, t })) < 1e-6, `b = ${b}`);
    }
  });
  test('период T = 2π/√(ω₀² − γ²) және декремент δ = γT; көрші амплитудалар қатынасы e^δ', () => {
    const p = { m: 0.2, k: 20, b: 0.25 }, d = damped(p);
    assert.ok(Math.abs(d.T - 0.62955) < 1e-4 && Math.abs(d.dec - 0.39347) < 1e-4 && d.regime === 'periodic');
    // бір периодтан кейін (тыныштықтан босатылған жүк) ығысу дәл e^(−δ) есе кемиді
    const x0 = dampedX({ ...p, x0: 0.06, t: 0 }), x1 = dampedX({ ...p, x0: 0.06, t: d.T });
    assert.ok(Math.abs(x0 / x1 - Math.exp(d.dec)) < 1e-9);
  });
  test('балда γ > ω₀ — апериодты, кризистік шек b = 2√(mk)', () => {
    assert.equal(damped({ m: 0.2, k: 20, b: 9 }).regime, 'aperiodic');
    assert.equal(damped({ m: 0.2, k: 20, b: 4 }).regime, 'critical');
  });
});

describe('айнымалы ток генераторы', () => {
  test('E_m = NBSω; e = −N dΦ/dt', () => {
    const p = { N: 100, B: 0.2, S: 0.02, nu: 0.5 };
    assert.ok(Math.abs(generator({ ...p, t: 0 }).Em - 100 * 0.2 * 0.02 * Math.PI) < 1e-12);
    for (const t of [0.1, 0.37, 1.2]) {
      const h = 1e-6, dphi = (generator({ ...p, t: t + h }).phi - generator({ ...p, t: t - h }).phi) / (2 * h);
      assert.ok(Math.abs(generator({ ...p, t }).e + p.N * dphi) < 1e-6);
    }
  });
});

describe('электролиз', () => {
  test('k = M/(zF): мыс 0,329, күміс 1,118, мырыш 0,339 мг/Кл', () => {
    assert.ok(Math.abs(electroK(0.063546, 2) * 1e6 - 0.3293) < 1e-4);
    assert.ok(Math.abs(electroK(0.107868, 1) * 1e6 - 1.1180) < 1e-4);
    assert.ok(Math.abs(electroK(0.06538, 2) * 1e6 - 0.3388) < 1e-4);
  });
  test('m = kIt: 2 А, 16 мин — 0,632 г мыс', () => {
    assert.ok(Math.abs(electroK(0.063546, 2) * 2 * 960 * 1000 - 0.632) < 1e-3);
    assert.equal(FARADAY, 96485);
  });
});

describe('дифракциялық тор', () => {
  test('d sin φ = kλ және x = L tg φ; k_max = ⌊d/λ⌋', () => {
    const g = grating({ d: 1e-3 / 300, lam: 650e-9, L: 0.5 });
    assert.equal(g.kmax, 5);
    for (const o of g.orders) { assert.ok(Math.abs((1e-3 / 300) * Math.sin(o.phi) - o.k * 650e-9) < 1e-15); assert.ok(Math.abs(o.x - 0.5 * Math.tan(o.phi)) < 1e-12); }
    assert.ok(Math.abs(g.orders.find((o) => o.k === 1).x - 0.0994) < 1e-4);
  });
  test('d/λ бүтін сан болса, ол рет экранға шықпайды (φ = 90°)', () => {
    assert.equal(grating({ d: 2e-6, lam: 500e-9, L: 1 }).kmax, 3);
  });
});

// ================= 8-топ =================
import { rollAccel, acPower, rlc, poleField, venturi, thinWingLift } from '../public/js/lab3d/physics.js';

describe('науадағы шар', () => {
  test('a = (5/7) g sin α; h = 12 см, l = 1,2 м, s = 0,9 м — t = 1,603 с', () => {
    const a = rollAccel(0.1);
    assert.ok(Math.abs(a - (5 / 7) * 9.81 * 0.1) < 1e-12);
    assert.ok(Math.abs(Math.sqrt((2 * 0.9) / a) - 1.603) < 1e-3);
  });
});

describe('айнымалы ток қуаты', () => {
  test('p = ui-дің бір периодтағы орташасы P = UI cos φ; φ = ±90° — P = 0', () => {
    for (const phi of [0, Math.PI / 6, -Math.PI / 3, Math.PI / 2]) {
      let s = 0; const n = 20000; for (let k = 0; k < n; k++) s += acPower({ U: 220, I: 2, phi, t: (0.02 * k) / n }).p;
      assert.ok(Math.abs(s / n - 440 * Math.cos(phi)) < 1e-6, `φ = ${phi}`);
    }
    const c = acPower({ U: 220, I: 2, phi: Math.PI / 6 });
    assert.ok(Math.abs(c.P ** 2 + c.Q ** 2 - c.S ** 2) < 1e-6);
  });
});

describe('кернеулер резонансы', () => {
  test('ν₀ = 1/(2π√LC), резонанста Z = R және U_L = Q·U', () => {
    const p = { U: 10, R: 10, L: 0.2, C: 20e-6 }, nu0 = rlc({ ...p, nu: 80 }).nu0;
    assert.ok(Math.abs(nu0 - 79.577) < 1e-3);
    const r = rlc({ ...p, nu: nu0 });
    assert.ok(Math.abs(r.Z - 10) < 1e-9 && Math.abs(r.UL - r.Q * 10) < 1e-9 && Math.abs(r.phi) < 1e-9);
  });
  test('ток резонанста ең үлкен', () => {
    const p = { U: 10, R: 10, L: 0.2, C: 20e-6 }, nu0 = rlc({ ...p, nu: 1 }).nu0, I0 = rlc({ ...p, nu: nu0 }).I;
    for (const nu of [20, 60, 79, 81, 100, 300]) assert.ok(rlc({ ...p, nu }).I < I0);
  });
});

describe('тұрақты магнит', () => {
  test('жолақ магниттің осінде өріс N-нен сыртқа, бүйірінде S-ке қарай (N → S бағытына қарсы)', () => {
    const poles = [{ x: 0.05, y: 0, z: 0, q: 1 }, { x: -0.05, y: 0, z: 0, q: -1 }];
    assert.ok(poleField(poles, 0.12, 0, 0)[0] > 0 && poleField(poles, -0.12, 0, 0)[0] > 0);
    assert.ok(poleField(poles, 0, 0, 0.06)[0] < 0);
  });
  test('алыста өріс диполь сияқты 1/r³ кемиді', () => {
    const poles = [{ x: 0.005, y: 0, z: 0, q: 1 }, { x: -0.005, y: 0, z: 0, q: -1 }];
    const b1 = poleField(poles, 1, 0, 0, 0)[0], b2 = poleField(poles, 2, 0, 0, 0)[0];
    assert.ok(Math.abs(b1 / b2 - 8) < 0.01);
  });
});

describe('Бернулли теңдеуі', () => {
  test('S₁v₁ = S₂v₂, Δh = v₁²((S₁/S₂)² − 1)/(2g)', () => {
    const c = venturi({ v1: 0.6, ratio: 2.5 });
    assert.ok(Math.abs(c.v2 - 1.5) < 1e-12 && Math.abs(c.dp - 945) < 1e-9);
    assert.ok(Math.abs(c.dh - (0.36 * (6.25 - 1)) / (2 * 9.81)) < 1e-12);
  });
  test('жұқа профиль: F = 2πα·ρv²S/2, F ∝ v²', () => {
    const F = thinWingLift({ v: 12, alpha: (6 * Math.PI) / 180, S: 0.032 });
    assert.ok(Math.abs(F - 1.8196) < 1e-3);
    assert.ok(Math.abs(thinWingLift({ v: 24, alpha: 0.1, S: 0.03 }) / thinWingLift({ v: 12, alpha: 0.1, S: 0.03 }) - 4) < 1e-12);
  });
});

// ================= 9-топ =================
import { adcQuantize, aliasFreq, gasCompress, bindingEnergy, semfPerNucleon, planck, rayleighJeans, WIEN_B, SIGMA_SB, bohrE, bohrR, bohrTransition } from '../public/js/lab3d/physics.js';

describe('аналогты-сандық түрлендіргіш', () => {
  test('n разрядта 2ⁿ деңгей, шеткі кернеулер 0…0 және 1…1 кодтарына сәйкес', () => {
    assert.equal(adcQuantize(-1, 3).code, '000'); assert.equal(adcQuantize(1, 3).code, '111'); assert.equal(adcQuantize(1, 8).level, 255);
    assert.equal(adcQuantize(0.3, 3).code, '101');
  });
  test('кванттау қателігі қадамның жартысынан аспайды', () => {
    for (let v = -1; v <= 1; v += 0.001) assert.ok(Math.abs(v - adcQuantize(v, 4).q) <= 1 / 15 + 1e-12);
  });
  test('алиасинг: f_д < 2f болса, жиілік |f − k·f_д|-ға айналады', () => {
    assert.equal(aliasFreq(4, 20), 4); assert.equal(aliasFreq(4, 6), 2); assert.equal(aliasFreq(9, 10), 1);
  });
});

describe('адиабаталық процесс', () => {
  test('pVᵞ = const және TV^(γ−1) = const; V₁/V = 12 — t ≈ 519 °C', () => {
    const a = gasCompress({ r: 12 });
    assert.ok(Math.abs(a.p - 101.3e3 * 12 ** 1.4) < 1e-6 && Math.abs(a.T - 273 - 518.66) < 0.01);
    assert.ok(Math.abs((a.p / 12) / a.T - 101.3e3 / 293) < 1e-9); // pV/T = const
  });
  test('изотермалық сығуда T өзгермейді, p = p₀·r', () => {
    const b = gasCompress({ r: 5, adiabatic: false }); assert.equal(b.T, 293); assert.ok(Math.abs(b.p - 506.5e3) < 1e-6);
  });
});

describe('масса ақауы', () => {
  test('⁴He: Δm = 0,030377 м.а.б., E = 28,30 МэВ, E/A = 7,07 МэВ', () => {
    const r = bindingEnergy({ Z: 2, A: 4, M: 4.002603 });
    assert.ok(Math.abs(r.dm - 0.030377) < 1e-9 && Math.abs(r.E - 28.296) < 0.01 && Math.abs(r.e - 7.074) < 0.001);
  });
  test('⁵⁶Fe-нің меншікті байланыс энергиясы ²³⁸U-дан үлкен; Вайцзеккер формуласы ≈ 1 % дәлдікпен', () => {
    const fe = bindingEnergy({ Z: 26, A: 56, M: 55.934936 }).e, u = bindingEnergy({ Z: 92, A: 238, M: 238.050788 }).e;
    assert.ok(fe > u && Math.abs(fe - 8.79) < 0.01);
    assert.ok(Math.abs(semfPerNucleon(56) / fe - 1) < 0.01 && Math.abs(semfPerNucleon(238) / u - 1) < 0.01);
  });
});

describe('жылулық сәулелену', () => {
  test('Планк қисығының максимумы Вин заңына сәйкес', () => {
    for (const T of [1500, 5800, 10000]) {
      let best = 0, bl = 0; for (let l = 100e-9; l < 4e-6; l += 0.2e-9) { const v = planck(l, T); if (v > best) { best = v; bl = l; } }
      assert.ok(Math.abs(bl - WIEN_B / T) < 0.5e-9, `T = ${T}`);
    }
  });
  test('π∫B dλ = σT⁴ (Стефан — Больцман)', () => {
    const T = 3000; let s = 0; for (let l = 5e-9; l < 2e-4; l += 1e-9) s += planck(l, T) * 1e-9;
    assert.ok(Math.abs((Math.PI * s) / (SIGMA_SB * T ** 4) - 1) < 1e-3);
  });
  test('ұзын толқындарда Планк формуласы Рэлей — Джинс формуласына көшеді', () => {
    assert.ok(Math.abs(planck(1e-3, 5800) / rayleighJeans(1e-3, 5800) - 1) < 0.002);
    assert.ok(planck(200e-9, 5800) < rayleighJeans(200e-9, 5800) / 1000);
  });
});

describe('Бор моделі', () => {
  test('Бальмер сериясы: 3→2 — 656 нм, 4→2 — 486 нм; Лайман 2→1 — 121,5 нм', () => {
    assert.ok(Math.abs(bohrTransition(3, 2).lam - 656.1) < 0.1 && Math.abs(bohrTransition(4, 2).lam - 486.0) < 0.1);
    assert.ok(Math.abs(bohrTransition(2, 1).lam - 121.5) < 0.1);
    assert.equal(bohrTransition(2, 4).emit, false);
  });
  test('Eₙ ∝ 1/n², rₙ ∝ n², иондану энергиясы 13,6 эВ', () => {
    assert.ok(Math.abs(bohrE(1) + 13.606) < 1e-3 && Math.abs(bohrE(3) * 9 - bohrE(1)) < 1e-12 && Math.abs(bohrR(2) / bohrR(1) - 4) < 1e-12);
  });
});

// ================= 10-топ =================
import { rms, avgSpeed, psatWater, tBoil, braking as brakingCalc } from '../public/js/lab3d/physics.js';

describe('айнымалы ток', () => {
  test('U = U_m/√2; u²/R-дің бір периодтағы орташасы U_m²/(2R)', () => {
    assert.ok(Math.abs(rms(311) - 219.91) < 0.01);
    let s = 0; const n = 10000; for (let k = 0; k < n; k++) { const u = 311 * Math.sin((2 * Math.PI * k) / n); s += (u * u) / 500; }
    assert.ok(Math.abs(s / n - (311 * 311) / 1000) < 1e-6);
  });
});

describe('тербелістердің ұқсастығы', () => {
  test('T = 2π√(m/k) = 2π√(LC): m = L = 1, k = 1/C = 16 — T = 1,571 с', async () => {
    const { damped } = await import('../public/js/lab3d/physics.js');
    assert.ok(Math.abs((2 * Math.PI) / damped({ m: 1, k: 16, b: 0 }).w0 - 1.5708) < 1e-4);
  });
});

describe('орташа жылдамдық', () => {
  test('60 км 90 км/сағ, 60 км 45 км/сағ — v_орт = 60 км/сағ (арифметикалық орта 67,5 емес)', () => {
    const r = avgSpeed({ s1: 60, v1: 90, s2: 60, v2: 45 });
    assert.ok(Math.abs(r.v - 60) < 1e-12 && r.mean === 67.5 && Math.abs(r.t1 + r.t2 - 2) < 1e-12);
  });
  test('уақыттар тең болса, v_орт = (v₁ + v₂)/2', () => {
    const r = avgSpeed({ s1: 90, v1: 90, s2: 45, v2: 45 }); assert.ok(Math.abs(r.v - r.mean) < 1e-12);
  });
});

describe('қайнау температурасы', () => {
  test('101,325 кПа — 100 °C; 20 °C-тағы қаныққан бу қысымы ≈ 2,34 кПа', () => {
    assert.ok(Math.abs(tBoil(101.325) - 100) < 0.02 && Math.abs(psatWater(20) - 2.34) < 0.02);
  });
  test('тауда төмен, қазанда (200 кПа) ≈ 120 °C', () => {
    assert.ok(tBoil(77.5) < 93 && tBoil(77.5) > 92 && Math.abs(tBoil(33.7) - 71.9) < 0.3 && Math.abs(tBoil(200) - 120.2) < 0.3);
  });
});

describe('тежелу жолы', () => {
  test('60 км/сағ, a = 7 м/с², tᵣ = 1 с: 16,7 + 19,8 = 36,5 м', () => {
    const r = brakingCalc({ v0: 60 / 3.6, a: 7, tr: 1 });
    assert.ok(Math.abs(r.sr - 16.667) < 1e-3 && Math.abs(r.sb - 19.841) < 1e-3 && Math.abs(r.s - 36.508) < 1e-3);
  });
  test('жылдамдық 2 есе артса, тежелу жолы 4 есе артады', () => {
    assert.ok(Math.abs(brakingCalc({ v0: 20, a: 4.5 }).sb / brakingCalc({ v0: 10, a: 4.5 }).sb - 4) < 1e-12);
  });
});

// ================= 11-топ =================
import { flatCap, jurin, carnotCycle, carnotPoint, maxwellPdf, meanSpeed } from '../public/js/lab3d/physics.js';

describe('жазық конденсатор', () => {
  test('S = 300 см², d = 4 мм: C = 66,4 пФ; U = const кезінде q ∝ 1/d', () => {
    const a = flatCap({ S: 0.03, d: 0.004, U: 300 }), b = flatCap({ S: 0.03, d: 0.008, U: 300 });
    assert.ok(Math.abs(a.C * 1e12 - 66.41) < 0.01 && Math.abs(a.q / b.q - 2) < 1e-12 && a.U === 300);
  });
  test('q = const: d 2 есе артса, U 2 есе артады, E өзгермейді, W 2 есе артады', () => {
    const a = flatCap({ S: 0.03, d: 0.004, q: 20e-9, conn: 'off' }), b = flatCap({ S: 0.03, d: 0.008, q: 20e-9, conn: 'off' });
    assert.ok(Math.abs(b.U / a.U - 2) < 1e-12 && Math.abs(b.E - a.E) < 1e-6 && Math.abs(b.W / a.W - 2) < 1e-12);
  });
  test('ε = 7 шыны сыйымдылықты 7 есе арттырады', () => {
    assert.ok(Math.abs(flatCap({ S: 0.03, d: 0.004, eps: 7, U: 1 }).C / flatCap({ S: 0.03, d: 0.004, U: 1 }).C - 7) < 1e-12);
  });
});

describe('капиллярлық құбылыстар', () => {
  test('су, r = 0,25 мм: h ≈ 5,95 см; r 2 есе артса — h 2 есе кемиді', () => {
    const h1 = jurin({ sigma: 0.073, rho: 1000, r: 0.25e-3 }), h2 = jurin({ sigma: 0.073, rho: 1000, r: 0.5e-3 });
    assert.ok(Math.abs(h1 * 100 - 5.953) < 0.005 && Math.abs(h1 / h2 - 2) < 1e-12);
  });
  test('сынап (θ = 140°) төмендейді', () => {
    const h = jurin({ sigma: 0.47, rho: 13600, r: 0.25e-3, theta: (140 * Math.PI) / 180 });
    assert.ok(h < 0 && Math.abs(h * 100 + 2.159) < 0.005);
  });
});

describe('Карно циклі', () => {
  test('T₁ = 600 К, T₂ = 300 К, V₂/V₁ = 2: Q₁ = 3,46 кДж, η = 50 %, A = Q₁ − Q₂', () => {
    const c = carnotCycle({ T1: 600, T2: 300, V1: 0.01, r: 2 });
    assert.ok(Math.abs(c.Q1 - 3457.7) < 0.5 && Math.abs(c.eta - 0.5) < 1e-12 && Math.abs(c.A - (c.Q1 - c.Q2)) < 1e-9 && Math.abs(c.A / c.Q1 - c.eta) < 1e-12);
  });
  test('ΔS = Q₁/T₁ = Q₂/T₂; адиабата ұштарында pV^γ тұрақты', () => {
    const c = carnotCycle({ T1: 800, T2: 275, V1: 0.01, r: 2.5 }), a = carnotPoint(c, 800, 275, 1), b = carnotPoint(c, 800, 275, 1.9999);
    assert.ok(Math.abs(c.Q1 / 800 - c.Q2 / 275) < 1e-9 && Math.abs((a.p * a.V ** (5 / 3)) / (b.p * b.V ** (5 / 3)) - 1) < 1e-9);
  });
});

describe('Максвелл үлестірімі', () => {
  test('нормаланған, ⟨v⟩ = √(8/π)·a; азот 300 К — 476 м/с', () => {
    let s = 0, m = 0; for (let v = 0.0005; v < 8; v += 0.001) { s += maxwellPdf(v, 1) * 0.001; m += v * maxwellPdf(v, 1) * 0.001; }
    assert.ok(Math.abs(s - 1) < 1e-4 && Math.abs(m - Math.sqrt(8 / Math.PI)) < 1e-4 && Math.abs(meanSpeed(300, 0.028 / 6.02214e23) - 476.3) < 0.5);
  });
});

// ================= 12-топ =================
import { torsionBalance, gFromTorsion, horizonCoords, upperCulmination, cellBattery, polygonProps, cepheidM, distanceFromModulus } from '../public/js/lab3d/physics.js';

describe('Кавендиш таразысы', () => {
  test('M = 1,5 кг, r = 4,5 см: F = 0,742 нН, θ = 3,71 мрад, T = 6,41 мин; тепе-теңдіктен G қайта шығады', () => {
    const b = torsionBalance({ M: 1.5, r: 0.045 });
    assert.ok(Math.abs(b.F * 1e9 - 0.7416) < 1e-3 && Math.abs(b.theta * 1e3 - 3.708) < 1e-3 && Math.abs(b.T / 60 - 6.413) < 1e-3);
    assert.ok(Math.abs(gFromTorsion({ theta: b.theta, r: 0.045, M: 1.5 }) - 6.674e-11) < 1e-15);
  });
});

describe('аспан сферасы', () => {
  test('Астана (51,2°), Вега (δ = 38,8°): кульминацияда h = 77,6°, t = 45° кезінде h = 56,5°', () => {
    assert.ok(Math.abs(horizonCoords(51.2, 38.8, 0).h - 77.6) < 1e-9 && Math.abs(upperCulmination(51.2, 38.8) - 77.6) < 1e-9);
    assert.ok(Math.abs(horizonCoords(51.2, 38.8, 45).h - 56.475) < 0.001);
  });
  test('экватордағы шырақ шығыстан шығады (t = −90°: h = 0, A = 270°), полюс биіктігі = φ', () => {
    const q = horizonCoords(43.2, 0, -90); assert.ok(Math.abs(q.h) < 1e-9 && Math.abs(q.A - 270) < 1e-9);
    assert.ok(Math.abs(horizonCoords(43.2, 90, 123).h - 43.2) < 1e-9);
  });
});

describe('гальваникалық элемент', () => {
  test('ЭҚК-тер қосылады; жарықдиод қосулы кезде U = E − Ir', () => {
    const a = cellBattery({ E1: 0.95, n: 4, r1: 2000 }), b = cellBattery({ E1: 0.95, n: 4, r1: 2000, led: true });
    assert.ok(Math.abs(a.E - 3.8) < 1e-12 && a.U === a.E && Math.abs(b.U - (b.E - b.I * b.R)) < 1e-12 && b.I > 0);
    assert.equal(cellBattery({ E1: 0.95, n: 1, r1: 2000, led: true }).I, 0); // 0,95 В < 1,8 В
  });
});

describe('жазық фигураның массалар центрі', () => {
  test('тіктөртбұрыш 2×1: центр (1; 0,5), J = A(a² + b²)/12', () => {
    const q = polygonProps([[0, 0], [2, 0], [2, 1], [0, 1]]); assert.ok(q.A === 2 && q.cx === 1 && q.cy === 0.5 && Math.abs(q.Jc - (2 * 5) / 12) < 1e-12);
  });
  test('Г тәрізді пластина: екі тіктөртбұрыштың массалар центрлерінің орташасымен сәйкес', () => {
    const q = polygonProps([[0, 0], [60, 0], [60, 120], [140, 120], [140, 170], [0, 170]]);
    const a1 = 60 * 120, a2 = 140 * 50, cx = (a1 * 30 + a2 * 70) / (a1 + a2), cy = (a1 * 60 + a2 * 145) / (a1 + a2);
    assert.ok(Math.abs(q.cx - cx) < 1e-9 && Math.abs(q.cy - cy) < 1e-9);
  });
});

describe('цефеидалар', () => {
  test('P = 10 тәулік: M = −4,05; m̄ = 7,46 болса r = 2000 пк', () => {
    const M = cepheidM(10); assert.ok(Math.abs(M + 4.05) < 1e-12 && Math.abs(distanceFromModulus(M + 5 * Math.log10(2000) - 5, M) - 2000) < 1e-6);
    assert.ok(cepheidM(30) < cepheidM(10)); // ұзақ периодты цефеида жарығырақ
  });
});

// ================= 13-топ =================
import { nodalSolve, circular, shellBurst, coulombF, coulombEq } from '../public/js/lab3d/physics.js';

describe('тізбекті түйіндік потенциалдар әдісімен есептеу', () => {
  test('ЭҚК 4,5 В, r = 0,3 Ом, шам 12 Ом: I = E/(R + r)', () => {
    const s = nodalSolve(2, [{ a: 0, b: 1, g: 1 / 0.3, E: 4.5 }, { a: 1, b: 0, g: 1 / 12 }]);
    assert.ok(Math.abs(s.I[0] - 4.5 / 12.3) < 1e-6 && Math.abs(s.I[1] - 4.5 / 12.3) < 1e-6);
  });
  test('екі шам параллель: жалпы ток екі есе, әр шамдағы ток тең', () => {
    const s = nodalSolve(2, [{ a: 0, b: 1, g: 1 / 0.3, E: 4.5 }, { a: 1, b: 0, g: 1 / 12 }, { a: 1, b: 0, g: 1 / 12 }]);
    assert.ok(Math.abs(s.I[0] - 4.5 / 6.3) < 1e-6 && Math.abs(s.I[1] - s.I[2]) < 1e-9);
  });
});

describe('шеңбер бойымен қозғалыс', () => {
  test('R = 0,2 м, T = 2 с: v = 0,628 м/с, a = v²/R = ω²R', () => {
    const k = circular({ R: 0.2, T: 2 }); assert.ok(Math.abs(k.v - 0.2 * Math.PI) < 1e-12 && Math.abs(k.a - k.w * k.w * 0.2) < 1e-12 && k.nu === 0.5);
  });
});

describe('жарылған снарядтың массалар центрі', () => {
  test('жарқыншақтар ұшып жүргенде центр параболадан ауытқымайды (жарылыс бағыты 30° бұрылса да)', () => {
    const p = { v0: 25, ang: 55, f: 0.3, dv: 10, az: 30 }, a = (55 * Math.PI) / 180;
    for (const t of [1, 2.2, 2.8, 3.5]) { const s = shellBurst(p, t); if (s.boom && (t > s.land1 || t > s.land2)) continue; assert.ok(Math.abs(s.c[0] - 25 * Math.cos(a) * t) < 1e-9 && Math.abs(s.c[1] - (25 * Math.sin(a) * t - (9.81 * t * t) / 2)) < 1e-9 && Math.abs(s.c[2]) < 1e-9); }
  });
});

describe('Кулон заңы', () => {
  test('F ∝ 1/r²; тепе-теңдікте tg α = F/(mg)', () => {
    assert.ok(Math.abs(coulombF(1e-9, 1e-9, 0.01) / coulombF(1e-9, 1e-9, 0.02) - 4) < 1e-12);
    const e = coulombEq({ q1: 50e-9, q2: 50e-9, d: 0.04 }); assert.ok(!e.touch && Math.abs(Math.tan(e.th) * 0.002 * 9.81 - e.F) < 1e-9 && Math.abs(e.r - (0.04 + 0.6 * Math.sin(e.th))) < 1e-12);
  });
  test('әр аттас күшті зарядтар тартылып, шариктер түйіседі', () => {
    assert.equal(coulombEq({ q1: 40e-9, q2: -40e-9, d: 0.1 }).touch, true);
  });
});

// ================= 14–15-топ =================
import { craneLift, critK, crtDeflect, curieM, deBroglie, ringR, decayP, decayN, capDielectric, diodeI, depletionW } from '../public/js/lab3d/physics.js';

describe('кран: жұмыс және қуат', () => {
  test('m = 800 кг, h = 15 м, N = 10 кВт: A = mgh, t = A/N, v = N/(mg)', () => {
    const k = craneLift({ m: 800, N: 10000, h: 15 }); assert.ok(Math.abs(k.A - 800 * 9.8 * 15) < 1e-6 && Math.abs(k.T - k.A / 10000) < 1e-9 && Math.abs(k.v * k.F - 10000) < 1e-9);
  });
});

describe('критикалық масса (бір топты диффузиялық жуықтау)', () => {
  test('k радиуспен өседі, шағылдырғыш k-ны арттырады', () => {
    assert.ok(critK({ r: 4, enr: 90 }) < critK({ r: 8, enr: 90 }) && critK({ r: 6, enr: 90 }) < critK({ r: 6, enr: 90, refl: true }));
  });
});

describe('электрондық-сәулелік түтік', () => {
  test('Uₐ = 1000 В, U_y = 40 В: v = √(2eU/m), ығысу Y ∝ U_y/Uₐ', () => {
    const a = crtDeflect({ Ua: 1000, U: 40 }), b = crtDeflect({ Ua: 2000, U: 40 });
    assert.ok(Math.abs(a.v - Math.sqrt((2 * 1.602e-19 * 1000) / 9.109e-31)) < 1 && Math.abs(a.Y / b.Y - 2) < 1e-9 && Math.abs(a.Y - 0.0144) < 1e-6);
  });
  test('үлкен U_y кезінде сәуле пластинаға соғылады', () => { assert.equal(crtDeflect({ Ua: 200, U: 100 }).hit, true); });
});

describe('Кюри нүктесі', () => {
  test('T ≥ Tк кезінде магниттелу нөлге тең, төменде — оң', () => { assert.equal(curieM(400, 358), 0); assert.ok(curieM(20, 358) > 0.5 && curieM(300, 358) < curieM(100, 358)); });
});

describe('де Бройль толқыны', () => {
  test('U = 4 кВ: λ = h/√(2meU) ≈ 19,4 пм, сақина радиусы ∝ 1/√U (кіші бұрыштарда)', () => {
    const l = deBroglie(4000); assert.ok(Math.abs(l * 1e12 - 19.39) < 0.02);
    assert.ok(Math.abs(ringR(deBroglie(1000), 0.213e-9) / ringR(deBroglie(4000), 0.213e-9) - 2) < 0.02);
  });
});

describe('радиоактивті ыдырау', () => {
  test('T уақытта ыдырау ықтималдығы 1/2; N(T) = N₀/2', () => { assert.ok(Math.abs(decayP(3, 3) - 0.5) < 1e-12 && Math.abs(decayN(400, 6, 3) - 100) < 1e-9); });
});

describe('конденсатордағы диэлектрик', () => {
  test('ажыратылған: C ε есе артады, U ε есе кемиді; қосулы: q мен W ε есе артады', () => {
    const a = capDielectric({ eps: 7, f: 1, mode: 'q' }), a0 = capDielectric({ eps: 1, f: 0, mode: 'q' });
    assert.ok(Math.abs(a.C / a0.C - 7) < 1e-12 && Math.abs(a0.U / a.U - 7) < 1e-9 && Math.abs(a.q - a0.q) < 1e-20);
    const b = capDielectric({ eps: 7, f: 0.4, mode: 'U' }), b0 = capDielectric({ eps: 1, f: 0, mode: 'U' });
    assert.ok(Math.abs(b.q / b0.q - 3.4) < 1e-9 && Math.abs(b.W / b0.W - 3.4) < 1e-9);
  });
});

describe('диод', () => {
  test('тура қосылуда ток экспоненциал өседі, кері қосылуда ≈ −Iₛ; жабу қабаты кері кернеуде кеңейеді', () => {
    assert.ok(diodeI(0.7) / diodeI(0.6) > 7 && Math.abs(diodeI(-5) + 1e-9) < 1e-15 && depletionW(-3) > depletionW(0) && depletionW(0.7) < depletionW(0));
  });
});

// ---------- 16-топ: dipole … elpower ----------
import { dopplerSrc, soundAir, echoDist, liftPhase } from '../public/js/lab3d/physics.js';

describe('Доплер эффектісі', () => {
  test('f = 400 Гц, v = c/2: алдында 800 Гц, артында 267 Гц; v ≥ c — алдына дыбыс жетпейді', () => {
    const d = dopplerSrc(400, 170); assert.ok(Math.abs(d.fa - 800) < 1e-9 && Math.abs(d.fb - 266.667) < 1e-3);
    assert.equal(dopplerSrc(400, 476).fa, null);
  });
});

describe('жаңғырық', () => {
  test('20 °C: v = 343 м/с; 340 м-ге дейін t = 2s/v ≈ 1,983 с, s = vt/2 қайта 340 м', () => {
    const v = soundAir(20); assert.equal(v, 343); const t = (2 * 340) / v; assert.ok(Math.abs(t - 1.9825) < 1e-3 && Math.abs(echoDist(v, t) - 340) < 1e-9);
  });
});

describe('лифттегі салмақ', () => {
  const up = [[1, 0], [1.6, 2], [2.4, 0], [1.6, -2], [1, 0]];
  test('үдеу кезеңінде a = 2 м/с², P = m(g + a); соңында v = 0, көтерілу биіктігі = 1,6·3,2 + 2,4·3,2 = 12,8 м', () => {
    const f = liftPhase(up, 1.5); assert.equal(f.a, 2); assert.ok(Math.abs(f.v - 1) < 1e-12 && Math.abs(50 * (9.81 + f.a) - 590.5) < 1e-9);
    const e = liftPhase(up, 20); assert.ok(e.done && Math.abs(e.y - 12.8) < 1e-9 && e.v === 0);
  });
  test('еркін түсуде a = −g → P = 0', () => { const f = liftPhase([[1, 0], [2.2, -9.81], [1.1, 19.62], [1, 0]], 2); assert.ok(Math.abs(50 * (9.81 + f.a)) < 1e-9); });
});

// ---------- 17-топ: efield … errors ----------
import { skateStep, ballFlight1D, pistonX, measStats, H_PL as H_PL17 } from '../public/js/lab3d/physics.js';

describe('скейт-трек (Лагранж теңдеуі, RK4)', () => {
  test('U-тәрізді жол, үйкеліссіз: Eк + Eп 0,1 %-дан артық өзгермейді, үйкеліспен кемиді', () => {
    const f = { y: (x) => (x * x) / 9, d: (x) => (2 * x) / 9, dd: () => 2 / 9 }, E = (x, u, m = 50) => { const yp = f.d(x); return (m * u * u * (1 + yp * yp)) / 2 + m * 9.8 * f.y(x); };
    let x = -5, u = 0; const E0 = E(x, u); for (let i = 0; i < 20000; i++) ({ x, u } = skateStep(f, x, u, 0, 0.0005));
    assert.ok(Math.abs(E(x, u) / E0 - 1) < 1e-3);
    x = -5; u = 0; for (let i = 0; i < 20000; i++) ({ x, u } = skateStep(f, x, u, 0.2, 0.0005)); assert.ok(E(x, u) < 0.5 * E0);
  });
});

describe('тік лақтыру', () => {
  test('кедергісіз: h_max = v₀²/(2g) = 10 м (v₀ = 14 м/с); кедергімен — төмен', () => {
    const top = (k) => { let h = 0, v = 14, hm = 0; while (v > 0 || h > 0) { ({ h, v } = ballFlight1D(h, v, k, 1e-4)); hm = Math.max(hm, h); if (h < 0) break; } return hm; };
    assert.ok(Math.abs(top(0) - 10) < 0.002); assert.ok(top(0.1) < 9);
  });
});

describe('кривошип-шатун механизмі', () => {
  test('x(0) = 0, x(π) = 2r (жүріс), x(2π) = 0', () => { assert.ok(Math.abs(pistonX(0, 0.035, 0.11)) < 1e-12 && Math.abs(pistonX(Math.PI, 0.035, 0.11) - 0.07) < 1e-12 && Math.abs(pistonX(2 * Math.PI, 0.035, 0.11)) < 1e-12); });
});

describe('өлшеу қателіктері', () => {
  test('T̄ және ΔT = Σ|Tᵢ − T̄|/n', () => { const s = measStats([1.7, 1.8, 1.9]); assert.ok(Math.abs(s.mean - 1.8) < 1e-12 && Math.abs(s.d - 0.2 / 3) < 1e-12 && Math.abs(s.eps - (0.2 / 3 / 1.8) * 100) < 1e-9); assert.equal(measStats([]), null); });
});

describe('ЭМ толқындар шкаласы', () => {
  test('λ = 537 нм → E = hc/λ ≈ 2,31 эВ; λ = 100 пм → ≈ 12,4 кэВ', () => {
    const E = (l) => (H_PL17 * 2.998e8) / l / 1.602176634e-19; assert.ok(Math.abs(E(537e-9) - 2.309) < 0.002 && Math.abs(E(1e-10) - 12398) < 5);
  });
});

// ---------- 18-топ ----------
import { psatWater as psat18, transitDepth, eyeCalc, reynolds, forcesOnBlock, fhCurrent, FH_E1 } from '../public/js/lab3d/physics.js';

describe('булану', () => {
  test('қаныққан бу қысымы (Антуан, кПа): 100 °C ≈ 101,3 кПа (±1 %), 20 °C ≈ 2,34 кПа', () => { assert.ok(Math.abs(psat18(100) - 101.3) < 1 && Math.abs(psat18(20) - 2.34) < 0.03); });
});

describe('транзит әдісі', () => {
  test('Юпитер (11,2 R⊕) Күн тәрізді жұлдыз алдында ≈ 1,06 %; Жер ≈ 0,0084 %', () => { assert.ok(Math.abs(transitDepth(11.2, 1) * 100 - 1.056) < 0.002 && Math.abs(transitDepth(1, 1) * 100 - 0.0084) < 0.0002); });
});

describe('көз оптикасы', () => {
  test('миопия (L = 17,54 мм): алыс нәрсенің кескіні 16,67 мм-де, −3 дптр көзілдірікпен — торқабықта', () => {
    const L = 1 / 57; const a = eyeCalc({ L, d: Infinity }); assert.ok(Math.abs(a.f * 1000 - 16.667) < 0.01 && !a.sharp);
    const b = eyeCalc({ L, d: Infinity, Dg: -3 }); assert.ok(b.sharp && Math.abs(b.f - L) < 1e-9);
  });
  test('қалыпты көз 25 см-дегі нәрсені аккомодациямен анық көреді (D = 64 дптр)', () => { const c = eyeCalc({ L: 1 / 60, d: 0.25 }); assert.ok(c.sharp && Math.abs(c.De - 64) < 1e-9); });
});

describe('Рейнольдс саны', () => {
  test('су, v = 4 см/с, d = 20 мм → Re = 800; v = 20 см/с → 4000', () => { assert.ok(Math.abs(reynolds(1000, 0.04, 0.02, 0.001) - 800) < 1e-9 && Math.abs(reynolds(1000, 0.2, 0.02, 0.001) - 4000) < 1e-9); });
});

describe('механикадағы күштер', () => {
  test('m = 1 кг, μ = 0,3: F = 2 Н — тыныштық (F_үйк = 2 Н); F = 4 Н — a = (4 − 2,943)/1', () => {
    const a = forcesOnBlock(1, 2, 0.3); assert.ok(!a.slide && a.Ff === 2 && a.a === 0);
    const b = forcesOnBlock(1, 4, 0.3); assert.ok(b.slide && Math.abs(b.a - (4 - 0.3 * 9.81)) < 1e-12 && Math.abs(b.N - 9.81) < 1e-12);
  });
});

describe('Франк — Герц', () => {
  test('ток 4,9 В, 9,8 В, 14,7 В кезінде күрт кемиді (көрші максимумдар арасы 4,9 В), λ = hc/(4,9 эВ) ≈ 253 нм', () => {
    for (const n of [1, 2, 3]) { const U = n * FH_E1; assert.ok(fhCurrent(U + 1e-6) < fhCurrent(U - 1e-6) * 0.75); }
    assert.ok(Math.abs((6.62607e-34 * 2.998e8) / (1.602e-19 * FH_E1) * 1e9 - 253) < 1);
  });
});

// ---------- 19-топ ----------
import { fuelTemp, fuelNeed, fuseHeatStep, fusionRate, K_B_EV, galaxyV, G_KPC, galileoBall, gasPTheory, gasSigma, isobaricHeat } from '../public/js/lab3d/physics.js';

describe('отынның жылуы', () => {
  test('газ (q = 44 МДж/кг), η = 40 %, 1,5 кг су: 20 → 100 °C-қа 28,6 г; 9,2 г → 45,7 °C', () => {
    assert.ok(Math.abs(fuelNeed(44e6, 0.4, 1.5) * 1000 - 28.636) < 0.01 && Math.abs(fuelTemp(44e6, 0.0092, 0.4, 1.5) - 45.70) < 0.01 && fuelTemp(44e6, 1, 0.4, 1.5) === 100);
  });
});

describe('сақтандырғыш', () => {
  test('I ≤ Iн — қызбайды; I = 2Iн — ≈ 0,31 с-та күйеді', () => {
    let h = 0, t = 0; assert.equal(fuseHeatStep(0, 10, 16, 1), 0);
    while (h <= 1) { h = fuseHeatStep(h, 32, 16, 0.001); t += 0.001; } assert.ok(Math.abs(t - 0.3125) < 0.002);
  });
});

describe('термоядролық синтез', () => {
  test('3/2·kT(150 млн К) = 19,4 кэВ; жиілік 150 млн К-де 3/с, T-мен өседі', () => {
    assert.ok(Math.abs((1.5 * K_B_EV * 150e6) / 1000 - 19.39) < 0.01 && Math.abs(fusionRate(150) - 3) < 1e-12 && fusionRate(20) < 0.01 && fusionRate(200) > fusionRate(150));
  });
});

describe('Галактиканың айналуы', () => {
  test('r = 8 кпк: v ≈ 230 км/с (гало бар), ≈ 176 км/с (тек көрінетін зат); T = 2πr/v ≈ 214 млн жыл', () => {
    const v = galaxyV(8); assert.ok(Math.abs(v.tot - 230) < 1 && Math.abs(v.vis - 176) < 1);
    const T = (2 * Math.PI * 8 * 3.086e16) / v.tot / 3.156e13; assert.ok(Math.abs(T - 214) < 1.5);
    assert.ok(galaxyV(30, false).tot < 0.5 * galaxyV(30, true).tot && G_KPC === 4.3e-6);
  });
});

describe('Галилейдің салыстырмалылығы', () => {
  test('ұшу уақыты T = 2v₀/g, биіктік h_max = v₀²/(2g) — u-ға тәуелсіз; арбаға қатысты жылдамдық тек тік', () => {
    const v0 = 2.5, T = (2 * v0) / 9.81; for (const u of [0, 0.6, 1]) { const b = galileoBall(u, v0, T); assert.ok(Math.abs(b.y) < 1e-12 && Math.abs(b.xg - u * T) < 1e-12); assert.ok(Math.abs(galileoBall(u, v0, T / 2).y - (v0 * v0) / (2 * 9.81)) < 1e-12); }
    const b = galileoBall(0.6, 2.5, 0); assert.ok(Math.abs(b.vg - Math.hypot(0.6, 2.5)) < 1e-12 && b.vc === 2.5);
  });
});

describe('идеал газ (модель)', () => {
  test('p ∝ NT/V: N = 100, T = 300, V = 1 → 1; T = 600, V = 0,5 → 4; σ ∝ √T', () => { assert.ok(gasPTheory(100, 300, 1) === 1 && gasPTheory(100, 600, 0.5) === 4 && Math.abs(gasSigma(1200) / gasSigma(300) - 2) < 1e-12); });
});

describe('изобаралық қыздыру', () => {
  test('Q = 293 Дж, p = 120,94 кПа, V₀ = 2 л: A′ = 117,2 Дж, Δh = 9,69 см, T = 434,9 К; Q = ΔU + A′', () => {
    const p = 101325 + (20 * 9.81) / 0.01, r = isobaricHeat(293, p, 0.002, 293);
    assert.ok(Math.abs(r.A - 117.2) < 1e-9 && Math.abs(r.dU + r.A - 293) < 1e-9 && Math.abs((r.dV / 0.01) * 100 - 9.69) < 0.01 && Math.abs(r.T - 293 * (1 + r.dV / 0.002)) < 1e-9);
  });
});

// ---------- 20-топ ----------
import { gravF, gAtHeight, horizThrow, RODS, rodStep, radCanStep, hubble, humPsat, humDew, humWet, humAbs, huygensAngle, inclineEff, inertiaStep } from '../public/js/lab3d/physics.js';

describe('бүкіләлемдік тартылыс', () => {
  test('Жер–Ай: F ≈ 1,99·10²⁰ Н; r 2 есе → F/4; ХҒС биіктігінде (400 км) g ≈ 8,69 м/с²', () => {
    const F = gravF(5.97e24, 7.35e22, 3.84e8); assert.ok(Math.abs(F / 1.985e20 - 1) < 0.01 && Math.abs(gravF(5.97e24, 7.35e22, 7.68e8) / F - 0.25) < 1e-12);
    assert.ok(Math.abs(gAtHeight(0) - 9.816) < 0.01 && Math.abs(gAtHeight(400e3) - 8.69) < 0.01);
  });
});

describe('горизонталь лақтыру', () => {
  test('h = 1,03 м, v₀ = 2 м/с: t = 0,458 с, L = 0,916 м, v(t) = 4,92 м/с; t v₀-ге тәуелсіз', () => {
    const q = horizThrow(2, 1.03, 10); assert.ok(Math.abs(q.tf - 0.4583) < 1e-3 && Math.abs(q.L - 0.9166) < 1e-3 && Math.abs(q.v - 4.92) < 0.01 && q.y === 0);
    assert.equal(horizThrow(0, 1.03, 0).tf, horizThrow(3, 1.03, 0).tf);
  });
});

describe('жылуберілу', () => {
  test('шыбықтар: стационар күйде T − 20 ∝ exp(−x√(β/α)); мыс шегелері шыныдан бұрын түседі', () => {
    const run = (k, t) => { const T = new Float64Array(41).fill(20); for (let s = 0; s < t / 0.1; s++) rodStep(T, k, 0.1, 0.005, 300); return T; };
    const cu = run('cu', 60), gl = run('glass', 900); assert.ok(cu[8] > 55 && gl[8] < 55);
    const fe = run('fe', 20000), b = (2 * 10) / (3.6e6 * 0.004), m = Math.sqrt(b / 1.2e-5), Lr = 0.2, th = (x) => (280 * Math.cosh(m * (Lr - x))) / Math.cosh(m * Lr) + 20;
    assert.ok(Math.abs(fe[8] - th(0.04)) < 2 && Math.abs(fe[40] - th(0.2)) < 2);
  });
  test('сәуле: қара ыдыс → 20 + 0,95·1000·0,005/0,2 = 43,75 °C, жылтыр → 22,5 °C (стационар)', () => {
    let b = 20, w = 20; for (let i = 0; i < 40000; i++) ({ Tb: b, Tw: w } = radCanStep(b, w, 1)); assert.ok(Math.abs(b - 43.75) < 1e-6 && Math.abs(w - 22.5) < 1e-6);
  });
});

describe('Хаббл заңы', () => {
  test('H = 70: t_H = 13,97 млрд жыл; r = 130 Мпк → v = 9100 км/с, z = 0,030', () => { const h = hubble(70, 130); assert.ok(Math.abs(h.tH - 13.97) < 0.01 && h.v === 9100 && Math.abs(h.z - 0.0304) < 1e-3); });
});

describe('ылғалдылық', () => {
  test('22 °C, φ = 55 %: p_қ = 2,64 кПа, t_ш = 12,5 °C, ρ = 10,6 г/м³; Стал мысалы: 20 °C, 50 % → 13,7 °C', () => {
    const p = humPsat(22) * 0.55; assert.ok(Math.abs(humPsat(22) - 2.637) < 0.005 && Math.abs(humDew(p) - 12.54) < 0.02 && Math.abs(humAbs(p, 22) - 10.64) < 0.02);
    assert.ok(Math.abs(humWet(20, 50) - 13.7) < 0.05 && Math.abs(humDew(humPsat(15)) - 15) < 1e-9 && Math.abs(humPsat(35) - 5.63) < 0.03); // Магнус формуласы −45…60 °C аралығында дәл (100 °C-та ≈ 2,5 % ауытқиды)
  });
});

describe('Гюйгенс принципі', () => {
  test('шағылу β = α; сыну sin α / sin β = n (40°, 1,5 → 25,4°)', () => { assert.equal(huygensAngle('refl', 40, 1.5).b, 40); const b = huygensAngle('refr', 40, 1.5).b; assert.ok(Math.abs(b - 25.37) < 0.01 && Math.abs(Math.sin((40 * Math.PI) / 180) / Math.sin((b * Math.PI) / 180) - 1.5) < 1e-12); });
});

describe('көлбеу жазықтықтың ПӘК-і', () => {
  test('m = 0,4 кг, H = 0,2 м, l = 0,5 м, μ = 0,3: F = 2,65 Н, η = 59 %; η массаға тәуелсіз', () => {
    const a = Math.asin(0.4), r = inclineEff(0.4, a, 0.3); assert.ok(Math.abs(r.F - 2.648) < 0.002 && Math.abs(r.eta - 0.5926) < 1e-3 && inclineEff(1, a, 0.3).eta === r.eta && inclineEff(1, a, 0).eta === 1);
  });
});

describe('инерция (картон мен тиын)', () => {
  test('a = 40 м/с², μ = 0,3: тиын стақанға түседі, ығысуы ≈ 2,5 см (талдамалы есеп); a = 2 м/с² (< μg) — картонмен бірге кетеді', () => {
    const go = (a, mu) => { const S = { t: 0, xc: 0, vc: 0, xk: 0, vk: 0, on: true, y: 0, vy: 0, done: false }; while (!S.done && S.t < 3) inertiaStep(S, a, mu, 1e-5); return S; };
    const S = go(40, 0.3), t1 = Math.sqrt((2 * (0.05 + 0.0024)) / (40 - 2.94)), x1 = 0.5 * 2.94 * t1 * t1, x = x1 + 2.94 * t1 * Math.sqrt((2 * 0.09) / 9.8);
    assert.ok(S.inGlass && Math.abs(S.xk - x) < 5e-4); const T = go(2, 0.3); assert.ok(!T.inGlass && T.on);
  });
});

// ================= 21-топ =================
import { interfI, internalStep, INTERNAL, gasCollide, isoState, keplerPos, laserStep, laserSteady, LASER, lcStep, lensSystem } from '../public/js/lab3d/physics.js';
import { Vector3 } from 'three';

describe('интерференция', () => {
  test('Юнг: максимумдар x = kλL/d, минимумдар жартысында', () => {
    const q = { mode: 'young', lam: 600e-9, d: 0.3e-3, L: 1 }, dx = (q.lam * q.L) / q.d;
    assert.ok(Math.abs(dx - 2e-3) < 1e-12);
    const env = (x) => { const b = (Math.PI * 0.04e-3 * Math.sin(Math.atan(x / q.L))) / q.lam; return (Math.sin(b) / b) ** 2; }; // бір саңылаудың дифракциялық қабықшасы
    assert.ok(interfI(q, dx) > 0.999 * env(dx) && interfI(q, 2 * dx) > 0.999 * env(2 * dx));
    assert.ok(interfI(q, dx / 2) < 1e-6 && interfI(q, 1.5 * dx) < 1e-6);
  });
  test('тор (N = 8): бас максимумдар d·sinθ = kλ, арасы әлсіз', () => {
    const q = { mode: 'grating', lam: 600e-9, d: 1 / 300000, L: 0.5 }, s1 = q.lam / q.d, x1 = q.L * Math.tan(Math.asin(s1));
    assert.ok(interfI(q, x1) > 0.99); assert.ok(interfI(q, x1 / 2) < 0.05);
  });
});
describe('ішкі энергия', () => {
  test('ΔU ≤ берілген энергия; стационар ΔT = P/k', () => {
    const S = { time: 0, E: 0, T: 20 }; for (let i = 0; i < 100; i++) internalStep(S, 20, 0.01);
    const dU = INTERNAL.M * INTERNAL.C * (S.T - 20); assert.ok(dU <= S.E && dU > 0.99 * S.E);
    for (let i = 0; i < 400000; i++) internalStep(S, 3, 0.05); assert.ok(Math.abs(S.T - 20 - 3 / INTERNAL.K) < 0.01);
  });
});
describe('қайтымсыз процесс (серпімді шарлар)', () => {
  test('энергия мен импульс сақталады (қабырғасыз соқтығыстар)', () => {
    let sd = 3; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647) - 0.5;
    const p = Array.from({ length: 60 }, () => ({ x: new Vector3(r() * 0.1, r() * 0.1, r() * 0.1), v: new Vector3(r(), r(), r()) }));
    const E = () => p.reduce((s, a) => s + a.v.lengthSq(), 0), E0 = E();
    for (let i = 0; i < 500; i++) gasCollide(p, 0.001, 0.006, [0.06, 0.06, 0.06], false);
    assert.ok(Math.abs(E() - E0) / E0 < 1e-9);
    const A = { x: new Vector3(-0.005, 0, 0), v: new Vector3(1, 0, 0) }, B = { x: new Vector3(0.005, 0, 0), v: new Vector3(-0.5, 0.2, 0) };
    const P0 = A.v.clone().add(B.v); gasCollide([A, B], 0, 0.006, [1, 1, 1], false);
    assert.ok(A.v.clone().add(B.v).distanceTo(P0) < 1e-12); assert.ok(Math.abs(A.v.x + 0.5) < 1e-12 && Math.abs(B.v.x - 1) < 1e-12);
  });
});
describe('изопроцестер', () => {
  test('Q = ΔU + A; T = const: pV = const, ΔU = 0; p = const: A = pΔV; V = const: A = 0', () => {
    const t = isoState('T', 'up', 1), b = isoState('p', 'up', 0.827), c = isoState('V', 'up', 0.8389);
    assert.ok(Math.abs(t.V - 3.2e-3) < 1e-12 && Math.abs(t.A - 117.2) < 0.1 && t.dU === 0);
    assert.ok(Math.abs(t.p * t.V - 0.1 * 8.314 * 300) < 1e-9);
    assert.ok(Math.abs(b.T - 448.9) < 0.1 && Math.abs(b.A - 123.4) < 0.5 && Math.abs(b.Q - b.dU - b.A) < 1e-9);
    assert.ok(c.A === 0 && Math.abs(c.Q - c.dU) < 1e-12 && Math.abs(c.p - (0.1 * 8.314 * c.T) / 2e-3) < 1e-9);
  });
});
describe('Кеплер заңдары', () => {
  test('перигелий/афелий, тең аудандар (dA/dt = const), вис-вива', () => {
    const a = 1.5, e = 0.5, p = keplerPos(a, e, 0), ap = keplerPos(a, e, Math.PI);
    assert.ok(Math.abs(p.r - 0.75) < 1e-12 && Math.abs(ap.r - 2.25) < 1e-12 && Math.abs(p.v / ap.v - 3) < 1e-9);
    const area = (M0, M1) => { let s = 0; const n = 4000; for (let i = 0; i < n; i++) { const A = keplerPos(a, e, M0 + ((M1 - M0) * i) / n), B = keplerPos(a, e, M0 + ((M1 - M0) * (i + 1)) / n); s += (A.x * B.y - A.y * B.x) / 2; } return s; };
    const A1 = area(0, 0.5), A2 = area(2.5, 3); assert.ok(Math.abs(A1 - A2) / A1 < 1e-4);
    assert.ok(Math.abs(keplerPos(1, 0, 1).v - 29.78) < 1e-9);
  });
});
describe('лазер', () => {
  test('табалдырықтан төмен генерация жоқ, жоғары — бар; қуат W-мен өседі', () => {
    assert.ok(Math.abs(LASER.Wth - 0.407) < 0.001);
    assert.ok(laserSteady(0.3) < 1e-4); const a = laserSteady(0.6), b = laserSteady(1.0); assert.ok(a > 0.01 && b > a);
    const S = { n1: 1, n2: 0, n3: 0, ph: 0 }; for (let i = 0; i < 30000; i++) laserStep(S, 0.6, 0.002);
    assert.ok(S.n2 > S.n1 && Math.abs(S.n1 + S.n2 + S.n3 - 1) < 1e-9);
  });
});
describe('тербелмелі контур', () => {
  test('T = 2π√(LC); R = 0 энергия сақталады; R > 0 өшеді', () => {
    const L = 0.5, C = 50e-6, S = { q: C * 10, i: 0, t: 0 }, z = [];
    const W = () => S.q ** 2 / (2 * C) + (L * S.i ** 2) / 2, W0 = W();
    for (let k = 0; k < 200000; k++) { const q0 = S.q; lcStep(S, L, C, 0, 1e-6); if (q0 > 0 && S.q <= 0) z.push(S.t); }
    assert.ok(Math.abs(z[1] - z[0] - 2 * Math.PI * Math.sqrt(L * C)) < 1e-5); assert.ok(Math.abs(W() - W0) / W0 < 0.01);
    const D = { q: C * 10, i: 0, t: 0 }; for (let k = 0; k < 100000; k++) lcStep(D, L, C, 20, 1e-6);
    const Wd = D.q ** 2 / (2 * C) + (L * D.i ** 2) / 2, tau = L / 20; assert.ok(Math.abs(Wd / W0 - Math.exp(-0.1 / tau)) < 0.05);
  });
});
describe('линзалар жүйесі', () => {
  test('d₁ = 15, F₁ = 10, F₂ = 8, l = 45 см → f₂ = 17,14 см, Γ = 2,29; жорамал нәрсе жағдайы', () => {
    const a = lensSystem(0.15, 0.1, 0.08, 0.45); assert.ok(Math.abs(a.f1 - 0.3) < 1e-12 && Math.abs(a.f2 - 0.12 / 0.7) < 1e-12 && Math.abs(a.G - 16 / 7) < 1e-9);
    const b = lensSystem(0.15, 0.1, 0.08, 0.2); assert.ok(b.d2 < 0 && Math.abs(b.f2 - 0.0444444) < 1e-6 && Math.abs(b.G + 8 / 9) < 1e-9);
    const t = lensSystem(1e9, 0.2, 0.05, 0.25); assert.ok(Math.abs(t.d2 - 0.05) < 1e-6); // телескоп: F₁ + F₂ = l → шексіздік
  });
});

// ================= 22-топ =================
import { LENZ, lenzFlux, lenzForce, lorentzGamma, LEBEDEV, lightPressure, lebedevStep, fizeau, larmor, bWire, bSolenoid, bSolenoidAxis, bMagnet, massSpec } from '../public/js/lab3d/physics.js';

describe('Ленц ережесі', () => {
  test('B ағыны үздіксіз (магнит сақинадан өткенде), алыста → 0; жақындағанда сақина тебіледі', () => {
    const eps = 1e-7, z = LENZ.Lm / 2; assert.ok(Math.abs(lenzFlux(z + eps, 1) - lenzFlux(z - eps, 1)) < 1e-8); // секіріс болса ~ μ₀q = 2,35·10⁻⁴ болар еді
    assert.ok(Math.abs(lenzFlux(5, 1)) < 1e-9 && Math.abs(lenzFlux(0.1, 1) + lenzFlux(0.1, -1)) < 1e-15);
    const app = lenzForce(0.06, -0.5, 0, 1), rec = lenzForce(0.06, 0.5, 0, 1);
    assert.ok(app.F < 0 && rec.F > 0 && Math.abs(app.F + rec.F) < 1e-12); // магнит +x жақта: жақындау → сақина −x (тебілу)
    assert.equal(lenzForce(0.06, -0.5, 0, 1, false).F, 0);
  });
});
describe('жарық сағаты', () => {
  test('γ(0,6) = 1,25; τ = γτ₀ = 25 нс; L = L₀/γ', () => { assert.ok(Math.abs(lorentzGamma(0.6) - 1.25) < 1e-12); assert.ok(Math.abs(lorentzGamma(0.6) * 20 - 25) < 1e-9 && Math.abs(100 / lorentzGamma(0.8) - 60) < 1e-9); });
});
describe('жарық қысымы', () => {
  test('айнаға қысым қара бетке қарағанда 2 есе; Лебедев таразысы θ → M/κ', () => {
    assert.ok(Math.abs(lightPressure(1400, 1) / lightPressure(1400, 0) - 2) < 1e-12 && Math.abs(lightPressure(1400, 0) - 4.67e-6) < 0.01e-6);
    const S = { th: 0, w: 0 }; for (let i = 0; i < 40000; i++) lebedevStep(S, 1400, 1, 0.01);
    const th = (lightPressure(1400, 1) * LEBEDEV.S * LEBEDEV.r) / LEBEDEV.kappa; assert.ok(Math.abs(S.th - th) / th < 0.01);
  });
});
describe('Физо әдісі', () => {
  test('ν₁ = c/(4LN); ν₁-де қараңғы, 2ν₁-де жарық', () => {
    const q = fizeau(0, 720, 8633); assert.ok(Math.abs(q.nu1 - 299792458 / (4 * 8633 * 720)) < 1e-9 && q.I === 1);
    assert.ok(fizeau(q.nu1, 720, 8633).I < 1e-9 && fizeau(2 * q.nu1, 720, 8633).I > 1 - 1e-9 && Math.abs(fizeau(q.nu1 / 2, 720, 8633).I - 0.5) < 1e-9);
  });
});
describe('Лоренц күші', () => {
  test('протон: v = 2·10⁶ м/с, B = 50 мТл → R = 41,76 см, T = 1,312 мкс; T жылдамдыққа тәуелсіз', () => {
    const a = larmor(1.6726e-27, 1.602e-19, 2e6, 0.05), b = larmor(1.6726e-27, 1.602e-19, 8e6, 0.05);
    assert.ok(Math.abs(a.R - 0.4176) < 1e-4 && Math.abs(a.T - 1.312e-6) < 1e-9 && a.T === b.T && Math.abs(b.R / a.R - 4) < 1e-12);
  });
});
describe('магнит өрісі', () => {
  test('түзу ток μ₀I/(2πr); соленоид: сандық Био–Савар = аналитикалық ось формуласы; магнит өрісі симметриялы', () => {
    const w = bWire(5, 0.05, 0); assert.ok(Math.abs(Math.hypot(...w) - 2e-5) < 1e-10 && w[2] < 0);
    for (const x of [0, 0.08, 0.15]) { const n = bSolenoid(5, 200, 0.2, 0.04, x, 0, 0, 24)[0], a = bSolenoidAxis(5, 200, 0.2, 0.04, x); assert.ok(Math.abs(n - a) / a < 0.01); }
    assert.ok(Math.abs(bSolenoidAxis(5, 200, 0.2, 0.04, 0) - (4e-7 * Math.PI * 1000 * 5) * 0.1 / Math.hypot(0.1, 0.04)) < 1e-9);
    const m1 = bMagnet(5.8e-5, 0.1, 0.1, 0, 0), m2 = bMagnet(5.8e-5, 0.1, -0.1, 0, 0); assert.ok(m1[0] > 0 && Math.abs(m1[0] - m2[0]) < 1e-15);
  });
});
describe('масс-спектрометр', () => {
  test('v = E/B; r₂/r₁ = m₂/m₁; ²⁰Ne, E = 20 кВ/м, B = 0,1 Тл → r = 41,46 см', () => {
    const q = massSpec(20, 22, 2e4, 0.1); assert.ok(Math.abs(q.v - 2e5) < 1e-9 && Math.abs(q.r2 / q.r1 - 1.1) < 1e-12 && Math.abs(q.r1 - 0.41457) < 1e-4);
  });
});

// ================= 23-топ =================
import { maxwellF, maxwellSpeeds, uam, fullCircuit as fullCircuit23, gasCollide as gasCollide23 } from '../public/js/lab3d/physics.js';
import { Vector3 as V23 } from 'three';

describe('ток көзінің пайдалы қуаты', () => {
  test('P = ε²R/(R + r)² ең үлкен мәні R = r кезде: ε²/(4r), η = 50 %', () => {
    let best = 0, Rb = 0; for (let R = 0.05; R <= 20; R += 0.05) { const c = fullCircuit23({ E: 6, r: 2, R }); if (c.Pout > best) { best = c.Pout; Rb = R; } }
    assert.ok(Math.abs(Rb - 2) < 0.06 && Math.abs(best - 4.5) < 1e-3 && Math.abs(fullCircuit23({ E: 6, r: 2, R: 2 }).eta - 0.5) < 1e-12);
  });
});
describe('Максвелл таралуы', () => {
  test('∫f dv = 1; v_ы < ⟨v⟩ < v_кв; азот 300 К: v_кв = 517 м/с; f(v) шыңы v_ы-да', () => {
    const M = 0.028, T = 300, s = maxwellSpeeds(T, M); let I0 = 0, I1 = 0; for (let v = 0.5; v < 4000; v += 1) { I0 += maxwellF(v, T, M); I1 += v * maxwellF(v, T, M); }
    assert.ok(Math.abs(I0 - 1) < 1e-4 && Math.abs(I1 - s.vav) < 0.5 && s.vp < s.vav && s.vav < s.vrms && Math.abs(s.vrms - 516.8) < 0.5);
    assert.ok(maxwellF(s.vp, T, M) > maxwellF(s.vp * 0.98, T, M) && maxwellF(s.vp, T, M) > maxwellF(s.vp * 1.02, T, M));
  });
  test('серпімді шарлар газы: бірдей жылдамдықтан бастап энергия сақталады, таралу жайылады', () => {
    const p = []; let sd = 3; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 120; i++) { const d = new V23(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(0.2); p.push({ x: new V23((i % 5) * 0.05 - 0.1, (Math.floor(i / 5) % 5) * 0.05 - 0.1, Math.floor(i / 25) * 0.05 - 0.1), v: d }); }
    const E0 = p.reduce((a, q) => a + q.v.lengthSq(), 0);
    for (let k = 0; k < 3000; k++) gasCollide23(p, 0.005, 0.008, [0.14, 0.14, 0.14], false);
    const E1 = p.reduce((a, q) => a + q.v.lengthSq(), 0), sp = p.map((q) => q.v.length()), mean = sp.reduce((a, b) => a + b, 0) / sp.length, sd2 = Math.sqrt(sp.reduce((a, b) => a + (b - mean) ** 2, 0) / sp.length);
    assert.ok(Math.abs(E1 - E0) / E0 < 1e-9 && sd2 / mean > 0.25); // Максвелл үшін σ/⟨v⟩ ≈ 0,42
  });
});
describe('бірқалыпты үдемелі қозғалыс', () => {
  test('x = x₀ + v₀t + at²/2; бұрылыспен жүрілген жол', () => {
    const q = uam(0, 2, 1, 5.5); assert.ok(Math.abs(q.x - 26.125) < 1e-12 && Math.abs(q.v - 7.5) < 1e-12 && Math.abs(q.l - 26.125) < 1e-12);
    const r = uam(0, 10, -3, 5.9); assert.ok(Math.abs(r.x - 6.785) < 1e-9 && Math.abs(r.l - (50 / 3 + (50 / 3 - 6.785))) < 1e-9);
  });
});

import { MOTOR, motorStep, motorOmegaAvg, goldCluster, N3, newton3Step, reactionQ, OBER, oberbeck, EARTH, orbitStep, orbitVerdict, parallaxDist, horizDist } from '../public/js/lab3d/physics.js';
describe('3D: 24-топ (қозғалтқыш, нано, Ньютон III, ядролық реакция, Обербек, орбита, параллакс)', () => {
  test('қозғалтқыш: орнықты айналымдағы орташа ω = (2/π)·NBIlw/b', () => {
    const S = { a: 0.3, w: 0 }; let t = 0, A = 0, T = 0; const dt = 1e-4;
    while (t < 20) { motorStep(S, 0.5, 3, 1, dt); t += dt; if (t > 10) { A += S.w * dt; T += dt; } }
    const th = motorOmegaAvg(0.5, 3); assert.ok(Math.abs(Math.abs(A / T) - th) / th < 0.02, `${A / T} vs ${th}`);
    assert.ok(Math.abs(MOTOR.N * 0.5 * 1.5 * MOTOR.l - 0.9) < 1e-12); // B = 0,5 Тл, I = 1,5 А: бір қабырғаға F = NBIl = 0,9 Н
  });
  test('алтын кластері: ГЦК торы, беттік атомдар үлесі d өскенде кемиді', () => {
    const a = goldCluster(5); assert.equal(a.N, 3925); assert.equal(a.Ns, 1122);
    const b = goldCluster(2), c = goldCluster(8); assert.ok(b.Ns / b.N > a.Ns / a.N && a.Ns / a.N > c.Ns / c.N);
  });
  test('Ньютон III: F₁₂ = −F₂₁, импульс сақталады, v₁/v₂ = m₂/m₁, энергия kx₀²/2', () => {
    const S = { x1: 0, x2: 0, v1: 0, v2: 0 }; for (let i = 0; i < 20000; i++) newton3Step(S, 0.5, 1.5, 1e-5);
    assert.ok(Math.abs(0.5 * S.v1 + 1.5 * S.v2) < 1e-12); assert.ok(Math.abs(S.v1 / S.v2 + 3) < 1e-9);
    const E = 0.5 * 0.5 * S.v1 ** 2 + 0.5 * 1.5 * S.v2 ** 2; assert.ok(Math.abs(E - 0.5 * N3.K * N3.X0 ** 2) / E < 1e-3);
  });
  test('ядролық реакциялар: Z мен A сақталады, Q = Δm·931,494 МэВ', () => {
    for (const [b, a] of [[['n14', 'a'], ['o17', 'p']], [['d', 't'], ['a', 'n']], [['u235', 'n'], ['ba141', 'kr92', 'n', 'n', 'n']], [['li7', 'p'], ['a', 'a']], [['ra226'], ['rn222', 'a']], [['c14'], ['n14', 'e']], [['be9', 'a'], ['c12', 'n']]]) {
      const q = reactionQ(b, a); assert.equal(q.Z0, q.Z1); assert.equal(q.A0, q.A1);
    }
    assert.ok(Math.abs(reactionQ(['d', 't'], ['a', 'n']).Q - 17.59) < 0.01);
    assert.ok(Math.abs(reactionQ(['n14', 'a'], ['o17', 'p']).Q + 1.19) < 0.01);
    assert.ok(Math.abs(reactionQ(['ra226'], ['rn222', 'a']).Q - 4.87) < 0.01);
  });
  test('Обербек: өлшенген I = m(g − a)r²/a теориямен I₀ + 4m₀R² сәйкес', () => {
    for (const R of [0.05, 0.15, 0.25]) { const q = oberbeck(R, 0.15); assert.ok(Math.abs(q.Im - (OBER.I0 + 4 * OBER.m0 * R * R)) < 1e-12); assert.ok(Math.abs(OBER.H - (q.a * q.t * q.t) / 2) < 1e-12); }
  });
  test('Ньютон зеңбірегі: v₁-де шеңбер, период 2π√(r³/GM), энергия сақталады', () => {
    const r = EARTH.R + 4e5, v = Math.sqrt(EARTH.GM / r), S = { x: r, y: 0, vx: 0, vy: v }, T = 2 * Math.PI * Math.sqrt(r ** 3 / EARTH.GM);
    const E0 = v * v / 2 - EARTH.GM / r, h = 1; let rmin = r, rmax = r;
    for (let t = 0; t < T; t += h) { orbitStep(S, h); const q = Math.hypot(S.x, S.y); rmin = Math.min(rmin, q); rmax = Math.max(rmax, q); }
    assert.ok((rmax - rmin) / r < 1e-6); const E = (S.vx ** 2 + S.vy ** 2) / 2 - EARTH.GM / Math.hypot(S.x, S.y); assert.ok(Math.abs((E - E0) / E0) < 1e-8);
    assert.ok(Math.abs(Math.atan2(S.y, S.x)) < 1e-3); assert.ok(Math.abs(T / 60 - 92.4) < 0.2);
    assert.equal(orbitVerdict(7000, r), 'Жерге құлайды'); assert.match(orbitVerdict(11000, r), /кетеді/);
  });
  test('параллакс: r = 1/p; Ай үшін D ≈ 384 000 км', () => {
    const q = parallaxDist(0.768); assert.ok(Math.abs(q.pc - 1.302) < 1e-3 && Math.abs(q.ly - 4.247) < 1e-3);
    assert.ok(Math.abs(horizDist(3420) - 384261) < 1);
  });
});

import { parallelForce, phaseState, phaseStages, PHASE, PHSUB, phaseCurves, phaseOf, photoEffect, malus, powerLine } from '../public/js/lab3d/physics.js';
describe('3D: 25-топ (параллель токтар, фазалық ауысу, фазалық диаграмма, фотоэффект, Малюс, электр желісі)', () => {
  test('параллель токтар: F/l = μ₀I₁I₂/(2πd); 1 А, 1 м → 2·10⁻⁷ Н/м', () => {
    assert.ok(Math.abs(parallelForce(1, 1, 1).Fl - 2e-7) < 1e-15); const c = parallelForce(30, 30, 0.03); assert.ok(Math.abs(c.Fl - 6e-3) < 1e-12 && Math.abs(c.B - 2e-4) < 1e-12);
  });
  test('мұзды қыздыру: кезеңдер λm, cmΔT, Lm; температура үздіксіз', () => {
    const m = 0.5, st = phaseStages(m); assert.deepEqual(st.map((q) => Math.round(q)), [21000, 170000, 210000, 1150000, 20000]);
    let prev = -Infinity; for (let Q = 0; Q <= st.reduce((a, b) => a + b, 0); Q += 500) { const T = phaseState(Q, m).T; assert.ok(T >= prev - 1e-9); prev = T; }
    assert.equal(phaseState(21000 + 85000, m).T, 0); assert.equal(phaseState(401000 + 500000, m).T, 100); assert.equal(PHASE.TE, 120);
  });
  test('фазалық диаграмма: қисықтар үштік, қалыпты қайнау және кризистік нүктелер арқылы өтеді', () => {
    for (const s of Object.values(PHSUB)) { const c = phaseCurves(s); for (const [T, p] of [[s.Tt, s.pt], s.nb, [s.Tc, s.pc]]) assert.ok(Math.abs(c.pv(T) / p - 1) < 1e-9); assert.ok(Math.abs(c.ps(s.Tt) / s.pt - 1) < 1e-12); }
    const w = PHSUB.h2o, cw = phaseCurves(w); assert.ok(Math.abs(cw.pv(293.15) - 2339) / 2339 < 0.01); assert.ok(Math.abs(cw.ps(253.15) - 103.3) < 1);
    assert.equal(phaseOf(w, 293.15, 101325), 'liq'); assert.equal(phaseOf(w, 263.15, 101325), 'solid'); assert.equal(phaseOf(w, 393.15, 101325), 'gas'); assert.equal(phaseOf(w, 700, 3e7), 'sc');
    assert.equal(phaseOf(PHSUB.co2, 293.15, 101325), 'gas'); assert.ok(Math.abs(phaseCurves(PHSUB.co2).ps(194.65) - 101325) / 101325 < 0.06); // құрғақ мұз −78,5 °C
  });
  test('фотоэффект: hν = A + E_k; U_т(ν) көлбеулігі h/e', () => {
    const a = photoEffect(400, 2.3), b = photoEffect(250, 2.3); assert.ok(Math.abs(a.E - 3.0996) < 1e-3 && Math.abs(a.Ek - 0.7996) < 1e-3 && Math.abs(a.red - 539.06) < 0.01);
    const h = ((b.Ut - a.Ut) / (b.nu - a.nu)) * 1.602176634e-19; assert.ok(Math.abs(h - 6.626e-34) / 6.626e-34 < 1e-3);
    assert.equal(photoEffect(650, 2.3).Ek, 0); assert.equal(photoEffect(400, 2.3, 0.8).frac, 0); assert.ok(Math.abs(photoEffect(400, 2.3, 0.4).frac - 0.4998) < 1e-3);
  });
  test('Малюс заңы: I = I₀cos²φ; үш поляроид: ⅛', () => {
    assert.equal(malus(0), 0.5); assert.ok(Math.abs(malus(60) - 0.125) < 1e-12); assert.ok(malus(90) < 1e-30); assert.ok(Math.abs(malus(90, true) - 0.125) < 1e-12);
  });
  test('электр желісі: ΔP = P²R/U²; кернеу 2 есе → шығын 4 есе кем', () => {
    const a = powerLine(300, 220, 400), b = powerLine(300, 440, 400); assert.ok(Math.abs(a.dP - 22.31e6) < 0.01e6); assert.ok(Math.abs(a.dP / b.dP - 4) < 1e-9);
  });
});

import { pumpHmax, QUARKS, hadron, gyroRadius, lcC, resonanceAmp, reactance, reactorK, reactorStep, rimPoint, RELP, relKin } from '../public/js/lab3d/physics.js';
describe('3D: 26-топ (сорғы, кварктар, сәулелер, радио, реактивті кедергі, реактор, санақ жүйесі, релятивистік динамика)', () => {
  test('сорғы: h_max = p₀/(ρg) ≈ 10,3 м', () => { assert.ok(Math.abs(pumpHmax() - 10.329) < 0.01); });
  test('кварктар: протон uud (+1, B = 1), нейтрон udd (0), π⁺ = ud̄ (+1, B = 0), Ω⁻ = sss (S = −3)', () => {
    const p = hadron(['u', 'u', 'd']), n = hadron(['u', 'd', 'd']), pi = hadron(['u', 'ad']), om = hadron(['s', 's', 's']);
    assert.equal(p.q, 1); assert.equal(p.b, 1); assert.equal(n.q, 0); assert.equal(pi.q, 1); assert.equal(pi.b, 0); assert.equal(pi.kind, 'мезон (qq̄)'); assert.equal(om.q, -1); assert.equal(om.S, -3); assert.equal(Object.keys(QUARKS).length, 6);
  });
  test('магнит өрісіндегі радиус: α 4,78 МэВ, 1 Тл → 0,315 м; β 1 МэВ → 4,74 мм', () => {
    assert.ok(Math.abs(gyroRadius('a', 4.78, 1) - 0.315) < 0.002); assert.ok(Math.abs(gyroRadius('b', 1, 1) - 4.74e-3) < 0.02e-3);
  });
  test('радио: L = 200 мкГн, 600 кГц → C ≈ 352 пФ; резонанста A = 1', () => {
    assert.ok(Math.abs(lcC(6e5, 200e-6) * 1e12 - 351.8) < 0.5); assert.equal(resonanceAmp(600, 600, 30), 1); assert.ok(resonanceAmp(900, 600, 30) < 0.05);
  });
  test('реактивті кедергі: X_L = ωL, X_C = 1/(ωC), фазалар ±π/2', () => {
    assert.ok(Math.abs(reactance('L', 50, { L: 0.2 }).X - 62.83) < 0.01); assert.ok(Math.abs(reactance('C', 50, { C: 50e-6 }).X - 63.66) < 0.01); assert.equal(reactance('R', 50, { R: 50 }).X, 50);
    assert.equal(reactance('L', 50).phi, Math.PI / 2); assert.equal(reactance('C', 50).phi, -Math.PI / 2);
  });
  test('реактор: h = 50 % → k = 1 (тұрақты); k > 1 — қуат өседі; АҚ → k < 1', () => {
    assert.ok(Math.abs(reactorK(50, 300) - 1) < 1e-12); const S = { N: 50, T: 300, scram: false }; for (let i = 0; i < 100; i++) reactorStep(S, 50, true, 0.05); assert.ok(Math.abs(S.N - 50) < 0.5);
    const S2 = { N: 50, T: 300, scram: false }; for (let i = 0; i < 100; i++) reactorStep(S2, 40, true, 0.05); assert.ok(S2.N > 60); assert.ok(reactorK(0, 300, true) < 1);
  });
  test('дөңгелек: жолға қатысты нүкте жерде тоқтайды, жоғарыда 2v; көлікке қатысты — v', () => {
    const R = 0.3, v = 3; assert.ok(rimPoint(0, R, v).speed < 1e-12); assert.ok(Math.abs(rimPoint(Math.PI * R, R, v).speed - 2 * v) < 1e-12); assert.equal(rimPoint(1, R, v, 'car').speed, v);
    const p = rimPoint(2 * Math.PI * R, R, v); assert.ok(Math.abs(p.x - 2 * Math.PI * R) < 1e-12 && Math.abs(p.y) < 1e-12);
  });
  test('релятивистік: E_k = mc² → γ = 2, β = √3/2; E² = (pc)² + (mc²)²', () => {
    const e = relKin(RELP.e[1], RELP.e[1]); assert.ok(Math.abs(e.g - 2) < 1e-12 && Math.abs(e.b - Math.sqrt(3) / 2) < 1e-12);
    const p = relKin(1000, RELP.p[1]); assert.ok(Math.abs(p.E ** 2 - p.pc ** 2 - RELP.p[1] ** 2) < 1e-6); assert.ok(relKin(1e4, RELP.e[1]).b < 1);
  });
});

import { relMotion, forcedAmp, tubeRes, soundV, RHO_W, rheoCircuit, rippleAmp, riverCross, ROCKET_M0, rocketMass, rocketStep } from '../public/js/lab3d/physics.js';
describe('3D: 27-топ (салыстырмалы қозғалыс, резонанс, резонанс түтігі, реостат, толқын ваннасы, өзен, зымыран)', () => {
  test('салыстырмалы қозғалыс: 90 − 60 = 30 км/сағ, 250 м → 30 с; қарсы: 150 км/сағ → 6 с', () => {
    const a = relMotion(60, 90, 250, 'same'), b = relMotion(60, 90, 250, 'opp'); assert.equal(a.vrel, 30); assert.ok(Math.abs(a.tm - 30) < 1e-9); assert.equal(b.vrel, 150); assert.ok(Math.abs(b.tm - 6) < 1e-9); assert.equal(relMotion(90, 60, 250, 'same').tm, Infinity);
  });
  test('еріксіз тербелістер: төменгі жиілікте A → A₀, резонанста A ≈ A₀ω₀/(2β); сандық интегралдау теориямен сәйкес', () => {
    assert.ok(Math.abs(forcedAmp(0.02, 20, 1, 0.2, 1e-4) - 0.02) < 1e-6); const w0 = Math.sqrt(20); assert.ok(Math.abs(forcedAmp(0.02, 20, 1, 0.2, w0 / (2 * Math.PI)) - (0.02 * w0) / 0.4) < 1e-9);
    const S = { x: 0, v: 0, ph: 0 }, f = 0.5, h = 0.001; let mx = 0; for (let i = 0; i < 80000; i++) { S.ph += 2 * Math.PI * f * h; const a = -0.4 * S.v - 20 * (S.x - 0.02 * Math.cos(S.ph)); S.v += a * h; S.x += S.v * h; if (i > 60000) mx = Math.max(mx, Math.abs(S.x)); }
    assert.ok(Math.abs(mx / forcedAmp(0.02, 20, 1, 0.2, f) - 1) < 0.01);
  });
  test('резонанс түтігі: 440 Гц, 20 °C → λ = 78 см, L₂ − L₁ = λ/2', () => {
    const r = tubeRes(440, 20); assert.equal(soundV(20), 343); assert.ok(Math.abs(r.lam - 0.7795) < 1e-3); assert.ok(Math.abs(r.L[1] - r.L[0] - r.lam / 2) < 1e-12); assert.ok(Math.abs(r.L[0] - (r.lam / 4 - 0.009)) < 1e-12);
  });
  test('реостат: R = ρl/S; нихром 5 м, 0,5 мм² → 11 Ом; жартысы → I = 6/11,5 А', () => {
    const r = rheoCircuit('nichrome', 5, 0.5, 0.5); assert.ok(Math.abs(r.Rmax - 11) < 1e-12); assert.ok(Math.abs(r.I - 6 / 11.5) < 1e-12); assert.equal(rheoCircuit('cu', 5, 0.5, 0).I, 1); assert.ok(RHO_W.cu[1] < RHO_W.nichrome[1]);
  });
  test('толқын ваннасы: екі көздің ортаңғы сызығында максимум, жол айырымы λ/2 болған нүктеде минимум', () => {
    const lam = 0.028, d = 0.08, x = 0.2; const I = (z) => { const [a, b] = rippleAmp(x, z, 'two', d, lam); return a * a + b * b; };
    const L = x + 0.22, zmin = (() => { let z = 0; for (; z < 0.2; z += 1e-5) { const dl = Math.hypot(L, z + d / 2) - Math.hypot(L, z - d / 2); if (dl >= lam / 2) break; } return z; })();
    assert.ok(I(zmin) < 0.02 * I(0));
  });
  test('өзен: α = 0 → t = D/v₁, ығысу = v₂t; sin α₀ = v₂/v₁ → ығысу 0', () => {
    const a = riverCross(4, 2, 0); assert.ok(Math.abs(a.t - 30) < 1e-12 && Math.abs(a.drift - 60) < 1e-12); const b = riverCross(4, 2, 30); assert.ok(Math.abs(b.drift) < 1e-9);
  });
  test('зымыран: ғарышта сандық жылдамдық = u ln(m₀/m); Жерде − g t', () => {
    for (const g of [0, 9.81]) { const S = { t: 0, h: 0, v: 0 }; while (S.t < 120 - 1e-9) rocketStep(S, 3000, 80, 120, g, 0.001); const vc = 3000 * Math.log(ROCKET_M0 / rocketMass(80, 120, 120)) - g * 120; assert.ok(Math.abs(S.v - vc) < 2, `${S.v} vs ${vc}`); }
  });
});
