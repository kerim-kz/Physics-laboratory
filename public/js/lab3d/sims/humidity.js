// Ауаның ылғалдылығы. Психрометр: құрғақ және ылғалды термометрлер (ылғалды термометрдің шүберегінен су буланып, оны суытады).
// Шық нүктесі: жылтыр металл стақандағы суды мұзбен суытамыз — беті t_ш-ге дейін суығанда бетіне шық тұрады.
// p_қ(t) — Магнус формуласы; ылғалды термометр — Стал (Stull, 2011) эмпирикалық формуласы (φ = 5…99 %, t = −20…50 °C).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { humPsat, humDew, humWet, humAbs } from '../physics.js';

export const meta = {
  title: 'Ауаның ылғалдылығы: психрометр және шық нүктесі',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.16, 0), r: 0.95, th: 0.15, ph: 1.3 },
  tip: 'Ауаның температурасы мен ылғалдылығын өзгерт · «Бастау» — металл стақандағы су мұзбен суытылады: шық қай температурада пайда болады?',
};
const SPEED = 5;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'T', label: 'Ауаның температурасы t', min: 0, max: 35, step: 1, value: 22, unit: '°C', digits: 0 },
    { type: 'range', key: 'f', label: 'Салыстырмалы ылғалдылық φ', min: 15, max: 100, step: 5, value: 55, unit: '%', digits: 0 },
  ], () => { lab.pause(); init(); });
  const S = {};
  const calc = () => { const ps = humPsat(P.T), p = (ps * P.f) / 100; return { ps, p, td: humDew(p), tw: P.f >= 100 ? P.T : humWet(P.T, P.f), rho: humAbs(p, P.T) }; };
  lab.readouts([
    { key: 'ps', label: 'Қаныққан бу қысымы p_қ', unit: 'кПа', digits: 2 },
    { key: 'p', label: 'Бу қысымы p = φ·p_қ', unit: 'кПа', digits: 2 },
    { key: 'rho', label: 'Абсолют ылғалдылық ρ', unit: 'г/м³', digits: 1 },
    { key: 'dT', label: 'Психрометр: t_құрғақ − t_ылғалды', unit: '°C', digits: 1 },
    { key: 'td', label: 'Шық нүктесі t_ш (есеп)', unit: '°C', digits: 1 },
    { key: 'tc', label: 'Стақан бетінің температурасы', unit: '°C', digits: 1 },
    { key: 'dew', label: 'Шық тұрды (өлшеу)' },
  ], () => { const c = calc(); return { ps: c.ps, p: c.p, rho: c.rho, dT: P.T - c.tw, td: c.td, tc: S.Tc, dew: S.dewAt == null ? 'әзірге жоқ' : `${fmt(S.dewAt, 1)} °C-та` }; });
  lab.charts();
  const ch = lab.chart({ title: 'Қаныққан бу қысымының температураға тәуелділігі p_қ(t)', x: { label: 't, °C', min: -5, max: 40 }, y: { label: 'p, кПа', min: 0, max: 7.5 }, series: [{ name: 'p_қ(t)', color: '#1f5fd1', width: 2 }, { name: 'ауадағы бу: t, p', color: '#d2382b', width: 0, dots: true }, { name: 'p = const салқындату → шық нүктесі', color: '#e0a800', dash: [5, 4], width: 1.5 }, { name: 'стақан беті', color: '#1d7a45', width: 0, dots: true }] });
  lab.note('Салыстырмалы ылғалдылық φ = p/p_қ·100 % — ауадағы бу қысымының сол температурадағы қаныққан бу қысымына қатынасы. Ылғалды термометрдің шүберегінен су буланады да, оны суытады; ауа неғұрлым құрғақ болса, булану шапшаң, айырма үлкен (психрометрлік кесте осыған негізделген). φ = 100 % болса, айырма нөлге тең. Ауаны (бу қысымы өзгермей) суытсақ, t_ш шық нүктесінде бу қаныққан болады да, суық бетке шық тұрады. Формулалар: p_қ = 0,6112·exp(17,62t/(243,12 + t)) кПа (Магнус), ρ = pM/(RT).');

  // ---------- психрометр ----------
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.012), lab.MAT.wood()); board.position.set(-0.2, TABLE_Y + 0.17, -0.05); lab.add(board);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.015, 0.1), lab.MAT.wood()); foot.position.set(-0.2, TABLE_Y + 0.0075, -0.03); lab.add(foot);
  const thD = I.thermometer({ L: 0.22, min: -10, max: 40 }), thW = I.thermometer({ L: 0.22, min: -10, max: 40 });
  thD.group.position.set(-0.24, TABLE_Y + 0.07, -0.04); thW.group.position.set(-0.16, TABLE_Y + 0.07, -0.04); lab.add(thD.group, thW.group);
  const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.035, 14), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 1 })); wick.position.set(-0.16, TABLE_Y + 0.078, -0.04); lab.add(wick);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.05, 0.002), wick.material); strip.position.set(-0.16, TABLE_Y + 0.045, -0.04); lab.add(strip);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.03, 20, 1, true), lab.MAT.glass(lab.quality)); cup.position.set(-0.16, TABLE_Y + 0.03, -0.04); lab.add(cup);
  const cupW = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.014, 0.022, 20), lab.MAT.liquid(lab.quality)); cupW.position.set(-0.16, TABLE_Y + 0.026, -0.04); lab.add(cupW);
  lab.tag(thD.group.children[0], 'Құрғақ', new THREE.Vector3(0, 0.14, 0)); lab.tag(thW.group.children[0], 'Ылғалды', new THREE.Vector3(0, 0.14, 0));
  const tD = lab.tag(board, '', new THREE.Vector3(0, 0.18, 0));

  // ---------- шық нүктесі: жылтыр стақан ----------
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.11, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xd9dee3, metalness: 0.9, roughness: 0.22 })); mug.material = mug.material.clone(); mug.material.side = THREE.DoubleSide; mug.position.set(0.15, TABLE_Y + 0.055, 0.02); lab.add(mug);
  const mugB = new THREE.Mesh(new THREE.CircleGeometry(0.036, 32), lab.MAT.metal('chrome')); mugB.rotation.x = -Math.PI / 2; mugB.position.set(0.15, TABLE_Y + 0.001, 0.02); lab.add(mugB);
  const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.0405, 0.0365, 0.1, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xe9f1f6, roughness: 0.9, transparent: true, opacity: 0, depthWrite: false })); fog.position.set(0.15, TABLE_Y + 0.05, 0.02); lab.add(fog);
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0014, 8, 6), lab.MAT.glass(lab.quality), 160); drops.frustumCulled = false; drops.count = 0; lab.add(drops);
  { let sd = 5; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); const dm = new THREE.Object3D(); for (let i = 0; i < 160; i++) { const a = -Math.PI * 0.2 + rnd() * Math.PI * 1.4, y = 0.01 + rnd() * 0.085, r = 0.04 - (0.004 * y) / 0.11 + 0.0008; dm.position.set(0.15 + r * Math.sin(a), TABLE_Y + y, 0.02 + r * Math.cos(a)); dm.scale.set(1, 1.3, 0.6); dm.lookAt(0.15, TABLE_Y + y, 0.02); dm.updateMatrix(); drops.setMatrixAt(i, dm.matrix); } }
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.035, 0.08, 32), lab.MAT.liquid(lab.quality)); water.position.set(0.15, TABLE_Y + 0.041, 0.02); lab.add(water);
  const ice = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.016, 0.018), new THREE.MeshPhysicalMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.7, roughness: 0.15 })); m.rotation.set(i, i * 0.7, 0.3 * i); lab.add(m); ice.push(m); }
  const thC = I.thermometer({ L: 0.2, min: -10, max: 40 }); thC.group.position.set(0.16, TABLE_Y + 0.02, 0.02); thC.group.rotation.z = -0.15; lab.add(thC.group);
  const tC = lab.tag(mug, '', new THREE.Vector3(0, -0.02, 0.07));
  const src = new THREE.Vector3(0.15, TABLE_Y + 0.0, 0.02);

  function init() { S.Tc = P.T; S.dewAt = null; S.t = 0; ch.clear(); plot(); }
  function plot() { const c = calc(), pts = []; for (let t = -5; t <= 40; t += 0.5) pts.push([t, humPsat(t)]); ch.set(0, pts); ch.set(1, [[P.T, c.p]]); ch.set(2, [[P.T, c.p], [c.td, c.p]]); ch.set(3, [[S.Tc, Math.min(c.p, humPsat(S.Tc))]]); }
  lab.onStep((dt) => {
    S.t += dt * SPEED; S.Tc += (0.5 - S.Tc) * (1 - Math.exp(-(dt * SPEED) / 60)); // мұзды су: беті ≈ 0…1 °C-қа дейін суиды (τ = 60 с)
    const c = calc(); if (S.dewAt == null && S.Tc <= c.td) S.dewAt = S.Tc;
    plot(); if (S.Tc < 1) lab.pause();
  });
  lab.onFrame((rdt, t) => {
    const c = calc(); thD.set(P.T); thW.set(c.tw); thC.set(S.Tc);
    tD.set(`Айырма ${fmt(P.T - c.tw, 1)} °C → φ = ${fmt(P.f, 0)} %`);
    const started = S.t > 0; ice.forEach((m, i) => { m.visible = started; m.position.set(0.15 + 0.014 * Math.cos(i * 1.7), TABLE_Y + 0.078 + 0.002 * Math.sin(t * 2 + i), 0.02 + 0.014 * Math.sin(i * 1.7)); });
    const k = S.dewAt == null ? 0 : Math.min(1, (S.dewAt - S.Tc + 0.3) / 4); fog.material.opacity = 0.55 * k; drops.count = Math.floor(160 * Math.min(1, k * 1.3));
    tC.set(S.dewAt == null ? `Стақан беті ${fmt(S.Tc, 1)} °C` : `Шық тұрды: t_ш ≈ ${fmt(S.dewAt, 1)} °C`);
    void src;
  });
  lab.onReset(init);
  lab.view('Психрометр', { target: new THREE.Vector3(-0.2, TABLE_Y + 0.15, -0.04), r: 0.45, th: 0, ph: 1.45 });
  lab.view('Стақан', { target: new THREE.Vector3(0.15, TABLE_Y + 0.06, 0.02), r: 0.35, th: 0.2, ph: 1.35 });
  init();
}
