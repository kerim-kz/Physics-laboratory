// Бүкіләлемдік тартылыс заңы: F = G·m₁m₂/r². Денелер жұбын таңдап, қашықтық пен массаны өзгерту (F/F₀ = k_m / k_r²).
// Екінші режим: еркін түсу үдеуінің биіктікке тәуелділігі g(h) = GM/(R + h)². Денелердің өлшемдері мен арақашықтығы масштабсыз (макет).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { gravF, gAtHeight, G_GRAV } from '../physics.js';
import { sci } from './emspectrum.js';

export const meta = {
  title: 'Бүкіләлемдік тартылыс заңы',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.42, -0.1), r: 1.1, th: 0, ph: 1.4 },
  tip: 'Қашықтықты 2 есе арттыр: тартылыс күші неше есе азаяды? Массаны 2 есе арттырсаң ше?',
};
const PAIRS = {
  people: ['Екі оқушы (60 кг, 1 м)', 60, 60, 1, 'person', 'person', ['1-оқушы', '2-оқушы']],
  cav: ['Кавендиш тәжірибесі: қорғасын шарлар', 158, 0.73, 0.23, 'lead', 'lead', ['Үлкен шар 158 кг', 'Кіші шар 0,73 кг']],
  em: ['Жер мен Ай', 5.97e24, 7.35e22, 3.84e8, 'earth', 'moon', ['Жер', 'Ай']],
  se: ['Күн мен Жер', 1.99e30, 5.97e24, 1.496e11, 'sun', 'earth', ['Күн', 'Жер']],
};
const Y = TABLE_Y + 0.42, RS = 0.42, C0 = new THREE.Vector3(0, Y, -0.1), RE_M = 0.06; // Жер макеті 6 см (g(h) режимі)

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Режим', value: 'pair', options: [['pair', 'Екі дененің тартылысы'], ['height', 'Еркін түсу үдеуінің биіктікке тәуелділігі']] },
    { type: 'select', key: 'pair', label: 'Денелер', value: 'em', options: Object.keys(PAIRS).map((k) => [k, PAIRS[k][0]]), when: (p) => p.mode === 'pair' },
    { type: 'range', key: 'kr', label: 'Қашықтық (бастапқыдан неше есе)', min: 0.5, max: 4, step: 0.25, value: 1, digits: 2, when: (p) => p.mode === 'pair' },
    { type: 'range', key: 'km', label: 'Бірінші дененің массасы (неше есе)', min: 0.5, max: 4, step: 0.5, value: 1, digits: 1, when: (p) => p.mode === 'pair' },
    { type: 'range', key: 'h', label: 'Жер бетінен биіктік h', min: 0, max: 36000, step: 400, value: 400, unit: 'км', digits: 0, when: (p) => p.mode === 'height' },
  ], () => update());
  const calc = () => { const A = PAIRS[P.pair], r = A[3] * P.kr; return { A, r, F: gravF(A[1] * P.km, A[2], r), F0: gravF(A[1], A[2], A[3]) }; };
  lab.readouts([
    { key: 'F', label: 'Тартылыс күші F = Gm₁m₂/r²' },
    { key: 'r', label: 'Центрлер арақашықтығы r' },
    { key: 'ratio', label: 'F / F₀ (бастапқы жағдаймен салыстыру)', digits: 3 },
    { key: 'g', label: 'Еркін түсу үдеуі g(h) = GM/(R + h)²', unit: 'м/с²', digits: 3 },
  ], () => { if (P.mode === 'height') { const g = gAtHeight(P.h * 1000); return { F: null, r: sci((6.371e6 + P.h * 1000), 4) + ' м', ratio: g / gAtHeight(0), g }; } const c = calc(); return { F: sci(c.F, 3) + ' Н', r: sci(c.r, 3) + ' м', ratio: P.km / (P.kr * P.kr), g: null }; });
  lab.charts();
  const ch = lab.chart({ title: 'Тартылыс күшінің қашықтыққа тәуелділігі F/F₀ = 1/(r/r₀)²', x: { label: 'r / r₀', min: 0, max: 4 }, y: { label: 'F / F₀', min: 0, max: 4 }, series: [{ name: 'F ∝ 1/r² (m₁ = const)', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  const chG = lab.chart({ title: 'g(h) = GM/(R + h)²', x: { label: 'h, мың км', min: 0, max: 36 }, y: { label: 'g, м/с²', min: 0, max: 10 }, series: [{ name: 'g(h)', color: '#1f5fd1', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }, { name: 'ХҒС (0,4) · GPS (20,2) · геостац. (35,8)', color: '#8a6100', dash: [3, 4], width: 1 }] });
  lab.note('Кез келген екі дене бір-біріне массаларының көбейтіндісіне тура, арақашықтығының квадратына кері пропорционал күшпен тартылады: F = G·m₁m₂/r², G = 6,67·10⁻¹¹ Н·м²/кг². Қашықтық 2 есе артса, күш 4 есе азаяды. Күштер тең және қарама-қарсы (Ньютонның III заңы): Жер Айды қанша күшпен тартса, Ай Жерді де сондай күшпен тартады. Жер бетінен биіктеген сайын g кемиді: ХҒС биіктігінде (400 км) g ≈ 8,7 м/с² — ғарышкерлердің салмақсыздығы g-ның жоқтығынан емес, еркін түсуден.');

  // ---------- қараңғы сфера-диорама ----------
  const sd0 = I.spaceDome({ R: RS, center: C0 }); lab.add(sd0.group); const dome = sd0.dome;
  const sunLight = new THREE.PointLight(0xfff2d0, 2.2, 3, 1.2); sunLight.position.set(C0.x - 0.6, C0.y + 0.2, C0.z + 0.6); lab.add(sunLight);
  // денелер
  const matFor = (k) => k === 'earth' ? new THREE.MeshStandardMaterial({ map: lab.MAT.planetTexture('earth'), roughness: 0.8 }) : k === 'moon' ? new THREE.MeshStandardMaterial({ map: lab.MAT.planetTexture('moon'), roughness: 0.95 }) : k === 'sun' ? new THREE.MeshBasicMaterial({ map: lab.MAT.planetTexture('sun') }) : k === 'lead' ? lab.MAT.metal('lead') : lab.MAT.plastic(0x3f7fc8);
  function bodyMesh(kind) {
    const g = new THREE.Group();
    if (kind === 'person') { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.06, 6, 16), lab.MAT.plastic(0x3f7fc8)); b.position.y = 0.0; const h = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), lab.MAT.painted(0xe6b894, 0.6)); h.position.y = 0.058; g.add(b, h); }
    else g.add(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), matFor(kind)));
    return g;
  }
  let b1 = null, b2 = null;
  const t1 = lab.tag(dome, '', new THREE.Vector3()), t2 = lab.tag(dome, '', new THREE.Vector3());
  const f1 = (() => { const m = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 0.1, 0xd2382b, 0.02, 0.012); lab.add(m); return m; })(), f2 = (() => { const m = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 0.1, 0xd2382b, 0.02, 0.012); lab.add(m); return m; })();
  const fT = lab.tag(f1, '', new THREE.Vector3(0, 0.05, 0));
  const rLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(1, 0, 0)]), new THREE.LineDashedMaterial({ color: 0x9fb0c0, dashSize: 0.01, gapSize: 0.008 })); lab.add(rLine);
  const rT = lab.tag(rLine, '', new THREE.Vector3(0.5, -0.04, 0));
  // g(h) режимі
  const hG = new THREE.Group(); hG.position.copy(C0); lab.add(hG);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(RE_M, 48, 32), matFor('earth')); earth.rotation.z = 0.41; hG.add(earth);
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(1, 0.0008, 6, 120), new THREE.MeshBasicMaterial({ color: 0x9fb6d8, transparent: true, opacity: 0.5 })); hG.add(orbit);
  const sat = new THREE.Group(); sat.scale.setScalar(1.6); const sb = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.008), lab.MAT.metal('aluminum')); const sp = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.0015, 0.01), new THREE.MeshStandardMaterial({ color: 0x2f4f9e, metalness: 0.5, roughness: 0.3 })); sat.add(sb, sp); hG.add(sat);
  const gArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 0.05, 0xd2382b, 0.015, 0.01); hG.add(gArrow);
  const sT = lab.tag(sat, '', new THREE.Vector3(0, 0.03, 0)), eT = lab.tag(earth, 'Жер', new THREE.Vector3(0, RE_M + 0.02, 0));
  const kH = RE_M / 6371; // км → м (макет)
  let lastPair = null;
  function update() {
    const pair = P.mode === 'pair';
    hG.visible = !pair; sT.hidden = eT.hidden = pair; [f1, f2, rLine].forEach((o) => (o.visible = pair)); t1.hidden = t2.hidden = fT.hidden = rT.hidden = !pair;
    if (b1) b1.visible = pair; if (b2) b2.visible = pair;
    if (pair) {
      const c = calc(), A = c.A;
      if (lastPair !== P.pair) { if (b1) lab.scene.remove(b1); if (b2) lab.scene.remove(b2); b1 = bodyMesh(A[4]); b2 = bodyMesh(A[5]); lab.add(b1); lab.add(b2); lastPair = P.pair; }
      // өлшемдер: салыстырмалы (логарифмдік), нақты масштабта емес
      const size = { person: 1, lead: 1, earth: 0.05, moon: 0.027, sun: 0.11 }, s1 = A[4] === 'lead' ? 0.045 * Math.cbrt(P.km) : A[4] === 'person' ? 1 : size[A[4]] * Math.cbrt(P.km), s2 = A[5] === 'lead' ? 0.045 * Math.cbrt(A[2] / A[1]) : A[5] === 'person' ? 1 : size[A[5]];
      b1.scale.setScalar(A[4] === 'person' ? 1.3 * Math.cbrt(P.km) : s1); b2.scale.setScalar(A[5] === 'person' ? 1.3 : s2);
      const d = 0.12 + (0.55 * (P.kr - 0.5)) / 3.5, x1 = -d / 2 - 0.05, x2 = d / 2 - 0.05;
      b1.position.set(x1, Y, -0.1); b2.position.set(x2, Y, -0.1);
      const L = Math.min(0.16, 0.05 * Math.sqrt(P.km / (P.kr * P.kr)) * 1.5);
      const r1 = A[4] === 'person' ? 0.03 : s1, r2 = A[5] === 'person' ? 0.03 : s2;
      f1.position.set(x1 + r1, Y + 0.0, -0.1 + 0.001); f1.setLength(L, Math.min(0.03, L * 0.4), 0.012);
      f2.position.set(x2 - r2, Y + 0.0, -0.1 + 0.001); f2.setLength(L, Math.min(0.03, L * 0.4), 0.012);
      fT.set(`F = ${sci(c.F, 3)} Н (екі денеге бірдей)`); fT.offset.set(d / 2 - r1, -0.07, 0);
      t1.set(A[6][0] + (P.km !== 1 ? ` × ${fmt(P.km, 1)}` : '')); t1.offset.set(x1 - C0.x, Y - C0.y + r1 + 0.03, 0);
      t2.set(A[6][1]); t2.offset.set(x2 - C0.x, Y - C0.y + r2 + 0.03, 0);
      rLine.geometry.setFromPoints([new THREE.Vector3(x1, Y - 0.12, -0.1), new THREE.Vector3(x2, Y - 0.12, -0.1)]); rLine.computeLineDistances(); rLine.position.set(0, 0, 0);
      rT.set(`r = ${sci(c.r, 3)} м`); rT.offset.set((x1 + x2) / 2, Y - 0.14, -0.1);
      const th = []; for (let k = 0.5; k <= 4.001; k += 0.05) th.push([k, 1 / (k * k)]); ch.set(0, th); ch.set(1, [[P.kr, P.km / (P.kr * P.kr)]]);
    } else {
      const rr = RE_M + P.h * kH, g = gAtHeight(P.h * 1000), a = -0.5; orbit.scale.setScalar(rr); orbit.rotation.x = Math.PI / 2;
      sat.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); gArrow.position.copy(sat.position); gArrow.setDirection(sat.position.clone().negate().normalize()); gArrow.setLength(0.012 + g * 0.006, 0.015, 0.01);
      sT.set(`h = ${fmt(P.h, 0)} км, g = ${fmt(g, 2)} м/с²`);
      chG.set(1, [[P.h / 1000, g]]);
    }
  }
  const gp = []; for (let h = 0; h <= 36000; h += 400) gp.push([h / 1000, gAtHeight(h * 1000)]); chG.set(0, gp);
  chG.set(2, [[0.4, 0], [0.4, 10], [NaN, NaN], [20.2, 0], [20.2, 10], [NaN, NaN], [35.786, 0], [35.786, 10]]);
  lab.onFrame((dt) => { earth.rotation.y += dt * 0.2; if (b1 && P.pair !== 'people' && P.pair !== 'cav') { b1.rotation.y += dt * 0.15; b2.rotation.y += dt * 0.1; } });
  update(); lab.play();
}
