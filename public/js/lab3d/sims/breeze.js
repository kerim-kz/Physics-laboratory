// Бриз моделі: шыны аквариумның жартысында құрғақ құм («құрлық»), жартысында су («теңіз»), үстінде шам («Күн»).
// Ортадағы ысталған хош иісті таяқшаның түтіні ауаның айналымын көрсетеді: жылырақ беттің үстінде ауа көтеріледі,
// төменде салқын беттен жылы бетке қарай «жел» соғады. Жорамалдар: құм мен су қабатының қалыңдығы 3 см (бірдей көлем),
// құмның жылу сыйымдылығы ≈ 3,5 кДж/К, судыкі ≈ 11,3 кДж/К; шам қуатының 35 %-ы әр бетке жұтылады; жылу шығыны 1,5 Вт/К;
// бөлме 22 °C. Уақыт 120 есе жылдам (1 с = 2 мин); «тәулік» — 60 мин жарық, 60 мин қараңғы. Түтін жылдамдығы ΔT-ға пропорционал — сапалық модель.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';

export const meta = {
  title: 'Табиғаттағы жылуберілу: бриз',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.2, 0.0), r: 1.15, th: 0.0, ph: 1.3 },
  tip: '«Бастау» — шам құм мен суды қыздырады · түтін төменде қай жаққа ағатынын бақыла, содан кейін шамды сөндір',
};
const Y = TABLE_Y, TW = 0.6, TD = 0.3, TH = 0.34, LAYER = 0.045, FAST = 120, T0 = 22, HALF_DAY = 3600;
const CL = 3500, CS = 11300, ABS = 0.35, HLOSS = 1.5;
const AY = Y + 0.006 + LAYER, AH = TH - LAYER - 0.012; // ауа қабатының табаны мен биіктігі
const NS = 260;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Шам («Күн»)', value: 'auto', options: [['auto', 'Тәулік: 60 мин қосулы, 60 мин сөндірулі'], ['on', 'Үнемі қосулы (күндіз)'], ['off', 'Сөндірулі (түн)']] },
    { type: 'range', key: 'Pw', label: 'Шам қуаты', min: 60, max: 150, step: 10, value: 100, unit: 'Вт', digits: 0 },
  ], () => {});
  const S = { t: 0, TL: T0, TS: T0, lamp: true };
  lab.readouts([
    { key: 't', label: 'Уақыт (модельде)', unit: 'мин', digits: 0 },
    { key: 'lamp', label: 'Шам' },
    { key: 'TL', label: 'Құмның («құрлық») температурасы', unit: '°C', digits: 1 },
    { key: 'TS', label: 'Судың («теңіз») температурасы', unit: '°C', digits: 1 },
    { key: 'dT', label: 'Айырмасы t_құм − t_су', unit: '°C', digits: 1 },
    { key: 'wind', label: 'Төменгі жел' },
  ], () => { const d = S.TL - S.TS; return { t: S.t / 60, lamp: S.lamp ? 'қосулы (күндіз)' : 'сөндірулі (түн)', TL: S.TL, TS: S.TS, dT: d, wind: Math.abs(d) < 0.3 ? 'әлсіз / жоқ' : d > 0 ? 'судан құмға қарай (теңіз бризі)' : 'құмнан суға қарай (жағалау бризі)' }; });
  lab.charts();
  const ch1 = lab.chart({ title: 'Беттердің температурасы', x: { label: 't, мин', min: 0, window: 360 }, y: { label: 't, °C', min: 20, max: 50 }, series: [{ name: 'Құм', color: '#c77d1a', width: 2.5 }, { name: 'Су', color: '#1f6feb', width: 2.5 }] });
  const ch2 = lab.chart({ title: 'Температуралар айырмасы — жел бағытын анықтайды', x: { label: 't, мин', min: 0, window: 360 }, y: { label: 'Δt, °C', sym: true, minSpan: 4 }, series: [{ name: 't_құм − t_су', color: '#d4531a', width: 2.5 }] });
  lab.note('Судың меншікті жылу сыйымдылығы (4200 Дж/(кг·К)) құрғақ құмдікінен (≈ 800 Дж/(кг·К)) бес есе үлкен, сондықтан бірдей жылу алғанда құм тезірек қызады және тезірек суиды. Күндіз құрлық үстіндегі жылы ауа көтеріліп, орнына теңізден салқын ауа келеді (теңіз бризі); түнде керісінше. Балқаш, Алакөл, Каспий жағаларында осылай болады.');

  // ---------- аквариум ----------
  const gm = lab.MAT.glass('low');
  for (const [w, h, d, x, y, z] of [[TW, TH, 0.005, 0, TH / 2, TD / 2], [TW, TH, 0.005, 0, TH / 2, -TD / 2], [0.005, TH, TD, TW / 2, TH / 2, 0], [0.005, TH, TD, -TW / 2, TH / 2, 0]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), gm); m.position.set(x, Y + y, z); lab.add(m);
  }
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(TW + 0.01, 0.006, TD + 0.01), lab.MAT.painted(0x333a40, 0.5)); bottom.position.set(0, Y + 0.003, 0); lab.add(bottom);
  const sandT = lab.MAT.drawTexture(256, 256, (c, w, h) => { c.fillStyle = '#d8b57a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const g = 150 + Math.random() * 80; c.fillStyle = `rgb(${g + 30},${g},${g - 60})`; c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } });
  const sand = new THREE.Mesh(new THREE.BoxGeometry(TW / 2 - 0.006, LAYER, TD - 0.01), new THREE.MeshStandardMaterial({ map: sandT.tex, roughness: 0.95 })); sand.position.set(-TW / 4, Y + 0.006 + LAYER / 2, 0); lab.add(sand);
  const water = new THREE.Mesh(new THREE.BoxGeometry(TW / 2 - 0.006, LAYER, TD - 0.01), lab.MAT.liquid('low', { color: 0x4f9ad8, opacity: 0.7 })); water.position.set(TW / 4, Y + 0.006 + LAYER / 2, 0); lab.add(water);
  const div = new THREE.Mesh(new THREE.BoxGeometry(0.004, LAYER + 0.006, TD - 0.01), gm); div.position.set(0, Y + 0.006 + (LAYER + 0.006) / 2, 0); lab.add(div);
  lab.tag(sand, '«Құрлық» — құм', new THREE.Vector3(-0.04, LAYER / 2 + 0.01, -TD / 2 + 0.04)); lab.tag(water, '«Теңіз» — су', new THREE.Vector3(0.04, LAYER / 2 + 0.01, -TD / 2 + 0.04));

  // ---------- шам ----------
  const lampG = new THREE.Group(); lampG.position.set(0, Y, -0.32); lab.add(lampG);
  const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 32), lab.MAT.painted(0x2f3a44, 0.4)); lb.position.y = 0.01; lampG.add(lb);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 16), lab.MAT.metal('chrome')); pole.position.y = 0.31; lampG.add(pole);
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.34, 16), lab.MAT.metal('chrome')); armL.rotation.x = Math.PI / 2; armL.position.set(0, 0.6, 0.17); lampG.add(armL);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.1, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x2e6b3f, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide })); shade.position.set(0, 0.57, 0.33); lampG.add(shade);
  const bulbM = new THREE.MeshStandardMaterial({ color: 0xfff6da, emissive: 0xffd27a, emissiveIntensity: 0 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 24, 16), bulbM); bulb.position.set(0, 0.53, 0.33); lampG.add(bulb);
  const sun = new THREE.PointLight(0xffd9a0, 0, 1.6, 1.5); sun.position.set(0, Y + 0.5, 0.01); lab.scene.add(sun);
  const lampTag = lab.tag(bulb, '', new THREE.Vector3(0, 0.08, 0));

  // ---------- термометрлер ----------
  const mkProbe = (x, col, lab_) => {
    const m = I.multimeter({ unit: '°C', color: col }); m.group.position.set(x, Y, TD / 2 + 0.11); m.group.rotation.y = x < 0 ? 0.3 : -0.3; lab.add(m.group);
    const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.12, 10), lab.MAT.metal('steel')); probe.position.set(x * 0.8, Y + LAYER + 0.04, TD / 2 - 0.05); probe.rotation.x = 0.5; lab.add(probe);
    const w = I.wire({ color: 0x222222, radius: 0.0012 }); lab.add(w.group);
    lab.scene.updateMatrixWorld(true); w.set(probe.localToWorld(new THREE.Vector3(0, 0.06, 0)), m.terms[0].getWorldPosition(new THREE.Vector3()), Y);
    lab.tag(m.group, lab_, new THREE.Vector3(0, 0.09, 0)); return m;
  };
  const thL = mkProbe(-0.2, 0xc77d1a, 'Құм термометрі'), thS = mkProbe(0.2, 0x3a7bd5, 'Су термометрі');

  // ---------- хош иісті таяқша және түтін ----------
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.08, 8), lab.MAT.painted(0x5a3a22, 0.8)); stick.position.set(0, AY + 0.04, 0); lab.add(stick);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.003, 10, 8), new THREE.MeshStandardMaterial({ color: 0x331100, emissive: 0xff5a10, emissiveIntensity: 1.2 })); tip.position.set(0, AY + 0.08, 0); lab.add(tip);
  lab.tag(tip, 'Түтін көзі', new THREE.Vector3(0, 0.02, 0.03));
  const smokeM = new THREE.MeshBasicMaterial({ color: 0x8d9094, transparent: true, opacity: 0.45, depthWrite: false });
  const smoke = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), smokeM, NS); smoke.userData.shadow = false; smoke.frustumCulled = false; lab.add(smoke);
  const sp = []; for (let i = 0; i < NS; i++) sp.push({ x: 0, y: 0, z: 0, age: 99, life: 1 });
  let emitAcc = 0;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(), PV = new THREE.Vector3();
  const windArrow = I.arrow({ color: 0x2e7d32, radius: 0.004 }); lab.add(windArrow.group);
  const windTag = lab.tag(windArrow.group, '', new THREE.Vector3(0, 0.025, 0));

  function vel(x, y, A) { // ағын функциясы ψ = A sin(πξ) sin(πη), ξ ∈ [0,1] — ені бойынша, η ∈ [0,1] — биіктік бойынша
    const xi = (x + TW / 2) / TW, eta = Math.min(1, Math.max(0, (y - AY) / AH));
    return [A * Math.sin(Math.PI * xi) * (Math.PI / AH) * Math.cos(Math.PI * eta), -A * (Math.PI / TW) * Math.cos(Math.PI * xi) * Math.sin(Math.PI * eta)];
  }
  const lampOn = () => (P.mode === 'on' ? true : P.mode === 'off' ? false : Math.floor(S.t / HALF_DAY) % 2 === 0);
  lab.onStep((dt) => {
    const tt = dt * FAST, n = Math.max(1, Math.ceil(tt / 5)), h = tt / n; S.lamp = lampOn();
    for (let i = 0; i < n; i++) {
      const q = S.lamp ? ABS * P.Pw : 0;
      S.TL += ((q - HLOSS * (S.TL - T0)) / CL) * h; S.TS += ((q - HLOSS * (S.TS - T0)) / CS) * h; S.t += h;
    }
    ch1.push(0, S.t / 60, S.TL); ch1.push(1, S.t / 60, S.TS); ch2.push(0, S.t / 60, S.TL - S.TS);
    // түтін: ΔT > 0 — төменде ағын −x жаққа (құмға), құм үстінде көтерілу
    const A = -0.0006 * (S.TL - S.TS);
    emitAcc += dt * 40;
    while (emitAcc > 1) { emitAcc -= 1; const p = sp.find((s) => s.age >= s.life); if (p) Object.assign(p, { x: (Math.random() - 0.5) * 0.004, y: AY + 0.082, z: (Math.random() - 0.5) * 0.004, age: 0, life: 7 + Math.random() * 5 }); }
    for (const p of sp) {
      if (p.age >= p.life) continue;
      const [u, w] = vel(p.x, p.y, A), buoy = 0.004 * Math.exp(-p.age * 1.5); // таяқшадан шыққан жылы түтін алғашында сәл көтеріледі
      p.x += (u + (Math.random() - 0.5) * 0.01) * dt; p.y += (w + buoy + (Math.random() - 0.5) * 0.01) * dt; p.z += (Math.random() - 0.5) * 0.012 * dt;
      p.x = Math.max(-TW / 2 + 0.01, Math.min(TW / 2 - 0.01, p.x)); p.y = Math.max(AY + 0.004, Math.min(AY + AH - 0.004, p.y)); p.z = Math.max(-TD / 2 + 0.01, Math.min(TD / 2 - 0.01, p.z));
      p.age += dt;
    }
  });
  lab.onFrame(() => {
    for (let i = 0; i < NS; i++) {
      const p = sp[i], on = p.age < p.life, s = on ? 0.004 + p.age * 0.0022 : 0;
      M4.compose(PV.set(p.x, on ? p.y : -10, p.z), Q, SC.set(s, s, s)); smoke.setMatrixAt(i, M4);
    }
    smoke.instanceMatrix.needsUpdate = true;
    const on = S.lamp; bulbM.emissiveIntensity = on ? 2.2 : 0; sun.intensity = on ? 0.9 * (P.Pw / 100) : 0;
    lampTag.set(on ? `Шам қосулы · ${P.Pw} Вт` : 'Шам сөндірулі (түн)');
    thL.show(fmt(S.TL, 1)); thS.show(fmt(S.TS, 1));
    const d = S.TL - S.TS;
    windArrow.set(new THREE.Vector3(d > 0 ? 0.08 : -0.08, AY + 0.015, TD / 2 - 0.02), new THREE.Vector3(d > 0 ? -1 : 1, 0, 0), Math.min(0.12, Math.abs(d) * 0.03));
    windTag.hidden = Math.abs(d) < 0.3 || !windArrow.group.visible; windTag.set(d > 0 ? '← теңіз бризі' : 'жағалау бризі →');
  });
  function init() { Object.assign(S, { t: 0, TL: T0, TS: T0, lamp: lampOn() }); sp.forEach((p) => (p.age = 99)); ch1.clear(); ch2.clear(); }
  lab.onReset(init);
  lab.view('Аквариум', { target: new THREE.Vector3(0, Y + 0.12, 0.04), r: 0.85, th: 0.0, ph: 1.45 });
  init();
}
