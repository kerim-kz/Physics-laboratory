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

// ================= 2-топ =================
// ---------- үйкеліс (тыныштық / сырғанау) ----------
// Тыныштықта: |F| ≤ μ_т N болса, дене қозғалмайды (үйкеліс F-ті дәл теңгереді). Әйтпесе a = (F − μ_с N·sign v)/m.
// Қадам ішінде жылдамдық таңбасы ауысса, дене тоқтайды (сырғанау үйкелісі қозғалысты кері бұрмайды).
export function frictionStep([x, v], dt, { m, F, muS, muK, g = G_EARTH }) {
  const N = m * g;
  if (Math.abs(v) < 1e-9) {
    if (Math.abs(F) <= muS * N) return { y: [x, 0], f: -F, moving: false };
    const a = (F - Math.sign(F) * muK * N) / m;
    return { y: [x + 0.5 * a * dt * dt, a * dt], f: -Math.sign(F) * muK * N, moving: true };
  }
  const fk = -Math.sign(v) * muK * N, a = (F + fk) / m, v2 = v + a * dt;
  if (Math.sign(v2) !== Math.sign(v) && Math.abs(F) <= muS * N) { const tt = -v / a; return { y: [x + v * tt + 0.5 * a * tt * tt, 0], f: fk, moving: false }; }
  return { y: [x + v * dt + 0.5 * a * dt * dt, v2], f: fk, moving: true };
}
// ---------- көлбеу жазықтық ----------
// tg α ≤ μ болса, дене тыныштықта; әйтпесе a = g(sin α − μ cos α).
export const inclineAccel = (alpha, mu, g = G_EARTH) => (Math.tan(alpha) <= mu + 1e-12 ? 0 : g * (Math.sin(alpha) - mu * Math.cos(alpha)));
// ---------- ауада құлау (y — төмен қарай жүрілген жол) ----------
export function fallBody({ m, r, g = G_EARTH, air = true, cd = 0.47 }) {
  return (t, [y, v]) => [v, g - (air ? sphereDrag(r, v, RHO_AIR, cd) / m : 0)];
}
// ---------- геометриялық оптика ----------
// Снеллиус заңы: n₁ sin α = n₂ sin β; n₁ > n₂ болғанда шекті бұрыш α₀ = arcsin(n₂/n₁).
export function snell(n1, n2, a) {
  const s = (n1 * Math.sin(a)) / n2;
  return { tir: s > 1, b: s > 1 ? null : Math.asin(s), crit: n1 > n2 ? Math.asin(n2 / n1) : null };
}
// Френель формулалары (поляризацияланбаған жарық): шағылу коэффициенті R = (R_s + R_p)/2.
export function fresnelR(n1, n2, a) {
  const { tir, b } = snell(n1, n2, a);
  if (tir) return 1;
  const ca = Math.cos(a), cb = Math.cos(b);
  const rs = (n1 * ca - n2 * cb) / (n1 * ca + n2 * cb), rp = (n2 * ca - n1 * cb) / (n2 * ca + n1 * cb);
  return (rs * rs + rp * rp) / 2;
}
// Жұқа линза: 1/F = 1/d + 1/f (F < 0 — шашыратқыш). f < 0 — жорамал кескін. Ұлғайту Γ = f/d (теріс — төңкерілген).
export function thinLens(F, d) {
  if (Math.abs(d - F) < 1e-9) return { f: Infinity, G: Infinity, real: false, inf: true };
  const f = (F * d) / (d - F);
  return { f, G: -f / d, real: f > 0, inf: false };
}

// ================= 3-топ =================
// ---------- Атвуд машинасы ----------
// Блок — біртекті диск (J = ½M_б R²), жіп сырғанамайды: a = (m₁ − m₂)g / (m₁ + m₂ + M_б/2).
// Жіптің екі жағындағы керілу әртүрлі: T₁ = m₁(g − a), T₂ = m₂(g + a). Салмақсыз блокта T₁ = T₂ = 2m₁m₂g/(m₁ + m₂).
export function atwood({ m1, m2, g = G_EARTH, Mp = 0 }) {
  const a = ((m1 - m2) * g) / (m1 + m2 + Mp / 2);
  return { a, T1: m1 * (g - a), T2: m2 * (g + a) };
}
// ---------- иінтірек ----------
// Тірек нүктесі білеуше осінен e қашықтықта жоғары: θ бұрышында жүктер моменті M = g cos θ (m₂l₂ − m₁l₁),
// ауырлық центрінің қалпына келтіретін моменті −g e sin θ Σm. Тепе-теңдік бұрышы: tg θ = (m₂l₂ − m₁l₁)/(e Σm).
export function leverEq({ m1, l1, m2, l2, mb, e }) {
  return Math.atan(((m2 * l2 - m1 * l1)) / (e * (mb + m1 + m2)));
}
export function leverAccel(th, om, { m1, l1, m2, l2, mb, L, e, c = 0.6, g = G_EARTH }) {
  const J = (mb * L * L) / 12 + mb * e * e + m1 * (l1 * l1 + e * e) + m2 * (l2 * l2 + e * e);
  const tau = g * Math.cos(th) * (m2 * l2 - m1 * l1) - g * e * Math.sin(th) * (mb + m1 + m2) - c * om;
  return tau / J; // θ > 0 — оң жағы төмен
}
// ---------- блок арқылы асылған жүк тартатын арбаша ----------
// M a = T − μMg, m a = m g − T ⇒ a = (m − μM)g / (M + m), T = m(g − a). μ = 0 болса T = M a.
export function cartHanging({ M, m, g = G_EARTH, mu = 0 }) {
  const a = Math.max(0, ((m - mu * M) * g) / (M + m));
  return { a, T: m * (g - a) };
}
// ---------- толық тізбек үшін Ом заңы ----------
export function fullCircuit({ E, r, R }) {
  const I = E / (R + r);
  return { I, U: I * R, Pout: I * I * R, Ptot: E * I, eta: R / (R + r), Isc: E / r };
}

// ================= 4-топ =================
// ---------- резисторларды жалғау ----------
export function resistorPair({ U, R1, R2, mode }) {
  if (mode === 'series') { const R = R1 + R2, I = U / R; return { R, I, I1: I, I2: I, U1: I * R1, U2: I * R2, P: U * I }; }
  const R = (R1 * R2) / (R1 + R2);
  return { R, I: U / R, I1: U / R1, I2: U / R2, U1: U, U2: U, P: (U * U) / R };
}
// ---------- жылу балансы (калориметр) ----------
// Соңғы температура: c₁m₁(θ − t₁) + c₂m₂(θ − t₂) = 0.
export const mixTemp = (C1, t1, C2, t2) => (C1 * t1 + C2 * t2) / (C1 + C2);
// Жылу алмасу (Ньютонның суыну заңы): дене → су қуаты kA(T_д − T_с), су → бөлме қуаты k₀(T_с − T_б).
// C₁, C₂ — жылу сыйымдылықтары (Дж/К). Кіші қадамдармен RK4 әдісі.
export function calorimeter({ C1, C2, k, k0 = 0, Troom = 20 }) {
  return (t, [a, b]) => { const q = k * (b - a); return [(q - k0 * (a - Troom)) / C1, -q / C2]; };
}
// ---------- гидравликалық пресс ----------
// Паскаль заңы: p = F₁/S₁ = F₂/S₂. Сұйық сығылмайды: S₁h₁ = S₂h₂, сондықтан F₁h₁ = F₂h₂.
export function hydraulic({ S1, S2, F1, h1 }) {
  const p = F1 / S1;
  return { p, F2: p * S2, h2: (h1 * S1) / S2 };
}
// ---------- қатынас ыдыстар (U-түтік) ----------
// Шекара деңгейіндегі қысымдар тең: ρ₁gh₁ = ρ₂gh₂ ⇒ h₁ = ρ₂h₂/ρ₁. Бағанның тербеліс жиілігі ω² = 2g/L.
export const uTubeH1 = (rho1, rho2, h2) => (rho2 * h2) / rho1;
export const uTubeOmega = (L, g = G_EARTH) => Math.sqrt((2 * g) / L);
// ---------- блоктар ----------
// Арқанның керілуі бүкіл бойында бірдей (үйкеліссіз блок): n тармақ жүкті ұстайды, F = (m + m_жылжымалы)g / n.
export function pulleyForce({ m, n, mMov = 0, g = G_EARTH }) {
  return ((m + mMov) * g) / n;
}

// ================= 5-топ =================
export const MU0 = 4e-7 * Math.PI; // Гн/м
// ---------- бір өлшемді соқтығысу (e — қалпына келу коэффициенті: 1 — серпімді, 0 — жабысып қалады) ----------
export function collide({ m1, v1, m2, v2, e = 1 }) {
  const M = m1 + m2, vc = (m1 * v1 + m2 * v2) / M, dv = v1 - v2;
  return { u1: vc - (e * m2 * dv) / M, u2: vc + (e * m1 * dv) / M };
}
// ---------- көкжиекке бұрыш жасай лақтыру (ауа кедергісіз, h₀ биіктіктен) ----------
export function projectile({ v0, a, h0 = 0, g = G_EARTH }) {
  const vx = v0 * Math.cos(a), vy = v0 * Math.sin(a), T = (vy + Math.sqrt(vy * vy + 2 * g * h0)) / g;
  return { T, L: vx * T, H: h0 + (vy * vy) / (2 * g), vx, vy };
}
// Ауа кедергісімен: шардың күй векторы [x, y, vx, vy] үшін туынды.
export function ballFlight({ m, r, g = G_EARTH, air = true }) {
  return (t, [, , vx, vy]) => {
    const v = Math.hypot(vx, vy), F = air && v > 0 ? sphereDrag(r, v) : 0;
    return [vx, vy, (-F * vx) / (v || 1) / m, -g - (F * vy) / (v || 1) / m];
  };
}
// ---------- электромагнит ----------
// Өзектің ұшындағы индукция (қанығумен): B = B_s·th(μ₀μNI / (l·B_s)); тарту күші F = B²S / (2μ₀).
// Қыстырғыштар тізбегін бірінші қыстырғыш ұстайды, сондықтан n = ⌊F / (m_қ g)⌋. μ мен S — тәжірибеге сай алынған тиімді мәндер.
export function electromagnet({ N, I, core = true, l = 0.05, mu = 60, Bs = 1.6, S = 2.5e-6, mClip = 5e-4, g = G_EARTH }) {
  const B = Bs * Math.tanh((MU0 * (core ? mu : 1) * N * I) / (l * Bs)), F = (B * B * S) / (2 * MU0);
  return { B, F, n: Math.floor(F / (mClip * g)) };
}
// ---------- меншікті жылусыйымдылық: Q = cmΔt, мұз балқуы λ = 3,3·10⁵ Дж/кг ----------
// Q жылу берілгенде заттың температурасы (мұз −20 °C-тан: қызу → 0 °C-та балқу → су ретінде қызу); boil — қайнау температурасы (су 100 °C).
export function heatSubstance(Q, { c, m, t0 = 20, ice = false, lambda = 3.3e5, cw = 4200, boil }) {
  if (!ice) return Math.min(boil ?? Infinity, t0 + Q / (c * m));
  const q1 = c * m * (0 - t0);
  if (Q <= q1) return t0 + Q / (c * m);
  if (Q <= q1 + lambda * m) return 0;
  return Math.min(boil ?? 100, (Q - q1 - lambda * m) / (cw * m));
}
// ---------- RC тізбегі ----------
export function rc({ E, R, C, t, mode = 'charge', U0 = 0 }) {
  const tau = R * C, k = Math.exp(-t / tau);
  const U = mode === 'charge' ? E + (U0 - E) * k : U0 * k;
  const I = mode === 'charge' ? (E - U) / R : U / R;
  return { tau, U, I, q: C * U, W: (C * U * U) / 2 };
}

