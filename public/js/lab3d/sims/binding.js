// Масса ақауы және байланыс энергиясы: тең иінді таразыда бір табақта бос нуклондар (Z протон + N нейтрон),
// екіншісінде — солардан құралған ядро (атом). Бос нуклондар ауырырақ: Δm = Z·m(¹H) + N·mₙ − M(атом), E_б = Δm·c².
// Массалар — атомдық массалар кестесінен (м.а.б.); электрондардың массасы ¹H және M ішінде бірдей ескеріледі.
// Таразы иінінің қисаюы шартты түрде үлкейтілген (нақты айырым ≈ 1 %). Нуклондардың орналасуы — шартты модель.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { bindingEnergy, semfPerNucleon, M_H1, M_N } from '../physics.js';

export const meta = {
  title: 'Масса ақауы және байланыс энергиясы',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.22, 0.0), r: 1.0, th: 0.0, ph: 1.3 },
  tip: 'Ядроны таңда: таразы бос нуклондардың ядродан ауыр екенін көрсетеді · графиктен меншікті байланыс энергиясының A-ға тәуелділігін қара',
};
const Y = TABLE_Y;
// [белгісі, атауы, Z, A, атомдық масса (м.а.б.)] — 2D нұсқадағы кесте
const NUC = {
  h2: ['²H', 'Дейтерий', 1, 2, 2.014102], he3: ['³He', 'Гелий-3', 2, 3, 3.016029], he4: ['⁴He', 'Гелий-4 (α-бөлшек)', 2, 4, 4.002603], li7: ['⁷Li', 'Литий-7', 3, 7, 7.016003],
  c12: ['¹²C', 'Көміртек-12', 6, 12, 12.0], o16: ['¹⁶O', 'Оттек-16', 8, 16, 15.994915], al27: ['²⁷Al', 'Алюминий-27', 13, 27, 26.981538], fe56: ['⁵⁶Fe', 'Темір-56', 26, 56, 55.934936],
  ni62: ['⁶²Ni', 'Никель-62', 28, 62, 61.928345], sn120: ['¹²⁰Sn', 'Қалайы-120', 50, 120, 119.902202], pb208: ['²⁰⁸Pb', 'Қорғасын-208', 82, 208, 207.976652], u235: ['²³⁵U', 'Уран-235', 92, 235, 235.04393], u238: ['²³⁸U', 'Уран-238', 92, 238, 238.050788],
};
const calc = (k) => { const n = NUC[k]; return { Z: n[2], A: n[3], N: n[3] - n[2], M: n[4], ...bindingEnergy({ Z: n[2], A: n[3], M: n[4] }) }; };
const RN = 0.0042; // нуклонның модельдегі радиусы, м
// ГЦК тор нүктелері (тығыз буып-түю)
function fcc(n) {
  const pts = [], d = 2 * RN, a = d * Math.SQRT2;
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) for (const o of [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]]) pts.push(new THREE.Vector3((i + o[0]) * a, (j + o[1]) * a, (k + o[2]) * a));
  return pts;
}
const LAT = fcc(5);

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'nuc', label: 'Ядро', value: 'he4', options: Object.keys(NUC).map((k) => [k, `${NUC[k][0]} — ${NUC[k][1]}`]) },
  ], update);
  lab.readouts([
    { key: 'zn', label: 'Протондар / нейтрондар' },
    { key: 'sum', label: 'Бос нуклондардың массасы Z·m(¹H) + N·mₙ', unit: 'м.а.б.', digits: 6 },
    { key: 'M', label: 'Атомның массасы M', unit: 'м.а.б.', digits: 6 },
    { key: 'dm', label: 'Масса ақауы Δm', unit: 'м.а.б.', digits: 6 },
    { key: 'E', label: 'Байланыс энергиясы E = Δm·c² (1 м.а.б. ↔ 931,5 МэВ)', unit: 'МэВ', digits: 2 },
    { key: 'e', label: 'Меншікті байланыс энергиясы E/A', unit: 'МэВ/нуклон', digits: 3 },
  ], read);
  lab.charts();
  const ch1 = lab.chart({ title: 'Меншікті байланыс энергиясы E/A', x: { label: 'A', min: 0, max: 245 }, y: { label: 'E/A, МэВ', min: 0, max: 9.5 }, series: [{ name: 'Вайцзеккер формуласы', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Кестедегі ядролар', color: '#1f6feb', dots: true }, { name: 'Таңдалған', color: '#d4531a', dots: true }] });
  const ch2 = lab.chart({ title: 'Масса ақауы Δm', x: { label: 'A', min: 0, max: 245 }, y: { label: 'Δm, м.а.б.', min: 0, max: 2.1 }, series: [{ name: 'Кестедегі ядролар', color: '#1f6feb', dots: true }, { name: 'Таңдалған', color: '#d4531a', dots: true }] });
  lab.note('Ядро түзілгенде энергия E_б бөлінеді, сондықтан ядроның массасы оны құрайтын бос нуклондардың массаларының қосындысынан аз. Меншікті байланыс энергиясы темір мен никельде ең үлкен (≈ 8,8 МэВ): ауыр ядролардың бөлінуі мен жеңіл ядролардың бірігуі энергия береді.');
  function theory() {
    const s = []; for (let A = 2; A <= 245; A += 1) s.push([A, semfPerNucleon(A)]); ch1.set(0, s);
    ch1.set(1, Object.keys(NUC).map((k) => { const c = calc(k); return [c.A, c.e]; }));
    ch2.set(0, Object.keys(NUC).map((k) => { const c = calc(k); return [c.A, c.dm]; }));
  }

  // ---------- тең иінді таразы ----------
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.16), lab.MAT.painted(0x2f3a44, 0.45)); base.position.set(0, Y + 0.015, 0); lab.add(base);
  const PH = 0.36; const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, PH, 24), lab.MAT.metal('brass')); pillar.position.set(0, Y + 0.03 + PH / 2, -0.02); lab.add(pillar);
  const pivot = new THREE.Vector3(0, Y + 0.03 + PH, -0.02);
  const beam = new THREE.Group(); beam.position.copy(pivot); lab.add(beam);
  const BL = 0.2; const bm = new THREE.Mesh(new THREE.BoxGeometry(2 * BL + 0.02, 0.012, 0.012), lab.MAT.metal('brass')); beam.add(bm);
  const knife = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.018, 3), lab.MAT.metal('steel')); knife.rotation.z = Math.PI; knife.position.y = 0.004; beam.add(knife);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.2, 0.003), lab.MAT.metal('steel')); needle.position.set(0, -0.1, 0.012); beam.add(needle);
  // шкала (стрелка үшін)
  const arc = lab.MAT.drawTexture(512, 128, (c, w, h) => { c.fillStyle = '#f1efe6'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; for (let i = -10; i <= 10; i++) { const x = w / 2 + i * 22; c.fillRect(x - 1.5, 0, 3, i % 5 === 0 ? 60 : 34); } c.font = '600 30px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.fillText('0', w / 2, 100); });
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.025), new THREE.MeshStandardMaterial({ map: arc.tex, roughness: 0.7 })); sc.position.set(0, pivot.y - 0.21, 0.0); lab.add(sc);
  const HANG = 0.22, pans = [];
  for (const sx of [-1, 1]) {
    const g = new THREE.Group(); lab.add(g);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.01, 48), lab.MAT.metal('chrome')); g.add(dish);
    const strings = []; for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, 1, 6), lab.MAT.metal('steel')); s.userData.a = a; lab.add(s); strings.push(s); }
    pans.push({ g, dish, strings, sx });
  }
  const disp = I.multimeter({ unit: 'м.а.б.', color: 0x37474f }); disp.group.position.set(0.0, Y + 0.03, 0.1); lab.add(disp.group);
  lab.tag(disp.group, 'Массалар айырымы Δm', new THREE.Vector3(0, 0.1, 0));
  // нуклондар
  const geo = new THREE.SphereGeometry(RN * 0.97, 14, 10), mat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.05 });
  const free = new THREE.InstancedMesh(geo, mat, 240), nucl = new THREE.InstancedMesh(geo, mat.clone(), 240);
  free.castShadow = nucl.castShadow = true; lab.add(free); lab.add(nucl);
  const tagL = lab.tag(pans[0].g, '', new THREE.Vector3(0, 0.1, 0.04)), tagR = lab.tag(pans[1].g, '', new THREE.Vector3(0, 0.1, 0.04));
  const RED = new THREE.Color(0xd2382b), GRAY = new THREE.Color(0x8d99a6);
  let ballPts = [], heapPts = [], isP = [];
  function build() {
    const c = calc(P.nuc);
    // ядро: центрге ең жақын A нүкте
    ballPts = LAT.slice().sort((a, b) => a.lengthSq() - b.lengthSq()).slice(0, c.A);
    const cen = ballPts.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(c.A); ballPts = ballPts.map((p) => p.clone().sub(cen));
    // бос нуклондар: табақтағы үйінді (төменгі қабаттан бастап, орталыққа жақындары бірінші)
    heapPts = LAT.filter((p) => p.y >= -1e-9).sort((a, b) => (a.y * 2.2 + Math.hypot(a.x, a.z)) - (b.y * 2.2 + Math.hypot(b.x, b.z))).slice(0, c.A);
    let sd = c.A * 97 + 13; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const idx = Array.from({ length: c.A }, (_, i) => i).sort(() => rnd() - 0.5); isP = Array(c.A).fill(false); idx.slice(0, c.Z).forEach((i) => (isP[i] = true));
    free.count = nucl.count = c.A;
    for (let i = 0; i < c.A; i++) { free.setColorAt(i, isP[i] ? RED : GRAY); nucl.setColorAt(i, isP[(i * 7) % c.A] ? RED : GRAY); }
    free.instanceColor.needsUpdate = nucl.instanceColor.needsUpdate = true;
    tagL.set(`бос нуклондар: ${c.Z} p + ${c.N} n`); tagR.set(`${NUC[P.nuc][0]} ядросы (атом)`);
  }
  let ang = 0, angT = 0, spin = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  lab.onFrame((dt) => {
    ang += (angT - ang) * Math.min(1, dt * 3); beam.rotation.z = ang; spin += dt * 0.4; // ядро баяу айналады
    const c = calc(P.nuc);
    pans.forEach((p) => {
      const end = new THREE.Vector3(p.sx * BL, 0, 0).applyEuler(beam.rotation).add(pivot), py = end.y - HANG;
      p.g.position.set(end.x, py, end.z);
      p.strings.forEach((s) => { const a = new THREE.Vector3(end.x, end.y, end.z), b = new THREE.Vector3(end.x + 0.06 * Math.cos(s.userData.a), py + 0.005, end.z + 0.06 * Math.sin(s.userData.a)); s.position.copy(a).add(b).multiplyScalar(0.5); s.scale.y = a.distanceTo(b); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); });
    });
    const L = pans[0].g.position, R = pans[1].g.position;
    for (let i = 0; i < c.A; i++) { const h = heapPts[i]; m4.compose(new THREE.Vector3(L.x + h.x, L.y + 0.005 + RN + h.y, L.z + h.z), q.identity(), one); free.setMatrixAt(i, m4); }
    const rad = ballPts.reduce((m, p) => Math.max(m, p.length()), 0) + RN, rot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), spin);
    for (let i = 0; i < c.A; i++) { const b = ballPts[i].clone().applyQuaternion(rot); m4.compose(new THREE.Vector3(R.x + b.x, R.y + 0.005 + rad + b.y, R.z + b.z), q.identity(), one); nucl.setMatrixAt(i, m4); }
    free.instanceMatrix.needsUpdate = nucl.instanceMatrix.needsUpdate = true; free.computeBoundingSphere(); nucl.computeBoundingSphere();
  });
  function update() {
    const c = calc(P.nuc); build();
    angT = Math.min(0.2, (c.dm / (c.Z * M_H1 + c.N * M_N)) * 14); // бос нуклондар табағы (сол жақ) төмен түседі; қисаю шартты түрде үлкейтілген
    disp.show(fmt(c.dm, 4)); theory(); ch1.set(2, [[c.A, c.e]]); ch2.set(1, [[c.A, c.dm]]);
  }
  lab.onReset(update);
  function read() {
    const c = calc(P.nuc);
    return { zn: `Z = ${c.Z}, N = ${c.N} (A = ${c.A})`, sum: c.Z * M_H1 + c.N * M_N, M: c.M, dm: c.dm, E: c.E, e: c.e };
  }
  lab.view('Бос нуклондар', { target: () => pans[0].g.position.clone().add(new THREE.Vector3(0, 0.04, 0)), r: 0.35, th: 0.3, ph: 1.15 });
  lab.view('Ядро', { target: () => pans[1].g.position.clone().add(new THREE.Vector3(0, 0.05, 0)), r: 0.35, th: -0.3, ph: 1.15 });
  update();
}
