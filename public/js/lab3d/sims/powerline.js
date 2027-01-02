// Электр энергиясын тасымалдау: электр станциясы → жоғарылатқыш трансформатор → беріліс желісі → төмендеткіш трансформатор → қала.
// I = P/U, ΔP = I²R (physics.js: powerLine). Сымдар кедергісі 0,03 Ом/км (шартты). Диорама масштабсыз.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { powerLine } from '../physics.js';

const SRC = { coal: 'Жылу электр станциясы (көмір)', hydro: 'Су электр станциясы', wind: 'Жел электр станциясы', solar: 'Күн электр станциясы', nuclear: 'Атом электр станциясы' };
const Y = TABLE_Y + 0.012, X0 = -0.62, XT1 = -0.38, XT2 = 0.36, XC = 0.6, NT = 5;
export const meta = {
  title: 'Электр энергиясын алыс қашықтыққа тасымалдау',
  view: { target: new THREE.Vector3(0, Y + 0.06, 0.02), r: 1.7, th: 0.0, ph: 1.08 },
  tip: 'Беріліс кернеуін арттырып, желідегі шығынның қалай азаятынын бақыла · сымдардың қызуы — I²R шығыны',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'src', label: 'Электр станциясы', value: 'coal', options: Object.keys(SRC).map((k) => [k, SRC[k]]) },
    { type: 'range', key: 'P', label: 'Берілетін қуат P', min: 10, max: 1000, step: 10, value: 300, unit: 'МВт', digits: 0 },
    { type: 'range', key: 'U', label: 'Беріліс кернеуі U', min: 10, max: 1150, step: 10, value: 220, unit: 'кВ', digits: 0 },
    { type: 'range', key: 'L', label: 'Желінің ұзындығы', min: 50, max: 1000, step: 50, value: 400, unit: 'км', digits: 0 },
  ], (k) => { if (k === 'src') buildSrc(); update(); });
  const q = () => powerLine(P.P, P.U, P.L);
  lab.readouts([
    { key: 'I', label: 'Желідегі ток I = P/U', unit: 'А', digits: 0 },
    { key: 'R', label: 'Сымдардың кедергісі (0,03 Ом/км)', unit: 'Ом', digits: 1 },
    { key: 'dP', label: 'Шығын ΔP = I²R', unit: 'МВт', digits: 2 },
    { key: 'pct', label: 'Шығын үлесі', unit: '%', digits: 2 },
    { key: 'Pc', label: 'Тұтынушыға жеткен қуат', unit: 'МВт', digits: 1 },
  ], () => { const c = q(); return { I: c.I, R: c.R, dP: c.dP / 1e6, pct: c.pct, Pc: P.P - c.dP / 1e6 }; });
  lab.charts();
  const ch = lab.chart({ title: 'Шығын үлесінің беріліс кернеуіне тәуелділігі', x: { label: 'U, кВ', min: 0, max: 1150 }, y: { label: 'ΔP/P, %', min: 0, max: 100 }, series: [{ name: 'ΔP/P = P·R/U²', color: '#8a94a0', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }, { name: 'Қазақстан желілері: 220, 500, 1150 кВ', color: '#1f5fd1', width: 0, dots: true }] });
  lab.note('Станция берген қуат P = UI тұрақты болса, кернеуді k есе арттырғанда ток k есе кемиді, ал сымдардағы жылу шығыны ΔP = I²R = P²R/U² k² есе азаяды. Сондықтан станцияда жоғарылатқыш трансформатор кернеуді жүздеген киловольтқа дейін көтереді, ал қала маңында төмендеткіш трансформатор оны қауіпсіз 220 В-қа дейін түсіреді. Кеңес кезінде салынған Екібастұз — Көкшетау желісінің кернеуі 1150 кВ — әлемдегі ең жоғары айнымалы ток кернеуі болған. Шығынды сымдардың кедергісін (көлденең қимасын) арттыру арқылы да азайтуға болады, бірақ бұл әлдеқайда қымбат.');

  // ---------- жер, станция, трансформаторлар, тіректер, қала ----------
  const ground = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.012, 0.6), new THREE.MeshStandardMaterial({ color: 0x6f9a4f, roughness: 0.95 })); ground.position.set(0, TABLE_Y + 0.006, 0); lab.add(ground);
  const road = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.001, 0.03), new THREE.MeshStandardMaterial({ color: 0x8d8d86 })); road.position.set(0, Y + 0.001, 0.2); lab.add(road);
  const srcG = new THREE.Group(); srcG.position.set(X0, Y, -0.05); lab.add(srcG);
  const srcT = lab.tag(srcG, '', new THREE.Vector3(0, 0.22, 0));
  const anim = []; // айналатын/түтін бөлшектері
  const box = (w, h, d, col, x, y, z, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lab.MAT.painted(col, 0.6)); m.position.set(x, y + h / 2, z); (parent || lab.scene).add(m); return m; };
  function buildSrc() {
    while (srcG.children.length) srcG.remove(srcG.children[0]); anim.length = 0;
    const k = P.src; srcT.set(SRC[k]);
    if (k === 'coal' || k === 'nuclear') {
      box(0.14, 0.07, 0.1, 0xb8bec4, 0, 0, 0, srcG);
      if (k === 'coal') for (const x of [-0.04, 0.03]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.18, 14), lab.MAT.painted(0xd9dde1, 0.5)); c.position.set(x, 0.09, -0.02); srcG.add(c); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.02, 14), lab.MAT.painted(0xd2382b, 0.5)); band.position.set(x, 0.165, -0.02); srcG.add(band); anim.push({ kind: 'smoke', x, y: 0.18, z: -0.02 }); }
      else { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(0.045 - 0.018 * Math.sin(t * Math.PI) * 1.2 + t * 0.005, t * 0.14)); } const tw = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), new THREE.MeshStandardMaterial({ color: 0xd6d9dc, roughness: 0.9, side: THREE.DoubleSide })); tw.position.set(-0.02, 0, -0.08); srcG.add(tw); anim.push({ kind: 'steam', x: -0.02, y: 0.15, z: -0.08 }); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.035, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lab.MAT.painted(0xe9ecef, 0.5)); dome.position.set(0.04, 0.07, 0.01); srcG.add(dome); }
    } else if (k === 'hydro') {
      const dam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.26), new THREE.MeshStandardMaterial({ color: 0xa9aca8, roughness: 0.9 })); dam.position.set(0.02, 0.045, 0); srcG.add(dam);
      const wat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.075, 0.26), new THREE.MeshStandardMaterial({ color: 0x2f7fd1, transparent: true, opacity: 0.75, roughness: 0.1 })); wat.position.set(-0.055, 0.0375, 0); srcG.add(wat);
      box(0.06, 0.04, 0.08, 0xcfd4d8, 0.07, 0, 0, srcG);
    } else if (k === 'wind') {
      for (const [x, z] of [[-0.05, -0.08], [0.04, 0], [-0.04, 0.09]]) { const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.005, 0.2, 10), lab.MAT.painted(0xf1f3f5, 0.4)); tw.position.set(x, 0.1, z); srcG.add(tw); const hub = new THREE.Group(); hub.position.set(x + 0.008, 0.2, z); srcG.add(hub); for (let b = 0; b < 3; b++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.07, 0.008), lab.MAT.painted(0xf1f3f5, 0.4)); bl.position.y = 0.035; const arm = new THREE.Group(); arm.rotation.x = (b * 2 * Math.PI) / 3; arm.add(bl); hub.add(arm); } anim.push({ kind: 'rotor', obj: hub }); }
    } else {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const pn = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.003, 0.04), new THREE.MeshStandardMaterial({ color: 0x1b3a6b, metalness: 0.5, roughness: 0.2 })); pn.position.set(-0.07 + i * 0.065, 0.03, -0.08 + j * 0.06); pn.rotation.z = 0.5; srcG.add(pn); const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.03, 6), lab.MAT.metal('steel')); lg.position.set(-0.07 + i * 0.065, 0.015, -0.08 + j * 0.06); srcG.add(lg); }
    }
  }
  function transformer(x, label) {
    const g = new THREE.Group(); g.position.set(x, Y, -0.05); lab.add(g);
    box(0.08, 0.06, 0.06, 0x7d8a6a, 0, 0, 0, g);
    for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.05, 0.06), lab.MAT.painted(0x6b7759, 0.6)); f.position.set(-0.03 + i * 0.012, 0.03, 0.035); g.add(f); }
    for (let i = 0; i < 3; i++) { const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.035, 10), new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.3 })); ins.position.set(-0.025 + i * 0.025, 0.078, 0); g.add(ins); }
    lab.tag(g, label, new THREE.Vector3(0, 0.13, 0)); return g;
  }
  transformer(XT1, 'Жоғарылатқыш трансформатор'); transformer(XT2, 'Төмендеткіш трансформатор');
  // тіректер
  const towers = [];
  for (let i = 0; i < NT; i++) {
    const x = XT1 + 0.08 + (i * (XT2 - XT1 - 0.16)) / (NT - 1), g = new THREE.Group(); g.position.set(x, Y, -0.05); lab.add(g);
    const st = lab.MAT.metal('steel');
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.2, 6), st); l.position.set(sx * 0.008, 0.1, sz * 0.008); l.rotation.set(sz * 0.06, 0, -sx * 0.06); g.add(l); }
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.08), st); arm.position.y = 0.18; g.add(arm);
    const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.06), st); arm2.position.y = 0.15; g.add(arm2);
    towers.push(x);
  }
  // сымдар: 3 фаза, иілген (катенар)
  const wires = [[-0.038, 0.175], [0.038, 0.175], [0, 0.145]].map(([z, y]) => {
    const pts = []; const xs = [XT1, ...towers, XT2];
    for (let s = 0; s < xs.length - 1; s++) for (let k = 0; k < 12; k++) { const u = k / 12, x = xs[s] + (xs[s + 1] - xs[s]) * u, yy = (s === 0 || s === xs.length - 2 ? 0.078 + (y - 0.078) * (s === 0 ? u : 1 - u) : y) - 0.025 * 4 * u * (1 - u); pts.push(new THREE.Vector3(x, Y + yy, -0.05 + z)); }
    pts.push(new THREE.Vector3(XT2, Y + 0.08, -0.05 + z));
    const curve = new THREE.CatmullRomCurve3(pts), m = new THREE.Mesh(new THREE.TubeGeometry(curve, 240, 0.0012, 6, false), new THREE.MeshStandardMaterial({ color: 0x5b6670, emissive: 0xff3300, emissiveIntensity: 0, metalness: 0.6, roughness: 0.4 })); lab.add(m); return { m, curve };
  });
  // қала: үйлер мен терезелер
  const win = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xffd27a, emissiveIntensity: 1 });
  const houses = [];
  for (let i = 0; i < 9; i++) { const x = XC - 0.08 + (i % 3) * 0.07, z = -0.14 + Math.floor(i / 3) * 0.09, h = 0.04 + ((i * 37) % 5) * 0.02, hs = box(0.045, h, 0.045, [0xd9c7a7, 0xbfc8d0, 0xe0d2bc][i % 3], x, Y, z);
    for (let f = 0; f < Math.floor(h / 0.02); f++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.007), win); w.position.set(x, Y + 0.012 + f * 0.02, z + 0.0231); lab.add(w); } houses.push(hs); }
  lab.tag(houses[4], 'Қала (тұтынушылар, 220 В)', new THREE.Vector3(0, 0.13, 0));
  const lineT = lab.tag(new THREE.Object3D(), '', new THREE.Vector3(0, Y + 0.26, -0.05));
  // ток бөлшектері
  const NQ = 90, qm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0022, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd400 }), NQ); qm.frustumCulled = false; lab.add(qm);
  const dm = new THREE.Object3D(); let t = 0;
  function update() {
    const c = q(), heat = Math.min(1, c.pct / 30);
    wires.forEach((w) => { w.m.material.emissiveIntensity = heat * 1.2; w.m.material.color.setRGB(0.36 + heat * 0.4, 0.4 - heat * 0.2, 0.44 - heat * 0.3); });
    win.emissiveIntensity = 0.2 + 0.9 * (1 - c.pct / 100);
    lineT.set(`U = ${P.U} кВ · I = ${fmt(c.I, 0)} А · шығын ${fmt(c.pct, 1)} %`);
    const th = []; for (let u = 10; u <= 1150; u += 5) th.push([u, powerLine(P.P, u, P.L).pct]); ch.set(0, th); ch.set(1, [[P.U, c.pct]]);
    ch.set(2, [220, 500, 1150].map((u) => [u, powerLine(P.P, u, P.L).pct]));
  }
  lab.onStep((dt) => {
    t += dt; const c = q(), sp = Math.min(0.6, 0.02 + c.I / 8000);
    for (let i = 0; i < NQ; i++) { const w = wires[i % 3], u = ((i / NQ) * 3 + t * sp) % 1; dm.position.copy(w.curve.getPointAt(u)); dm.scale.setScalar(0.6 + Math.min(1.5, c.I / 2000)); dm.updateMatrix(); qm.setMatrixAt(i, dm.matrix); }
    qm.instanceMatrix.needsUpdate = true;
    anim.forEach((a) => { if (a.kind === 'rotor') a.obj.rotation.x += dt * 3; });
  });
  // түтін/бу (жай спрайттар)
  const smT = lab.MAT.drawTexture(64, 64, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(235,235,235,0.9)'); g.addColorStop(1, 'rgba(235,235,235,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const puffs = Array.from({ length: 24 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smT.tex, transparent: true, depthWrite: false })); s.userData.ph = i / 24; lab.add(s); return s; });
  lab.onFrame((dt) => {
    const src = anim.filter((a) => a.kind === 'smoke' || a.kind === 'steam');
    puffs.forEach((s, i) => { s.visible = src.length > 0; if (!src.length) return; const a = src[i % src.length]; s.userData.ph = (s.userData.ph + dt * 0.25) % 1; const u = s.userData.ph; s.position.set(X0 + a.x + u * 0.06, Y + a.y + u * 0.12, -0.05 + a.z); s.scale.setScalar(0.02 + u * 0.06); s.material.opacity = (1 - u) * (a.kind === 'smoke' ? 0.55 : 0.8); });
  });
  lab.view('Беріліс желісі (жақыннан)', { target: new THREE.Vector3(0, Y + 0.14, -0.05), r: 0.5, th: 0.35, ph: 1.35 });
  buildSrc(); update(); lab.play();
}