// ================= 6-топ =================
// ---------- трансформатор ----------
// Шашырау ағыны жоқ трансформатор: U₂ = U₁N₂/N₁. Жүктемеде I₂ = U₂/R, P₁ = P₂/η, I₁ = P₁/U₁.
// Бос жүріс (магниттеу) тогы ескерілмейді — 2D нұсқамен бірдей модель.
export function transformer({ U1, N1, N2, Rl, eta = 1 }) {
  const k = N1 / N2, U2 = U1 / k, I2 = Rl > 0 && isFinite(Rl) ? U2 / Rl : 0, P2 = U2 * I2, P1 = P2 / eta;
  return { k, U2, I2, P2, P1, I1: U1 > 0 ? P1 / U1 : 0 };
}

// ---------- электромагниттік индукция ----------
// Магнит — ұзындығы l, осі бойымен біркелкі магниттелген білеуше (магнит моменті m = B_r·V/μ₀).
// Радиусы a бір орамнан өтетін ағын (өзара индукция арқылы, жіңішке магнит үшін дәл): Φ₁(x) = μ₀m/(2l)·[g(x + l/2) − g(x − l/2)], g(s) = s/√(a² + s²).
// Ұзындығы L_c, N орамы біркелкі оралған катушка (d — магнит центрінің катушка центрінен қашықтығы):
// Φ = μ₀mN/(2lL_c)·[H(d + l/2) − H(d − l/2)], H(x) = √(a² + (x + L_c/2)²) − √(a² + (x − L_c/2)²). ЭҚК: ε = −dΦ/dt = −(dΦ/dd)·v.
export function coilFlux({ d, m, l, a, Lc, N }) {
  const H = (x) => Math.hypot(a, x + Lc / 2) - Math.hypot(a, x - Lc / 2);
  const dH = (x) => (x + Lc / 2) / Math.hypot(a, x + Lc / 2) - (x - Lc / 2) / Math.hypot(a, x - Lc / 2);
  const K = (MU0 * m * N) / (2 * l * Lc);
  return { phi: K * (H(d + l / 2) - H(d - l / 2)), dphi: K * (dH(d + l / 2) - dH(d - l / 2)) };
}

// ---------- призмадағы дисперсия ----------
// Коши формуласы: n(λ) = A + B/λ² (λ — мкм).
export const cauchy = (A, B, nm) => A + B / (nm / 1000) ** 2;
// Призманың бас қимасындағы сәуле: i — бірінші жаққа түсу бұрышы, A — сындыру бұрышы. δ = i + i₂ − A.
export function prismDev({ n, A, i }) {
  const r1 = Math.asin(Math.sin(i) / n), r2 = A - r1, s = n * Math.sin(r2);
  if (Math.abs(s) > 1) return { tir: true, r1, r2, i2: null, dev: null };
  const i2 = Math.asin(s);
  return { tir: false, r1, r2, i2, dev: i + i2 - A };
}
// Ең кіші ауытқу (сәуле призманың ішінде табанына параллель): n = sin((A + δ_min)/2) / sin(A/2).
export const prismMinDev = (n, A) => 2 * Math.asin(Math.min(1, n * Math.sin(A / 2))) - A;

// ---------- Кирхгоф ережелері: екі ЭҚК, үш тармақ ----------
// A түйінінің потенциалы (B = 0): V = (E₁/R₁ + E₂/R₂)/(1/R₁ + 1/R₂ + 1/R₃). Токтар: I₁ = (E₁ − V)/R₁, I₂ = (E₂ − V)/R₂ (көз арқылы A-ға қарай), I₃ = V/R₃ (A-дан B-ға).
export function twoSources({ E1, E2, R1, R2, R3 }) {
  const V = (E1 / R1 + E2 / R2) / (1 / R1 + 1 / R2 + 1 / R3);
  return { V, I1: (E1 - V) / R1, I2: (E2 - V) / R2, I3: V / R3 };
}

// ---------- Джоуль–Ленц заңы ----------
// Тізбектей екі спираль (R₁, R₂) және реостат: I = U/(R₁ + R₂ + R_р). Q = I²Rt.
// Су мен калориметрдің ішкі ыдысы бірге жылиды: Δt = Q/(c_су·m + C_ыд). Сыртқа жылу шығыны ескерілмейді; су 100 °C-тан асып қызбайды.
export function jouleLenz({ U, R1, R2, Rr = 0, t, m, cw = 4200, Ccal = 0, T0 = 20 }) {
  const I = U / (R1 + R2 + Rr), Q1 = I * I * R1 * t, Q2 = I * I * R2 * t, C = cw * m + Ccal;
  return { I, U1: I * R1, U2: I * R2, P1: I * I * R1, P2: I * I * R2, Q1, Q2, T1: Math.min(100, T0 + Q1 / C), T2: Math.min(100, T0 + Q2 / C) };
}

// ================= 7-топ =================
// ---------- еркін өшетін тербелістер ----------
// m·x'' = −kx − bx'. γ = b/(2m), ω₀ = √(k/m). γ < ω₀ — периодты өшу: ω = √(ω₀² − γ²), T = 2π/ω,
// логарифмдік декремент δ = γT, сапалылық Q = ω₀/(2γ). γ ≥ ω₀ — апериодты қозғалыс.
// Тыныштықтан x₀ ауытқуымен босатылса: x(t) = x₀e^(−γt)(cos ωt + (γ/ω) sin ωt).
export function damped({ m, k, b }) {
  const g = b / (2 * m), w0 = Math.sqrt(k / m), per = g < w0, w = per ? Math.sqrt(w0 * w0 - g * g) : 0;
  return { gamma: g, w0, w, T: per ? (2 * Math.PI) / w : null, dec: per ? (g * 2 * Math.PI) / w : null, Q: g > 0 ? w0 / (2 * g) : Infinity, regime: g < w0 * (1 - 1e-9) ? 'periodic' : g > w0 * (1 + 1e-9) ? 'aperiodic' : 'critical' };
}
export function dampedX({ m, k, b, x0, t }) {
  const { gamma: g, w0, w } = damped({ m, k, b });
  if (g < w0 * (1 - 1e-9)) return x0 * Math.exp(-g * t) * (Math.cos(w * t) + (g / w) * Math.sin(w * t));
  if (g > w0 * (1 + 1e-9)) { const s = Math.sqrt(g * g - w0 * w0), r1 = -g + s, r2 = -g - s; return (x0 * (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t))) / (r2 - r1); }
  return x0 * (1 + g * t) * Math.exp(-g * t);
}

// ---------- айнымалы ток генераторы ----------
// Рамка біртекті өрісте ω = 2πν бұрыштық жылдамдықпен айналады: Φ = BS cos ωt, e = NBSω sin ωt.
export function generator({ N, B, S, nu, t }) {
  const w = 2 * Math.PI * nu, Em = N * B * S * w;
  return { w, Em, phi: B * S * Math.cos(w * t), e: Em * Math.sin(w * t), Eeff: Em / Math.SQRT2, T: 1 / nu };
}

// ---------- электролиз ----------
// Фарадей заңдары: m = kIt, k = M/(zF). F = 96 485 Кл/моль.
export const FARADAY = 96485;
export const electroK = (M, z) => M / (z * FARADAY); // кг/Кл (M — кг/моль)

// ---------- дифракциялық тор ----------
// d sin φ = kλ. Максимумның экрандағы орны x = L tg φ. Ең үлкен рет k_max = ⌊d/λ⌋ (sin φ < 1).
export function grating({ d, lam, L }) {
  const kmax = Math.floor(d / lam - 1e-12), orders = [];
  for (let k = -kmax; k <= kmax; k++) { const s = (k * lam) / d, phi = Math.asin(s); orders.push({ k, phi, x: L * Math.tan(phi) }); }
  return { kmax, orders };
}

// ================= 8-топ =================
// ---------- науадағы шар (Галилей тәжірибесі) ----------
// Тұтас шар сырғанаусыз домалайды: a = g sin α / (1 + I/(mr²)) = (5/7) g sin α. Шардың науадағы тірек нүктелері
// екі жиекте болса, тиімді радиус кішірейеді — бұл жерде ескерілмейді (2D нұсқамен бірдей модель).
export const rollAccel = (sinA, g = G_EARTH) => (5 / 7) * g * sinA;

// ---------- айнымалы ток қуаты ----------
// u = U√2 sin ωt, i = I√2 sin(ωt − φ); p = ui = UI[cos φ − cos(2ωt − φ)]. P = UI cos φ, Q = UI sin φ, S = UI.
export function acPower({ U, I, phi, w = 2 * Math.PI * 50, t = 0 }) {
  const u = U * Math.SQRT2 * Math.sin(w * t), i = I * Math.SQRT2 * Math.sin(w * t - phi);
  return { u, i, p: u * i, P: U * I * Math.cos(phi), Q: U * I * Math.sin(phi), S: U * I };
}

// ---------- тізбектей RLC тізбегі (кернеулер резонансы) ----------
// Z = √(R² + (ωL − 1/(ωC))²), I = U/Z, ν₀ = 1/(2π√(LC)), Q = (1/R)√(L/C). tg φ = (X_L − X_C)/R.
export function rlc({ U, R, L, C, nu }) {
  const w = 2 * Math.PI * nu, XL = w * L, XC = 1 / (w * C), Z = Math.hypot(R, XL - XC), I = U / Z;
  return { XL, XC, Z, I, UR: I * R, UL: I * XL, UC: I * XC, phi: Math.atan2(XL - XC, R), nu0: 1 / (2 * Math.PI * Math.sqrt(L * C)), Q: Math.sqrt(L / C) / R };
}

// ---------- тұрақты магниттер ----------
// Магнит — екі нүктелік «магнит заряды» (±q_m): B = (μ₀/4π) Σ q_m r / r³. Өріс сызықтарының пішінін сапалық дұрыс береді;
// жолақ магниттің жанындағы нақты өріс шамасы (полюстер беттік таралған) модельде дәл емес.
export function poleField(poles, x, y, z = 0, soft = 1e-5) {
  let bx = 0, by = 0, bz = 0;
  for (const p of poles) { const dx = x - p.x, dy = y - p.y, dz = z - p.z, r2 = dx * dx + dy * dy + dz * dz + soft, r3 = r2 * Math.sqrt(r2); bx += (p.q * dx) / r3; by += (p.q * dy) / r3; bz += (p.q * dz) / r3; }
  return [bx, by, bz];
}

// ---------- Бернулли теңдеуі ----------
// Үзіліссіздік: S₁v₁ = S₂v₂. Бернулли (көлденең құбыр): p + ρv²/2 = const ⇒ Δp = ρ(v₂² − v₁²)/2, Δh = Δp/(ρg).
export function venturi({ v1, ratio, rho = 1000, g = G_EARTH }) {
  const v2 = v1 * ratio, dp = (rho * (v2 * v2 - v1 * v1)) / 2;
  return { v2, dp, dh: dp / (rho * g) };
}
// Жұқа профиль теориясы: C_L = 2π α (кіші бұрыштарда, ағын үзілмейді), F = C_L ρ v² S / 2.
export const thinWingLift = ({ v, alpha, S, rho = 1.2 }) => 2 * Math.PI * alpha * 0.5 * rho * v * v * S;

