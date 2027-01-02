// Жарық жылдамдығын Физо әдісімен өлшеу (1849). Жарық жартылай мөлдір пластинадан шағылып, айналатын тісті дөңгелектің
// саңылауынан өтеді, L қашықтықтағы айнадан қайтады. Қайту уақытында 2L/c дөңгелек бұрылады: саңылаудың орнына тіс келсе,
// бақылаушы жарықты көрмейді. Бірінші қараңғылану ν₁ = c/(4LN) → c = 4LNν₁. Физо: L = 8,633 км, N = 720, ν₁ ≈ 12,6 айн/с.
// Қайтқан жарықтың үлесі: 1 − 2|Δ − round Δ|, Δ = 2LNν/c (жіңішке шоқ, тіс ені = саңылау ені). Қашықтық L масштабсыз.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { fizeau } from '../physics.js';

export const meta = {
  title: 'Жарық жылдамдығын өлшеу (Физо әдісі)',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.1, 0.0), r: 1.45, th: 0.15, ph: 0.95 },
  tip: 'Дөңгелектің айналу жиілігін біртіндеп арттыр: бақылаушы жарықты бірінші рет көрмей қалатын жиілікті тап, содан кейін c = 4LNν₁',
};
const YB = TABLE_Y + 0.15, XP = -0.5, XW = -0.34, RW = 0.09, XM = 0.62;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'nu', label: 'Дөңгелектің айналу жиілігі ν', min: 0, max: 40, step: 0.1, value: 6, unit: 'айн/с', digits: 1 },
    { type: 'range', key: 'N', label: 'Тістер саны N', min: 360, max: 1440, step: 360, value: 720, digits: 0 },
    { type: 'range', key: 'L', label: 'Айнаға дейінгі қашықтық L', min: 4, max: 12, step: 0.1, value: 8.6, unit: 'км', digits: 1 },
    { type: 'button', key: 'rec', label: 'Жарықтылықты өлшеп жазу' },
  ], (k) => { if (k === 'N') buildTeeth(); if (k === 'rec') record(); else if (k !== 'nu') { recs.length = 0; theory(); } });
  const f = () => fizeau(P.nu, P.N, P.L * 1000), recs = [];
  lab.readouts([
    { key: 'tl', label: 'Жарықтың барып-қайту уақыты 2L/c', unit: 'мкс', digits: 2 },
    { key: 'tt', label: 'Саңылаудың орнына тіс келу уақыты 1/(2Nν)', unit: 'мкс', digits: 2 },
    { key: 'Ib', label: 'Бақылаушыға келетін жарық', unit: '%', digits: 0 },
    { key: 'nu1', label: 'Бірінші қараңғылану жиілігі c/(4LN)', unit: 'айн/с', digits: 2 },
    { key: 'c', label: 'c = 4LNν (ν = ν₁ болғанда)', unit: 'км/с', digits: 0 },
  ], () => { const q = f(); return { tl: q.t * 1e6, tt: P.nu > 0 ? 1e6 / (2 * P.N * P.nu) : null, Ib: q.I * 100, nu1: q.nu1, c: (4 * P.L * 1000 * P.N * P.nu) / 1000 }; });
  lab.charts();
  const ch = lab.chart({ title: 'Бақылаушыға келетін жарықтың айналу жиілігіне тәуелділігі', x: { label: 'ν, айн/с', min: 0, max: 40 }, y: { label: 'I, %', min: 0, max: 100 }, series: [{ name: 'теория', color: '#8a94a0', width: 1.5, dash: [5, 4] }, { name: 'өлшеулер', color: '#d2382b', width: 0, dots: true }, { name: 'қазір', color: '#1f5fd1', width: 0, dots: true }] });
  lab.note('1849 жылы И. Физо жарық жылдамдығын алғаш жердегі тәжірибеде өлшеді: L = 8,633 км, N = 720 тіс, бірінші қараңғылану ν₁ ≈ 12,6 айн/с болғанда c ≈ 313 000 км/с шықты (қазіргі мәні 299 792 км/с). Жиілікті одан әрі арттырсаң, жарық қайта көрінеді (Δ = 1 — келесі саңылау), ал ν = 3ν₁ болғанда тағы қараңғыланады. Ең жақсы әдіс — бірнеше қараңғылану жиілігін өлшеп, орташасын алу.');

  // ---------- қондырғы ----------
  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.02, 0.16), lab.MAT.painted(0x3a4249, 0.5)); bench.position.set(-0.43, TABLE_Y + 0.01, 0.04); lab.add(bench);
  const post = (x, z, h = YB - TABLE_Y - 0.02) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, h, 10), lab.MAT.metal('steel')); m.position.set(x, TABLE_Y + 0.02 + h / 2, z); lab.add(m); return m; };
  // шам (+z жақта), пластинаға −z бағытында жарық түседі
  const lamp = new THREE.Group(); lamp.position.set(XP, YB, 0.16); lab.add(lamp);
  const lh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.07, 32), lab.MAT.painted(0x2f3a44, 0.5)); lh.rotation.x = Math.PI / 2; lamp.add(lh);
  const lw = new THREE.Mesh(new THREE.CircleGeometry(0.02, 24), new THREE.MeshBasicMaterial({ color: 0xfff1b8 })); lw.position.z = -0.036; lw.rotation.y = Math.PI; lamp.add(lw); post(XP, 0.16, YB - TABLE_Y - 0.045);
  lab.tag(lamp, 'Жарық көзі', new THREE.Vector3(0, -0.06, 0.06));
  // жартылай мөлдір пластина 45°
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.003), new THREE.MeshPhysicalMaterial({ color: 0xcfe6ff, metalness: 0.4, roughness: 0.05, transparent: true, opacity: 0.55 })); plate.position.set(XP, YB, 0); plate.rotation.y = Math.PI / 4; lab.add(plate); post(XP, 0, YB - TABLE_Y - 0.04);
  lab.tag(plate, 'Жартылай мөлдір пластина', new THREE.Vector3(0.02, 0.09, -0.03));
  // окуляр (бақылаушы) −x жақта
  const eye = new THREE.Group(); eye.position.set(XP - 0.12, YB, 0); lab.add(eye);
  const et = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.08, 24), lab.MAT.painted(0x1d2226, 0.4)); et.rotation.z = Math.PI / 2; eye.add(et); post(XP - 0.12, 0, YB - TABLE_Y - 0.035);
  const eyeGlow = new THREE.Mesh(new THREE.CircleGeometry(0.011, 24), new THREE.MeshBasicMaterial({ color: 0xffe9a0 })); eyeGlow.rotation.y = -Math.PI / 2; eyeGlow.position.x = -0.041; eye.add(eyeGlow);
  const eyeT = lab.tag(eye, '', new THREE.Vector3(-0.04, 0.05, 0));
  // тісті дөңгелек: жазықтығы yz, осі x; жоғарғы шеті шоқ биіктігінде
  const wheel = new THREE.Group(); wheel.position.set(XW, YB - RW + 0.006, 0); lab.add(wheel);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(RW - 0.012, RW - 0.012, 0.002, 64), lab.MAT.metal('brass')); disc.rotation.z = Math.PI / 2; wheel.add(disc);
  let teeth = null;
  function buildTeeth() {
    if (teeth) { wheel.remove(teeth); teeth.geometry.dispose(); }
    const n = P.N, w = ((2 * Math.PI * (RW - 0.006)) / n) / 2; teeth = new THREE.InstancedMesh(new THREE.BoxGeometry(0.002, 0.012, w), lab.MAT.metal('brass'), n); teeth.frustumCulled = false;
    const d = new THREE.Object3D(); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; d.position.set(0, (RW - 0.006) * Math.cos(a), (RW - 0.006) * Math.sin(a)); d.rotation.set(-a, 0, 0); d.updateMatrix(); teeth.setMatrixAt(i, d.matrix); }
    wheel.add(teeth);
  }
  buildTeeth();
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.06, 32), lab.MAT.painted(0x2e5d8c, 0.5)); motor.rotation.z = Math.PI / 2; motor.position.set(XW - 0.04, wheel.position.y, 0); lab.add(motor);
  post(XW - 0.04, 0, wheel.position.y - TABLE_Y - 0.045);
  const wT = lab.tag(wheel, '', new THREE.Vector3(0.12, -0.02, 0.06));
  // «алыс» айна — масштабсыз
  const mir = new THREE.Group(); mir.position.set(XM, YB, 0); lab.add(mir);
  const md = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.005, 40), lab.MAT.metal('chrome')); md.rotation.z = Math.PI / 2; mir.add(md); post(XM, 0, YB - TABLE_Y - 0.05);
  const mT = lab.tag(mir, '', new THREE.Vector3(0, 0.05, 0));
  const brk = lab.tag(new THREE.Object3D(), '≈ ≈  L км (масштабсыз)  ≈ ≈', new THREE.Vector3(0.15, YB + 0.03, 0));
  // шоқтар
  const bSrc = I.beam({ color: 0xffd66a, radius: 0.0016 }), bOut = I.beam({ color: 0xffd66a, radius: 0.0016 }), bBack = I.beam({ color: 0xffc23a, radius: 0.0013 }), bEye = I.beam({ color: 0xffc23a, radius: 0.0013 });
  [bSrc, bOut, bBack, bEye].forEach((b) => lab.add(b.group));

  function theory() { const pts = []; for (let nu = 0; nu <= 40.001; nu += 0.05) pts.push([nu, fizeau(nu, P.N, P.L * 1000).I * 100]); ch.set(0, pts); ch.set(1, recs.slice()); }
  function record() { recs.push([P.nu, f().I * 100]); ch.set(1, recs.slice()); }
  theory();
  let ang = 0;
  lab.onFrame((rdt) => {
    const q = f();
    ang += P.nu * 2 * Math.PI * 0.02 * rdt * (lab.clock.running ? 1 : 0); wheel.rotation.x = ang; // көзге көрінуі үшін 50 есе баяулатылған
    const pl = new THREE.Vector3(XP, YB, 0), y2 = YB - 0.003;
    bSrc.set(new THREE.Vector3(XP, YB, 0.125), pl, 1);
    bOut.set(pl, new THREE.Vector3(XM - 0.004, YB, 0), P.nu > 0 ? 0.75 : 1);
    bBack.set(new THREE.Vector3(XM - 0.004, y2, 0), new THREE.Vector3(XW, y2, 0), P.nu > 0 ? 0.75 : 1);
    bEye.set(new THREE.Vector3(XW, y2, 0), new THREE.Vector3(XP - 0.08, y2, 0), Math.max(0.02, q.I));
    eyeGlow.material.color.setRGB(0.15 + 0.85 * q.I, 0.13 + 0.78 * q.I, 0.08 + 0.5 * q.I);
    eyeT.set(`Бақылаушы: ${q.I > 0.9 ? 'жарық' : q.I < 0.08 ? 'қараңғы!' : 'күңгірт'} (${fmt(q.I * 100, 0)} %)`);
    wT.set(`Тісті дөңгелек: N = ${P.N}, ν = ${fmt(P.nu, 1)} айн/с (көрсету 50× баяу)`);
    mT.set(`Айна (L = ${fmt(P.L, 1)} км)`);
    ch.set(2, [[P.nu, q.I * 100]]);
  });
  void brk;
  lab.view('Окуляр мен дөңгелек (жақыннан)', { target: new THREE.Vector3(XW - 0.08, YB - 0.02, 0.02), r: 0.45, th: 0.5, ph: 1.15 });
  lab.play();
}
