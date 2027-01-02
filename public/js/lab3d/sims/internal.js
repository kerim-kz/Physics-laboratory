// Ішкі энергияны өзгерту тәсілдері: жұмыс атқару (сымды иіп-жазу, үйкеу) және жылу беру (спирт шамы).
// 20 г мыс сым (c = 400 Дж/(кг·°C)): m·c·dT/dt = P − k(T − 20), k = 0,06 Вт/°C (қоршаған ортаға жылу беру). P — берілген қуат (модель).
// Үлкейткіш терезеде — кристалдық тордағы атомдар: тербеліс амплитудасы ~ √T.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { internalStep, INTERNAL } from '../physics.js';

export const meta = {
  title: 'Ішкі энергия және оны өзгерту тәсілдері',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.15, 0), r: 0.8, th: 0.15, ph: 1.3 },
  tip: 'Тәсілді таңдап, «Бастау» бас · екі тәсілде де сымның ішкі энергиясы артады',
};
const Y = TABLE_Y + 0.16, WL = 0.16;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'way', label: 'Тәсіл', value: 'work', options: [['work', 'Жұмыс атқару: сымды иіп-жазу'], ['heat', 'Жылу беру: спирт шамы'], ['friction', 'Жұмыс атқару: үйкеліс (ағашпен үйкеу)']] },
    { type: 'range', key: 'P', label: 'Қуат (жұмыс немесе жылу ағыны)', min: 5, max: 40, step: 5, value: 20, unit: 'Вт', digits: 0 },
  ], (k) => { if (k === 'way') { lab.pause(); init(); } });
  const S = {};
  lab.readouts([
    { key: 't', label: 'Сымның температурасы', unit: '°C', digits: 1 },
    { key: 'Q', label: 'Ішкі энергияның өзгерісі ΔU = mcΔt', unit: 'Дж', digits: 0 },
    { key: 'E', label: 'Берілген энергия P·τ', unit: 'Дж', digits: 0 },
    { key: 'how', label: 'Қалай өзгерді' },
  ], () => ({ t: S.T, Q: (S.T - 20) * INTERNAL.M * INTERNAL.C, E: S.E, how: P.way === 'heat' ? 'жылу беру арқылы' : 'жұмыс атқару арқылы' }));
  lab.charts();
  const ch = lab.chart({ title: 'Сымның температурасы t(τ)', x: { label: 'τ, с', min: 0, max: 40 }, y: { label: 't, °C', min: 0, minSpan: 60 }, series: [{ name: 'жұмыс (иіп-жазу)', color: '#d2382b', width: 2 }, { name: 'жылу беру', color: '#e08a2c', width: 2 }, { name: 'жұмыс (үйкеліс)', color: '#7a3fb0', width: 2 }] });
  lab.note('Дененің ішкі энергиясы — оның бөлшектерінің ретсіз қозғалысының кинетикалық және өзара әрекеттесуінің потенциалдық энергияларының қосындысы. Оны екі тәсілмен өзгертуге болады: жұмыс атқару (иіп-жазу, үйкеу, соғу, сығу) және жылу беру (жылуөткізгіштік, конвекция, сәуле шығару). Нәтижесіне қарап — сымның қызғанына қарап — оның қай тәсілмен қызғанын ажырату мүмкін емес. Сым қызған сайын қоршаған ортаға көбірек жылу береді, сондықтан ΔU берілген энергиядан аз.');

  // ---------- штатив, қысқыш, сым ----------
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.12), lab.MAT.painted(0x3a4249, 0.6)); base.position.set(-0.12, TABLE_Y + 0.01, 0); lab.add(base);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.26, 12), lab.MAT.metal('steel')); rod.position.set(-0.18, TABLE_Y + 0.13, 0); lab.add(rod);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.08, 12), lab.MAT.metal('steel')); arm.rotation.z = Math.PI / 2; arm.position.set(-0.14, Y, 0); lab.add(arm);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), lab.MAT.painted(0x2f3a44, 0.5)); jaw.position.set(-0.1, Y, 0); lab.add(jaw);
  const wireM = lab.MAT.metal('copper').clone(); const NS = 40;
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 8 }, (_, i) => new THREE.Vector3(-0.09 + (i * WL) / 7, Y, 0)));
  let wire = new THREE.Mesh(new THREE.TubeGeometry(curve, NS, 0.002, 8), wireM); lab.add(wire);
  const thermo = I.multimeter({ unit: '°C', color: 0x2f7fd1 }); thermo.group.position.set(0.16, TABLE_Y, 0.08); thermo.group.rotation.y = -0.4; lab.add(thermo.group);
  const probe = I.wire({ color: 0x222222, radius: 0.0012 }); lab.add(probe.group);
  lab.tag(thermo.group, 'Электрондық термометр (термопара)', new THREE.Vector3(0, 0.12, 0));
  // жылу беру: спирт шамы; үйкеліс: ағаш брусок; иіп-жазу: қол (саусақтар)
  const lamp = new THREE.Group(); lamp.position.set(0.0, TABLE_Y, 0); lab.add(lamp);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.06, 24), lab.MAT.glass(lab.quality)); body.position.y = 0.03; lamp.add(body);
  const alc = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.033, 0.035, 24), lab.MAT.liquid(lab.quality, { color: 0xbfe8ff })); alc.position.y = 0.019; lamp.add(alc);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.014, 16), lab.MAT.metal('brass')); cap.position.y = 0.067; lamp.add(cap);
  const flames = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.05, 12, 1, true), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffb347 : 0x4fa3ff, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false })); lamp.add(m); flames.push(m); }
  const blk = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.035), lab.MAT.wood({ tone: [196, 150, 98] })); lab.add(blk);
  const hand = new THREE.Group(); const palm = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), lab.MAT.painted(0xe6b894, 0.6)); palm.scale.set(1, 0.7, 1.2); hand.add(palm); for (let i = 0; i < 2; i++) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.02, 4, 8), palm.material); f.position.set(0, i ? 0.012 : -0.012, 0.016); f.rotation.x = Math.PI / 2; hand.add(f); } lab.add(hand);
  const wayT = lab.tag(jaw, '', new THREE.Vector3(0.08, 0.09, 0));
  // ---------- үлкейткіш терезе: кристалдық тор ----------
  const lens = new THREE.Group(); lens.position.set(0.0, Y + 0.15, -0.05); lab.add(lens);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.004, 10, 48), lab.MAT.metal('brass')); lens.add(ring);
  const bg = new THREE.Mesh(new THREE.CircleGeometry(0.068, 48), new THREE.MeshBasicMaterial({ color: 0x1b2430 })); bg.position.z = -0.02; lens.add(bg);
  const NA = 5 * 5 * 2, atoms = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0075, 14, 10), lab.MAT.metal('copper'), NA); atoms.frustumCulled = false; lens.add(atoms);
  const home = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) for (let k = 0; k < 2; k++) home.push(new THREE.Vector3((i - 2) * 0.024, (j - 2) * 0.024, -k * 0.012));
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, Y + 0.08, -0.05), new THREE.Vector3(0.0, Y + 0.004, 0)]), new THREE.LineDashedMaterial({ color: 0x8a94a0, dashSize: 0.006, gapSize: 0.004 })); line.computeLineDistances(); lab.add(line);
  lab.tag(ring, 'Мыстың кристалдық торы (үлкейтілген)', new THREE.Vector3(0, 0.09, 0));

  const SER = { work: 0, heat: 1, friction: 2 };
  function init() { S.T = 20; S.time = 0; S.E = 0; S.ph = 0; }
  lab.onStep((dt) => { internalStep(S, P.P, dt); S.ph += dt * (P.way === 'heat' ? 1 : 8); ch.push(SER[P.way], S.time, S.T); if (S.time >= 40) lab.pause(); });
  const dm = new THREE.Object3D();
  lab.onFrame((rdt, t) => {
    const run = lab.clock.running, w = P.way, amp = 0.0022 * Math.sqrt((S.T + 273) / 293) * (S.T > 20.5 ? 1 + (S.T - 20) / 60 : 1);
    // сымның пішіні: иіп-жазғанда ортасы тербеледі
    const bend = w === 'work' && run ? 0.03 * Math.sin(S.ph * 1.2) : 0;
    const pts = Array.from({ length: 8 }, (_, i) => { const u = i / 7; return new THREE.Vector3(-0.09 + u * WL, Y + bend * Math.sin(Math.PI * u) * u, 0); });
    curve.points = pts; wire.geometry.dispose(); wire.geometry = new THREE.TubeGeometry(curve, NS, 0.002, 8);
    const f = Math.min(1, (S.T - 20) / 250); wireM.color.setRGB(0.95, 0.64 - 0.35 * f, 0.54 - 0.4 * f); wireM.emissive = wireM.emissive || new THREE.Color(); wireM.emissive.setRGB(0.5 * Math.max(0, f - 0.6), 0, 0);
    const tip = pts[7]; hand.visible = w === 'work'; hand.position.set(tip.x + 0.015, tip.y, 0);
    lamp.visible = w === 'heat'; flames.forEach((m, i) => { const s = 0.8 + 0.3 * Math.sin(t * 15 + i * 2); m.visible = run || S.time > 0; m.scale.set(1, s, 1); m.position.y = 0.085 + 0.02 * s; });
    lamp.position.set(0.0, TABLE_Y + Math.max(0, Y - 0.115 - TABLE_Y), 0);
    blk.visible = w === 'friction'; blk.position.set(0.0 + (run ? 0.035 * Math.sin(S.ph * 1.5) : 0), Y + 0.0145, 0);
    wayT.set(w === 'heat' ? 'Жылу беру: жалын' : w === 'work' ? 'Жұмыс: сымды иіп-жазу' : 'Жұмыс: ағашпен үйкеу');
    thermo.show(fmt(S.T, 1));
    probe.set(new THREE.Vector3(0.03, Y, 0.002), thermo.terms ? thermo.terms[0].getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0.16, TABLE_Y + 0.02, 0.08));
    for (let i = 0; i < NA; i++) { const h = home[i]; dm.position.set(h.x + amp * Math.sin(t * 23 + i * 1.7), h.y + amp * Math.sin(t * 19 + i * 2.3), h.z + amp * Math.sin(t * 17 + i)); dm.updateMatrix(); atoms.setMatrixAt(i, dm.matrix); }
    atoms.instanceMatrix.needsUpdate = true; lens.quaternion.copy(lab.camera.quaternion);
  });
  lab.onReset(() => { init(); ch.clear(); });
  init();
}
