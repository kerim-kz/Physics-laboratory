// Математикалық маятник: штатив үстел шетінде, жіп ұзындығы 0,1–1,5 м, шар үстелден төмен тербеледі.
// Қозғалыс: I·θ'' = −m g L sinθ − F_кедергі·L (RK4, қадам 1 мс), ауа кедергісі — Стокс + квадраттық.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { PLANETS, pendulum, integrate, periodSmall, periodExact, periodMeter } from '../physics.js';

export const meta = {
  title: 'Математикалық маятник',
  view: { target: new THREE.Vector3(0.02, TABLE_Y - 0.12, 0.55), r: 1.75, th: 0.32, ph: 1.36 },
  rMax: 4,
  tip: 'Шарды тышқанмен ұстап, бір жаққа ауытқытып жібер · бос жерді сүйресең — камера айналады',
};
const DENS = { steel: 7800, brass: 8500, aluminum: 2700, wood: 600 };
const DEG = Math.PI / 180;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'l', label: 'Жіп ұзындығы l (ілу нүктесінен шар центріне дейін)', min: 0.1, max: 1.5, step: 0.01, value: 1, unit: 'м', digits: 2 },
    { type: 'range', key: 'amp', label: 'Бастапқы ауытқу θ₀', min: 2, max: 80, step: 1, value: 10, unit: '°', digits: 0 },
    { type: 'select', key: 'planet', label: 'Қай планетада', value: 'earth', options: [['earth', 'Жер (g = 9,81 м/с²)'], ['moon', 'Ай (g = 1,62 м/с²)'], ['mars', 'Марс (g = 3,71 м/с²)'], ['jupiter', 'Юпитер (g = 24,79 м/с²)'], ['x', 'Х планета (g белгісіз — өлшеп тап)']] },
    { type: 'select', key: 'mat', label: 'Шардың материалы', value: 'steel', options: [['steel', 'Болат (7800 кг/м³)'], ['brass', 'Жез (8500 кг/м³)'], ['aluminum', 'Алюминий (2700 кг/м³)'], ['wood', 'Ағаш (600 кг/м³)']] },
    { type: 'range', key: 'r', label: 'Шардың радиусы r', min: 0.008, max: 0.03, step: 0.001, value: 0.0125, unit: 'мм', digits: 1, format: (v) => fmt(v * 1000, 1) },
    { type: 'check', key: 'air', label: 'Ауа кедергісін ескеру', value: true },
    { type: 'button', key: 'rec', label: 'Өлшеуді кестеге жазу (l, T)' },
  ], changed);
  lab.readouts([
    { key: 't', label: 'Секундомер t', unit: 'с', digits: 2 },
    { key: 'n', label: 'Толық тербеліс саны N', digits: 0 },
    { key: 'tm', label: 'Өлшенген период T = t/N', unit: 'с', digits: 3 },
    { key: 'tf', label: 'T = 2π√(l/g)', unit: 'с', digits: 3 },
    { key: 'te', label: 'Дәл период (θ₀ ескерілген)', unit: 'с', digits: 3 },
    { key: 'th', label: 'Қазіргі бұрыш θ', unit: '°', digits: 1 },
    { key: 'amp', label: 'Қазіргі амплитуда', unit: '°', digits: 1 },
    { key: 'm', label: 'Шардың массасы m', unit: 'г', digits: 1 },
  ], read);
  lab.charts();
  const chTh = lab.chart({ title: 'Ауытқу бұрышы θ(t)', x: { label: 't, с', window: 10 }, y: { label: 'θ, °', sym: true, minSpan: 5 }, series: [{ name: 'θ', color: '#1f6feb' }] });
  const chT = lab.chart({ title: 'Период пен ұзындық: T²(l) — түзу', x: { label: 'l, м', min: 0, max: 1.6 }, y: { label: 'T², с²', min: 0 }, series: [{ name: 'Теория: T² = 4π²l/g', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшеулер', color: '#d4531a', dots: true }] });
  lab.note('Кеңес: N = 10 тербеліс өлшеп, T = t/N табу дәлірек. Кіші бұрышта (θ₀ < 10°) период амплитудаға тәуелсіз; үлкен бұрышта ұзарады.');

  // ---------- көрініс ----------
  const st = I.stand({ height: 1.0, armLen: 0.3 });
  st.group.position.set(0.0, TABLE_Y, 0.3); st.group.rotation.y = -Math.PI / 2; // лапка үстелден алға (көрерменге) қарайды
  lab.add(st.group);
    const pivot = new THREE.Group(); lab.scene.add(pivot);
  const str = I.string(); pivot.add(str.mesh);
  const ball = I.bob({ r: 0.0125 }); lab.add(ball.group);
  const prot = I.protractor({ R: 0.07 }); lab.scene.add(prot.group);
  const ruler = I.ruler({ length: 1.0 }); lab.add(ruler.group);
  const sw = I.stopwatch(); sw.group.position.set(0.25, TABLE_Y, 0.3); sw.group.rotation.y = -0.3; lab.add(sw.group);
  const swTag = lab.tag(sw.group, '', new THREE.Vector3(0, 0.03, 0));

  // ---------- күй ----------
  const S = { y: [10 * DEG, 0], hold: false, t: 0, pm: periodMeter(), started: false, amp: 10 * DEG };
  let f, g, m, piv = new THREE.Vector3();
  function setup() {
    g = PLANETS[P.planet];
    m = DENS[P.mat] * (4 / 3) * Math.PI * P.r ** 3;
    f = pendulum({ L: P.l, g, m, r: P.r, air: P.air });
    // лапка биіктігі: ілу нүктесі шардың ең төменгі орны еденнен ≥ 0,15 м жоғары болатындай
    const yHook = Math.min(TABLE_Y + 0.95, Math.max(TABLE_Y + 0.2, 0.15 + P.l + P.r + 0.02));
    st.setClamp(yHook - TABLE_Y);
    st.group.updateMatrixWorld(true);
    st.hook.getWorldPosition(piv);
    pivot.position.copy(piv);
    prot.group.position.copy(piv).add(new THREE.Vector3(0, 0, -0.004));
    ruler.group.position.set(piv.x - 0.05, piv.y, piv.z - 0.02);
    ball.setR(P.r);
    ball.group.traverse((o) => { if (o.isMesh && o.geometry.type === 'SphereGeometry') o.material = lab.MAT.metal(P.mat === 'wood' ? 'steel' : P.mat); });
    if (P.mat === 'wood') ball.group.children[0].material = lab.MAT.wood({ tone: [196, 150, 100] });
  }
  function reset() { S.y = [P.amp * DEG, 0]; S.t = 0; S.pm.reset(); S.started = false; S.amp = P.amp * DEG; chTh.clear(); draw(); }
  function changed(k) {
    if (k === 'rec') { record(); return; }
    setup();
    if (k === 'amp' || k === 'l' || k === 'planet' || k === 'r' || k === 'mat') { lab.pause(); reset(); }
    theoryLine();
  }
  function theoryLine() { const pts = []; if (P.planet !== 'x') for (let l = 0; l <= 1.6; l += 0.05) pts.push([l, (4 * Math.PI * Math.PI * l) / g]); chT.set(0, pts); }
  const recs = [];
  function record() {
    if (!S.pm.T) { lab.note('Алдымен маятникті тербеліп, кемінде бір толық тербелісті өлше.'); return; }
    recs.push([P.l, S.pm.T * S.pm.T]); chT.set(1, recs);
  }
  function draw() {
    const th = S.y[0], L = P.l;
    str.mesh.rotation.z = th; str.set(L - P.r - 0.002);
    ball.group.position.set(piv.x + L * Math.sin(th), piv.y - L * Math.cos(th), piv.z);
    ball.group.rotation.z = th;
    sw.set(S.t);
    swTag.set(fmt(S.t, 2) + ' с');
  }

  // шарды сүйреу: тербеліс жазықтығында (z = const)
  lab.draggable(ball.group, {
    normal: new THREE.Vector3(0, 0, 1),
    onStart() { S.hold = true; lab.pause(); },
    onDrag(p) {
      const th = Math.max(-80 * DEG, Math.min(80 * DEG, Math.atan2(p.x - piv.x, piv.y - p.y)));
      S.y = [th, 0]; draw();
      lab.setP('amp', Math.round(Math.abs(th) / DEG)); P.amp = Math.abs(th) / DEG;
    },
    onEnd() { S.hold = false; S.t = 0; S.pm.reset(); S.amp = Math.abs(S.y[0]); chTh.clear(); lab.play(); },
  });

  lab.onStep((dt) => {
    if (S.hold) return;
    const n = Math.max(1, Math.ceil(dt / 0.005)), h = dt / n; // 5 мс бөліктер — период өлшегіш үшін
    for (let i = 0; i < n; i++) { S.y = integrate(f, S.t, S.y, h, 0.001); S.t += h; S.pm.push(S.t, S.y[0]); }
    // амплитуда: энергиядан (E = ½Iω² + mgL(1 − cosθ))
    const c = Math.cos(S.y[0]) - (S.y[1] * S.y[1] * P.l) / (2 * g);
    S.amp = Math.acos(Math.max(-1, Math.min(1, c)));
    chTh.push(0, S.t, S.y[0] / DEG);
  });
  lab.onFrame(draw);
  lab.onReset(reset);
  function read() {
    const tf = P.planet === 'x' ? null : periodSmall(P.l, g);
    return {
      t: S.t, n: S.pm.n, tm: S.pm.T, tf, te: P.planet === 'x' ? null : periodExact(P.l, g, P.amp * DEG),
      th: S.y[0] / DEG, amp: S.amp / DEG, m: m * 1000,
    };
  }
  lab.view('Транспортир', { target: () => piv, r: 0.35, th: 0, ph: 1.5 });
  lab.view('Шар', { target: () => ball.group.position.clone(), r: 0.35, th: 0.3, ph: 1.4 });
  lab.view('Секундомер', { target: new THREE.Vector3(0.25, TABLE_Y, 0.3), r: 0.3, th: 0.2, ph: 0.6 });
  setup(); reset(); theoryLine();
}
