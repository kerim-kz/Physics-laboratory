// Жай механизмдер: қозғалмайтын блок, жылжымалы блок, полиспаст (2 жылжымалы + 1 қозғалмайтын блок).
// Жүкті n тармақ ұстайды: F = (m + m_бл)g / n, арқан ұшының жолы s = n·h. «Алтын ереже»: F·s ≥ P·h.
// Блоктардағы үйкеліс пен арқанның массасы ескерілмейді; динамометр нөлге келтірілген (өз салмағы есепке кірмейді).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH, pulleyForce } from '../physics.js';

export const meta = {
  title: 'Блоктар және полиспаст',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.56, 0.0), r: 1.5, th: 0.12, ph: 1.45 },
  tip: '«Бастау» — жүк 10 см-ге біркелкі көтеріледі · динамометрді тышқанмен сүйреп, жүкті өзің көтеруге болады',
};
const TYPES = { fixed: ['Қозғалмайтын блок', 1], movable: ['Жылжымалы блок', 2], tackle: ['Полиспаст (2 жылжымалы блок)', 4] };
const DYNS = [[2, 0.05, 1], [5, 0.1, 1], [10, 0.2, 1], [25, 0.5, 5]];
const R = 0.03, YA = TABLE_Y + 0.9, YF = YA - 0.075, HL = 0.1, MP = 0.1, TIP = 0.04;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'type', label: 'Механизм', value: 'movable', options: Object.entries(TYPES).map(([k, v]) => [k, v[0]]) },
    { type: 'range', key: 'm', label: 'Жүктің массасы m', min: 0.1, max: 2, step: 0.1, value: 1, unit: 'кг', digits: 1 },
    { type: 'check', key: 'bm', label: 'Жылжымалы блоктың массасын ескеру (әрқайсысы 0,1 кг)', value: false },
    { type: 'check', key: 'vec', label: 'Күш векторларын көрсету', value: true },
  ], changed);
  lab.readouts([
    { key: 'P', label: 'Жүктің салмағы P = mg', unit: 'Н', digits: 2 },
    { key: 'F', label: 'Динамометр F', unit: 'Н', digits: 2 },
    { key: 'gain', label: 'Күштен ұтыс P / F', digits: 2 },
    { key: 'h', label: 'Жүктің көтерілуі h', unit: 'см', digits: 1 },
    { key: 's', label: 'Арқан ұшының жолы s', unit: 'см', digits: 1 },
    { key: 'gold', label: 'F·s және P·h' },
    { key: 'eta', label: 'ПӘК η = Ph / (Fs)', unit: '%', digits: 0 },
  ], read);
  lab.charts();
  const chF = lab.chart({ title: 'Тарту күшінің жүк салмағына тәуелділігі', x: { label: 'P, Н', min: 0, max: 20 }, y: { label: 'F, Н', min: 0, max: 20 }, series: [{ name: 'Қозғалмайтын F = P', color: '#8a94a0', dash: [5, 4], width: 1.3 }, { name: 'Жылжымалы F = P/2', color: '#1f6feb', dash: [5, 4], width: 1.3 }, { name: 'Полиспаст F = P/4', color: '#2e9e4f', dash: [5, 4], width: 1.3 }, { name: 'Өлшеу', color: '#d4531a', dots: true }] });
  const chS = lab.chart({ title: 'Арқан ұшының жолы: s = n·h', x: { label: 'h, см', min: 0, max: 10 }, y: { label: 's, см', min: 0, max: 40 }, series: [{ name: 'Теория', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Тәжірибе', color: '#d4531a' }] });
  chF.set(0, [[0, 0], [20, 20]]); chF.set(1, [[0, 0], [20, 10]]); chF.set(2, [[0, 0], [20, 5]]);
  lab.note('Қозғалмайтын блок күштен ұтыс бермейді, тек күштің бағытын өзгертеді. Жылжымалы блок күштен 2 есе ұтыс береді, бірақ арқанды 2 есе ұзақ тарту керек. Блоктың массасын қоссаң, F·s > P·h болады: ПӘК 100 %-дан кем.');

  // ---------- штатив (ұзын иінді) ----------
  const st = I.stand({ height: 0.98, armLen: 0.31 }); st.group.position.set(TIP - (st.rodX + st.armLen + 0.01), TABLE_Y, 0); st.setClamp(YA - TABLE_Y); lab.add(st.group);
  // ---------- блок моделі ----------
  const alu = lab.MAT.metal('aluminum'), steel = lab.MAT.metal('steel'), cheekM = lab.MAT.painted(0x2f3a44, 0.5);
  function pulley(hookUp) {
    const g = new THREE.Group(), sheave = new THREE.Group(); g.add(sheave);
    const prof = [[0.004, -0.006], [R + 0.006, -0.006], [R + 0.006, -0.004], [R, -0.0015], [R, 0.0015], [R + 0.006, 0.004], [R + 0.006, 0.006], [0.004, 0.006]].map(([r, y]) => new THREE.Vector2(r, y));
    const sh = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), alu); sh.rotation.x = Math.PI / 2; sheave.add(sh);
    for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.004, R * 1.8, 0.008), alu); sp.rotation.z = (i * Math.PI) / 3; sheave.add(sp); }
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 12), steel); axle.rotation.x = Math.PI / 2; g.add(axle);
    const s = hookUp ? 1 : -1;
    for (const z of [-0.011, 0.011]) { const ch = new THREE.Mesh(new THREE.BoxGeometry(0.018, R + 0.03, 0.003), cheekM); ch.position.set(0, s * (R + 0.03) / 2 - s * 0.004, z); g.add(ch); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.005, 0.025), cheekM); top.position.y = s * (R + 0.026); g.add(top);
    const hk = new THREE.Mesh(new THREE.TorusGeometry(0.007, 0.0015, 8, 20, Math.PI * 1.6), steel); hk.position.y = s * (R + 0.036); hk.rotation.z = hookUp ? -Math.PI * 0.3 : Math.PI * 0.7; g.add(hk);
    lab.add(g);
    return { g, sheave, hookY: s * (R + 0.043) };
  }
  const F1 = pulley(true), M1 = pulley(false), M2 = pulley(false);
  const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.008, 0.01), cheekM); lab.add(yoke);
  const yokeHook = new THREE.Mesh(new THREE.TorusGeometry(0.007, 0.0015, 8, 20, Math.PI * 1.6), steel); yokeHook.rotation.z = Math.PI * 0.7; lab.add(yokeHook);
  const anchors = [-0.09, 0.03].map(() => { const a = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.0014, 8, 20), steel); lab.add(a); return a; });

  // ---------- арқан: түзу кесінділер + блок айналасындағы жарты доғалар ----------
  const ropeM = new THREE.MeshStandardMaterial({ color: 0xd9c9a0, roughness: 0.9 });
  const segs = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0011, 0.0011, 1, 8), ropeM); m.geometry.translate(0, 0.5, 0); lab.add(m); return m; });
  const arcs = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(R, 0.0011, 6, 32, Math.PI), ropeM); lab.add(m); return m; });
  let si = 0, ai = 0;
  function seg(x, y0, y1) { const m = segs[si++]; m.visible = true; m.position.set(x, Math.min(y0, y1), 0); m.scale.y = Math.abs(y1 - y0); m.quaternion.identity(); }
  function arc(x, y, over) { const m = arcs[ai++]; m.visible = true; m.position.set(x, y, 0); m.rotation.z = over ? 0 : Math.PI; }

  // ---------- жүк пен динамометр ----------
  let load = null, dyn = null, dynSpec = null;
  function buildLoad() { if (load) lab.scene.remove(load.group); load = I.hookMass(P.m, 0.025); lab.add(load.group); }
  const mMov = () => (P.bm ? (P.type === 'movable' ? MP : P.type === 'tackle' ? 2 * MP : 0) : 0);
  const n = () => TYPES[P.type][1];
  const force = () => pulleyForce({ m: P.m, n: n(), mMov: mMov(), g: G_EARTH });
  let dragRec = null;
  function buildDyn() {
    const need = force(), spec = DYNS.find(([mx]) => mx >= need * 1.15) || DYNS[DYNS.length - 1];
    if (spec === dynSpec) return;
    if (dyn) lab.scene.remove(dyn.group);
    dynSpec = spec; dyn = I.dynamometer({ max: spec[0], k: spec[0] / 0.1, div: spec[1], every: spec[2] }); lab.add(dyn.group);
    if (dragRec) { dragRec.obj = dyn.group; return; }
    dragRec = lab.draggable(dyn.group, {
      normal: new THREE.Vector3(0, 0, 1),
      onStart(p) { lab.pause(); if (S.done) restart(); this.h0 = S.h; this.y0 = p.y; },
      onDrag(p) { const d = (p.y - this.y0) * (P.type === 'fixed' ? -1 : 1); S.h = Math.min(HL, Math.max(0, this.h0 + d / n())); trail(); },
    });
  }
  const a1 = I.arrow({ color: 0xd2382b }), a2 = I.arrow({ color: 0x1f6feb });
  lab.add(a1.group); lab.add(a2.group);
  const tF = lab.tag(a1.group, ''), tP = lab.tag(a2.group, '');

  // ---------- күй ----------
  const S = { h: 0, done: false };
  function trail() { chS.push(1, S.h * 100, n() * S.h * 100); }
  lab.onStep((dt) => {
    if (S.done) restart();
    S.h = Math.min(HL, S.h + 0.04 * dt); trail();
    if (S.h >= HL - 1e-9) { S.done = true; lab.pause(); chF.push(3, P.m * G_EARTH, force()); }
  });
  const hw = new THREE.Vector3();
  function placeDyn(x, yHook, inverted) {
    dyn.set(force());
    dyn.group.rotation.z = inverted ? Math.PI : 0;
    dyn.group.position.set(0, 0, 0); dyn.group.updateMatrixWorld(true);
    dyn.hook.getWorldPosition(hw);
    dyn.group.position.set(x - hw.x, yHook - hw.y, 0.0);
  }
  lab.onFrame(() => {
    si = 0; ai = 0;
    const h = S.h, t = P.type;
    let loadX = 0, loadY, inv = false;
    F1.g.visible = t !== 'movable'; M1.g.visible = t !== 'fixed'; M2.g.visible = yoke.visible = yokeHook.visible = t === 'tackle';
    anchors[0].visible = t === 'tackle'; anchors[1].visible = t === 'movable';
    if (t === 'fixed') {
      F1.g.position.set(0, YF, 0); F1.sheave.rotation.z = -h / R;
      const yL = TABLE_Y + 0.3 + h, yD = TABLE_Y + 0.56 - h;
      arc(0, YF, true); seg(-R, yL, YF); seg(R, yD, YF);
      loadX = -R; loadY = yL; placeDyn(R, yD, true); inv = true;
    } else if (t === 'movable') {
      const yM = TABLE_Y + 0.36 + h, yD = TABLE_Y + 0.46 + 2 * h, xm = 0.06;
      M1.g.position.set(xm, yM, 0); M1.sheave.rotation.z = -h / R;
      anchors[1].position.set(xm - R, YA - 0.012, 0);
      arc(xm, yM, false); seg(xm - R, yM, YA - 0.018); seg(xm + R, yM, yD);
      loadX = xm; loadY = yM + M1.hookY; placeDyn(xm + R, yD, false);
    } else {
      const yM = TABLE_Y + 0.36 + h, yD = TABLE_Y + 0.44 + 4 * h;
      F1.g.position.set(0, YF, 0); F1.sheave.rotation.z = (2 * h) / R;
      M1.g.position.set(-0.06, yM, 0); M2.g.position.set(0.06, yM, 0); M1.sheave.rotation.z = -h / R; M2.sheave.rotation.z = (-3 * h) / R;
      yoke.position.set(0, yM + M1.hookY + 0.004, 0); yokeHook.position.set(0, yM + M1.hookY - 0.006, 0);
      anchors[0].position.set(-0.09, YA - 0.012, 0);
      seg(-0.09, yM, YA - 0.018); arc(-0.06, yM, false); seg(-0.03, yM, YF); arc(0, YF, true); seg(0.03, YF, yM); arc(0.06, yM, false); seg(0.09, yM, yD);
      loadX = 0; loadY = yM + M1.hookY - 0.012; placeDyn(0.09, yD, false);
    }
    for (let i = si; i < segs.length; i++) segs[i].visible = false;
    for (let i = ai; i < arcs.length; i++) arcs[i].visible = false;
    load.group.position.set(loadX, loadY, 0);
    const on = P.vec, F = force();
    a1.group.visible = a2.group.visible = on;
    if (on) {
      const ringW = dyn.ring.getWorldPosition(new THREE.Vector3());
      a1.set(ringW.add(new THREE.Vector3(0.025, inv ? -0.005 : 0.005, 0.01)), new THREE.Vector3(0, inv ? -F : F, 0), 0.012);
      a2.set(new THREE.Vector3(loadX + 0.04, loadY + load.bottom / 2, 0.01), new THREE.Vector3(0, -P.m * G_EARTH, 0), 0.012);
    }
    tF.set(on ? `F = ${fmt(F, 2)} Н` : ''); tP.set(on ? `P = ${fmt(P.m * G_EARTH, 2)} Н` : '');
  });
  function restart() { S.h = 0; S.done = false; chS.set(1, [[0, 0]]); }
  function theory() { chS.set(0, [[0, 0], [10, 10 * n()]]); }
  function changed(key) {
    if (key === 'vec') return;
    if (key === 'm') buildLoad();
    lab.pause(); restart(); buildDyn(); theory();
  }
  function read() {
    const F = force(), Pw = P.m * G_EARTH, s = n() * S.h;
    return { P: Pw, F, gain: Pw / F, h: S.h * 100, s: s * 100, gold: `${fmt(F * s, 3)} Дж ≥ ${fmt(Pw * S.h, 3)} Дж`, eta: (100 * Pw) / (F * n()) };
  }
  lab.onReset(() => restart());
  lab.view('Динамометр', { target: () => dyn.group.position.clone().add(new THREE.Vector3(0.01, 0.1, 0)), r: 0.35, th: 0, ph: 1.5 });
  buildLoad(); buildDyn(); restart(); theory();
}
