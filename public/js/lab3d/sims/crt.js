// Вакуумдегі электр тогы: электрондық-сәулелік түтік (нақты өлшемде). Қыздырылған катодтан шыққан электрондар анод кернеуімен
// үдетіліп (v = √(2eU/m)), ауытқытушы пластиналар арасындағы өрісте парабола бойымен, одан кейін түзу бойымен экранға ұшады.
// Өлшемдер 2D нұсқамен бірдей: пластиналар ұзындығы 4 см, арасы 1 см, пластиналардан экранға дейін 16 см. 3D-де екінші (горизонталь)
// ауытқытушы пластиналар жұбы қосылған: ұзындығы 4 см, экранға дейін 11 см.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { crtDeflect } from '../physics.js';

export const meta = {
  title: 'Вакуумдегі электр тогы: электрондық-сәулелік түтік',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.14, 0), r: 0.55, th: 1.05, ph: 1.32 },
  tip: 'Анод кернеуін және пластиналардағы кернеуді өзгерт · экрандағы жарық дақ қалай жылжиды?',
};
const Y = TABLE_Y, AX = Y + 0.14, X0 = -0.16, XP = X0 + 0.1, LP = 0.04, XQ = XP + 0.05, XS = XP + LP + 0.16, DP = 0.01;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'Ua', label: 'Үдетуші (анод) кернеу Uₐ', min: 200, max: 2000, step: 50, value: 1000, unit: 'В', digits: 0 },
    { type: 'range', key: 'Uy', label: 'Тік ауытқытушы кернеу U_y', min: -100, max: 100, step: 5, value: 40, unit: 'В', digits: 0 },
    { type: 'range', key: 'Ux', label: 'Көлденең ауытқытушы кернеу U_x', min: -100, max: 100, step: 5, value: 0, unit: 'В', digits: 0 },
    { type: 'check', key: 'sweep', label: 'U_x-ке ара тәрізді (жайма) кернеу беру', value: false },
  ], () => {});
  const S = { t: 0 };
  const ux = () => (P.sweep ? 100 * (2 * ((S.t * 0.5) % 1) - 1) : P.Ux);
  const cy = () => crtDeflect({ Ua: P.Ua, U: P.Uy }), cx = () => crtDeflect({ Ua: P.Ua, U: ux(), Ls: XS - XQ - LP });
  lab.readouts([
    { key: 'v', label: 'Электрон жылдамдығы v = √(2eUₐ/m)', unit: 'Мм/с', digits: 1 },
    { key: 'y1', label: 'Тік пластиналардан шыққандағы ығысу', unit: 'мм', digits: 2 },
    { key: 'Y', label: 'Экрандағы тік ығысу', unit: 'мм', digits: 1 },
    { key: 'X', label: 'Экрандағы көлденең ығысу', unit: 'мм', digits: 1 },
    { key: 'E', label: 'Тік пластиналар арасындағы өріс E = U_y/d', unit: 'кВ/м', digits: 1 },
    { key: 'st', label: 'Күйі' },
  ], () => { const a = cy(), b = cx(); return { v: a.v / 1e6, y1: a.hit ? null : a.y1 * 1000, Y: a.hit ? null : a.Y * 1000, X: b.hit ? null : b.Y * 1000, E: P.Uy / DP / 1000, st: a.hit || b.hit ? 'сәуле пластинаға соғылды — экранға жетпейді' : 'сәуле экранға жетеді' }; });
  lab.charts();
  const ch = lab.chart({ title: 'Экрандағы ығысудың анод кернеуіне тәуелділігі (U_y тұрақты)', x: { label: 'Uₐ, В', min: 200, max: 2000 }, y: { label: 'Y, мм', sym: true, minSpan: 10 }, series: [{ name: 'Y ∝ U_y/Uₐ', color: '#1f6feb', width: 2 }, { name: 'Қазіргі күй', color: '#d2382b', dots: true, width: 0 }] });
  lab.note('Анод кернеуі артқан сайын электрон жылдамырақ ұшады да, пластиналар арасында аз уақыт болады — ығысу азаяды: Y ∝ U_y/Uₐ. Осындай түтіктер ескі теледидар мен осциллографтарда қолданылған: көлденең пластиналарға ара тәрізді кернеу берілсе, дақ экранды жол бойымен «жазып» шығады.');

  // ---------- түтік ----------
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xdfeef0, transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
  const prof = [[0.001, X0 - 0.01], [0.02, X0], [0.02, XQ + LP + 0.005], [0.065, XS - 0.01], [0.066, XS]].map(([r, x]) => new THREE.Vector2(r, x));
  const tube = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), glass); tube.rotation.z = -Math.PI / 2; tube.position.set(0, AX, 0); tube.userData.shadow = false; lab.add(tube);
  const scrT = lab.MAT.drawTexture(512, 512, (c, w, h) => { c.fillStyle = '#0d1f14'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,220,150,.35)'; c.lineWidth = 2; const st = (w * 0.01) / 0.128; for (let i = -7; i <= 7; i++) { const p = w / 2 + i * st; c.beginPath(); c.moveTo(p, 0); c.lineTo(p, h); c.moveTo(0, p); c.lineTo(w, p); c.stroke(); } c.strokeStyle = 'rgba(160,255,190,.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); });
  const screen = new THREE.Mesh(new THREE.CircleGeometry(0.064, 64), new THREE.MeshBasicMaterial({ map: scrT.tex })); screen.rotation.y = Math.PI / 2; screen.position.set(XS + 0.0002, AX, 0); lab.add(screen);
  lab.tag(screen, 'Люминофор экран (тор — 1 см)', new THREE.Vector3(0, 0.085, 0));
  for (const [x, h] of [[X0 + 0.03, AX - Y - 0.021], [XS - 0.03, AX - Y - 0.064]]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.03, h, 0.06), lab.MAT.painted(0x2b3138, 0.5)); s.position.set(x, Y + h / 2, 0); lab.add(s); }
  // катод, анод, пластиналар
  const fil = new THREE.Mesh(new THREE.TorusGeometry(0.003, 0.0007, 6, 16), new THREE.MeshStandardMaterial({ color: 0x552200, emissive: 0xff7a20, emissiveIntensity: 3 })); fil.rotation.y = Math.PI / 2; fil.position.set(X0 + 0.008, AX, 0); lab.add(fil);
  const cath = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.012, 20), lab.MAT.metal('iron')); cath.rotation.z = Math.PI / 2; cath.position.set(X0 + 0.014, AX, 0); lab.add(cath);
  lab.tag(cath, 'Қыздырылған катод', new THREE.Vector3(-0.02, -0.03, 0));
  const an = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 24, 1, true), lab.MAT.metal('aluminum')); an.rotation.z = Math.PI / 2; an.position.set(X0 + 0.05, AX, 0); lab.add(an);
  lab.tag(an, 'Анод', new THREE.Vector3(0.01, 0.045, 0));
  const plM = lab.MAT.metal('copper');
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(LP, 0.001, 0.014), plM); p.position.set(XP + LP / 2, AX + s * DP / 2, 0); lab.add(p); }
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(LP, 0.014, 0.001), plM); p.position.set(XQ + LP / 2, AX, s * DP / 2); lab.add(p); }
  const tY = lab.tag(new THREE.Object3D().translateX(XP + LP / 2).translateY(AX), '', new THREE.Vector3(0, -0.035, 0));
  lab.scene.add(tY.obj);
  // сәуле
  const beamM = new THREE.MeshBasicMaterial({ color: 0x6fd3ff, transparent: true, opacity: 0.75 });
  let beam = new THREE.Mesh(new THREE.BufferGeometry(), beamM); lab.add(beam);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.0045, 24), new THREE.MeshBasicMaterial({ color: 0xbfffd0 })); spot.rotation.y = Math.PI / 2; lab.add(spot);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.012, 24), new THREE.MeshBasicMaterial({ color: 0x5cff8a, transparent: true, opacity: 0.35, depthWrite: false })); halo.rotation.y = Math.PI / 2; lab.add(halo);
  const NE = 40, eM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0012, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), NE); eM.frustumCulled = false; lab.add(eM);
  const dummy = new THREE.Object3D();
  // экрандағы із (жайма режимінде)
  const NT = 300, trG = new THREE.BufferGeometry(); trG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NT * 3), 3));
  const trail = new THREE.Points(trG, new THREE.PointsMaterial({ color: 0x7dff9c, size: 0.003, transparent: true, opacity: 0.7 })); trail.frustumCulled = false; lab.add(trail); const tr = [];
  // траектория: x — ось бойымен, y — тік, z — көлденең
  function path() {
    const a = cy(), b = cx(), pts = [];
    const f = (c, x0, s) => (s <= 0 ? 0 : s <= LP ? (c.a / 2) * (s / c.v) ** 2 : c.y1 + (c.vy / c.v) * (s - LP));
    let xend = XS;
    if (a.hit) xend = Math.min(xend, XP + a.xhit); if (b.hit) xend = Math.min(xend, XQ + b.xhit);
    for (let i = 0; i <= 120; i++) { const x = X0 + 0.02 + ((xend - X0 - 0.02) * i) / 120; pts.push(new THREE.Vector3(x, AX + f(a, XP, x - XP), f(b, XQ, x - XQ))); }
    return { pts, a, b, end: pts[pts.length - 1], reached: !a.hit && !b.hit };
  }
  let key = '';
  lab.onStep((dt) => { S.t += dt; });
  lab.onFrame((dt) => {
    if (!lab.clock.running) S.t += dt; // жайма кернеуі үнемі жұмыс істейді
    const k = `${P.Ua}|${P.Uy}|${fmt(ux(), 1)}`, p = path();
    if (k !== key) { key = k; beam.geometry.dispose(); beam.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.pts), 120, 0.0011, 6, false); }
    spot.visible = halo.visible = p.reached; spot.position.copy(p.end).setX(XS + 0.001); halo.position.copy(spot.position).setX(XS + 0.0008);
    if (p.reached) { tr.push(spot.position.clone()); if (tr.length > NT) tr.shift(); }
    const arr = trG.attributes.position.array; tr.forEach((v, i) => { arr[i * 3] = v.x; arr[i * 3 + 1] = v.y; arr[i * 3 + 2] = v.z; }); trG.attributes.position.needsUpdate = true; trG.setDrawRange(0, P.sweep ? tr.length : 0);
    for (let i = 0; i < NE; i++) { const u = ((S.t * 0.6 + i / NE) % 1), q = p.pts[Math.min(p.pts.length - 1, Math.floor(u * p.pts.length))]; dummy.position.copy(q); dummy.updateMatrix(); eM.setMatrixAt(i, dummy.matrix); }
    eM.instanceMatrix.needsUpdate = true;
    tY.set(`U_y = ${P.Uy} В · U_x = ${fmt(ux(), 0)} В`);
    const pt = []; for (let U = 200; U <= 2000; U += 50) { const c = crtDeflect({ Ua: U, U: P.Uy }); if (!c.hit) pt.push([U, c.Y * 1000]); } ch.set(0, pt);
    const c0 = crtDeflect({ Ua: P.Ua, U: P.Uy }); ch.set(1, c0.hit ? [] : [[P.Ua, c0.Y * 1000]]);
  });
  lab.view('Экран', { target: new THREE.Vector3(XS, AX, 0), r: 0.24, th: Math.PI / 2 + 0.25, ph: 1.4 });
  lab.view('Пластиналар', { target: new THREE.Vector3(XP + 0.04, AX, 0), r: 0.18, th: 0.2, ph: 1.4 });
  lab.play();
}
