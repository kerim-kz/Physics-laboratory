// Ай фазалары: Ай Жерді айналады (синодтық ай 29,53 тәулік), Күн жарығы +x жақтан параллель түседі. Ай мен Жердің
// жарты шары әрқашан жарықталған; Жерден қарағанда жарықталған бөліктің көрінетін үлесі k = (1 − cos θ)/2, θ = 2π·t/T_син.
// Өлшемдер мен қашықтықтар масштабсыз (көрнекілік үшін). Ай Жерге әрқашан бір жағымен қарайды (синхронды айналу).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';

const SYN = 29.53, NAMES = ['Жаңа ай', 'Өспелі орақ ай', 'Бірінші ширек', 'Өспелі толысқан ай', 'Толған ай', 'Кемімелі толысқан ай', 'Соңғы ширек', 'Кемімелі орақ ай'];
const phaseName = (f) => NAMES[Math.floor(((f + 1 / 16) % 1) * 8)];
const C0 = new THREE.Vector3(-0.08, TABLE_Y + 0.46, -0.05), RD = 0.45, RO = 0.25;

export const meta = {
  title: 'Ай фазалары',
  view: { target: C0.clone().add(new THREE.Vector3(0.12, -0.06, 0)), r: 1.25, th: 0.0, ph: 0.75 },
  tip: 'Оң жақтағы экран — Айдың Жерден көрінісі · Ай орбитада қай жерде тұрғанда толған ай, жаңа ай болатынын бақыла · Айды тінтуірмен сүйреп орнын өзгертуге болады',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'speed', label: 'Жылдамдық (тәулік / секунд)', min: 0.5, max: 8, step: 0.5, value: 3, digits: 1 },
    { type: 'button', key: 'p0', label: 'Жаңа ай' },
    { type: 'button', key: 'p1', label: 'Бірінші ширек' },
    { type: 'button', key: 'p2', label: 'Толған ай' },
    { type: 'button', key: 'p3', label: 'Соңғы ширек' },
  ], (k) => { if (k && k[0] === 'p' && k.length === 2) { S.day = (+k[1] * SYN) / 4; lab.pause(); place(); } });
  const S = { day: 3 };
  lab.readouts([
    { key: 'day', label: 'Синодтық айдың күні', unit: 'тәулік', digits: 1 },
    { key: 'name', label: 'Фаза' },
    { key: 'ill', label: 'Жарықталған бөлігі (Жерден)', unit: '%', digits: 0 },
    { key: 'ang', label: 'Күн–Жер–Ай бұрышы', unit: '°', digits: 0 },
  ], () => { const f = S.day / SYN; return { day: S.day, name: phaseName(f), ill: ((1 - Math.cos(2 * Math.PI * f)) / 2) * 100, ang: Math.abs(180 - ((f * 360 + 180) % 360)) }; });
  lab.charts();
  const ch = lab.chart({ title: 'Айдың жарықталған бөлігі k(t) = (1 − cos 2πt/T)/2', x: { label: 't, тәулік', min: 0, max: SYN }, y: { label: 'k, %', min: 0, max: 100 }, series: [{ name: 'теория', color: '#8a94a0', width: 1.5, dash: [5, 4] }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  ch.set(0, Array.from({ length: 119 }, (_, i) => { const t = (i / 118) * SYN; return [t, ((1 - Math.cos((2 * Math.PI * t) / SYN)) / 2) * 100]; }));
  lab.note('Ай өзі жарық шығармайды — Күн жарығын шағылдырады. Айдың Күнге қараған жарты шары әрқашан жарық, бірақ Жерден бұл жарты шардың әртүрлі бөлігі көрінеді. Ай Күн мен Жердің арасында болғанда — жаңа ай (көрінбейді), Жердің арғы жағында — толған ай. Фазалардың толық циклі — синодтық ай ≈ 29,5 тәулік. Солтүстік жарты шарда өспелі Айдың оң жағы жарық («Р» әрпіне ұқсайды), кемімелі Айдың — сол жағы («С»). Масштаб сақталмаған: шын мәнінде Ай Жерден 30 Жер диаметріндей қашықта.');

  // ---------- ғарыш күмбезі, Күн ----------
  const dome = I.spaceDome({ R: RD, center: C0, stars: 320, seed: 21 }); lab.add(dome.group);
  const sunPos = C0.clone().add(new THREE.Vector3(RD * 0.86, 0, 0));
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.035, 32, 24), new THREE.MeshBasicMaterial({ map: lab.MAT.planetTexture('sun') })); sun.position.copy(sunPos); lab.add(sun);
  const glowT = lab.MAT.drawTexture(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,220,120,0.9)'); g.addColorStop(0.4, 'rgba(255,180,60,0.35)'); g.addColorStop(1, 'rgba(255,160,40,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(0.16); glow.position.copy(sunPos); lab.add(glow);
  lab.tag(sun, 'Күн (жарық осы жақтан)', new THREE.Vector3(0, 0.06, 0));
  for (let k = 0; k < 5; k++) { const a = I.arrow({ color: 0xffd65e, radius: 0.0015 }); a.set(sunPos.clone().add(new THREE.Vector3(-0.06, -0.16 + k * 0.08, 0.02)), new THREE.Vector3(-1, 0, 0), 0.08); lab.add(a.group); }

  // ---------- Күнмен ғана жарықталатын материал ----------
  const lit = (tex) => new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, sun: { value: sunPos } },
    vertexShader: 'varying vec3 vN; varying vec3 vW; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 sun; varying vec3 vN; varying vec3 vW; varying vec2 vUv; void main(){ vec3 d = normalize(sun - vW); float k = max(dot(normalize(vN), d), 0.0); vec3 c = texture2D(map, vUv).rgb * (0.025 + 1.15 * k); gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(0.05, 48, 32), lit(lab.MAT.planetTexture('earth'))); earth.position.copy(C0); earth.rotation.z = 0.41; lab.add(earth);
  lab.tag(earth, 'Жер', new THREE.Vector3(0, -0.08, 0));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.02, 40, 28), lit(lab.MAT.planetTexture('moon'))); lab.add(moon);
  const mT = lab.tag(moon, 'Ай', new THREE.Vector3(0, 0.04, 0));
  const orbit = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 128 }, (_, i) => { const a = (i / 128) * Math.PI * 2; return C0.clone().add(new THREE.Vector3(RO * Math.cos(a), 0, -RO * Math.sin(a))); })), new THREE.LineDashedMaterial({ color: 0x5a6b80, dashSize: 0.01, gapSize: 0.008 })); orbit.computeLineDistances(); lab.add(orbit);
  // фаза белгілері орбитада
  [['Жаңа ай', 0], ['I ширек', 1], ['Толған ай', 2], ['Соңғы ширек', 3]].forEach(([n, q]) => { const a = (q * Math.PI) / 2, o = new THREE.Object3D(); o.position.copy(C0).add(new THREE.Vector3((RO + 0.06) * Math.cos(a), -0.03, -(RO + 0.06) * Math.sin(a))); lab.add(o); lab.tag(o, n, new THREE.Vector3()); });
  // Жерден Айға бағыт (бақылаушының көру сызығы)
  const sight = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineDashedMaterial({ color: 0x9fd0ff, dashSize: 0.008, gapSize: 0.006 })); sight.frustumCulled = false; lab.add(sight);
  lab.draggable(moon, { normal: new THREE.Vector3(0, 1, 0), onDrag(p) { const a = Math.atan2(-(p.z - C0.z), p.x - C0.x); S.day = ((((a / (2 * Math.PI)) % 1) + 1) % 1) * SYN; place(); } });

  // ---------- «Жерден көрінісі» экраны ----------
  const mon = new THREE.Group(); mon.position.set(0.52, TABLE_Y, 0.16); mon.rotation.y = -0.35; lab.add(mon);
  const scr = lab.MAT.drawTexture(512, 512, (c, w, h, f = 0.1) => {
    c.fillStyle = '#04060c'; c.fillRect(0, 0, w, h);
    const R = w * 0.36, cx = w / 2, cy = h / 2 + 10, th = 2 * Math.PI * f, k = Math.cos(th);
    c.fillStyle = '#1a1c20'; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill(); // «күлгін» жарық (Жерден шағылған)
    c.save(); c.beginPath();
    const right = f < 0.5; // өспелі — оң жағы жарық
    c.arc(cx, cy, R, -Math.PI / 2, Math.PI / 2, !right); // жарық жарты шеңбер
    c.ellipse(cx, cy, Math.max(0.5, R * Math.abs(k)), R, 0, Math.PI / 2, -Math.PI / 2, (k > 0) === right);
    c.closePath(); c.clip();
    const g = c.createRadialGradient(cx - R * 0.2, cy - R * 0.2, R * 0.1, cx, cy, R); g.addColorStop(0, '#f2f0e6'); g.addColorStop(1, '#c9c6ba'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(120,118,110,0.45)'; [[-0.3, -0.25, 0.22], [0.15, -0.35, 0.16], [0.25, 0.1, 0.2], [-0.1, 0.25, 0.12], [-0.4, 0.15, 0.1]].forEach(([x, y, r]) => { c.beginPath(); c.arc(cx + x * R, cy + y * R, r * R, 0, 7); c.fill(); });
    c.restore();
    c.fillStyle = '#e8ecef'; c.font = '600 34px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.fillText('Жерден көрінісі', w / 2, 44);
    c.font = '700 32px "IBM Plex Sans", sans-serif'; c.fillStyle = '#ffd65e'; c.fillText(phaseName(f), w / 2, h - 22);
  });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.014), lab.MAT.painted(0x1d2226, 0.4)); frame.position.y = 0.2; mon.add(frame);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ map: scr.tex })); face.position.set(0, 0.2, 0.0075); mon.add(face);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 12), lab.MAT.metal('steel')); leg.position.y = 0.045; mon.add(leg);
  const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.008, 32), lab.MAT.painted(0x1d2226, 0.4)); ft.position.y = 0.004; mon.add(ft);

  let lastF = -1;
  function place() {
    const f = S.day / SYN, a = 2 * Math.PI * f;
    moon.position.copy(C0).add(new THREE.Vector3(RO * Math.cos(a), 0, -RO * Math.sin(a)));
    moon.rotation.y = a + Math.PI; // синхронды айналу: бір жағы Жерге қарайды
    sight.geometry.setFromPoints([C0, moon.position]); sight.computeLineDistances();
    if (Math.abs(f - lastF) > 0.004) { lastF = f; scr.redraw(f); }
    ch.set(1, [[S.day, ((1 - Math.cos(a)) / 2) * 100]]);
  }
  lab.onStep((dt) => { S.day = (S.day + P.speed * dt) % SYN; place(); });
  lab.view('Жоғарыдан (солтүстіктен)', { target: C0.clone(), r: 0.75, th: 0, ph: 0.02 });
  lab.view('Экран (Жерден көрінісі)', { target: new THREE.Vector3(0.52, TABLE_Y + 0.2, 0.16), r: 0.45, th: -0.35, ph: 1.45 });
  place();
  lab.play();
}
