// Еркін өшетін тербелістер: серіппеге ілінген жез жүк биік цилиндр ыдыстағы ортада (ауа, су, май, бал) тербеледі.
// m·x'' = −kx − bx'. Кедергі коэффициенттері b — 2D нұсқамен бірдей модель параметрлері (тұтқыр үйкеліс, жүктің өлшеміне тәуелсіз).
// Кері итеруші (Архимед) күш тек тепе-теңдік орнын ығыстырады, тербеліске әсер етпейді. Серіппенің массасы ескерілмейді.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH, damped, dampedX, linfit } from '../physics.js';

export const meta = {
  title: 'Еркін өшетін тербелістер',
  view: { target: new THREE.Vector3(0.02, TABLE_Y + 0.3, 0.1), r: 1.0, th: 0.15, ph: 1.4 },
  tip: 'Жүкті тышқанмен төмен (жоғары) тартып босат · ортаны ауыстырып, тербелістің қаншалықты тез өшетінін салыстыр',
};
// [атауы, b (кг/с), тығыздық, түсі, мөлдірлігі]
const MED = { air: ['Ауа', 0.02, 1.2, null, 0], water: ['Су', 0.25, 1000, 0x7fb9e6, 0.45], oil: ['Күнбағыс майы', 0.9, 920, 0xe6b834, 0.55], honey: ['Бал', 9, 1400, 0xc77d14, 0.8] };
const L0 = 0.07, RHO_B = 8500, RB = 0.018, EQ = 0.2; // серіппенің бос ұзындығы; жездің тығыздығы; жүк радиусы; тепе-теңдік орнының үстелден биіктігі
const HV = 0.34, LEVEL = 0.31;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'med', label: 'Орта', value: 'water', options: Object.entries(MED).map(([k, v]) => [k, `${v[0]} (b = ${String(v[1]).replace('.', ',')} кг/с)`]) },
    { type: 'range', key: 'm', label: 'Жүктің массасы m', min: 0.1, max: 0.5, step: 0.05, value: 0.2, unit: 'кг', digits: 2 },
    { type: 'range', key: 'k', label: 'Серіппенің қатаңдығы k', min: 10, max: 60, step: 5, value: 20, unit: 'Н/м', digits: 0 },
    { type: 'range', key: 'A', label: 'Бастапқы ауытқу', min: 2, max: 8, step: 1, value: 6, unit: 'см', digits: 0 },
  ], changed);
  lab.readouts([
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 2 },
    { key: 'x', label: 'Ығысу x', unit: 'см', digits: 2 },
    { key: 'T0', label: 'Кедергісіз период T₀ = 2π√(m/k)', unit: 'с', digits: 3 },
    { key: 'Td', label: 'Өшетін тербеліс периоды T', unit: 'с', digits: 3 },
    { key: 'g', label: 'Өшу коэффициенті γ = b/(2m)', unit: '1/с', digits: 3 },
    { key: 'dec', label: 'Логарифмдік декремент δ = γT', digits: 3 },
    { key: 'decm', label: 'δ (өлшенген: ln(Aₙ/Aₙ₊₁))', digits: 3 },
    { key: 'n', label: 'Толық тербеліс саны', digits: 0 },
    { key: 'reg', label: 'Қозғалыс түрі' },
  ], read);
  lab.charts();
  const chX = lab.chart({ title: 'Ығысу x(t) және амплитуданың кемуі', x: { label: 't, с', min: 0, minSpan: 5 }, y: { label: 'x, см', sym: true, minSpan: 4 }, series: [{ name: 'x(t)', color: '#1f6feb' }, { name: '±A₀e^(−γt)', color: '#d4531a', dash: [5, 4], width: 1.2 }, { name: '', color: '#d4531a', dash: [5, 4], width: 1.2 }] });
  const chL = lab.chart({ title: 'Амплитуданың логарифмі ln Aₙ (n — тербеліс нөмірі)', x: { label: 'n', min: 0, minSpan: 5 }, y: { label: 'ln(A, см)', minSpan: 1, auto: true }, series: [{ name: 'Теория: көлбеулігі −δ', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшенген максимумдар', color: '#111', dots: true }] });
  lab.note('Кедергі неғұрлым көп болса, тербеліс соғұрлым тез өшеді және периоды сәл ұзарады. Көрші амплитудалардың қатынасы тұрақты: Aₙ/Aₙ₊₁ = e^δ. Балда γ > ω₀ — жүк тербелмей, тепе-теңдік орнына баяу оралады (апериодты қозғалыс).');

  // ---------- штатив, серіппе, ыдыс ----------
  const st = I.stand({ height: 1.0, armLen: 0.24 });
  // лапканың ұшы ыдыстың осінде (x = −0,08)
  st.group.position.set(-0.08 - (st.rodX + st.armLen + 0.01), TABLE_Y, 0.1); lab.add(st.group);
  const sp = I.helix({ R: 0.011, wire: 0.001, turns: 28, L: L0 }); lab.add(sp.mesh);
  const cyl = I.beaker('low', { r: 0.045, h: HV, vmax: 2000, step: 100, big: 500, midStep: 250 }); cyl.group.children[0].renderOrder = 2; lab.add(cyl.group);
  cyl.group.position.set(-0.08, TABLE_Y, 0.1);
  const ruler = I.ruler({ length: 0.4 }); ruler.group.position.set(-0.08 + 0.075, TABLE_Y + 0.4, 0.08); lab.add(ruler.group);
  const eqMark = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.002, 0.002), new THREE.MeshStandardMaterial({ color: 0x2e7d32 })); eqMark.position.set(-0.08 + 0.06, TABLE_Y + EQ, 0.1); lab.add(eqMark);
  let body = null, hb = 0;
  function buildBody() {
    if (body) lab.scene.remove(body);
    hb = P.m / RHO_B / (Math.PI * RB * RB);
    body = new THREE.Group();
    const c = new THREE.Mesh(new THREE.CylinderGeometry(RB, RB, hb, 32), lab.MAT.metal('brass')); c.position.y = -hb / 2 - 0.008; body.add(c);
    const hk = new THREE.Mesh(new THREE.TorusGeometry(0.005, 0.0012, 8, 16), lab.MAT.metal('steel')); hk.position.y = -0.004; body.add(hk);
    const lbl = lab.MAT.drawTexture(128, 48, (g, w, h) => { g.fillStyle = '#3a2a0a'; g.font = '700 30px "IBM Plex Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${Math.round(P.m * 1000)} г`, w / 2, h / 2); });
    const lm = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.011), new THREE.MeshBasicMaterial({ map: lbl.tex, transparent: true })); lm.position.set(0, -0.008 - hb / 2, RB + 0.0005); body.add(lm);
    lab.add(body); lab.draggable(body, drag);
  }
  const drag = {
    normal: new THREE.Vector3(0, 0, 1),
    onStart(p) { lab.pause(); this.x0 = S.x; this.y0 = p.y; },
    onDrag(p) { S.x = Math.min(0.08, Math.max(-0.08, this.x0 - (p.y - this.y0))); S.v = 0; S.x0 = S.x; place(); },
    onEnd() { const a = Math.round(Math.abs(S.x) * 100); if (a >= 1) { lab.setP('A', Math.min(8, Math.max(2, a))); } start(S.x); lab.play(); },
  };

  // ---------- күй ----------
  const S = { x: 0, v: 0, t: 0, x0: 0, n: 0, prevV: 0, amps: [], cur: null };
  const b = () => MED[P.med][1];
  const dl = () => (P.m * G_EARTH - MED[P.med][2] * G_EARTH * (P.m / RHO_B)) / P.k; // тепе-теңдіктегі созылу (Архимед күшімен)
  function layout() {
    // лапканы тепе-теңдік орны үнемі EQ биіктігінде болатындай қоямыз (тәжірибеде де солай реттейді)
    const hookY = EQ + 0.008 + L0 + dl();
    st.setClamp(hookY + 0.006); st.group.updateMatrixWorld(true);
    const liq = MED[P.med];
    cyl.group.visible = P.med !== 'air';
    if (liq[3]) { cyl.setLiquid(lab.MAT.liquid('low', { color: liq[3], opacity: liq[4] })); cyl.setLevel(LEVEL); }
  }
  function place() {
    const top = st.hook.getWorldPosition(new THREE.Vector3());
    const L = L0 + dl() + S.x;
    sp.mesh.position.set(top.x, top.y - 0.002, top.z); sp.set(Math.max(0.03, L - 0.002));
    body.position.set(top.x, top.y - L, top.z);
  }
  function start(x0) {
    S.x = x0; S.x0 = x0; S.v = 0; S.t = 0; S.n = 0; S.prevV = 0; S.amps = [[0, Math.abs(x0) * 100]];
    chX.set(0, [[0, x0 * 100]]); envelope(); chL.set(1, S.amps[0][1] > 0 ? [[0, Math.log(S.amps[0][1])]] : []);
  }
  function envelope() {
    const d = damped({ m: P.m, k: P.k, b: b() }), A0 = Math.abs(S.x0) * 100, e1 = [], e2 = [], T = Math.max(6, d.gamma > 0 ? Math.min(40, 5 / d.gamma) : 20);
    for (let i = 0; i <= 200; i++) { const t = (T * i) / 200, a = A0 * Math.exp(-d.gamma * t); e1.push([t, a]); e2.push([t, -a]); }
    chX.set(1, d.regime === 'periodic' ? e1 : []); chX.set(2, d.regime === 'periodic' ? e2 : []);
    const th = []; if (d.dec && A0 > 0) for (let n = 0; n <= 20; n++) th.push([n, Math.log(A0) - d.dec * n]); chL.set(0, th);
  }
  lab.onStep((dt) => {
    const n = Math.max(1, Math.ceil(dt / 0.001)), h = dt / n;
    for (let i = 0; i < n; i++) {
      // дәл аналитикалық шешім (жартылай айқын Эйлер бал үшін тұрақсыз болар еді)
      S.t += h; const x = dampedX({ m: P.m, k: P.k, b: b(), x0: S.x0, t: S.t }); S.v = (x - S.x) / h; S.x = x;
      // жүк ең төменгі нүктеде (төмен ығысу оң) — амплитуданы тіркейміз; бастапқы ауытқу төмен болса, бір период өткенде
      if (S.prevV * Math.sign(S.x0) > 0 && S.v * Math.sign(S.x0) <= 0 && Math.abs(S.x) > 1e-4) { S.n++; S.amps.push([S.n, Math.abs(S.x) * 100]); chL.set(1, S.amps.map(([k, a]) => [k, Math.log(a)])); }
      S.prevV = S.v;
    }
    chX.push(0, S.t, S.x * 100);
    if (S.t > 60) lab.pause();
  });
  lab.onFrame(() => place());
  function changed(key) {
    if (key === 'm') buildBody();
    lab.pause(); layout(); start(P.A / 100); place();
  }
  function read() {
    const d = damped({ m: P.m, k: P.k, b: b() });
    const a = S.amps, decm = a.length >= 3 ? -linfit(a.map((p) => p[0]), a.map((p) => Math.log(p[1]))).k : null;
    return {
      t: S.t, x: S.x * 100, T0: 2 * Math.PI * Math.sqrt(P.m / P.k), Td: d.T, g: d.gamma, dec: d.dec, decm, n: S.n,
      reg: d.regime === 'periodic' ? `периодты (γ < ω₀ = ${fmt(d.w0, 2)} 1/с)` : d.regime === 'critical' ? 'кризистік өшу (γ = ω₀)' : `апериодты (γ > ω₀ = ${fmt(d.w0, 2)} 1/с)`,
    };
  }
  lab.onReset(() => { start(P.A / 100); place(); });
  lab.view('Ыдыс', { target: new THREE.Vector3(-0.08, TABLE_Y + EQ, 0.1), r: 0.45, th: 0.1, ph: 1.45 });
  buildBody(); layout(); start(P.A / 100); place();
}
