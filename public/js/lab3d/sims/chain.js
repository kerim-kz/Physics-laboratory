// Тізбекті ядролық реакция: үш өлшемді модель. Мөлдір қораптағы торда уран-235 (сары) және уран-238 (көкшіл) ядролары орналасқан.
// Уран-235 ядросы нейтронды ұстаса, екі жарқыншаққа (Ba, Kr) бөлінеді, 2 немесе 3 жаңа нейтрон ұшып шығады және ≈ 200 МэВ энергия бөлінеді.
// Уран-238 нейтронды сирек жұтады (әр кездесуде 2 %), басқарушы стерженьдер (бор карбиді) нейтрондарды жұтады.
// Бұл — сапалық (масштабсыз) модель: нейтрондар баяулатылған, «ұстау қимасы» ядроның суреттегі өлшемінен үлкен; нақты реактордағы
// баяулатқыш пен жылу нейтрондары модельде жоқ. Көбею коэффициенті k = (жаңа нейтрондар) / (жойылған нейтрондар) модельдің өзінде есептеледі.
import { THREE, TABLE_Y, fmt } from '../engine.js';

export const meta = {
  title: 'Тізбекті ядролық реакция (3D модель)',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.22, 0), r: 1.05, th: 0.45, ph: 1.2 },
  tip: '«Бастау» — көзден үш нейтрон ұшады · байыту дәрежесін және басқарушы стерженьдерді өзгертіп, реакция қай кезде өшетінін тап',
};
const Y = TABLE_Y, NX = 13, NY = 8, NZ = 8, SP = 0.04, RC = 0.019, VN = 0.2, MAXN = 900;
const C = new THREE.Vector3(0, Y + 0.05 + (NY - 1) * SP / 2 + 0.025, 0), HX = ((NX - 1) * SP) / 2 + 0.025, HY = ((NY - 1) * SP) / 2 + 0.025, HZ = ((NZ - 1) * SP) / 2 + 0.025;
const RZ = [-0.14, -0.1, -0.06, -0.02, 0.02, 0.06, 0.1, 0.14], RR = 0.009;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'enr', label: 'Уран-235 үлесі (байыту)', min: 5, max: 100, step: 5, value: 60, unit: '%', digits: 0 },
    { type: 'range', key: 'rods', label: 'Басқарушы стерженьдер қатарларының саны', min: 0, max: 5, step: 1, value: 0, digits: 0 },
    { type: 'range', key: 'depth', label: 'Стерженьдердің ендірілу тереңдігі', min: 0, max: 100, step: 10, value: 100, unit: '%', digits: 0, when: (p) => p.rods > 0 },
    { type: 'button', key: 'shot', label: 'Тағы бір нейтрон жіберу' },
  ], changed);
  const S = { hist: [], nuc: [], neu: [], frag: [], fl: [], fis: 0, abs: 0, esc: 0, born: 0, t: 0, done: false, lastH: 0 };
  const rodX = () => Array.from({ length: P.rods }, (_, r) => -HX + ((r + 0.5) * 2 * HX) / P.rods);
  const rodTip = () => C.y + HY - (2 * HY * P.depth) / 100; // стержень осы биіктіктен жоғары орналасқан
  const ended = () => S.fis + S.abs + S.esc;
  // k соңғы 1 секундтағы нейтрондар бойынша (отын азайған сайын k өзгереді); дерек аз болса — басынан бергі орташа
  const kEff = () => { const h = S.hist, o = h.length > 10 ? h[h.length - 11] : null, e = ended(); if (o && e - o[1] >= 12) return (S.born - o[0]) / (e - o[1]); return e >= 15 ? S.born / e : null; };
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sci = (x) => { if (!x) return '0 Дж'; const e = Math.floor(Math.log10(x)), m = x / 10 ** e; return `${fmt(m, 2)}·10${e < 0 ? '⁻' : ''}${String(Math.abs(e)).split('').map((d) => SUP[d]).join('')} Дж`; };
  lab.readouts([
    { key: 'fis', label: 'Бөлінген ядролар саны N', digits: 0 },
    { key: 'neu', label: 'Қазір ұшып жүрген нейтрондар', digits: 0 },
    { key: 'abs', label: 'Жұтылған нейтрондар (U-238, стерженьдер)', digits: 0 },
    { key: 'esc', label: 'Қораптан ұшып шыққан нейтрондар', digits: 0 },
    { key: 'k', label: 'Көбею коэффициенті k (соңғы 1 с ішінде)', digits: 2 },
    { key: 'E', label: 'Бөлінген энергия E ≈ 200 МэВ · N', unit: 'МэВ', digits: 0 },
    { key: 'Ej', label: 'Джоульмен (1 МэВ = 1,602·10⁻¹³ Дж)' },
    { key: 'st', label: 'Реакция' },
  ], () => {
    const k = kEff();
    return { fis: S.fis, neu: S.neu.length, abs: S.abs, esc: S.esc, k, E: S.fis * 200, Ej: sci(S.fis * 200 * 1.602e-13),
      st: k === null ? 'бағалау үшін дерек аз' : k > 1.05 ? 'үдемелі (k > 1) — бақыланбайтын реакция' : k < 0.95 ? 'өшеді (k < 1)' : 'тұрақты (k ≈ 1) — реактор режимі' };
  });
  lab.charts();
  const ch = lab.chart({ title: 'Реакцияның жүрісі', x: { label: 't, с', min: 0, window: 12 }, y: { label: 'саны', min: 0, minSpan: 10 }, series: [{ name: 'Бөлінген ядролар N', color: '#d4531a', width: 2 }, { name: 'Ұшып жүрген нейтрондар', color: '#1f8fb8', width: 2 }] });
  lab.note('Тізбекті реакция жүру үшін бір бөлінуден шыққан нейтрондардың кемінде біреуі келесі уран-235 ядросын бөлуі керек (k ≥ 1). Байыту төмен болса немесе нейтрондар қораптан ұшып кетсе не жұтылса, k < 1 болып, реакция өшеді. Атом электр станциясында басқарушы стерженьдерді ендіріп-шығару арқылы k ≈ 1 ұсталады.');

  // ---------- қорап және тірек ----------
  const stand = new THREE.Mesh(new THREE.BoxGeometry(2 * HX + 0.08, 0.05, 2 * HZ + 0.08), lab.MAT.painted(0x262c33, 0.5)); stand.position.set(0, Y + 0.025, 0); lab.add(stand);
  const box = new THREE.Mesh(new THREE.BoxGeometry(2 * HX, 2 * HY, 2 * HZ), new THREE.MeshPhysicalMaterial({ color: 0xcfe6f0, transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide })); box.position.copy(C); box.userData.shadow = false; lab.add(box);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2 * HX, 2 * HY, 2 * HZ)), new THREE.LineBasicMaterial({ color: 0x9fb4c0 })); edges.position.copy(C); lab.add(edges);
  // нейтрон көзі (Po—Be)
  const src = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 24), lab.MAT.metal('lead')); src.rotation.z = Math.PI / 2; src.position.set(-HX - 0.05, C.y, 0); lab.add(src);
  lab.tag(src, 'Нейтрон көзі', new THREE.Vector3(0, 0.04, 0));
  // ядролар (InstancedMesh)
  const N = NX * NY * NZ, dummy = new THREE.Object3D(), col = new THREE.Color();
  const nucM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0075, 16, 12), new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.1 }), N); lab.add(nucM);
  const nodePos = (i, j, k) => new THREE.Vector3(C.x - ((NX - 1) * SP) / 2 + i * SP, C.y - ((NY - 1) * SP) / 2 + j * SP, C.z - ((NZ - 1) * SP) / 2 + k * SP);
  // нейтрондар, жарқыншақтар, жарқылдар
  const neuM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.004, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9fe7ff }), MAXN); neuM.frustumCulled = false; lab.add(neuM);
  const MAXF = 400, fragM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshStandardMaterial({ roughness: 0.5 }), MAXF); fragM.frustumCulled = false; lab.add(fragM);
  const MAXL = 120, flM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd58a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }), MAXL); flM.frustumCulled = false; lab.add(flM);
  for (const m of [neuM, fragM, flM]) { m.count = 0; m.userData.shadow = false; }
  // басқарушы стерженьдер
  const rodG = new THREE.Group(); lab.add(rodG);
  const rodMat = lab.MAT.painted(0x3a4148, 0.5);
  const legend = lab.tag(stand, 'сары — уран-235 · көкшіл — уран-238 · ақшыл-көк — нейтрон · қызыл/күлгін — жарқыншақтар (Ba, Kr)', new THREE.Vector3(0, -0.03, HZ + 0.05));

  function buildRods() {
    while (rodG.children.length) rodG.remove(rodG.children[0]);
    const L = 2 * HY + 0.12, tip = rodTip();
    for (const x of rodX()) for (const z of RZ) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(RR, RR, L, 14), rodMat); m.position.set(x, tip + L / 2, z); rodG.add(m);
    }
  }
  function build() {
    S.nuc = [];
    let n = 0;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
      const u5 = Math.random() * 100 < P.enr, p = nodePos(i, j, k);
      S.nuc.push({ p, u5, alive: true });
      dummy.position.copy(p); dummy.scale.setScalar(u5 ? 1 : 1.03); dummy.updateMatrix(); nucM.setMatrixAt(n, dummy.matrix);
      nucM.setColorAt(n, col.setHex(u5 ? 0xe0a33a : 0x56708f)); n++;
    }
    nucM.instanceMatrix.needsUpdate = true; nucM.instanceColor.needsUpdate = true;
  }
  function kill(idx) { dummy.position.set(0, -10, 0); dummy.scale.setScalar(0); dummy.updateMatrix(); nucM.setMatrixAt(idx, dummy.matrix); nucM.instanceMatrix.needsUpdate = true; }
  function shoot() {
    const a = (Math.random() - 0.5) * 0.3, b = (Math.random() - 0.5) * 0.3;
    S.neu.push({ p: new THREE.Vector3(-HX - 0.02, C.y + (Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.06), v: new THREE.Vector3(Math.cos(a), Math.sin(b), Math.sin(a)).normalize().multiplyScalar(VN), last: -1 });
  }
  const randDir = () => { const u = Math.random() * 2 - 1, f = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u); return new THREE.Vector3(s * Math.cos(f), u, s * Math.sin(f)); };
  function nearest(p) {
    const i = Math.round((p.x - C.x + ((NX - 1) * SP) / 2) / SP), j = Math.round((p.y - C.y + ((NY - 1) * SP) / 2) / SP), k = Math.round((p.z - C.z + ((NZ - 1) * SP) / 2) / SP);
    if (i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ) return -1;
    return (i * NY + j) * NZ + k;
  }
  lab.onStep((dt) => {
    if (S.done) init();
    S.t += dt;
    const n = Math.max(1, Math.ceil((dt * VN) / 0.004)), h = dt / n, rx = rodX(), tip = rodTip();
    for (let s = 0; s < n; s++) {
      const born = [];
      S.neu = S.neu.filter((q) => {
        q.p.addScaledVector(q.v, h);
        const inside = Math.abs(q.p.x - C.x) < HX && Math.abs(q.p.y - C.y) < HY && Math.abs(q.p.z - C.z) < HZ;
        if (inside) q.in = true; else if (q.in || q.p.x > C.x) { S.esc++; return false; } else return true; // көзден шыққан нейтрон қорапқа әлі кірмеген
        if (q.p.y > tip) for (const x of rx) if (Math.abs(q.p.x - x) < RR + 0.002) for (const z of RZ) if (Math.hypot(q.p.x - x, q.p.z - z) < RR + 0.002) { S.abs++; return false; }
        const idx = nearest(q.p); if (idx < 0 || idx === q.last) return true;
        const u = S.nuc[idx]; if (!u.alive || u.p.distanceTo(q.p) > RC) return true;
        q.last = idx;
        if (u.u5) {
          u.alive = false; kill(idx); S.fis++;
          const d = randDir(); S.frag.push({ p: u.p.clone(), v: d.clone().multiplyScalar(0.05), t: 0, r: 0.0075, c: 0xc0392b }, { p: u.p.clone(), v: d.clone().multiplyScalar(-0.065), t: 0, r: 0.006, c: 0x7a3fb0 });
          S.fl.push({ p: u.p.clone(), t: 0 });
          const k = Math.random() < 0.5 ? 2 : 3; for (let j = 0; j < k; j++) born.push({ p: u.p.clone(), v: randDir().multiplyScalar(VN), last: idx, in: true });
          S.born += k; return false;
        }
        if (Math.random() < 0.02) { S.abs++; return false; }
        return true;
      });
      S.neu = S.neu.concat(born); if (S.neu.length > MAXN) S.neu.length = MAXN; // көрсету шегі: артық нейтрондар k-ны есептеуге кірмейді
    }
    S.frag.forEach((f) => { f.p.addScaledVector(f.v, dt); f.v.multiplyScalar(Math.exp(-2 * dt)); f.t += dt; }); S.frag = S.frag.filter((f) => f.t < 2.5).slice(-MAXF);
    S.fl.forEach((f) => { f.t += dt * 2; }); S.fl = S.fl.filter((f) => f.t < 1).slice(-MAXL);
    if (S.t - S.lastH > 0.1) { S.lastH = S.t; ch.push(0, S.t, S.fis); ch.push(1, S.t, S.neu.length); S.hist.push([S.born, ended()]); if (S.hist.length > 40) S.hist.shift(); }
    if (!S.neu.length && S.t > 0.5) { S.done = true; lab.pause(); }
  });
  lab.onFrame(() => {
    S.neu.forEach((q, i) => { dummy.position.copy(q.p); dummy.scale.setScalar(1); dummy.updateMatrix(); neuM.setMatrixAt(i, dummy.matrix); }); neuM.count = S.neu.length; neuM.instanceMatrix.needsUpdate = true;
    S.frag.forEach((f, i) => { dummy.position.copy(f.p); dummy.scale.setScalar(f.r * Math.max(0.2, 1 - f.t / 2.5)); dummy.updateMatrix(); fragM.setMatrixAt(i, dummy.matrix); fragM.setColorAt(i, col.setHex(f.c)); }); fragM.count = S.frag.length; fragM.instanceMatrix.needsUpdate = true; if (fragM.instanceColor) fragM.instanceColor.needsUpdate = true;
    S.fl.forEach((f, i) => { dummy.position.copy(f.p); dummy.scale.setScalar(0.006 + 0.02 * f.t); dummy.updateMatrix(); flM.setMatrixAt(i, dummy.matrix); }); flM.count = S.fl.length; flM.instanceMatrix.needsUpdate = true;
    flM.material.opacity = 0.35;
    legend.hidden = false;
  });
  function init() { S.hist = []; S.neu = []; S.frag = []; S.fl = []; S.fis = S.abs = S.esc = S.born = 0; S.t = 0; S.lastH = 0; S.done = false; ch.clear(); build(); buildRods(); shoot(); shoot(); shoot(); }
  function changed(key) {
    if (key === 'shot') { if (S.done) { S.done = false; } shoot(); lab.play(); return; }
    if (key === 'rods' || key === 'depth') { buildRods(); return; }
    init();
  }
  lab.onReset(init);
  lab.view('Қорап ішінен', { target: C.clone(), r: 0.55, th: 0.2, ph: 1.35 });
  init();
}
