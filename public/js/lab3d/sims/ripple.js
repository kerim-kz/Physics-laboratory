// Толқындар ваннасы (нақты өлшеммен, мм): екі когерентті көздің интерференциясы, саңылаудағы дифракция, Гюйгенс принципі.
// Су бетінің ығысуы Re(A·e^{−iωt}) (physics.js: rippleAmp); толқын биіктігі көрнекілік үшін үлкейтілген, жиілігі баяулатылған.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { rippleAmp, rippleSources } from '../physics.js';

const Y = TABLE_Y + 0.16, TW = 0.6, TD = 0.4, NX = 150, NZ = 100, WALL = -0.12, XS = 0.28;
export const meta = {
  title: 'Толқындар ваннасы: интерференция және дифракция',
  view: { target: new THREE.Vector3(0, Y, 0), r: 0.9, th: 0, ph: 0.55 },
  tip: 'Екі көздің интерференциясында тербелмейтін сызықтар пайда болады · саңылау енін толқын ұзындығымен салыстырып көр',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Тәжірибе', value: 'two', options: [['two', 'Екі көз — интерференция'], ['slit', 'Саңылау — дифракция'], ['huy', 'Гюйгенс принципі']] },
    { type: 'range', key: 'lam', label: 'Толқын ұзындығы λ', min: 14, max: 50, step: 2, value: 28, unit: 'мм', digits: 0 },
    { type: 'range', key: 'd', label: 'Көздер арасы / саңылау ені', min: 20, max: 160, step: 5, value: 80, unit: 'мм', digits: 0 },
  ], () => build());
  lab.readouts([
    { key: 'r', label: 'd / λ', digits: 2 },
    { key: 'n', label: 'Максимумдар саны (екі көз): 2⌊d/λ⌋ + 1', digits: 0 },
    { key: 'th', label: 'Бірінші минимумның бұрышы (саңылау): sin θ = λ/d', unit: '°', digits: 1 },
  ], () => { const r = P.d / P.lam; return { r, n: P.mode === 'two' ? 2 * Math.floor(r) + 1 : null, th: P.mode !== 'two' && P.lam < P.d ? (Math.asin(P.lam / P.d) * 180) / Math.PI : null }; });
  lab.charts();
  const ch = lab.chart({ title: `Орташа интенсивтік ваннаның шетінде (x = ${XS * 100} см)`, x: { label: 'z, см', min: -20, max: 20 }, y: { label: '|A|², салыстырмалы', min: 0, max: 1.05 }, series: [{ name: 'интенсивтік', color: '#1f5fd1', width: 2 }, { name: 'теориялық максимумдар d·sin θ = mλ', color: '#d2382b', width: 0, dots: true }] });
  lab.note('Екі көз бірдей жиілікпен және фазамен тербелсе (когерентті), толқындар қабаттасып, тұрақты интерференциялық көрініс береді: жол айырымы Δ = mλ болған нүктелерде тербеліс күшейеді (максимум), Δ = (m + ½)λ болғанда толқындар бірін-бірі сөндіреді — су беті тыныш қалатын сызықтар пайда болады. Жазық толқын саңылаудан өткенде саңылаудың әр нүктесі екінші реттік толқындардың көзі болады (Гюйгенс принципі) — толқын саңылаудың артындағы «көлеңке» аймағына да таралады (дифракция). Саңылау тар болған сайын (d ~ λ) дифракция күштірек: бірінші минимумның бағыты sin θ = λ/d.');

  // ---------- ванна, су беті ----------
  const frame = lab.MAT.painted(0x3a4249, 0.5);
  for (const [w, d, x, z] of [[TW + 0.03, 0.015, 0, TD / 2 + 0.0075], [TW + 0.03, 0.015, 0, -TD / 2 - 0.0075], [0.015, TD, TW / 2 + 0.0075, 0], [0.015, TD, -TW / 2 - 0.0075, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), frame); b.position.set(x, Y, z); lab.add(b); }
  const glassB = new THREE.Mesh(new THREE.BoxGeometry(TW, 0.004, TD), lab.MAT.glass('low')); glassB.position.set(0, Y - 0.012, 0); lab.add(glassB);
  for (const [x, z] of [[-0.28, -0.18], [0.28, -0.18], [-0.28, 0.18], [0.28, 0.18]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, Y - TABLE_Y - 0.015, 12), lab.MAT.metal('steel')); l.position.set(x, (Y + TABLE_Y - 0.015) / 2, z); lab.add(l); }
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(TW + 0.1, TD + 0.1), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.9 })); screen.rotation.x = -Math.PI / 2; screen.position.set(0, TABLE_Y + 0.002, 0); lab.add(screen);
  const geo = new THREE.PlaneGeometry(TW, TD, NX, NZ); geo.rotateX(-Math.PI / 2);
  const N = geo.attributes.position.count, col = new Float32Array(N * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const water = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.0, transparent: true, opacity: 0.95 })); water.position.y = Y; lab.add(water);
  const Are = new Float32Array(N), Aim = new Float32Array(N);
  // вибратор, көздер, тосқауыл
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, TD - 0.02), lab.MAT.metal('aluminum')); lab.add(bar);
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 20), lab.MAT.painted(0x1f5fd1, 0.5)); lab.add(motor);
  const dippers = [0, 1].map(() => { const g = new THREE.Group(); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.04, 8), lab.MAT.metal('steel')); rod.position.y = 0.02; g.add(rod); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.005, 16, 12), lab.MAT.plastic(0xd2382b, 0.4)); g.add(ball); lab.add(g); return g; });
  const plane = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, TD - 0.03), lab.MAT.plastic(0xd2382b, 0.4)); lab.add(plane);
  const walls = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.02, 1), lab.MAT.painted(0x6b7780, 0.5)); lab.add(m); return m; });
  const lampG = new THREE.Group(); lampG.position.set(0, Y + 0.95, 0); lab.add(lampG);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.05, 24, 1, true), lab.MAT.painted(0xe9ecef, 0.5)); lampG.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff3c4 })); bulb.position.y = -0.02; lampG.add(bulb);
  lab.tag(lampG, 'Стробоскоптық шам', new THREE.Vector3(0, 0.05, 0));
  const dT = lab.tag(new THREE.Object3D(), '', new THREE.Vector3());
  const rul = I.ruler({ length: 0.3, width: 0.02, vertical: false }); rul.group.position.set(-0.15, Y + 0.016, TD / 2 + 0.03); lab.add(rul.group);
  let t = 0;
  function build() {
    const lam = P.lam / 1000, d = P.d / 1000, pos = geo.attributes.position;
    for (let i = 0; i < N; i++) { const [re, im] = rippleAmp(pos.getX(i), pos.getZ(i), P.mode, d, lam, WALL); Are[i] = re; Aim[i] = im; }
    const two = P.mode === 'two'; bar.visible = motor.visible = true; dippers.forEach((g) => (g.visible = two)); plane.visible = !two;
    const src = rippleSources(P.mode, d, lam, WALL);
    if (two) { src.forEach(([x, z], i) => dippers[i].position.set(x, Y + 0.002, z)); bar.position.set(-0.22, Y + 0.045, 0); motor.position.set(-0.22, Y + 0.06, 0); dT.set(`d = ${P.d} мм`); dT.offset.set(-0.22, Y + 0.08, 0); }
    else { plane.position.set(-0.27, Y + 0.004, 0); bar.position.set(-0.27, Y + 0.03, 0); motor.position.set(-0.27, Y + 0.05, 0); dT.set(P.mode === 'slit' ? `саңылау d = ${P.d} мм` : 'Гюйгенс: 7 екінші реттік көз'); dT.offset.set(WALL, Y + 0.05, 0); }
    walls.forEach((w, s) => { w.visible = !two; const L = TD / 2 - d / 2; w.scale.z = Math.max(0.001, L); w.position.set(WALL, Y + 0.004, (s ? 1 : -1) * (d / 2 + L / 2)); });
    // интенсивтік графигі
    const a = []; let mx = 0; for (let z = -0.2; z <= 0.2001; z += 0.002) { const [re, im] = rippleAmp(XS, z, P.mode, d, lam, WALL); const I2 = re * re + im * im; mx = Math.max(mx, I2); a.push([z * 100, I2]); } ch.set(0, a.map(([z, v]) => [z, v / mx]));
    const mk = []; if (two) { for (let m = -Math.floor(d / lam); m <= Math.floor(d / lam); m++) { const s = (m * lam) / d; if (Math.abs(s) < 1) { const z = (XS + 0.22) * Math.tan(Math.asin(s)); if (Math.abs(z) <= 0.2) mk.push([z * 100, 1]); } } } else if (lam < d) { const s = lam / d, z = (XS - WALL) * Math.tan(Math.asin(s)); if (z <= 0.2) mk.push([z * 100, 0], [-z * 100, 0]); }
    ch.set(1, mk); ch.config({ title: `Орташа интенсивтік ваннаның шетінде (x = ${XS * 100} см)`, x: { label: 'z, см', min: -20, max: 20 }, y: { label: '|A|², салыстырмалы', min: 0, max: 1.05 } });
  }
  lab.onStep((dt) => {
    t += dt; const w = 2 * Math.PI * 1.2, c = Math.cos(w * t), s = Math.sin(w * t), pos = geo.attributes.position;
    for (let i = 0; i < N; i++) { const v = Are[i] * c + Aim[i] * s; pos.setY(i, v * 0.0025); const b = Math.max(0, Math.min(1, 0.55 + 0.45 * v)); const bb = b * b; col[3 * i] = 0.03 + 0.8 * bb; col[3 * i + 1] = 0.12 + 0.8 * bb; col[3 * i + 2] = 0.25 + 0.75 * b; }
    pos.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
    dippers.forEach((g) => (g.position.y = Y + 0.002 + 0.002 * Math.sin(w * t))); plane.position.y = Y + 0.004 + 0.002 * Math.sin(w * t);
  });
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0, Y, 0), r: 0.75, th: 0, ph: 0.02 });
  build(); lab.play();
}
