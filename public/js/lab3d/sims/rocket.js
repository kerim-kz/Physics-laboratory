// Реактивті қозғалыс: зымыран газды артқа лақтырып, өзі алға қозғалады (импульстің сақталуы). Циолковский формуласы v = u ln(m₀/m).
// Бастапқы масса 100 т; тік ұшу (g = 9,81 м/с², ауа кедергісі ескерілмейді) немесе тартылыссыз ғарыш (physics.js: rocketStep).
// Биіктік шкаласы автоматты түрде сығылады; уақыт 18 есе жылдамдатылған. Зымыран моделі жалпылама (нақты зымыранның көшірмесі емес).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { ROCKET_M0, rocketMass, rocketStep } from '../physics.js';

const Y = TABLE_Y, X0 = -0.1, HMAX = 0.75, SPEED = 18;
export const meta = {
  title: 'Реактивті қозғалыс: зымыранның ұшуы',
  view: { target: new THREE.Vector3(0, Y + 0.35, 0), r: 1.35, th: 0.1, ph: 1.4 },
  tip: 'Газдың шығу жылдамдығын немесе отынның үлесін өзгертіп, зымыранның соңғы жылдамдығын Циолковский формуласымен салыстыр · уақыт 18 есе жылдам',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Қайда', value: 'earth', options: [['earth', 'Жерден тік ұшу (g ескеріледі)'], ['space', 'Ғарышта (тартылыссыз)']] },
    { type: 'range', key: 'u', label: 'Газдың шығу жылдамдығы u', min: 1000, max: 4500, step: 250, value: 3000, unit: 'м/с', digits: 0 },
    { type: 'range', key: 'fuel', label: 'Отынның бастапқы массадағы үлесі', min: 50, max: 90, step: 5, value: 80, unit: '%', digits: 0 },
    { type: 'range', key: 'tb', label: 'Отынның жану уақыты', min: 60, max: 200, step: 10, value: 120, unit: 'с', digits: 0 },
  ], () => init());
  const S = { t: 0, h: 0, v: 0, done: false };
  const g = () => (P.mode === 'earth' ? 9.81 : 0), m = () => rocketMass(P.fuel, P.tb, S.t), mu = () => (ROCKET_M0 * P.fuel) / 100 / P.tb;
  lab.readouts([
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 0 },
    { key: 'm', label: 'Зымыранның массасы m', unit: 'т', digits: 1 },
    { key: 'v', label: 'Жылдамдығы v', unit: 'м/с', digits: 0 },
    { key: 'vc', label: 'Циолковский: u·ln(m₀/m) − g·t_ж', unit: 'м/с', digits: 0 },
    { key: 'F', label: 'Тарту күші F = u·μ', unit: 'МН', digits: 2 },
    { key: 'W', label: 'Бастапқы салмақ m₀g', unit: 'МН', digits: 2 },
    { key: 'h', label: 'Биіктік (жол)', unit: 'км', digits: 1 },
  ], () => ({ t: S.t, m: m(), v: S.v, vc: P.u * Math.log(ROCKET_M0 / m()) - g() * Math.min(S.t, P.tb), F: S.t < P.tb ? (P.u * mu() * 1000) / 1e6 : 0, W: (ROCKET_M0 * 1000 * g()) / 1e6, h: S.h / 1000 }));
  lab.charts();
  const chV = lab.chart({ title: 'Жылдамдық v(t)', x: { label: 't, с', min: 0, minSpan: 60 }, y: { label: 'v, м/с', minSpan: 1000 }, series: [{ name: 'есептеу (Ньютонның II заңы)', color: '#d2382b', width: 2.5 }, { name: 'Циолковский формуласы', color: '#1b2329', width: 1.5, dash: [5, 4] }] });
  const chM = lab.chart({ title: 'Масса m(t) және биіктік h(t)', x: { label: 't, с', min: 0, minSpan: 60 }, y: { label: 'm, т; h, км', min: 0, minSpan: 100 }, series: [{ name: 'm, т', color: '#1f5fd1', width: 2 }, { name: 'h, км', color: '#2b8a3e', width: 2 }] });
  lab.note('Зымыран жанған газды үлкен жылдамдықпен (u) артқа лақтырады. Импульстің сақталу заңы бойынша газ артқа импульс алса, зымыран алға тең импульс алады — бұл реактивті тарту күші F = uμ, мұндағы μ — секундына жанатын отын массасы. Зымыранның массасы азайған сайын сол күш үлкенірек үдеу береді. Тартылыссыз кеңістікте соңғы жылдамдық Циолковский формуласымен анықталады: v = u ln(m₀/m). Жерден тік ұшқанда тартылыс шығыны қосылады: v = u ln(m₀/m) − gt (модельде g биіктікке тәуелсіз, ауа кедергісі ескерілмейді, сондықтан жоғарғы биіктік шын мәнінен өзгеше). Ұшу үшін тарту күші бастапқы салмақтан үлкен болуы тиіс. Бір сатылы зымыран бірінші ғарыштық жылдамдыққа (7,9 км/с) жете алмайды — сондықтан көпсатылы зымырандар қолданылады.');

  // ---------- аспан фоны, ұшыру алаңы, биіктік шкаласы ----------
  const sky = lab.MAT.drawTexture(256, 1024, (c, w, h) => { const gr = c.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#8cc8f0'); gr.addColorStop(0.35, '#3a78c0'); gr.addColorStop(0.7, '#0d1f45'); gr.addColorStop(1, '#02040a'); c.fillStyle = gr; c.fillRect(0, 0, w, h); let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 160; i++) { const y = r() * h * 0.45; c.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; c.fillRect(r() * w, y, 1.5, 1.5); } });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: sky.tex })); back.position.set(0, Y + 0.45, -0.3); lab.add(back);
  const ground = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.5), new THREE.MeshStandardMaterial({ color: 0xc9b98f, roughness: 0.95 })); ground.position.set(0, Y + 0.01, -0.05); lab.add(ground);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.12), lab.MAT.painted(0x6b7780, 0.5)); pad.position.set(X0, Y + 0.03, 0); lab.add(pad);
  const tower = new THREE.Group(); tower.position.set(X0 - 0.06, Y + 0.04, 0); lab.add(tower);
  for (const [x, z] of [[-0.01, -0.01], [0.01, -0.01], [-0.01, 0.01], [0.01, 0.01]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.2, 6), lab.MAT.painted(0xd2382b, 0.5)); l.position.set(x, 0.1, z); tower.add(l); }
  for (let k = 0; k < 8; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.002, 0.022), lab.MAT.painted(0xd2382b, 0.5)); b.position.y = 0.02 + k * 0.025; tower.add(b); }
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.015, HMAX, 0.01), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.8 })); pole.position.set(0.22, Y + 0.04 + HMAX / 2, -0.15); lab.add(pole);
  const ticks = Array.from({ length: 6 }, () => lab.tag(new THREE.Object3D(), '', new THREE.Vector3()));
  // ---------- зымыран ----------
  const rk = new THREE.Group(); lab.add(rk);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 24), lab.MAT.painted(0xf2f2f2, 0.35)); body.position.y = 0.075; rk.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.04, 24), lab.MAT.painted(0xd2382b, 0.35)); nose.position.y = 0.155; rk.add(nose);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0122, 0.0122, 0.01, 24), lab.MAT.painted(0x1f5fd1, 0.35)); band.position.y = 0.11; rk.add(band);
  for (let k = 0; k < 4; k++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.03, 0.018), lab.MAT.painted(0x3a4249, 0.4)); const a = (k * Math.PI) / 2; fin.position.set(Math.cos(a) * 0.016, 0.028, Math.sin(a) * 0.016); fin.rotation.y = -a; rk.add(fin); }
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.011, 0.015, 20), lab.MAT.metal('steel')); nozzle.position.y = 0.008; rk.add(nozzle);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.06, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.85, depthWrite: false })); flame.rotation.x = Math.PI; flame.position.y = -0.03; rk.add(flame);
  const core = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.035, 16), new THREE.MeshBasicMaterial({ color: 0xfff6d0 })); core.rotation.x = Math.PI; core.position.y = -0.016; rk.add(core);
  const fuelBar = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xe0761b, transparent: true, opacity: 0.35, depthWrite: false })); rk.add(fuelBar);
  const rT = lab.tag(rk, '', new THREE.Vector3(0.05, 0.12, 0));
  // түтін/газ бөлшектері
  const NSm = 160, sm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe8e8e8, transparent: true, opacity: 0.55, depthWrite: false }), NSm); sm.frustumCulled = false; lab.add(sm);
  const SM = Array.from({ length: NSm }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 9 })); let sh = 0;
  let K = 1, hv = [], hvc = [], hm = [], hh = [], acc = 0;
  function init() {
    Object.assign(S, { t: 0, h: 0, v: 0, done: false }); hv = []; hvc = []; hm = []; hh = [];
    // биіктік масштабы: шамамен ең үлкен биіктікті бағалау (жану аяқталғанға дейінгі + инерциямен)
    const sim = { t: 0, h: 0, v: 0 }; let hmax = 0; for (let i = 0; i < 4000 && sim.t < P.tb + 400; i++) { rocketStep(sim, P.u, P.fuel, P.tb, g(), 0.25); hmax = Math.max(hmax, sim.h); if (P.mode === 'earth' && sim.t > P.tb && sim.v < 0) break; }
    S.T = P.mode === 'earth' ? Math.min(sim.t, P.tb + 400) : P.tb + 60; K = (HMAX - 0.2) / Math.max(1000, hmax);
    const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((s) => (hmax / 1000) / s <= 5) || 10000;
    ticks.forEach((tk, i) => { const km = i * step, y = Y + 0.04 + km * 1000 * K; tk.hidden = y > Y + 0.04 + HMAX; tk.offset.set(0.26, y, -0.15); tk.set(`${km} км`); });
    ch(); lab.play();
  }
  function ch() { const a = []; for (let t = 0; t <= S.T; t += S.T / 200) { const mm = rocketMass(P.fuel, P.tb, t); a.push([t, P.u * Math.log(ROCKET_M0 / mm) - g() * Math.min(t, P.tb) - g() * Math.max(0, t - P.tb)]); } chV.set(1, P.mode === 'earth' && P.u * ((ROCKET_M0 * P.fuel) / 100 / P.tb) < ROCKET_M0 * g() ? [] : a); chV.set(0, []); chM.set(0, []); chM.set(1, []); }
  lab.onStep((dt) => {
    if (S.done) init();
    const n = 10, h = (dt * SPEED) / n; let st;
    for (let i = 0; i < n; i++) st = rocketStep(S, P.u, P.fuel, P.tb, g(), h);
    const burning = S.t < P.tb && (S.v > 0 || P.mode === 'space' || st.a > -g() + 1e-6);
    const y = Y + 0.04 + S.h * K; rk.position.set(X0, Math.min(y, Y + 0.04 + HMAX), 0);
    flame.visible = core.visible = S.t < P.tb; flame.scale.set(1, 0.8 + 0.4 * Math.random(), 1);
    const frac = Math.max(0, (m() - ROCKET_M0 * (1 - P.fuel / 100)) / ROCKET_M0) / (P.fuel / 100); fuelBar.scale.y = Math.max(0.001, 0.1 * frac); fuelBar.position.y = 0.025 + 0.05 * frac;
    rT.set(`v = ${fmt(S.v, 0)} м/с · h = ${fmt(S.h / 1000, 1)} км`);
    if (S.t < P.tb) for (let k = 0; k < 3; k++) { const q = SM[sh]; sh = (sh + 1) % NSm; q.life = 0; q.p.set(X0 + (Math.random() - 0.5) * 0.01, rk.position.y - 0.02, (Math.random() - 0.5) * 0.01); q.v.set((Math.random() - 0.5) * 0.06, -0.15 - Math.random() * 0.1, (Math.random() - 0.5) * 0.06); }
    const dm = new THREE.Object3D(); SM.forEach((q, i) => { q.life += dt; if (q.p.y < Y + 0.045) { q.v.y = 0; q.v.x *= 1.02; q.v.z *= 1.02; } q.p.addScaledVector(q.v, dt); dm.position.copy(q.p); dm.scale.setScalar(q.life < 2.5 ? 1 + q.life * 2 : 1e-5); dm.updateMatrix(); sm.setMatrixAt(i, dm.matrix); }); sm.instanceMatrix.needsUpdate = true;
    acc += dt; if (acc > 0.05) { acc = 0; hv.push([S.t, S.v]); hm.push([S.t, m()]); hh.push([S.t, S.h / 1000]); chV.set(0, hv); chM.set(0, hm); chM.set(1, hh); }
    if (S.t >= S.T || (P.mode === 'earth' && S.t > P.tb && S.h <= 0)) { S.done = true; lab.pause(); }
  });
  lab.view('Зымыранның соңынан', { target: () => rk.position.clone().add(new THREE.Vector3(0, 0.08, 0)), r: 0.45, th: 0.25, ph: 1.4 });
  init();
}
