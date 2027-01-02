// Жартылай өткізгіш диод: p–n ауысуы. Тура қосылуда негізгі тасымалдаушылар (саңылаулар мен электрондар) ауысу арқылы өтеді, ток үлкен;
// кері қосылуда жабу қабаты кеңейіп, ток өте аз. ВАС: I = Iₛ(e^(U/(nV_T)) − 1), Iₛ = 1 нА, nV_T = 0,05 В (2D нұсқамен бірдей модель).
// Үстелде: реттелетін ток көзі (полярлығы ауыстырылады), диод, миллиамперметр (мультиметр) және p–n кристалдың үлкейтілген моделі.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { diodeI, depletionW } from '../physics.js';

export const meta = {
  title: 'Жартылай өткізгіш диод: p–n ауысуы',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.1, 0), r: 0.78, th: 0.1, ph: 1.2 },
  tip: 'Кернеуді теріс мәннен оңға қарай өзгерт · жабу қабатының ені мен тізбектегі ток қалай өзгереді?',
};
const Y = TABLE_Y, CX = 0, CY = Y + 0.2, CW = 0.36, CH = 0.12, CD = 0.06;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'U', label: 'Диодқа берілген кернеу U', min: -5, max: 0.85, step: 0.05, value: 0.7, unit: 'В', digits: 2 },
  ], () => {});
  const I0 = () => diodeI(P.U);
  lab.readouts([
    { key: 'I', label: 'Ток I', unit: 'мА', digits: 3 },
    { key: 'mode', label: 'Қосылу' },
    { key: 'w', label: 'Жабу қабатының ені (салыстырмалы)', digits: 2 },
  ], () => ({ I: I0() * 1000, mode: P.U > 0.05 ? 'тура (өткізу бағыты)' : P.U < -0.05 ? 'кері (жабу бағыты)' : 'кернеусіз', w: depletionW(P.U) / depletionW(0) }));
  lab.charts();
  const ch = lab.chart({ title: 'Диодтың вольт-амперлік сипаттамасы', x: { label: 'U, В', min: -5, max: 1 }, y: { label: 'I, мА', min: -2, max: 26 }, series: [{ name: 'I(U)', color: '#d2382b', width: 2.5 }, { name: 'Қазіргі күй', color: '#1f6feb', dots: true, width: 0 }] });
  const pts = []; for (let u = -5; u <= 0.85001; u += 0.01) pts.push([u, diodeI(u) * 1000]); ch.set(0, pts);
  lab.note('p-жартылай өткізгіште негізгі тасымалдаушылар — саңылаулар (қызыл сақиналар), n-жартылай өткізгіште — электрондар (көк шарлар). Шекарада олар бір-бірімен рекомбинацияланып, қозғалмайтын иондардан тұратын жабу қабаты түзіледі. Тура қосылуда (p → «+») жабу қабаты жұқарады да, тасымалдаушылар ауысу арқылы өтеді — ток кернеуге экспоненциал тәуелді өседі. Кері қосылуда жабу қабаты кеңейеді, ток шамамен нөлге тең (кері ток Iₛ ≈ 1 нА).');

  // ---------- p–n кристалының моделі ----------
  const cr = new THREE.Group(); cr.position.set(CX, CY, -0.06); lab.add(cr);
  const pM = new THREE.MeshPhysicalMaterial({ color: 0xffd7cf, transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false }), nM = new THREE.MeshPhysicalMaterial({ color: 0xcfe0ff, transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false });
  const pB = new THREE.Mesh(new THREE.BoxGeometry(CW / 2, CH, CD), pM); pB.position.x = -CW / 4; pB.userData.shadow = false; cr.add(pB);
  const nB = new THREE.Mesh(new THREE.BoxGeometry(CW / 2, CH, CD), nM); nB.position.x = CW / 4; nB.userData.shadow = false; cr.add(nB);
  const dep = new THREE.Mesh(new THREE.BoxGeometry(1, CH + 0.002, CD + 0.002), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.18, depthWrite: false })); cr.add(dep);
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.008, CH + 0.01, CD + 0.01), lab.MAT.metal('aluminum')); c.position.x = (s * (CW + 0.008)) / 2; cr.add(c); }
  const stnd = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, CY - Y - CH / 2, 12), lab.MAT.metal('chrome')); stnd.position.set(CX, (Y + CY - CH / 2) / 2, -0.06); lab.add(stnd);
  const sb = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.012, 32), lab.MAT.painted(0x2b3138, 0.6)); sb.position.set(CX, Y + 0.006, -0.06); lab.add(sb);
  lab.tag(pB, 'p-аймақ (саңылаулар)', new THREE.Vector3(0, CH / 2 + 0.02, 0)); lab.tag(nB, 'n-аймақ (электрондар)', new THREE.Vector3(0, CH / 2 + 0.02, 0));
  const depTag = lab.tag(dep, 'Жабу қабаты', new THREE.Vector3(0, -CH / 2 - 0.02, CD / 2));
  const NH = 46, dummy = new THREE.Object3D();
  const holes = new THREE.InstancedMesh(new THREE.TorusGeometry(0.0045, 0.0012, 6, 16), new THREE.MeshStandardMaterial({ color: 0xd2382b, emissive: 0x6a1010, roughness: 0.5 }), NH); holes.frustumCulled = false; cr.add(holes);
  const elec = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0042, 12, 8), new THREE.MeshStandardMaterial({ color: 0x1f5fd1, emissive: 0x0a2a6a, roughness: 0.4 }), NH); elec.frustumCulled = false; cr.add(elec);
  const ions = new THREE.InstancedMesh(new THREE.BoxGeometry(0.004, 0.004, 0.004), new THREE.MeshStandardMaterial({ color: 0x8a94a0 }), 120); ions.frustumCulled = false; cr.add(ions);
  let s = 3; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const H = Array.from({ length: NH }, () => ({ x: rnd() * 0.5, y: rnd(), z: rnd() })), E = Array.from({ length: NH }, () => ({ x: 0.5 + rnd() * 0.5, y: rnd(), z: rnd() }));
  // ---------- тізбек ----------
  const psu = I.powerSupply(); psu.group.position.set(-0.22, Y, 0.1); psu.group.rotation.y = 0.45; lab.add(psu.group);
  const mm = I.multimeter({ unit: 'мА' }); mm.group.position.set(0.25, Y, 0.11); mm.group.rotation.y = -0.4; lab.add(mm.group);
  const brd = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.06), lab.MAT.wood({ tone: [170, 130, 88] })); brd.position.set(0, Y + 0.006, 0.16); lab.add(brd);
  const dBody = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.02, 20), lab.MAT.painted(0x1d1f22, 0.4)); dBody.rotation.z = Math.PI / 2; dBody.position.set(0, Y + 0.02, 0.16); lab.add(dBody);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.003, 20), lab.MAT.painted(0xd8d8d8, 0.4)); band.rotation.z = Math.PI / 2; band.position.set(0.007, Y + 0.02, 0.16); lab.add(band);
  for (const sx of [-1, 1]) { const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, 0.03, 6), lab.MAT.metal('steel')); lead.rotation.z = Math.PI / 2; lead.position.set(sx * 0.025, Y + 0.02, 0.16); lab.add(lead); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 12), lab.MAT.metal('brass')); post.position.set(sx * 0.04, Y + 0.018, 0.16); lab.add(post); }
  lab.tag(dBody, 'Диод (жолақ — катод)', new THREE.Vector3(0, 0.03, 0));
  const lamp = I.lamp(); lamp.group.position.set(0.12, Y, 0.2); lab.add(lamp.group);
  const ws = [0xc0392b, 0x2b2f33, 0x2b2f33, 0x2b2f33].map((c) => { const w = I.wire({ color: c }); lab.add(w.group); return w; });
  [ws[0], ws[3]].forEach((w) => { const m = w.group.children[0]; m.material = m.material.clone(); });
  lab.scene.updateMatrixWorld(true);
  const wp = (o) => o.getWorldPosition(new THREE.Vector3());
  const A = new THREE.Vector3(-0.04, Y + 0.024, 0.16), K = new THREE.Vector3(0.04, Y + 0.024, 0.16);
  ws[0].set(wp(psu.terms[1]), A, Y); ws[1].set(K, wp(lamp.terms[0]), Y); ws[2].set(wp(lamp.terms[1]), wp(mm.terms[1]), Y); ws[3].set(wp(mm.terms[0]), wp(psu.terms[0]), Y);
  const polTag = lab.tag(psu.group, '', new THREE.Vector3(0.04, 0.12, 0));

  lab.onFrame((dt, t) => {
    const U = P.U, Ic = I0(), w = depletionW(U), v = Math.min(0.5, Math.log10(1 + Math.max(0, Ic) * 1e6) * 0.07), fw = v > 0.02;
    dep.scale.x = w * CW; depTag.set(`Жабу қабаты: ${fmt(w / depletionW(0), 2)} × ені`);
    const j = (q) => (Math.random() - 0.5) * q;
    for (const p of H) { p.x += v * dt + j(0.01); p.y += j(0.02); p.z += j(0.02); if (p.x > 0.5 + (fw ? 0.05 : -w / 2)) p.x = fw ? 0.0 : 0.5 - w / 2 - 0.005; if (p.x < 0) p.x = 0.001; p.y = Math.min(0.98, Math.max(0.02, p.y)); p.z = Math.min(0.95, Math.max(0.05, p.z)); }
    for (const p of E) { p.x -= v * dt - j(0.01); p.y += j(0.02); p.z += j(0.02); if (p.x < 0.5 - (fw ? 0.05 : -w / 2)) p.x = fw ? 1.0 : 0.5 + w / 2 + 0.005; if (p.x > 1) p.x = 0.999; p.y = Math.min(0.98, Math.max(0.02, p.y)); p.z = Math.min(0.95, Math.max(0.05, p.z)); }
    const put = (m, arr) => { arr.forEach((p, i) => { dummy.position.set(-CW / 2 + p.x * CW, -CH / 2 + p.y * CH, -CD / 2 + p.z * CD); dummy.rotation.set(0, t, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); m.instanceMatrix.needsUpdate = true; };
    put(holes, H); put(elec, E);
    const ni = Math.max(1, Math.round(w * 30)); let k = 0;
    for (let q = 0; q < ni * 6 && k < 120; q++) { const side = q % 2, col = Math.floor(q / 6), row = q % 6, xx = (side ? 1 : -1) * ((col + 0.5) / ni) * (w / 2) * 0.9; dummy.position.set(xx * CW, -CH / 2 + ((row % 3) + 0.5) / 3 * CH, row < 3 ? -CD / 4 : CD / 4); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); ions.setMatrixAt(k++, dummy.matrix); }
    ions.count = k; ions.instanceMatrix.needsUpdate = true;
    psu.setU(Math.abs(U)); polTag.set(U >= 0 ? 'Ток көзі: «+» → анод (тура қосылу)' : 'Ток көзі: «+» → катод (кері қосылу)');
    ws[0].group.children[0].material.color.setHex(U >= 0 ? 0xc0392b : 0x2b2f33); ws[3].group.children[0].material.color.setHex(U >= 0 ? 0x2b2f33 : 0xc0392b);
    const mA = Ic * 1000; mm.show(Math.abs(mA) < 0.001 ? (mA < 0 ? '-0.000' : '0.000') : mA.toFixed(mA < 10 ? 3 : 2));
    lamp.glow(Math.max(0, mA / 24) * 3);
    ch.set(1, [[U, mA]]);
  });
  lab.view('Кристалл', { target: new THREE.Vector3(CX, CY, -0.06), r: 0.45, th: 0, ph: 1.45 });
  lab.view('Тізбек', { target: new THREE.Vector3(0, Y + 0.03, 0.15), r: 0.5, th: 0, ph: 0.95 });
  lab.play();
}
