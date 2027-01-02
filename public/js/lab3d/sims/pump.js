// Поршенді сорғы: поршень көтерілгенде астындағы қысым азаяды, атмосфералық қысым суды түтік бойымен итереді.
// Су бағанының ең үлкен биіктігі h_max = p₀/(ρg) ≈ 10,3 м (physics.js: pumpHmax). Диорамада 1 м = 4 см (кесіп көрсетілген құдық).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { pumpHmax } from '../physics.js';

const Y = TABLE_Y, K = 0.04, GT = Y + 0.62, PX = 0.0, PUMPH = 0.6; // жер беті, құбыр осі, сорғы биіктігі (м)
export const meta = {
  title: 'Поршенді сорғы және атмосфералық қысым',
  view: { target: new THREE.Vector3(0, Y + 0.46, 0), r: 1.5, th: 0.3, ph: 1.42 },
  tip: 'Құдықтың тереңдігін 10 м-ден асырып көр: сорғы суды неге көтере алмайды? · Масштаб: 1 м = 4 см',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'depth', label: 'Құдықтағы су деңгейінің тереңдігі', min: 2, max: 14, step: 0.5, value: 6, unit: 'м', digits: 1 },
    { type: 'range', key: 'rate', label: 'Сорғыны айдау жиілігі', min: 0.3, max: 1.5, step: 0.1, value: 0.8, unit: 'Гц', digits: 1 },
  ], () => init());
  const HM = pumpHmax(), S = { ph: 0, col: 0, t: 0, out: 0 };
  const need = () => P.depth + PUMPH; // су шүмекке жету үшін бағанның биіктігі
  lab.readouts([
    { key: 'hmax', label: 'Ең үлкен көтеру биіктігі p₀ / (ρg)', unit: 'м', digits: 2 },
    { key: 'col', label: 'Түтіктегі су бағаны (құдықтағы деңгейден)', unit: 'м', digits: 2 },
    { key: 'p', label: 'Поршень астындағы қысым p = p₀ − ρgh', unit: 'кПа', digits: 1 },
    { key: 'st', label: 'Күйі' },
  ], () => ({ hmax: HM, col: S.col, p: (101325 - 1000 * 9.81 * S.col) / 1000, st: need() > HM ? `су ${fmt(HM, 1)} м-ден жоғары көтерілмейді, жоғарыда — вакуум` : S.col >= need() ? 'су шүмектен ағып жатыр' : 'су көтеріліп жатыр' }));
  lab.charts();
  const ch = lab.chart({ title: 'Түтіктегі су бағанының биіктігі h(t)', x: { label: 't, с', min: 0, minSpan: 10 }, y: { label: 'h, м', min: 0, max: 15 }, series: [{ name: 'h(t)', color: '#1f5fd1', width: 2 }, { name: 'h_max = p₀/(ρg)', color: '#d2382b', width: 1.5, dash: [5, 4] }, { name: 'шүмек деңгейі', color: '#2b8a3e', width: 1.5, dash: [2, 3] }] });
  lab.note('Поршень көтерілгенде оның астындағы көлем ұлғаяды, қысым азаяды. Құдықтағы су бетіне атмосфера p₀ ≈ 101 кПа қысыммен әсер етеді де, суды түтік бойымен жоғары итереді — поршень суды «сормайды». Түтіктегі су бағаны тепе-теңдікте p₀ = p + ρgh. Поршень астында толық вакуум болса да (p = 0), атмосфера суды тек h_max = p₀/(ρg) ≈ 10,3 м-ге дейін көтере алады. Сондықтан терең құдықтарда сорғыны судың ішіне түсіреді (батырмалы сорғы) — ол суды итеріп шығарады. Торричелли тәжірибесінде сынап бағаны осы себепті 760 мм-ге дейін ғана көтеріледі.');

  // ---------- кесілген жер (құдық) ----------
  const depthMax = 15 * K, soilH = GT - Y, soilW = 0.5;
  const soilT = lab.MAT.drawTexture(256, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7a5a3a'); g.addColorStop(0.3, '#8d6b45'); g.addColorStop(1, '#5d4630'); c.fillStyle = g; c.fillRect(0, 0, w, h); let sd = 5; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${40 + r() * 60},${30 + r() * 40},${20 + r() * 20},0.5)`; c.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 3); } });
  const soilM = new THREE.MeshStandardMaterial({ map: soilT.tex, roughness: 1 });
  for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry((soilW - 0.12) / 2, soilH, 0.2), soilM); b.position.set(sx * (0.06 + (soilW - 0.12) / 4), Y + soilH / 2, -0.04); lab.add(b); }
  const backW = new THREE.Mesh(new THREE.BoxGeometry(0.12, soilH, 0.02), soilM); backW.position.set(0, Y + soilH / 2, -0.13); lab.add(backW);
  const grass = new THREE.Mesh(new THREE.BoxGeometry(soilW, 0.008, 0.2), new THREE.MeshStandardMaterial({ color: 0x6f9a4f, roughness: 0.9 })); grass.position.set(0, GT + 0.004, -0.04); lab.add(grass);
  const wellWater = new THREE.Mesh(new THREE.BoxGeometry(0.118, 1, 0.18), new THREE.MeshStandardMaterial({ color: 0x2f7fd1, transparent: true, opacity: 0.7, roughness: 0.1 })); lab.add(wellWater);
  // түтік (мөлдір), сорғы цилиндрі, поршень, тұтқа, шүмек
  const pipeR = 0.008, glass = lab.MAT.glass('low');
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(pipeR, pipeR, 1, 20, 1, true), glass); lab.add(pipe);
  const colM = new THREE.Mesh(new THREE.CylinderGeometry(pipeR - 0.001, pipeR - 0.001, 1, 16), new THREE.MeshStandardMaterial({ color: 0x3f8fd8, transparent: true, opacity: 0.85 })); lab.add(colM);
  const vac = new THREE.Mesh(new THREE.CylinderGeometry(pipeR - 0.001, pipeR - 0.001, 1, 16), new THREE.MeshBasicMaterial({ color: 0x111820, transparent: true, opacity: 0.35 })); lab.add(vac);
  const vacT = lab.tag(vac, 'вакуум (p ≈ 0)', new THREE.Vector3(0.06, 0, 0));
  const cylR = 0.022, cylH = 0.12, cyl0 = GT + PUMPH * K - 0.01;
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(cylR, cylR, cylH, 28, 1, true), glass); cyl.position.set(PX, cyl0 + cylH / 2, 0); lab.add(cyl);
  const cylW = new THREE.Mesh(new THREE.CylinderGeometry(cylR - 0.001, cylR - 0.001, 1, 24), colM.material); lab.add(cylW);
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(cylR - 0.001, cylR - 0.001, 0.012, 24), lab.MAT.rubber()); lab.add(piston);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.14, 10), lab.MAT.metal('steel')); lab.add(rod);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.2, 0.012), lab.MAT.painted(0x3a4249, 0.5)); stand.position.set(-0.05, GT + 0.1, 0); lab.add(stand);
  const lever = new THREE.Group(); lever.position.set(-0.05, GT + 0.2, 0); lab.add(lever);
  const lbar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.008, 0.01), lab.MAT.metal('iron')); lbar.position.x = 0.02; lever.add(lbar);
  const lh = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.04, 12), lab.MAT.wood()); lh.rotation.z = Math.PI / 2; lh.position.x = -0.09; lever.add(lh);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.07, 12), lab.MAT.metal('iron')); spout.rotation.z = Math.PI / 2; spout.position.set(PX + cylR + 0.033, cyl0 + cylH - 0.025, 0); lab.add(spout);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.05, 20, 1, true), lab.MAT.metal('zinc')); bucket.position.set(PX + 0.1, GT + 0.025, 0); lab.add(bucket);
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(pipeR + 0.002, pipeR + 0.002, 0.006, 16), lab.MAT.metal('brass')); valve.position.set(PX, cyl0 + 0.003, 0); lab.add(valve);
  lab.tag(cyl, 'Сорғы цилиндрі', new THREE.Vector3(0.08, 0.05, 0));
  const hmT = lab.tag(new THREE.Object3D(), `h_max = ${fmt(HM, 1)} м`, new THREE.Vector3());
  const hmLine = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.0015, 0.0015), new THREE.MeshBasicMaterial({ color: 0xd2382b })); lab.add(hmLine);
  const depthT = lab.tag(new THREE.Object3D(), '', new THREE.Vector3());
  // метрлік шкала (жер бетінен төмен)
  const tickM = new THREE.MeshBasicMaterial({ color: 0xf4f1e8 });
  for (let m = 0; m <= 14; m++) { const t = new THREE.Mesh(new THREE.BoxGeometry(m % 2 ? 0.012 : 0.024, 0.002, 0.002), tickM); t.position.set(-0.07 - (m % 2 ? 0.006 : 0.012), GT - m * K, 0.062); lab.add(t); if (m % 2 === 0 && m) lab.tag(t, `${m} м`, new THREE.Vector3(-0.03, 0, 0)); }
  lab.tag(grass, 'жер беті (0 м); 1 м = 4 см', new THREE.Vector3(-0.2, 0.02, 0.1));
  const NDp = 60, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.003, 8, 6), colM.material, NDp); drops.frustumCulled = false; lab.add(drops);
  const D = Array.from({ length: NDp }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3() })); let dh = 0;
  const dm = new THREE.Object3D();
  function init() { Object.assign(S, { ph: 0, col: 0, t: 0, out: 0 }); ch.set(0, [[0, 0]]); ch.set(1, [[0, HM], [60, HM]]); ch.set(2, [[0, need()], [60, need()]]); place(); }
  function place() {
    const wl = GT - P.depth * K; // құдықтағы су деңгейі
    wellWater.scale.y = Math.max(0.001, wl - Y - 0.005); wellWater.position.set(0, (wl + Y + 0.005) / 2, -0.04);
    const pb = wl - 0.03; pipe.scale.y = cyl0 - pb; pipe.position.set(PX, (cyl0 + pb) / 2, 0);
    const top = wl + Math.min(S.col, P.depth + PUMPH) * K, colTop = Math.min(top, cyl0);
    colM.scale.y = Math.max(0.001, colTop - pb); colM.position.set(PX, (colTop + pb) / 2, 0);
    const stuck = need() > HM, vacOn = stuck && S.col >= HM - 0.01; vac.visible = vacOn; vacT.hidden = !vacOn;
    if (vacOn) { vac.scale.y = Math.max(0.001, cyl0 - colTop); vac.position.set(PX, (cyl0 + colTop) / 2, 0); }
    const inCyl = top > cyl0 ? Math.min(cylH * 0.6, top - cyl0) : 0; cylW.visible = inCyl > 0.001; cylW.scale.y = Math.max(0.001, inCyl); cylW.position.set(PX, cyl0 + inCyl / 2, 0);
    const py = cyl0 + 0.02 + (0.5 + 0.5 * Math.sin(S.ph)) * (cylH - 0.04); piston.position.set(PX, py, 0); rod.position.set(PX, py + 0.07, 0);
    lever.rotation.z = Math.atan2(py + 0.14 - lever.position.y, 0.07) * 0.6;
    const hy = wl + HM * K; hmLine.visible = true; hmLine.position.set(PX + 0.04, Math.min(hy, GT + 0.3), 0.01); hmT.offset.set(PX + 0.18, Math.min(hy, GT + 0.3), 0.01);
    depthT.set(`су деңгейі: ${fmt(P.depth, 1)} м тереңдікте`); depthT.offset.set(0.2, wl, 0.08);
  }
  lab.onStep((dt) => {
    S.t += dt; const prev = Math.sin(S.ph); S.ph += dt * P.rate * Math.PI * 2; const up = Math.sin(S.ph) > prev;
    if (up) S.col = Math.min(Math.min(HM, need() + 0.01), S.col + dt * 2.2);
    const flowing = S.col >= need() && up && need() <= HM;
    if (flowing && Math.random() < 0.8) { const d = D[dh]; dh = (dh + 1) % NDp; d.on = true; d.p.set(PX + cylR + 0.068, cyl0 + cylH - 0.025, 0); d.v.set(0.25 + Math.random() * 0.1, 0, (Math.random() - 0.5) * 0.02); }
    D.forEach((d, i) => { if (d.on) { d.v.y -= 9.81 * dt * 0.4; d.p.addScaledVector(d.v, dt); if (d.p.y < GT + 0.02) d.on = false; } dm.position.copy(d.p); dm.scale.setScalar(d.on ? 1 : 1e-5); dm.updateMatrix(); drops.setMatrixAt(i, dm.matrix); });
    drops.instanceMatrix.needsUpdate = true;
    ch.push(0, S.t, S.col); place();
  });
  lab.view('Сорғы (жақыннан)', { target: new THREE.Vector3(0, GT + 0.1, 0), r: 0.5, th: 0.35, ph: 1.35 });
  init(); lab.play();
}
