// Электр өрісіндегі диэлектрик: жазық конденсатордың астарлары арасына диэлектрик пластина жоғарыдан енгізіледі.
// Астарлар 10 × 10 см (S = 100 см²), арасы d = 2 мм (2D нұсқамен бірдей); макетте астарлар арасы көрнекілік үшін 15 есе үлкейтілген.
// Пластина f бөлігіне енгенде конденсатор екі паралель бөліктен тұрады: C = C₀(f·ε + 1 − f). U₀ = 100 В.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { capDielectric } from '../physics.js';

export const meta = {
  title: 'Электр өрісіндегі диэлектрик: конденсатор',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.11, 0), r: 0.8, th: 0.15, ph: 1.25 },
  tip: 'Диэлектрик пластинаны жүгірткімен біртіндеп енгіз · ток көзіне қосулы және ажыратылған конденсатордағы кернеу, заряд, энергия қалай өзгереді?',
};
const Y = TABLE_Y, MATS = { air: ['Ауа', 1], paper: ['Парафинделген қағаз', 2.2], glass: ['Шыны', 7], mica: ['Слюда', 6], water: ['Дистилденген су', 81] };
const PS = 0.1, GAP = 0.03, Y0 = Y + 0.06; // астар өлшемі, макеттегі арақашықтық, астардың төменгі жиегі

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mat', label: 'Диэлектрик', value: 'glass', options: Object.keys(MATS).map((k) => [k, `${MATS[k][0]} (ε = ${MATS[k][1]})`]) },
    { type: 'range', key: 'f', label: 'Енгізілген бөлігі', min: 0, max: 100, step: 5, value: 100, unit: '%', digits: 0 },
    { type: 'select', key: 'mode', label: 'Конденсатор', value: 'q', options: [['q', 'Ток көзінен ажыратылған (q = const)'], ['U', 'Ток көзіне қосулы (U = const)']] },
  ], () => rebuild());
  const st = () => capDielectric({ eps: MATS[P.mat][1], f: P.f / 100, mode: P.mode });
  lab.readouts([
    { key: 'C', label: 'Сыйымдылық C', unit: 'пФ', digits: 0 },
    { key: 'q', label: 'Заряд q', unit: 'нКл', digits: 2 },
    { key: 'U', label: 'Кернеу U', unit: 'В', digits: 1 },
    { key: 'E', label: 'Астарлар арасындағы өріс E = U/d', unit: 'кВ/м', digits: 1 },
    { key: 'W', label: 'Энергия W = CU²/2', unit: 'мкДж', digits: 3 },
    { key: 'r', label: 'C/C₀, U/U₀, q/q₀, W/W₀' },
  ], () => { const s = st(), b = capDielectric({ eps: 1, f: 0, mode: P.mode }); return { C: s.C * 1e12, q: s.q * 1e9, U: s.U, E: s.E / 1000, W: s.W * 1e6, r: `${fmt(s.C / b.C, 2)} · ${fmt(s.U / b.U, 2)} · ${fmt(s.q / b.q, 2)} · ${fmt(s.W / b.W, 2)}` }; });
  lab.charts();
  const ch = lab.chart({ title: 'Пластина енгізілгенде шамалар қалай өзгереді (C₀, U₀, q₀, W₀ есе)', x: { label: 'Енгізілген бөлігі, %', min: 0, max: 100 }, y: { label: 'есе', min: 0, minSpan: 2 }, series: [{ name: 'C/C₀', color: '#1f6feb', width: 2 }, { name: 'U/U₀', color: '#d2382b', width: 2 }, { name: 'q/q₀', color: '#1aa179', width: 2, dash: [6, 4] }, { name: 'W/W₀', color: '#c77a00', width: 2 }, { name: 'Қазіргі күй', color: '#333', dots: true, width: 0 }] });
  lab.note('Өріс диэлектриктің молекулаларын поляризациялайды: пластинаның беттерінде байланысқан зарядтар пайда болады да, олар сыртқы өрісті әлсіретеді. Сондықтан сыйымдылық ε есе артады. Ажыратылған конденсаторда заряд сақталады — кернеу мен энергия кемиді (пластина астарлар арасына өзі тартылады). Ток көзіне қосулы конденсаторда кернеу тұрақты — заряд пен энергия артады.');

  // ---------- конденсатор ----------
  const baseB = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.16), lab.MAT.painted(0x2b3138, 0.6)); baseB.position.set(0, Y + 0.01, 0); lab.add(baseB);
  const plM = lab.MAT.metal('aluminum');
  const plates = [-1, 1].map((s) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.004, PS, PS), plM); p.position.set((s * (GAP + 0.004)) / 2, Y0 + PS / 2, 0); lab.add(p); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, Y0 - Y - 0.02, 12), lab.MAT.plastic(0xf2f0e8)); rod.position.set(p.position.x, Y + 0.02 + (Y0 - Y - 0.02) / 2, 0); lab.add(rod); return p; });
  lab.tag(plates[0], '+ астар (қызыл — оң заряд)', new THREE.Vector3(-0.07, PS / 2 + 0.015, 0)); lab.tag(plates[1], '− астар (көк — теріс заряд)', new THREE.Vector3(0.07, PS / 2 + 0.015, 0));
  // зарядтар (астар бетінде)
  const chG = new THREE.Group(); lab.add(chG);
  const mkS = (col, n) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0028, 12, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, emissive: col, emissiveIntensity: 0.35 }), n); m.frustumCulled = false; m.count = 0; chG.add(m); return m; };
  const qP = mkS(0xd2382b, 60), qM = mkS(0x1f5fd1, 60), bP = mkS(0xff9d8f, 60), bM = mkS(0x8fb6ff, 60);
  const dm0 = new THREE.Object3D();
  const fill = (m, pts) => { pts.forEach((p, i) => { dm0.position.set(p[0], p[1], p[2]); dm0.updateMatrix(); m.setMatrixAt(i, dm0.matrix); }); m.count = pts.length; m.instanceMatrix.needsUpdate = true; };
  // диэлектрик пластина
  const slab = new THREE.Mesh(new THREE.BoxGeometry(GAP - 0.002, PS, PS * 0.98), new THREE.MeshStandardMaterial({ color: 0xbfe3ea, roughness: 0.2, transparent: true, opacity: 0.45, depthWrite: false })); lab.add(slab);
  const slabTag = lab.tag(slab, '', new THREE.Vector3(0, PS / 2 + 0.03, 0));
  // диполь молекулалар
  const NDx = 2, NDy = 6, NDz = 4, dip = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.0015, 0.004, 4, 8), new THREE.MeshStandardMaterial({ color: 0x5a6fd1, roughness: 0.5 }), NDx * NDy * NDz); dip.frustumCulled = false; lab.add(dip);
  // өріс сызықтары
  const NL = 7, lines = []; const lM = new THREE.MeshBasicMaterial({ color: 0xffb000, transparent: true, opacity: 0.8 }), lMd = new THREE.MeshBasicMaterial({ color: 0xffb000, transparent: true, opacity: 0.28 });
  for (let i = 0; i < NL; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, GAP, 6), lM); m.rotation.z = Math.PI / 2; m.position.set(0, Y0 + ((i + 0.5) / NL) * PS, 0.052); lab.add(m); lines.push(m); }
  // ток көзі / вольтметр
  const src = new THREE.Group(); src.position.set(0, Y, 0); lab.add(src);
  const psu = I.powerSupply(); psu.group.position.set(-0.3, 0, 0.02); psu.group.rotation.y = 0.55; src.add(psu.group);
  const vm = I.meter({ kind: 'V', max: 120, minor: 5, labels: 20 }); vm.group.position.set(0.28, 0, 0.03); vm.group.rotation.y = -0.55; src.add(vm.group);
  const w1 = I.wire({ color: 0xc0392b }), w2 = I.wire({ color: 0x2b2f33 }), w3 = I.wire({ color: 0xc0392b }), w4 = I.wire({ color: 0x2b2f33 }); lab.add(w1.group, w2.group, w3.group, w4.group);
  const psuTag = lab.tag(psu.group, '', new THREE.Vector3(0, 0.1, 0));
  lab.scene.updateMatrixWorld(true);
  const termA = new THREE.Vector3(-(GAP + 0.007) / 2, Y0 + PS + 0.002, 0), termB = new THREE.Vector3((GAP + 0.007) / 2, Y0 + PS + 0.002, 0);

  function rebuild() {
    const s = st(), f = P.f / 100, eps = MATS[P.mat][1];
    slab.visible = f > 0 && eps > 1; slab.position.set(0, Y0 + PS / 2 + (1 - f) * (PS + 0.01), 0);
    slab.material.color.setHex(P.mat === 'water' ? 0x9fd6ef : P.mat === 'paper' ? 0xf3ead2 : P.mat === 'mica' ? 0xd8c59a : 0xbfe3ea);
    slabTag.set(`${MATS[P.mat][0]}, ε = ${eps}`); slabTag.hidden = !slab.visible;
    // бос зарядтар саны ∝ q
    const nq = Math.round(Math.min(56, 6 + (s.q * 1e9) * 3));
    [[qP, plates[0], -1], [qM, plates[1], 1]].forEach(([m, p, sd]) => { const a = []; for (let i = 0; i < nq; i++) a.push([p.position.x - sd * 0.006, Y0 + 0.006 + ((i % 8) + 0.5) * (PS - 0.012) / 8, -PS / 2 + 0.008 + (Math.floor(i / 8) + 0.5) * (PS - 0.016) / 7]); fill(m, a); });
    // байланысқан зарядтар ∝ (1 − 1/ε) q ішкі бөлігінде
    const nb = slab.visible ? Math.round(nq * f * (1 - 1 / eps)) : 0, yTop = Y0 + f * PS;
    [[bM, -1], [bP, 1]].forEach(([m, sd]) => { const a = []; for (let i = 0; i < nb; i++) a.push([sd * (GAP / 2 - 0.0035), Y0 + 0.004 + ((i % 8) + 0.5) * (f * PS - 0.008) / 8, -PS / 2 + 0.008 + (Math.floor(i / 8) + 0.5) * (PS - 0.016) / 7]); fill(m, a); });
    lines.forEach((l) => { const inD = slab.visible && l.position.y < yTop; l.material = inD ? lMd : lM; l.scale.x = l.scale.z = Math.max(0.5, Math.min(2.5, s.U / 50)); });
    psu.group.visible = P.mode === 'U'; psuTag.hidden = P.mode !== 'U'; psuTag.set('Ток көзі, 100 В');
    const pts = [[], [], [], []], b = capDielectric({ eps: 1, f: 0, mode: P.mode });
    for (let k = 0; k <= 100; k += 2) { const c = capDielectric({ eps, f: k / 100, mode: P.mode }); pts[0].push([k, c.C / b.C]); pts[1].push([k, c.U / b.U]); pts[2].push([k, c.q / b.q]); pts[3].push([k, c.W / b.W]); }
    pts.forEach((p, i) => ch.set(i, p));
    ch.set(4, [[P.f, s.C / b.C], [P.f, s.U / b.U], [P.f, s.q / b.q], [P.f, s.W / b.W]]);
    // сымдар
    lab.scene.updateMatrixWorld(true);
    const a = vm.terms[0].getWorldPosition(new THREE.Vector3()), bb = vm.terms[1].getWorldPosition(new THREE.Vector3());
    w1.set(termA, a, Y); w2.set(termB, bb, Y);
    const c1 = psu.terms[0].getWorldPosition(new THREE.Vector3()), c2 = psu.terms[1].getWorldPosition(new THREE.Vector3());
    w3.group.visible = w4.group.visible = P.mode === 'U'; if (P.mode === 'U') { w3.set(termA, c1, Y); w4.set(termB, c2, Y); }
    psu.setU(P.mode === 'U' ? 100 : 0);
  }
  lab.onFrame((dt, t) => {
    vm.update(st().U, dt);
    const f = P.f / 100, eps = MATS[P.mat][1], dummy = new THREE.Object3D(); let k = 0;
    if (slab.visible) for (let i = 0; i < NDx; i++) for (let j = 0; j < NDy; j++) for (let q = 0; q < NDz; q++) {
      const yy = Y0 + ((j + 0.5) / NDy) * f * PS; dummy.position.set(-0.004 + i * 0.008, yy, -0.035 + q * 0.023);
      dummy.rotation.set(0, 0, Math.PI / 2 + 0.15 * Math.sin(t * 3 + i * 1.7 + j + q) * (1 / Math.sqrt(eps))); dummy.updateMatrix(); dip.setMatrixAt(k++, dummy.matrix);
    }
    dip.count = k; dip.instanceMatrix.needsUpdate = true;
  });
  lab.view('Астарлар арасы', { target: new THREE.Vector3(0, Y0 + PS / 2, 0), r: 0.24, th: 0.35, ph: 1.35 });
  rebuild(); lab.play();
}
