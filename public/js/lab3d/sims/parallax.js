// Параллакс әдісі: жылдық параллакс (r = 1/p, пк) және горизонталь параллакс (D = R⊕ / sin p) — physics.js: parallaxDist, horizDist.
// Көрсету масштабсыз: бұрыштар мыңдаған есе үлкейтілген; жұлдыздың ығысуы телескоп мониторында көрсетіледі.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { parallaxDist, horizDist } from '../physics.js';

const STARS = { proxima: ['Проксима Центавра', 0.768], sirius: ['Сириус', 0.379], altair: ['Альтаир', 0.195], vega: ['Вега', 0.130], custom: ['Өз жұлдызым', null] };
const BODIES = { moon: ['Ай', 3420], venus: ['Шолпан (ең жақын кезде)', 31], mars: ['Марс (ұлы қарсы тұру)', 23], sun: ['Күн', 8.8] }; // p, ″
const C0 = new THREE.Vector3(0, TABLE_Y + 0.4, 0.05), RO = 0.16;

export const meta = {
  title: 'Параллакс: жұлдыздарға дейінгі қашықтық',
  view: { target: new THREE.Vector3(0.1, TABLE_Y + 0.36, -0.05), r: 1.1, th: 0.0, ph: 1.28 },
  tip: 'Жер Күнді айналғанда жақын жұлдыз алыстағы жұлдыздар фонында жылжиды (мониторға қара) · жарты жылдағы ығысудың жартысы — p',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Әдіс', value: 'annual', options: [['annual', 'Жылдық параллакс (жұлдыздар)'], ['horiz', 'Горизонталь параллакс (Күн жүйесі)']] },
    { type: 'select', key: 'star', when: (p) => p.mode === 'annual', label: 'Жұлдыз', value: 'proxima', options: Object.keys(STARS).map((k) => [k, STARS[k][0]]) },
    { type: 'range', key: 'p', when: (p) => p.mode === 'annual' && p.star === 'custom', label: 'Өз жұлдызымның параллаксы p', min: 0.05, max: 1, step: 0.05, value: 0.5, unit: '″', digits: 2 },
    { type: 'select', key: 'body', when: (p) => p.mode === 'horiz', label: 'Күн жүйесіндегі дене', value: 'moon', options: Object.keys(BODIES).map((k) => [k, BODIES[k][0]]) },
  ], () => build());
  let ready = false;
  const pS = () => (P.star === 'custom' ? P.p : STARS[P.star][1]);
  const S = { t: 0 };
  lab.readouts([
    { key: 'p', label: 'Параллакс p', unit: '″', digits: 3 },
    { key: 'pc', label: 'Қашықтық r = 1/p', unit: 'пк', digits: 2 },
    { key: 'ly', label: 'Жарық жылымен', unit: 'ж. ж.', digits: 2 },
    { key: 'km', label: 'Километрмен' },
    { key: 'sh', label: 'Жұлдыздың қазіргі ығысуы (p·cos φ)', unit: '″', digits: 3 },
  ], () => {
    if (P.mode === 'annual') { const p = pS(), q = parallaxDist(p); return { p, pc: q.pc, ly: q.ly, km: `${fmt(q.km / 1e13, 2)}·10¹³ км`, sh: p * Math.cos(S.t) }; }
    const p = BODIES[P.body][1], D = horizDist(p); return { p, pc: null, ly: null, km: D > 1e6 ? `${fmt(D / 1e6, 1)} млн км` : `${fmt(D, 0)} км`, sh: null };
  });
  lab.charts();
  const ch = lab.chart({ title: 'Қашықтықтың параллаксқа тәуелділігі r = 1/p', x: { label: 'p, ″', min: 0, max: 1 }, y: { label: 'r, пк', min: 0, max: 10 }, series: [{ name: 'r = 1/p', color: '#8a94a0', width: 2 }, { name: 'жұлдыздар', color: '#1f5fd1', width: 0, dots: true }, { name: 'таңдалған', color: '#d2382b', width: 0, dots: true }] });
  const th = []; for (let p = 0.1; p <= 1.001; p += 0.01) th.push([p, 1 / p]); ch.set(0, th);
  ch.set(1, Object.values(STARS).filter((s) => s[1]).map((s) => [s[1], 1 / s[1]]));
  lab.note('Жер Күнді айналғанда жақын жұлдыз алыстағы «қозғалмайтын» жұлдыздардың фонында жыл бойы кішкене эллипс сызады. Жер орбитасының радиусы (1 а.б.) жұлдыздан p бұрышпен көрінеді — бұл жылдық параллакс. p = 1″ болатын қашықтық — 1 парсек (пк) ≈ 3,26 жарық жылы ≈ 3,09·10¹³ км, сондықтан r = 1/p. Ең жақын жұлдыз Проксима Центавраның өзінде p < 1″ — параллаксты алғаш 1838 ж. Бессель өлшеді. Күн жүйесі денелері үшін базис ретінде Жер радиусы алынады: горизонталь параллакс p — дененің көкжиектегі кезінде Жер радиусының көріну бұрышы, D = R⊕/sin p.');

  // ---------- ғарыш ----------
  const dome = I.spaceDome({ R: 0.85, center: new THREE.Vector3(0, TABLE_Y + 0.42, -0.1), stars: 500, seed: 33 }); lab.add(dome.group);
  const ann = new THREE.Group(), hor = new THREE.Group(); lab.add(ann); lab.add(hor);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.022, 32, 24), new THREE.MeshBasicMaterial({ map: lab.MAT.planetTexture('sun') })); sun.position.copy(C0); ann.add(sun);
  const sunL = new THREE.PointLight(0xfff2d8, 1.2, 0, 0); sunL.position.copy(C0); ann.add(sunL);
  const orbG = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 129 }, (_, i) => new THREE.Vector3(Math.cos((i / 128) * Math.PI * 2) * RO, 0, Math.sin((i / 128) * Math.PI * 2) * RO)));
  const orb = new THREE.Line(orbG, new THREE.LineDashedMaterial({ color: 0x8fa3b5, dashSize: 0.015, gapSize: 0.012 })); orb.computeLineDistances(); orb.position.copy(C0); ann.add(orb);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(0.012, 32, 24), new THREE.MeshStandardMaterial({ map: lab.MAT.planetTexture('earth'), roughness: 0.8 })); ann.add(earth);
  const ghosts = [-1, 1].map((s) => { const g = new THREE.Mesh(new THREE.SphereGeometry(0.009, 24, 16), new THREE.MeshStandardMaterial({ map: lab.MAT.planetTexture('earth'), transparent: true, opacity: 0.45 })); g.position.copy(C0).add(new THREE.Vector3(s * RO, 0, 0)); ann.add(g); return g; });
  const glowT = lab.MAT.drawTexture(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,236,200,0.9)'); g.addColorStop(1, 'rgba(255,220,160,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); star.scale.setScalar(0.05); ann.add(star);
  const starT = lab.tag(star, '', new THREE.Vector3(0, 0.04, 0));
  const lines = [0, 1, 2, 3].map((i) => { const b = I.beam({ color: i < 2 ? 0xffd166 : i === 2 ? 0xffffff : 0x9fb3c8, radius: 0.0009 }); ann.add(b.group); return b; });
  const arcG = new THREE.BufferGeometry(); arcG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(25 * 3), 3));
  const arc = new THREE.Line(arcG, new THREE.LineBasicMaterial({ color: 0xff8f6b })); arc.frustumCulled = false; ann.add(arc);
  const pT = lab.tag(new THREE.Object3D(), 'p', new THREE.Vector3());
  const lbl = [['Қаңтар', -1], ['Шілде', 1]].map(([t, s]) => lab.tag(ghosts[(s + 1) / 2], t, new THREE.Vector3(0, -0.025, 0)));
  const auT = lab.tag(new THREE.Object3D(), '1 а.б.', C0.clone().add(new THREE.Vector3(-RO / 2, 0.015, 0)));
  // телескоп мониторы
  const MW = 512, MH = 384, scrT = lab.MAT.drawTexture(MW, MH, (c, w, h) => { if (ready) paint(c, w, h); });
  const mon = new THREE.Group(); mon.position.set(0.36, TABLE_Y, 0.22); mon.rotation.y = -0.35; lab.add(mon);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.23, 0.015), lab.MAT.plastic(0x1b1f24, 0.4)); frame.position.y = 0.2; mon.add(frame);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.21), new THREE.MeshBasicMaterial({ map: scrT.tex })); scr.position.set(0, 0.2, 0.0081); mon.add(scr);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 12), lab.MAT.metal('aluminum')); leg.position.y = 0.045; mon.add(leg);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.01, 0.08), lab.MAT.plastic(0x1b1f24, 0.4)); base.position.y = 0.005; mon.add(base);
  lab.tag(mon, 'Телескоптағы көрініс', new THREE.Vector3(0, 0.34, 0));
  let bg = []; { let sd = 91; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 70; i++) bg.push([r(), r(), 0.6 + r() * 1.6]); }
  // горизонталь параллакс
  const RE = 0.05, E0 = new THREE.Vector3(-0.2, TABLE_Y + 0.38, -0.1);
  const earth2 = new THREE.Mesh(new THREE.SphereGeometry(RE, 48, 32), new THREE.MeshStandardMaterial({ map: lab.MAT.planetTexture('earth'), roughness: 0.8 })); earth2.position.copy(E0); hor.add(earth2);
  const hl = new THREE.DirectionalLight(0xffffff, 1.0); hl.position.set(1, 1, 1); hor.add(hl);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.02, 32, 24), new THREE.MeshStandardMaterial({ map: lab.MAT.planetTexture('moon'), roughness: 0.9 })); hor.add(body);
  const bT = lab.tag(body, '', new THREE.Vector3(0, 0.04, 0));
  const obs = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.014, 12), new THREE.MeshStandardMaterial({ color: 0xd2382b })); hor.add(obs);
  lab.tag(obs, 'бақылаушы (дене көкжиекте)', new THREE.Vector3(0, 0.045, 0));
  const hlines = [0, 1, 2].map((i) => { const b = I.beam({ color: i === 0 ? 0xffd166 : i === 1 ? 0xffffff : 0x9fb3c8, radius: 0.0009 }); hor.add(b.group); return b; });
  const harcG = new THREE.BufferGeometry(); harcG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(25 * 3), 3));
  const harc = new THREE.Line(harcG, new THREE.LineBasicMaterial({ color: 0xff8f6b })); harc.frustumCulled = false; hor.add(harc);
  const hpT = lab.tag(new THREE.Object3D(), 'p', new THREE.Vector3()), reT = lab.tag(new THREE.Object3D(), 'R⊕', new THREE.Vector3());
  const MAP = { moon: 'moon', venus: 'moon', mars: 'mars', sun: 'sun' }, COLB = { moon: 0xffffff, venus: 0xfff0c8, mars: 0xffffff, sun: 0xffffff };

  let SP = C0.clone();
  function setArc(g, c, a, b, r) { const u = a.clone().sub(c).normalize(), v = b.clone().sub(c).normalize(), ang = u.angleTo(v), ax = u.clone().cross(v).normalize(), pos = g.attributes.position; for (let i = 0; i < 25; i++) { const q = u.clone().applyAxisAngle(ax, (ang * i) / 24).multiplyScalar(r).add(c); pos.setXYZ(i, q.x, q.y, q.z); } pos.needsUpdate = true; }
  function build() {
    const a = P.mode === 'annual'; ann.visible = a; hor.visible = !a;
    [pT, starT, auT, ...lbl].forEach((t) => (t.hidden = !a)); [hpT, reT, bT].forEach((t) => (t.hidden = a));
    if (a) {
      const p = pS(), D = 0.25 + 0.3 * (0.13 / p) / (0.13 / p + 0.6); // үлкейтілген масштаб: алыс жұлдыз әрі
      SP = C0.clone().add(new THREE.Vector3(0, 0.03, -D)); star.position.copy(SP);
      starT.set(`${P.star === 'custom' ? 'Жұлдыз' : STARS[P.star][0]} · r = ${fmt(1 / p, 2)} пк`);
      lines[0].set(ghosts[0].position, SP, 0.7); lines[1].set(ghosts[1].position, SP, 0.7); lines[2].set(C0, SP, 0.35);
      setArc(arcG, SP, C0, ghosts[0].position, 0.09); pT.offset.copy(SP).add(ghosts[0].position.clone().sub(SP).normalize().add(C0.clone().sub(SP).normalize()).normalize().multiplyScalar(0.11));
      ch.set(2, [[p, 1 / p]]);
    } else {
      const k = P.body, p = BODIES[k][1], Dv = { moon: 0.3, venus: 0.42, mars: 0.5, sun: 0.6 }[k];
      body.material.map = lab.MAT.planetTexture(MAP[k]); body.material.color.set(COLB[k]); body.material.emissive = new THREE.Color(k === 'sun' ? 0xffaa33 : 0x000000); body.material.needsUpdate = true;
      body.scale.setScalar(k === 'sun' ? 2 : k === 'moon' ? 0.8 : 0.6);
      const B = E0.clone().add(new THREE.Vector3(Dv, 0, 0)); body.position.copy(B);
      const O = E0.clone().add(new THREE.Vector3(0, RE, 0)); obs.position.copy(O).add(new THREE.Vector3(0, 0.007, 0));
      // бақылаушы нүктесі: B-ден жанама (дене көкжиекте) ≈ жоғарғы нүкте (сол модельде)
      hlines[0].set(O, B, 0.8); hlines[1].set(E0, B, 0.5); hlines[2].set(E0, O, 0.6);
      setArc(harcG, B, E0, O, 0.08); hpT.offset.copy(B).add(new THREE.Vector3(-0.1, 0.012, 0)); reT.offset.copy(E0).add(new THREE.Vector3(-0.012, RE / 2, 0));
      bT.set(`${BODIES[k][0]} · p = ${fmt(p, 1)}″`);
      ch.set(2, []);
    }
  }
  function drawMon() { scrT.redraw(); }
  function paint(c, w, h) {
    {
      c.fillStyle = '#04060c'; c.fillRect(0, 0, w, h);
      if (P.mode !== 'annual') { c.fillStyle = '#9fb3c8'; c.font = '600 26px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.fillText('Горизонталь параллакс:', w / 2, h / 2 - 20); c.fillText('D = R⊕ / sin p', w / 2, h / 2 + 20); return; }
      bg.forEach(([x, y, s]) => { c.fillStyle = 'rgba(220,230,255,0.85)'; c.beginPath(); c.arc(x * w, y * h, s, 0, 7); c.fill(); });
      const p = pS(), A = (w * 0.38) * p; // ығысу амплитудасы — p-ға пропорционал (үлкейтілген)
      const cx = w / 2, cy = h / 2;
      c.strokeStyle = 'rgba(255,143,107,0.5)'; c.setLineDash([6, 6]); c.lineWidth = 2; c.beginPath(); c.ellipse(cx, cy, A, A * 0.25, 0, 0, 7); c.stroke(); c.setLineDash([]);
      const x = cx - A * Math.cos(S.t), y = cy + A * 0.25 * Math.sin(S.t);
      const g = c.createRadialGradient(x, y, 0, x, y, 16); g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(1, 'rgba(255,230,190,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 16, 0, 7); c.fill();
      c.strokeStyle = '#ff8f6b'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - A, h - 40); c.lineTo(cx + A, h - 40); c.stroke();
      c.fillStyle = '#ffd1c2'; c.font = '600 22px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.fillText(`2p = ${fmt(2 * p, 3)}″`, cx, h - 12);
      c.fillStyle = '#8d9db0'; c.font = '18px "IBM Plex Sans", sans-serif'; c.fillText('ығысу мыңдаған есе үлкейтілген', cx, 26);
    }
  }
  let acc = 0;
  lab.onStep((dt) => { S.t += dt * 0.8; if (P.mode === 'annual') { earth.position.copy(C0).add(new THREE.Vector3(-Math.cos(S.t) * RO, 0, Math.sin(S.t) * RO)); earth.rotation.y += dt * 2; lines[3].set(earth.position, SP, 0.5); } acc += dt; if (acc > 1 / 20) { acc = 0; drawMon(); } });
  lab.view('Телескоп мониторы', { target: new THREE.Vector3(0.36, TABLE_Y + 0.2, 0.22), r: 0.5, th: -0.35, ph: 1.5 });
  ready = true; build(); earth.position.copy(C0).add(new THREE.Vector3(-RO, 0, 0)); lines[3].set(earth.position, SP, 0.5); drawMon(); lab.play();
}
