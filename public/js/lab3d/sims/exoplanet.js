// Экзопланеталарды іздеу: транзит әдісі (жұлдыз жарығының кемуі) және жұлдыздың радиал жылдамдығы (Доплер ығысуы).
// Транзит тереңдігі ΔF/F = (Rп/R*)², R☉ = 109 R⊕. Радиал жылдамдық амплитудасы — 2D нұсқадағы жуық формула (K ∝ Mп·P^(−1/3)).
// Көріністе планета мен орбита масштабсыз (нақты қашықтықта планета көрінбей қалар еді); жарық қисығы — модельдік фотометр.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { transitDepth } from '../physics.js';

export const meta = {
  title: 'Экзопланеталар: транзит әдісі',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.3, 0), r: 1.2, th: 0, ph: 1.42 },
  tip: 'Планета жұлдыздың алдынан өткенде жарықтылық аздап кемиді · кемудің тереңдігінен планетаның радиусын, ал транзиттер арасындағы уақыттан периодты анықта',
};
const Y = TABLE_Y + 0.3, PL = { earth: ['Жер тәрізді', 1, 1, 0x4a8fd8], jupiter: ['Юпитер тәрізді', 11.2, 318, 0xc89a6a], hotj: ['Ыстық Юпитер', 13, 300, 0xd07a4a], nept: ['Нептун тәрізді', 3.9, 17, 0x5fa8c8] };

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'pl', label: 'Планета', value: 'jupiter', options: Object.keys(PL).map((k) => [k, PL[k][0]]) },
    { type: 'range', key: 'Rs', label: 'Жұлдыздың радиусы', min: 0.3, max: 2, step: 0.1, value: 1, unit: 'R☉', digits: 1 },
    { type: 'range', key: 'T', label: 'Орбиталық период (баяулатылған: 1 тәулік = 1 с)', min: 2, max: 20, step: 1, value: 8, unit: 'тәулік', digits: 0 },
  ], () => { build(); });
  const S = { t: 0, tr: [] };
  const depth = () => transitDepth(PL[P.pl][1], P.Rs);
  const ph = (t) => (t / P.T) * 2 * Math.PI;
  function flux(t) { const p = ph(t), x = (Math.sin(p) * 3.2) / Math.sqrt(P.Rs); if (Math.cos(p) > 0 && Math.abs(x) < 1) return 1 - depth() * Math.min(1, (1 - Math.abs(x)) * 4) + (Math.random() - 0.5) * 0.00004; return 1 + (Math.random() - 0.5) * 0.00004; }
  lab.readouts([
    { key: 'depth', label: 'Транзит тереңдігі ΔF/F = (Rп/R*)²', unit: '%', digits: 3 },
    { key: 'rp', label: 'Планетаның радиусы', unit: 'R⊕', digits: 1 },
    { key: 'K', label: 'Жұлдыздың тербеліс жылдамдығы (≈)', unit: 'м/с', digits: 1 },
    { key: 'tr', label: 'Тіркелген транзиттер арасы', unit: 'тәулік', digits: 1 },
  ], () => ({ depth: depth() * 100, rp: PL[P.pl][1], K: ((28.4 * PL[P.pl][2]) / 318) * (P.T / 365) ** (-1 / 3) * 0.2, tr: S.tr.length > 1 ? S.tr[S.tr.length - 1] - S.tr[S.tr.length - 2] : null }));
  lab.charts();
  const ch = lab.chart({ title: 'Жарық қисығы: жұлдыз жарығының салыстырмалы өзгерісі', x: { label: 't, тәулік', min: 0, minSpan: 30 }, y: { label: 'ΔF/F, %', minSpan: 0.05 }, series: [{ name: 'ΔF/F', color: '#e0a800', width: 1.5 }] });
  lab.note('Транзит әдісі: планета жұлдыз дискісінің алдынан өткенде жұлдыздың жарығын аздап жабады. Жарық қисығындағы «шұңқырдың» тереңдігі (Rп/R*)²-қа тең — одан планетаның радиусы табылады; шұңқырлар арасындағы уақыт — орбиталық период. Жер тәрізді планета Күн тәрізді жұлдызда жарықты тек ≈ 0,008 %-ға кемітеді — оны тіркеу үшін ғарыштық телескоптар (Kepler, TESS) қажет. Транзит тек орбита жазықтығы көру сызығымен дәл сәйкескенде байқалады.');

  // ---------- «ғарыш» қорабы (көрме макеті) ----------
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.62, 0.6), new THREE.MeshStandardMaterial({ color: 0x05070d, roughness: 1, side: THREE.BackSide })); box.position.set(0, Y, -0.1); lab.add(box);
  const stars = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0015, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), 200); stars.frustumCulled = false;
  const dm = new THREE.Object3D(); for (let i = 0; i < 200; i++) { dm.position.set((Math.random() - 0.5) * 1.08, Y + (Math.random() - 0.5) * 0.6, -0.395); dm.updateMatrix(); stars.setMatrixAt(i, dm.matrix); } lab.add(stars);
  const starM = new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffc870, emissiveIntensity: 1.3 });
  const star = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), starM); lab.add(star);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: 0.18, depthWrite: false })); lab.add(glow);
  const planet = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), lab.MAT.painted(0xc89a6a, 0.7)); lab.add(planet);
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(1, 0.0008, 6, 96), new THREE.MeshBasicMaterial({ color: 0x8899aa, transparent: true, opacity: 0.5 })); orbit.rotation.x = Math.PI / 2; lab.add(orbit);
  const light = new THREE.PointLight(0xffe0b0, 1.5, 2); lab.add(light);
  const sTag = lab.tag(star, 'Жұлдыз', new THREE.Vector3(0, 0, 0)), pTag = lab.tag(planet, '', new THREE.Vector3(0, 0.03, 0));
  // телескоп (фотометр)
  const tel = new THREE.Group(); tel.position.set(0.42, TABLE_Y, 0.3); tel.rotation.y = -0.9; lab.add(tel);
  const tri = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 8), lab.MAT.metal('aluminum')); tri.position.y = 0.11; tel.add(tri);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.22, 24), lab.MAT.painted(0xeef1f3, 0.4)); tube.rotation.x = Math.PI / 2 - 0.2; tube.position.set(0, 0.24, 0); tel.add(tube);
  lab.tag(tube, 'Телескоп-фотометр', new THREE.Vector3(0, 0.06, 0));
  const ORB = 0.08 * 3.2; let rs = 0.08, rp = 0.01; // ORB: транзит ұзақтығы 2D моделіндегі x = sin φ·3,2/√R* шартымен көрінетін дискімен сәйкес келуі үшін
  function build() {
    rs = 0.08 * Math.sqrt(P.Rs); star.scale.setScalar(rs); glow.scale.setScalar(rs * 1.5); star.position.set(0, Y, -0.1); glow.position.copy(star.position); light.position.set(0, Y, 0.1);
    rp = Math.max(0.004, ((rs * PL[P.pl][1]) / (P.Rs * 109)) * 3); planet.scale.setScalar(rp); planet.material.color.setHex(PL[P.pl][3]);
    orbit.scale.set(ORB, ORB, 1); orbit.position.set(0, Y, -0.1);
    sTag.offset.set(0, rs + 0.03, 0); pTag.set(`${PL[P.pl][0]} (3 есе үлкейтілген)`);
    S.t = 0; S.tr = []; ch.clear(); lastIn = true; tIn = null; // t = 0 кезінде планета транзиттің ортасында
  }
  let lastIn = false, tIn = null; // транзит ортасының уақыты = (кіру + шығу)/2 — астрономдар осылай тіркейді
  lab.onStep((dt) => {
    S.t += dt; const f = flux(S.t); ch.push(0, S.t, (f - 1) * 100);
    const p = ph(S.t), x = (Math.sin(p) * 3.2) / Math.sqrt(P.Rs), inT = Math.cos(p) > 0 && Math.abs(x) < 1;
    if (inT && !lastIn) tIn = S.t;
    if (!inT && lastIn) S.tr.push(tIn === null ? 0 : (tIn + S.t) / 2); // бірінші транзит t = 0-ге симметриялы
    lastIn = inT;
  });
  lab.onFrame(() => {
    const p = ph(S.t);
    planet.position.set(Math.sin(p) * ORB, Y, -0.1 + Math.cos(p) * ORB);
    const wob = -Math.sin(p) * 0.004 * Math.min(1, PL[P.pl][2] / 318); star.position.x = wob; glow.position.x = wob;
  });
  lab.onReset(build);
  lab.view('Телескоп жағынан', { target: new THREE.Vector3(0, Y, -0.1), r: 0.55, th: 0, ph: Math.PI / 2 });
  build(); lab.play();
}
