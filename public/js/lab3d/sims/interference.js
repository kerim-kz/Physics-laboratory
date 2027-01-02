// Жарық интерференциясы: Юнг тәжірибесі (екі саңылау) және дифракциялық тор (жарықталған N = 8 саңылау — 2D нұсқадағы модель).
// Юнг: I ∝ cos²(πd sin θ/λ)·sinc²(πa sin θ/λ), саңылау ені a = 0,04 мм (болжам); жолақтар арақашықтығы Δx = λL/d.
// Тор: I ∝ [sin(Nφ)/(N sin φ)]², φ = πd sin θ/λ; максимумдар d sin θ = kλ.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { interfI } from '../physics.js';
import { spectrumRGB } from '../materials.js';

export const meta = {
  title: 'Жарық интерференциясы: Юнг тәжірибесі',
  view: { target: new THREE.Vector3(-0.1, TABLE_Y + 0.2, -0.05), r: 1.4, th: 0.45, ph: 1.15 },
  tip: 'Экранды скамья бойымен тышқанмен жылжыт (L өзгереді) · «Экран (жақыннан)» көрінісінде жолақтарды миллиметрлік шкаламен өлше',
};
const AX = 0.15, XS = -0.62, XL = -0.84, Z0 = -0.05, SW = 0.5, SH = 0.1;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Тәжірибе', value: 'young', options: [['young', 'Юнг: екі саңылау'], ['grating', 'Дифракциялық тор']] },
    { type: 'range', key: 'lam', label: 'Лазердің толқын ұзындығы λ', min: 380, max: 750, step: 10, value: 600, unit: 'нм', digits: 0 },
    { type: 'range', key: 'd', label: 'Саңылаулар арақашықтығы d', min: 0.1, max: 1, step: 0.05, value: 0.3, unit: 'мм', digits: 2, when: (p) => p.mode === 'young' },
    { type: 'range', key: 'n', label: 'Тордағы штрих саны (1 мм-де)', min: 100, max: 600, step: 50, value: 300, digits: 0, when: (p) => p.mode === 'grating' },
    { type: 'range', key: 'L', label: 'Саңылаулардан экранға дейін L', min: 0.3, max: 1.4, step: 0.01, value: 1.0, unit: 'м', digits: 2 },
  ], () => update());
  const par = () => ({ mode: P.mode, lam: P.lam * 1e-9, d: P.mode === 'young' ? P.d * 1e-3 : 1e-3 / P.n, L: P.L });
  lab.readouts([
    { key: 'dd', label: 'Саңылаулар / штрихтар периоды d', unit: 'мм', digits: 4 },
    { key: 'dx', label: 'Жолақтар арақашықтығы Δx = λL/d (Юнг)', unit: 'мм', digits: 2 },
    { key: 'x1', label: 'Бірінші максимум x₁', unit: 'мм', digits: 2 },
    { key: 'lm', label: 'Өлшеуден λ = d·x₁/√(L² + x₁²)', unit: 'нм', digits: 0 },
    { key: 'k', label: 'Экранда көрінетін максимумдар саны' },
  ], () => { const q = par(), s1 = q.lam / q.d, x1 = s1 < 1 ? q.L * Math.tan(Math.asin(s1)) : NaN; return { dd: q.d * 1e3, dx: P.mode === 'young' ? (q.lam * q.L / q.d) * 1e3 : null, x1: x1 * 1e3, lm: ((q.d * x1) / Math.hypot(q.L, x1)) * 1e9, k: String(countMax(q)) }; });
  lab.charts();
  const ch = lab.chart({ title: 'Экрандағы жарықтың таралуы I(x)', x: { label: 'x, мм' }, y: { label: 'I, шартты', min: 0, max: 1.05 }, series: [{ name: 'I(x)', color: '#d4531a', width: 1.5 }] });
  lab.note('Когерентті екі толқын қабаттасқанда экранда ашық және күңгірт жолақтар кезектеседі. Жол айырымы Δ = d sin θ = kλ болса — максимум, (k + ½)λ болса — минимум. Жолақтар арақашықтығы Δx = λL/d: λ мен L артса, жолақтар алшақтайды, d артса — жақындайды. Қызыл жарықта жолақтар күлгінге қарағанда кеңірек. Дифракциялық торда саңылаулар көп, сондықтан максимумдар жіңішке әрі жарық. Тор моделінде 8 саңылау ғана ескерілген (көрнекілік үшін).');

  // ---------- скамья, лазер, саңылаулар ----------
  const bench = I.opticalBench({ L: 1.66 }); bench.group.position.set(-0.02, TABLE_Y, Z0); lab.add(bench.group);
  const yA = TABLE_Y + bench.top + AX;
  const mkRider = () => { const r = I.rider(AX); r.group.position.y = TABLE_Y + bench.top - 0.03; r.group.position.z = Z0; lab.add(r.group); return r; };
  const rL = mkRider(), rG = mkRider(), rS = mkRider(); rL.group.position.x = XL; rG.group.position.x = XS;
  const laser = I.laserBox(); laser.group.position.set(XL + 0.03, yA, Z0); lab.add(laser.group);
  const slide = new THREE.Group(); slide.position.set(XS, yA, Z0); lab.add(slide);
  slide.add(new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.06, 0.06), lab.MAT.painted(0x2f3a44, 0.5)));
  const sTex = lab.MAT.drawTexture(256, 256, (c, w, h, mode = 'young', v = 0.3) => {
    c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(230,240,255,0.9)';
    if (mode === 'young') { const g = Math.max(6, v * 60); c.fillRect(w / 2 - g / 2 - 2, 40, 4, h - 100); c.fillRect(w / 2 + g / 2 - 2, 40, 4, h - 100); } else { const st = Math.max(2, 14 - v / 50); for (let x = 20; x < w - 20; x += st) c.fillRect(x, 40, 1, h - 100); }
    c.fillStyle = '#ddd'; c.font = '600 26px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.fillText(mode === 'young' ? `d = ${String(v).replace('.', ',')} мм` : `${v} /мм`, w / 2, h - 18);
  });
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.046, 0.046), new THREE.MeshBasicMaterial({ map: sTex.tex, side: THREE.DoubleSide })); sp.rotation.y = -Math.PI / 2; sp.position.x = -0.0025; slide.add(sp);
  const sTag = lab.tag(slide, '', new THREE.Vector3(0, 0.06, 0));
  // ---------- экран (мм шкаласы) ----------
  const scr = new THREE.Group(); lab.add(scr);
  scr.add(new THREE.Mesh(new THREE.BoxGeometry(0.008, SH + 0.03, SW + 0.02), lab.MAT.painted(0x2f3a44)));
  const img = lab.MAT.drawTexture(4096, 320, (c, w, h, fn) => fn && fn(c, w, h));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH + 0.02), new THREE.MeshStandardMaterial({ map: img.tex, roughness: 0.9, emissive: 0xffffff, emissiveMap: img.tex, emissiveIntensity: 0.7 }));
  face.rotation.y = -Math.PI / 2; face.position.x = -0.0045; scr.add(face);
  const dragL = () => ({ normal: new THREE.Vector3(0, 1, 0), onDrag(p) { const L = Math.round(Math.min(1.4, Math.max(0.3, p.x - XS)) * 100) / 100; if (L !== P.L) { lab.setP('L', L); P.L = L; update(); } } });
  lab.draggable(rS.group, dragL()); lab.draggable(scr, dragL());
  const beam = I.beam({ color: 0xff2a1a, radius: 0.0012 }); lab.add(beam.group);
  const fan = []; for (let i = 0; i < 14; i++) { const b = I.beam({ color: 0xff2a1a, radius: 0.0004 }); lab.add(b.group); fan.push(b); }
  const lights = []; lab.scene.traverse((o) => { if (o.isLight && !o.isPointLight) lights.push([o, o.intensity]); }); lights.forEach(([o, i]) => (o.intensity = i * 0.35));

  function countMax(q) { if (q.mode === 'young') { const half = (SW / 2) / ((q.lam * q.L) / q.d); const env = (q.L * q.lam) / 0.04e-3; return `≈ ${2 * Math.floor(Math.min(half, env / ((q.lam * q.L) / q.d))) + 1}`; } let k = 0; while ((k + 1) * q.lam < q.d && q.L * Math.tan(Math.asin(((k + 1) * q.lam) / q.d)) < SW / 2) k++; return String(2 * k + 1); }
  function update() {
    const q = par(), xs = XS + q.L, [r, g, b] = spectrumRGB(P.lam);
    rS.group.position.x = xs + 0.013; scr.position.set(xs + 0.004, yA, Z0);
    sTex.redraw(P.mode, P.mode === 'young' ? P.d : P.n); sTag.set(P.mode === 'young' ? 'Екі саңылау (Юнг)' : 'Дифракциялық тор');
    const col = new THREE.Color(r, g, b), tint = (bm) => bm.group.children.forEach((m) => m.material.color.copy(col)); tint(beam);
    beam.set(new THREE.Vector3(XL + 0.08, yA, Z0), new THREE.Vector3(XS, yA, Z0));
    img.redraw((c, W, H) => {
      c.fillStyle = '#2a2926'; c.fillRect(0, 0, W, H); const ppm = W / SW, cy = (H - 70) / 2;
      for (let u = 0; u < W; u++) { const x = (u - W / 2) / ppm, I0 = interfI(q, x); if (I0 < 0.004) continue; c.fillStyle = `rgba(${(255 * Math.min(1, r + 0.3 * I0)) | 0},${(255 * Math.min(1, g + 0.3 * I0)) | 0},${(255 * Math.min(1, b + 0.3 * I0)) | 0},${Math.min(1, I0 * 1.2)})`; c.fillRect(u, cy - 60, 1, 120); }
      c.fillStyle = '#f3f1e9'; c.fillRect(0, H - 70, W, 70); c.fillStyle = '#1b1a14'; c.textAlign = 'center';
      for (let mm = -250; mm <= 250; mm++) { const u = W / 2 + mm * 0.001 * ppm, big = mm % 10 === 0, mid = mm % 5 === 0; c.fillRect(u - 1, H - 70, big ? 3 : 1.5, big ? 30 : mid ? 20 : 12); if (big) { c.font = '600 24px "IBM Plex Mono", monospace'; c.fillText(String(mm / 10), u, H - 10); } }
      c.font = '700 24px sans-serif'; c.textAlign = 'left'; c.fillText('см', 8, H - 10);
    });
    const span = P.mode === 'young' ? Math.max(8, Math.min(40, (2.5 * q.L * q.lam) / 0.04e-3 * 1e3)) : 250, pts = [];
    for (let i = 0; i <= 800; i++) { const x = -span + (2 * span * i) / 800; pts.push([x, interfI(q, x / 1000)]); }
    ch.set(0, pts);
    // шашырау сәулелері (максимумдарға)
    const xsMax = []; if (P.mode === 'young') { const dx = (q.lam * q.L) / q.d; for (let k = -3; k <= 3; k++) if (Math.abs(k * dx) < SW / 2) xsMax.push(k * dx); } else for (let k = -6; k <= 6; k++) { const s = (k * q.lam) / q.d; if (Math.abs(s) < 1) { const x = q.L * Math.tan(Math.asin(s)); if (Math.abs(x) < SW / 2) xsMax.push(x); } }
    fan.forEach((f, i) => { const x = xsMax[i]; f.group.visible = x !== undefined; if (x !== undefined) { tint(f); f.set(new THREE.Vector3(XS, yA, Z0), new THREE.Vector3(xs, yA, Z0 - x)); } });
  }
  lab.view('Экран (жақыннан)', { target: () => new THREE.Vector3(XS + P.L - 0.01, yA - 0.01, Z0), r: 0.12, th: -Math.PI / 2, ph: Math.PI / 2 - 0.4 });
  update();
}
