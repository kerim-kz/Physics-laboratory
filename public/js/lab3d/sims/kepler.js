// Кеплер заңдары: планета эллипс бойымен қозғалады, Күн — фокуста (I); радиус-вектор тең уақытта тең аудан сызады (II); T² = a³ (жыл, а.б.) (III).
// Орын — Кеплер теңдеуі M = E − e·sin E (Ньютон әдісімен); жылдамдық — v = 29,78·√(2/r − 1/a) км/с (вис-вива формуласы, Күн үшін).
// Көрсету: бір айналым 8 с; орбита масштабы — диорамаға сыятындай.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { keplerPos } from '../physics.js';

export const meta = {
  title: 'Кеплер заңдары',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.42, -0.1), r: 1.0, th: 0.1, ph: 0.75 },
  tip: 'Боялған секторлар — тең уақыт аралықтарында радиус-вектор сызған аудандар: олар тең · эксцентриситетті арттырып көр',
};
const PRESETS = { custom: null, earth: [1, 0.017], mars: [1.52, 0.093], mercury: [0.39, 0.206], halley: [17.8, 0.967] };
const C0 = new THREE.Vector3(0, TABLE_Y + 0.42, -0.1), RS = 0.42, NSEC = 12;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'preset', label: 'Дене', value: 'custom', options: [['custom', 'Өз орбитам'], ['earth', 'Жер'], ['mars', 'Марс'], ['mercury', 'Меркурий'], ['halley', 'Галлей кометасы']] },
    { type: 'range', key: 'a', label: 'Үлкен жарты ось a', min: 0.5, max: 5, step: 0.1, value: 1.5, unit: 'а.б.', digits: 1, when: (p) => p.preset === 'custom' },
    { type: 'range', key: 'e', label: 'Эксцентриситет e', min: 0, max: 0.9, step: 0.01, value: 0.5, digits: 2, when: (p) => p.preset === 'custom' },
    { type: 'check', key: 'areas', label: 'Тең аудандарды көрсету', value: true },
  ], () => build());
  const S = { M: 0 };
  const prm = () => { const p = PRESETS[P.preset]; return p ? { a: p[0], e: p[1] } : { a: P.a, e: P.e }; };
  lab.readouts([
    { key: 'T', label: 'Период T = a^(3/2)', unit: 'жыл', digits: 2 },
    { key: 'rp', label: 'Перигелий r_п = a(1 − e)', unit: 'а.б.', digits: 2 },
    { key: 'ra', label: 'Афелий r_а = a(1 + e)', unit: 'а.б.', digits: 2 },
    { key: 'r', label: 'Қазіргі қашықтық r', unit: 'а.б.', digits: 2 },
    { key: 'v', label: 'Жылдамдық v', unit: 'км/с', digits: 1 },
    { key: 'k', label: 'v_перигелий / v_афелий = r_а / r_п', digits: 2 },
  ], () => { const q = prm(), k = keplerPos(q.a, q.e, S.M); return { T: q.a ** 1.5, rp: q.a * (1 - q.e), ra: q.a * (1 + q.e), r: k.r, v: k.v, k: (1 + q.e) / (1 - q.e) }; });
  lab.charts();
  const ch = lab.chart({ title: 'Кеплердің III заңы: T² = a³', x: { label: 'a³, а.б.³', min: 0, max: 130 }, y: { label: 'T², жыл²', min: 0, max: 130 }, series: [{ name: 'T² = a³', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Меркурий, Жер, Марс, модель', color: '#d2382b', width: 0, dots: true }] });
  const chR = lab.chart({ title: 'Қашықтық пен жылдамдықтың уақытқа тәуелділігі', x: { label: 't / T', min: 0, max: 1 }, y: { label: 'r (а.б.), v/10 (км/с)', min: 0, minSpan: 3 }, series: [{ name: 'r', color: '#1f5fd1', width: 2 }, { name: 'v / 10', color: '#d2382b', width: 2 }] });
  lab.note('I заң: планеталар эллипс бойымен қозғалады, Күн — эллипстің бір фокусында. II заң: Күн мен планетаны қосатын радиус-вектор тең уақыт аралықтарында тең аудан сызады — сондықтан планета Күнге жақын (перигелийде) шапшаң, алыста (афелийде) баяу қозғалады: v_п/v_а = r_а/r_п. III заң: T² ∝ a³ (Күн жүйесінде T жылмен, a а.б.-мен өлшенсе, T² = a³). Галлей кометасы: a ≈ 17,8 а.б., T ≈ 75 жыл.');

  // ---------- диорама ----------
  const dome = I.spaceDome({ R: RS, center: C0, stars: 300, seed: 12 }); lab.add(dome.group);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.018, 32, 24), new THREE.MeshBasicMaterial({ map: lab.MAT.planetTexture('sun') })); lab.add(sun);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: lab.MAT.drawTexture(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,220,130,0.9)'); g.addColorStop(1, 'rgba(255,160,40,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }).tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.set(0.09, 0.09, 1); lab.add(glow);
  const light = new THREE.PointLight(0xfff1d0, 3, 1.2, 1.2); lab.add(light);
  const planet = new THREE.Mesh(new THREE.SphereGeometry(0.011, 24, 16), new THREE.MeshStandardMaterial({ map: lab.MAT.planetTexture('earth'), roughness: 0.8 })); lab.add(planet);
  const orbit = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x9fb6d8, transparent: true, opacity: 0.8 })); orbit.frustumCulled = false; lab.add(orbit);
  const radius = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xffffff })); radius.frustumCulled = false; lab.add(radius);
  const secs = []; for (let i = 0; i < NSEC; i++) { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x2f7fd1 : 0xe0a800, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); m.frustumCulled = false; lab.add(m); secs.push(m); }
  const vA = I.arrow({ color: 0x38d96b, radius: 0.0025 }); lab.add(vA.group);
  const sT = lab.tag(sun, 'Күн (фокус)', new THREE.Vector3(0, 0.035, 0)), pT = lab.tag(planet, '', new THREE.Vector3(0, 0.025, 0));
  const periT = lab.tag(sun, 'перигелий', new THREE.Vector3()), aphT = lab.tag(sun, 'афелий', new THREE.Vector3());
  let K = 0.1; // а.б. → м (макет)
  // орбита жазықтығы — xz (көкжиек), центр C0; Күн фокуста
  const W = (x, y) => new THREE.Vector3(C0.x + x * K, C0.y, C0.z - y * K);
  function build() {
    const q = prm(); K = (0.3 / (q.a * (1 + q.e))) * 1; const off = q.a * q.e; // эллипс центрін диорамаға келтіру
    const f = (x, y) => W(x + off * 0.5 - off * 0.5, y);
    const pts = []; for (let i = 0; i <= 200; i++) { const E = (2 * Math.PI * i) / 200; pts.push(f(q.a * (Math.cos(E) - q.e), q.a * Math.sqrt(1 - q.e * q.e) * Math.sin(E))); }
    orbit.geometry.setFromPoints(pts); sun.position.copy(W(0, 0)); glow.position.copy(sun.position); light.position.copy(sun.position);
    sun.scale.setScalar(q.a * (1 - q.e) * K < 0.02 ? 0.4 : 1);
    // тең уақыт секторлары: M бойынша тең бөліктер
    secs.forEach((m, i) => { const verts = [sun.position.clone()], n = 24; for (let j = 0; j <= n; j++) { const M = ((i + j / n) * 2 * Math.PI) / NSEC, k = keplerPos(q.a, q.e, M); verts.push(W(k.x, k.y)); } const pos = []; for (let j = 1; j < verts.length - 1; j++) pos.push(verts[0], verts[j], verts[j + 1]); m.geometry.dispose(); m.geometry = new THREE.BufferGeometry().setFromPoints(pos); m.visible = P.areas && i % 3 === 0; });
    periT.offset.copy(W(q.a * (1 - q.e), 0).sub(sun.position)).add(new THREE.Vector3(0, 0.02, 0)); aphT.offset.copy(W(-q.a * (1 + q.e), 0).sub(sun.position)).add(new THREE.Vector3(0, 0.02, 0));
    const pl = [[0.39, 'Меркурий'], [1, 'Жер'], [1.52, 'Марс']].map(([a]) => [a ** 3, a ** 3]); if (q.a <= 5) pl.push([q.a ** 3, q.a ** 3]); ch.set(0, [[0, 0], [130, 130]]); ch.set(1, pl);
    chR.clear(); const rp = []; const vp = []; for (let i = 0; i <= 100; i++) { const k = keplerPos(q.a, q.e, (2 * Math.PI * i) / 100); rp.push([i / 100, k.r]); vp.push([i / 100, k.v / 10]); } chR.set(0, rp); chR.set(1, vp);
    pT.set(P.preset === 'custom' ? 'Планета' : { earth: 'Жер', mars: 'Марс', mercury: 'Меркурий', halley: 'Галлей кометасы' }[P.preset]);
  }
  lab.onStep((dt) => { S.M = (S.M + (2 * Math.PI * dt) / 8) % (2 * Math.PI); });
  lab.onFrame((rdt) => {
    const q = prm(), k = keplerPos(q.a, q.e, S.M), p = W(k.x, k.y); planet.position.copy(p); planet.rotation.y += rdt;
    radius.geometry.setFromPoints([sun.position, p]);
    const E = k.E, vx = -Math.sin(E), vy = Math.sqrt(1 - q.e * q.e) * Math.cos(E), dir = new THREE.Vector3(vx, 0, -vy).normalize();
    vA.set(p, dir.multiplyScalar(k.v), 0.003);
  });
  lab.view('Қырынан', { target: C0, r: 0.9, th: 0, ph: 1.45 });
  build(); lab.play();
}
