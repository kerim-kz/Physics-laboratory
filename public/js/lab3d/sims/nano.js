// Нанотехнология: алтын нанобөлшегінің атомдық моделі (ГЦК тор, a = 0,408 нм; physics.js: goldCluster) және беттік атомдар үлесі.
// d ≤ 6 нм болғанда әр атом көрсетіледі, беттік атомдар (көршісі 12-ден аз) ашық түспен. Коллоидтың түсі — сапалық сипаттама
// (беттік плазмон резонансы: ұсақ бөлшектер ~520 нм жұтады → рубин-қызыл, ірілері ұзын толқынға ығысады → күлгін, көкшіл).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { goldCluster } from '../physics.js';

const SCALE = [[0, 'Адам', '1,7 м'], [-1, 'Кітап', '20 см'], [-2, 'Құмырсқа', '1 см'], [-3, 'Құм түйірі', '1 мм'], [-4, 'Шаштың жуандығы', '80 мкм'], [-5, 'Эритроцит', '7 мкм'], [-6, 'Бактерия', '1 мкм'], [-7, 'Вирус', '100 нм'], [-8, 'Нанобөлшек', '10 нм'], [-9, 'ДНҚ спиралі', '2 нм'], [-10, 'Атом', '0,1–0,3 нм']];
const goldName = (d) => (d < 3 ? 'қоңыр' : d < 30 ? 'рубин-қызыл' : d < 60 ? 'күлгін' : 'көкшіл');
const goldColor = (d) => new THREE.Color(d < 3 ? 0x7a4a22 : d < 30 ? 0xb0122f : d < 60 ? 0x7a2a6e : 0x4a4f8a);
const Y = TABLE_Y, C = new THREE.Vector3(0.05, Y + 0.2, 0), RV = 0.09, DMAX = 6;

