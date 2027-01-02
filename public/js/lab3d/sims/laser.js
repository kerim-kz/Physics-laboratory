// Лазер: үш деңгейлі жүйе (рубин үлгісі). Сорғылау (жарқыл шамы) атомдарды 3-деңгейге көтереді, олар тез метастабиль 2-деңгейге өтеді.
// Инверсиялық толтырылу (n₂ > n₁) болғанда мәжбүр сәуле шығару фотондарды көбейтеді, айналар арасындағы резонаторда шоқ күшейеді.
// Модель — жылдамдық теңдеулері (шартты бірліктер): ṅ₃ = W n₁ − n₃/τ₃₂; ṅ₂ = n₃/τ₃₂ − n₂/τ₂₁ − Bφ(n₂ − n₁); φ̇ = Bφ(n₂ − n₁) − φ/τ_c + β n₂/τ₂₁.
// Генерация табалдырығы: n₂ − n₁ = 1/(Bτ_c). Атомдар мен фотондар суреті — популяцияларға сәйкес кездейсоқ таңдалған.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { LASER, laserStep, laserSteady } from '../physics.js';
import { spectrumRGB } from '../materials.js';

export const meta = {
  title: 'Лазер: инверсиялық толтырылу және мәжбүр сәуле шығару',
  view: { target: new THREE.Vector3(0.05, TABLE_Y + 0.12, 0), r: 0.8, th: 0.25, ph: 1.25 },
  tip: 'Сорғылау қуатын біртіндеп арттыр: метастабиль деңгейдегі атомдар негізгі деңгейдегіден көп болғанда (инверсия) лазер сәуле шығара бастайды',
};
const RL = 0.3, RR = 0.018, Y = TABLE_Y + 0.12, X0 = -0.15, NA = 90, NPH = 160;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'pump', label: 'Сорғылау қуаты W', min: 0, max: 1, step: 0.05, value: 0.6, digits: 2 },
    { type: 'select', key: 'type', label: 'Лазер', value: 'ruby', options: [['ruby', 'Рубин лазері (694 нм)'], ['hene', 'Гелий-неон (633 нм)'], ['green', 'Жасыл (532 нм)']] },
  ], () => steadyCurve());
  const S = { n1: 1, n2: 0, n3: 0, ph: 0, t: 0 };
  const lam = () => ({ ruby: 694, hene: 633, green: 532 }[P.type]);
  lab.readouts([
    { key: 'n1', label: 'Негізгі деңгей n₁', unit: '%', digits: 0 },
    { key: 'n2', label: 'Метастабиль деңгей n₂', unit: '%', digits: 0 },
    { key: 'inv', label: 'Инверсиялық толтырылу (n₂ > n₁)' },
    { key: 'th', label: 'Генерация табалдырығы W_т', digits: 2 },
    { key: 'out', label: 'Шығыс шоқтың қуаты (салыстырмалы)', digits: 2 },
    { key: 'lam', label: 'Толқын ұзындығы λ', unit: 'нм', digits: 0 },
  ], () => ({ n1: S.n1 * 100, n2: S.n2 * 100, inv: S.n2 > S.n1 ? (S.ph > 0.002 ? 'бар — генерация!' : 'бар') : 'жоқ', th: LASER.Wth, out: Math.min(1, S.ph / 0.055), lam: lam() }));
  lab.charts();
  const ch = lab.chart({ title: 'Деңгейлердегі атомдар үлесі және шығыс қуат', x: { label: 't (шартты)', min: 0, window: 20 }, y: { label: '%', min: 0, max: 100 }, series: [{ name: 'n₁ (негізгі)', color: '#8a94a0', width: 2 }, { name: 'n₂ (метастабиль)', color: '#d2382b', width: 2 }, { name: 'n₃ (қозған)', color: '#7a3fb0', width: 1.5 }, { name: 'шығыс қуат', color: '#e0a800', width: 2 }] });
  const chW = lab.chart({ title: 'Шығыс қуаттың сорғылауға тәуелділігі (табалдырық)', x: { label: 'W', min: 0, max: 1 }, y: { label: 'қуат', min: 0, max: 1 }, series: [{ name: 'стационар қуат', color: '#e0a800', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  lab.note('Қалыпты жағдайда атомдардың көбі негізгі деңгейде. Сорғылау оларды жоғарғы деңгейге көтереді, олар тез метастабиль деңгейге түседі де, онда ұзақ (~мс) тұрады. Метастабиль деңгейдегі атомдар негізгідегіден көп болса (инверсиялық толтырылу), өтіп бара жатқан фотон дәл сондай фотонды «шығарып» жібереді — мәжбүр сәуле шығару. Айналар арасында фотондар көп рет жүріп, шоқ көшкіндей күшейеді; жартылай мөлдір айнадан когерентті, монохромат, бағытталған шоқ шығады. Сорғылау табалдырықтан аз болса, лазер жұмыс істемейді.');

  // ---------- резонатор ----------
  const col = () => new THREE.Color(...spectrumRGB(lam()));
  const rodM = new THREE.MeshPhysicalMaterial({ color: 0xd8405a, transparent: true, opacity: 0.35, roughness: 0.08, transmission: 0.3, depthWrite: false });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(RR, RR, RL, 40, 1, true), rodM); rod.rotation.z = Math.PI / 2; rod.position.set(X0 + RL / 2, Y, 0); lab.add(rod);
  const lamp = I.helix({ R: RR + 0.012, wire: 0.004, turns: 9, L: RL * 0.85 }); lamp.mesh.rotation.z = Math.PI / 2; lamp.mesh.position.set(X0 + RL * 0.075, Y, 0); lamp.mesh.material = new THREE.MeshStandardMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.6, emissive: 0x6f8cff, emissiveIntensity: 0 }); lab.add(lamp.mesh);
  const mir = (x, partial) => { const g = new THREE.Group(); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 40), partial ? new THREE.MeshPhysicalMaterial({ color: 0xcfe6ff, metalness: 0.6, roughness: 0.05, transparent: true, opacity: 0.6 }) : lab.MAT.metal('chrome')); d.rotation.z = Math.PI / 2; g.add(d); const m = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.06, 0.05), lab.MAT.painted(0x2f3a44)); m.position.set(0, -0.055, 0); g.add(m); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, Y - TABLE_Y - 0.08, 10), lab.MAT.metal('steel')); post.position.y = -(Y - TABLE_Y) / 2 - 0.04; g.add(post); g.position.set(x, Y, 0); lab.add(g); return g; };
  const m1 = mir(X0 - 0.012, false), m2 = mir(X0 + RL + 0.012, true);
  lab.tag(m1, 'Айна (R = 100 %)', new THREE.Vector3(-0.02, 0.085, 0)); lab.tag(m2, 'Жартылай мөлдір айна', new THREE.Vector3(0, 0.05, 0));
  lab.tag(lamp.mesh, 'Сорғылау шамы (жарқыл)', new THREE.Vector3(0, 0.05, 0.02));
  const rodT = lab.tag(rod, '', new THREE.Vector3(0, -0.045, 0.02));
  const base = new THREE.Mesh(new THREE.BoxGeometry(RL + 0.12, 0.015, 0.1), lab.MAT.painted(0x3a4249, 0.6)); base.position.set(X0 + RL / 2, TABLE_Y + 0.0075, 0); lab.add(base);
  const atoms = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0032, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), NA); atoms.frustumCulled = false; lab.add(atoms);
  const phot = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0022, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }), NPH); phot.frustumCulled = false; lab.add(phot);
  const beam = I.beam({ color: 0xff2a1a, radius: 0.0025 }); lab.add(beam.group);
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0xf3f1e9, roughness: 0.9 })); card.position.set(X0 + RL + 0.36, Y, 0); lab.add(card);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.008, 24), new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); spot.rotation.y = -Math.PI / 2; spot.position.set(card.position.x - 0.003, Y, 0); lab.add(spot);
  const cardPost = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, Y - TABLE_Y - 0.05, 10), lab.MAT.metal('steel')); cardPost.position.set(card.position.x, (Y + TABLE_Y - 0.05) / 2, 0); lab.add(cardPost);
  // атомдар мен фотондардың кездейсоқ орындары
  let sd = 9; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const AT = Array.from({ length: NA }, () => { const r = Math.sqrt(rnd()) * RR * 0.85, f = rnd() * 6.283; return { x: X0 + 0.01 + rnd() * (RL - 0.02), y: r * Math.cos(f), z: r * Math.sin(f), u: rnd() }; });
  const PH = Array.from({ length: NPH }, () => ({ x: rnd(), d: rnd() < 0.5 ? 1 : -1, y: (rnd() - 0.5) * RR * 1.4, z: (rnd() - 0.5) * RR * 1.4 }));

  function steadyCurve() { const pts = []; for (let W = 0; W <= 1.0001; W += 0.025) pts.push([W, Math.min(1, laserSteady(W) / 0.055)]); chW.set(0, pts); }
  lab.onStep((dt) => { const n = Math.ceil(dt / 0.002); for (let i = 0; i < n; i++) laserStep(S, P.pump, dt / n); S.t += dt; ch.push(0, S.t, S.n1 * 100); ch.push(1, S.t, S.n2 * 100); ch.push(2, S.t, S.n3 * 100); ch.push(3, S.t, Math.min(100, (S.ph / 0.055) * 100)); chW.set(1, [[P.pump, Math.min(1, S.ph / 0.055)]]); });
  const dm = new THREE.Object3D(), c3 = new THREE.Color(0x7a3fb0), c1 = new THREE.Color(0x8a94a0);
  lab.onFrame((rdt, t) => {
    const c = col(), out = Math.min(1, S.ph / 0.055), run = lab.clock.running;
    rodT.set(`Белсенді орта: ${({ ruby: 'рубин кристалы', hene: 'He–Ne газы', green: 'Nd:YVO₄ + жиілікті екі еселеу' })[P.type]}`);
    lamp.mesh.material.emissiveIntensity = run ? P.pump * (0.8 + 0.6 * Math.random()) : 0;
    AT.forEach((a, i) => { const lv = a.u < S.n3 ? 3 : a.u < S.n3 + S.n2 ? 2 : 1; dm.position.set(a.x, Y + a.y, a.z); dm.scale.setScalar(lv === 1 ? 0.8 : 1.15); dm.updateMatrix(); atoms.setMatrixAt(i, dm.matrix); atoms.setColorAt(i, lv === 3 ? c3 : lv === 2 ? c : c1); });
    atoms.instanceMatrix.needsUpdate = true; if (atoms.instanceColor) atoms.instanceColor.needsUpdate = true;
    const nph = Math.min(NPH, Math.round(NPH * Math.min(1, S.ph / 0.045 + S.n2 * 0.08)));
    PH.forEach((p, i) => { if (run) { p.x += p.d * rdt * 1.2; if (p.x > 1) { p.x = 1; p.d = -1; } if (p.x < 0) { p.x = 0; p.d = 1; } } dm.position.set(X0 + p.x * RL, Y + p.y * (out > 0.02 ? 0.3 : 1), p.z * (out > 0.02 ? 0.3 : 1)); dm.scale.setScalar(1); dm.updateMatrix(); phot.setMatrixAt(i, dm.matrix); phot.setColorAt(i, c); });
    phot.count = nph; phot.instanceMatrix.needsUpdate = true; if (phot.instanceColor) phot.instanceColor.needsUpdate = true;
    beam.group.children.forEach((m) => m.material.color.copy(c)); beam.set(new THREE.Vector3(X0 + RL + 0.015, Y, 0), new THREE.Vector3(card.position.x - 0.003, Y, 0), out);
    spot.material.color.copy(c); spot.material.opacity = out; spot.scale.setScalar(0.6 + out);
  });
  lab.onReset(() => { Object.assign(S, { n1: 1, n2: 0, n3: 0, ph: 0, t: 0 }); });
  steadyCurve(); lab.play();
}
