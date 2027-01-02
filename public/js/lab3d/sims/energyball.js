// Кинетикалық және потенциалдық энергия: шар тік жоғары лақтырылады немесе биіктіктен құлайды. Eк, Eп және толық энергия E бағаналарымен.
// Ауа кедергісі қосылса (F = 0,05·v² Н — 2D нұсқадағы шартты коэффициент), E кемиді — жылуға айналады. Макет 1 : 40 (мұнара 17 м).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { ballFlight1D } from '../physics.js';

export const meta = {
  title: 'Кинетикалық және потенциалдық энергия: лақтырылған шар',
  view: { target: new THREE.Vector3(0.08, TABLE_Y + 0.24, 0), r: 1.2, th: 0, ph: 1.4 },
  tip: 'Шар көтерілгенде кинетикалық энергия потенциалдық энергияға айналады, құлағанда — керісінше · ауа кедергісін қосып көр',
};
const Y = TABLE_Y + 0.02, G = 9.8, K = 1 / 40, HM = 17, BX = 0.22, BH = 0.42;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Тәжірибе', value: 'up', options: [['up', 'Тік жоғары лақтыру'], ['drop', 'Биіктіктен құлату']] },
    { type: 'range', key: 'm', label: 'Шардың массасы m', min: 0.1, max: 2, step: 0.1, value: 0.5, unit: 'кг', digits: 1 },
    { type: 'range', key: 'v0', label: 'Бастапқы жылдамдық v₀', min: 4, max: 18, step: 1, value: 14, unit: 'м/с', digits: 0, when: (p) => p.mode === 'up' },
    { type: 'range', key: 'h0', label: 'Бастапқы биіктік h₀', min: 2, max: 15, step: 1, value: 10, unit: 'м', digits: 0, when: (p) => p.mode === 'drop' },
    { type: 'check', key: 'air', label: 'Ауа кедергісі', value: false },
  ], () => { lab.pause(); init(); });
  const S = { t: 0, h: 0, v: 0, E0: 0, done: false };
  lab.readouts([
    { key: 'h', label: 'Биіктік h', unit: 'м', digits: 2 },
    { key: 'v', label: 'Жылдамдық v', unit: 'м/с', digits: 2 },
    { key: 'Ek', label: 'Eₖ = mv²/2', unit: 'Дж', digits: 1 },
    { key: 'Ep', label: 'Eₚ = mgh', unit: 'Дж', digits: 1 },
    { key: 'E', label: 'E = Eₖ + Eₚ', unit: 'Дж', digits: 1 },
  ], () => { const Ek = 0.5 * P.m * S.v * S.v, Ep = P.m * G * S.h; return { h: S.h, v: Math.abs(S.v), Ek, Ep, E: Ek + Ep }; });
  lab.charts();
  const ch = lab.chart({ title: 'Энергиялар биіктікке тәуелді', x: { label: 'h, м', min: 0, max: HM }, y: { label: 'E, Дж', min: 0, minSpan: 10 }, series: [{ name: 'Eₖ', color: '#e05a2a', width: 2 }, { name: 'Eₚ', color: '#1f5fd1', width: 2 }, { name: 'E', color: '#1d7a45', width: 2, dash: [6, 4] }] });
  lab.note('Ауа кедергісі болмаса, механикалық энергия сақталады: mv₀²/2 = mgh_max, сондықтан h_max = v₀²/(2g) — массаға тәуелсіз. Шар көтерілгенде Eₖ кемиді, Eₚ артады; ең жоғарғы нүктеде v = 0, барлық энергия потенциалдық. Ауа кедергісі механикалық энергияның бір бөлігін ішкі энергияға (жылуға) айналдырады: E кемиді, шар төменірек көтеріледі.');

  // ---------- мұнара / шкала ----------
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.2), lab.MAT.painted(0x6e9a4a, 0.95)); base.position.set(-0.05, TABLE_Y + 0.01, 0); lab.add(base);
  const poleT = lab.MAT.drawTexture(64, 1024, (c, w, h) => { c.fillStyle = '#f4efe2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c1a12'; c.font = '600 22px ui-monospace, monospace'; for (let m = 0; m <= HM; m++) { const y = h - (m / HM) * (h - 8) - 4; c.fillRect(0, y - 1, m % 5 ? 14 : 26, 2); if (m % 5 === 0) c.fillText(String(m), 30, y + 8); } });
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.03, HM * K, 0.006), [0, 0, 0, 0, 1, 0].map((f) => (f ? new THREE.MeshStandardMaterial({ map: poleT.tex }) : lab.MAT.painted(0xd9c27e, 0.6)))); pole.position.set(-0.16, Y + (HM * K) / 2, 0); lab.add(pole);
  lab.tag(pole, 'h, м', new THREE.Vector3(0, (HM * K) / 2 + 0.02, 0));
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.008, 0.08), lab.MAT.wood({ tone: [170, 120, 70] })); lab.add(shelf);
  const shPost = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 10), lab.MAT.metal('chrome')); lab.add(shPost);
  // шар
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), lab.MAT.painted(0xd2382b, 0.35)); lab.add(ball);
  const vArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 0.05, 0x1f5fd1, 0.012, 0.008); lab.add(vArrow);
  const vTag = lab.tag(vArrow, 'v', new THREE.Vector3(0.012, 0.02, 0));
  const trail = new THREE.InstancedMesh(new THREE.SphereGeometry(0.003, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd2382b, transparent: true, opacity: 0.35 }), 60); trail.frustumCulled = false; trail.count = 0; lab.add(trail);
  const dummy = new THREE.Object3D();
  // бағаналар
  const bars = [['Eₖ', 0xe05a2a], ['Eₚ', 0x1f5fd1], ['E', 0x1d7a45]].map(([n, c], i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.05), lab.MAT.painted(c, 0.45)); m.position.set(BX + i * 0.09, 0, 0); lab.add(m);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.055, BH, 0.055), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, depthWrite: false })); glass.position.set(BX + i * 0.09, TABLE_Y + BH / 2, 0); lab.add(glass);
    return { m, t: lab.tag(glass, n, new THREE.Vector3(0, BH / 2 + 0.02 + (i % 2) * 0.035, 0)), n };
  });
  const trailPts = []; let tAcc = 0;
  function init() {
    S.t = 0; S.h = P.mode === 'up' ? 0 : P.h0; S.v = P.mode === 'up' ? P.v0 : 0; S.E0 = 0.5 * P.m * S.v * S.v + P.m * G * S.h; S.done = false; trailPts.length = 0; ch.clear();
    const r = 0.007 + P.m * 0.004; ball.scale.setScalar(r);
    shelf.visible = shPost.visible = P.mode === 'drop'; shelf.position.set(-0.05, Y + P.h0 * K - 0.004 - r, 0); shPost.scale.y = P.h0 * K - r; shPost.position.set(-0.05, Y + (P.h0 * K - r) / 2, -0.03);
  }
  lab.onStep((dt) => {
    if (S.done) init();
    const n = 8; for (let i = 0; i < n; i++) { const r = ballFlight1D(S.h, S.v, P.air ? 0.05 / P.m : 0, dt / n, G); S.h = r.h; S.v = r.v; if (S.h <= 0) break; }
    S.t += dt;
    if (S.h <= 0) { S.h = 0; S.v = 0; S.done = true; lab.pause(); }
    const Ek = 0.5 * P.m * S.v * S.v, Ep = P.m * G * S.h; ch.push(0, S.h, Ek); ch.push(1, S.h, Ep); ch.push(2, S.h, Ek + Ep);
    tAcc += dt; if (tAcc > 0.08) { tAcc = 0; trailPts.push(S.h); if (trailPts.length > 60) trailPts.shift(); }
  });
  lab.onFrame(() => {
    const r = ball.scale.x; ball.position.set(-0.05, Y + S.h * K + r, 0);
    const sv = Math.abs(S.v); vArrow.visible = sv > 0.2; vTag.hidden = !vArrow.visible;
    if (vArrow.visible) { vArrow.position.set(-0.05 + r + 0.012, Y + S.h * K + r, 0); vArrow.setDirection(new THREE.Vector3(0, Math.sign(S.v), 0)); vArrow.setLength(Math.min(0.12, sv * 0.006), 0.012, 0.008); }
    trailPts.forEach((h, i) => { dummy.position.set(-0.05 - 0.03, Y + h * K + r, 0); dummy.updateMatrix(); trail.setMatrixAt(i, dummy.matrix); }); trail.count = trailPts.length; trail.instanceMatrix.needsUpdate = true;
    const Ek = 0.5 * P.m * S.v * S.v, Ep = P.m * G * S.h, E0 = Math.max(1e-6, S.E0);
    [Ek, Ep, Ek + Ep].forEach((v, i) => { const h = Math.max(0.0005, (v / E0) * (BH - 0.01)); bars[i].m.scale.y = h; bars[i].m.position.y = TABLE_Y + h / 2; bars[i].t.set(`${bars[i].n} ${fmt(v, 1)} Дж`); });
  });
  lab.onReset(init);
  init();
}
