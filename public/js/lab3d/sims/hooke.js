// Гук заңы: штативке ілінген серіппе(лер), үстелдегі 100 г жүктерді сүйреп ілмекке іледі.
// Динамика: M·x'' = m g − k·x − b·x' − кедергі (x — серіппенің жалпы ұзаруы), жүк үстелге тірелсе — тірек реакциясы.
// Тізбектей жалғауда ұзарулар x₁ = F/k₁, x₂ = F/k₂; параллель жалғауда екеуі де x-ке созылады.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH, integrate, kSeries, kParallel } from '../physics.js';

export const meta = {
  title: 'Гук заңы',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.3, 0.05), r: 1.05, th: 0.25, ph: 1.32 },
  tip: 'Үстелдегі жүкті тышқанмен ұстап, серіппенің ілмегіне апар · төменгі жүкті тартып алсаң — шешіледі',
};
const L0 = 0.06, MS = 0.012; // серіппенің бос ұзындығы, м; серіппенің массасы, кг

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Жалғау түрі', value: 'one', options: [['one', 'Бір серіппе (k₁)'], ['series', 'Тізбектей: 1/k = 1/k₁ + 1/k₂'], ['parallel', 'Параллель: k = k₁ + k₂']] },
    { type: 'range', key: 'k1', label: 'Қатаңдық k₁', min: 10, max: 200, step: 5, value: 40, unit: 'Н/м', digits: 0 },
    { type: 'range', key: 'k2', label: 'Қатаңдық k₂', min: 10, max: 200, step: 5, value: 40, unit: 'Н/м', digits: 0 },
    { type: 'range', key: 'b', label: 'Ішкі үйкеліс (өшу) b', min: 0, max: 0.5, step: 0.01, value: 0.08, unit: 'кг/с', digits: 2 },
    { type: 'button', key: 'rec', label: 'Өлшеуді кестеге жазу (Δl, F)' },
    { type: 'button', key: 'clear', label: 'Барлық жүкті шешу' },
  ], changed);
  lab.readouts([
    { key: 'n', label: 'Ілінген жүк саны', digits: 0 },
    { key: 'm', label: 'Жүктердің массасы m', unit: 'кг', digits: 2 },
    { key: 'F', label: 'Ауырлық күші F = mg', unit: 'Н', digits: 2 },
    { key: 'k', label: 'Жүйенің қатаңдығы k', unit: 'Н/м', digits: 1 },
    { key: 'dl', label: 'Ұзару Δl (қазір)', unit: 'см', digits: 1 },
    { key: 'dl0', label: 'Тепе-теңдікте Δl = F/k', unit: 'см', digits: 1 },
    { key: 'Fs', label: 'Серпімділік күші kΔl', unit: 'Н', digits: 2 },
    { key: 'st', label: 'Күйі' },
  ], read);
  lab.charts();
  const chX = lab.chart({ title: 'Ұзарудың уақытқа тәуелділігі Δl(t)', x: { label: 't, с', window: 8 }, y: { label: 'Δl, см', min: 0 }, series: [{ name: 'Δl', color: '#1f6feb' }] });
  const chF = lab.chart({ title: 'Гук заңы: F(Δl)', x: { label: 'Δl, см', min: 0 }, y: { label: 'F, Н', min: 0 }, series: [{ name: 'F = kΔl (теория)', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшеулер', color: '#d4531a', dots: true }] });
  lab.note('Жүкті ілгеннен кейін серіппе тербеліп барып тоқтайды — ұзаруды тоқтағаннан кейін сызғыш бойынша өлше.');

  // ---------- көрініс ----------
  const st = I.stand({ height: 0.7, armLen: 0.2 });
  st.group.position.set(-0.05, TABLE_Y, -0.05); lab.add(st.group); st.setClamp(0.66);
  st.group.updateMatrixWorld(true);
  const hookW = st.hook.getWorldPosition(new THREE.Vector3());
  const sp = [I.helix({ R: 0.009, wire: 0.0009, turns: 30, L: L0 }), I.helix({ R: 0.009, wire: 0.0009, turns: 30, L: L0, material: lab.MAT.metal('copper') })];
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.004, 0.01), lab.MAT.metal('steel'));
  const topBar = bar.clone();
  const loops = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.004, 0.0009, 8, 20), lab.MAT.metal('steel')); return m; });
  lab.add(sp[0].mesh, sp[1].mesh, bar, topBar, ...loops);
  const ruler = I.ruler({ length: 0.5 }); ruler.group.position.set(hookW.x + 0.06, hookW.y, hookW.z - 0.02); lab.add(ruler.group);
  // көрсеткіш (серіппе ұшына бекітілген жіңішке стрелка сызғышқа қарайды)
  const arrow = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.0015, 0.0015), new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.5 }));
  lab.add(arrow);
  const masses = [];
  for (let i = 0; i < 6; i++) {
    const w = I.hookMass(0.1); w.home = new THREE.Vector3(0.12 + (i % 3) * 0.045, TABLE_Y - w.bottom, 0.12 + Math.floor(i / 3) * 0.05);
    w.group.position.copy(w.home); w.on = false; lab.add(w.group); masses.push(w);
    lab.draggable(w.group, {
      normal: new THREE.Vector3(0, 0, 1),
      onStart() { if (w.on) { const j = chain.indexOf(w); if (j !== chain.length - 1) return; chain.pop(); w.on = false; } w.drag = true; },
      onDrag(p) { if (!w.drag) return; w.group.position.set(p.x, Math.max(TABLE_Y - w.bottom, p.y), w.home.z); },
      onEnd() {
        if (!w.drag) return; w.drag = false;
        const a = attachPoint();
        if (Math.hypot(w.group.position.x - a.x, w.group.position.y - a.y) < 0.08 && chain.length < 6) { chain.push(w); w.on = true; }
        else w.group.position.set(Math.min(0.5, Math.max(-0.5, w.group.position.x)), TABLE_Y - w.bottom, w.home.z);
      },
    });
  }
  const chain = [];

  // ---------- физика ----------
  const S = { x: 0, v: 0, t: 0, onTable: false };
  const kEq = () => (P.mode === 'one' ? P.k1 : P.mode === 'series' ? kSeries(P.k1, P.k2) : kParallel(P.k1, P.k2));
  const load = () => chain.reduce((s, w) => s + w.mass, 0);
  const chainH = () => chain.reduce((s, w) => s + w.height, 0);
  const restLen = () => (P.mode === 'series' ? 2 * L0 + 0.008 : L0);
  function attachPoint() { return new THREE.Vector3(hookW.x, hookW.y - restLen() - S.x - (P.mode === 'parallel' ? 0.004 : 0) - chainH() - 0.004, hookW.z); }
  function f(t, [x, v]) {
    const m = load(), k = kEq(), M = m + (P.mode === 'one' ? MS / 3 : (2 * MS) / 3);
    // жүктің төменгі нүктесі үстелден төмен түссе — үстел тірейді (серпімді емес тірек)
    const bottom = hookW.y - restLen() - x - chainH();
    let N = 0;
    if (m > 0 && bottom < TABLE_Y) N = Math.max(0, m * G_EARTH - k * x) + 4000 * (TABLE_Y - bottom) - 60 * v * (v > 0 ? 1 : 0);
    const drag = 0.5 * 1.2 * 0.9 * 5e-4 * v * Math.abs(v);
    return [v, (m * G_EARTH - k * x - P.b * v - drag - N) / M];
  }
  lab.onStep((dt) => {
    let y = integrate(f, S.t, [S.x, S.v], dt, 0.0005);
    if (y[0] < 0 && load() === 0) y = [Math.max(y[0], -0.001), y[1]];
    S.x = y[0]; S.v = y[1]; S.t += dt;
    chX.push(0, S.t, S.x * 100);
  });

  function draw() {
    const k = kEq(), x = S.x;
    let yBot;
    loops[0].position.set(hookW.x, hookW.y - 0.002, hookW.z);
    if (P.mode === 'one') {
      sp[0].mesh.position.set(hookW.x, hookW.y - 0.004, hookW.z); sp[0].set(L0 + x - 0.004);
      sp[1].mesh.visible = false; bar.visible = topBar.visible = false; loops[1].visible = false;
      yBot = hookW.y - L0 - x;
    } else if (P.mode === 'series') {
      const x1 = (x * k) / P.k1, x2 = (x * k) / P.k2;
      sp[0].mesh.position.set(hookW.x, hookW.y - 0.004, hookW.z); sp[0].set(L0 + x1 - 0.004);
      const mid = hookW.y - L0 - x1 - 0.004;
      loops[1].visible = true; loops[1].position.set(hookW.x, mid, hookW.z);
      sp[1].mesh.visible = true; sp[1].mesh.position.set(hookW.x, mid - 0.004, hookW.z); sp[1].set(L0 + x2);
      bar.visible = topBar.visible = false;
      yBot = mid - 0.004 - L0 - x2;
    } else {
      topBar.visible = bar.visible = true; loops[1].visible = false;
      topBar.position.set(hookW.x, hookW.y - 0.004, hookW.z);
      for (const [i, dx] of [[0, -0.018], [1, 0.018]]) { sp[i].mesh.visible = true; sp[i].mesh.position.set(hookW.x + dx, hookW.y - 0.006, hookW.z); sp[i].set(L0 + x - 0.002); }
      bar.position.set(hookW.x, hookW.y - 0.008 - L0 - x, hookW.z);
      yBot = hookW.y - 0.01 - L0 - x;
    }
    arrow.position.set(hookW.x + 0.035, yBot, hookW.z);
    let y = yBot;
    for (const w of chain) { w.group.position.set(hookW.x, y - 0.002, hookW.z); y += w.bottom; }
  }
  lab.onFrame(draw);

  function changed(key) {
    if (key === 'rec') { const m = load(); if (m > 0) { recs.push([S.x * 100, m * G_EARTH]); chF.set(1, recs); } return; }
    if (key === 'clear') { chain.splice(0).forEach((w) => { w.on = false; w.group.position.copy(w.home); }); return; }
    theory();
  }
  const recs = [];
  function theory() { const k = kEq(), pts = []; for (let F = 0; F <= 6; F += 0.5) pts.push([(F / k) * 100, F]); chF.set(0, pts); }
  function read() {
    const m = load(), k = kEq(), settled = Math.abs(S.v) < 0.003;
    const bottom = hookW.y - restLen() - S.x - chainH();
    return {
      n: chain.length, m, F: m * G_EARTH, k, dl: S.x * 100, dl0: ((m * G_EARTH) / k) * 100, Fs: k * S.x,
      st: m === 0 ? 'Жүк ілінбеген' : bottom < TABLE_Y + 0.0005 ? 'Жүк үстелге тіреліп тұр' : settled ? 'Тепе-теңдік: kΔl = mg' : 'Тербеліп тұр',
    };
  }
  lab.onReset(() => { S.x = 0; S.v = 0; S.t = 0; chain.splice(0).forEach((w) => { w.on = false; w.group.position.copy(w.home); }); lab.play(); });
  lab.view('Сызғыш', { target: () => arrow.position.clone(), r: 0.3, th: 0.1, ph: 1.5 });
  lab.view('Жүктер', { target: new THREE.Vector3(0.16, TABLE_Y + 0.03, 0.14), r: 0.45, th: 0.3, ph: 0.9 });
  theory(); draw();
  lab.play();
  // бір жүкті бастапқыда іліп қою — оқушы бірден серіппенің созылғанын көреді
  chain.push(masses[0]); masses[0].on = true;
}
