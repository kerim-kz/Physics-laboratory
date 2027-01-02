// Магнит өрісі: түзу ток (Эрстед тәжірибесі), тогы бар катушка (соленоид) және тұрақты магнит. Тақтадағы компастар
// өрістің горизонталь құраушысы бойымен бұрылады (Жердің өрісі де ескеріледі: B_Ж,гор ≈ 25 мкТл, солтүстік — −z, болжам).
// Түзу ток: B = μ₀I/(2πr); соленоид (N = 200, L = 20 см, a = 4 см) — Био–Савар заңы бойынша сандық; магнит — полюстер моделі.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { bWire, bSolenoid, bSolenoidAxis, bMagnet } from '../physics.js';

export const meta = {
  title: 'Магнит өрісі: ток және магнит',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.12, 0.02), r: 0.8, th: 0.15, ph: 0.75 },
  tip: 'Ток күшін және бағытын өзгерт — компас тілдері бұрылады · тесламетр зондын (сары) тақта бойымен сүйреп, B-ны өлше',
};
const YB = TABLE_Y + 0.12, BW = 0.56, BD = 0.4, NS = 200, LS = 0.2, AS = 0.04, MUQ = 5.8e-5, LM = 0.1, BE = 25e-6;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Өріс көзі', value: 'wire', options: [['wire', 'Түзу ток (тік өткізгіш)'], ['solenoid', 'Тогы бар катушка (соленоид)'], ['magnet', 'Тұрақты жолақ магнит']] },
    { type: 'range', key: 'I', label: 'Ток күші I (таңбасы — бағыты)', min: -10, max: 10, step: 0.5, value: 5, unit: 'А', digits: 1, when: (p) => p.mode !== 'magnet' },
    { type: 'check', key: 'earth', label: 'Жердің магнит өрісін ескеру', value: true },
    { type: 'check', key: 'lines', label: 'Күш сызықтарын көрсету', value: true },
  ], () => rebuild());
  const S = { px: 0.08, pz: 0.06 };
  const B = (x, z, earth = P.earth) => {
    let b = P.mode === 'wire' ? bWire(P.I, x, z) : P.mode === 'solenoid' ? bSolenoid(P.I, NS, LS, AS, x, 0, z, 16) : bMagnet(MUQ, LM, x, 0, z);
    if (earth) b = [b[0], b[1], b[2] - BE];
    return b;
  };
  lab.readouts([
    { key: 'B', label: 'Зондтағы өріс |B| (көзден)', unit: 'мкТл', digits: 1 },
    { key: 'th', label: '' },
    { key: 'Bt', label: 'Жердің өрісімен қосындысы', unit: 'мкТл', digits: 1 },
    { key: 'dir', label: '' },
  ], () => {
    const b = B(S.px, S.pz, false), bt = B(S.px, S.pz, true), m = Math.hypot(...b) * 1e6, r = Math.hypot(S.px, S.pz);
    const th = P.mode === 'wire' ? ['Теория μ₀I/(2πr), r = ' + fmt(r * 100, 1) + ' см', fmt((2e-7 * Math.abs(P.I)) / Math.max(r, 1e-3) * 1e6, 1) + ' мкТл'] : P.mode === 'solenoid' ? ['Соленоид ішінде μ₀NI/L', fmt(((4e-7 * Math.PI * NS * Math.abs(P.I)) / LS) * 1e3, 2) + ' мТл'] : ['Магнит: N полюсі', '+x жақта (қызыл)'];
    const dir = P.mode === 'wire' ? ['Ток бағыты', P.I > 0 ? 'жоғары ↑' : P.I < 0 ? 'төмен ↓' : 'ток жоқ'] : P.mode === 'solenoid' ? ['Соленоидтың N полюсі', P.I > 0 ? '+x жақта (оң)' : P.I < 0 ? '−x жақта (сол)' : '—'] : ['Өріс сызықтары', 'N-нен шығып, S-ке кіреді'];
    return { B: m, th, Bt: Math.hypot(bt[0], bt[2]) * 1e6, dir };
  });
  lab.charts();
  const ch = lab.chart({ title: '', x: { label: '', min: 0 }, y: { label: 'B, мкТл', min: 0, minSpan: 10 }, series: [{ name: 'теория', color: '#1f5fd1', width: 2 }, { name: 'зонд', color: '#d2382b', width: 0, dots: true }] });
  lab.note('Эрстед тәжірибесі (1820): тогы бар өткізгіштің маңында компас тілі бұрылады — ток магнит өрісін туғызады. Түзу токтың өріс сызықтары — өткізгішті қоршаған концентрлік шеңберлер, бағыты оң бұрғы (оң қол) ережесімен анықталады; B = μ₀I/(2πr). Тогы бар катушканың өрісі жолақ магниттің өрісіне ұқсайды, ішінде біртекті: B = μ₀NI/L. Ток аз болғанда компастар Жердің өрісі бойымен (солтүстікке) бағытталады — екі өрістің векторлық қосындысын көрсетеді.');

  // ---------- тақта ----------
  const board = new THREE.Mesh(new THREE.BoxGeometry(BW, 0.006, BD), new THREE.MeshPhysicalMaterial({ color: 0xf4f6f8, transparent: true, opacity: 0.55, roughness: 0.15, depthWrite: false })); board.position.set(0, YB - 0.003, 0); lab.add(board);
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, YB - TABLE_Y, 10), lab.MAT.metal('steel')); l.position.set((a * BW) / 2 - a * 0.02, (YB + TABLE_Y) / 2, (b * BD) / 2 - b * 0.02); lab.add(l); });
  const nT = lab.tag(new THREE.Object3D(), 'С (солтүстік) ↑', new THREE.Vector3(0, YB + 0.01, -BD / 2 - 0.03));
  // компастар торы
  const comp = [], cases = new THREE.CylinderGeometry(0.013, 0.013, 0.006, 24), caseM = lab.MAT.plastic(0x2f3a44), glassM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false });
  const nN = new THREE.ConeGeometry(0.0035, 0.011, 8), redM = new THREE.MeshStandardMaterial({ color: 0xd2382b, roughness: 0.5 }), bluM = new THREE.MeshStandardMaterial({ color: 0x2b5fa8, roughness: 0.5 });
  for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) {
    const x = -0.24 + i * 0.06, z = -0.15 + j * 0.06; if (Math.hypot(x, z) < 0.03) continue;
    const g = new THREE.Group(); g.position.set(x, YB, z); lab.add(g);
    const cs = new THREE.Mesh(cases, caseM); cs.position.y = 0.003; g.add(cs);
    const nd = new THREE.Group(); nd.position.y = 0.008; g.add(nd);
    const a = new THREE.Mesh(nN, redM); a.rotation.z = -Math.PI / 2; a.position.x = 0.0055; nd.add(a);
    const b = new THREE.Mesh(nN, bluM); b.rotation.z = Math.PI / 2; b.position.x = -0.0055; nd.add(b);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(0.012, 20), glassM); gl.rotation.x = -Math.PI / 2; gl.position.y = 0.011; g.add(gl);
    comp.push({ g, nd, x, z });
  }
  // түзу өткізгіш + ток көзі
  const wireG = new THREE.Group(); lab.add(wireG);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.34, 16), lab.MAT.metal('copper')); rod.position.set(0, YB + 0.05, 0); wireG.add(rod);
  const iArrow = I.arrow({ color: 0xffb21a, radius: 0.003 }); wireG.add(iArrow.group);
  const wT = lab.tag(rod, '', new THREE.Vector3(0.03, 0.15, 0));
  // соленоид
  const solG = new THREE.Group(); lab.add(solG);
  const hx = I.helix({ R: AS, wire: 0.0022, turns: 20, L: LS }); hx.mesh.material = lab.MAT.metal('copper'); hx.mesh.rotation.z = Math.PI / 2; hx.mesh.position.set(-LS / 2, YB, 0); solG.add(hx.mesh);
  const sT = lab.tag(solG, '', new THREE.Vector3(0, YB + 0.08, 0));
  // магнит
  const mag = I.barMagnet({ L: LM, T: 0.016 }); mag.group.position.set(0, YB + 0.008, 0); lab.add(mag.group);
  // күш сызықтары
  const lines = new THREE.Group(); lab.add(lines);
  const lineM = new THREE.LineBasicMaterial({ color: 0x2fa84f, transparent: true, opacity: 0.8 });
  // тесламетр зонды
  const probe = new THREE.Group(); lab.add(probe);
  const pHead = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.004, 0.03), lab.MAT.painted(0xe0b020, 0.5)); probe.add(pHead);
  const pStick = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.12, 10), lab.MAT.plastic(0x1d2226)); pStick.rotation.x = Math.PI / 2; pStick.position.z = 0.075; probe.add(pStick);
  const pT = lab.tag(probe, '', new THREE.Vector3(0, 0.03, 0));
  lab.draggable(probe, { normal: new THREE.Vector3(0, 1, 0), onDrag(p) { S.px = Math.max(-0.26, Math.min(0.26, p.x)); S.pz = Math.max(-0.18, Math.min(0.18, p.z)); placeProbe(); }, onEnd() { rec(); } });
  const recs = [];
  function rec() { const b = B(S.px, S.pz, false), m = Math.hypot(...b) * 1e6; if (P.mode === 'wire') recs.push([Math.hypot(S.px, S.pz) * 100, m]); else if (Math.abs(S.pz) < 0.015) recs.push([S.px * 100, m]); ch.set(1, recs.slice()); }
  function placeProbe() { probe.position.set(S.px, YB + 0.004, S.pz); const b = B(S.px, S.pz, false); pT.set(`|B| = ${fmt(Math.hypot(...b) * 1e6, 1)} мкТл`); }

  function trace(x0, z0, dir, maxN = 400) {
    const pts = [new THREE.Vector3(x0, YB + 0.002, z0)]; let x = x0, z = z0; const h = 0.004;
    for (let k = 0; k < maxN; k++) {
      const f = (xx, zz) => { const b = B(xx, zz, false), m = Math.hypot(b[0], b[2]) || 1; return [(dir * b[0]) / m, (dir * b[2]) / m]; };
      const k1 = f(x, z), k2 = f(x + (h / 2) * k1[0], z + (h / 2) * k1[1]); x += h * k2[0]; z += h * k2[1];
      if (Math.abs(x) > BW / 2 - 0.01 || Math.abs(z) > BD / 2 - 0.01) break;
      if (P.mode === 'magnet' && Math.abs(x) < LM / 2 - 0.004 && Math.abs(z) < 0.008) break;
      pts.push(new THREE.Vector3(x, YB + 0.002, z));
      if (k > 20 && pts[0].distanceTo(pts[pts.length - 1]) < h * 1.2) { pts.push(pts[0].clone()); break; }
    }
    return pts;
  }
  function drawLines() {
    while (lines.children.length) { const c = lines.children.pop(); c.geometry.dispose(); }
    if (!P.lines || (P.mode !== 'magnet' && P.I === 0)) return;
    const seeds = [];
    if (P.mode === 'wire') for (const r of [0.03, 0.06, 0.1, 0.15]) seeds.push([r, 0, 1]);
    else if (P.mode === 'solenoid') for (let k = -3; k <= 3; k++) { seeds.push([0, k * 0.011, 1]); seeds.push([0, k * 0.011, -1]); }
    else for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; seeds.push([LM / 2 + 0.012 * Math.cos(a), 0.012 * Math.sin(a), 1]); seeds.push([-LM / 2 - 0.012 * Math.cos(a), 0.012 * Math.sin(a), -1]); }
    for (const [x, z, d] of seeds) { const pts = trace(x, z, d); if (pts.length > 2) lines.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineM)); }
  }
  function rebuild() {
    wireG.visible = P.mode === 'wire'; solG.visible = P.mode === 'solenoid'; mag.group.visible = P.mode === 'magnet';
    wT.hidden = P.mode !== 'wire'; sT.hidden = P.mode !== 'solenoid';
    comp.forEach((c) => { const inside = (P.mode === 'solenoid' && Math.abs(c.x) < LS / 2 + 0.015 && Math.abs(c.z) < AS + 0.015) || (P.mode === 'magnet' && Math.abs(c.x) < LM / 2 + 0.015 && Math.abs(c.z) < 0.02); c.g.visible = !inside; const b = B(c.x, c.z); c.nd.rotation.y = Math.atan2(-b[2], b[0]); });
    iArrow.set(new THREE.Vector3(0.012, YB + 0.05, 0), new THREE.Vector3(0, Math.sign(P.I), 0), P.I === 0 ? 0.0001 : 0.08); iArrow.group.visible = P.I !== 0;
    wT.set(`I = ${fmt(Math.abs(P.I), 1)} А ${P.I >= 0 ? '↑' : '↓'}`); sT.set(`Соленоид: N = ${NS}, L = 20 см, I = ${fmt(P.I, 1)} А`);
    nT.hidden = !P.earth;
    drawLines(); placeProbe();
    // теория графигі
    recs.length = 0; const pts = [];
    if (P.mode === 'wire') { for (let r = 1; r <= 25; r += 0.25) pts.push([r, ((2e-7 * Math.abs(P.I)) / (r / 100)) * 1e6]); ch.config({ title: 'Түзу ток өрісі B(r) = μ₀I/(2πr)', x: { label: 'r, см', min: 0, max: 25 } }); }
    else if (P.mode === 'solenoid') { for (let x = -26; x <= 26; x += 0.5) pts.push([x, Math.abs(bSolenoidAxis(P.I, NS, LS, AS, x / 100)) * 1e6]); ch.config({ title: 'Соленоид осіндегі өріс B(x) (зондты осьте ұста)', x: { label: 'x, см', min: -26, max: 26 } }); }
    else { for (let x = -26; x <= 26; x += 0.25) { const xx = x / 100; if (Math.abs(xx) < LM / 2 + 0.005) { pts.push([x, NaN]); continue; } const b = bMagnet(MUQ, LM, xx, 0, 0); pts.push([x, Math.min(5000, Math.abs(b[0]) * 1e6)]); } ch.config({ title: 'Магнит осіндегі өріс B(x) (зондты осьте ұста)', x: { label: 'x, см', min: -26, max: 26 } }); }
    ch.set(0, pts); ch.set(1, []);
  }
  lab.view('Компастар (жақыннан)', { target: new THREE.Vector3(0.05, YB, 0.03), r: 0.32, th: 0.1, ph: 0.5 });
  rebuild();
}
