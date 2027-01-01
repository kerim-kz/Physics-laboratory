// Жылу балансы: калориметрдегі суға қыздырылған дене (не ыстық су) салынады. Соңғы температура
// c₁m₁(θ − t₁) + c₂m₂(θ − t₂) = 0. Температуралар Ньютонның суыну заңымен теңеседі: қуат = kA(T_д − T_с),
// k ≈ 600 Вт/(м²·К) (араластырылатын су), A — дененің беті. Калориметрдің өз жылу сыйымдылығы ескерілмейді.
import { THREE, TABLE_Y } from '../engine.js';
import * as I from '../instruments.js';
import { rk4, mixTemp, calorimeter } from '../physics.js';

export const meta = {
  title: 'Жылу балансы: араластыру',
  view: { target: new THREE.Vector3(0.08, TABLE_Y + 0.17, 0.05), r: 1.2, th: 0.1, ph: 1.12 },
  tip: '«Бастау» — дене (не ыстық су) калориметрге салынады · «Уақыт» жылдамдығын 10× не 60× қылып, теңесуді тез көр',
};
// [атауы, c Дж/(кг·К), ρ кг/м³, материал]
const MATS = { water: ['Су', 4200, 1000, 'water'], al: ['Алюминий', 920, 2700, 'aluminum'], fe: ['Темір', 460, 7800, 'iron'], cu: ['Мыс', 400, 8900, 'copper'], pb: ['Қорғасын', 140, 11300, 'lead'] };
const CX = -0.05, Z = 0.05, RI = 0.08, HC = 0.24, H_CONV = 600, K_LOSS = 0.3, ROOM = 20;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'm1', label: 'Калориметрдегі су m₁', min: 0.1, max: 2, step: 0.1, value: 0.5, unit: 'кг', digits: 1 },
    { type: 'range', key: 't1', label: 'Судың температурасы t₁', min: 0, max: 100, step: 1, value: 20, unit: '°C', digits: 0 },
    { type: 'select', key: 'mat', label: 'Салынатын дене', value: 'al', options: Object.entries(MATS).map(([k, v]) => [k, `${v[0]} (c = ${v[1]})`]) },
    { type: 'range', key: 'm2', label: 'Дененің массасы m₂', min: 0.1, max: 2, step: 0.1, value: 0.5, unit: 'кг', digits: 1 },
    { type: 'range', key: 't2', label: 'Дененің температурасы t₂', min: 0, max: 100, step: 1, value: 80, unit: '°C', digits: 0 },
    { type: 'select', key: 'speed', label: 'Уақыт', value: '10', options: [['1', 'Нақты уақыт (1×)'], ['10', '10 есе жылдам'], ['60', '60 есе жылдам (1 с = 1 мин)']] },
    { type: 'check', key: 'loss', label: 'Бөлмеге жылу шығыны (20 °C)', value: false },
  ], changed);
  lab.readouts([
    { key: 'a', label: 'Судың температурасы', unit: '°C', digits: 1 },
    { key: 'b', label: 'Дененің температурасы', unit: '°C', digits: 1 },
    { key: 'te', label: 'Соңғы температура (есеп)', unit: '°C', digits: 1 },
    { key: 'q1', label: 'Су алған (берген) жылу', unit: 'кДж', digits: 2 },
    { key: 'q2', label: 'Дене берген (алған) жылу', unit: 'кДж', digits: 2 },
    { key: 't', label: 'Уақыт (тәжірибеде)', unit: 'с', digits: 0 },
  ], read);
  lab.charts();
  const chT = lab.chart({ title: 'Температуралардың уақытқа тәуелділігі', x: { label: 't, с', min: 0, minSpan: 60 }, y: { label: 't, °C', min: 0, max: 100 }, series: [{ name: 'Су', color: '#1f6feb' }, { name: 'Дене', color: '#d4531a' }, { name: 'Соңғы температура (есеп)', color: '#2e9e4f', dash: [5, 4], width: 1.2 }] });
  const chQ = lab.chart({ title: 'Берілген және алынған жылу мөлшері', x: { label: 't, с', min: 0, minSpan: 60 }, y: { label: 'Q, кДж', min: 0, minSpan: 5 }, series: [{ name: '|Q| су', color: '#1f6feb' }, { name: '|Q| дене', color: '#d4531a', dash: [4, 3] }] });
  lab.note('Шығынсыз калориметрде дене берген жылу су алған жылуға тең (Q₁ = Q₂). Бөлмеге жылу шығынын қоссаң, екі сызық біртіндеп алшақтайды.');

  // ---------- калориметр ----------
  const lathe = (pts, mat) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64), mat);
  const outer = lathe([[0.0001, 0], [RI + 0.022, 0], [RI + 0.022, HC + 0.01], [RI + 0.018, HC + 0.01], [RI + 0.018, 0.006], [0.0001, 0.006]], lab.MAT.painted(0xd9d6cc, 0.45));
  outer.material.side = THREE.DoubleSide; outer.position.set(CX, TABLE_Y, Z); lab.add(outer);
  const inner = lathe([[0.0001, 0.012], [RI + 0.001, 0.012], [RI + 0.001, HC + 0.012], [RI + 0.004, HC + 0.014], [RI, HC + 0.014], [RI, 0.014], [0.0001, 0.014]], lab.MAT.metal('aluminum'));
  inner.material.side = THREE.DoubleSide; inner.position.set(CX, TABLE_Y, Z); lab.add(inner);
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.006, 32), new THREE.MeshStandardMaterial({ color: 0xb88a5a, roughness: 0.95 })); cork.position.set(CX, TABLE_Y + 0.009, Z); lab.add(cork);
  const bottomY = TABLE_Y + 0.014, A = Math.PI * RI * RI;
  const water = new THREE.Mesh(new THREE.CylinderGeometry(RI - 0.0005, RI - 0.0005, 1, 64), lab.MAT.liquid(lab.quality)); water.userData.shadow = false; water.renderOrder = 1; lab.add(water);
  // денені ілетін штатив (калориметрдің артында, лапкасы алға қарайды)
  const st = I.stand({ height: 0.6, armLen: 0.2 }); st.group.rotation.y = -Math.PI / 2; st.group.position.set(CX, TABLE_Y, Z - (st.rodX + st.armLen + 0.01)); st.setClamp(0.52); lab.add(st.group);
  const thread = I.string(1); lab.add(thread.mesh);
  // дене (цилиндр, h = 2r) не ыстық су құйылған стақан
  const bodyM = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48)); lab.add(bodyM);
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.005, 0.0012, 8, 16), lab.MAT.metal('steel')); lab.add(eye);
  const bk = I.beaker(lab.quality, { r: 0.07, h: 0.2, vmax: 2000, step: 100, big: 500, midStep: 500 }); lab.add(bk.group);
  let rb = 0.03, hb = 0.036;
  // сынап термометр (судың ішінде)
  const th = new THREE.Group();
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.32, 16), lab.MAT.glass('low')); tube.position.y = 0.16; tube.userData.shadow = false; th.add(tube);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 16, 12), new THREE.MeshStandardMaterial({ color: 0xc0202a, roughness: 0.3 })); th.add(bulb);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 1, 8), new THREE.MeshStandardMaterial({ color: 0xc0202a, roughness: 0.3 })); col.geometry.translate(0, 0.5, 0); th.add(col);
  const TS0 = 0.06, TSL = 0.22; // шкаланың 0 °C және 100 °C белгілері арасы
  const scaleT = lab.MAT.drawTexture(128, 1024, (c, w, h) => {
    c.fillStyle = '#f7f4ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1a14'; c.strokeStyle = '#1b1a14'; c.textBaseline = 'middle';
    const y = (t) => h - ((TS0 - 0.02 + (t / 100) * TSL) / 0.3) * h;
    for (let t = 0; t <= 100; t++) { const big = t % 10 === 0; c.lineWidth = big ? 3 : 1.4; c.beginPath(); c.moveTo(0, y(t)); c.lineTo(big ? 50 : t % 5 ? 20 : 34, y(t)); c.stroke(); if (big) { c.font = '600 30px "IBM Plex Mono", monospace'; c.fillText(String(t), 56, y(t)); } }
  });
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.014, 0.3), new THREE.MeshStandardMaterial({ map: scaleT.tex, roughness: 0.6 })); sp.position.set(0, 0.17, -0.005); th.add(sp);
  th.position.set(CX + 0.055, bottomY + 0.01, Z - 0.03); th.rotation.z = -0.08; lab.add(th);
  // араластырғыш
  const stir = new THREE.Group();
  const sr = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.3, 8), lab.MAT.metal('steel')); sr.position.set(-(RI - 0.006), 0.15, 0); stir.add(sr);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(RI - 0.006, 0.0015, 8, 48), lab.MAT.metal('steel')); ring.rotation.x = Math.PI / 2; stir.add(ring);
  stir.position.set(CX, bottomY + 0.01, Z); lab.add(stir);
  // екі арналы сандық термометр (термопаралар)
  const dt2 = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.1), lab.MAT.painted(0xd9d6cc, 0.5)); box.position.y = 0.035; dt2.add(box);
  const disp = lab.MAT.drawTexture(512, 200, (c, w, h, a = 20, b = 80) => {
    c.fillStyle = '#0c1410'; c.fillRect(0, 0, w, h);
    c.font = '700 70px "IBM Plex Mono", monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.shadowBlur = 8;
    c.fillStyle = '#5ab0ff'; c.shadowColor = '#2d8cff'; c.fillText(a.toFixed(1), w - 90, h * 0.28);
    c.fillStyle = '#ff7a4a'; c.shadowColor = '#ff3b1f'; c.fillText(b.toFixed(1), w - 90, h * 0.74);
    c.shadowBlur = 0; c.font = '600 34px "IBM Plex Sans", sans-serif'; c.fillStyle = '#e8ecef'; c.textAlign = 'left';
    c.fillText('су', 14, h * 0.28); c.fillText('дене', 14, h * 0.74); c.fillText('°C', w - 80, h * 0.28); c.fillText('°C', w - 80, h * 0.74);
  });
  const dm = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.05), new THREE.MeshBasicMaterial({ map: disp.tex })); dm.position.set(0, 0.038, 0.0505); dt2.add(dm);
  dt2.position.set(0.3, TABLE_Y, 0.12); dt2.rotation.y = -0.35; lab.add(dt2);
  // термопаралар: сым калориметр ернеуіне дейін, одан ары жіңішке зонд (су) не қысқа сым (дене)
  const probeW = [I.wire({ color: 0x1f5fb0, slack: 1.12, radius: 0.0012 }), I.wire({ color: 0xd4531a, slack: 1.12, radius: 0.0012 }), I.wire({ color: 0xd4531a, slack: 1.05, radius: 0.001 })];
  probeW.forEach((w) => lab.add(w.group));
  const RIM = (dz) => new THREE.Vector3(CX + RI + 0.012, TABLE_Y + HC + 0.016, Z + dz);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, HC * 0.75, 8), lab.MAT.metal('steel'));
  rod.position.set(CX + RI - 0.006, TABLE_Y + HC + 0.016 - HC * 0.375, Z + 0.035); lab.add(rod);
  const rodTop = new THREE.Vector3(CX + RI - 0.006, TABLE_Y + HC + 0.016, Z + 0.035);

  // ---------- физика ----------
  const S = { a: 20, b: 80, t: 0, phase: 'ready', u: 0, f: 0 };
  const C1 = () => 4200 * P.m1, C2 = () => MATS[P.mat][1] * P.m2;
  const isW = () => P.mat === 'water';
  let F = null;
  function setup() {
    const V = P.m2 / MATS[P.mat][2];
    rb = Math.cbrt(V / (2 * Math.PI)); hb = 2 * rb;
    const k = H_CONV * (2 * Math.PI * rb * rb + 2 * Math.PI * rb * hb);
    F = calorimeter({ C1: C1(), C2: C2(), k, k0: P.loss ? K_LOSS : 0, Troom: ROOM });
    bodyM.visible = eye.visible = thread.mesh.visible = !isW(); bk.group.visible = isW();
    if (!isW()) { const k2 = MATS[P.mat][3]; bodyM.material = lab.MAT.metal(k2); bodyM.scale.set(rb, hb, rb); }
  }
  function restart() { S.a = P.t1; S.b = P.t2; S.t = 0; S.phase = 'ready'; S.u = 0; S.f = 0; chT.set(0, []); chT.set(1, []); chQ.set(0, []); chQ.set(1, []); setup(); theory(); }
  lab.onStep((dt) => {
    if (S.phase === 'done') restart();
    if (S.phase === 'ready') S.phase = 'lower';
    if (S.phase === 'lower') { S.u = Math.min(1, S.u + dt / 1.5); if (S.u >= 1) S.phase = 'mix'; return; }
    const sp = +P.speed, T = dt * sp, n = Math.max(1, Math.ceil(T / 0.05)), h = T / n;
    if (isW()) {
      // ыстық су бірден араласады: құйылған үлес бойынша температура
      if (S.f < 1) { const f0 = S.f; S.f = Math.min(1, S.f + dt / 2); const dC = (S.f - f0) * C2(); S.a = mixTemp(C1() + f0 * C2(), S.a, dC, P.t2); }
      if (P.loss) for (let i = 0; i < n; i++) S.a += (-K_LOSS * (S.a - ROOM) * h) / (C1() + S.f * C2());
      if (S.f >= 1) S.b = S.a;
    } else for (let i = 0; i < n; i++) [S.a, S.b] = rk4(F, 0, [S.a, S.b], h);
    S.t += T;
    chT.push(0, S.t, S.a); chT.push(1, S.t, S.b);
    const q = read(); chQ.push(0, S.t, Math.abs(q.q1)); chQ.push(1, S.t, Math.abs(q.q2));
    if ((S.t > 900) || (!P.loss && Math.abs(S.a - S.b) < 0.02 && (!isW() || S.f >= 1))) { S.phase = 'done'; lab.pause(); }
  });
  // дененің астыңғы нүктесі: u = 0 — калориметрдің үстінде, u = 1 — түбінде
  const lowY = (u) => { const top = TABLE_Y + HC + 0.06; return top + (bottomY + 0.004 - top) * u; };
  function level() {
    // су деңгейі (калориметр түбінен): батырылған дене көлемі қосылады
    const Vw = isW() ? P.m1 / 1000 + S.f * (P.m2 / 1000) : P.m1 / 1000;
    if (isW()) return Vw / A;
    const y = lowY(S.u) - bottomY, a = Math.PI * rb * rb;
    let L = Vw / A; if (L <= y) return L;
    L = (Vw - a * y) / (A - a); if (L - y <= hb) return L;
    return (Vw + a * hb) / A;
  }
  const hook = () => st.hook.getWorldPosition(new THREE.Vector3());
  function draw() {
    const L = level();
    water.scale.y = Math.max(0.001, L); water.position.set(CX, bottomY + L / 2, Z);
    if (!isW()) {
      const yb = lowY(S.u), hk = hook();
      bodyM.position.set(CX, yb + hb / 2, Z); eye.position.set(CX, yb + hb + 0.005, Z); eye.rotation.y = Math.PI / 2;
      thread.mesh.position.copy(hk); thread.set(Math.max(0.01, hk.y - (yb + hb + 0.009)));
    } else {
      // стақан үстелден калориметрдің жанына көтеріліп, еңкейтіледі (ернеуі калориметрдің үстінде)
      const u = Math.min(1, S.u);
      bk.group.position.set(CX + RI + 0.2 - 0.09 * u, TABLE_Y + (HC + 0.04) * u, Z);
      bk.group.rotation.z = u * (0.5 + 0.75 * S.f);
      bk.setLevel(Math.max(0, ((1 - S.f) * P.m2) / 1000 / bk.A));
    }
    // термометр бағаны
    col.scale.y = Math.max(0.001, TS0 - 0.02 + (Math.max(0, Math.min(100, S.a)) / 100) * TSL);
    stir.position.y = bottomY + 0.01 + (S.phase === 'mix' ? 0.03 * (0.5 + 0.5 * Math.sin(performance.now() / 250)) : 0);
    disp.redraw(S.a, isW() && S.f >= 1 ? S.a : S.b);
    const d = dt2.localToWorld(new THREE.Vector3(-0.05, 0.07, -0.04)), d2 = dt2.localToWorld(new THREE.Vector3(-0.02, 0.07, -0.04));
    probeW[0].set(d, rodTop, TABLE_Y);
    probeW[1].group.visible = probeW[2].group.visible = !isW();
    if (!isW()) { probeW[1].set(d2, RIM(-0.01), TABLE_Y); probeW[2].set(RIM(-0.01), new THREE.Vector3(CX + rb * 0.5, lowY(S.u) + hb, Z), TABLE_Y); }
  }
  lab.onFrame(draw);
  function theory() { const te = mixTemp(C1(), P.t1, C2(), P.t2); chT.set(2, [[0, te], [Math.max(60, S.t + 60), te]]); }
  function changed(key) { if (key === 'speed') return; lab.pause(); restart(); }
  function read() {
    const te = mixTemp(C1(), P.t1, C2(), P.t2);
    const b = isW() ? (S.f >= 1 ? S.a : P.t2) : S.b;
    return { a: S.a, b, te, q1: (C1() * (S.a - P.t1)) / 1000, q2: isW() ? (C2() * S.f * (P.t2 - S.a)) / 1000 : (C2() * (P.t2 - S.b)) / 1000, t: S.t };
  }
  lab.onReset(() => restart());
  lab.view('Термометр', { target: () => th.position.clone().add(new THREE.Vector3(0.01, 0.15, 0)), r: 0.28, th: 0, ph: 1.5 });
  lab.view('Сандық термометр', { target: () => dt2.position.clone().add(new THREE.Vector3(0, 0.04, 0)), r: 0.3, th: -0.35, ph: 1.3 });
  lab.view('Калориметр ішінде', { target: new THREE.Vector3(CX, bottomY + 0.08, Z), r: 0.45, th: 0, ph: 0.5 });
  restart(); draw();
}
