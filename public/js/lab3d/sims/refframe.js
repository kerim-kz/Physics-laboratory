// Санақ жүйесі және траектория: дөңгелектің шетіндегі нүктенің (ниппельдің) траекториясы жолға қатысты — циклоида,
// көлікке қатысты — шеңбер (physics.js: rimPoint). Көлік моделі 1:6 масштабта (дөңгелек радиусы 30 см → 5 см), қозғалыс 4 есе баяулатылған.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { rimPoint } from '../physics.js';

const Y = TABLE_Y + 0.004, RW = 0.05, SC = 6, SLOW = 4, XL = -0.72, XR = 0.72, NT = 3000;
export const meta = {
  title: 'Санақ жүйесі: дөңгелек ниппелінің траекториясы',
  view: { target: new THREE.Vector3(0, Y + 0.06, 0), r: 1.0, th: 0, ph: 1.42 },
  tip: 'Санақ денесін ауыстыр: бір нүктенің траекториясы жолға қатысты — циклоида, көлікке қатысты — шеңбер · қозғалыс 4 есе баяулатылған, модель 1:6',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'frame', label: 'Санақ денесі', value: 'ground', options: [['ground', 'Жол (Жер)'], ['car', 'Көлік']] },
    { type: 'range', key: 'v', label: 'Көліктің жылдамдығы', min: 5, max: 30, step: 1, value: 12, unit: 'км/сағ', digits: 0 },
    { type: 'check', key: 'trace', label: 'Траекторияны сызу', value: true },
  ], (k) => { if (k === 'frame') { S.s0 = S.s; clearTrail(); } if (k === 'trace') line.visible = P.trace; });
  const S = { s: 0, s0: 0, t: 0 };
  const vR = () => P.v / 3.6, pt = () => rimPoint(S.s * SC, RW * SC, vR(), P.frame);
  lab.readouts([
    { key: 'vc', label: 'Көліктің жолға қатысты жылдамдығы', unit: 'м/с', digits: 2 },
    { key: 'vp', label: 'Ниппельдің жылдамдығы (таңдалған жүйеде)', unit: 'м/с', digits: 2 },
    { key: 'tr', label: 'Ниппельдің траекториясы' },
    { key: 'T', label: 'Дөңгелектің айналу периоды T = 2πR/v (нақты)', unit: 'с', digits: 3 },
  ], () => ({ vc: P.frame === 'ground' ? vR() : 0, vp: pt().speed, tr: P.frame === 'ground' ? 'циклоида (доғалар тізбегі)' : 'шеңбер', T: (2 * Math.PI * RW * SC) / vR() }));
  lab.charts();
  const chT = lab.chart({ title: 'Ниппельдің траекториясы (нақты өлшеммен)', x: { label: 'x, м', min: 0, minSpan: 4 }, y: { label: 'y, м', min: -0.35, max: 0.65 }, series: [{ name: 'траектория', color: '#d2382b', width: 2 }] });
  const chV = lab.chart({ title: 'Ниппель жылдамдығының модулі', x: { label: 't, с (нақты)', min: 0, minSpan: 3 }, y: { label: 'v, м/с', min: 0, minSpan: 5 }, series: [{ name: 'жолға қатысты', color: '#d2382b', width: 2 }, { name: 'көлікке қатысты', color: '#1f5fd1', width: 2 }] });
  lab.note('Траектория — дененің қозғалыс кезінде сызатын сызығы — санақ жүйесіне тәуелді. Көліктегі жолаушыға ниппель дөңгелек осінің айналасында шеңбер бойымен қозғалады (жылдамдығы v тұрақты). Жолдың шетінде тұрған бақылаушыға ниппель циклоида сызады: ол жерге тиген сәтте лезде тоқтайды (v = 0), ал ең жоғарғы нүктеде жылдамдығы 2v — көліктен екі есе жылдам! Бұл жылдамдықтарды қосу ережесінен шығады: v⃗_жол = v⃗_көлік + v⃗_салыстырмалы. Сондықтан велосипед дөңгелегінің жоғарғы спицалары бұлдырап, төменгілері анық көрінеді.');

  // ---------- жол ----------
  const road = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.004, 0.22), new THREE.MeshStandardMaterial({ color: 0x3b3f44, roughness: 0.95 })); road.position.set(0, TABLE_Y + 0.002, 0); lab.add(road);
  const ND = 20, dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 0.001, 0.006), new THREE.MeshBasicMaterial({ color: 0xf2f2f2 }), ND); dashes.frustumCulled = false; lab.add(dashes);
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 8), lab.MAT.painted(0xf2f2f2, 0.5), 9); posts.frustumCulled = false; lab.add(posts);
  const observer = new THREE.Group(); lab.add(observer);
  const obBody = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.08, 16), lab.MAT.painted(0x2b8a3e, 0.5)); obBody.position.y = 0.04; observer.add(obBody);
  const obHead = new THREE.Mesh(new THREE.SphereGeometry(0.011, 16, 12), lab.MAT.painted(0xf1c8a4, 0.6)); obHead.position.y = 0.093; observer.add(obHead);
  const obT = lab.tag(observer, 'Жолдағы бақылаушы', new THREE.Vector3(0, 0.13, 0));
  // ---------- көлік (1:6) ----------
  const car = new THREE.Group(); lab.add(car);
  const paint = lab.MAT.painted(0xd2382b, 0.35);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.13), paint); body.position.y = RW + 0.03; car.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.045, 0.12), new THREE.MeshPhysicalMaterial({ color: 0x9ec5e6, transparent: true, opacity: 0.55, roughness: 0.05 })); cab.position.set(-0.02, RW + 0.078, 0); car.add(cab);
  const pass = new THREE.Mesh(new THREE.SphereGeometry(0.012, 14, 10), lab.MAT.painted(0xf1c8a4, 0.6)); pass.position.set(0, RW + 0.075, 0.02); car.add(pass);
  lab.tag(pass, 'Жолаушы', new THREE.Vector3(0, 0.06, 0));
  const mkWheel = (x, z) => {
    const w = new THREE.Group(); w.position.set(x, RW, z); car.add(w);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(RW - 0.008, 0.009, 14, 40), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 })); w.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(RW - 0.016, RW - 0.016, 0.012, 32), lab.MAT.metal('chrome')); rim.rotation.x = Math.PI / 2; w.add(rim);
    for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.006, RW - 0.018, 0.004), lab.MAT.painted(0x3a4249, 0.4)); sp.position.y = (RW - 0.018) / 2; const a = new THREE.Group(); a.rotation.z = (k * 2 * Math.PI) / 5; a.position.z = z > 0 ? 0.007 : -0.007; a.add(sp); w.add(a); }
    return w;
  };
  const wheels = [mkWheel(-0.09, 0.07), mkWheel(0.09, 0.07), mkWheel(-0.09, -0.07), mkWheel(0.09, -0.07)];
  const nip = new THREE.Mesh(new THREE.SphereGeometry(0.006, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffd400, emissive: 0xffb000, emissiveIntensity: 0.8 })); nip.position.set(0, -(RW - 0.012), 0.012); wheels[1].add(nip);
  lab.tag(nip, 'Ниппель', new THREE.Vector3(0, 0, 0.02));
  const vArr = I.arrow({ color: 0x1f5fd1, radius: 0.0025 }); lab.add(vArr.group); const vT = lab.tag(vArr.group, '', new THREE.Vector3());
  // ---------- із ----------
  const buf = new Float32Array(NT * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(buf, 3)); geo.setDrawRange(0, 0);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xffd400 })); line.frustumCulled = false; lab.add(line);
  let n = 0; const tr = [], vg = [], vc = [];
  function clearTrail() { n = 0; geo.setDrawRange(0, 0); tr.length = 0; }
  const wp = new THREE.Vector3();
  lab.onStep((dt) => {
    const vm = vR() / SC / SLOW; S.s += vm * dt; S.t += dt;
    let cx;
    if (P.frame === 'ground') { cx = XL + ((S.s - S.s0) % (XR - XL)); if (cx < (line.userData.cx ?? -Infinity)) clearTrail(); line.userData.cx = cx; }
    else cx = 0;
    car.position.set(cx, Y, 0);
    const ang = -S.s / RW; wheels.forEach((w) => (w.rotation.z = ang));
    // жол мен бағаналар: көлік жүйесінде артқа жылжиды
    const off = P.frame === 'car' ? -(S.s % 0.08) : 0;
    for (let i = 0; i < ND; i++) { const m = new THREE.Matrix4().makeTranslation(-0.8 + i * 0.08 + off + 0.04, TABLE_Y + 0.0045, 0); dashes.setMatrixAt(i, m); } dashes.instanceMatrix.needsUpdate = true;
    const poff = P.frame === 'car' ? -(S.s % 0.2) : 0; for (let i = 0; i < 9; i++) { let x = -0.8 + i * 0.2 + poff; posts.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x + 0.1, TABLE_Y + 0.025, -0.13)); } posts.instanceMatrix.needsUpdate = true;
    const obX = P.frame === 'car' ? 0.5 - ((S.s - S.s0) % 1.6) : 0.5; observer.position.set(obX < -0.8 ? obX + 1.6 : obX, TABLE_Y, -0.17); observer.visible = true;
    car.updateMatrixWorld(true); nip.getWorldPosition(wp);
    if (P.trace && n < NT) { buf.set([wp.x, wp.y, wp.z + 0.002], 3 * n); n++; geo.setDrawRange(0, n); geo.attributes.position.needsUpdate = true; }
    if (P.frame === 'car' && n >= NT) clearTrail();
    // жылдамдық векторы (модельде)
    const p = pt(), dir = new THREE.Vector3(p.vx, p.vy, 0); const L = 0.03 + (0.09 * p.speed) / Math.max(1, 2 * vR());
    if (p.speed > 1e-3) { vArr.group.visible = true; vArr.set(wp.clone().add(new THREE.Vector3(0, 0, 0.012)), dir.normalize(), L); } else vArr.group.visible = false;
    vT.offset.copy(wp).add(new THREE.Vector3(0, 0.03, 0.03)); vT.set(`v = ${fmt(p.speed, 1)} м/с`);
    // графиктер (нақты уақыт)
    const tReal = (S.t / SLOW), pr = rimPoint(S.s * SC, RW * SC, vR(), P.frame);
    if (tr.length === 0 || tReal - (tr.lastT ?? 0) > 0.01) { tr.push([P.frame === 'ground' ? pr.x - (S.s0 * SC) : pr.x, pr.y]); tr.lastT = tReal; if (tr.length > 2500) tr.shift(); chT.set(0, tr); }
    const g = rimPoint(S.s * SC, RW * SC, vR(), 'ground').speed; vg.push([tReal, g]); vc.push([tReal, vR()]); if (vg.length > 600) { vg.shift(); vc.shift(); } chV.set(0, vg); chV.set(1, vc);
  });
  lab.view('Дөңгелек (жақыннан)', { target: () => car.position.clone().add(new THREE.Vector3(0.09, RW, 0.07)), r: 0.35, th: 0, ph: 1.45 });
  lab.play();
}
