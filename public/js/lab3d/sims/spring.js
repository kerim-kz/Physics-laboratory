// Серіппелі маятник (тік): штативтегі серіппеге латунь жүк ілінген.
// x — тепе-теңдік күйінен төмен ығысу: M x'' = −k x − b v − ½ρ_ауа C S v|v|, M = m + m_с/3 (серіппенің өз массасы ескеріледі).
// Тепе-теңдікте серіппе Δl₀ = mg/k-ге созылған; период T = 2π√(M/k) ауырлық күшіне тәуелді емес.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH, integrate, springOsc, springPeriod, periodMeter } from '../physics.js';

export const meta = {
  title: 'Серіппелі маятник',
  view: { target: new THREE.Vector3(0.05, TABLE_Y + 0.66, 0.1), r: 0.95, th: 0.2, ph: 1.45 },
  tip: 'Жүкті тышқанмен төмен тартып босат · бос жерді сүйресең — камера айналады',
};
const L0 = 0.07, MS = 0.015; // серіппенің бос ұзындығы, м; өз массасы, кг

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'm', label: 'Жүк массасы m', min: 0.05, max: 0.5, step: 0.01, value: 0.2, unit: 'кг', digits: 2 },
    { type: 'range', key: 'k', label: 'Серіппе қатаңдығы k', min: 10, max: 200, step: 5, value: 40, unit: 'Н/м', digits: 0 },
    { type: 'range', key: 'A', label: 'Амплитуда x_m', min: 0.01, max: 0.1, step: 0.005, value: 0.05, unit: 'м', digits: 3 },
    { type: 'range', key: 'b', label: 'Кедергі коэффициенті b', min: 0, max: 2, step: 0.05, value: 0, unit: 'кг/с', digits: 2 },
    { type: 'check', key: 'ms', label: 'Серіппенің өз массасын ескеру (15 г)', value: true },
    { type: 'button', key: 'rec', label: 'Өлшеуді кестеге жазу (m, T)' },
  ], changed);
  lab.readouts([
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 2 },
    { key: 'x', label: 'Ығысу x', unit: 'м', digits: 3 },
    { key: 'v', label: 'Жылдамдық v', unit: 'м/с', digits: 3 },
    { key: 'N', label: 'Толық тербеліс саны N', digits: 0 },
    { key: 'tm', label: 'Өлшенген период T', unit: 'с', digits: 3 },
    { key: 'tf', label: 'T = 2π√(M/k), M = m + m_с/3', unit: 'с', digits: 3 },
    { key: 'E', label: 'Толық энергия E', unit: 'Дж', digits: 4 },
    { key: 'dl', label: 'Тепе-теңдіктегі созылу mg/k', unit: 'см', digits: 1 },
  ], read);
  lab.charts();
  const chX = lab.chart({ title: 'Ығысу x(t)', x: { label: 't, с', window: 6 }, y: { label: 'x, см', sym: true, minSpan: 2 }, series: [{ name: 'x', color: '#1f6feb' }] });
  const chT = lab.chart({ title: 'Период квадраты мен масса: T²(m)', x: { label: 'm, кг', min: 0, max: 0.5 }, y: { label: 'T², с²', min: 0 }, series: [{ name: 'T² = 4π²m/k', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшеулер', color: '#d4531a', dots: true }] });
  lab.note('Массаны 4 есе арттырсаң, период 2 есе артады. Амплитуда мен g периодқа әсер етпейді — тексеріп көр.');

  // ---------- көрініс ----------
  const st = I.stand({ height: 1.0, armLen: 0.24 });
  st.group.position.set(-0.08, TABLE_Y, 0.1); lab.add(st.group); st.setClamp(0.95);
  st.group.updateMatrixWorld(true);
  const top = st.hook.getWorldPosition(new THREE.Vector3());
  const sp = I.helix({ R: 0.011, wire: 0.001, turns: 28, L: L0 });
  sp.mesh.position.set(top.x, top.y - 0.004, top.z); lab.add(sp.mesh);
  const ruler = I.ruler({ length: 1.0 }); ruler.group.position.set(top.x + 0.07, top.y, top.z - 0.02); lab.add(ruler.group);
  const eqMark = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.0025, 0.002), new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.5 }));
  lab.add(eqMark);
  const sw = I.stopwatch(); sw.group.position.set(0.22, TABLE_Y, 0.28); sw.group.rotation.y = -0.4; lab.add(sw.group);
  const swTag = lab.tag(sw.group, '0,00 с', new THREE.Vector3(0, 0.03, 0));
  let w = null;
  function buildMass() {
    if (w) lab.scene.remove(w.group);
    w = I.hookMass(P.m, P.m > 0.2 ? 0.019 : 0.0125); lab.add(w.group);
    lab.draggable(w.group, drag);
  }
  const drag = {
    normal: new THREE.Vector3(0, 0, 1),
    onStart(p) { lab.pause(); this.x0 = S.x; this.y0 = p.y; },
    onDrag(p) { S.x = Math.min(0.12, Math.max(-Math.min(0.12, dl0() * 0.95), this.x0 - (p.y - this.y0))); S.v = 0; draw(); },
    onEnd() { lab.setP('A', Math.round(Math.abs(S.x) * 200) / 200); pm.reset(); S.t = 0; sw.set(0); swTag.set('0,00 с'); lab.play(); },
  };

  // ---------- физика ----------
  const S = { x: 0, v: 0, t: 0 };
  const pm = periodMeter();
  const M = () => P.m + (P.ms ? MS / 3 : 0);
  const dl0 = () => (P.m * G_EARTH + (P.ms ? (MS * G_EARTH) / 2 : 0)) / P.k; // серіппенің өз салмағы оны орташа жартылай созады
  let f;
  const mkF = () => { f = springOsc({ k: P.k, m: P.m, ms: P.ms ? MS : 0, b: P.b, area: Math.PI * (P.m > 0.2 ? 0.019 : 0.0125) ** 2 }); };
  lab.onStep((dt) => {
    // 5 мс-тік бөліктермен: период өлшегіш нөлден өту сәтін дәл табуы үшін
    const n = Math.max(1, Math.ceil(dt / 0.005)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const y = integrate(f, S.t, [S.x, S.v], h, 0.0005);
      S.x = y[0]; S.v = y[1]; S.t += h;
      pm.push(S.t, -S.x); // жоғары қарай өту сәтін тіркейміз
    }
    chX.push(0, S.t, S.x * 100);
    sw.set(S.t); swTag.set(fmt(S.t, 2) + ' с');
  });
  function draw() {
    const L = L0 + dl0() + S.x;
    sp.set(L - 0.004);
    const yb = top.y - L;
    w.group.position.set(top.x, yb - 0.002, top.z);
    eqMark.position.set(top.x + 0.045, top.y - L0 - dl0(), top.z);
  }
  lab.onFrame(draw);
  const recs = [];
  function changed(key) {
    if (key === 'rec') { if (pm.T) { recs.push([P.m, pm.T * pm.T]); chT.set(1, recs); } return; }
    if (key === 'm') buildMass();
    if (key === 'A') { S.x = P.A; S.v = 0; }
    mkF(); theory(); pm.reset(); S.t = 0; chX.clear(); draw();
  }
  function theory() { const pts = []; for (let m = 0; m <= 0.5001; m += 0.025) pts.push([m, springPeriod(P.k, m, P.ms ? MS : 0) ** 2]); chT.set(0, pts); }
  function read() {
    return { t: S.t, x: S.x, v: S.v, N: pm.n, tm: pm.T, tf: springPeriod(P.k, P.m, P.ms ? MS : 0), E: 0.5 * P.k * S.x * S.x + 0.5 * M() * S.v * S.v, dl: dl0() * 100 };
  }
  lab.onReset(() => { S.x = P.A; S.v = 0; S.t = 0; pm.reset(); sw.set(0); draw(); lab.play(); });
  lab.view('Сызғыш', { target: () => eqMark.position.clone(), r: 0.35, th: 0.1, ph: 1.5 });
  lab.view('Секундомер', { target: () => sw.group.position.clone().add(new THREE.Vector3(0, 0.02, 0)), r: 0.3, th: -0.3, ph: 0.9 });
  buildMass(); mkF(); theory();
  S.x = P.A; draw();
  lab.play();
}
