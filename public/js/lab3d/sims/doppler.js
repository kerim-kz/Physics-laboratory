// Доплер эффектісі: қозғалатын дыбыс көзі сфералық толқын фронттарын шығарады. Алдындағы бақылаушы f' = f·c/(c − v), артындағы f' = f·c/(c + v).
// v > c болса, фронттар Мах конусын құрайды (sin θ = c/v). Дыбыс жылдамдығы c = 340 м/с. Көріністе фронттар баяулатылған:
// 400 Гц → секундына 2 фронт, c ↔ 0,12 м/с (2D нұсқамен бірдей қатынаста).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { dopplerSrc } from '../physics.js';

export const meta = {
  title: 'Доплер эффектісі',
  view: { target: new THREE.Vector3(0, TABLE_Y, 0.02), r: 1.55, th: 0, ph: 0.62 },
  tip: 'Көздің жылдамдығын арттыр: алдындағы және артындағы толқын ұзындықтары қалай өзгереді? · v > c болғанда не болады?',
};
const Y = TABLE_Y, C = 0.12, XL = -0.6, XR = 0.6, MAXF = 60;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'k', label: 'Көз жылдамдығы v / c', min: 0, max: 1.5, step: 0.05, value: 0.5, digits: 2 },
    { type: 'range', key: 'f', label: 'Көздің жиілігі f', min: 200, max: 1000, step: 50, value: 400, unit: 'Гц', digits: 0 },
  ], () => {});
  const S = { t: 0, x: XL + 0.05, fr: [], next: 0 };
  lab.readouts([
    { key: 'v', label: 'Көз жылдамдығы v', unit: 'м/с', digits: 0 },
    { key: 'fa', label: 'Алдыңғы бақылаушы естиді', unit: 'Гц', digits: 0 },
    { key: 'fb', label: 'Артқы бақылаушы естиді', unit: 'Гц', digits: 0 },
    { key: 'la', label: 'Алдындағы толқын ұзындығы', unit: 'см', digits: 1 },
    { key: 'lb', label: 'Артындағы толқын ұзындығы', unit: 'см', digits: 1 },
    { key: 'mach', label: 'Мах саны' },
  ], () => { const c = 340, v = P.k * c, D = dopplerSrc(P.f, v, c); return { v, fa: D.fa ?? 'дыбыс жетпейді (v ≥ c)', fb: D.fb, la: P.k < 1 ? ((c - v) / P.f) * 100 : null, lb: ((c + v) / P.f) * 100, mach: fmt(P.k, 2) + (P.k > 1 ? ' — дыбыстан жылдам' : '') }; });
  lab.charts();
  const ch = lab.chart({ title: 'Бақылаушылар еститін жиілік v/c-ға тәуелді', x: { label: 'v / c', min: 0, max: 1.5 }, y: { label: 'f′, Гц', min: 0, max: 3000 }, series: [{ name: 'Алдында: f·c/(c − v)', color: '#d2382b', width: 2 }, { name: 'Артында: f·c/(c + v)', color: '#1f6feb', width: 2 }, { name: 'Қазіргі күй', color: '#333', dots: true, width: 0 }] });
  lab.note('Көз қозғалғанда әр келесі фронт алдыңғысының центрінен ілгері шығарылады: алдында фронттар тығыздалып (λ кемиді, жиілік артады), артында сиреп кетеді (λ артады, жиілік кемиді). Мысал: жақындап келе жатқан жедел жәрдем көлігінің сиренасы жіңішке, алыстағанда жуан естіледі. v > c болғанда дыбыс алдыға жете алмайды — фронттар қабатталып, соққы толқыны (Мах конусы) пайда болады.');

  // ---------- «толқын ваннасы» тақтасы ----------
  const board = new THREE.Mesh(new THREE.BoxGeometry(XR - XL + 0.1, 0.01, 0.6), lab.MAT.painted(0x1c2630, 0.8)); board.position.set(0, Y + 0.005, 0); lab.add(board);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(XR - XL, 0.004, 0.012), lab.MAT.metal('aluminum')); rail.position.set(0, Y + 0.012, 0); lab.add(rail);
  // көз: динамигі бар арбашa
  const car = new THREE.Group(); lab.add(car);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.035), lab.MAT.painted(0xf2f2f0, 0.4)); body.position.y = 0.02; car.add(body);
  const spk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.012, 20), lab.MAT.painted(0x1d1f22, 0.5)); spk.position.set(0, 0.038, 0); car.add(spk);
  for (const [x, z] of [[-0.016, -0.019], [0.016, -0.019], [-0.016, 0.019], [0.016, 0.019]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.005, 16), lab.MAT.rubber()); w.rotation.x = Math.PI / 2; w.position.set(x, 0.007, z); car.add(w); }
  lab.tag(car, 'Дыбыс көзі', new THREE.Vector3(0, 0.07, 0));
  // бақылаушылар (микрофондар)
  const mic = (x, txt) => { const g = new THREE.Group(); g.position.set(x, Y + 0.01, 0.1); lab.add(g); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 10), lab.MAT.metal('steel')); p.position.y = 0.025; g.add(p); const h = new THREE.Mesh(new THREE.SphereGeometry(0.01, 16, 12), lab.MAT.painted(0x2b2f33, 0.7)); h.position.y = 0.055; g.add(h); return lab.tag(g, txt, new THREE.Vector3(0, 0.09, 0)); };
  const tA = mic(XR - 0.1, ''), tB = mic(XL + 0.1, '');
  // фронттар: жіңішке сақиналар (көлденең қима) — InstancedMesh
  const rings = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.0025, 6, 96), new THREE.MeshBasicMaterial({ color: 0x7ec8ff, transparent: true, opacity: 0.8 }), MAXF); rings.frustumCulled = false; lab.add(rings);
  const dummy = new THREE.Object3D();
  const cone = new THREE.Group(); lab.add(cone);
  const cm = new THREE.MeshBasicMaterial({ color: 0xd2382b }); const c1 = new THREE.Mesh(new THREE.BoxGeometry(1, 0.003, 0.003), cm), c2 = c1.clone(); cone.add(c1, c2);
  const coneTag = lab.tag(c1, 'Мах конусы (соққы толқыны)', new THREE.Vector3(0, 0.03, 0));
  lab.onStep((dt) => {
    S.t += dt; S.x += P.k * C * dt;
    if (S.x > XR - 0.03) { S.x = XL + 0.05; S.fr = []; S.next = S.t; }
    const period = 1 / (P.f / 200);
    if (S.t >= S.next) { S.fr.push({ x: S.x, t: S.t }); S.next = S.t + period; }
    S.fr = S.fr.filter((f) => (S.t - f.t) * C < 0.7).slice(-MAXF);
  });
  lab.onFrame(() => {
    car.position.set(S.x, Y + 0.012, 0);
    S.fr.forEach((f, i) => { const r = Math.max(0.001, (S.t - f.t) * C); dummy.position.set(f.x, Y + 0.013, 0); dummy.rotation.set(Math.PI / 2, 0, 0); dummy.scale.set(r, r, 1); dummy.updateMatrix(); rings.setMatrixAt(i, dummy.matrix); });
    rings.count = S.fr.length; rings.instanceMatrix.needsUpdate = true;
    const c = 340, v = P.k * c;
    tA.set(P.k < 1 ? `Алдында: ${Math.round((P.f * c) / (c - v))} Гц` : 'Алдында: дыбыс әлі жетпеді'); tB.set(`Артында: ${Math.round((P.f * c) / (c + v))} Гц`);
    cone.visible = P.k > 1; coneTag.hidden = !cone.visible;
    if (cone.visible) { const a = Math.asin(1 / P.k), L = 0.6; [c1, c2].forEach((m, i) => { const s = i ? -1 : 1; m.scale.x = L; m.position.set(S.x - (L / 2) * Math.cos(a), Y + 0.014, (s * L * Math.sin(a)) / 2); m.rotation.set(0, s * a, 0); }); }
    const fa = [], fb = []; for (let k = 0; k <= 1.5; k += 0.01) { if (k < 0.89) fa.push([k, (P.f * c) / (c - k * c)]); fb.push([k, P.f / (1 + k)]); }
    ch.set(0, fa); ch.set(1, fb); ch.set(2, P.k < 1 ? [[P.k, (P.f * c) / (c - v)], [P.k, (P.f * c) / (c + v)]] : [[P.k, (P.f * c) / (c + v)]]);
  });
  lab.onReset(() => { S.t = 0; S.x = XL + 0.05; S.fr = []; S.next = 0; lab.play(); });
  lab.view('Бүйірден', { target: new THREE.Vector3(0, Y + 0.05, 0), r: 1.1, th: 0, ph: 1.35 });
  lab.play();
}