export const meta = {
  title: 'Нанобөлшектер: беттік атомдар және түс',
  view: { target: new THREE.Vector3(-0.08, Y + 0.13, 0), r: 0.9, th: 0.0, ph: 1.2 },
  tip: 'Бөлшектің диаметрін азайт — беттік (ашық) атомдардың үлесі қалай өседі? · пробиркалардағы алтын коллоидтарының түсі бөлшек өлшеміне тәуелді',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'd', label: 'Бөлшектің диаметрі d', min: 1, max: 100, step: 1, value: 4, unit: 'нм', digits: 0 },
    { type: 'range', key: 'z', label: 'Масштаб баспалдағы (10ⁿ м)', min: -10, max: 0, step: 1, value: -8, digits: 0 },
    { type: 'check', key: 'cut', label: 'Бөлшекті қақ бөліп көрсету (ішкі атомдар)', value: true },
  ], () => build());
  let cl = null;
  const nTot = (d) => Math.round((4 / 0.408 ** 3) * (Math.PI / 6) * d ** 3);
  lab.readouts([
    { key: 'N', label: 'Бөлшектегі атомдар саны N', digits: 0 },
    { key: 'fm', label: 'Беттік атомдар үлесі (модельде санағанда)', unit: '%', digits: 1 },
    { key: 'fe', label: 'Бағалау ≈ 6a/d (a = 0,29 нм)', unit: '%', digits: 1 },
    { key: 'sv', label: 'S/V = 6/d', unit: '1/нм', digits: 2 },
    { key: 'col', label: 'Алтын коллоидының түсі' },
    { key: 'sc', label: '' },
  ], () => {
    const s = SCALE.find((q) => q[0] === P.z) || SCALE[0];
    return { N: cl ? cl.N : nTot(P.d), fm: cl ? (cl.Ns / cl.N) * 100 : null, fe: Math.min(100, ((6 * 0.29) / P.d) * 100), sv: 6 / P.d, col: goldName(P.d), sc: [`Масштаб 10^${P.z} м`, `${s[1]} (${s[2]})`] };
  });
  lab.charts();
  const ch = lab.chart({ title: 'Беттік атомдар үлесі f(d)', x: { label: 'd, нм', min: 0, max: 30 }, y: { label: 'f, %', min: 0, max: 100 }, series: [{ name: 'бағалау 6a/d', color: '#8a94a0', width: 1.5, dash: [5, 4] }, { name: 'модель (ГЦК)', color: '#e0a21b', width: 2, dots: true }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  ch.set(0, Array.from({ length: 116 }, (_, i) => { const d = 1 + i * 0.25; return [d, Math.min(100, (6 * 0.29 * 100) / d)]; }));
  ch.set(1, [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((d) => { const c = goldCluster(d); return [d, (c.Ns / c.N) * 100]; }));
  lab.note('Нанометр — метрдің миллиардтан бір бөлігі (1 нм = 10⁻⁹ м); алтын атомының диаметрі ≈ 0,29 нм. Бөлшек кішірейген сайын оның атомдарының едәуір бөлігі бетте орналасады (S/V = 6/d). Беттік атомдардың көршілері аз, сондықтан нанобөлшектердің химиялық белсенділігі, балқу температурасы, оптикалық қасиеттері ірі кесектен өзгеше. Мысалы, алтын нанобөлшектерінің ерітіндісі сары емес, рубин-қызыл: электрондардың ұжымдық тербелісі (плазмон) жасыл жарықты жұтады. Бөлшек ірілеген сайын түс күлгінге, көкшілге ауысады. Бұл — ортағасырлық витраждардың қызыл түсінің құпиясы.');

  // ---------- подиум (микроскоп көрінісі) ----------
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.08, 48), lab.MAT.painted(0x2f3a44, 0.5)); ped.position.set(C.x, Y + 0.04, C.z); lab.add(ped);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.004, 48), new THREE.MeshStandardMaterial({ color: 0x9aa8b6, roughness: 0.3, metalness: 0.5 })); plate.position.set(C.x, Y + 0.082, C.z); lab.add(plate);
  lab.tag(ped, 'Модель (ұлғайтылған)', new THREE.Vector3(0, -0.02, 0.14));
  const MAXI = 7200, at = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.5 }), MAXI); at.frustumCulled = false; at.position.copy(C); lab.add(at);
  const smooth = new THREE.Mesh(new THREE.SphereGeometry(RV, 48, 32), new THREE.MeshStandardMaterial({ color: 0xd4a62a, roughness: 0.25, metalness: 0.9 })); smooth.position.copy(C); lab.add(smooth);
  const sT = lab.tag(smooth, '', new THREE.Vector3(0, RV + 0.04, 0));
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.004, 0.004), new THREE.MeshBasicMaterial({ color: 0xffffff })); lab.add(bar);
  const bT = lab.tag(bar, '', new THREE.Vector3(0, 0.015, 0));
  // ---------- пробиркалар (коллоидтар) ----------
  const tubes = [5, 20, 50, 90].map((d, i) => {
    const g = new THREE.Group(); g.position.set(-0.36 + i * 0.06, Y, 0.1); lab.add(g);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })); gl.position.y = 0.075; g.add(gl);
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.09, 24), new THREE.MeshPhysicalMaterial({ color: goldColor(d), transparent: true, opacity: 0.85, roughness: 0.1 })); liq.position.y = 0.055; g.add(liq);
    const bot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), liq.material); bot.position.y = 0.01; g.add(bot);
    const t = lab.tag(g, `${d} нм`, new THREE.Vector3(0, 0.16, 0)); return { g, d, t, liq };
  });
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.05), lab.MAT.wood({ tone: [180, 140, 96] })); rack.position.set(-0.27, Y + 0.015, 0.1); lab.add(rack);
  const cur = new THREE.Group(); cur.position.set(-0.36 + 4 * 0.06 + 0.02, Y, 0.1); lab.add(cur);
  const cgl = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.13, 24, 1, true), tubes[0].g.children[0].material); cgl.position.y = 0.075; cur.add(cgl);
  const cliq = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.09, 24), new THREE.MeshPhysicalMaterial({ color: 0xb0122f, transparent: true, opacity: 0.85, roughness: 0.1 })); cliq.position.y = 0.055; cur.add(cliq);
  const cT = lab.tag(cur, '', new THREE.Vector3(0, 0.17, 0));
  const lt = new THREE.PointLight(0xffffff, 0.4, 0.6); lt.position.set(-0.2, Y + 0.25, 0.3); lab.add(lt);

  const GOLD = new THREE.Color(0x8a5a10), SURF = new THREE.Color(0xffe27a), dm = new THREE.Object3D();
  function build() {
    const d = P.d; cl = d <= DMAX ? goldCluster(d) : null;
    if (cl) {
      const k = RV / (d / 2); smooth.visible = false; let n = 0;
      cl.pts.forEach(([x, y, z], i) => { if (P.cut && z > 0.01) return; dm.position.set(x * k, y * k, z * k); dm.scale.setScalar(0.145 * k); dm.updateMatrix(); at.setMatrixAt(n, dm.matrix); at.setColorAt(n, cl.surf[i] ? SURF : GOLD); n++; }); at.count = n;
      at.instanceMatrix.needsUpdate = true; if (at.instanceColor) at.instanceColor.needsUpdate = true; at.visible = true;
      sT.set(`Au: ${cl.N} атом, оның ${cl.Ns}-і бетте (ашық)`);
    } else { at.visible = false; smooth.visible = true; sT.set(`d = ${d} нм: ≈ ${fmt(nTot(d), 0)} атом — тым көп, тегіс шар ретінде`); }
    // масштаб сызғышы: 1 нм (кіші бөлшектер үшін) не 10 нм
    const k = RV / (d / 2), u = d <= 12 ? 1 : d <= 40 ? 5 : 10, L = u * k; bar.scale.x = L; bar.position.set(C.x - L / 2 + 0.0, Y + 0.09, C.z + 0.11); bT.set(`${u} нм`);
    cliq.material.color.copy(goldColor(d)); cT.set(`d = ${d} нм`);
    tubes.forEach((t) => (t.t.hidden = false));
    ch.set(2, [[d, cl ? (cl.Ns / cl.N) * 100 : Math.min(100, (6 * 0.29 * 100) / d)]]);
  }
  lab.onFrame((dt) => { if (!P.cut) at.rotation.y += dt * 0.15; else at.rotation.y = 0; });
  lab.view('Модель (жақыннан)', { target: C.clone(), r: 0.38, th: 0.2, ph: 1.25 });
  lab.view('Коллоидтар', { target: new THREE.Vector3(-0.24, Y + 0.08, 0.1), r: 0.4, th: 0, ph: 1.4 });
  build();
}
