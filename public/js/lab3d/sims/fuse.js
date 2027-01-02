// Пәтердегі электр желісі (U = 220 В): құралдар параллель қосылады, жалпы ток I = ΣP / U.
// Ток сақтандырғыш номиналынан асса, балқымалы сым қызып (Джоуль жылуы ∝ I²t) күйеді де, тізбек үзіледі.
// Қызу моделі — 2D нұсқадағы сапалық модель (номиналдан 2 есе артық токта ≈ 0,3 с). Қысқа тұйықталу тогы 400 А деп алынған.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { fuseHeatStep } from '../physics.js';

export const meta = {
  title: 'Сақтандырғыш және электр желісінің жүктемесі',
  view: { target: new THREE.Vector3(-0.05, TABLE_Y + 0.13, 0), r: 1.2, th: 0.12, ph: 1.3 },
  tip: 'Құралдарды бір-бірлеп қос · жалпы ток сақтандырғыштың номиналынан асқанда не болады?',
};
const U = 220, DEV = [['Шам 100 Вт', 100], ['Теледидар 150 Вт', 150], ['Үтік 1000 Вт', 1000], ['Шәйнек 2000 Вт', 2000], ['Шаңсорғыш 1400 Вт', 1400], ['Жылытқыш 1500 Вт', 1500]], Y = TABLE_Y, I_SHORT = 400;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'fuse', label: 'Сақтандырғыш номиналы', value: '16', options: [['6', '6 А'], ['10', '10 А'], ['16', '16 А'], ['25', '25 А']] },
    ...DEV.map((d, i) => ({ type: 'check', key: 'd' + i, label: d[0], value: i === 0 })),
    { type: 'button', key: 'short', label: 'Қысқа тұйықталу!' },
    { type: 'button', key: 'replace', label: 'Сақтандырғышты ауыстыру' },
  ], (k) => { if (k === 'short') S.short = true; if (k === 'replace') { S.blown = false; S.short = false; S.heat = 0; } if (k === 'fuse') S.heat = 0; });
  const S = { blown: false, heat: 0, short: false, t: 0 };
  const power = () => DEV.reduce((s, d, i) => s + (P['d' + i] ? d[1] : 0), 0);
  const current = () => (S.blown ? 0 : S.short ? I_SHORT : power() / U);
  lab.readouts([
    { key: 'P', label: 'Қосылған қуат ΣP', unit: 'Вт', digits: 0 },
    { key: 'I', label: 'Жалпы ток I = ΣP / U', unit: 'А', digits: 1 },
    { key: 'In', label: 'Сақтандырғыш номиналы', unit: 'А', digits: 0 },
    { key: 'st', label: 'Сақтандырғыш' },
  ], () => ({ P: power(), I: current(), In: +P.fuse, st: S.blown ? 'КҮЙДІ — тізбек үзілді' : current() > +P.fuse ? 'қызып жатыр…' : 'қалыпты' }));
  lab.charts();
  const ch = lab.chart({ title: 'Желідегі ток I(t) және сақтандырғыш номиналы', x: { label: 't, с', window: 20 }, y: { label: 'I, А', min: 0, max: 40 }, series: [{ name: 'I', color: '#d2382b', width: 2 }, { name: 'номинал', color: '#1d7a45', dash: [5, 4], width: 1.2 }] });
  lab.note('Құралдар желіге параллель қосылады, сондықтан әр құрал қосылған сайын жалпы ток артады: I = (P₁ + P₂ + …)/U. Сымдар мен розеткалар шектен тыс токта қызып, өрт шығуы мүмкін. Балқымалы сақтандырғыштың жіңішке сымы номиналдан үлкен токта (Q = I²Rt) тез қызып балқиды да, тізбекті үзеді. Қысқа тұйықталуда кедергі өте аз болғандықтан ток жүздеген амперге жетеді — сақтандырғыш бірден күйеді.');

  // ---------- щит ----------
  const panel = new THREE.Group(); panel.position.set(-0.4, Y, -0.08); lab.add(panel);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.08), lab.MAT.painted(0xd9dde0, 0.5)); box.position.y = 0.15; panel.add(box);
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false });
  const cart = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 20, 1, true), glassM); cart.position.set(0, 0.2, 0.055); panel.add(cart);
  for (const s of [-1, 1]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.014, 20), lab.MAT.metal('brass')); cap.position.set(0, 0.2 + s * 0.047, 0.055); panel.add(cap); }
  const fwM = new THREE.MeshStandardMaterial({ color: 0xb0b4b8, emissive: 0x000000, metalness: 0.6, roughness: 0.3 });
  const fw = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0009, 1, 6), fwM); panel.add(m); return m; });
  lab.tag(cart, 'Балқымалы сақтандырғыш', new THREE.Vector3(0.0, 0.07, 0));
  const am = I.meter({ kind: 'A', max: 30, minor: 1, labels: 5, unitLabel: 'A' }); am.group.position.set(0, 0.02, 0.06); am.group.scale.setScalar(0.9); panel.add(am.group);
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); spark.userData.shadow = false; lab.add(spark);
  // ұзартқыш
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.05), lab.MAT.plastic(0xf2f2f0)); strip.position.set(0.08, Y + 0.0125, 0.2); lab.add(strip);
  const cable = I.wire({ color: 0x2b2f33 }); lab.add(cable.group); cable.set(new THREE.Vector3(-0.23, Y + 0.012, 0.2), new THREE.Vector3(-0.4, Y + 0.05, -0.03), Y);
  // құралдар
  const X = (i) => -0.15 + i * 0.11, devs = [];
  function mk(i) {
    const g = new THREE.Group(); g.position.set(X(i), Y, 0); lab.add(g); let glow = null, anim = null;
    if (i === 0) { const l = I.lamp(); g.add(l.group); glow = l; }
    if (i === 1) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.012), lab.MAT.plastic(0x1b1d20)); b.position.y = 0.05; const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.082, 0.052), new THREE.MeshStandardMaterial({ color: 0x050607, emissive: 0x000000 })); sc.position.set(0, 0.05, 0.0065); const st = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.025), lab.MAT.plastic(0x1b1d20)); st.position.y = 0.01; g.add(b, sc, st); anim = (on, t) => sc.material.emissive.setHSL((t * 0.1) % 1, 0.6, on ? 0.35 : 0); }
    if (i === 2) { const sh = new THREE.Shape(); sh.moveTo(-0.05, 0); sh.lineTo(0.05, 0); sh.quadraticCurveTo(0.03, 0.025, -0.05, 0.03); sh.lineTo(-0.05, 0); const b = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }), lab.MAT.plastic(0x3f7fc8)); b.position.set(0, 0.006, -0.02); const plate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.006, 0.042), new THREE.MeshStandardMaterial({ color: 0xbfc4c8, metalness: 0.8, roughness: 0.25, emissive: 0x000000 })); plate.position.y = 0.003; g.add(b, plate); anim = (on) => plate.material.emissive.setRGB(on ? 0.35 : 0, on ? 0.06 : 0, 0); }
    if (i === 3) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.09, 24), lab.MAT.metal('steel')); b.position.y = 0.055; const base = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.01, 24), lab.MAT.plastic(0x222222)); base.position.y = 0.005; const h = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.005, 8, 20, Math.PI), lab.MAT.plastic(0x222222)); h.position.set(-0.035, 0.06, 0); h.rotation.z = Math.PI / 2; const led = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), new THREE.MeshStandardMaterial({ color: 0x331111, emissive: 0x000000 })); led.position.set(0.0, 0.012, 0.038); g.add(b, base, h, led); anim = (on) => led.material.emissive.setHex(on ? 0x3399ff : 0); }
    if (i === 4) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 24), lab.MAT.plastic(0xd2382b)); b.rotation.z = Math.PI / 2; b.position.y = 0.035; const w = []; for (const s of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.01, 16), lab.MAT.plastic(0x222222)); wh.rotation.x = Math.PI / 2; wh.position.set(0.025, 0.015, s * 0.037); g.add(wh); w.push(wh); } const fanr = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.05, 0.006), lab.MAT.plastic(0x333333)); fanr.position.set(0.042, 0.035, 0); g.add(b, fanr); anim = (on, t) => { if (on) fanr.rotation.x = t * 40; }; }
    if (i === 5) { for (let k = 0; k < 6; k++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.08, 0.04), new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.5, emissive: 0x000000 })); f.position.set(-0.03 + k * 0.012, 0.05, 0); g.add(f); } const feet = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.05), lab.MAT.plastic(0x888888)); feet.position.y = 0.005; g.add(feet); anim = (on) => g.children.forEach((c, k) => { if (k < 6) c.material.emissive.setRGB(on ? 0.25 : 0, on ? 0.05 : 0, 0); }); }
    const cord = I.wire({ color: 0x2b2f33, radius: 0.0012 }); lab.add(cord.group); cord.set(new THREE.Vector3(X(i), Y + 0.01, 0.02), new THREE.Vector3(X(i) + 0.005, Y + 0.025, 0.2), Y);
    const plug = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.012, 0.02), lab.MAT.plastic(0x2b2f33)); plug.position.set(X(i) + 0.005, Y + 0.031, 0.2); lab.add(plug);
    const tg = lab.tag(g, DEV[i][0], new THREE.Vector3(0, i % 2 ? 0.13 : 0.11, 0));
    devs.push({ g, glow, anim, plug, cord, tg });
  }
  for (let i = 0; i < DEV.length; i++) mk(i);

  lab.onStep((dt) => {
    S.t += dt; const Ii = current(), In = +P.fuse;
    if (!S.blown) { S.heat = fuseHeatStep(S.heat, Ii, In, dt); if (S.heat > 1) { S.blown = true; S.boom = 0.6; } }
    S.boom = Math.max(0, (S.boom || 0) - dt);
    ch.push(0, S.t, Math.min(40, S.blown ? 0 : Ii)); ch.push(1, S.t, In);
  });
  lab.onFrame((dt, t) => {
    const Ii = current(), live = !S.blown;
    devs.forEach((d, i) => { const on = P['d' + i] && live && !S.short; d.plug.visible = !!P['d' + i]; d.cord.group.visible = !!P['d' + i]; if (d.glow) d.glow.glow(on ? 3 : 0); if (d.anim) d.anim(on, t); });
    const h = Math.min(1, S.heat); fwM.emissive.setRGB(h * 0.9, h * 0.25, 0);
    fw[0].visible = fw[1].visible = true;
    if (S.blown) { fw[0].scale.y = 0.03; fw[0].position.set(0, 0.2 + 0.025, 0.055); fw[1].scale.y = 0.03; fw[1].position.set(0, 0.2 - 0.025, 0.055); }
    else { fw[0].scale.y = 0.08; fw[0].position.set(0, 0.2, 0.055); fw[1].visible = false; }
    panel.updateMatrixWorld(true); cart.getWorldPosition(spark.position);
    spark.material.opacity = S.boom > 0 ? S.boom * 1.4 : 0; spark.scale.setScalar(1 + (0.6 - (S.boom || 0)) * 2);
    am.update(Math.min(31, Ii), dt);
  });
  lab.onReset(() => { S.blown = false; S.short = false; S.heat = 0; S.t = 0; ch.clear(); });
  lab.view('Щит (жақын)', { target: new THREE.Vector3(-0.4, Y + 0.15, -0.03), r: 0.45, th: 0.2, ph: 1.45 });
  lab.play();
}
