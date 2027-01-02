// Жылуберілу түрлері. 1) Жылуөткізгіштік: төрт шыбық (мыс, алюминий, болат, шыны) қыздырылған блокқа бекітілген,
// бойына балауызбен шегелер жабыстырылған; T(x, t) — ∂T/∂t = α∂²T/∂x² − β(T − T₀) (шыбықтың бүйір беті ауаға жылу береді).
// 2) Конвекция: бір шетінен қыздырылған сулы ыдыстағы ағын (сапалық модель, бір айналым ұяшығы).
// 3) Сәуле шығару: қара күңгірт және жылтыр (күміс түсті) ыдыстар инфрақызыл шамнан бірдей қашықтықта.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { RODS, rodStep, radCanStep } from '../physics.js';

export const meta = {
  title: 'Жылуберілу түрлері: жылуөткізгіштік, конвекция, сәуле шығару',
  view: { target: new THREE.Vector3(-0.08, TABLE_Y + 0.11, 0), r: 0.6, th: 0.15, ph: 0.95 },
  tip: 'Жылуберілу түрін таңдап, «Бастау» бас · уақыт жеделдетілген (өткізгіштік ×10, конвекция ×20, сәуле ×40), оқулар — нақты секунд',
};
const KEYS = ['cu', 'al', 'fe', 'glass'], NX = 40, LR = 0.2, PINS = [0.04, 0.08, 0.12, 0.16], SPEED = { cond: 10, conv: 20, rad: 40 }, T_HOT = 300, T_WAX = 55;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Жылуберілу түрі', value: 'cond', options: [['cond', 'Жылуөткізгіштік'], ['conv', 'Конвекция'], ['rad', 'Сәуле шығару']] },
  ], () => { lab.pause(); init(); show(); });
  const S = {};
  lab.readouts([
    { key: 't', label: 'Уақыт', unit: 'с', digits: 0 },
    { key: 'a', label: '—' }, { key: 'b', label: '—' }, { key: 'c', label: '—' }, { key: 'd', label: '—' },
    { key: 'info', label: 'Нәтиже' },
  ], () => {
    if (P.mode === 'cond') { const o = { t: S.t }; KEYS.forEach((k, i) => (o['abcd'[i]] = [`${RODS[k][0]}: түскен шегелер`, `${S.fell[k].length} / 4` + (S.fell[k].length ? ` (соңғысы ${fmt(S.fell[k][S.fell[k].length - 1], 0)} с)` : '')])); const f = KEYS.filter((k) => S.fell[k].length); o.info = f.length ? 'Балауызы ерігендер: ' + f.map((k) => RODS[k][0]).join(', ') : 'Әзірге ешбір шеге түспеді'; return o; }
    if (P.mode === 'conv') return { t: S.t, a: ['Жоғарғы қабаттағы су', `${fmt(S.Ttop, 1)} °C`], b: ['Түбіндегі су (қыздырғыштан алыс)', `${fmt(S.Tbot, 1)} °C`], c: ['—', '—'], d: ['—', '—'], info: 'Жылы су жоғары көтеріліп, суығы төмен түседі (ағын — сапалық модель)' };
    return { t: S.t, a: ['Қара күңгірт ыдыстағы су', `${fmt(S.Tb, 1)} °C`], b: ['Жылтыр ыдыстағы су', `${fmt(S.Tw, 1)} °C`], c: ['Шамның сәулеленуі (бет маңында)', `${fmt(1000, 0)} Вт/м²`], d: ['—', '—'], info: S.t > 0 ? `Қара ыдыс ${fmt(S.Tb - S.Tw, 1)} °C жылырақ` : '—' };
  });
  lab.charts();
  const chC = lab.chart({ title: 'Шыбықтардағы температураның таралуы T(x)', x: { label: 'x, см', min: 0, max: 20 }, y: { label: 'T, °C', min: 0, max: 300 }, series: [...KEYS.map((k) => ({ name: RODS[k][0], color: RODS[k][2], width: 2 })), { name: `балауыздың еру температурасы ≈ ${T_WAX} °C`, color: '#8a94a0', dash: [5, 4], width: 1 }] });
  const chR = lab.chart({ title: 'Ыдыстардағы судың температурасы T(t)', x: { label: 't, с', min: 0, minSpan: 300 }, y: { label: 'T, °C', min: 15, minSpan: 15 }, series: [{ name: 'қара күңгірт (α ≈ 0,95)', color: '#222', width: 2 }, { name: 'жылтыр (α ≈ 0,1)', color: '#9aa4ae', width: 2 }] });
  lab.note('Жылуөткізгіштік — заттың өзі орын ауыстырмай, бөлшектердің соқтығысуы арқылы жылу берілуі. Металдар (әсіресе мыс) жылуды жақсы, шыны нашар өткізеді: шыбық бойындағы шегелер мыста ең бірінші түседі, шыныда мүлдем түспейді. Конвекция — сұйық немесе газ ағындарымен жылудың тасымалдануы: қызған су кеңейіп, тығыздығы кемиді де, жоғары көтеріледі. Сәуле шығару — электромагниттік толқындар арқылы, тіпті вакуумда да. Қара күңгірт бет сәулені жақсы жұтады, жылтыр бет шағылдырады. Ескерту: ақ бояу көрінетін жарықты шағылдырса да, инфрақызыл сәулені жақсы жұтады — сондықтан тәжірибеде қара мен жылтыр (металл) бет салыстырылады.');

  // ================= 1) жылуөткізгіштік =================
  const gC = new THREE.Group(); lab.add(gC);
  const blk = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.2), lab.MAT.metal('brass')); blk.position.set(-0.2, TABLE_Y + 0.14, 0); gC.add(blk);
  [-1, 1].forEach((sg) => { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 10), lab.MAT.metal('steel')); post.position.set(-0.2, TABLE_Y + 0.07, sg * 0.08); gC.add(post); const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.008, 16), lab.MAT.painted(0x3a4249, 0.6)); ft.position.set(-0.2, TABLE_Y + 0.004, sg * 0.08); gC.add(ft); });
  [0.05, 0.1, 0.15, 0.2].forEach((x) => { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.13, 0.1), lab.MAT.wood()); sp.position.set(-0.17 + x + 0.003, TABLE_Y + 0.065, 0); if (x === 0.2) gC.add(sp); });
  const lampB = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.05, 24), lab.MAT.glass(lab.quality)); lampB.position.set(-0.2, TABLE_Y + 0.025, 0); gC.add(lampB);
  const flames = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.05, 12, 1, true), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffb347 : 0x4fa3ff, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(-0.2, TABLE_Y + 0.08, 0); gC.add(m); flames.push(m); }
  const tgC = [], tgV = [], tgR = [];
  tgC.push(lab.tag(lampB, 'Спирт шамы', new THREE.Vector3(0, -0.02, 0.05)), lab.tag(blk, `Жез блок (≈ ${T_HOT} °C)`, new THREE.Vector3(0, 0.05, 0)));
  const rods = {}, pinG = new THREE.SphereGeometry(0.0045, 12, 8), waxM = new THREE.MeshStandardMaterial({ color: 0xf1e6c2, roughness: 0.6 });
  KEYS.forEach((k, i) => {
    const z = -0.075 + i * 0.05, mat = k === 'cu' ? lab.MAT.metal('copper') : k === 'al' ? lab.MAT.metal('aluminum') : k === 'fe' ? lab.MAT.metal('steel') : lab.MAT.glass(lab.quality);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, LR, 16), mat); rod.rotation.z = Math.PI / 2; rod.position.set(-0.17 + LR / 2, TABLE_Y + 0.14, z); gC.add(rod);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, LR, 16, NX, true), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); glow.rotation.z = Math.PI / 2; glow.position.copy(rod.position); gC.add(glow);
    const cols = new Float32Array(glow.geometry.attributes.position.count * 3); glow.geometry.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const pins = PINS.map((x) => { const p = new THREE.Group(); const wax = new THREE.Mesh(new THREE.SphereGeometry(0.004, 10, 8), waxM); const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.0008, 0.0008, 0.025, 6), lab.MAT.metal('steel')); nail.position.y = -0.016; const head = new THREE.Mesh(pinG, lab.MAT.metal('chrome')); head.scale.set(0.5, 0.15, 0.5); head.position.y = -0.004; p.add(wax, nail, head); p.position.set(-0.17 + x, TABLE_Y + 0.136, z); gC.add(p); return { g: p, x, y0: p.position.y, vy: 0, down: false }; });
    rods[k] = { rod, glow, cols, pins, z };
    tgC.push(lab.tag(rod, RODS[k][0], new THREE.Vector3(LR / 2 + 0.03, 0, 0)));
  });
  const heatCol = (T, out, j) => { const f = Math.max(0, Math.min(1, (T - 40) / 260)); out[j] = f; out[j + 1] = f * f * 0.35; out[j + 2] = 0; };

  // ================= 2) конвекция =================
  const gV = new THREE.Group(); lab.add(gV);
  const TW = 0.3, TH = 0.18, TD = 0.08, cx = 0, cy = TABLE_Y + 0.035 + TH / 2;
  const tank = new THREE.Mesh(new THREE.BoxGeometry(TW, TH, TD), lab.MAT.glass(lab.quality)); tank.position.set(cx, cy, 0); gV.add(tank);
  const water = new THREE.Mesh(new THREE.BoxGeometry(TW - 0.006, TH - 0.02, TD - 0.006), lab.MAT.liquid(lab.quality, { color: 0xbfe0f0 })); water.position.set(cx, cy - 0.007, 0); gV.add(water);
  [-1, 1].forEach((s) => { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.035, TD), lab.MAT.painted(0x2f3a44)); leg.position.set(cx + s * (TW / 2 - 0.01), TABLE_Y + 0.0175, 0); gV.add(leg); });
  const burnV = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.02, 20), lab.MAT.metal('brass')); burnV.position.set(cx - TW / 2 + 0.05, TABLE_Y + 0.01, 0); gV.add(burnV);
  const flV = []; for (let i = 0; i < 3; i++) { const m = flames[0].clone(); m.material = flames[i % 2].material; m.position.set(cx - TW / 2 + 0.05 + (i - 1) * 0.008, TABLE_Y + 0.028, 0); m.scale.setScalar(0.5); gV.add(m); flV.push(m); }
  tgV.push(lab.tag(tank, 'Сулы шыны ыдыс, бояғыш (марганцовка түйіршіктері)', new THREE.Vector3(0, TH / 2 + 0.03, 0)));
  const NP = 260, parts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0028, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), NP); parts.frustumCulled = false; gV.add(parts);
  const thTop = I.thermometer({ L: 0.16, min: 0, max: 100 }), thBot = I.thermometer({ L: 0.16, min: 0, max: 100 });
  thTop.group.position.set(cx + TW / 2 - 0.04, cy + TH / 2 - 0.05, 0.02); thBot.group.position.set(cx + TW / 2 - 0.08, cy - TH / 2 + 0.01, 0.02); gV.add(thTop.group, thBot.group);
  thTop.group.scale.setScalar(0.7); thBot.group.scale.setScalar(0.7);

  // ================= 3) сәуле шығару =================
  const gR = new THREE.Group(); lab.add(gR);
  const lampR = new THREE.Group(); const reflector = new THREE.Mesh(new THREE.SphereGeometry(0.06, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.2), lab.MAT.metal('chrome')); reflector.material = reflector.material.clone(); reflector.material.side = THREE.DoubleSide; reflector.rotation.x = Math.PI; const bulbR = new THREE.Mesh(new THREE.SphereGeometry(0.03, 24, 16), new THREE.MeshStandardMaterial({ color: 0xaa2211, emissive: 0xff3311, emissiveIntensity: 0.2 }));
  bulbR.position.y = -0.03; lampR.add(reflector, bulbR); lampR.rotation.z = Math.PI; lampR.position.set(0, TABLE_Y + 0.12, 0); gR.add(lampR);
  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.12, 12), lab.MAT.metal('chrome')); lampPole.position.set(0, TABLE_Y + 0.06, -0.0); gR.add(lampPole);
  lampR.rotation.set(0, 0, 0); lampR.position.set(0, TABLE_Y + 0.15, 0); reflector.rotation.x = 0; bulbR.position.y = 0;
  const irLight = new THREE.PointLight(0xff5533, 0, 0.8, 1.5); irLight.position.set(0, TABLE_Y + 0.15, 0); gR.add(irLight);
  tgR.push(lab.tag(bulbR, 'Инфрақызыл шам', new THREE.Vector3(0, 0.06, 0)));
  const cans = [['b', -0.2, new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.95 }), 'Қара күңгірт'], ['w', 0.2, lab.MAT.metal('aluminum'), 'Жылтыр (күміс түсті)']].map(([k, x, m, name]) => {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.11, 32), m); can.position.set(x, TABLE_Y + 0.055, 0); gR.add(can);
    const th = I.thermometer({ L: 0.16, min: 0, max: 100 }); th.group.position.set(x, TABLE_Y + 0.08, 0); gR.add(th.group);
    tgR.push(lab.tag(can, name, new THREE.Vector3(0, -0.03, 0.06))); return { k, can, th };
  });
  const rays = []; for (let i = 0; i < 10; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 1, 6), new THREE.MeshBasicMaterial({ color: 0xff6644, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })); gR.add(r); rays.push(r); }

  // ================= күй және қадам =================
  function init() {
    S.t = 0; S.T = {}; S.fell = {}; KEYS.forEach((k) => { S.T[k] = new Float64Array(NX + 1).fill(20); S.fell[k] = []; rods[k].pins.forEach((p) => { p.down = false; p.vy = 0; p.g.position.y = p.y0; p.g.rotation.set(0, 0, 0); }); });
    S.Tb = S.Tw = 20; S.Ttop = S.Tbot = 20;
    S.pts = []; let sd = 17; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < NP; i++) S.pts.push({ x: 0.035 + rnd() * 0.03, y: 0.004 + rnd() * 0.012, z: (rnd() - 0.5) * 0.5, hot: 0 }); // марганцовка түйіршіктері — қыздырғыштың үстінде, түбінде
    chC.clear(); chR.clear(); drawProfiles();
  }
  function drawProfiles() { KEYS.forEach((k, i) => chC.set(i, Array.from(S.T[k], (T, j) => [(j * LR * 100) / NX, T]))); chC.set(4, [[0, T_WAX], [20, T_WAX]]); }
  lab.onStep((dt) => {
    const D = dt * SPEED[P.mode]; S.t += D;
    if (P.mode === 'cond') {
      const n = Math.ceil(D / 0.1), h = D / n;
      KEYS.forEach((k) => { for (let s = 0; s < n; s++) rodStep(S.T[k], k, h, LR / NX, T_HOT); const j = (x) => S.T[k][Math.round((x / LR) * NX)]; rods[k].pins.forEach((p) => { if (!p.down && j(p.x) > T_WAX) { p.down = true; S.fell[k].push(S.t); } }); });
      drawProfiles();
      if (S.t >= 900) lab.pause();
    } else if (P.mode === 'conv') {
      S.Tbot = Math.min(60, S.Tbot + D * 0.004); S.Ttop = Math.min(70, S.Ttop + D * 0.006);
      if (S.t >= 1800) lab.pause();
    } else {
      const r = radCanStep(S.Tb, S.Tw, D); S.Tb = r.Tb; S.Tw = r.Tw; chR.push(0, S.t, S.Tb); chR.push(1, S.t, S.Tw);
      if (S.t >= 3600) lab.pause();
    }
  });
  const dm = new THREE.Object3D(), col = new THREE.Color();
  lab.onFrame((rdt, t) => {
    const run = lab.clock.running;
    if (P.mode === 'cond') {
      flames.forEach((m, i) => { const s = 0.8 + 0.3 * Math.sin(t * 15 + i * 2); m.scale.set(1, s, 1); m.position.y = TABLE_Y + 0.07 + 0.02 * s; m.visible = run || S.t > 0; });
      KEYS.forEach((k) => {
        const R = rods[k], pos = R.glow.geometry.attributes.position;
        for (let v = 0; v < pos.count; v++) { const f = 0.5 - pos.getY(v) / LR; heatCol(S.T[k][Math.round(Math.max(0, Math.min(1, f)) * NX)], R.cols, v * 3); }
        R.glow.geometry.attributes.color.needsUpdate = true;
        R.pins.forEach((p) => { if (p.down && p.g.position.y > TABLE_Y + 0.013) { p.vy -= 9.81 * rdt; p.g.position.y = Math.max(TABLE_Y + 0.013, p.g.position.y + p.vy * rdt); p.g.rotation.z = Math.min(1.4, p.g.rotation.z + rdt * 4); } });
      });
    } else if (P.mode === 'conv') {
      flV.forEach((m, i) => { m.visible = run || S.t > 0; m.scale.set(0.5, 0.5 * (0.8 + 0.3 * Math.sin(t * 15 + i)), 0.5); });
      // бір айналым ұяшығы: ағын функциясы ψ = sin(πx)·sin(πy), қыздырылған жақ (x = 0) бойымен жоғары
      S.pts.forEach((p, i) => {
        if (run) { const X = p.x / TW, Y = p.y / (TH - 0.02), u = -Math.sin(Math.PI * X) * Math.cos(Math.PI * Y), v = Math.cos(Math.PI * X) * Math.sin(Math.PI * Y), sp = 0.05 * Math.min(1, S.t / 60); p.x += (u * sp + (Math.random() - 0.5) * 0.02) * rdt; p.y += (v * sp + (Math.random() - 0.5) * 0.02) * rdt; p.x = Math.max(0.006, Math.min(TW - 0.006, p.x)); p.y = Math.max(0.006, Math.min(TH - 0.026, p.y)); p.hot += ((p.x < 0.08 && p.y < 0.05 ? 1 : 0) - p.hot * 0.35) * rdt * 2; p.hot = Math.max(0, Math.min(1, p.hot)); }
        dm.position.set(cx - TW / 2 + p.x, cy - TH / 2 + p.y, p.z * (TD - 0.01)); dm.updateMatrix(); parts.setMatrixAt(i, dm.matrix);
        col.setRGB(0.45 + 0.5 * p.hot, 0.1, 0.55 - 0.35 * p.hot); parts.setColorAt(i, col);
      });
      parts.instanceMatrix.needsUpdate = true; if (parts.instanceColor) parts.instanceColor.needsUpdate = true;
      thTop.set(S.Ttop); thBot.set(S.Tbot);
    } else {
      const on = run || S.t > 0; bulbR.material.emissiveIntensity = on ? 1.6 : 0.2; irLight.intensity = on ? 0.6 : 0;
      cans[0].th.set(S.Tb); cans[1].th.set(S.Tw);
      rays.forEach((r, i) => { const side = i < 5 ? -1 : 1, k = i % 5, a = new THREE.Vector3(0, TABLE_Y + 0.15, 0), b = new THREE.Vector3(side * 0.17, TABLE_Y + 0.03 + k * 0.02, 0), d = b.clone().sub(a), ph = ((t * 0.8 + k * 0.2) % 1); r.position.copy(a).addScaledVector(d, 0.2 + ph * 0.6); r.scale.set(1, 0.04, 1); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); r.material.opacity = on ? 0.6 * (1 - ph) : 0; });
    }
  });
  function show() {
    gC.visible = P.mode === 'cond'; gV.visible = P.mode === 'conv'; gR.visible = P.mode === 'rad';
    tgC.forEach((g) => (g.hidden = P.mode !== 'cond')); tgV.forEach((g) => (g.hidden = P.mode !== 'conv')); tgR.forEach((g) => (g.hidden = P.mode !== 'rad'));
    lab.fly(P.mode === 'cond' ? meta.view : P.mode === 'conv' ? { target: new THREE.Vector3(0, TABLE_Y + 0.1, 0), r: 0.75, th: 0, ph: 1.35 } : { target: new THREE.Vector3(0, TABLE_Y + 0.08, 0), r: 0.8, th: 0, ph: 1.3 });
  }
  lab.onReset(init);
  lab.view('Шыбықтар (жақын)', { target: new THREE.Vector3(-0.07, TABLE_Y + 0.13, 0), r: 0.5, th: 0.1, ph: 1.15 });
  init(); show();
}
