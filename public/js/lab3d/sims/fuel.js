// Отынның энергиясы: жанған отын Q = qm жылу береді, оның η үлесі суға өтеді: c·m_с·Δt = η·q·m_о.
// Отын таразыдағы ыдыста тұр — таразы көрсетуі кемиді. Жану жылдамдығы 1 г/с (тәжірибе жылдамдатылған).
// Меншікті жану жылулары q — 2D нұсқадағы мәндер (оқулық кестелері).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { fuelTemp, fuelNeed } from '../physics.js';

export const meta = {
  title: 'Отынның жану жылуы',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.15, 0), r: 0.85, th: 0.25, ph: 1.25 },
  tip: 'Отынды таңдап, «Бастау» бас · судың қайнауына қанша отын жұмсалатынын бақыла',
};
const FUEL = { alcohol: ['Спирт', 27e6, 0xdfe9f2], wood: ['Құрғақ отын (ағаш)', 10e6, 0x9a6a3c], coal: ['Тас көмір (Екібастұз)', 22e6, 0x2b2b2b], gas: ['Табиғи газ', 44e6, 0x9fb6c8], petrol: ['Бензин', 46e6, 0xe8d27a] };
const RATE = 1e-3, M0 = 0.2, Y = TABLE_Y, C_W = 4200;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'f', label: 'Отын', value: 'gas', options: Object.keys(FUEL).map((k) => [k, `${FUEL[k][0]} (q = ${fmt(FUEL[k][1] / 1e6, 0)} МДж/кг)`]) },
    { type: 'range', key: 'mw', label: 'Судың массасы', min: 0.5, max: 3, step: 0.5, value: 1.5, unit: 'кг', digits: 1 },
    { type: 'range', key: 'eta', label: 'Пештің ПӘК-і η', min: 20, max: 80, step: 5, value: 40, unit: '%', digits: 0 },
  ], () => { lab.pause(); init(); });
  const S = { mf: 0, T: 20, t: 0, done: false };
  lab.readouts([
    { key: 'mf', label: 'Жанған отын m', unit: 'г', digits: 1 },
    { key: 'Qf', label: 'Отынның берген жылуы Q = qm', unit: 'кДж', digits: 0 },
    { key: 'Qw', label: 'Суға берілген жылу cmΔt', unit: 'кДж', digits: 0 },
    { key: 't', label: 'Су температурасы', unit: '°C', digits: 1 },
    { key: 'need', label: 'Қайнатуға керек отын (20 → 100 °C)', unit: 'г', digits: 1 },
  ], () => { const q = FUEL[P.f][1]; return { mf: S.mf * 1000, Qf: (q * S.mf) / 1000, Qw: (C_W * P.mw * (S.T - 20)) / 1000, t: S.T, need: fuelNeed(q, P.eta / 100, P.mw) * 1000 }; });
  lab.charts();
  const ch = lab.chart({ title: 'Су температурасының жанған отын массасына тәуелділігі', x: { label: 'm отын, г', min: 0, minSpan: 10 }, y: { label: 't, °C', min: 0, max: 105 }, series: [{ name: 'өлшенген', color: '#d2382b', width: 2 }, { name: 'теория t = 20 + ηqm/(c·m_с)', color: '#8a94a0', dash: [5, 4], width: 1.2 }] });
  lab.note('Отынның меншікті жану жылуы q — 1 кг отын толық жанғанда бөлінетін жылу. Газ бен бензиннің q-і ағаштан 4–5 есе үлкен, сондықтан суды қайнатуға әлдеқайда аз масса жетеді. Бөлінген жылудың бәрі суға өтпейді: бір бөлігі ауаға, ыдысқа, түтінге кетеді — мұны пештің ПӘК-і η = Q_пайдалы / Q_толық ескереді.');

  // ---------- қондырғы ----------
  const scale = new THREE.Group(); scale.position.set(-0.02, Y, 0.02); lab.add(scale);
  const sb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.14), lab.MAT.plastic(0x2c3136, 0.5)); sb.position.y = 0.0125; scale.add(sb);
  const disp = lab.MAT.drawTexture(256, 64, (c, w, h, v = 200) => { c.fillStyle = '#1a2a1e'; c.fillRect(0, 0, w, h); c.fillStyle = '#8dff9a'; c.font = '600 40px monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(`${fmt(v, 1)} г`, w - 12, h / 2 + 2); });
  const dsp = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.0175), new THREE.MeshBasicMaterial({ map: disp.tex })); dsp.position.set(0, 0.0125, 0.0705); scale.add(dsp);
  lab.tag(sb, 'Таразы (отынның массасы)', new THREE.Vector3(0, -0.02, 0.09));
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.025, 32, 1, true), lab.MAT.metal('iron')); dish.position.y = 0.038; scale.add(dish);
  const dishB = new THREE.Mesh(new THREE.CircleGeometry(0.04, 32), lab.MAT.metal('iron')); dishB.rotation.x = -Math.PI / 2; dishB.position.y = 0.026; scale.add(dishB);
  const fuelM = new THREE.MeshStandardMaterial({ color: 0x9fb6c8, roughness: 0.8 }); const fuelBody = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 32), fuelM); scale.add(fuelBody);
  const fuelTag = lab.tag(dish, '', new THREE.Vector3(-0.09, 0.02, 0));
  // жалын
  const flames = []; for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.08, 14, 1, true), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffb347 : 0xff7a1a, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); const a = (i / 7) * Math.PI * 2; m.position.set(Math.cos(a) * 0.022 * (i ? 1 : 0), 0, Math.sin(a) * 0.022 * (i ? 1 : 0)); m.userData.shadow = false; scale.add(m); flames.push(m); }
  const fireLight = new THREE.PointLight(0xff9a40, 0, 0.6, 2); fireLight.position.set(0, 0.12, 0); scale.add(fireLight);
  // үшаяқ + кастрөл
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.004, 8, 40), lab.MAT.metal('iron')); ring.rotation.x = Math.PI / 2; ring.position.set(-0.02, Y + 0.17, 0.02); lab.add(ring);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5, leg = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.175, 8), lab.MAT.metal('iron')); leg.position.set(-0.02 + Math.cos(a) * 0.082, Y + 0.0875, 0.02 + Math.sin(a) * 0.082); leg.rotation.set(Math.sin(a) * 0.05, 0, -Math.cos(a) * 0.05); lab.add(leg); }
  const POT_R = 0.1, POT_H = 0.12, potY = Y + 0.174;
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(POT_R, POT_R * 0.95, POT_H, 40, 1, true), lab.MAT.painted(0xdfe7ee, 0.35)); pot.position.set(-0.02, potY + POT_H / 2, 0.02); pot.material = pot.material.clone(); pot.material.side = THREE.DoubleSide; lab.add(pot);
  const potB = new THREE.Mesh(new THREE.CircleGeometry(POT_R * 0.95, 40), lab.MAT.painted(0xdfe7ee, 0.35)); potB.rotation.x = -Math.PI / 2; potB.position.set(-0.02, potY + 0.001, 0.02); lab.add(potB);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(POT_R * 0.97, POT_R * 0.93, 1, 40), new THREE.MeshPhysicalMaterial({ color: 0x8fc4dc, transparent: true, opacity: 0.75, roughness: 0.05 })); lab.add(water);
  lab.tag(pot, 'Кастрөлдегі су', new THREE.Vector3(0.13, 0.02, 0));
  // термометр
  const th = new THREE.Group(); th.position.set(0.02, potY + 0.02, 0.04); th.rotation.z = -0.2; lab.add(th);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.22, 10), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })); tube.position.y = 0.11; th.add(tube);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 12, 10), new THREE.MeshStandardMaterial({ color: 0xd2382b })); th.add(bulb);
  const colm = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0014, 1, 8), new THREE.MeshStandardMaterial({ color: 0xd2382b })); th.add(colm);
  const tTag = lab.tag(tube, '', new THREE.Vector3(0.03, 0.11, 0));
  // бу
  const steamM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, depthWrite: false });
  const steam = []; for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), steamM.clone()); s.userData.shadow = false; s.userData.ph = i / 14; lab.add(s); steam.push(s); }

  let lastDisp = -1;
  function init() { S.mf = 0; S.T = 20; S.t = 0; S.done = false; ch.clear(); theory(); ch.push(0, 0, 20); }
  function theory() { const q = FUEL[P.f][1], mN = fuelNeed(q, P.eta / 100, P.mw); ch.set(1, [[0, 20], [mN * 1000, 100], [mN * 1250, 100]]); }
  lab.onStep((dt) => {
    if (S.done) init();
    S.t += dt; S.mf = Math.min(M0, S.mf + RATE * dt);
    S.T = fuelTemp(FUEL[P.f][1], S.mf, P.eta / 100, P.mw);
    ch.push(0, S.mf * 1000, S.T);
    if (S.T >= 100 || S.mf >= M0) { S.done = true; lab.pause(); }
  });
  lab.onFrame((dt, t) => {
    const fm = M0 - S.mf, hF = 0.004 + (fm / M0) * 0.016; fuelBody.scale.y = hF; fuelBody.position.y = 0.026 + hF / 2; fuelM.color.setHex(FUEL[P.f][2]);
    fuelTag.set(FUEL[P.f][0]); const dv = Math.round(fm * 10000); if (dv !== lastDisp) { lastDisp = dv; disp.redraw(dv / 10); }
    const on = lab.clock.running && !S.done, top = 0.026 + hF;
    flames.forEach((m, i) => { m.visible = on; const s = 0.8 + 0.3 * Math.sin(t * 17 + i * 2.1); m.scale.set(1, s * (P.f === 'gas' ? 0.9 : 1.2), 1); m.position.y = top + 0.04 * s * (P.f === 'gas' ? 0.9 : 1.2); });
    fireLight.intensity = on ? 1.2 + 0.3 * Math.sin(t * 23) : 0;
    const hw = (P.mw / 1000 / (Math.PI * (POT_R * 0.95) ** 2)); water.scale.set(1, hw, 1); water.position.set(-0.02, potY + 0.002 + hw / 2, 0.02);
    const f = (S.T + 10) / 120; colm.scale.y = 0.2 * f; colm.position.y = 0.1 * f; tTag.set(`${fmt(S.T, 1)} °C`);
    const boil = Math.max(0, (S.T - 80) / 20);
    steam.forEach((s) => { s.userData.ph = (s.userData.ph + dt * 0.35) % 1; const p = s.userData.ph, a = p * 9 + s.id; s.visible = boil > 0; s.position.set(-0.02 + Math.cos(a) * 0.03 * (0.5 + p), potY + POT_H + p * 0.18, 0.02 + Math.sin(a) * 0.03 * (0.5 + p)); s.scale.setScalar(0.6 + p * 1.6); s.material.opacity = 0.35 * boil * (1 - p); });
  });
  lab.onReset(init);
  lab.view('Кастрөл', { target: new THREE.Vector3(-0.02, potY + 0.05, 0.02), r: 0.4, th: 0.2, ph: 1.1 });
  init();
}
