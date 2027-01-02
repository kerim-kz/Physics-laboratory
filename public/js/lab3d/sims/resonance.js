// Еріксіз тербелістер және резонанс: ауа жастықшалы жолдағы арба серіппе арқылы эксцентрлі қозғалтқышқа жалғанған.
// Серіппенің сол ұшы A₀ = 2 см амплитудамен ν жиілікпен тербеледі: x'' + 2βx' + ω₀²x = ω₀²A₀ cos ωt (physics.js: forcedAmp).
// Өшу магниттік тежегішпен (құйынды токтар) реттеледі. Жолдың шеттеріндегі серпімді тірегіштер |x| ≤ 45 см.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { forcedAmp } from '../physics.js';

const Y = TABLE_Y, TY = Y + 0.06, A0 = 0.02, XD = -0.62, X0 = 0.02, LIM = 0.45;
export const meta = {
  title: 'Еріксіз тербелістер және резонанс',
  view: { target: new THREE.Vector3(-0.08, TY, 0), r: 1.3, th: 0.1, ph: 0.95 },
  tip: 'Мәжбүрлеуші жиілікті жүктің меншікті жиілігіне жақындат · амплитуда орныққанша күт (бірнеше өшу уақыты 1/β)',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'f', label: 'Мәжбүрлеуші күштің жиілігі ν', min: 0.1, max: 2, step: 0.02, value: 0.5, unit: 'Гц', digits: 2 },
    { type: 'range', key: 'm', label: 'Арбаның массасы m', min: 0.2, max: 2, step: 0.1, value: 1, unit: 'кг', digits: 1 },
    { type: 'range', key: 'k', label: 'Серіппе қатаңдығы k', min: 5, max: 60, step: 1, value: 20, unit: 'Н/м', digits: 0 },
    { type: 'range', key: 'b', label: 'Өшу коэффициенті β (магниттік тежегіш)', min: 0.05, max: 2, step: 0.05, value: 0.2, unit: '1/с', digits: 2 },
  ], (k) => { S.max = 0; S.win = 0; if (k !== 'f') curve(); marks(); });
  const S = { x: 0, v: 0, t: 0, ph: 0, max: 0, win: 0, Am: null, hit: 0 };
  const f0 = () => Math.sqrt(P.k / P.m) / (2 * Math.PI);
  lab.readouts([
    { key: 'f0', label: 'Меншікті жиілік ν₀ = √(k/m)/2π', unit: 'Гц', digits: 3 },
    { key: 'f', label: 'Мәжбүрлеуші жиілік ν', unit: 'Гц', digits: 2 },
    { key: 'A', label: 'Орныққан амплитуда (теория)', unit: 'см', digits: 1 },
    { key: 'Am', label: 'Өлшенген амплитуда', unit: 'см', digits: 1 },
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 1 },
  ], () => ({ f0: f0(), f: P.f, A: forcedAmp(A0, P.k, P.m, P.b, P.f) * 100, Am: S.Am == null ? null : S.Am * 100, t: S.t }));
  lab.charts();
  const chX = lab.chart({ title: 'Арбаның ығысуы x(t) және серіппе ұшының қозғалысы', x: { label: 't, с', min: 0, minSpan: 10 }, y: { label: 'x, см', sym: true, minSpan: 6 }, series: [{ name: 'арба x(t)', color: '#1f5fd1', width: 2 }, { name: 'қозғалтқыш A₀cos ωt', color: '#e0761b', width: 1.5 }] });
  const chA = lab.chart({ title: 'Резонанстық қисық A(ν)', x: { label: 'ν, Гц', min: 0.1, max: 2 }, y: { label: 'A, см', min: 0, minSpan: 10 }, series: [{ name: 'теория', color: '#8a94a0', width: 2 }, { name: 'өлшенген', color: '#d2382b', width: 0, dots: true }, { name: 'ν₀', color: '#2b8a3e', width: 1, dash: [4, 4] }] });
  lab.note('Сыртқы периодты күштің әсерінен жүйе мәжбүрлеуші күштің жиілігімен тербеледі. Орныққан тербелістің амплитудасы жиілікке тәуелді: мәжбүрлеуші жиілік жүйенің меншікті жиілігіне ν₀ = √(k/m)/2π жақындағанда амплитуда күрт өседі — бұл резонанс. Резонанстағы амплитуда өшу коэффициентіне кері пропорционал: A_max ≈ A₀ω₀/(2β). Өшу аз болса, резонанстық қисық биік әрі жіңішке. Басында тербелістер «соғу» түрінде болады — меншікті тербелістер өшкенше (шамамен 3/β уақыт) күту керек. Резонансты көпірлер мен ғимараттарды жобалағанда ескереді, ал радиоқабылдағыш, музыкалық аспаптар оны пайдаланады.');

  // ---------- ауа жастықшалы жол ----------
  const rail = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.03, 0.05), lab.MAT.metal('aluminum')); rail.position.set(-0.02, Y + 0.035, 0); lab.add(rail);
  for (const x of [-0.58, 0.54]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.1), lab.MAT.painted(0x3a4249, 0.5)); leg.position.set(x, Y + 0.01, 0); lab.add(leg); }
  const holes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.001, 6), new THREE.MeshBasicMaterial({ color: 0x222222 }), 120); let hi = 0;
  for (let i = 0; i < 60; i++) for (const z of [-0.012, 0.012]) { holes.setMatrixAt(hi++, new THREE.Matrix4().makeTranslation(-0.6 + i * 0.02, Y + 0.0505, z)); } lab.add(holes);
  const blower = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 24), lab.MAT.painted(0x2c5aa0, 0.5)); blower.position.set(0.5, Y + 0.04, -0.12); lab.add(blower);
  lab.tag(blower, 'Ауа үрлегіш', new THREE.Vector3(0, 0.06, 0));
  const rul = I.ruler({ length: 1.0, width: 0.03, vertical: false }); rul.group.position.set(X0 - 0.5, Y + 0.051, 0.045); lab.add(rul.group);
  for (const x of [X0 - LIM - 0.045, X0 + LIM + 0.045]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.04, 0.05), lab.MAT.rubber()); b.position.set(x, TY + 0.005, 0); lab.add(b); }
  // ---------- қозғалтқыш және эксцентрик ----------
  const mot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), lab.MAT.painted(0x5b6670, 0.5)); mot.position.set(XD - 0.02, Y + 0.04, -0.08); lab.add(mot);
  const wheel = new THREE.Group(); wheel.position.set(XD - 0.02, TY + 0.03, -0.035); lab.add(wheel);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 32), lab.MAT.metal('brass')); disc.rotation.x = Math.PI / 2; wheel.add(disc);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.02, 12), lab.MAT.metal('steel')); pin.rotation.x = Math.PI / 2; pin.position.set(A0, 0, 0.01); wheel.add(pin);
  const slider = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.04), lab.MAT.painted(0xe0761b, 0.5)); lab.add(slider);
  const rod = new THREE.Mesh(new THREE.BoxGeometry(1, 0.004, 0.004), lab.MAT.metal('steel')); lab.add(rod);
  lab.tag(mot, 'Қозғалтқыш (эксцентрик, A₀ = 2 см)', new THREE.Vector3(0, 0.12, 0));
  const fT = lab.tag(wheel, '', new THREE.Vector3(0, 0.06, 0));
  // ---------- арба, серіппе, тежегіш ----------
  const glider = new THREE.Group(); lab.add(glider);
  const gb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.07), lab.MAT.painted(0x1f5fd1, 0.4)); gb.position.y = 0.0; glider.add(gb);
  const wts = new THREE.Group(); glider.add(wts);
  const mT = lab.tag(glider, '', new THREE.Vector3(0, 0.07, 0));
  const spring = I.helix({ R: 0.009, wire: 0.001, turns: 22, L: 0.3 }); spring.mesh.material = lab.MAT.metal('steel'); spring.mesh.rotation.z = Math.PI / 2; lab.add(spring.mesh);
  const brake = new THREE.Group(); lab.add(brake);
  for (const z of [-0.055, 0.055]) { const mg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.01), lab.MAT.painted(z < 0 ? 0xc0392b : 0x2c5aa0, 0.5)); mg.position.set(0, 0, z); brake.add(mg); }
  const brT = lab.tag(brake, '', new THREE.Vector3(0, 0.04, 0.06));
  function marks() {
    while (wts.children.length) wts.remove(wts.children[0]);
    const n = Math.round(P.m / 0.2) - 1; for (let i = 0; i < n; i++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 20), lab.MAT.metal('brass')); w.position.set(-0.03 + (i % 5) * 0.015, 0.024 + Math.floor(i / 5) * 0.009, 0); wts.add(w); }
    mT.set(`m = ${fmt(P.m, 1)} кг`); fT.set(`ν = ${fmt(P.f, 2)} Гц`);
    brake.position.set(X0, Y + 0.035, 0); brake.children.forEach((c) => (c.position.z = Math.sign(c.position.z) * (0.032 + 0.04 * (1 - Math.min(1, P.b / 2)))));
    brT.set(`Магниттік тежегіш, β = ${fmt(P.b, 2)} 1/с`);
    chA.set(2, [[f0(), 0], [f0(), 100]]);
  }
  const meas = [];
  function curve() { const a = []; for (let f = 0.1; f <= 2.0001; f += 0.01) a.push([f, forcedAmp(A0, P.k, P.m, P.b, f) * 100]); chA.set(0, a); meas.length = 0; chA.set(1, []); }
  const hx = [], hd = []; let cAcc = 0;
  function place() {
    const d = A0 * Math.cos(S.ph); wheel.rotation.z = S.ph;
    const sx = XD + 0.06 + d; slider.position.set(sx, TY, 0);
    const px = XD - 0.02 + A0 * Math.cos(S.ph), py = TY + 0.03 + A0 * Math.sin(S.ph); const a = new THREE.Vector3(px, py, -0.02), b = new THREE.Vector3(sx, TY, 0); rod.position.copy(a).add(b).multiplyScalar(0.5); rod.scale.x = a.distanceTo(b); rod.lookAt(b); rod.rotateY(Math.PI / 2);
    const gx = X0 + S.x; glider.position.set(gx, TY, 0);
    spring.mesh.position.set(sx + 0.015, TY, 0); spring.set(Math.max(0.02, gx - 0.05 - (sx + 0.015)));
  }
  lab.onStep((dt) => {
    const n = 20, h = dt / n, w0s = P.k / P.m;
    for (let i = 0; i < n; i++) {
      S.ph += 2 * Math.PI * P.f * h; S.t += h;
      const a = -2 * P.b * S.v - w0s * (S.x - A0 * Math.cos(S.ph)); S.v += a * h; S.x += S.v * h;
      if (Math.abs(S.x) > LIM) { S.x = Math.sign(S.x) * LIM; S.v = -0.8 * S.v; S.hit = S.t; }
    }
    S.max = Math.max(S.max, Math.abs(S.x)); S.win += dt;
    if (S.win > Math.max(2, 2 / P.f)) { S.Am = S.max; S.max = 0; S.win = 0; meas.push([P.f, S.Am * 100]); if (meas.length > 200) meas.shift(); chA.set(1, meas); }
    place();
    cAcc += dt; if (cAcc > 0.03) { cAcc = 0; hx.push([S.t, S.x * 100]); hd.push([S.t, A0 * Math.cos(S.ph) * 100]); if (hx.length > 700) { hx.shift(); hd.shift(); } chX.set(0, hx); chX.set(1, hd); }
  });
  lab.view('Қозғалтқыш', { target: new THREE.Vector3(XD, TY, 0), r: 0.4, th: 0.3, ph: 1.2 });
  curve(); marks(); place(); lab.play();
}
