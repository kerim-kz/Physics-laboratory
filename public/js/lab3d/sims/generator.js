// Айнымалы ток генераторының моделі: тұрақты магниттің полюстері арасындағы біртекті өрісте N орамды рамка айналады.
// Φ = BS cos ωt, e = −NΦ' = NBSω sin ωt. Рамканың ұштары түйісу сақиналары мен щеткалар арқылы нөлі ортадағы вольтметрге жалғанған (вольтметр идеал).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { generator } from '../physics.js';

export const meta = {
  title: 'Айнымалы ток генераторы',
  view: { target: new THREE.Vector3(0.05, TABLE_Y + 0.14, 0.0), r: 1.0, th: 0.0, ph: 1.2 },
  tip: '«Бастау» — рамка айналады · айналу жиілігін, орам санын, өрісті және рамка ауданын өзгертіп, ЭҚК амплитудасын бақыла',
};
const Y = TABLE_Y, AXY = 0.15, GAP = 0.3, VR = [0.5, 1, 2, 5, 10, 20, 50, 100];

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'nu', label: 'Айналу жиілігі ν', min: 0.1, max: 2, step: 0.05, value: 0.5, unit: 'Гц', digits: 2 },
    { type: 'range', key: 'N', label: 'Орам саны N', min: 10, max: 300, step: 10, value: 100, digits: 0 },
    { type: 'range', key: 'B', label: 'Магнит индукциясы B', min: 0.05, max: 0.5, step: 0.05, value: 0.2, unit: 'Тл', digits: 2 },
    { type: 'range', key: 'S', label: 'Рамка ауданы S', min: 50, max: 400, step: 10, value: 200, unit: 'см²', digits: 0 },
  ], changed);
  lab.readouts([
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 2 },
    { key: 'ang', label: 'Рамканың бұрылу бұрышы ωt', unit: '°', digits: 0 },
    { key: 'phi', label: 'Бір орамның ағыны Φ = BS cos ωt', unit: 'мВб', digits: 2 },
    { key: 'e', label: 'ЭҚК лездік мәні e', unit: 'В', digits: 3 },
    { key: 'em', label: 'Амплитудасы E_m = NBSω', unit: 'В', digits: 3 },
    { key: 'ed', label: 'Әсерлік мәні E_m/√2', unit: 'В', digits: 3 },
    { key: 'T', label: 'Период T = 1/ν', unit: 'с', digits: 2 },
  ], read);
  lab.charts();
  const chE = lab.chart({ title: 'ЭҚК e(t) және ағын Φ(t)', x: { label: 't, с', window: 6 }, y: { label: 'e, В', sym: true, minSpan: 1 }, series: [{ name: 'e(t)', color: '#d4531a' }, { name: 'Φ(t) (масштабы e-мен теңестірілген)', color: '#1f6feb', dash: [4, 3], width: 1.3 }] });
  const chA = lab.chart({ title: 'Амплитуданың жиілікке тәуелділігі E_m(ν)', x: { label: 'ν, Гц', min: 0, max: 2 }, y: { label: 'E_m, В', min: 0 }, series: [{ name: 'E_m = 2πνNBS', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Қазір', color: '#111', dots: true }] });
  lab.note('Рамка жазықтығы өріс сызықтарына перпендикуляр болғанда ағын ең үлкен, бірақ ЭҚК нөлге тең (бейтарап жазықтық). Рамка өріс бойымен тұрғанда ағын нөл, ал ЭҚК ең үлкен. Жиілікті екі есе арттырсаң, амплитуда да екі есе артады.');

  // ---------- магнит (полюс ұштықтары) ----------
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.24), lab.MAT.wood({ tone: [170, 128, 84] })); base.position.set(0, Y + 0.01, 0); lab.add(base);
  const poleTex = (L, col) => lab.MAT.drawTexture(128, 128, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '700 80px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(L, w / 2, h / 2 + 5); }).tex;
  for (const [s, L, col] of [[-1, 'N', '#c62828'], [1, 'S', '#1e5fb4']]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.16), new THREE.MeshStandardMaterial({ map: poleTex(L, col), roughness: 0.45, metalness: 0.2 }));
    m.position.set(s * (GAP / 2 + 0.035), Y + 0.02 + 0.12, 0); lab.add(m);
  }
  // өріс сызықтары (N-нен S-ке)
  const fl = new THREE.Group(); lab.add(fl);
  const flM = new THREE.MeshBasicMaterial({ color: 0x5f7fb5, transparent: true, opacity: 0.35, depthWrite: false });
  for (const y of [0.06, 0.12, 0.18, 0.24]) for (const z of [-0.05, 0, 0.05]) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, GAP, 6), flM); l.rotation.z = Math.PI / 2; l.position.set(0, Y + 0.02 + y, z); l.userData.shadow = false; fl.add(l);
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.003, 0.01, 8), flM); h.rotation.z = -Math.PI / 2; h.position.set(0.02, Y + 0.02 + y, z); h.userData.shadow = false; fl.add(h);
  }
  // ---------- айналатын рамка (тік осьті) ----------
  const rotor = new THREE.Group(); rotor.position.set(0, Y + 0.02, 0); lab.add(rotor);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.3, 16), lab.MAT.metal('steel')); shaft.position.y = 0.15; rotor.add(shaft);
  let frame = null;
  function buildFrame() {
    if (frame) rotor.remove(frame);
    frame = new THREE.Group();
    const s = Math.sqrt(P.S) / 100, th = 0.002 + 0.006 * Math.sqrt(P.N / 300), cu = lab.MAT.metal('copper');
    // рамка жазықтығы бастапқыда өріске перпендикуляр (y-z жазықтығы)
    const side = (w, h, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(th, h, w), cu); b.position.set(0, y, z); frame.add(b); };
    const yc = AXY;
    side(s, th, yc + s / 2, 0); side(s, th, yc - s / 2, 0); side(th, s, yc, -s / 2); side(th, s, yc, s / 2);
    const lbl = lab.MAT.drawTexture(256, 64, (c, w, h) => { c.fillStyle = '#f3efe2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1a14'; c.font = '700 36px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`N = ${P.N}`, w / 2, h / 2 + 2); });
    const lm = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.0125), new THREE.MeshBasicMaterial({ map: lbl.tex, side: THREE.DoubleSide })); lm.rotation.y = Math.PI / 2; lm.position.set(th / 2 + 0.001, yc + s / 2 - 0.012, 0); frame.add(lm);
    // рамка жазықтығының нормалі (бағыттауыш нұсқама)
    const nrm = I.arrow({ color: 0x2e9e4f, radius: 0.002 }); nrm.set(new THREE.Vector3(0, yc, 0), new THREE.Vector3(1, 0, 0), 0.06); frame.add(nrm.group);
    rotor.add(frame);
  }
  // түйісу сақиналары және щеткалар
  const rings = [0.035, 0.05].map((y) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 24), lab.MAT.metal('brass')); r.position.y = y; rotor.add(r); return r; });
  const brushes = [0.035, 0.05].map((y, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.006, 0.008), lab.MAT.plastic(0x2b2b2b)); b.position.set(0.022, Y + 0.02 + y, 0); lab.add(b); return b; });
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.06, 0.02), lab.MAT.plastic(0x1d2226)); post.position.set(0.037, Y + 0.05, 0); lab.add(post);
  const bterms = [-0.03, 0.03].map((z) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 12), lab.MAT.metal('brass'))); t.position.set(0.06, Y + 0.026, z + 0.08); lab.add(t); return t; });
  // тұтқа (айналдыруға арналған шкив)
  const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 32), lab.MAT.painted(0x37474f)); pulley.position.y = 0.3; rotor.add(pulley);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.03, 12), lab.MAT.plastic(0xc62828)); handle.position.set(0.022, 0.318, 0); rotor.add(handle);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.24), lab.MAT.painted(0x2f3a44)); topBar.position.set(0, Y + 0.02 + 0.285, 0); lab.add(topBar);
  for (const z of [-0.11, 0.11]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.285, 0.012), lab.MAT.painted(0x2f3a44)); c.position.set(0, Y + 0.02 + 0.1425, z); lab.add(c); }

  // ---------- вольтметр (нөлі ортада) ----------
  let V = null, vr = 0;
  function mkV(max) { if (V) lab.scene.remove(V.group); V = I.meter({ kind: 'V', min: -max, max, minor: max / 10, labels: max / 2 }); V.group.position.set(0.36, Y, 0.14); V.group.rotation.y = -0.35; lab.add(V.group); vr = max; }
  const W = [0xb71c1c, 0x1d1f22].map((c) => { const w = I.wire({ color: c, slack: 1.2 }); lab.add(w.group); return w; });
  const bw = [0, 1].map(() => { const w = I.wire({ color: 0x8a5a2b, slack: 1.05, radius: 0.0009 }); lab.add(w.group); return w; });
  const tp = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.008, 0));

  // ---------- күй ----------
  const S = { t: 0 };
  const calc = () => generator({ N: P.N, B: P.B, S: P.S * 1e-4, nu: P.nu, t: S.t });
  lab.onStep((dt) => {
    const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
    for (let i = 0; i < n; i++) { S.t += h; }
    const c = calc(); chE.push(0, S.t, c.e); chE.push(1, S.t, (c.phi / (P.B * P.S * 1e-4)) * c.Em);
  });
  lab.onFrame((dt) => {
    const c = calc(); rotor.rotation.y = -c.w * S.t; V.update(c.e, dt);
    W[0].set(tp(bterms[0]), tp(V.terms[1]), Y); W[1].set(tp(bterms[1]), tp(V.terms[0]), Y);
    brushes.forEach((b, i) => bw[i].set(b.position.clone().add(new THREE.Vector3(0.01, 0, 0)), tp(bterms[i]), Y));
  });
  function changed(key) {
    if (key === 'N' || key === 'S') buildFrame();
    const c = generator({ N: P.N, B: P.B, S: P.S * 1e-4, nu: P.nu, t: 0 }), need = VR.find((m) => m >= c.Em * 1.05) || VR[VR.length - 1];
    if (need !== vr) mkV(need);
    const a = []; for (let nu = 0; nu <= 2; nu += 0.05) a.push([nu, 2 * Math.PI * nu * P.N * P.B * P.S * 1e-4]); chA.set(0, a); chA.set(1, [[P.nu, c.Em]]);
  }
  function read() {
    const c = calc();
    return { t: S.t, ang: (((c.w * S.t) * 180) / Math.PI) % 360, phi: c.phi * 1000, e: c.e, em: c.Em, ed: c.Eeff, T: c.T };
  }
  lab.onReset(() => { S.t = 0; chE.clear(); });
  lab.view('Рамка', { target: new THREE.Vector3(0, Y + 0.17, 0), r: 0.55, th: 0.5, ph: 1.2 });
  lab.view('Вольтметр', { target: () => V.group.position.clone().add(new THREE.Vector3(0, 0.06, 0)), r: 0.35, th: -0.35, ph: 1.35 });
  buildFrame(); changed(); lab.play();
}
