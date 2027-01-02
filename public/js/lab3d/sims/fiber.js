// Толық ішкі шағылу: жартылай цилиндр шыны блоктың дөңес жағынан центрге бағытталған лазер сәулесі (дөңес бетте сынбайды),
// жазық шекарада ауаға шығады: n·sin α = sin β. sin α₀ = 1/n — шекті бұрыш. Шағылған сәуле жарықтығы — Френель формулалары.
// Оптикалық талшық режимі: иілген акрил талшық, сәуле қабырғаларынан толық ішкі шағылып, екінші ұшынан шығады (сапалық көрініс).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { snell, fresnelR } from '../physics.js';

export const meta = {
  title: 'Толық ішкі шағылу және оптикалық талшық',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.2, 0.05), r: 0.75, th: 0, ph: 1.45 },
  tip: 'Түсу бұрышын арттыр: шекті бұрыштан бастап сынған сәуле жоғалып, бүкіл жарық шағылады · талшық режимін қарап шық',
};
const MED = { glass: ['Шыны', 1.5], water: ['Су', 1.33], diamond: ['Алмаз', 2.42], acrylic: ['Акрил (талшық)', 1.49] };
const R = 0.15, RS = 0.1, TH = 0.024, DEG = Math.PI / 180;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Тәжірибе', value: 'block', options: [['block', 'Жартылай цилиндр шыны блок'], ['fiber', 'Оптикалық талшық']] },
    { type: 'select', key: 'm', label: 'Орта', value: 'glass', options: Object.keys(MED).map((k) => [k, `${MED[k][0]} (n = ${fmt(MED[k][1], 2)})`]) },
    { type: 'range', key: 'a', label: 'Түсу бұрышы α', min: 0, max: 89, step: 0.5, value: 30, unit: '°', digits: 1, when: (p) => p.mode === 'block' },
  ], () => update());
  const calc = () => { const n = MED[P.m][1], a = P.a * DEG; return { n, a, ...snell(n, 1, a), Rf: fresnelR(n, 1, a) }; };
  lab.readouts([
    { key: 'b', label: 'Сыну бұрышы β (ауада)', unit: '°', digits: 1 },
    { key: 'a0', label: 'Шекті бұрыш α₀ = arcsin(1/n)', unit: '°', digits: 1 },
    { key: 'Rf', label: 'Шағылған жарық үлесі', unit: '%', digits: 1 },
    { key: 'st', label: 'Құбылыс' },
  ], () => { const c = calc(); return { b: c.tir ? null : c.b / DEG, a0: Math.asin(1 / c.n) / DEG, Rf: c.Rf * 100, st: P.mode === 'fiber' ? 'талшық ішінде толық ішкі шағылу' : c.tir ? 'толық ішкі шағылу' : 'сыну + әлсіз шағылу' }; });
  lab.charts();
  const chR = lab.chart({ title: 'Шағылған жарық үлесі R(α): α ≥ α₀ болғанда R = 100 %', x: { label: 'α, °', min: 0, max: 90 }, y: { label: 'R, %', min: 0, max: 100 }, series: [{ name: 'Френель формулалары', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  lab.note('Жарық оптикалық тығыздығы үлкен ортадан (шыны, су) азырақ ортаға (ауа) өткенде сыну бұрышы түсу бұрышынан үлкен болады. Түсу бұрышы шекті бұрышқа α₀ = arcsin(1/n) жеткенде сынған сәуле шекара бойымен сырғиды, ал α > α₀ болғанда жарық түгелдей шағылады — толық ішкі шағылу. Оптикалық талшықта жарық осылайша мыңдаған рет шағылып, шығынсыз дерлік алысқа жетеді (интернет, эндоскоп).');

  // ---------- диск ----------
  const Z = 0.05, C = new THREE.Vector3(0, TABLE_Y + 0.2, Z);
  const discTex = lab.MAT.drawTexture(1024, 1024, (c, w) => {
    const cx = w / 2, r = w / 2 - 6; c.fillStyle = '#f5f4ef'; c.beginPath(); c.arc(cx, cx, r, 0, 2 * Math.PI); c.fill(); c.strokeStyle = '#1b1a14'; c.fillStyle = '#1b1a14';
    for (let d = 0; d < 360; d++) { const a = (d * Math.PI) / 180, big = d % 10 === 0, L = big ? 34 : d % 5 === 0 ? 22 : 12; c.lineWidth = big ? 3 : 1.5; c.beginPath(); c.moveTo(cx + r * Math.sin(a), cx - r * Math.cos(a)); c.lineTo(cx + (r - L) * Math.sin(a), cx - (r - L) * Math.cos(a)); c.stroke(); if (big) { const v = d <= 90 ? d : d <= 180 ? 180 - d : d <= 270 ? d - 180 : 360 - d; c.font = '600 26px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(v), cx + (r - 56) * Math.sin(a), cx - (r - 56) * Math.cos(a)); } }
    c.lineWidth = 2; c.setLineDash([10, 8]); c.strokeStyle = '#5a6470'; c.beginPath(); c.moveTo(cx, cx - r + 70); c.lineTo(cx, cx + r - 70); c.stroke(); c.setLineDash([]); c.strokeStyle = '#1b1a14'; c.beginPath(); c.moveTo(cx - r + 70, cx); c.lineTo(cx + r - 70, cx); c.stroke();
  });
  const blockG = new THREE.Group(); lab.add(blockG);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 96), new THREE.MeshStandardMaterial({ map: discTex.tex, roughness: 0.75 })); disc.position.copy(C); blockG.add(disc);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.004, R + 0.004, 0.008, 96), lab.MAT.painted(0x2f3a44)); back.rotation.x = Math.PI / 2; back.position.set(C.x, C.y, Z - 0.0045); blockG.add(back);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, C.y - TABLE_Y - R + 0.02, 16), lab.MAT.metal('chrome')); post.position.set(C.x, (TABLE_Y + C.y - R) / 2, Z - 0.012); blockG.add(post);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.12), lab.MAT.painted(0x2f3a44)); foot.position.set(C.x, TABLE_Y + 0.01, Z - 0.012); blockG.add(foot);
  const sh = new THREE.Shape(); sh.moveTo(-RS, 0); sh.absarc(0, 0, RS, Math.PI, 2 * Math.PI, false); sh.lineTo(-RS, 0);
  const half = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: TH, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 2, curveSegments: 64 })); half.geometry.translate(0, 0, 0.001); half.position.copy(C); half.userData.shadow = false; blockG.add(half);
  const matFor = (k) => { const n = MED[k][1]; if (k === 'water') return lab.MAT.liquid(lab.quality, { ior: n, color: 0xe4f4f6, attenuation: 0x9fd3d6, dist: 0.4, opacity: 0.45 }); const m = lab.MAT.glass(lab.quality, { thickness: TH }); m.ior = Math.min(2.333, n); return m; };
  const las = I.laserBox(); blockG.add(las.group);
  const bI = I.beam(), bR = I.beam(), bT = I.beam(); [bI, bR, bT].forEach((b) => blockG.add(b.group));
  const tagB = lab.tag(bT.group, '', new THREE.Vector3(0, 0, 0)), tagA = lab.tag(las.group, 'Лазер', new THREE.Vector3(0, 0.03, 0));
  lab.draggable(las.group, { normal: new THREE.Vector3(0, 0, 1), onDrag(p) { const d = p.clone().sub(C); const a = Math.atan2(d.x, -d.y) / DEG; const v = Math.round(Math.min(89, Math.max(0, Math.abs(a))) * 2) / 2; lab.setP('a', v); P.a = v; update(); } });
  // ---------- талшық ----------
  const fibG = new THREE.Group(); lab.add(fibG);
  const FY = TABLE_Y + 0.18, curve = new THREE.CatmullRomCurve3([-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45].map((x, i) => new THREE.Vector3(x, FY + Math.sin((i / 6) * Math.PI * 2) * 0.08, 0.05)));
  const fiberMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 200, 0.012, 24, false), new THREE.MeshPhysicalMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false })); fibG.add(fiberMesh);
  lab.tag(fiberMesh, 'Акрил талшық', new THREE.Vector3(0, 0.13, 0));
  const las2 = I.laserBox(); las2.group.position.copy(curve.getPoint(0)).add(new THREE.Vector3(-0.05, 0, 0)); fibG.add(las2.group);
  const zig = []; for (let j = 0; j <= 120; j++) { const u = j / 120, p = curve.getPoint(u), t = curve.getTangent(u), n = new THREE.Vector3(-t.y, t.x, 0).normalize(), off = (Math.asin(Math.sin(j * 0.55)) / (Math.PI / 2)) * 0.009; zig.push(p.clone().addScaledVector(n, off)); }
  const segs = []; for (let j = 0; j < zig.length - 1; j++) { const b = I.beam({ radius: 0.0009 }); fibG.add(b.group); segs.push(b); }
  const endP = curve.getPoint(1), scr = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), lab.MAT.painted(0xf4f4f2, 0.9)); scr.rotation.y = -Math.PI / 2; scr.position.set(endP.x + 0.1, endP.y, 0.05); fibG.add(scr);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.012, 24), new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); spot.rotation.y = -Math.PI / 2; spot.position.set(endP.x + 0.099, endP.y, 0.05); fibG.add(spot);
  const out = I.beam(); fibG.add(out.group); lab.tag(scr, 'Экран: жарық талшықтың ұшынан шықты', new THREE.Vector3(0, 0.08, 0));
  const zb = Z + 0.002 + TH + 0.003, onRim = (ang, r) => new THREE.Vector3(C.x + r * Math.sin(ang), C.y + r * Math.cos(ang), zb);
  let lastMode = 'block';
  const VF = { target: new THREE.Vector3(0.05, TABLE_Y + 0.18, 0.05), r: 1.25, th: 0, ph: 1.4 }, VB = meta.view;
  function update() {
    const blk = P.mode === 'block'; if (P.mode !== lastMode) { lastMode = P.mode; lab.fly(blk ? VB : VF); } blockG.visible = blk; fibG.visible = !blk; tagB.hidden = !blk; tagA.hidden = !blk;
    if (blk) {
      const c = calc(), O = new THREE.Vector3(C.x, C.y, zb); half.material = matFor(P.m);
      // лазер төменгі (шыны) жақта, дөңес беттен центрге; түсу бұрышы төменгі нормальдан есептеледі
      const src = onRim(Math.PI + c.a, R + 0.045); las.group.position.copy(src); las.group.rotation.set(0, 0, Math.atan2(O.y - src.y, O.x - src.x));
      bI.set(onRim(Math.PI + c.a, R + 0.033), O, 1);
      bR.set(O, onRim(Math.PI - c.a, R), Math.max(0.05, c.Rf));
      if (!c.tir) { bT.set(O, onRim(c.b, R), 1 - c.Rf); tagB.set(`β = ${fmt(c.b / DEG, 1)}°`); } else { bT.group.visible = false; tagB.set(''); }
      const r = []; for (let d = 0; d <= 90; d += 0.5) r.push([d, fresnelR(c.n, 1, d * DEG) * 100]); chR.set(0, r); chR.set(1, [[P.a, c.Rf * 100]]);
    } else { segs.forEach((b, j) => b.set(zig[j], zig[j + 1], 1)); out.set(endP, new THREE.Vector3(endP.x + 0.099, endP.y, 0.05), 1); }
  }
  lab.view('Диск (жақын)', { target: C.clone(), r: 0.45, th: 0, ph: Math.PI / 2 });
  lab.view('Талшық', VF);
  update();
}
