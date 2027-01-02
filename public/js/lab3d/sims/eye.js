// Көз — оптикалық жүйе. Қалыпты көз, жақыннан көргіштік (миопия) және алыстан көргіштік (гиперметропия), оларды шашыратқыш
// және жинағыш линзалы көзілдірікпен түзету. Аккомодация: көз бұршағының оптикалық күші 60…64 дптр. Көз ұзындығы (торқабыққа дейін):
// қалыпты 1/60 м ≈ 16,7 мм, миопия 1/57 м ≈ 17,5 мм, гиперметропия 1/63 м ≈ 15,9 мм (2D нұсқамен бірдей жұқа линза моделі).
// Көз макеті 15 есе үлкейтілген; көзілдірік пен көз бір жұқа линза жүйесі ретінде есептеледі (көзілдірік–көз арасы ескерілмеген).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { eyeCalc } from '../physics.js';

export const meta = {
  title: 'Көздің оптикалық жүйесі және көзілдірік',
  view: { target: new THREE.Vector3(0.02, TABLE_Y + 0.2, 0), r: 0.95, th: 0, ph: 1.45 },
  tip: 'Көз түрін және нәрсенің қашықтығын таңда · сәулелер торқабықта жинала ма? Қажет болса көзілдірік кигіз',
};
const Y = TABLE_Y + 0.2, K = 15, EYES = { normal: ['Қалыпты көз', 1 / 60], myopia: ['Жақыннан көргіштік (миопия)', 1 / 57], hyper: ['Алыстан көргіштік (гиперметропия)', 1 / 63] };
const LX = -0.07; // көз бұршағының орны

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'eye', label: 'Көз', value: 'myopia', options: Object.keys(EYES).map((k) => [k, EYES[k][0]]) },
    { type: 'select', key: 'dist', label: 'Нәрсе', value: 'far', options: [['far', 'Алыста (тақта, жол белгісі)'], ['near', 'Жақын (кітап, 25 см)']] },
    { type: 'check', key: 'glasses', label: 'Көзілдірік кию', value: false },
    { type: 'range', key: 'Dg', label: 'Көзілдірік линзасының оптикалық күші', min: -6, max: 6, step: 0.5, value: -3, unit: 'дптр', digits: 1 },
  ], () => update());
  const calc = () => eyeCalc({ L: EYES[P.eye][1], d: P.dist === 'far' ? Infinity : 0.25, Dg: P.glasses ? P.Dg : 0 });
  lab.readouts([
    { key: 'De', label: 'Көз бұршағының оптикалық күші (аккомодация)', unit: 'дптр', digits: 1 },
    { key: 'f', label: 'Кескін көз бұршағынан', unit: 'мм', digits: 2 },
    { key: 'L', label: 'Торқабыққа дейін', unit: 'мм', digits: 2 },
    { key: 'st', label: 'Кескін' },
    { key: 'need', label: 'Қажет көзілдірік (алыс үшін)', unit: 'дптр', digits: 1 },
  ], () => { const c = calc(); return { De: c.De, f: c.f * 1000, L: c.L * 1000, st: c.sharp ? 'торқабықта — анық' : c.f < c.L ? 'торқабықтың алдында — бұлыңғыр' : 'торқабықтың артында — бұлыңғыр', need: 1 / EYES[P.eye][1] - 60 }; });
  lab.charts();
  const ch = lab.chart({ title: 'Кескін мен торқабықтың арақашықтығы көзілдірік күшіне тәуелді', x: { label: 'D көзілдірік, дптр', min: -6, max: 6 }, y: { label: 'f − L, мм', minSpan: 1 }, series: [{ name: 'алыс нәрсе', color: '#2f7fd1', width: 2 }, { name: 'жақын нәрсе', color: '#e0761b', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  lab.note('Көз бұршағы — жинағыш линза; ол сақиналы бұлшықеттің әсерінен қалыңдап-жұқарып (аккомодация), жақын да, алыс та нәрсенің кескінін торқабыққа түсіреді. Миопияда көз алмасы ұзын — алыс нәрсенің кескіні торқабықтың алдында жиналады; оны шашыратқыш (теріс) линза түзетеді. Гиперметропияда көз қысқа — кескін торқабықтың артында; оны жинағыш (оң) линза түзетеді. Мұнда миопия үшін −3 дптр, гиперметропия үшін +3 дптр көзілдірік қажет.');

  // ---------- көз макеті ----------
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.02, 32), lab.MAT.painted(0x2b3138, 0.5)); stand.position.set(0.05, TABLE_Y + 0.01, 0); lab.add(stand);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, Y - TABLE_Y - 0.13, 12), lab.MAT.metal('chrome')); post.position.set(0.05, TABLE_Y + (Y - TABLE_Y - 0.13) / 2 + 0.02, 0); lab.add(post);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32, 0, Math.PI * 2, 0, Math.PI), new THREE.MeshPhysicalMaterial({ color: 0xfff3ee, transparent: true, opacity: 0.22, roughness: 0.3, side: THREE.DoubleSide, depthWrite: false })); lab.add(ball);
  const retinaM = new THREE.MeshStandardMaterial({ color: 0xc0504d, side: THREE.DoubleSide, roughness: 0.8 });
  const retina = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, Math.PI - 0.7, 1.4, Math.PI / 2 - 0.7, 1.4), retinaM); lab.add(retina);
  const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.045, 32, 20, 0, Math.PI * 2, 0, 0.9), new THREE.MeshPhysicalMaterial({ color: 0xdff1ff, transparent: true, opacity: 0.35, depthWrite: false })); cornea.rotation.z = Math.PI / 2; lab.add(cornea);
  const iris = new THREE.Mesh(new THREE.RingGeometry(0.018, 0.05, 40), new THREE.MeshStandardMaterial({ color: 0x5a7a4a, side: THREE.DoubleSide })); iris.rotation.y = Math.PI / 2; iris.position.set(LX - 0.006, Y, 0); lab.add(iris);
  const lensM = new THREE.MeshPhysicalMaterial({ color: 0xeef8ff, transparent: true, opacity: 0.6, roughness: 0.05, transmission: 0.3 });
  const lens = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), lensM); lab.add(lens);
  lab.tag(lens, 'Көз бұршағы', new THREE.Vector3(0, 0.07, 0)); const rT = lab.tag(retina, 'Торқабық', new THREE.Vector3(0, 0.1, 0));
  // көзілдірік
  const gl = new THREE.Group(); lab.add(gl);
  const glM = new THREE.MeshPhysicalMaterial({ color: 0xdff1ff, transparent: true, opacity: 0.45, roughness: 0.05 });
  let glMesh = null; const frame = new THREE.Mesh(new THREE.TorusGeometry(0.057, 0.004, 10, 40), lab.MAT.plastic(0x222222)); frame.rotation.y = Math.PI / 2; gl.add(frame);
  const glT = lab.tag(frame, '', new THREE.Vector3(0, 0.08, 0));
  // сәулелер
  const rays = [-1, -0.5, 0.5, 1].map(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffe066 })); lab.add(l); return l; });
  const spot = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); spot.rotation.y = Math.PI / 2; lab.add(spot);
  const src = new THREE.Mesh(new THREE.SphereGeometry(0.008, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe066 })); lab.add(src);
  const srcT = lab.tag(src, '', new THREE.Vector3(0, 0.05, 0));
  function update() {
    const c = calc(), Lm = c.L * K, fm = c.f * K, RX = LX + Lm; // макет өлшемдері
    const rEye = Lm * 0.55, cx = LX + Lm - rEye;
    ball.scale.setScalar(rEye); ball.position.set(cx, Y, 0);
    retina.scale.setScalar(rEye); retina.position.set(cx, Y, 0);
    cornea.position.set(LX - 0.03, Y, 0);
    const th = 0.012 + (c.De - 60) * 0.004; lens.scale.set(th, 0.035, 0.035); lens.position.set(LX, Y, 0);
    rT.set(c.sharp ? 'Торқабық — кескін анық' : 'Торқабық — кескін бұлыңғыр');
    // көзілдірік
    gl.visible = P.glasses; glT.hidden = !P.glasses; gl.position.set(LX - 0.11, Y, 0);
    if (glMesh) { gl.remove(glMesh); glMesh.geometry.dispose(); }
    if (P.glasses) {
      const conv = P.Dg > 0, R = 0.055, t0 = 0.004, k = Math.abs(P.Dg) * 0.0015, t = (r) => t0 + k * (conv ? 1 - (r / R) ** 2 : (r / R) ** 2), prof = [];
      for (let i = 0; i <= 12; i++) { const r = (i / 12) * R; prof.push(new THREE.Vector2(r, t(r) / 2)); } for (let i = 12; i >= 0; i--) { const r = (i / 12) * R; prof.push(new THREE.Vector2(r, -t(r) / 2)); }
      glMesh = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), glM); glMesh.rotation.z = Math.PI / 2; gl.add(glMesh);
      glT.set(`Көзілдірік ${P.Dg > 0 ? '+' : ''}${fmt(P.Dg, 1)} дптр (${conv ? 'жинағыш' : 'шашыратқыш'})`);
    }
    // сәулелер: жұқа линза, кескін линзадан f қашықтықта осьте
    const X0 = -0.45; src.visible = P.dist === 'near'; srcT.hidden = !src.visible; src.position.set(X0, Y, 0); srcT.set('Кітап (25 см, масштабсыз)');
    rays.forEach((l, i) => {
      const y1 = [-1, -0.5, 0.5, 1][i] * 0.03, a = l.geometry.attributes.position.array;
      a[0] = X0; a[1] = Y + (P.dist === 'far' ? y1 : 0); a[2] = 0; a[3] = LX; a[4] = Y + y1; a[5] = 0;
      const x = RX - LX, y2 = y1 * (1 - x / fm); a[6] = RX; a[7] = Y + y2; a[8] = 0; l.geometry.attributes.position.needsUpdate = true;
    });
    const blur = Math.abs(0.03 * (1 - Lm / fm)); spot.scale.setScalar(Math.max(0.002, blur)); spot.position.set(RX - 0.002, Y, 0);
    ch.set(2, [[P.glasses ? P.Dg : 0, (c.f - c.L) * 1000]]);
    const far = [], near = []; for (let D = -6; D <= 6.001; D += 0.25) { const a = eyeCalc({ L: EYES[P.eye][1], d: Infinity, Dg: D }), b = eyeCalc({ L: EYES[P.eye][1], d: 0.25, Dg: D }); far.push([D, (a.f - a.L) * 1000]); near.push([D, (b.f - b.L) * 1000]); }
    ch.set(0, far); ch.set(1, near);
  }
  update();
}
