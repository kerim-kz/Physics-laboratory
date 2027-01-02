// Де Бройль толқындары. 1) Электрондық дифракция түтігі: электрондар жұқа графит пленкасынан өткенде экранда сақиналар пайда болады.
// λ = h/√(2meU) (релятивистік түзетусіз), Брэгг шарты 2d·sinθ = λ, сақина радиусы r = L·tg 2θ; графиттің жазықтықаралық қашықтықтары
// d₁ = 0,213 нм, d₂ = 0,123 нм, пленкадан экранға дейін L = 0,14 м (2D нұсқамен бірдей). 2) Бор орбитасындағы тұрғын толқын: 2πrₙ = nλ.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { deBroglie, ringR, E_CH, M_E } from '../physics.js';

export const meta = {
  title: 'Де Бройль толқындары: электрондардың дифракциясы',
  view: { target: new THREE.Vector3(0.02, TABLE_Y + 0.17, 0), r: 0.62, th: 0.75, ph: 1.32 },
  tip: 'Үдетуші кернеуді арттыр: сақиналар кішірейе ме, үлкейе ме? · екінші режимде Бор орбитасына неше толқын сияды?',
};
const Y = TABLE_Y, AX = Y + 0.17, D = [0.213e-9, 0.123e-9], LS = 0.14, XF = -0.02, XS = XF + LS, RB = 0.065;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Көрсету', value: 'diff', options: [['diff', 'Электрондардың графиттегі дифракциясы'], ['orbit', 'Бор орбитасындағы де Бройль толқыны']] },
    { type: 'range', key: 'U', label: 'Үдетуші кернеу U', min: 1, max: 10, step: 0.5, value: 4, unit: 'кВ', digits: 1, when: (p) => p.mode === 'diff' },
    { type: 'range', key: 'n', label: 'Орбита нөмірі n', min: 1, max: 6, step: 1, value: 3, digits: 0, when: (p) => p.mode === 'orbit' },
  ], () => apply());
  const lam = () => deBroglie(P.U * 1e3);
  lab.readouts([
    { key: 'lam', label: 'Толқын ұзындығы λ = h/√(2meU)', unit: 'пм', digits: 2 },
    { key: 'v', label: 'Электрон жылдамдығы', unit: 'Мм/с', digits: 1 },
    { key: 'r1', label: 'Ішкі сақина радиусы (d₁ = 0,213 нм)', unit: 'мм', digits: 1 },
    { key: 'r2', label: 'Сыртқы сақина радиусы (d₂ = 0,123 нм)', unit: 'мм', digits: 1 },
    { key: 'ob', label: 'Бор орбитасы' },
  ], () => {
    const l = lam();
    return P.mode === 'diff' ? { lam: l * 1e12, v: Math.sqrt((2 * E_CH * P.U * 1e3) / M_E) / 1e6, r1: ringR(l, D[0], LS) * 1000, r2: ringR(l, D[1], LS) * 1000, ob: null }
      : { lam: null, v: null, r1: null, r2: null, ob: `n = ${P.n}: rₙ = ${fmt(52.9 * P.n * P.n, 0)} пм, λₙ = ${fmt(2 * Math.PI * 52.9 * P.n, 0)} пм` };
  });
  lab.charts();
  const ch = lab.chart({ title: 'Сақиналар радиусының кернеуге тәуелділігі: r ≈ Lλ/d ∝ 1/√U', x: { label: 'U, кВ', min: 1, max: 10 }, y: { label: 'r, мм', min: 0, minSpan: 20 }, series: [{ name: 'Ішкі сақина', color: '#1f6feb', width: 2 }, { name: 'Сыртқы сақина', color: '#1aa179', width: 2 }, { name: 'Қазіргі күй', color: '#d2382b', dots: true, width: 0 }] });
  const note = lab.note('');

  // ================= дифракция түтігі =================
  const tubeG = new THREE.Group(); lab.add(tubeG);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xe1eef0, transparent: true, opacity: 0.17, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 32, 1, true), glass); neck.rotation.z = Math.PI / 2; neck.position.set(XF - 0.05, AX, 0); neck.userData.shadow = false; tubeG.add(neck);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(Math.hypot(0.05, 0.03) + 0.001, 48, 32, 0, Math.PI * 2, 0.12, Math.PI - 0.12 - 0.54), glass); bulb.rotation.z = -Math.PI / 2; bulb.position.set(XS - 0.03, AX, 0); bulb.userData.shadow = false; tubeG.add(bulb);
  // экран: колбаның алдыңғы бетіндегі люминофор (жалпақ шеңбер ретінде)
  const scr = lab.MAT.drawTexture(512, 512, (c, w, h, r1 = 0, r2 = 0) => {
    c.fillStyle = '#0b1a12'; c.fillRect(0, 0, w, h);
    const k = w / 2 / 0.05, cx = w / 2, cy = h / 2; // экран радиусы 50 мм
    const glow = (r, a, lw) => { if (r <= 0 || r * k > w / 2) return; c.strokeStyle = `rgba(140,255,170,${a})`; c.lineWidth = lw; c.shadowColor = '#8cffaa'; c.shadowBlur = 18; c.beginPath(); c.arc(cx, cy, r * k, 0, 7); c.stroke(); };
    const g0 = c.createRadialGradient(cx, cy, 0, cx, cy, 22); g0.addColorStop(0, 'rgba(170,255,190,1)'); g0.addColorStop(1, 'rgba(140,255,170,0)'); c.fillStyle = g0; c.beginPath(); c.arc(cx, cy, 22, 0, 7); c.fill();
    glow(r1, 0.85, 9); glow(r2, 0.55, 6);
    c.shadowBlur = 0; c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 2; c.font = '22px sans-serif'; c.fillStyle = 'rgba(255,255,255,.45)'; c.textAlign = 'center';
    for (let mm = 10; mm <= 40; mm += 10) { c.beginPath(); c.moveTo(cx + mm * k / 1000, cy - 8); c.lineTo(cx + mm * k / 1000, cy + 8); c.stroke(); c.fillText(mm + '', cx + (mm * k) / 1000, cy + 32); }
  });
  const screen = new THREE.Mesh(new THREE.CircleGeometry(0.05, 64), new THREE.MeshBasicMaterial({ map: scr.tex })); screen.rotation.y = Math.PI / 2; screen.position.set(XS, AX, 0); tubeG.add(screen);
  const tT = [lab.tag(screen, 'Люминофор экран (шкала — мм)', new THREE.Vector3(0, 0.07, 0))];
  // зеңбірек: катод, анод, графит пленкасы
  const cath = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 20), lab.MAT.metal('iron')); cath.rotation.z = Math.PI / 2; cath.position.set(XF - 0.14, AX, 0); tubeG.add(cath);
  const fil = new THREE.Mesh(new THREE.TorusGeometry(0.0035, 0.0008, 6, 16), new THREE.MeshStandardMaterial({ color: 0x552200, emissive: 0xff7a20, emissiveIntensity: 3 })); fil.rotation.y = Math.PI / 2; fil.position.set(XF - 0.148, AX, 0); tubeG.add(fil);
  const an = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 24, 1, true), lab.MAT.metal('aluminum')); an.rotation.z = Math.PI / 2; an.position.set(XF - 0.07, AX, 0); tubeG.add(an);
  tT.push(lab.tag(cath, 'Катод', new THREE.Vector3(0, 0.035, 0)), lab.tag(an, 'Анод', new THREE.Vector3(0, 0.035, 0)));
  const foilT = lab.MAT.drawTexture(128, 128, (c, w, h) => { c.fillStyle = '#2a2d30'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(200,210,220,.35)'; for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { const x = i * 14 + (j % 2) * 7, y = j * 12; c.beginPath(); for (let q = 0; q < 6; q++) { const a = (q * Math.PI) / 3; c.lineTo(x + 5 * Math.cos(a), y + 5 * Math.sin(a)); } c.closePath(); c.stroke(); } });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.0015, 10, 32), lab.MAT.metal('brass')); ring.rotation.y = Math.PI / 2; ring.position.set(XF, AX, 0); tubeG.add(ring);
  const foil = new THREE.Mesh(new THREE.CircleGeometry(0.0095, 32), new THREE.MeshStandardMaterial({ map: foilT.tex, transparent: true, opacity: 0.85, side: THREE.DoubleSide })); foil.rotation.y = Math.PI / 2; foil.position.set(XF, AX, 0); tubeG.add(foil);
  tT.push(lab.tag(foil, 'Графит пленкасы', new THREE.Vector3(0, -0.03, 0.01)));
  for (const [x, h] of [[XF - 0.11, AX - Y - 0.019], [XS - 0.03, AX - Y - 0.059]]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.03, h, 0.06), lab.MAT.painted(0x2b3138, 0.5)); s.position.set(x, Y + h / 2, 0); tubeG.add(s); }
  // шоқ (пленкаға дейін) және дифракцияланған конустар
  const beamM = new THREE.MeshBasicMaterial({ color: 0x6fd3ff, transparent: true, opacity: 0.6, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.13, 8), beamM); beam.rotation.z = Math.PI / 2; beam.position.set(XF - 0.07, AX, 0); tubeG.add(beam);
  const coneM = [0x8cffaa, 0x8cffaa].map((c, i) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: i ? 0.06 : 0.1, side: THREE.DoubleSide, depthWrite: false }));
  const cones = coneM.map((m) => { const c = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 48, 1, true), m); c.rotation.z = Math.PI / 2; c.userData.shadow = false; tubeG.add(c); return c; });
  const NE = 24, dummy = new THREE.Object3D(), eM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0014, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), NE); eM.frustumCulled = false; tubeG.add(eM);
  const uTag = lab.tag(new THREE.Object3D(), '', new THREE.Vector3()); uTag.obj.position.set(XF - 0.1, AX + 0.06, 0); tubeG.add(uTag.obj); tT.push(uTag);

  // ================= Бор орбитасы =================
  const orbG = new THREE.Group(); orbG.position.set(0.02, Y + 0.2, 0); lab.add(orbG);
  const panel = new THREE.Mesh(new THREE.CircleGeometry(0.2, 64), new THREE.MeshStandardMaterial({ color: 0x0d1116, roughness: 0.9 })); panel.position.z = -0.03; orbG.add(panel);
  const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.012, 32, 20), lab.MAT.painted(0xd2382b, 0.35)); orbG.add(nuc);
  const nTag = lab.tag(nuc, 'Ядро (протон)', new THREE.Vector3(0, 0.03, 0));
  const R0 = 0.11, orbit = new THREE.Mesh(new THREE.TorusGeometry(R0, 0.0008, 6, 128), new THREE.MeshBasicMaterial({ color: 0x8a94a0, transparent: true, opacity: 0.5 })); orbG.add(orbit);
  const NW = 360, wG = new THREE.BufferGeometry(); wG.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NW + 1) * 3), 3));
  const wave = new THREE.Line(wG, new THREE.LineBasicMaterial({ color: 0x6fb6ff })); orbG.add(wave);
  const tube3 = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x6fb6ff, emissive: 0x2a6fd1, emissiveIntensity: 0.7, roughness: 0.4 })); orbG.add(tube3);
  const oTag = lab.tag(new THREE.Object3D(), '', new THREE.Vector3()); oTag.obj.position.set(0, -0.17, 0); orbG.add(oTag.obj);
  const qTag = lab.tag(new THREE.Object3D(), '2πrₙ = nλ  ⇒  mvrₙ = nħ (Бордың кванттау шарты)', new THREE.Vector3()); qTag.obj.position.set(0, 0.17, 0); orbG.add(qTag.obj);

  function apply() {
    const d = P.mode === 'diff';
    tubeG.visible = d; orbG.visible = !d;
    tT.forEach((t) => { t.hidden = !d; }); [oTag, qTag, nTag].forEach((t) => { t.hidden = d; });
    note.textContent = d
      ? 'Электрон тек бөлшек емес, толқын да: оның толқын ұзындығы λ = h/p. Графит кристалындағы атом қабаттары дифракциялық тор сияқты әрекет етеді — λ шамамен атомаралық қашықтыққа тең болғандықтан сақиналар байқалады (Дэвиссон — Джермер, Дж. П. Томсон, 1927). Кернеу артқанда импульс өседі, λ кемиді де, сақиналар кішірейеді.'
      : 'Бор моделінде электрон тек де Бройль толқынының бүтін саны шеңберге сиятын орбиталарда ғана тұрақты болады: 2πrₙ = nλ. Бұл тұрғын толқын — энергиясы уақыт өте жоғалмайтын күй. Сурет сапалық: толқынның амплитудасы мен орбита радиусы масштабсыз көрсетілген, rₙ = 52,9 пм·n² — сутек атомы үшін.';
    const a = [[], [], []];
    for (let U = 1; U <= 10.001; U += 0.25) { const l = deBroglie(U * 1e3); a[0].push([U, ringR(l, D[0], LS) * 1000]); a[1].push([U, ringR(l, D[1], LS) * 1000]); }
    ch.set(0, a[0]); ch.set(1, a[1]);
    const l = lam(); ch.set(2, d ? [[P.U, ringR(l, D[0], LS) * 1000], [P.U, ringR(l, D[1], LS) * 1000]] : []);
    const r1 = ringR(l, D[0], LS), r2 = ringR(l, D[1], LS);
    scr.redraw(r1, r2);
    [r1, r2].forEach((r, i) => { cones[i].scale.set(r, LS, r); cones[i].position.set(XF + LS / 2, AX, 0); });
    uTag.set(`U = ${fmt(P.U, 1)} кВ · λ = ${fmt(l * 1e12, 1)} пм`);
    oTag.set(`n = ${P.n}: орбитаға ${P.n} толқын ұзындығы сияды`);
    if (d) lab.fly(meta.view); else lab.fly({ target: orbG.position.clone(), r: 0.75, th: 0, ph: 1.45 });
  }
  lab.onFrame((dt, t) => {
    if (P.mode === 'diff') {
      for (let i = 0; i < NE; i++) { const u = (t * 0.7 + i / NE) % 1; dummy.position.set(XF - 0.14 + u * 0.14, AX, 0); dummy.updateMatrix(); eM.setMatrixAt(i, dummy.matrix); }
      eM.instanceMatrix.needsUpdate = true; return;
    }
    const arr = wG.attributes.position.array, n = P.n, amp = 0.018, pts = [];
    for (let i = 0; i <= NW; i++) { const a = (i / NW) * Math.PI * 2, r = R0 + amp * Math.cos(n * a) * Math.cos(t * 3), z = 0; arr[i * 3] = r * Math.cos(a); arr[i * 3 + 1] = r * Math.sin(a); arr[i * 3 + 2] = z; if (i % 3 === 0) pts.push(new THREE.Vector3(arr[i * 3], arr[i * 3 + 1], 0)); }
    wG.attributes.position.needsUpdate = true;
    tube3.geometry.dispose(); tube3.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 240, 0.0022, 6, true);
  });
  lab.view('Экран', { target: new THREE.Vector3(XS, AX, 0), r: 0.2, th: Math.PI / 2 + 0.2, ph: 1.45 });
  apply(); lab.play();
}