// ================= 9-топ =================
// АСТ: [−1; 1] аралығындағы кернеуді n разрядты кодқа айналдыру (N = 2ⁿ деңгей, шеткі деңгейлер ±1)
export function adcQuantize(v, n) {
  const N = 2 ** n, lv = Math.max(0, Math.min(N - 1, Math.round(((v + 1) / 2) * (N - 1))));
  return { level: lv, q: (lv / (N - 1)) * 2 - 1, code: lv.toString(2).padStart(n, '0') };
}
// Дискреттелген синусоидадан көрінетін жиілік (алиасинг): f_көр = |f − f_д·round(f/f_д)|
export const aliasFreq = (f, fs) => Math.abs(f - fs * Math.round(f / fs));
// Адиабаталық (Пуассон) және изотермалық процестер: r = V₁/V
export function gasCompress({ r, p0 = 101.3e3, T0 = 293, gamma = 1.4, adiabatic = true }) {
  if (!adiabatic) return { p: p0 * r, T: T0 };
  return { p: p0 * r ** gamma, T: T0 * r ** (gamma - 1) };
}
// Масса ақауы мен байланыс энергиясы (атомдық массалар бойынша, электрондар ¹H-тің массасында ескеріледі)
export const M_H1 = 1.007825, M_N = 1.008665, U_MEV = 931.494;
export function bindingEnergy({ Z, A, M }) {
  const dm = Z * M_H1 + (A - Z) * M_N - M, E = dm * U_MEV;
  return { dm, E, e: E / A };
}
// Жартылай эмпирикалық (Вайцзеккер) формула, тұрақты ядролар үшін Z(A) жуықтауымен
export function semfPerNucleon(A) {
  const Z = Math.round(A / (1.98 + 0.0155 * A ** (2 / 3)));
  const B = 15.75 * A - 17.8 * A ** (2 / 3) - (0.711 * Z * (Z - 1)) / A ** (1 / 3) - (23.7 * (A - 2 * Z) ** 2) / A;
  return Math.max(0, B / A);
}
// Жылулық сәулелену
export const H_PL = 6.62607e-34, C_L = 2.99792e8, K_B = 1.380649e-23, WIEN_B = 2.8978e-3, SIGMA_SB = 5.6704e-8;
export const planck = (lam, T) => (2 * H_PL * C_L * C_L) / lam ** 5 / (Math.exp((H_PL * C_L) / (lam * K_B * T)) - 1); // Вт/(м²·ср·м)
export const rayleighJeans = (lam, T) => (2 * C_L * K_B * T) / lam ** 4;
// Сутек атомы (Бор моделі)
export const bohrE = (n) => -13.6057 / (n * n); // эВ
export const bohrR = (n) => 0.0529177 * n * n; // нм
export const HC_EVNM = 1239.84;
export function bohrTransition(a, b) {
  const dE = bohrE(a) - bohrE(b); // > 0 — шығарылады, < 0 — жұтылады
  return { dE, lam: dE === 0 ? Infinity : HC_EVNM / Math.abs(dE), emit: dE > 0 };
}

// ================= 10-топ =================
// Айнымалы ток: әсерлік мәндер
export const rms = (Um) => Um / Math.SQRT2;
// Орташа жылдамдық (екі бөлік)
export function avgSpeed({ s1, v1, s2, v2 }) { const t1 = s1 / v1, t2 = s2 / v2; return { t1, t2, v: (s1 + s2) / (t1 + t2), mean: (v1 + v2) / 2 }; }
// Судың қаныққан буының қысымы — Антуан теңдеуі (мм сын. бағ. → кПа), 1–100 °C және 100–374 °C аралықтары үшін екі коэффициенттер жиыны
export function psatWater(t) {
  const [A, B, C] = t < 100 ? [8.07131, 1730.63, 233.426] : [8.14019, 1810.94, 244.485];
  return (10 ** (A - B / (C + t)) * 101.325) / 760;
}
export function tBoil(p) { let lo = 0, hi = 250; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (psatWater(m) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
// Тежелу: реакция кезіндегі жол мен тежелу жолы (v₀ — м/с, a — м/с²)
export function braking({ v0, a, tr = 1 }) { const sr = v0 * tr, sb = (v0 * v0) / (2 * a); return { sr, sb, s: sr + sb, tb: v0 / a }; }

// ================= 11-топ =================
export const EPS0 = 8.8541878e-12;
// Жазық конденсатор: U = const (ток көзіне қосулы) не q = const (ажыратылған).
export function flatCap({ S, d, eps = 1, U, q, conn = 'on' }) {
  const C = (EPS0 * eps * S) / d, u = conn === 'on' ? U : q / C, Q = C * u;
  return { C, U: u, q: Q, E: u / d, W: 0.5 * C * u * u, sigma: Q / S };
}
// Капиллярдағы сұйық бағанының биіктігі (Жюрен заңы), h < 0 — төмендеу.
export const jurin = ({ sigma, rho, r, theta = 0, g = G_EARTH }) => (2 * sigma * Math.cos(theta)) / (rho * g * r);
// Карно циклі (идеал газ, ν моль, γ): 1→2 изотерма T1, 2→3 адиабата, 3→4 изотерма T2, 4→1 адиабата.
export const R_GAS = 8.314;
export function carnotCycle({ T1, T2, V1, r, nu = 1, gamma = 5 / 3 }) {
  const k = (T1 / T2) ** (1 / (gamma - 1)), V2 = V1 * r, V3 = V2 * k, V4 = V1 * k;
  const Q1 = nu * R_GAS * T1 * Math.log(r), Q2 = nu * R_GAS * T2 * Math.log(V3 / V4);
  return { V: [V1, V2, V3, V4], Q1, Q2, A: Q1 - Q2, eta: 1 - T2 / T1, dS: Q1 / T1 };
}
export function carnotPoint(c, T1, T2, u, nu = 1, gamma = 5 / 3) { // u ∈ [0, 4)
  const [V1, V2, V3, V4] = c.V, ph = Math.floor(u) % 4, f = u - Math.floor(u);
  let V, T;
  if (ph === 0) { V = V1 * (V2 / V1) ** f; T = T1; }
  else if (ph === 1) { V = V2 * (V3 / V2) ** f; T = T1 * (V2 / V) ** (gamma - 1); }
  else if (ph === 2) { V = V3 * (V4 / V3) ** f; T = T2; }
  else { V = V4 * (V1 / V4) ** f; T = T2 * (V4 / V) ** (gamma - 1); }
  return { V, T, p: (nu * R_GAS * T) / V, ph };
}
// Максвелл үлестірімі (3D): a = √(kT/m).
export const maxwellPdf = (v, a) => Math.sqrt(2 / Math.PI) * (v * v) / a ** 3 * Math.exp((-v * v) / (2 * a * a));
export const meanSpeed = (T, m) => Math.sqrt((8 * K_B * T) / (Math.PI * m));

// ================= 12-топ =================
export const G_GRAV = 6.674e-11;
// Кавендиштің бұралмалы таразысы: екі кіші шар (m, иіні L), екі үлкен шар (M, центрлер арасы r), жіптің бұралу қатаңдығы κ.
export function torsionBalance({ M, r, m = 0.015, L = 0.05, kappa = 2e-8 }) {
  const F = (G_GRAV * M * m) / (r * r), tau = 2 * F * L, I = 2 * m * L * L;
  return { F, tau, theta: tau / kappa, I, T: 2 * Math.PI * Math.sqrt(I / kappa) };
}
export const gFromTorsion = ({ theta, r, M, m = 0.015, L = 0.05, kappa = 2e-8 }) => (kappa * theta * r * r) / (2 * L * M * m);
// Шырақтың көкжиектік координаталары: φ — ендік, δ — ауытқу, t — сағаттық бұрыш (меридианнан батысқа), барлығы градуспен.
// A — оңтүстіктен батысқа қарай өлшенетін азимут.
export function horizonCoords(phi, dec, t) {
  const r = Math.PI / 180, f = phi * r, d = dec * r, H = t * r;
  const sinh = Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H);
  const h = Math.asin(Math.max(-1, Math.min(1, sinh)));
  const A = Math.atan2(Math.cos(d) * Math.sin(H), Math.sin(f) * Math.cos(d) * Math.cos(H) - Math.cos(f) * Math.sin(d));
  return { h: h / r, A: ((A / r) + 360) % 360 };
}
export const upperCulmination = (phi, dec) => (dec <= phi ? 90 - phi + dec : 90 + phi - dec);
// Гальваникалық элементтердің батареясы: n бірдей элемент тізбектей, әрқайсысының ЭҚК-і E1, ішкі кедергісі r1;
// жүктеме — жарықдиод (тура кернеуі Vf, ашық кедергісі Rd) не ештеңе (вольтметр ғана).
export function cellBattery({ E1, n, r1, led = false, Vf = 1.8, Rd = 100 }) {
  const E = E1 * n, R = r1 * n, I = led ? Math.max(0, (E - Vf) / (R + Rd)) : 0;
  return { E, R, I, U: E - I * R };
}
// Жазық көпбұрыш (біртекті пластина): ауданы, массалар центрі, центр арқылы өтетін перпендикуляр осьтегі I/(σ).
export function polygonProps(pts) {
  let A = 0, cx = 0, cy = 0, Ixx = 0, Iyy = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], c = x0 * y1 - x1 * y0;
    A += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c; Ixx += (y0 * y0 + y0 * y1 + y1 * y1) * c; Iyy += (x0 * x0 + x0 * x1 + x1 * x1) * c;
  }
  A /= 2; cx /= 6 * A; cy /= 6 * A; Ixx /= 12; Iyy /= 12;
  const s = Math.sign(A); A = Math.abs(A); Ixx *= s; Iyy *= s;
  return { A, cx, cy, Jc: Ixx + Iyy - A * (cx * cx + cy * cy) }; // Jc — полярлық момент (σ = 1), центр арқылы
}
// Цефеидалар: период — жарқырау тәуелділігі (V жолағы, Benedict т.б., 2007): M = −2,43(lg P − 1) − 4,05.
export const cepheidM = (Pd) => -2.43 * (Math.log10(Pd) - 1) - 4.05;
export const distanceFromModulus = (m, M) => 10 ** ((m - M + 5) / 5);

// ================= 13-топ =================
// Тізбекті есептеу: түйіндік потенциалдар әдісі. items: [{a, b, g, E}] — a, b түйін нөмірлері, g — өткізгіштік (См),
// E — ЭҚК (ток көзі үшін: «+» қысқышы b ұшында, ішкі кедергісі 1/g). Қайтарады: V (потенциалдар) және әр элементтің a → b тогы.
export function nodalSolve(n, items) {
  const A = Array.from({ length: n }, (_, i) => { const r = new Float64Array(n); r[i] = 1e-9; return r; }), z = new Float64Array(n);
  for (const it of items) {
    if (!it.g) continue;
    A[it.a][it.a] += it.g; A[it.b][it.b] += it.g; A[it.a][it.b] -= it.g; A[it.b][it.a] -= it.g;
    if (it.E) { z[it.b] += it.E * it.g; z[it.a] -= it.E * it.g; }
  }
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (p !== c) { [A[c], A[p]] = [A[p], A[c]]; [z[c], z[p]] = [z[p], z[c]]; }
    if (Math.abs(A[c][c]) < 1e-15) continue;
    for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; if (!f) continue; for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]; z[r] -= f * z[c]; }
  }
  const V = new Float64Array(n);
  for (let c = n - 1; c >= 0; c--) { let s = z[c]; for (let k = c + 1; k < n; k++) s -= A[c][k] * V[k]; V[c] = Math.abs(A[c][c]) < 1e-15 ? 0 : s / A[c][c]; }
  const I = items.map((it) => (it.E ? (it.E - (V[it.b] - V[it.a])) * it.g : (V[it.a] - V[it.b]) * it.g));
  return { V, I };
}

// Шеңбер бойымен бірқалыпты қозғалыс
export const circular = ({ R, T }) => { const w = (2 * Math.PI) / T, v = w * R; return { v, w, nu: 1 / T, a: v * v / R }; };

// Снаряд жоғарғы нүктеде екі жарқыншаққа бөлінеді (f — бірінші жарқыншақтың массалық үлесі, dv — салыстырмалы серпін,
// az — жарылыс бағытының траектория жазықтығынан бұрылу бұрышы). Ішкі күштер импульсті өзгертпейді: m₁u₁ + m₂u₂ = 0.
// Координаттар: x — алға, y — жоғары, z — бүйірге. Жерге түскен жарқыншақ тоқтайды (сонда массалар центрі параболадан ауытқиды).
export function shellBurst({ v0, ang, f, dv, az = 0, g = G_EARTH }, t) {
  const a = (ang * Math.PI) / 180, vx = v0 * Math.cos(a), vy = v0 * Math.sin(a), tb = vy / g, h = (vy * vy) / (2 * g), b = (az * Math.PI) / 180;
  if (t < tb) { const p = [vx * t, vy * t - (g * t * t) / 2, 0]; return { boom: false, tb, c: p, p1: p, p2: p, land1: null, land2: null }; }
  const dir = [Math.cos(b), 0.4, Math.sin(b)], u1 = dir.map((d) => d * dv * (1 - f)), u2 = dir.map((d) => -d * dv * f);
  const frag = (u) => {
    const v = [vx + u[0], u[1], u[2]], tl = (v[1] + Math.sqrt(v[1] * v[1] + 2 * g * h)) / g, s = Math.min(t - tb, tl);
    return { p: [vx * tb + v[0] * s, h + v[1] * s - (g * s * s) / 2, v[2] * s], tl: tb + tl };
  };
  const A = frag(u1), B = frag(u2);
  return { boom: true, tb, p1: A.p, p2: B.p, c: A.p.map((x, i) => f * x + (1 - f) * B.p[i]), land1: A.tl, land2: B.tl };
}

