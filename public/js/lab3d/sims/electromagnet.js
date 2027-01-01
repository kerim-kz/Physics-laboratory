// №9 зертханалық жұмыс: электромагнитті жинау және сынау.
// Тізбек: ток көзі (4,5 В) → кілт → амперметр → реостат → катушка → ток көзі.
// Өзектің ұшындағы индукция B = B_s·th(μ₀μNI/(l·B_s)) (темір өзек μ ≈ 60, өзексіз μ = 1), тарту күші F = B²S/(2μ₀),
// көтерілетін қыстырғыштар n = ⌊F/(m_қ g)⌋. μ мен S тиімді (тәжірибеге сай алынған) шамалар — модель сапалық тұрғыда дұрыс.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { electromagnet } from '../physics.js';

export const meta = {
  title: 'Электромагнитті жинау және сынау',
  view: { target: new THREE.Vector3(-0.05, TABLE_Y + 0.12, 0.0), r: 1.2, th: 0.15, ph: 1.2 },
  tip: 'Реостат жүгірткісін жылжытып, ток күшін өзгерт · кілтті шерту арқылы тізбекті ажырат/тұйықта · өзекті шығарып көр',
};
const U = 4.5, RMAX = 25, NCLIP = 20, CX = 0.2, CZ = 0.0, RCOIL = { 50: 0.5, 100: 1, 200: 2 };

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'I', label: 'Ток күші (реостатпен)', min: 0.2, max: 2, step: 0.05, value: 1, unit: 'А', digits: 2 },
    { type: 'select', key: 'n', label: 'Орам саны', value: '100', options: [['50', '50 орам'], ['100', '100 орам'], ['200', '200 орам']] },
    { type: 'check', key: 'core', label: 'Темір өзек', value: true },
    { type: 'check', key: 'key', label: 'Кілт тұйықталған', value: true },
    { type: 'button', key: 'rec', label: 'Өлшеуді графикке жазу' },
    { type: 'button', key: 'clr', label: 'Графикті тазалау' },
  ], changed);
  lab.readouts([
    { key: 'Ia', label: 'Амперметр I', unit: 'А', digits: 2 },
    { key: 'In', label: 'Ампер-орам I·N', digits: 0 },
    { key: 'B', label: 'Өзек ұшындағы индукция B', unit: 'мТл', digits: 1 },
    { key: 'F', label: 'Тарту күші F', unit: 'мН', digits: 1 },
    { key: 'clips', label: 'Көтерілген қыстырғыштар', digits: 0 },
    { key: 'Rr', label: 'Реостат кедергісі', unit: 'Ом', digits: 1 },
  ], read);
  lab.charts();
  const chN = lab.chart({ title: 'Қыстырғыштар санының ток күшіне тәуелділігі', x: { label: 'I, А', min: 0, max: 2 }, y: { label: 'n', min: 0, max: NCLIP }, series: [{ name: '50 орам', color: '#8a94a0', dash: [5, 4], width: 1.3 }, { name: '100 орам', color: '#1f6feb', dash: [5, 4], width: 1.3 }, { name: '200 орам', color: '#2e9e4f', dash: [5, 4], width: 1.3 }, { name: 'Өлшеулер', color: '#d4531a', dots: true }] });
  const chB = lab.chart({ title: 'Өзек ұшындағы индукция B(I)', x: { label: 'I, А', min: 0, max: 2 }, y: { label: 'B, мТл', min: 0, minSpan: 50 }, series: [{ name: 'Теория', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Қазір', color: '#d4531a', dots: true }] });
  lab.note('Электромагниттің әсері ток күші мен орам санына (I·N) байланысты және темір өзек оны ондаған есе күшейтеді. Өзексіз катушка бір қыстырғышты да көтере алмайды. Үлкен токта өзек қанығады: B өсуі баяулайды.');

  const Y = TABLE_Y;
  // ---------- штатив және катушка ----------
  const st = I.stand({ height: 0.5, armLen: 0.16 }); st.group.position.set(CX - (st.rodX + st.armLen + 0.01), Y, CZ); st.setClamp(0.36); lab.add(st.group);
  const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.03, 12), lab.MAT.metal('steel')); hanger.position.set(CX, Y + 0.345, CZ); lab.add(hanger);
  const coil = new THREE.Group(); lab.add(coil);
  const CB = Y + 0.36 - 0.03; // катушканың үстіңгі жағы
  const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.07, 32, 1, true), lab.MAT.plastic(0x1d2226, 0.5)); bob.material.side = THREE.DoubleSide; bob.position.y = -0.035; coil.add(bob);
  for (const y of [0, -0.07]) { const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 32), lab.MAT.plastic(0x1d2226, 0.5)); fl.position.y = y; coil.add(fl); }
  const copper = lab.MAT.metal('copper');
  let helix = null;
  function buildCoil() {
    if (helix) coil.remove(helix.mesh);
    const layers = +P.n / 50;
    helix = I.helix({ R: 0.0235 + 0.0011 * layers, wire: 0.001, turns: 30, L: 0.064, rad: 6, seg: 12, material: copper });
    helix.mesh.position.y = -0.003; coil.add(helix.mesh);
  }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 24), lab.MAT.metal('iron')); core.position.y = -0.055; coil.add(core);
  const coreHead = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 24), lab.MAT.metal('iron')); coreHead.position.y = 0.003; coil.add(coreHead);
  coil.position.set(CX, CB, CZ);
  const coreTip = () => CB - (P.core ? 0.11 : 0.072);
  const cterms = [-1, 1].map((s) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 12), lab.MAT.metal('brass'))); t.position.set(s * 0.02, 0.008, 0.018); coil.add(t); return t; });
  // ---------- қыстырғыштар: шыны табақша және тізбек ----------
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.066, 0.012, 48, 1, true), lab.MAT.glass('low')); dish.position.set(CX, Y + 0.006, CZ); dish.userData.shadow = false; lab.add(dish);
  const dishB = new THREE.Mesh(new THREE.CircleGeometry(0.066, 48), lab.MAT.glass('low')); dishB.rotation.x = -Math.PI / 2; dishB.position.set(CX, Y + 0.001, CZ); lab.add(dishB);
  const clipPath = new THREE.CatmullRomCurve3([[-0.012, 0.004], [0.011, 0.004], [0.013, 0], [0.011, -0.004], [-0.009, -0.004], [-0.011, -0.001], [-0.009, 0.0018], [0.008, 0.0018], [0.009, 0], [0.008, -0.0018], [-0.005, -0.0018], [-0.013, 0.002]].map(([x, y]) => new THREE.Vector3(x, y, 0)), true);
  const clipGeo = new THREE.TubeGeometry(clipPath, 64, 0.0005, 6, true); clipGeo.rotateZ(Math.PI / 2);
  const clipM = lab.MAT.metal('chrome');
  const rnd = (i) => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); };
  const clips = Array.from({ length: NCLIP }, (_, i) => {
    const m = new THREE.Mesh(clipGeo, clipM); lab.add(m);
    const ang = rnd(i) * Math.PI * 2, r = 0.05 * Math.sqrt(rnd(i + 50));
    return { m, rest: new THREE.Vector3(CX + Math.cos(ang) * r, Y + 0.0025 + (i % 3) * 0.0012, CZ + Math.sin(ang) * r), restRot: rnd(i + 90) * Math.PI, u: 0 };
  });
  // ---------- тізбек ----------
  const ps = I.powerSupply(); ps.group.position.set(-0.45, Y, -0.1); ps.setU(U); lab.add(ps.group);
  let am = null, amMax = 0;
  function buildAm() {
    const mx = P.I > 0.95 ? 2 : 1; if (mx === amMax) return; amMax = mx;
    const pos = am ? am.group.position.clone() : new THREE.Vector3(-0.2, Y, -0.16);
    if (am) lab.scene.remove(am.group);
    am = I.meter({ kind: 'A', max: mx, minor: mx / 50, labels: mx / 5 }); am.group.position.copy(pos); lab.add(am.group);
  }
  const rh = I.rheostat({ Rmax: RMAX }); rh.group.position.set(-0.12, Y, 0.16); lab.add(rh.group);
  // кілт (рубильник)
  const key = new THREE.Group(); key.position.set(-0.36, Y, 0.16); lab.add(key);
  const kb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.04), lab.MAT.painted(0x2f3a44, 0.6)); kb.position.y = 0.005; key.add(kb);
  const kterms = [-0.03, 0.03].map((x) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 12), lab.MAT.metal('brass'))); t.position.set(x, 0.016, -0.012); key.add(t); return t; });
  const blade = new THREE.Group(); blade.position.set(-0.03, 0.018, 0.004); key.add(blade);
  const bl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.003, 0.008), lab.MAT.metal('copper')); bl.position.x = 0.03; blade.add(bl);
  const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.02, 12), lab.MAT.plastic(0x1d2226)); kn.position.set(0.062, 0.01, 0); blade.add(kn);
  lab.draggable(blade, { normal: new THREE.Vector3(0, 1, 0), onStart() { P.key = !P.key; lab.setP('key', P.key); update(); } });
  const WIRES = Array.from({ length: 5 }, (_, i) => I.wire({ color: i === 4 ? 0x1d1f22 : 0xb71c1c, slack: 1.2 }));
  WIRES.forEach((w) => lab.add(w.group));
  const tp = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.012, 0));
  const front = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0, 0.018));
  lab.draggable(rh.slider, {
    normal: new THREE.Vector3(0, 0, 1),
    onDrag(p) {
      const u = (rh.group.worldToLocal(p.clone()).x + rh.L / 2) / rh.L, Rr = Math.min(1, Math.max(0, u)) * RMAX;
      const Iv = Math.round(Math.min(2, Math.max(0.2, U / (Rr + RCOIL[P.n]))) * 20) / 20;
      if (Iv !== P.I) { P.I = Iv; lab.setP('I', Iv); update(); }
    },
  });

  // ---------- күй ----------
  const cur = () => (P.key ? P.I : 0);
  const calc = () => electromagnet({ N: +P.n, I: cur(), core: P.core });
  const held = () => Math.min(NCLIP, calc().n);
  let tipY = coreTip();
  lab.onFrame((dt) => {
    am.update(cur(), dt);
    blade.rotation.z = P.key ? 0 : 0.9;
    core.visible = coreHead.visible = P.core;
    tipY = coreTip();
    const n = held(), t = performance.now() / 1000;
    clips.forEach((c, i) => {
      const target = i < n ? 1 : 0;
      c.u += Math.sign(target - c.u) * Math.min(Math.abs(target - c.u), dt / (target ? 0.35 : 0.25));
      const chain = new THREE.Vector3(CX + 0.002 * Math.sin(t * 1.3 + i) * (i / 6), tipY - 0.013 - i * 0.0235, CZ);
      const u = c.u, e = target ? 1 - (1 - u) ** 2 : u * u; // түсу — үдемелі, көтерілу — баяулай
      c.m.position.lerpVectors(c.rest, chain, e);
      c.m.rotation.set(Math.PI / 2 * (1 - e), (i % 2 ? Math.PI / 2 : 0) * e + c.restRot * (1 - e), 0);
    });
    const Rr = Math.min(RMAX, Math.max(0, U / Math.max(0.2, P.I) - RCOIL[P.n]));
    rh.set(Rr / RMAX);
    // сымдар: көз(+) → кілт → амперметр(+) ; амперметр(−) → реостат ; реостат жүгірткісі → катушка ; катушка → көз(−)
    const w = [
      [front(ps.terms[1]), tp(kterms[0])], [tp(kterms[1]), tp(am.terms[1])], [tp(am.terms[0]), tp(rh.terms[0])],
      [tp(rh.terms[1]), tp(cterms[0])], [tp(cterms[1]), front(ps.terms[0])],
    ];
    WIRES.forEach((x, i) => x.set(w[i][0], w[i][1], Y));
  });
  const meas = [];
  function theory() {
    [50, 100, 200].forEach((N, k) => { const pts = []; for (let i = 0; i <= 80; i++) { const I0 = (2 * i) / 80; pts.push([I0, Math.min(NCLIP, electromagnet({ N, I: I0, core: P.core }).n)]); } chN.set(k, pts); });
    const pb = []; for (let i = 0; i <= 80; i++) { const I0 = (2 * i) / 80; pb.push([I0, electromagnet({ N: +P.n, I: I0, core: P.core }).B * 1000]); } chB.set(0, pb);
  }
  function update() { buildAm(); chB.set(1, [[cur(), calc().B * 1000]]); }
  function changed(key) {
    if (key === 'rec') { meas.push([cur(), held()]); chN.set(3, meas); return; }
    if (key === 'clr') { meas.length = 0; chN.set(3, []); return; }
    if (key === 'n') buildCoil();
    if (key === 'core' || key === 'n') theory();
    update();
  }
  function read() {
    const c = calc();
    return { Ia: cur(), In: cur() * +P.n, B: c.B * 1000, F: c.F * 1000, clips: held(), Rr: Math.min(RMAX, Math.max(0, U / Math.max(0.2, P.I) - RCOIL[P.n])) };
  }
  lab.view('Қыстырғыштар', { target: new THREE.Vector3(CX, Y + 0.14, CZ), r: 0.5, th: 0.2, ph: 1.4 });
  lab.view('Амперметр', { target: () => am.group.position.clone().add(new THREE.Vector3(0, 0.07, 0)), r: 0.3, th: 0, ph: 1.35 });
  buildCoil(); buildAm(); theory(); update();
  clips.forEach((c, i) => { c.u = i < held() ? 1 : 0; });
}
