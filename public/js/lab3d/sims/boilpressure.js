// Қайнау температурасының сыртқы қысымға тәуелділігі. Су қаныққан будың қысымы сыртқы қысымға теңелгенде қайнайды.
// Зертханалық қондырғы: қысым камерасы (шыны қалпақ) ішінде электр плитасындағы колба; сорғы камерадағы қысымды
// таңдалған жердің атмосфералық қысымына (немесе тұмшалап пісіретін қазандағы 200 кПа-ға) теңестіреді.
// Қаныққан бу қысымы — Антуан теңдеуі. Жорамал: 0,3 кг су, жылу шығыны жоқ (ПӘК = 100 %), уақыт 5 есе жылдамдатылған.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { psatWater, tBoil } from '../physics.js';

export const meta = {
  title: 'Қайнау температурасы және сыртқы қысым',
  view: { target: new THREE.Vector3(0.02, TABLE_Y + 0.17, 0.0), r: 0.95, th: 0.15, ph: 1.25 },
  tip: '«Бастау» — плита қосылады · жерді (қысымды) таңдап, су қай температурада қайнайтынын бақыла',
};
const Y = TABLE_Y, MW = 0.3, CW = 4200, FAST = 5;
const PLACES = { sea: ['Теңіз деңгейі', 101.3], almaty: ['Алматы (850 м)', 91.5], medeu: ['Шымбұлақ (2200 м)', 77.5], tuyuk: ['Тұйықсу мұздығы (3500 м)', 65.5], everest: ['Эверест шыңы (8848 м)', 33.7], cooker: ['Тұмшалап пісіретін қазан', 200], custom: ['Өз мәнім', null] };

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'place', label: 'Қай жерде (сыртқы қысым)', value: 'almaty', options: Object.keys(PLACES).map((k) => [k, PLACES[k][0] + (PLACES[k][1] ? ` — ${fmt(PLACES[k][1], 1)} кПа` : '')]) },
    { type: 'range', key: 'pc', label: 'Камерадағы қысым p', min: 10, max: 250, step: 1, value: 100, unit: 'кПа', digits: 0, when: (p) => p.place === 'custom' },
    { type: 'range', key: 'heat', label: 'Плита қуаты', min: 500, max: 2000, step: 100, value: 1500, unit: 'Вт', digits: 0 },
  ], changed);
  lab.readouts([
    { key: 'p', label: 'Сыртқы қысым p', unit: 'кПа', digits: 1 },
    { key: 'tb', label: 'Қайнау температурасы (p_қан = p)', unit: '°C', digits: 1 },
    { key: 't', label: 'Судың температурасы', unit: '°C', digits: 1 },
    { key: 'ps', label: 'Осы температурадағы қаныққан бу қысымы', unit: 'кПа', digits: 1 },
    { key: 'st', label: 'Күйі' },
    { key: 'tt', label: 'Қайнауға дейінгі уақыт (Q = cmΔt, шығынсыз)', unit: 'с', digits: 0 },
  ], read);
  lab.charts();
  const ch1 = lab.chart({ title: 'Судың қаныққан буының қысымы p_қан(t)', x: { label: 't, °C', min: 0, max: 130 }, y: { label: 'p, кПа', min: 0, max: 260 }, series: [{ name: 'p_қан(t)', color: '#1f6feb', width: 2 }, { name: 'Сыртқы қысым', color: '#d2382b', dash: [6, 4], width: 1.5 }, { name: 'Қайнау нүктесі', color: '#111', dots: true }] });
  const ch2 = lab.chart({ title: 'Судың қызуы t(τ)', x: { label: 'τ, с', min: 0, span: 30 }, y: { label: 't, °C', min: 0, max: 130 }, series: [{ name: 'Су', color: '#d4531a', width: 2.5 }, { name: 'Қайнау температурасы', color: '#8a94a0', dash: [5, 4], width: 1.5 }] });
  lab.note('Су ішінде будың көпіршіктері өсіп, бетке көтерілуі үшін олардағы қаныққан бу қысымы сыртқы қысымнан кем болмауы керек. Сондықтан тауда (қысым аз) су 100 °C-қа жетпей қайнайды, ал тұмшалап пісіретін қазанда (қысым көп) — 100 °C-тан жоғары. Қайнау кезінде берілген жылу буға айналуға жұмсалады, температура өзгермейді.');
  const pres = () => (P.place === 'custom' ? P.pc : PLACES[P.place][1]);

  // ---------- камера табаны, шыны қалпақ ----------
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 64), lab.MAT.metal('aluminum')); plate.position.set(0, Y + 0.01, 0); lab.add(plate);
  const gasket = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.004, 8, 80), lab.MAT.rubber(0x2a1a14)); gasket.rotation.x = Math.PI / 2; gasket.position.set(0, Y + 0.022, 0); lab.add(gasket);
  const JH = 0.3, JR = 0.16;
  const jarPts = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * (Math.PI / 2); jarPts.push(new THREE.Vector2(JR * Math.cos(a) + 0.0001, JH - JR * 0.55 + JR * 0.55 * Math.sin(a))); }
  jarPts.unshift(new THREE.Vector2(JR, 0)); jarPts.reverse();
  const jar = new THREE.Mesh(new THREE.LatheGeometry(jarPts, 72), lab.MAT.glass('low')); jar.position.set(0, Y + 0.022, 0); jar.renderOrder = 2; lab.add(jar);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.02, 24, 16), lab.MAT.glass('low')); knob.position.set(0, Y + 0.022 + JH + 0.012, 0); knob.renderOrder = 2; lab.add(knob);
  // электр плитасы
  const hp = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.04, 48), lab.MAT.painted(0xe3e6e8, 0.4)); hp.position.set(0, Y + 0.04, 0); lab.add(hp);
  const coilM = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, emissive: 0xff3a10, emissiveIntensity: 0, roughness: 0.6 });
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.006, 10, 60), coilM); coil.rotation.x = Math.PI / 2; coil.position.set(0, Y + 0.061, 0); lab.add(coil);
  const coil2 = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.005, 10, 40), coilM); coil2.rotation.x = Math.PI / 2; coil2.position.set(0, Y + 0.061, 0); lab.add(coil2);
  // колба (стақан) және су
  const bk = I.beaker('low', { r: 0.045, h: 0.13, vmax: 500, step: 50, big: 100, midStep: 50 }); bk.group.position.set(0, Y + 0.066, 0); bk.group.children[0].renderOrder = 2; lab.add(bk.group);
  const waterM = lab.MAT.liquid('low', { color: 0xcfe8f5, opacity: 0.5 }); bk.setLiquid(waterM);
  const HW = (MW / 1000 / (Math.PI * 0.0428 ** 2)); bk.setLevel(HW);
  // термометр (сандық, зонд суда)
  const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.2, 12), lab.MAT.metal('steel')); probe.position.set(0.02, Y + 0.066 + 0.08, 0.0); probe.rotation.z = -0.12; lab.add(probe);
  const thermo = I.multimeter({ unit: '°C', color: 0xc0392b }); thermo.group.position.set(-0.3, Y, 0.12); thermo.group.rotation.y = 0.45; lab.add(thermo.group);
  lab.tag(thermo.group, 'Термометр', new THREE.Vector3(0, 0.1, 0));
  const tw = I.wire({ color: 0x333333 }); lab.add(tw.group); tw.set(new THREE.Vector3(-0.18, Y + 0.022, 0.06), thermo.group.position.clone().add(new THREE.Vector3(0.03, 0.03, -0.03)), Y);
  // манометр мен сорғы
  const man = I.meter({ kind: 'p', max: 250, minor: 10, labels: 50, unitLabel: 'кПа' }); man.group.position.set(0.27, Y, 0.13); man.group.rotation.y = -0.5; lab.add(man.group);
  lab.tag(man.group, 'Манометр (камерадағы қысым)', new THREE.Vector3(0, 0.14, 0));
  const pump = new THREE.Group(); pump.position.set(0.3, Y, -0.17); lab.add(pump);
  const pb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.1), lab.MAT.painted(0x2e6da4, 0.45)); pb.position.y = 0.05; pump.add(pb);
  const mot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 32), lab.MAT.painted(0x37474f, 0.4)); mot.rotation.z = Math.PI / 2; mot.position.set(0, 0.135, 0); pump.add(mot);
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 6), lab.MAT.metal('aluminum')); fan.rotation.z = Math.PI / 2; fan.position.set(0.053, 0.135, 0); pump.add(fan);
  lab.tag(pump, 'Сорғы (қысымды реттейді)', new THREE.Vector3(0, 0.22, 0));
  const hose = I.wire({ color: 0x8d6e63, radius: 0.004 }); lab.add(hose.group); hose.set(new THREE.Vector3(0.19, Y + 0.012, -0.05), new THREE.Vector3(0.22, Y + 0.05, -0.17), Y);
  const hose2 = I.wire({ color: 0x8d6e63, radius: 0.003 }); lab.add(hose2.group); hose2.set(new THREE.Vector3(0.19, Y + 0.012, 0.05), man.group.position.clone().add(new THREE.Vector3(-0.02, 0.03, -0.03)), Y);
  const placeTag = lab.tag(plate, '', new THREE.Vector3(0, 0.38, 0));
  // көпіршіктер мен бу
  const bubM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.6 });
  const bubs = []; for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), bubM); m.visible = false; m.renderOrder = 3; lab.add(m); bubs.push({ m, y: 0, x: 0, z: 0, r: 0.001, v: 0, on: false }); }
  const steamM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, depthWrite: false });
  const puffs = []; for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), steamM.clone()); m.visible = false; m.renderOrder = 4; lab.add(m); puffs.push({ m, age: 9, x: 0, z: 0 }); }

  // ---------- күй ----------
  const S = { T: 20, t: 0, hist: [], acc: 0 };
  let sd = 5; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  lab.onStep((dt) => {
    const tb = tBoil(pres()); S.t += dt * FAST;
    S.T = Math.min(tb, S.T + (P.heat * dt * FAST) / (CW * MW));
    S.hist.push([S.t, S.T]); ch2.set(0, S.hist); ch2.set(1, [[0, tb], [Math.max(30, S.t), tb]]);
    const boil = S.T >= tb - 0.05, near = S.T > tb - 20;
    // көпіршіктер: қайнауға жақындағанда түбінде майда көпіршіктер, қайнағанда ірі көпіршіктер бетке шығады
    S.acc += dt * (boil ? 40 * P.heat / 1500 : near ? 6 * (1 - (tb - S.T) / 20) : 0);
    while (S.acc > 1) { S.acc -= 1; const b = bubs.find((q) => !q.on); if (!b) break; const a = rnd() * 6.283, rr = rnd() * 0.038; Object.assign(b, { on: true, x: Math.cos(a) * rr, z: Math.sin(a) * rr, y: 0.002, r: boil ? 0.002 + rnd() * 0.003 : 0.0008 + rnd() * 0.001, v: boil ? 0.08 + rnd() * 0.06 : 0.02, big: boil }); }
    for (const b of bubs) if (b.on) { b.y += b.v * dt; if (b.big) b.r += dt * 0.004; else if (b.y > 0.025) b.on = false; if (b.y > HW - 0.002) b.on = false; }
    if (boil && rnd() < 0.5 * dt * 30) { const p = puffs.find((q) => q.age > 2); if (p) Object.assign(p, { age: 0, x: (rnd() - 0.5) * 0.05, z: (rnd() - 0.5) * 0.05 }); }
    for (const p of puffs) p.age += dt;
  });
  lab.onFrame(() => {
    const on = lab.clock.running; coilM.emissiveIntensity = on ? 1.2 * (P.heat / 2000) : 0;
    const base = Y + 0.066 + 0.0022;
    for (const b of bubs) { b.m.visible = b.on; if (b.on) { b.m.position.set(b.x, base + b.y, b.z); b.m.scale.setScalar(b.r); } }
    for (const p of puffs) { const v = p.age < 2; p.m.visible = v; if (v) { p.m.position.set(p.x + p.age * 0.01, base + HW + 0.02 + p.age * 0.06, p.z); p.m.scale.setScalar(0.006 + p.age * 0.012); p.m.material.opacity = 0.2 * (1 - p.age / 2); } }
    thermo.show(fmt(S.T, 1)); man.update(pres(), 0.05); fan.rotation.x += on ? 0.4 : 0;
  });
  function theory() {
    const a = []; for (let t = 0; t <= 130; t += 1) { const p = psatWater(t); if (p > 260) break; a.push([t, p]); }
    const p = pres(), tb = tBoil(p); ch1.set(0, a); ch1.set(1, [[0, p], [130, p]]); ch1.set(2, [[tb, p]]); ch2.set(1, [[0, tb], [30, tb]]);
    placeTag.set(`${PLACES[P.place][0]}: p = ${fmt(p, 1)} кПа`);
  }
  function reset() { lab.pause(); Object.assign(S, { T: 20, t: 0, hist: [], acc: 0 }); bubs.forEach((b) => (b.on = false)); puffs.forEach((p) => (p.age = 9)); ch2.set(0, []); theory(); }
  function changed(key) { if (key === 'heat') return; const tb = tBoil(pres()); if (S.T > tb) S.T = tb; S.hist = S.hist.filter(() => false); theory(); }
  lab.onReset(reset);
  function read() {
    const p = pres(), tb = tBoil(p), boil = S.T >= tb - 0.05;
    return { p, tb, t: S.T, ps: psatWater(S.T), st: boil ? 'қайнап жатыр (t тұрақты)' : lab.clock.running ? 'қызып жатыр' : 'плита сөндірулі', tt: (CW * MW * (tb - 20)) / P.heat };
  }
  lab.view('Колба', { target: new THREE.Vector3(0, Y + 0.13, 0), r: 0.38, th: 0.1, ph: 1.4 });
  reset();
}
