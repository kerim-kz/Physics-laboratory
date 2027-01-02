// Броун қозғалысы және диффузия: шыны кюветадағы газ молекулаларының үлкейтілген моделі.
// Молекулалар — серпімді қатты шарлар (өзара және қабырғамен серпімді соқтығысады), бастапқы жылдамдық құраушылары — Гаусс
// үлестірімі, сондықтан жылдамдық модулі Максвелл үлестіріміне бағынады. Броун бөлшегінің массасы молекуладан 50 есе үлкен.
// Масштаб: модельдегі жылдамдық нақты азот молекулаларының жылдамдығынан ~6600 есе баяу (⟨v⟩ = √(8kT/πm) нақты мәні көрсетіледі).
// Шын Броун бөлшегі (~1 мкм) мыңдаған есе үлкен, ал молекулалар микроскоппен көрінбейді — бұл тек модель.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { maxwellPdf, meanSpeed } from '../physics.js';

export const meta = {
  title: 'Броун қозғалысы және диффузия',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.13, 0.0), r: 0.62, th: 0.35, ph: 1.2 },
  tip: '«Бастау» — молекулалар қозғалады · температураны өзгертіп, Броун бөлшегінің қозғалысы мен диффузия жылдамдығын салыстыр',
};
const Y = TABLE_Y, L = 0.18, HALF = L / 2, CY = Y + 0.04 + HALF; // кювета центрі
const N = 320, RM = 0.0055, RB = 0.016, MB = 50, A300 = 0.045; // A300 — 300 К-дегі жылдамдық құраушысының σ-сы (м/с, модель)
const M_N2 = 0.028 / 6.02214e23;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Тәжірибе', value: 'brown', options: [['brown', 'Броун бөлшегі'], ['diff', 'Екі газдың диффузиясы']] },
    { type: 'range', key: 'T', label: 'Температура T', min: 50, max: 800, step: 10, value: 300, unit: 'К', digits: 0 },
    { type: 'check', key: 'trail', label: 'Броун бөлшегінің ізі', value: true, when: (p) => p.mode === 'brown' },
  ], changed);
  lab.readouts([
    { key: 'T', label: 'Абсолют температура', unit: 'К', digits: 0 },
    { key: 'tc', label: 'Цельсий бойынша', unit: '°C', digits: 0 },
    { key: 'v', label: 'Азот молекулаларының ⟨v⟩ = √(8kT/πm)', unit: 'м/с', digits: 0 },
    { key: 'vm', label: 'Модельдегі ⟨v⟩ (өлшенген / теория)' },
    { key: 'mix', label: 'Араласу дәрежесі', unit: '%', digits: 0 },
    { key: 'r2', label: 'Броун бөлшегінің ығысуы |Δr|', unit: 'см', digits: 1 },
  ], read);
  lab.charts();
  const ch1 = lab.chart({ title: 'Молекулалардың жылдамдық бойынша үлестірімі', x: { label: 'v / ⟨v⟩', min: 0, max: 3 }, y: { label: 'үлес', min: 0, max: 1.1 }, series: [{ name: 'Модельдегі гистограмма', color: '#d4531a', width: 2 }, { name: 'Максвелл үлестірімі', color: '#1f6feb', width: 2 }] });
  const ch2 = lab.chart({ title: '', x: { label: 't, с', min: 0, window: 30 }, y: { label: '', min: 0, minSpan: 10 }, series: [{ name: '', color: '#2e7d32', width: 2 }] });
  lab.note('Молекулалар үздіксіз, ретсіз қозғалады. Ірі бөлшекке жан-жақтан соқтығысатын молекулалардың соққылары бір мезетте теңгерілмейді, сондықтан ол бағытын кездейсоқ өзгертіп, «секіріп» жылжиды. Температура артқанда молекулалардың жылдамдығы √T-ға пропорционал артады — Броун қозғалысы мен диффузия тездейді.');

  // ---------- кювета ----------
  const base = new THREE.Mesh(new THREE.BoxGeometry(L + 0.06, 0.03, L + 0.06), lab.MAT.painted(0x2f3a44, 0.45)); base.position.set(0, Y + 0.015, 0); lab.add(base);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(L + 0.008, L + 0.008, L + 0.008), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide })); glass.position.set(0, CY, 0); lab.add(glass);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: 0x9fb3bf, transparent: true, opacity: 0.6 })); edges.position.copy(glass.position); lab.add(edges);
  const partition = new THREE.Mesh(new THREE.BoxGeometry(0.003, L, L), new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, roughness: 0.1, transparent: true, opacity: 0.35, depthWrite: false })); lab.add(partition);
  const pHandle = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.02, 0.05), lab.MAT.plastic(0x222222)); lab.add(pHandle);
  const mols = new THREE.InstancedMesh(new THREE.SphereGeometry(RM, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }), N); mols.userData.shadow = false; lab.add(mols);
  const big = new THREE.Mesh(new THREE.SphereGeometry(RB, 28, 20), new THREE.MeshStandardMaterial({ color: 0xe0b84a, roughness: 0.55, metalness: 0.1 })); lab.add(big);
  const bigTag = lab.tag(big, 'Броун бөлшегі', new THREE.Vector3(0, 0.03, 0));
  const TR = 4000, trPos = new Float32Array(TR * 3), trGeo = new THREE.BufferGeometry(); trGeo.setAttribute('position', new THREE.BufferAttribute(trPos, 3));
  const trail = new THREE.Line(trGeo, new THREE.LineBasicMaterial({ color: 0xd2382b })); lab.add(trail);
  const thermo = lab.tag(base, '', new THREE.Vector3(0, 0.0, HALF + 0.05));
  const colA = new THREE.Color(0xd2382b), colB = new THREE.Color(0x1f6feb), colN = new THREE.Color(0xb8c4cc);

  // ---------- күй ----------
  const x = new Float32Array(N * 3), v = new Float32Array(N * 3), sp = new Int8Array(N);
  const B = { p: new THREE.Vector3(), v: new THREE.Vector3(), p0: new THREE.Vector3() };
  const S = { t: 0, n: 0, open: false, Tnow: 300 };
  const gauss = () => Math.sqrt(-2 * Math.log(Math.random() + 1e-12)) * Math.cos(2 * Math.PI * Math.random());
  const aOf = (T) => A300 * Math.sqrt(T / 300);
  function init() {
    const a = aOf(P.T), brown = P.mode === 'brown'; S.Tnow = P.T; S.t = 0; S.n = 0; S.open = brown;
    B.p.set(0, 0, 0); B.v.set(0, 0, 0); B.p0.copy(B.p);
    for (let i = 0; i < N; i++) {
      let ok = false, px, py, pz;
      for (let k = 0; k < 50 && !ok; k++) {
        px = (Math.random() - 0.5) * (L - 2 * RM); py = (Math.random() - 0.5) * (L - 2 * RM); pz = (Math.random() - 0.5) * (L - 2 * RM);
        if (!brown) px = (i < N / 2 ? -1 : 1) * (0.004 + Math.random() * (HALF - 0.004 - RM));
        ok = !brown || px * px + py * py + pz * pz > (RB + RM + 0.004) ** 2;
      }
      x[i * 3] = px; x[i * 3 + 1] = py; x[i * 3 + 2] = pz;
      v[i * 3] = a * gauss(); v[i * 3 + 1] = a * gauss(); v[i * 3 + 2] = a * gauss();
      sp[i] = brown ? 0 : i < N / 2 ? 1 : 2;
      mols.setColorAt(i, sp[i] === 1 ? colA : sp[i] === 2 ? colB : colN);
    }
    mols.instanceColor.needsUpdate = true;
    ch2.clear(); trGeo.setDrawRange(0, 0); S.n = 0;
    ch2.config(brown ? { title: 'Броун бөлшегінің ығысу квадраты |Δr|²(t)', y: { label: '|Δr|², см²', min: 0, minSpan: 10 }, names: ['|Δr|²'] } : { title: 'Араласу дәрежесі (t)', y: { label: '%', min: 0, max: 105 }, names: ['Араласу'] });
    draw(); hist();
  }
  // кеңістіктік тор (соқтығысу іздеу үшін)
  const G = 9, cell = L / G, heads = new Int32Array(G * G * G), next = new Int32Array(N);
  const ci = (c) => Math.min(G - 1, Math.max(0, Math.floor((c + HALF) / cell)));
  function collide() {
    heads.fill(-1);
    for (let i = 0; i < N; i++) { const h = ci(x[i * 3]) + G * (ci(x[i * 3 + 1]) + G * ci(x[i * 3 + 2])); next[i] = heads[h]; heads[h] = i; }
    const d2 = (2 * RM) ** 2;
    for (let i = 0; i < N; i++) {
      const cx = ci(x[i * 3]), cy = ci(x[i * 3 + 1]), cz = ci(x[i * 3 + 2]);
      for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = cx + dx, Yc = cy + dy, Z = cz + dz; if (X < 0 || Yc < 0 || Z < 0 || X >= G || Yc >= G || Z >= G) continue;
        for (let j = heads[X + G * (Yc + G * Z)]; j !== -1; j = next[j]) {
          if (j <= i) continue;
          const rx = x[j * 3] - x[i * 3], ry = x[j * 3 + 1] - x[i * 3 + 1], rz = x[j * 3 + 2] - x[i * 3 + 2], rr = rx * rx + ry * ry + rz * rz;
          if (rr >= d2 || rr === 0) continue;
          const vx = v[j * 3] - v[i * 3], vy = v[j * 3 + 1] - v[i * 3 + 1], vz = v[j * 3 + 2] - v[i * 3 + 2], vr = vx * rx + vy * ry + vz * rz;
          if (vr >= 0) continue; // алшақтап барады
          const k = vr / rr; // тең массалар: нормаль құраушылар алмасады
          v[i * 3] += k * rx; v[i * 3 + 1] += k * ry; v[i * 3 + 2] += k * rz; v[j * 3] -= k * rx; v[j * 3 + 1] -= k * ry; v[j * 3 + 2] -= k * rz;
        }
      }
    }
    if (P.mode !== 'brown') return;
    const dB = (RB + RM) ** 2;
    for (let i = 0; i < N; i++) {
      const rx = x[i * 3] - B.p.x, ry = x[i * 3 + 1] - B.p.y, rz = x[i * 3 + 2] - B.p.z, rr = rx * rx + ry * ry + rz * rz;
      if (rr >= dB) continue;
      const vx = v[i * 3] - B.v.x, vy = v[i * 3 + 1] - B.v.y, vz = v[i * 3 + 2] - B.v.z, vr = vx * rx + vy * ry + vz * rz;
      if (vr >= 0) continue;
      const J = (2 * vr) / rr / (1 + MB), kb = J * 1, km = J * MB; // серпімді соқтығысу, массалар 1 және MB
      B.v.x += kb * rx; B.v.y += kb * ry; B.v.z += kb * rz; v[i * 3] -= km * rx; v[i * 3 + 1] -= km * ry; v[i * 3 + 2] -= km * rz;
    }
  }
  function walls(h) {
    const lim = HALF - RM, open = S.open;
    for (let i = 0; i < N; i++) {
      for (let c = 0; c < 3; c++) { const k = i * 3 + c; x[k] += v[k] * h; if (x[k] > lim) { x[k] = 2 * lim - x[k]; v[k] = -Math.abs(v[k]); } else if (x[k] < -lim) { x[k] = -2 * lim - x[k]; v[k] = Math.abs(v[k]); } }
      if (!open) { const k = i * 3, side = sp[i] === 1 ? -1 : 1, lo = 0.0015 + RM; if (side < 0 && x[k] > -lo) { x[k] = -lo; v[k] = -Math.abs(v[k]); } if (side > 0 && x[k] < lo) { x[k] = lo; v[k] = Math.abs(v[k]); } }
    }
    if (P.mode === 'brown') {
      B.p.addScaledVector(B.v, h); const lb = HALF - RB;
      for (const c of ['x', 'y', 'z']) { if (B.p[c] > lb) { B.p[c] = lb; B.v[c] = -Math.abs(B.v[c]); } if (B.p[c] < -lb) { B.p[c] = -lb; B.v[c] = Math.abs(B.v[c]); } }
    }
  }
  lab.onStep((dt) => {
    if (!S.open && P.mode === 'diff' && S.t > 0.6) S.open = true;
    const n = Math.max(2, Math.ceil(dt / 0.006)), h = dt / n;
    for (let s = 0; s < n; s++) { walls(h); collide(); }
    S.t += dt;
    if (P.mode === 'brown') {
      const k = S.n % TR; trPos[k * 3] = B.p.x; trPos[k * 3 + 1] = B.p.y + CY; trPos[k * 3 + 2] = B.p.z; S.n++;
      if (S.n <= TR) trGeo.setDrawRange(0, S.n); trGeo.attributes.position.needsUpdate = true;
      ch2.push(0, S.t, B.p.distanceToSquared(B.p0) * 1e4);
    } else ch2.push(0, S.t, mixing());
    if (Math.round(S.t / dt) % 6 === 0) hist();
  });
  function mixing() { // қызыл молекулалардың оң жақтағы үлесі: 0 % — бөлек, 100 % — біркелкі (жартысы оң жақта)
    let r = 0; for (let i = 0; i < N; i++) if (sp[i] === 1 && x[i * 3] > 0) r++; return Math.min(100, (r / (N / 4)) * 100);
  }
  function hist() {
    const a = aOf(S.Tnow), vm = Math.sqrt(8 / Math.PI) * a, nb = 15, hb = new Array(nb).fill(0);
    for (let i = 0; i < N; i++) { const s = Math.hypot(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]) / vm, b = Math.floor((s / 3) * nb); if (b < nb) hb[b]++; }
    const w = 3 / nb, pts = [], th = [];
    hb.forEach((c, b) => { const y = c / N / w; pts.push([b * w, y], [(b + 1) * w, y]); });
    for (let i = 0; i <= 60; i++) { const s = (i / 60) * 3; th.push([s, maxwellPdf(s * vm, a) * vm]); }
    ch1.set(0, pts); ch1.set(1, th);
  }
  const M4 = new THREE.Matrix4();
  function draw() {
    for (let i = 0; i < N; i++) { M4.makeTranslation(x[i * 3], x[i * 3 + 1] + CY, x[i * 3 + 2]); mols.setMatrixAt(i, M4); }
    mols.instanceMatrix.needsUpdate = true;
    const brown = P.mode === 'brown';
    big.visible = brown; bigTag.hidden = !brown; big.position.set(B.p.x, B.p.y + CY, B.p.z);
    trail.visible = brown && P.trail;
    const lift = P.mode === 'diff' ? Math.min(1, S.t / 0.6) * (L + 0.02) : L + 0.02;
    partition.visible = pHandle.visible = P.mode === 'diff';
    partition.position.set(0, CY + lift, 0); pHandle.position.set(0, CY + lift + HALF + 0.01, 0);
    thermo.set(`T = ${fmt(S.Tnow, 0)} К  (${fmt(S.Tnow - 273, 0)} °C)`);
  }
  lab.onFrame(() => draw());
  function changed(key) {
    if (key === 'T') { // жылдамдықтарды √(T₂/T₁) есе өзгерту
      const f = Math.sqrt(P.T / S.Tnow); for (let i = 0; i < 3 * N; i++) v[i] *= f; B.v.multiplyScalar(f); S.Tnow = P.T; hist(); return;
    }
    if (key === 'trail') return;
    lab.pause(); init();
  }
  lab.onReset(() => init());
  function read() {
    const a = aOf(S.Tnow); let s = 0; for (let i = 0; i < N; i++) s += Math.hypot(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]);
    return { T: S.Tnow, tc: S.Tnow - 273, v: meanSpeed(S.Tnow, M_N2), vm: `${fmt(s / N, 3)} / ${fmt(Math.sqrt(8 / Math.PI) * a, 3)} м/с`, mix: P.mode === 'diff' ? mixing() : null, r2: P.mode === 'brown' ? B.p.distanceTo(B.p0) * 100 : null };
  }
  lab.view('Кювета', { target: new THREE.Vector3(0, CY, 0), r: 0.38, th: 0.2, ph: 1.35 });
  init();
}
