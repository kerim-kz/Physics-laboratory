// Шеңбер бойымен бірқалыпты қозғалыс: тегіс (ауа жастықты) үстел бетінде шайба жіппен айналмалы білікке байланған.
// Жіптің керілу күші центрге тартқыш үдеу береді: T = mv²/R. «Жіпті қию» — шайба жанама бойымен түзу сызықпен ұшады (инерция).
// Жорамалдар: шайба массасы 50 г, үйкеліс жоқ (ауа жастығы). Параметрлер үстел өлшеміне сай: R = 8…26 см, T = 0,5…5 с.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { circular } from '../physics.js';

export const meta = {
  title: 'Шеңбер бойымен бірқалыпты қозғалыс',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.05, 0.02), r: 1.0, th: 0.0, ph: 0.95 },
  tip: 'Көк көрсеткі — жылдамдық, қызыл — центрге тартқыш үдеу · «Жіпті қию» батырмасын басып, шайба қай бағытта ұшатынын бақыла',
};
const Y = TABLE_Y, H = Y + 0.05, RP = 0.3, MASS = 0.05;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'R', label: 'Радиус R (жіп ұзындығы)', min: 8, max: 26, step: 1, value: 20, unit: 'см', digits: 0 },
    { type: 'range', key: 'T', label: 'Период T', min: 0.5, max: 5, step: 0.1, value: 2, unit: 'с', digits: 1 },
    { type: 'check', key: 'trail', label: 'Ізін көрсету', value: true },
    { type: 'button', key: 'cut', label: 'Жіпті қию' },
  ], changed);
  const S = { phi: 0, t: 0, cut: false, p: new THREE.Vector2(), v: new THREE.Vector2(), done: false, trail: [] };
  const K = () => circular({ R: P.R / 100, T: P.T });
  lab.readouts([
    { key: 'v', label: 'Сызықтық жылдамдық v = 2πR/T', unit: 'м/с', digits: 3 },
    { key: 'w', label: 'Бұрыштық жылдамдық ω = 2π/T', unit: 'рад/с', digits: 2 },
    { key: 'nu', label: 'Айналу жиілігі ν = 1/T', unit: 'Гц', digits: 2 },
    { key: 'a', label: 'Центрге тартқыш үдеу a = v²/R', unit: 'м/с²', digits: 2 },
    { key: 'F', label: 'Жіптің керілу күші T = mv²/R (m = 50 г)', unit: 'Н', digits: 3 },
    { key: 'n', label: 'Айналым саны N', digits: 0 },
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 2 },
  ], () => { const k = K(); return { v: k.v, w: k.w, nu: k.nu, a: S.cut ? 0 : k.a, F: S.cut ? 0 : MASS * k.a, n: Math.floor(S.phi / (2 * Math.PI)), t: S.t }; });
  lab.charts();
  const ch = lab.chart({ title: 'Шайба координаталарының проекциялары', x: { label: 't, с', min: 0, window: 10 }, y: { label: 'см', sym: true, minSpan: 10 }, series: [{ name: 'x = R cos ωt', color: '#1f6feb', width: 2 }, { name: 'y = R sin ωt', color: '#d4531a', width: 2 }] });
  lab.note('Жылдамдық векторы шеңберге жанама бойымен бағытталған, ал үдеу — центрге қарай; олар әрқашан перпендикуляр. Жылдамдықтың шамасы тұрақты, бағыты ғана өзгереді. Жіп қиылғанда центрге тартқыш күш жойылады да, шайба сол сәттегі жылдамдық бағытымен (жанама бойымен) бірқалыпты түзу қозғалады.');

  // ---------- ауа жастықты үстел ----------
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(RP, RP, 0.02, 96), new THREE.MeshPhysicalMaterial({ color: 0x27445f, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }));
  plate.position.set(0, H - 0.01, 0); lab.add(plate);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(RP, 0.006, 12, 96), lab.MAT.metal('aluminum')); rim.rotation.x = Math.PI / 2; rim.position.set(0, H, 0); lab.add(rim);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4, l = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, H - 0.02 - Y, 16), lab.MAT.painted(0x2b3138, 0.4)); l.position.set(0.22 * Math.cos(a), (Y + H - 0.02) / 2, 0.22 * Math.sin(a)); lab.add(l); }
  // шеңбер белгілері (радиустар, 5 см сайын)
  const gridT = lab.MAT.drawTexture(1024, 1024, (c, w, h) => {
    c.strokeStyle = 'rgba(210,230,245,.28)'; c.lineWidth = 2;
    for (let r = 5; r <= 30; r += 5) { c.beginPath(); c.arc(w / 2, h / 2, (r / 30) * (w / 2 - 4), 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = 'rgba(220,235,250,.55)'; c.font = '600 22px sans-serif';
    for (let r = 5; r <= 25; r += 5) c.fillText(r + ' см', w / 2 + 6, h / 2 - (r / 30) * (w / 2 - 4) + 22);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.cos(a) * (w / 2 - 4), h / 2 + Math.sin(a) * (h / 2 - 4)); c.stroke(); }
  });
  const disk = new THREE.Mesh(new THREE.CircleGeometry(RP, 96), new THREE.MeshBasicMaterial({ map: gridT.tex, transparent: true, depthWrite: false })); disk.rotation.x = -Math.PI / 2; disk.position.set(0, H + 0.0005, 0); lab.add(disk);
  // айналмалы білік және жіп
  const hub = new THREE.Group(); hub.position.set(0, H, 0); lab.add(hub);
  hub.add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.02, 32), lab.MAT.metal('chrome')));
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 0.006), lab.MAT.painted(0xd2382b, 0.4)); arm.position.set(0.012, 0.013, 0); hub.add(arm);
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 32), lab.MAT.painted(0x1d232a, 0.5)); motor.position.set(0, H - 0.045, 0); lab.add(motor);
  lab.tag(hub, 'Электр қозғалтқыш білігі', new THREE.Vector3(0, 0.05, -0.02));
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, 1, 6), lab.MAT.thread()); lab.add(thread);
  const cutEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, 1, 6), lab.MAT.thread()); lab.add(cutEnd); cutEnd.visible = false;
  // шайба
  const puck = new THREE.Group(); lab.add(puck);
  puck.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 40), lab.MAT.plastic(0xe0842f, 0.35)));
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 20), lab.MAT.metal('steel')); knob.position.y = 0.011; puck.add(knob);
  lab.tag(puck, 'Шайба, m = 50 г', new THREE.Vector3(0, -0.03, 0.04));
  const arV = I.arrow({ color: 0x1f5fd1, radius: 0.003 }), arA = I.arrow({ color: 0xd2382b, radius: 0.003 }); lab.add(arV.group, arA.group);
  const vTip = new THREE.Object3D(), aTip = new THREE.Object3D(); lab.scene.add(vTip, aTip);
  const vTag = lab.tag(vTip, 'v', new THREE.Vector3(0, 0.012, 0)), aTag = lab.tag(aTip, 'a', new THREE.Vector3(0, 0.012, 0));
  // із
  const NTR = 400, trG = new THREE.BufferGeometry(); trG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NTR * 3), 3));
  const trail = new THREE.Line(trG, new THREE.LineBasicMaterial({ color: 0xffb066 })); trail.frustumCulled = false; lab.add(trail);
  const ringG = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 129 }, (_, i) => new THREE.Vector3(Math.cos((i / 128) * Math.PI * 2), 0, Math.sin((i / 128) * Math.PI * 2))));
  const ring = new THREE.Line(ringG, new THREE.LineDashedMaterial({ color: 0x9fd0ff, dashSize: 0.02, gapSize: 0.015 })); ring.computeLineDistances(); ring.position.y = H + 0.001; lab.add(ring);
  const sw = I.stopwatch ? I.stopwatch() : null; if (sw && sw.group) { sw.group.position.set(-0.4, Y, 0.27); sw.group.rotation.y = 0.4; lab.add(sw.group); }

  const posOf = () => (S.cut ? S.p.clone() : new THREE.Vector2(Math.cos(S.phi), -Math.sin(S.phi)).multiplyScalar(P.R / 100)); // x, z (жоғарыдан қарағанда сағат тіліне қарсы)
  lab.onStep((dt) => {
    if (S.done) init();
    S.t += dt;
    if (!S.cut) S.phi += ((2 * Math.PI) / P.T) * dt;
    else { S.p.addScaledVector(S.v, dt); if (S.p.length() > RP - 0.02) { S.done = true; lab.pause(); } }
    const p = posOf(); ch.push(0, S.t, p.x * 100); ch.push(1, S.t, -p.y * 100);
    S.trail.push(p); if (S.trail.length > NTR) S.trail.shift();
  });
  lab.onFrame(() => {
    const p = posOf(), k = K(), w3 = new THREE.Vector3(p.x, H + 0.006, p.y);
    puck.position.copy(w3);
    hub.rotation.y = S.cut ? hub.rotation.y : S.phi;
    const c = new THREE.Vector3(0, H + 0.013, 0), tip = w3.clone().setY(H + 0.013);
    if (!S.cut) { thread.visible = true; thread.position.copy(c).lerp(tip, 0.5); thread.scale.y = c.distanceTo(tip); thread.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().sub(c).normalize()); cutEnd.visible = false; }
    else { thread.visible = false; }
    const t = S.cut ? new THREE.Vector3(S.v.x, 0, S.v.y).normalize() : new THREE.Vector3(-Math.sin(S.phi), 0, -Math.cos(S.phi));
    const o = w3.clone().add(new THREE.Vector3(0, 0.012, 0)), tv = t.multiplyScalar(Math.min(0.14, 0.04 + 0.05 * k.v));
    arV.set(o, tv, 1); vTip.position.copy(o).add(tv);
    const inw = new THREE.Vector3(-p.x, 0, -p.y).normalize();
    const ta = inw.multiplyScalar(Math.min(0.14, 0.03 + 0.006 * k.a)); arA.set(o, ta, 1); aTip.position.copy(o).add(ta);
    arA.group.visible = arA.group.visible && !S.cut; aTag.hidden = S.cut; vTag.hidden = false;
    const arr = trG.attributes.position.array, n = P.trail ? S.trail.length : 0;
    for (let i = 0; i < n; i++) { arr[i * 3] = S.trail[i].x; arr[i * 3 + 1] = H + 0.002; arr[i * 3 + 2] = S.trail[i].y; }
    trG.attributes.position.needsUpdate = true; trG.setDrawRange(0, n);
    ring.scale.set(P.R / 100, 1, P.R / 100); ring.visible = !S.cut;
    if (sw && sw.set) sw.set(S.t);
  });
  function init() { S.phi = 0; S.t = 0; S.cut = false; S.done = false; S.trail = []; ch.clear(); }
  function changed(key) {
    if (key === 'cut') {
      if (S.cut) return;
      const k = K(), p = posOf(); S.p.copy(p); S.v.set(-Math.sin(S.phi), -Math.cos(S.phi)).multiplyScalar(k.v); S.cut = true; lab.play(); return;
    }
    if (key === 'R' && S.cut) init();
  }
  lab.onReset(init);
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0, H, 0), r: 0.9, th: 0.0, ph: 0.02 });
  init(); lab.play();
}