// Кулон заңы және жіпке ілінген екі бірдей шариктің тепе-теңдігі (ілу нүктелерінің арасы d, жіп ұзындығы L, масса m)
export const K_COUL = 8.988e9;
export const coulombF = (q1, q2, r) => (K_COUL * q1 * q2) / (r * r);
export function coulombEq({ q1, q2, d, L = 0.3, m = 0.002, rb = 0.01, g = G_EARTH }) {
  // әр шариктің бұрышы θ (тебілгенде > 0): tg θ = F / (mg), r = d + 2L sin θ; қосарланған бөлу әдісімен шешеміз
  const f = (th) => { const r = d + 2 * L * Math.sin(th); return Math.tan(th) * m * g - coulombF(q1, q2, r); };
  // жоғарыдан төмен қарай ізделеді: бірінші таңба ауысуы — орнықты тепе-теңдік (тартылыста жақынырақ орнықсыз түбір де болады)
  const th0 = Math.asin(Math.max(-1, (2 * rb - d) / (2 * L))), N = 4000; let lo = null, hi = 1.4;
  for (let i = 1; i <= N; i++) { const th = 1.4 - ((1.4 - th0) * i) / N; if (f(th) < 0) { lo = th; break; } hi = th; }
  if (lo === null) return { th: th0, r: 2 * rb, F: coulombF(q1, q2, 2 * rb), touch: true };
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (f(mid) > 0) hi = mid; else lo = mid; }
  const th = (lo + hi) / 2, r = d + 2 * L * Math.sin(th);
  return { th, r, F: coulombF(q1, q2, r), touch: false };
}

