// 3D зертханалардың физика ядросы. DOM мен Three.js-ке тәуелсіз, барлық шама SI жүйесінде.
// Браузерде де, Node тесттерінде де (test/lab3d.test.js) қолданылады: модельдер теориялық формулалармен салыстырылады.

export const G_EARTH = 9.81; // м/с²
export const RHO_AIR = 1.2; // кг/м³, 20 °C
export const MU_AIR = 1.81e-5; // Па·с, ауаның динамикалық тұтқырлығы
export const PLANETS = { earth: 9.81, moon: 1.62, mars: 3.71, jupiter: 24.79, x: 6.27 };

// ---------- сандық интегралдау ----------
// Рунге–Кутта 4-ретті әдісі: y' = f(t, y), y — сандар массиві. Бір қадамның жергілікті қателігі O(h⁵).
export function rk4(f, t, y, h) {
  const n = y.length, k1 = f(t, y), y2 = new Array(n), y3 = new Array(n), y4 = new Array(n);
  for (let i = 0; i < n; i++) y2[i] = y[i] + (h / 2) * k1[i];
  const k2 = f(t + h / 2, y2);
  for (let i = 0; i < n; i++) y3[i] = y[i] + (h / 2) * k2[i];
  const k3 = f(t + h / 2, y3);
  for (let i = 0; i < n; i++) y4[i] = y[i] + h * k3[i];
  const k4 = f(t + h, y4), out = new Array(n);
  for (let i = 0; i < n; i++) out[i] = y[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return out;
}
// Кадр уақытын тұрақты ұсақ қадамдарға бөліп интегралдау (кадр жиілігіне тәуелсіз нәтиже).
export function integrate(f, t, y, dt, hMax = 1e-3) {
  const n = Math.max(1, Math.ceil(dt / hMax)), h = dt / n;
  for (let i = 0; i < n; i++) { y = rk4(f, t, y, h); t += h; }
  return y;
}

// Шардың ауадағы кедергі күші: Стокс (тұтқыр) + квадраттық (ағын) бөлігі, F = 6πμrv + ½ρC_dAv².
export const sphereDrag = (r, v, rho = RHO_AIR, cd = 0.47) => 6 * Math.PI * MU_AIR * r * v + 0.5 * rho * cd * Math.PI * r * r * v * Math.abs(v);

// ---------- маятник ----------
// Физикалық маятник: жіп (массасыз, ұзындығы L — ілу нүктесінен шардың центріне дейін) + радиусы r шар.
// I·θ'' = −m g L sinθ − F_кедергі·L,  I = m(L² + 2r²/5).  y = [θ, ω].
export function pendulum({ L, g = G_EARTH, m = 0.1, r = 0.0125, air = true, rhoAir = RHO_AIR }) {
  const I = m * (L * L + 0.4 * r * r);
  return (t, [th, om]) => {
    const drag = air ? sphereDrag(r, L * om, rhoAir) : 0;
    return [om, (-m * g * L * Math.sin(th) - drag * L) / I];
  };
}
// Шағын тербелістің периоды: T₀ = 2π√(l/g) (математикалық маятник).
export const periodSmall = (L, g = G_EARTH) => 2 * Math.PI * Math.sqrt(L / g);
// Кез келген амплитудадағы дәл период (толық эллипстік интеграл, арифметикалық-геометриялық орта арқылы):
// T = T₀ / AGM(1, cos(θ₀/2)).
export function agm(a, b) { for (let i = 0; i < 40 && Math.abs(a - b) > 1e-15; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return a; }
export const periodExact = (L, g, th0) => periodSmall(L, g) / agm(1, Math.cos(th0 / 2));
// Шардың өлшемін ескеретін физикалық маятник: T = 2π√(I/(m g L)).
export const periodPhysical = (L, g, r) => 2 * Math.PI * Math.sqrt((L * L + 0.4 * r * r) / (g * L));

// ---------- серіппе ----------
// Тік серіппелі маятник. x — тепе-теңдіктен төмен ығысу. Серіппенің өз массасы m_с ескеріледі (m + m_с/3),
// ауадағы кедергі — цилиндр жүктің квадраттық кедергісі + серіппенің ішкі үйкелісі (b_ішкі).
export function springOsc({ k, m, ms = 0, b = 0.004, area = 5e-4, cd = 0.9 }) {
  const M = m + ms / 3;
  return (t, [x, v]) => [v, (-k * x - b * v - 0.5 * RHO_AIR * cd * area * v * Math.abs(v)) / M];
}
export const springPeriod = (k, m, ms = 0) => 2 * Math.PI * Math.sqrt((m + ms / 3) / k);
// Гук заңы: Δl = F / k.
export const hookeExt = (F, k) => F / k;
// Серіппелерді жалғау: тізбектей 1/k = 1/k₁ + 1/k₂, параллель k = k₁ + k₂.
export const kSeries = (k1, k2) => (k1 * k2) / (k1 + k2);
export const kParallel = (k1, k2) => k1 + k2;

// ---------- Архимед заңы ----------
// Цилиндрлік ыдыс (ішкі ауданы A) ішінде бастапқы деңгейі H₀ сұйық. Ауданы a табанды, биіктігі h дене
// табанының биіктігі y_b болатын күйде тұр. Денені батырғанда деңгей көтеріледі: H = H₀ + a·s/A,
// мұндағы s — батқан тереңдік. s = H − y_b болғандықтан s = (H₀ − y_b)/(1 − a/A), [0; h] аралығына шектеледі.
export function submerged({ H0, A, a, h, yb }) {
  if (a >= A) throw new Error('Дене ыдысқа сыймайды');
  const s = Math.min(h, Math.max(0, (H0 - yb) / (1 - a / A)));
  return { s, H: H0 + (a * s) / A, V: a * s };
}
// Дене динамометрге ілінген: m y'' = F_серіппе − m g + ρ_с g V_б(y) − кедергі (+ ыдыс түбінің тірегі).
// y — дене табанының ыдыс түбінен биіктігі; top — серіппе созылмаған кездегі ілмектің биіктігі.
// Серіппе тек созылғанда тартады (F = k·max(0, top − y − h)): дене қалқыса, жіп босап, динамометр 0 көрсетеді.
export function hungBody({ k, m, rhoL, g = G_EARTH, H0, A, a, h, top, cd = 1.0, bSpring = 0.05, hooked = true }) {
  return (t, [y, v]) => {
    const { s, V } = submerged({ H0, A, a, h, yb: y });
    const Fs = hooked ? k * Math.max(0, top - y - h) : 0;
    // бетте жүзгенде толқын шығару тербелісті тез өшіреді (ζ ≈ 0,25, «қалқымалы серіппе» қатаңдығы ρ_с g a)
    const bWave = s > 0 && s < h ? 0.5 * Math.sqrt(rhoL * g * a * m) : 0;
    const drag = 0.5 * (s > 0 ? rhoL : RHO_AIR) * cd * a * v * Math.abs(v) + (hooked ? bSpring * v : 0) + bWave * v;
    let F = Fs - m * g + rhoL * g * V - drag;
    if (y <= 0 && F < 0) F = 0; // ыдыс түбі
    return [v, F / m];
  };
}
// Тепе-теңдіктегі динамометр көрсетуі: P = mg − ρ_с g V_б.
export const apparentWeight = (m, rhoL, V, g = G_EARTH) => m * g - rhoL * g * V;
// Еркін жүзетін дененің тепе-теңдіктегі батқан бөлігі: s/h = ρ_д/ρ_с (ρ_д < ρ_с болса).
export const floatFraction = (rhoB, rhoL) => Math.min(1, rhoB / rhoL);
// ---------- Ом заңы ----------
// Қыздыру шамының кедергісі кернеуге тәуелді (қылсым қызған сайын R артады): R(U) = 5 + 35(1 − e^(−U/4)) Ом.
export const lampR = (U) => 5 + 35 * (1 - Math.exp(-Math.abs(U) / 4));
// Тізбек: ЭҚК E, ішкі кедергісі r ток көзі → амперметр R_A → реостат R_рх → жүктеме (резистор не шам).
// Вольтметр (R_V) жүктемеге параллель. Шам үшін теңдеу сызықты емес — екіге бөлу әдісімен шешіледі.
export function circuit({ E, r = 0.2, RA = 0.05, RV = 1e4, Rrh = 0, load = 'res', R = 10 }) {
  const solveU = (Rl) => { // берілген жүктеме кедергісіндегі кернеу
    const Rp = (Rl * RV) / (Rl + RV);
    return (E * Rp) / (r + RA + Rrh + Rp);
  };
  let U;
  if (load === 'lamp') {
    // f(U) = U − E·Rp(U)/(r + R_A + R_рх + Rp(U)) = 0, U ∈ [0, E]
    let lo = 0, hi = E;
    for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (mid - solveU(lampR(mid)) > 0) hi = mid; else lo = mid; }
    U = (lo + hi) / 2;
  } else U = solveU(R);
  const Rl = load === 'lamp' ? lampR(U) : R;
  const IL = U / Rl, IV = U / RV, I = IL + IV;
  return { U, I, IL, Rl, P: U * IL, Rmeas: U / I };
}
// Аналогтық тілді құрал: тілдің қозғалысы — өшетін тербеліс, θ'' = ω₀²(θ_мақсат − θ) − 2ζω₀θ'.
// Нақты магнитоэлектрлік құралдарда ζ ≈ 0,6–0,8 (тіл сәл асып кетіп, тез тоқтайды).
export function needle({ w0 = 14, zeta = 0.65 } = {}) {
  let th = 0, om = 0;
  return {
    get value() { return th; },
    set(v) { th = v; om = 0; },
    step(target, dt) {
      const n = Math.max(1, Math.ceil(dt / 0.002)), h = dt / n;
      for (let i = 0; i < n; i++) { om += (w0 * w0 * (target - th) - 2 * zeta * w0 * om) * h; th += om * h; }
      return th;
    },
  };
}

// ---------- өлшеу нәтижелерін өңдеу ----------
// Ең кіші квадраттар әдісі: y = kx + b.
export function linfit(xs, ys) {
  const n = xs.length; let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; sxx += xs[i] * xs[i]; sxy += xs[i] * ys[i]; }
  const k = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  return { k, b: (sy - k * sx) / n };
}
// Период өлшегіш: тербелістің нөлден оң бағытта өтуін тіркейді (сызықты интерполяциямен).
export function periodMeter() {
  let prevT = null, prevX = null, last = null, n = 0, T = null;
  return {
    get n() { return n; }, get T() { return T; },
    reset() { prevT = prevX = last = T = null; n = 0; },
    push(t, x) {
      if (prevX !== null && prevX < 0 && x >= 0) {
        const tc = prevT + ((t - prevT) * -prevX) / (x - prevX);
        if (last !== null) { T = tc - last; n++; }
        last = tc;
      }
      prevT = t; prevX = x;
    },
  };
}