// ================= 14-топ және одан кейінгілер =================
export const craneLift = ({ m, N, h, g = 9.8 }) => { const F = m * g, v = N / F; return { F, v, A: F * h, T: (F * h) / N }; };
// Критикалық масса: бір топты диффузиялық жуықтау k = k∞/(1 + (πM/r_эфф)²), M ≈ 3,16 см; шағылдырғыш r_эфф-ті ≈ 3 см арттырады (2D-мен бірдей)
export const critK = ({ r, enr, refl = false }) => { const kinf = 1 + (1.3 * (enr - 15)) / 78, re = r + (refl ? 3 : 0); return kinf / (1 + ((Math.PI * 3.16) / re) ** 2); };
export const E_CH = 1.602e-19, M_E = 9.109e-31;
// Электрондық-сәулелік түтік: пластиналар ұзындығы lp, арақашықтығы dp, пластиналардан экранға дейін Ls (2D-мен бірдей)
export function crtDeflect({ Ua, U, lp = 0.04, dp = 0.01, Ls = 0.16 }) {
  const v = Math.sqrt((2 * E_CH * Ua) / M_E), a = (E_CH * U) / (M_E * dp), t = lp / v, y1 = (a * t * t) / 2, vy = a * t;
  return { v, a, y1, vy, Y: y1 + (vy / v) * Ls, hit: Math.abs(y1) >= dp / 2, xhit: Math.abs(y1) >= dp / 2 ? v * Math.sqrt(dp / Math.abs(a)) : lp };
}
export const curieM = (T, Tc) => (T >= Tc ? 0 : Math.pow(1 - (T + 273) / (Tc + 273), 0.35));
// Электронның де Бройль толқын ұзындығы (релятивистік емес, 2D-мен бірдей) және графит дифракциясының сақина радиусы (экранға дейін L)
export const deBroglie = (U) => H_PL / Math.sqrt(2 * M_E * E_CH * U);
export const ringR = (lam, d, L = 0.14) => L * Math.tan(2 * Math.asin(lam / (2 * d)));
// Радиоактивті ыдырау: бір ядроның dt ішінде ыдырау ықтималдығы және ыдырау заңы
export const decayP = (dt, T) => 1 - Math.pow(2, -dt / T);
export const decayN = (N0, t, T) => N0 * Math.pow(2, -t / T);
// Жазық конденсатор, диэлектрик пластина жартылай енгізілген (паралель бөліктер): C = C₀(f·ε + 1 − f)
export function capDielectric({ eps, f, mode, S = 0.01, d = 0.002, U0 = 100 }) {
  const C0 = (8.854e-12 * S) / d, C = C0 * (f * eps + (1 - f));
  let q, U; if (mode === 'U') { U = U0; q = C * U; } else { q = C0 * U0; U = q / C; }
  return { C0, C, q, U, E: U / d, W: (C * U * U) / 2 };
}
// Жартылай өткізгіш диод: Шокли теңдеуі I = Iₛ(e^(U/(nV_T)) − 1), Iₛ = 1 нА, nV_T = 0,05 В (2D-мен бірдей модель), жабу қабатының салыстырмалы ені
export const diodeI = (U, Is = 1e-9, nVt = 0.05) => Is * (Math.exp(Math.min(U, 0.9) / nVt) - 1);
export const depletionW = (U) => Math.max(0.03, 0.12 * Math.sqrt(Math.max(0.02, 0.75 - U) / 0.75));
// Доплер эффектісі (қозғалмайтын орта, көз қозғалады): алдында f·c/(c − v), артында f·c/(c + v); v ≥ c болса алдына дыбыс жетпейді (null).
export const dopplerSrc = (f, v, c = 340) => ({ fa: v < c ? (f * c) / (c - v) : null, fb: (f * c) / (c + v) });
// Ауадағы дыбыс жылдамдығы (жуық): v ≈ 331 + 0,6·t (м/с), t — °C; жаңғырық: s = v·t/2.
export const soundAir = (T) => 331 + 0.6 * T;
export const echoDist = (v, t) => (v * t) / 2;
// Лифт қозғалысының кестесі: [[ұзақтық, үдеу], ...] → t мезетіндегі {a, v, y}; P = m(g + a).
export function liftPhase(L, t) {
  let acc = 0, v = 0, y = 0;
  for (const [d0, a] of L) { const d = Math.min(d0, Math.max(0, t - acc)); y += v * d + (a * d * d) / 2; v += a * d; if (t < acc + d0) return { a, v, y }; acc += d0; }
  return { a: 0, v: 0, y, done: true };
}
// Қисық жол бойымен сырғанау (Лагранж теңдеуі, бір еркіндік дәрежесі x): x'' = −(g + y''·x'²)·y'/(1 + y'²) − c·x'.
// f = {y, d, dd} — жол пішіні және оның туындылары. RK4 қадамы (c = 0 кезде энергия іс жүзінде дәл сақталады).
export function skateStep(f, x, u, c, dt, g = 9.8) {
  const A = (x, u) => { const yp = f.d(x); return (-(g + f.dd(x) * u * u) * yp) / (1 + yp * yp) - c * u; };
  const k1x = u, k1u = A(x, u), k2x = u + (k1u * dt) / 2, k2u = A(x + (k1x * dt) / 2, k2x), k3x = u + (k2u * dt) / 2, k3u = A(x + (k2x * dt) / 2, k3x), k4x = u + k3u * dt, k4u = A(x + k3x * dt, k4x);
  return { x: x + ((k1x + 2 * k2x + 2 * k3x + k4x) * dt) / 6, u: u + ((k1u + 2 * k2u + 2 * k3u + k4u) * dt) / 6 };
}
// Тік қозғалыс квадраттық кедергімен: a = −g − k·v·|v| (k = c/m). Трапеция қадамы: k = 0 болғанда дәл (тұрақты үдеу).
export function ballFlight1D(h, v, k, dt, g = 9.8) { const v1 = v + (-g - k * v * Math.abs(v)) * dt; return { h: h + ((v + v1) / 2) * dt, v: v1 }; }
// Кривошип-шатун механизмі: поршеньнің жоғарғы өлі нүктеден қашықтығы x(φ) = r + L − (r·cos φ + √(L² − r²·sin² φ)); жүріс = 2r.
export const pistonX = (a, r, L) => r + L - (r * Math.cos(a) + Math.sqrt(L * L - r * r * Math.sin(a) ** 2));
// Өлшеу сериясын өңдеу: орташа мән, орташа абсолют қателік ΔT = Σ|Tᵢ − T̄|/n (ең кемі 0,005 — аспап дәлдігі), ε = ΔT/T̄·100 %.
export function measStats(list) {
  const n = list.length; if (!n) return null;
  const mean = list.reduce((a, b) => a + b, 0) / n, d = Math.max(0.005, list.reduce((a, b) => a + Math.abs(b - mean), 0) / n);
  return { n, mean, d, eps: (d / mean) * 100 };
}
// Транзит тереңдігі ΔF/F = (Rп/R*)²; Rп — Жер радиусымен, R* — Күн радиусымен (R☉ ≈ 109 R⊕).
export const transitDepth = (RpEarth, RsSun) => (RpEarth / (RsSun * 109)) ** 2;
// Көз — жұқа линза моделі: L — торқабыққа дейінгі қашықтық (м), d — нәрсеге дейін (м), Dg — көзілдірік (дптр).
// Аккомодация көз бұршағының күшін 60…64 дптр аралығында таңдайды; кескін қашықтығы f = 1/(De + Dg − 1/d).
export function eyeCalc({ L, d, Dg = 0, Dmin = 60, Dacc = 4 }) {
  const inv = Number.isFinite(d) ? 1 / d : 0, need = 1 / L + inv - Dg, De = Math.max(Dmin, Math.min(Dmin + Dacc, need)), f = 1 / (De + Dg - inv);
  return { L, f, De, sharp: Math.abs(f - L) < 0.0002 };
}
// Рейнольдс саны Re = ρvd/η (ρ — кг/м³, v — м/с, d — м, η — Па·с).
export const reynolds = (rho, v, d, eta) => (rho * v * d) / eta;
// Горизонталь беттегі брусок: тарту күші F, үйкеліс коэффициенті μ (тыныштық = сырғанау, 2D нұсқадағыдай).
export function forcesOnBlock(m, F, mu, g = G_EARTH) {
  const N = m * g, Fmax = mu * N, slide = F > Fmax;
  return { mg: m * g, N, Fmax, Ff: slide ? Fmax : F, slide, a: slide ? (F - Fmax) / m : 0 };
}
// Франк — Герц: сынаптың бірінші қозу энергиясы (эВ) және анод тогының сапалық моделі (салыстырмалы бірлік, 2D нұсқадағыдай):
// I ∝ U^1,5, әр 4,9 В сайын 0,9 В аралығында ток 75 %-ға дейін кемиді.
export const FH_E1 = 4.9;
export function fhCurrent(U) {
  const n = Math.floor(U / FH_E1), rem = U - n * FH_E1, base = Math.pow(Math.max(0, U), 1.5) * 0.06;
  const dip = rem < 0.9 && n > 0 ? 1 - 0.75 * (1 - rem / 0.9) : 1;
  return Math.max(0, base * (0.55 + 0.45 * dip));
}
// Отынның жылуы: суға өткен жылу η·q·m_о = c·m_с·(t − t₀); t 100 °C-тан аспайды. fuelNeed — t₀-ден 100 °C-қа дейін қыздыруға керек отын (кг).
export const fuelTemp = (q, mf, eta, mw, T0 = 20, c = 4200) => Math.min(100, T0 + (q * mf * eta) / (c * mw));
export const fuelNeed = (q, eta, mw, T0 = 20, c = 4200) => (c * mw * (100 - T0)) / (q * eta);
// Балқымалы сақтандырғыштың қызуы (сапалық модель, 2D нұсқадағыдай): I > Iн болса қызу (I/Iн)²·0,8·dt-ға артады, әйтпесе 0,5·dt-ға суиды; 1-ден асса — күйеді.
export const fuseHeatStep = (h, I, In, dt) => Math.max(0, h + (I > In ? (I / In) ** 2 * dt * 0.8 : -dt * 0.5));
// Термоядролық синтез (D–T): ⟨σv⟩ ∝ T^(−2/3)·exp(−19,94/T^(1/3)), T — кэВ (Гамов шыңы жуықтауы, T ≲ 25 кэВ).
// fusionRate(T, млн К) — модельдегі реакция жиілігі (1/с), 150 млн К-де 3 реакция/с болатындай нормаланған.
export const K_B_EV = 8.617333e-5; // эВ/К
const fusSv = (keV) => keV ** (-2 / 3) * Math.exp(-19.94 / Math.cbrt(keV));
export const fusionRate = (TMK) => (3 * fusSv((K_B_EV * TMK * 1e6) / 1000)) / fusSv((K_B_EV * 150e6) / 1000);
// Галактиканың айналу қисығы (2D нұсқадағы модель): G = 4,3·10⁻⁶ кпк·(км/с)²/M☉; r — кпк, v — км/с.
// Диск: экспоненциал 6·10¹⁰ M☉ (шкаласы 3 кпк, сфералық жуықтау); балдж 1,5·10¹⁰ M☉; NFW гало 1,2·10¹² M☉ (r_s = 20 кпк, 200 кпк-ке дейін).
export const G_KPC = 4.3e-6;
export function galaxyV(r, dm = true) {
  const Md = 6e10 * (1 - Math.exp(-r / 3) * (1 + r / 3)), Mb = (1.5e10 * r * r) / (r + 0.7) ** 2;
  const Mh = dm ? (1.2e12 * (Math.log(1 + r / 20) - r / 20 / (1 + r / 20))) / (Math.log(11) - 10 / 11) : 0, rr = Math.max(r, 0.05);
  return { vis: Math.sqrt((G_KPC * (Md + Mb)) / rr), tot: Math.sqrt((G_KPC * (Md + Mb + Mh)) / rr) };
}
// Галилей: арбаша u жылдамдықпен қозғалады, доп оған қатысты v₀ жылдамдықпен тік атылады. xg — Жерге қатысты орын ауыстыру.
export const galileoBall = (u, v0, t, g = G_EARTH) => { const vy = v0 - g * t; return { xg: u * t, y: v0 * t - (g * t * t) / 2, vg: Math.hypot(u, vy), vc: Math.abs(vy) }; };
// Идеал газ моделі (шартты бірлік): жылдамдық құраушысының ауытқуы σ = 0,25·√(T/300); қысым N = 100, T = 300 К, V = 1 кезіндегіге қатысты.
export const gasSigma = (T) => 0.25 * Math.sqrt(T / 300);
export const gasPRef = (H) => (100 * gasSigma(300) ** 2) / (H * H); // қабырғасы H текше ыдыстағы (V = 1) эталон қысым, m = 1
export const gasPTheory = (N, T, V) => ((N / 100) * (T / 300)) / V; // p = NkT/V-ның шартты түрі
// Бір атомды идеал газды изобаралық қыздыру: Q = 5/2·pΔV ⇒ A' = pΔV = 0,4Q, ΔU = 3/2·pΔV = 0,6Q; T/T₀ = V/V₀ (Гей-Люссак).
export function isobaricHeat(Q, p, V0, T0) { const A = 0.4 * Q, dV = A / p; return { p, A, dU: Q - A, dV, T: (T0 * (V0 + dV)) / V0 }; }
// Бүкіләлемдік тартылыс: F = G·m₁m₂/r²; Жер бетінен h биіктіктегі еркін түсу үдеуі g = GM/(R + h)² (M = 5,97·10²⁴ кг, R = 6371 км).
export const gravF = (m1, m2, r) => (G_GRAV * m1 * m2) / (r * r);
export const gAtHeight = (h) => (G_GRAV * 5.97e24) / (6.371e6 + h) ** 2;
// Горизонталь лақтыру: x = v₀t, y = h − gt²/2 (y ≥ 0), v = √(v₀² + (gt)²); ұшу уақыты tf = √(2h/g), қашықтығы L = v₀·tf.
export function horizThrow(v0, h, t, g = G_EARTH) { const tf = Math.sqrt((2 * h) / g), tt = Math.min(t, tf); return { x: v0 * tt, y: Math.max(0, h - (g * tt * tt) / 2), v: Math.hypot(v0, g * tt), tf, L: v0 * tf }; }
// Жылуөткізгіштік: шыбық (r = 4 мм) — ∂T/∂t = α∂²T/∂x² − β(T − 20), β = 2h/(ρc·r), h = 10 Вт/(м²·К) (ауа, еркін конвекция).
// α — температура өткізгіштік (анықтамалық), ρc — көлемдік жылу сыйымдылығы. [атауы, α (м²/с), түс, ρc (Дж/(м³·К))]
export const RODS = { cu: ['Мыс', 1.11e-4, '#c06c3e', 3.45e6], al: ['Алюминий', 9.7e-5, '#8e99a4', 2.42e6], fe: ['Болат', 1.2e-5, '#4d555c', 3.6e6], glass: ['Шыны', 3.4e-7, '#2aa7c9', 2.0e6] };
export function rodStep(T, k, dt, dx, Thot, h = 10, r = 0.004) {
  const a = RODS[k][1], b = (2 * h) / (RODS[k][3] * r), n = T.length - 1, o = Float64Array.from(T);
  T[0] = Thot;
  for (let i = 1; i <= n; i++) { const R = i < n ? o[i + 1] : o[i - 1]; T[i] = o[i] + dt * ((a * (o[i - 1] - 2 * o[i] + R)) / (dx * dx) - b * (o[i] - 20)); } // соңғы ұшы оқшауланған (симметрия)
  return T;
}
// Сәуле жұту: 100 г су, беті A = 0,005 м² шамға қараған, сәулелену I = 1000 Вт/м² (болжам), жылу беру hA = 0,2 Вт/К.
// mc·dT/dt = α·I·A − hA(T − 20); α қара күңгірт ≈ 0,95, жылтыр металл ≈ 0,1.
export function radCanStep(Tb, Tw, dt, I0 = 1000, A = 0.005, mc = 420, hA = 0.2) { const f = (T, al) => T + (dt * (al * I0 * A - hA * (T - 20))) / mc; return { Tb: f(Tb, 0.95), Tw: f(Tw, 0.1) }; }
// Хаббл заңы: v = H·r (км/с, r — Мпк); Хаббл уақыты t_H = 1/H = 977,8/H млрд жыл; z ≈ v/c (z ≪ 1).
export const hubble = (H, r) => ({ v: H * r, tH: 977.8 / H, z: (H * r) / 299792.458 });
// Ылғалдылық: p_қ(t) = 0,6112·exp(17,62t/(243,12 + t)) кПа (Магнус, −45…60 °C); шық нүктесі — кері функция;
// ылғалды термометр — Стал формуласы (Stull 2011, J. Appl. Meteor. Climatol. 50, 2267); ρ = pM/(RT), г/м³.
export const humPsat = (T) => 0.6112 * Math.exp((17.62 * T) / (243.12 + T));
export const humDew = (p) => { const a = Math.log(p / 0.6112); return (243.12 * a) / (17.62 - a); };
export const humWet = (T, f) => T * Math.atan(0.151977 * Math.sqrt(f + 8.313659)) + Math.atan(T + f) - Math.atan(f - 1.676331) + 0.00391838 * f ** 1.5 * Math.atan(0.023101 * f) - 4.686035;
export const humAbs = (p, T) => ((p * 1000 * 0.018) / (8.314 * (T + 273.15))) * 1000;
// Гюйгенс тұрғызуы: шағылу β = α; сыну sin β = sin α / n (n = v₁/v₂).
export const huygensAngle = (mode, aDeg, n) => (mode === 'refl' ? { b: aDeg, n: 1 } : { b: (Math.asin(Math.sin((aDeg * Math.PI) / 180) / n) * 180) / Math.PI, n });
// Көлбеу жазықтықтың ПӘК-і: бірқалыпты тартқанда F = mg(sin α + μ cos α); η = P·h/(F·s) = sin α/(sin α + μ cos α).
export const inclineEff = (m, a, mu, g = G_EARTH) => { const W = m * g, F = W * (Math.sin(a) + mu * Math.cos(a)); return { W, F, eta: Math.sin(a) / (Math.sin(a) + mu * Math.cos(a)) }; };
// Инерция (картон мен тиын): картон a үдеумен x = 0,15 м-ге дейін үдейді, сосын бірқалыпты; тиынды тек үйкеліс үдетеді: a_т ≤ μg.
// Картонның шеті тиыннан өтсе — тиын түседі (стақан ішіне, егер |x_т| < R_ст − r_т/2). Мәндер 2D нұсқамен бірдей.
export const INERTIA = { CARD: 0.1, GLASSR: 0.035, COINR: 0.012, XACC: 0.15 };
export function inertiaStep(S, a, mu, dt, g = 9.8) {
  const { CARD, GLASSR, COINR, XACC } = INERTIA;
  S.t += dt; if (S.xc < XACC) S.vc += a * dt; S.xc += S.vc * dt;
  if (S.on) {
    let ak = Math.min(a, mu * g); if (S.xc >= XACC) ak = S.vk < S.vc ? mu * g : 0;
    S.vk = Math.min(S.vc, S.vk + ak * dt); S.xk += S.vk * dt;
    if (S.xc - S.xk > CARD / 2 + COINR * 0.2) S.on = false; // картонның шеті тиыннан өтті
    else if (S.xk > GLASSR + 0.03) { S.done = true; S.inGlass = false; } // тиын картонмен бірге кетті
  } else if (!S.done) {
    S.xk += S.vk * dt; S.vy += g * dt; S.y += S.vy * dt;
    S.inGlass = Math.abs(S.xk) < GLASSR - COINR * 0.5;
    const floor = S.inGlass ? 0.09 : 0.105; if (S.y >= floor) { S.y = floor; S.vk = 0; S.vy = 0; S.done = true; }
  }
  return S;
}
// Интерференция: Юнг (екі саңылау, ені a = 0,04 мм) — I = cos²(πd sin θ/λ)·sinc²(πa sin θ/λ); тор (N = 8) — I = [sin(Nφ)/(N sin φ)]², φ = πd sin θ/λ.
export function interfI(q, x) {
  const th = Math.atan(x / q.L), s = Math.sin(th);
  if (q.mode === 'young') { const be = (Math.PI * 0.04e-3 * s) / q.lam, env = Math.abs(be) < 1e-9 ? 1 : (Math.sin(be) / be) ** 2; return env * Math.cos((Math.PI * q.d * s) / q.lam) ** 2; }
  const ph = (Math.PI * q.d * s) / q.lam, sn = Math.sin(ph), N = 8; return Math.abs(sn) < 1e-6 ? 1 : (Math.sin(N * ph) / (N * sn)) ** 2;
}
// Ішкі энергия: 20 г мыс сым, c = 400 Дж/(кг·°C); m·c·dT/dt = P − k(T − 20), k = 0,06 Вт/°C; E — берілген энергия.
export const INTERNAL = { M: 0.02, C: 400, K: 0.06 };
export function internalStep(S, Pw, dt) { const { M, C, K } = INTERNAL; S.time += dt; S.E += Pw * dt; S.T += ((Pw - K * (S.T - 20)) * dt) / (M * C); return S; }
// Серпімді шарлар газы (бірдей массалар): қабырғалардан серпімді шағылу, жұп соқтығыста жылдамдықтардың нормаль құраушылары алмасады.
// h — жарты өлшемдер [hx, hy, hz]; wall = true болса, x = 0 жазықтығында перде бар.
export function gasCollide(p, dt, R, h, wall) {
  for (const a of p) {
    a.x.addScaledVector(a.v, dt);
    for (const [k, H] of [['x', h[0]], ['y', h[1]], ['z', h[2]]]) { if (a.x[k] < -H + R) { a.x[k] = -H + R; a.v[k] = Math.abs(a.v[k]); } if (a.x[k] > H - R) { a.x[k] = H - R; a.v[k] = -Math.abs(a.v[k]); } }
    if (wall && Math.abs(a.x.x) < R + 0.002) { const s = a.x.x < 0 ? -1 : 1; a.x.x = s * (R + 0.002); a.v.x = s * Math.abs(a.v.x); }
  }
  const d2 = 4 * R * R;
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
    const A = p[i], B = p[j], dx = B.x.x - A.x.x, dy = B.x.y - A.x.y, dz = B.x.z - A.x.z, r2 = dx * dx + dy * dy + dz * dz;
    if (r2 >= d2 || r2 === 0) continue;
    const vr = (B.v.x - A.v.x) * dx + (B.v.y - A.v.y) * dy + (B.v.z - A.v.z) * dz; if (vr >= 0) continue;
    const k = vr / r2; A.v.x += k * dx; A.v.y += k * dy; A.v.z += k * dz; B.v.x -= k * dx; B.v.y -= k * dy; B.v.z -= k * dz;
  }
}
// Изопроцестер: ν = 0,1 моль бір атомды идеал газ, V₀ = 2 л, T₀ = 300 К; s ∈ [0, 1] — процестің барысы (параметр 60 %-ға өзгереді).
export function isoState(proc, dir, s, nu = 0.1, R = 8.314) {
  const V0 = 2e-3, T0 = 300, p0 = (nu * R * T0) / V0, k = dir === 'up' ? 1 : -1; let V, T, p, A;
  if (proc === 'T') { T = T0; V = V0 * (1 + k * 0.6 * s); p = (nu * R * T) / V; A = nu * R * T * Math.log(V / V0); }
  else if (proc === 'p') { p = p0; T = T0 * (1 + k * 0.6 * s); V = (nu * R * T) / p; A = p * (V - V0); }
  else { V = V0; T = T0 * (1 + k * 0.6 * s); p = (nu * R * T) / V; A = 0; }
  const dU = 1.5 * nu * R * (T - T0); return { p, V, T, A, dU, Q: dU + A };
}
// Кеплер: M = E − e·sin E (Ньютон әдісі); x = a(cos E − e), y = b sin E (фокус — координата басы); v = 29,78·√(2/r − 1/a) км/с (Күн, а.б.).
export function keplerPos(a, e, M) {
  let E = e > 0.8 ? Math.PI : M; for (let i = 0; i < 40; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), r = Math.hypot(x, y);
  return { x, y, r, E, v: 29.78 * Math.sqrt(2 / r - 1 / a) };
}
// Лазердің жылдамдық теңдеулері (үш деңгей, шартты бірліктер): τ₃₂ = 0,05; τ₂₁ = 3; B = 50; τ_c = 0,2; β = 10⁻³.
// Табалдырық: n₂ − n₁ = x = 1/(Bτ_c) = 0,1 → W_т = (1 + x)/(τ₂₁(1 − x)) ≈ 0,41 (n₃ ≈ 0 жуықтауында).
export const LASER = { t32: 0.05, t21: 3, B: 50, tc: 0.2, beta: 1e-3, Wth: (1 + 0.1) / (3 * (1 - 0.1)) };
export function laserStep(S, W, dt) {
  const { t32, t21, B, tc, beta } = LASER, st = B * S.ph * (S.n2 - S.n1);
  const d3 = W * S.n1 - S.n3 / t32, d2 = S.n3 / t32 - S.n2 / t21 - st, dph = st - S.ph / tc + (beta * S.n2) / t21;
  S.n3 += d3 * dt; S.n2 += d2 * dt; S.n1 = 1 - S.n2 - S.n3; S.ph = Math.max(0, S.ph + dph * dt); return S;
}
export function laserSteady(W) { const S = { n1: 1, n2: 0, n3: 0, ph: 0 }; for (let i = 0; i < 30000; i++) laserStep(S, W, 0.002); return S.ph; }
// Тербелмелі контур: L·di/dt = −q/C − R·i, dq/dt = i (жартылай айқын Эйлер — энергияны жақсы сақтайды).
export function lcStep(S, L, C, R, dt) { S.i += ((-S.q / C - R * S.i) / L) * dt; S.q += S.i * dt; S.t += dt; return S; }
// Екі жұқа линза: 1-линзаның кескіні 2-линза үшін нәрсе (d₂ = l − f₁; d₂ < 0 — жорамал нәрсе). Γ = Γ₁Γ₂.
export function lensSystem(d1, F1, F2, L) {
  const a = thinLens(F1, d1);
  if (a.inf) return { f1: Infinity, G1: Infinity, d2: -Infinity, f2: F2, G2: Infinity, G: Infinity };
  const d2 = L - a.f;
  if (Math.abs(d2) < 1e-12) return { f1: a.f, G1: a.G, d2, f2: 0, G2: 1, G: a.G };
  const b = thinLens(F2, d2);
  return { f1: a.f, G1: a.G, d2, f2: b.inf ? Infinity : b.f, G2: b.inf ? Infinity : b.G, G: b.inf ? Infinity : a.G * b.G };
}
// Ленц ережесі (NdFeB магнит 14×14×100 мм, алюминий сақина a = 2 см; иінтірек I_b = 7,7·10⁻⁵ кг·м², тірек үйкелісі — болжам): магнит — ұштарында ±q полюстері бар жолақ (B-ағынның үздіксіздігі үшін магнит ішіндегі μ₀M ағыны қосылады).
// Сақина (радиусы a) арқылы ағын Φ(z), z — магнит центрінің сақинадан қашықтығы (магнит осі — сақина осі).
// ℰ = −dΦ/dt; I = ℰ/R; сақинаға күш F = (∂Φ/∂z)²(ż − ẋ)/R — салыстырмалы қозғалысқа қарсы.
export const LENZ = { a: 0.02, R: 5.7e-4, muq: 2.35e-4, Lm: 0.1, arm: 0.12, Ib: 7.7e-5, c: 2.6e-5 }; // NdFeB: μ₀q = B_r·A ≈ 1,2 Тл·(14 мм)²
export function lenzFlux(z, pole = 1, { a, muq, Lm } = LENZ) {
  const xN = z - (pole * Lm) / 2, xS = z + (pole * Lm) / 2; // pole = 1: N сақинаға қараған
  const ph = (x0, q) => -Math.sign(x0) * (q / 2) * (1 - Math.abs(x0) / Math.hypot(x0, a));
  let F = ph(xN, muq) + ph(xS, -muq);
  if (Math.min(xN, xS) < 0 && Math.max(xN, xS) > 0) F += muq * Math.sign(xN - xS);
  return F;
}
export function lenzForce(z, zdot, xdot, pole, solid = true) {
  if (!solid) return { dPhi: 0, I: 0, F: 0, emf: 0 };
  const h = 1e-5, dPhi = (lenzFlux(z + h, pole) - lenzFlux(z - h, pole)) / (2 * h), emf = -dPhi * (zdot - xdot), I = emf / LENZ.R;
  return { dPhi, emf, I, F: -I * dPhi };
}
// Арнайы салыстырмалылық: Лоренц факторы γ = 1/√(1 − β²), β = v/c.
export function lorentzGamma(b) { return 1 / Math.sqrt(1 - b * b); }
// Жарық қысымы: p = I(1 + ρ)/c. Лебедев бұралмалы таразысы (модель): қанатша ауданы S = 20 мм², иіні r = 9 мм,
// жіптің бұралу қатаңдығы κ = 5·10⁻¹¹ Н·м/рад, инерция моменті J = 8,1·10⁻¹¹ кг·м², қалдық газдың өшуі τ_ө = 20 с (болжамдар).
export const LEBEDEV = { S: 2e-5, r: 0.009, kappa: 5e-11, J: 8.1e-11, tauD: 20, D: 0.5 };
export function lightPressure(I, rho) { return (I * (1 + rho)) / 299792458; }
export function lebedevStep(S, I, rho, dt, q = LEBEDEV) { const tq = lightPressure(I, rho) * q.S * q.r; S.w += ((tq - q.kappa * S.th - (2 * q.J * S.w) / q.tauD) / q.J) * dt; S.th += S.w * dt; return S; }
// Физо әдісі: тісті дөңгелек (N тіс, тіс ені = саңылау ені). Жарық саңылаудан өтіп, 2L жол жүреді; осы уақытта дөңгелек
// Δ = 2L·N·ν/c «тіс периодына» бұрылады. Қайтқан жарықтың өтетін үлесі (жіңішке шоқ, уақыт бойынша орташа): 1 − 2·|Δ − round(Δ)|.
// Бірінші қараңғылану: Δ = 1/2 → ν₁ = c/(4LN).
export function fizeau(nu, N, L, c = 299792458) { const d = (2 * L * N * nu) / c; return { d, I: 1 - 2 * Math.abs(d - Math.round(d)), nu1: c / (4 * L * N), t: (2 * L) / c }; }
// Бөлшектің біртекті магнит өрісіндегі шеңбер бойымен қозғалысы (v ⊥ B): R = mv/(|q|B), T = 2πm/(|q|B), F = |q|vB.
export function larmor(m, q, v, B) { const aq = Math.abs(q); return { R: (m * v) / (aq * B), T: (2 * Math.PI * m) / (aq * B), F: aq * v * B, w: (aq * B) / m }; }
// Магнит өрісі (тақта жазықтығы y = 0): түзу тік ток (бойымен +y), соленоид (осі x, N орам, ұзындығы L, радиусы a —
// орамдар сақиналар жиынтығымен, Био–Савар заңымен сандық интегралданады), жолақ магнит (полюстер ±q, N полюсі +x).
const MU = 4e-7 * Math.PI;
export function bWire(I, x, z) { const r2 = x * x + z * z + 1e-8, k = (MU * I) / (2 * Math.PI * r2); return [k * z, 0, -k * x]; }
export function bLoop(I, a, x0, px, py, pz, n = 36) {
  let bx = 0, by = 0, bz = 0; const dph = (2 * Math.PI) / n;
  for (let i = 0; i < n; i++) {
    const ph = (i + 0.5) * dph, c = Math.cos(ph), s = Math.sin(ph), ly = a * c, lz = a * s, dly = -a * s * dph, dlz = a * c * dph;
    const rx = px - x0, ry = py - ly, rz = pz - lz, r3 = Math.pow(rx * rx + ry * ry + rz * rz + 1e-10, 1.5);
    bx += (dly * rz - dlz * ry) / r3; by += (dlz * rx) / r3; bz += (-dly * rx) / r3;
  }
  const k = (MU * I) / (4 * Math.PI); return [k * bx, k * by, k * bz];
}
export function bSolenoid(I, N, L, a, px, py, pz, rings = 24) {
  let b = [0, 0, 0]; for (let j = 0; j < rings; j++) { const x0 = -L / 2 + ((j + 0.5) * L) / rings, f = bLoop((I * N) / rings, a, x0, px, py, pz); b = [b[0] + f[0], b[1] + f[1], b[2] + f[2]]; }
  return b;
}
export function bSolenoidAxis(I, N, L, a, x) { const n = N / L, c1 = (x + L / 2) / Math.hypot(x + L / 2, a), c2 = (x - L / 2) / Math.hypot(x - L / 2, a); return (MU * n * I * (c1 - c2)) / 2; }
export function bMagnet(muq, Lm, px, py, pz) {
  const f = (x0, s) => { const rx = px - x0, r3 = Math.pow(rx * rx + py * py + pz * pz + 1e-8, 1.5); return [(s * rx) / r3, (s * py) / r3, (s * pz) / r3]; };
  const a = f(Lm / 2, 1), b = f(-Lm / 2, -1), k = muq / (4 * Math.PI); return [k * (a[0] + b[0]), k * (a[1] + b[1]), k * (a[2] + b[2])];
}
// Масс-спектрометр: жылдамдық сүзгісі v = E/B; ион радиусы r = mv/(qB) (m — а.м.б., q = +e).
export function massSpec(A1, A2, E, B, q = 1.602176634e-19, u = 1.66053907e-27) { const v = E / B; return { v, r1: (A1 * u * v) / (q * B), r2: (A2 * u * v) / (q * B) }; }
// Максвелл таралуы: f(v) = 4π(M/2πRT)^{3/2} v² exp(−Mv²/2RT); v_ы = √(2RT/M), ⟨v⟩ = √(8RT/πM), v_кв = √(3RT/M).
export function maxwellF(v, T, M, R = 8.314) { const a = M / (2 * R * T); return 4 * Math.PI * Math.pow(a / Math.PI, 1.5) * v * v * Math.exp(-a * v * v); }
export function maxwellSpeeds(T, M, R = 8.314) { return { vp: Math.sqrt((2 * R * T) / M), vav: Math.sqrt((8 * R * T) / (Math.PI * M)), vrms: Math.sqrt((3 * R * T) / M) }; }
// Бірқалыпты үдемелі қозғалыс: x = x₀ + v₀t + at²/2, v = v₀ + at; жүрілген жол l бұрылу нүктесін (v = 0) ескереді.
export function uam(x0, v0, a, t) {
  const X = (s) => x0 + v0 * s + (a * s * s) / 2, x = X(t), v = v0 + a * t, ts = a !== 0 ? -v0 / a : -1;
  const l = ts > 0 && ts < t ? Math.abs(X(ts) - x0) + Math.abs(x - X(ts)) : Math.abs(x - x0);
  return { x, v, l };
}
// Тұрақты ток қозғалтқышы: рамка (N орам, l × w) B өрісінде, ток көзі тұрақты I береді. Коллектор моменттің таңбасын сақтайды:
// M = N·B·I·l·w·|cos α| (α = 0 — рамка жазықтығы B-ға параллель). J·ω′ = −s·M − b·ω. J мен b — болжамды мәндер.
export const MOTOR = { N: 20, l: 0.06, w: 0.04, J: 3e-4, b: 1.2e-3 };
export function motorStep(S, B, I, s, dt) {
  const { N, l, w, J, b } = MOTOR, M = N * B * I * l * w * Math.abs(Math.cos(S.a));
  S.M = M; S.w += ((-s * M - b * S.w) / J) * dt; S.a += S.w * dt; return S;
}
export function motorOmegaAvg(B, I) { const { N, l, w, b } = MOTOR; return (2 / Math.PI) * (N * B * I * l * w) / b; }
// Алтынның нанобөлшегі: ГЦК тор (a = 0,408 нм), d диаметрлі шардың ішіндегі түйіндер. Беттік атом — 12-ден аз көршісі барлары.
export function goldCluster(d) {
  const a = 0.408, R = d / 2, n = Math.ceil(R / a) + 1, pts = [], B = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) for (const [u, v, w] of B) { const x = (i + u) * a, y = (j + v) * a, z = (k + w) * a; if (x * x + y * y + z * z <= R * R) pts.push([x, y, z]); }
  const key = (x, y, z) => `${Math.round(x / (a / 2))},${Math.round(y / (a / 2))},${Math.round(z / (a / 2))}`, set = new Set(pts.map((p) => key(...p)));
  const nb = []; for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) nb.push([s1, s2, 0], [s1, 0, s2], [0, s1, s2]);
  const surf = pts.map(([x, y, z]) => nb.some(([u, v, w]) => !set.has(key(x + (u * a) / 2, y + (v * a) / 2, z + (w * a) / 2))));
  return { pts, surf, N: pts.length, Ns: surf.filter(Boolean).length };
}
// Ньютонның III заңы: екі арбаша, арасында сығылған серіппе (k = 400 Н/м, сығылуы 4 см). Серіппе екеуін тең, қарама-қарсы күштермен итереді.
export const N3 = { K: 400, X0: 0.04 };
export function newton3Step(S, m1, m2, dt) {
  const comp = Math.max(0, N3.X0 - (S.x2 - S.x1)), F = N3.K * comp; S.F = F;
  S.v1 -= (F / m1) * dt; S.v2 += (F / m2) * dt; S.x1 += S.v1 * dt; S.x2 += S.v2 * dt; return S;
}
// Ядролық реакциялар: атомдық массалар (м.а.б.), Q = (Σm_баст − Σm_соң)·931,494 МэВ. Электрон массасы атомдық массаларда ескерілген (β⁻ үшін m_e = 0).
export const NUCL = {
  n: ['n', 0, 1, 1.008665], p: ['p', 1, 1, 1.007825], a: ['He', 2, 4, 4.002603], e: ['e', -1, 0, 0],
  d: ['H', 1, 2, 2.014102], t: ['H', 1, 3, 3.016049], li7: ['Li', 3, 7, 7.016003], be9: ['Be', 4, 9, 9.012183],
  c12: ['C', 6, 12, 12.0], c14: ['C', 6, 14, 14.003242], n14: ['N', 7, 14, 14.003074], o17: ['O', 8, 17, 16.999132],
  u235: ['U', 92, 235, 235.04393], ba141: ['Ba', 56, 141, 140.914411], kr92: ['Kr', 36, 92, 91.926156],
  ra226: ['Ra', 88, 226, 226.02541], rn222: ['Rn', 86, 222, 222.017578],
};
export function reactionQ(before, after) {
  const s = (l, i) => l.reduce((a, k) => a + NUCL[k][i], 0), dm = s(before, 3) - s(after, 3);
  return { Z0: s(before, 1), Z1: s(after, 1), A0: s(before, 2), A1: s(after, 2), dm, Q: dm * 931.494 };
}
// Обербек маятнигі: I = I₀ + 4m₀R², a = m·g·r²/(I + m·r²) (шкив r = 2 см, айқас жүктері m₀ = 100 г, I₀ = 0,002 кг·м² — 2D нұсқадағы мәндер).
export const OBER = { r: 0.02, m0: 0.1, I0: 0.002, H: 0.8 };
export function oberbeck(Rw, m, g = 9.81) {
  const { r, m0, I0, H } = OBER, I = I0 + 4 * m0 * Rw * Rw, a = (m * g * r * r) / (I + m * r * r), t = Math.sqrt((2 * H) / a), M = m * (g - a) * r, eps = a / r;
  return { I, a, t, M, eps, Im: M / eps };
}
// Ньютон зеңбірегі: Жер тартылысындағы қозғалыс (ХБЖ), жылдамдық-Верле әдісі. S = {x, y, vx, vy}, GM = 3,986·10¹⁴ м³/с².
export const EARTH = { GM: 3.986e14, R: 6.371e6 };
export function orbitStep(S, h) {
  let r = Math.hypot(S.x, S.y), a = -EARTH.GM / (r * r * r);
  S.vx += (a * S.x * h) / 2; S.vy += (a * S.y * h) / 2; S.x += S.vx * h; S.y += S.vy * h;
  r = Math.hypot(S.x, S.y); a = -EARTH.GM / (r * r * r);
  S.vx += (a * S.x * h) / 2; S.vy += (a * S.y * h) / 2; return S;
}
export function orbitVerdict(v, r) {
  const v1 = Math.sqrt(EARTH.GM / r), k = v / v1, rp = (r * k * k) / (2 - k * k);
  if (k < 0.995 && rp <= EARTH.R) return 'Жерге құлайды';
  if (k < 0.995) return 'эллипс орбита (перигейі Жерден биік) — серік';
  if (k < 1.005) return 'шеңбер бойымен — жасанды серік';
  if (k < Math.SQRT2) return 'эллипс орбита — серік';
  return 'парабола/гипербола — Жерден мүлде кетеді';
}
// Параллакс: жылдық r = 1/p (пк, p — бұрыштық секунд); горизонталь D = R⊕ / sin p.
export const PC = { ly: 3.2616, km: 3.0857e13 };
export const parallaxDist = (p) => ({ pc: 1 / p, ly: PC.ly / p, km: PC.km / p });
export const horizDist = (pSec, R = 6371) => R / Math.sin((pSec / 3600) * (Math.PI / 180));
// Параллель токтар: бірлік ұзындыққа күш F/l = μ₀I₁I₂/(2πd); I₁-дің I₂ орнындағы өрісі B = μ₀I₁/(2πd).
export function parallelForce(I1, I2, d) { const MU0 = 4 * Math.PI * 1e-7; return { B: (MU0 * I1) / (2 * Math.PI * d), Fl: (MU0 * I1 * I2) / (2 * Math.PI * d) }; }
// Мұзды қыздыру: −20 °C мұз → балқу → су → қайнау → бу (120 °C-қа дейін). c_мұз 2100, λ 3,4·10⁵, c_су 4200, L 2,3·10⁶, c_бу 2000 (2D нұсқадағы мәндер).
export const PHASE = { ci: 2100, lam: 3.4e5, cw: 4200, L: 2.3e6, cs: 2000, T0: -20, TE: 120 };
export function phaseStages(m) { const { ci, lam, cw, L, cs, T0, TE } = PHASE; return [ci * m * (0 - T0), lam * m, cw * m * 100, L * m, cs * m * (TE - 100)]; }
export function phaseState(Q, m) {
  const st = phaseStages(m), { T0, TE } = PHASE; let acc = 0;
  for (let i = 0; i < 5; i++) {
    if (Q <= acc + st[i]) { const f = (Q - acc) / st[i]; return { i, f, T: [T0 + f * -T0, 0, 100 * f, 100, 100 + f * (TE - 100)][i] }; }
    acc += st[i];
  }
  return { i: 4, f: 1, T: TE, end: true };
}
// Фазалық диаграмма (p–T). Булану қисығы — Антуан түрі ln p = A − B/(T + C), үш нақты нүкте арқылы: үштік нүкте, қалыпты қайнау
// (су: 100 °C, 101 325 Па; CO₂: 0 °C, 3,485 МПа) және кризистік нүкте. Сублимация — Клапейрон–Клаузиус: ln p = ln p_t + (L_s/R)(1/T_t − 1/T)
// (су: L_s/R = 6136 К, CO₂: 3031 К). Балқу — түзу T_m(p) = T_t + k_m(p − p_t).
export const PHSUB = {
  h2o: { n: 'Су', Tt: 273.16, pt: 611.7, Tc: 647.1, pc: 22.06e6, nb: [373.15, 101325], bs: 6136, km: -7.4e-8, Tmin: 173, Tmax: 723 },
  co2: { n: 'Көмірқышқыл газы', Tt: 216.6, pt: 518e3, Tc: 304.1, pc: 7.38e6, nb: [273.15, 3.485e6], bs: 3031, km: 2.0e-7, Tmin: 153, Tmax: 373 },
};
function antoine(T1, p1, T2, p2, T3, p3) {
  const L1 = Math.log(p1), L2 = Math.log(p2), L3 = Math.log(p3), r = (L1 - L2) / (L2 - L3);
  const f = (C) => (1 / (T2 + C) - 1 / (T1 + C)) / (1 / (T3 + C) - 1 / (T2 + C)) - r;
  let lo = -T1 + 1, hi = 2000; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (Math.sign(f(m)) === Math.sign(f(lo))) lo = m; else hi = m; }
  const C = (lo + hi) / 2, B = (L1 - L2) / (1 / (T2 + C) - 1 / (T1 + C)), A = L1 + B / (T1 + C); return { A, B, C };
}
export function phaseCurves(s) {
  const an = s._an || (s._an = antoine(s.Tt, s.pt, s.nb[0], s.nb[1], s.Tc, s.pc));
  return { pv: (T) => Math.exp(an.A - an.B / (T + an.C)), ps: (T) => s.pt * Math.exp(s.bs * (1 / s.Tt - 1 / T)), Tm: (p) => s.Tt + s.km * (p - s.pt) };
}
export function phaseOf(s, T, p) {
  const c = phaseCurves(s), pg = T < s.Tt ? c.ps(T) : T < s.Tc ? c.pv(T) : s.pc;
  if (T >= s.Tc && p >= s.pc) return 'sc';
  if (p < pg || (T >= s.Tc && p < s.pc)) return 'gas';
  if (T < c.Tm(p)) return 'solid';
  return 'liq';
}
// Фотоэффект: hν = A + E_k max, E = 1239,84 эВ·нм / λ; тежеуші кернеу U_т = E_k/e; қызыл шекара λ_max = hc/A.
// Фототок моделі: электрондардың бастапқы энергиялары 0…E_k аралығында бірқалыпты таралған деп алынады, сонда анодқа жететін үлес 1 − U/U_т.
export function photoEffect(lam, A, U = 0) {
  const E = HC_EVNM / lam, Ek = Math.max(0, E - A), frac = Ek > 0 ? Math.max(0, Math.min(1, 1 - U / Ek)) : 0;
  return { E, A, Ek, Ut: Ek, red: HC_EVNM / A, frac, nu: 299792458 / (lam * 1e-9) };
}
// Малюс заңы: табиғи жарық поляризатордан кейін I₀ = ½; анализатордан кейін I = I₀cos²φ. Ортада 45°-тағы үшінші поляроид болса,
// I = ½·cos²45°·cos²(φ − 45°). Поляроидтар идеал деп алынады (жұтылу ескерілмейді).
export function malus(phiDeg, mid = false) {
  const f = (phiDeg * Math.PI) / 180;
  return mid ? 0.5 * Math.cos(Math.PI / 4) ** 2 * Math.cos(f - Math.PI / 4) ** 2 : 0.5 * Math.cos(f) ** 2;
}
// Электр энергиясын тасымалдау: I = P/U, R = 0,03 Ом/км · L (2D нұсқадағы шартты мән), ΔP = I²R (P-дан аспайды).
export function powerLine(PMW, UkV, Lkm, rho = 0.03) {
  const P = PMW * 1e6, U = UkV * 1e3, I = P / U, R = rho * Lkm, dP = Math.min(P, I * I * R);
  return { I, R, dP, pct: (dP / P) * 100 };
}
// Поршенді сорғы: атмосфералық қысым суды ең көбі h_max = p₀/(ρg) биіктікке көтере алады; поршень астындағы қысым p = p₀ − ρgh.
export const pumpHmax = (p0 = 101325, rho = 1000, g = 9.81) => p0 / (rho * g);
// Кварктар: [белгі, заряд (e), бариондық сан, тосындық].
export const QUARKS = { u: ['u', 2 / 3, 1 / 3, 0], d: ['d', -1 / 3, 1 / 3, 0], s: ['s', -1 / 3, 1 / 3, -1], au: ['ū', -2 / 3, -1 / 3, 0], ad: ['d̄', 1 / 3, -1 / 3, 0], as: ['s̄', 1 / 3, -1 / 3, 1] };
export function hadron(ks) {
  const q = ks.reduce((s, k) => s + QUARKS[k][1], 0), b = ks.reduce((s, k) => s + QUARKS[k][2], 0), S = ks.reduce((s, k) => s + QUARKS[k][3], 0), anti = ks.filter((k) => k[0] === 'a').length;
  const kind = ks.length === 3 && anti === 0 ? 'барион (qqq)' : ks.length === 2 && anti === 1 ? 'мезон (qq̄)' : ks.length === 3 && anti === 3 ? 'антибарион (q̄q̄q̄)' : 'табиғатта бос күйде кездеспейді';
  return { q: Math.round(q * 3) / 3, b: Math.round(b * 3) / 3, S, kind, key: ks.slice().sort().join(',') };
}
// Зарядталған бөлшектің магнит өрісіндегі шеңбер радиусы (релятивистік): pc = √(E_k² + 2E_k·mc²), R = p/(|q|B).
export const PART = { a: { mc2: 3727.379, Z: 2 }, b: { mc2: 0.51099895, Z: -1 } };
export function gyroRadius(kind, EkMeV, B) { const p = PART[kind], pc = Math.sqrt(EkMeV * EkMeV + 2 * EkMeV * p.mc2); return (pc * 1e6) / (299792458 * Math.abs(p.Z) * B); }
// Тербелмелі контур: f₀ = 1/(2π√(LC)); резонанстық қисық (тізбекті RLC) A = 1/√(1 + Q²(f/f₀ − f₀/f)²).
export const lcC = (f, L) => 1 / ((2 * Math.PI * f) ** 2 * L);
export const resonanceAmp = (f, f0, Q) => 1 / Math.sqrt(1 + Q * Q * (f / f0 - f0 / f) ** 2);
// Айнымалы ток тізбегіндегі бір элемент: X_R = R, X_L = ωL, X_C = 1/(ωC); φ — кернеудің токтан озуы.
export function reactance(el, f, { R = 50, L = 0.2, C = 50e-6 } = {}) { const w = 2 * Math.PI * f; return el === 'R' ? { X: R, phi: 0 } : el === 'L' ? { X: w * L, phi: Math.PI / 2 } : { X: 1 / (w * C), phi: -Math.PI / 2 }; }
// Ядролық реактордың сапалық моделі (2D нұсқамен бірдей): k = 1,06 − 0,12·h/100 − 0,0004·max(0, T − 300) (температуралық теріс кері байланыс);
// dN/dt = 6(k − 1)N (кешіккен нейтрондар ескерілген баяу уақыт шкаласы), T: жылу бөлу 0,08N, салқындату (T − 280)·0,45 (су айналса) не 0,03.
export const reactorK = (rod, T, scram = false) => 1.06 - 0.12 * (scram ? 100 : rod) / 100 - 0.0004 * Math.max(0, T - 300);
export function reactorStep(S, rod, cool, dt) {
  const k = reactorK(rod, S.T, S.scram);
  S.N = Math.max(0.01, S.N * Math.exp((k - 1) * dt * 6));
  S.T += (S.N * 0.08 - (S.T - 280) * (cool ? 0.45 : 0.03)) * dt * 1.2;
  if (S.N > 120 && !S.scram) S.scram = true;
  return k;
}
// Сырғанаусыз домалайтын дөңгелектің шетіндегі нүкте: θ = s/R. Жолға қатысты: x = s − R sin θ, y = R − R cos θ (циклоида),
// жылдамдығы 2v·|sin(θ/2)|; көлікке қатысты — радиусы R шеңбер, жылдамдығы v.
export function rimPoint(s, R, v, frame = 'ground') {
  const th = s / R;
  return frame === 'ground' ? { x: s - R * Math.sin(th), y: R - R * Math.cos(th), vx: v * (1 - Math.cos(th)), vy: v * Math.sin(th), speed: 2 * v * Math.abs(Math.sin(th / 2)) }
    : { x: -R * Math.sin(th), y: -R * Math.cos(th), vx: -v * Math.cos(th), vy: v * Math.sin(th), speed: v };
}
// Релятивистік динамика: γ = 1 + E_k/(mc²), β = √(1 − 1/γ²), pc = √((E_k + mc²)² − (mc²)²); Ньютон бойынша β = √(2E_k/(mc²)).
export const RELP = { e: ['Электрон', 0.51099895], p: ['Протон', 938.272] };
export function relKin(EkMeV, mc2) { const g = 1 + EkMeV / mc2; return { g, b: Math.sqrt(1 - 1 / (g * g)), bn: Math.sqrt((2 * EkMeV) / mc2), pc: Math.sqrt((EkMeV + mc2) ** 2 - mc2 * mc2), E: EkMeV + mc2 }; }
// Қозғалыстың салыстырмалылығы: бір бағытта v_сал = v₂ − v₁, қарама-қарсы v_сал = v₁ + v₂; кездесу уақыты t = d₀/v_жақындау.
export function relMotion(v1kmh, v2kmh, d0, dir) { const close = (dir === 'same' ? v2kmh - v1kmh : v1kmh + v2kmh) / 3.6; return { vrel: dir === 'same' ? Math.abs(v2kmh - v1kmh) : v1kmh + v2kmh, close, tm: close > 0 ? d0 / close : Infinity }; }
// Еріксіз тербелістер (серіппенің ұшы A₀cos ωt заңымен тербеледі): x'' + 2βx' + ω₀²x = ω₀²A₀cos ωt.
// Орныққан амплитуда A = A₀ω₀²/√((ω₀² − ω²)² + 4β²ω²).
export function forcedAmp(A0, k, m, beta, f) { const w0s = k / m, w = 2 * Math.PI * f; return (A0 * w0s) / Math.sqrt((w0s - w * w) ** 2 + 4 * beta * beta * w * w); }
// Бір ұшы жабық түтіктегі акустикалық резонанс: L + e = (2k − 1)λ/4, e ≈ 0,6r — ашық ұштың түзетуі; v = 331 + 0,6t (м/с).
export const soundV = (T) => 331 + 0.6 * T;
export function tubeRes(f, T, r = 0.015, n = 6) { const lam = soundV(T) / f, e = 0.6 * r; return { lam, e, L: Array.from({ length: n }, (_, k) => ((2 * k + 1) * lam) / 4 - e) }; }
// Өткізгіш кедергісі R = ρl/S (ρ, Ом·мм²/м); реостат тізбегі: ток көзі 6 В, шам 6 Ом, I = U/(R_шам + R_р).
export const RHO_W = { cu: ['Мыс', 0.017, 0xc06c3e], al: ['Алюминий', 0.028, 0xc3cad1], fe: ['Болат', 0.12, 0x7d858c], nichrome: ['Нихром', 1.1, 0x9a9a8e], const: ['Константан', 0.5, 0xb8a888] };
export function rheoCircuit(mat, l, s, frac, U = 6, RL = 6) { const Rmax = (RHO_W[mat][1] * l) / s, Rr = Rmax * frac, I = U / (RL + Rr); return { Rmax, Rr, I, Ul: I * RL, Pl: I * I * RL }; }
// Толқындар ваннасы: комплекс амплитуда A(x, z) = Σ e^{ikr}/√(r/r₀ + 1) (көздер) немесе e^{ikx} (жазық толқын);
// лездік ығысу Re(A·e^{−iωt}), орташа интенсивтік |A|². Екі көз: максимумдар саны 2⌊d/λ⌋ + 1; саңылау: sin θ₁ = λ/d.
export function rippleSources(mode, d, lam, wallX = -0.12, x1 = -0.22) {
  if (mode === 'two') return [[x1, -d / 2], [x1, d / 2]];
  const n = mode === 'huy' ? 7 : Math.max(3, Math.round(d / 0.006)); return Array.from({ length: n }, (_, i) => [wallX, -d / 2 + ((i + 0.5) * d) / n]);
}
export function rippleAmp(x, z, mode, d, lam, wallX = -0.12) {
  const k = (2 * Math.PI) / lam; if (mode !== 'two' && x < wallX) return [Math.cos(k * x), Math.sin(k * x)];
  const src = rippleSources(mode, d, lam, wallX); let re = 0, im = 0; const ph0 = mode === 'two' ? 0 : k * wallX;
  for (const [sx, sz] of src) { const r = Math.hypot(x - sx, z - sz) + 0.0005, a = 1 / Math.sqrt(r / 0.03 + 1); re += a * Math.cos(k * r + ph0); im += a * Math.sin(k * r + ph0); }
  const nrm = mode === 'two' ? 1.2 : Math.max(1, src.length * 0.35); return [re / nrm, im / nrm];
}
// Өзеннен өту: тұмсығы ағысқа қарсы α бұрышпен. vₓ = v₂ − v₁ sin α (ағыс бойымен), v_y = v₁ cos α; t = D/v_y, ығысу = vₓ t.
export function riverCross(vb, vr, angDeg, D = 120) { const a = (angDeg * Math.PI) / 180, vx = vr - vb * Math.sin(a), vy = vb * Math.cos(a), t = D / vy; return { vx, vy, v: Math.hypot(vx, vy), t, drift: vx * t, path: Math.hypot(vx * t, D) }; }
// Реактивті қозғалыс (M₀ = 100 т): жану жылдамдығы μ = m_отын/t_ж, тарту күші F = uμ; Циолковский: v = u ln(M₀/m) − g t (тік ұшу).
export const ROCKET_M0 = 100;
export function rocketMass(fuelPct, tb, t) { const mf = (ROCKET_M0 * fuelPct) / 100; return ROCKET_M0 - (mf / tb) * Math.min(t, tb); }
export function rocketStep(S, u, fuelPct, tb, g, h) {
  const mf = (ROCKET_M0 * fuelPct) / 100, mu = mf / tb, m = rocketMass(fuelPct, tb, S.t), F = S.t < tb ? u * mu * 1000 : 0, a = F / (m * 1000) - g;
  S.v += a * h; if (S.h <= 0 && S.v < 0) S.v = 0; S.h = Math.max(0, S.h + S.v * h); S.t += h; return { m, F, a };
}
