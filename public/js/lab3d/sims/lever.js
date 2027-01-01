// Иінтірек: ағаш сызғыш-иінтірек тіректің осінде еркін айналады, бөліктері — 10 см. Жүктер ілгіштерге ілінеді.
// Айналу теңдеуі: J θ'' = g cos θ (m₂l₂ − m₁l₁) − g e sin θ Σm − c θ' (e — ось иінтірек ортасынан 1,8 см жоғары,
// сондықтан тепе-теңдікте иінтірек көлденең тұрады). Бұрылу ±11° тірекшелермен шектелген.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH, leverAccel } from '../physics.js';

export const meta = {
  title: 'Иінтіректің тепе-теңдігі',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.26, 0.05), r: 1.7, th: 0.08, ph: 1.4 },
  tip: 'Ілгішті тышқанмен иінтірек бойымен жылжыт — иіні өзгереді · жүктердің массасын оң жақтағы жүгірткілермен таңда',
};
const Z = 0.05, L = 1.24, U = 0.1, E = 0.018, MB = 0.3, LIM = 0.2, PY = TABLE_Y + 0.38;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'm1', label: 'Сол жақ жүк m₁', min: 0.1, max: 3, step: 0.1, value: 1, unit: 'кг', digits: 1 },
    { type: 'range', key: 'd1', label: 'Сол жақ иін l₁ (бөлік)', min: 1, max: 6, step: 1, value: 4, digits: 0 },
    { type: 'range', key: 'm2', label: 'Оң жақ жүк m₂', min: 0.1, max: 3, step: 0.1, value: 2, unit: 'кг', digits: 1 },
    { type: 'range', key: 'd2', label: 'Оң жақ иін l₂ (бөлік)', min: 1, max: 6, step: 1, value: 3, digits: 0 },
    { type: 'check', key: 'vec', label: 'Күш векторлары', value: true },
  ], changed);
  lab.readouts([
    { key: 'M1', label: 'M₁ = m₁g·l₁', unit: 'Н·м', digits: 3 },
    { key: 'M2', label: 'M₂ = m₂g·l₂', unit: 'Н·м', digits: 3 },
    { key: 'st', label: 'Күйі' },
    { key: 'gain', label: 'Күштен ұтыс F₁/F₂', digits: 2 },
    { key: 'th', label: 'Иінтіректің бұрылу бұрышы', unit: '°', digits: 1 },
  ], read);
  lab.charts();
  const chT = lab.chart({ title: 'Иінтіректің бұрылу бұрышы θ(t)', x: { label: 't, с', min: 0, max: 10 }, y: { label: 'θ, °', min: -12, max: 12 }, series: [{ name: 'θ (оң жағы төмен — оң)', color: '#1f6feb' }] });
  const chB = lab.chart({ title: 'Тепе-теңдік шарты: F₁/F₂ = l₂/l₁', x: { label: 'l₂ / l₁', min: 0, max: 6 }, y: { label: 'F₁ / F₂', min: 0, max: 6 }, series: [{ name: 'F₁/F₂ = l₂/l₁', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Табылған тепе-теңдіктер', color: '#d4531a', dots: true }] });
  chB.set(0, [[0, 0], [6, 6]]);
  lab.note('Иінтірек тепе-теңдікте болса, нүкте графикке түседі. Әртүрлі жүк пен иін алып, тепе-теңдік тап: барлық нүкте бір түзудің бойында жатады.');

  // ---------- тірек ----------
  const iron = lab.MAT.painted(0x3a4249, 0.6);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.022, 0.16), iron); base.position.set(0, TABLE_Y + 0.011, Z - 0.03); lab.add(base);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, PY - TABLE_Y, 24), lab.MAT.metal('chrome')); post.position.set(0, (PY + TABLE_Y) / 2 - 0.04, Z - 0.03); lab.add(post);
  const forkB = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 0.05), lab.MAT.metal('aluminum')); forkB.position.set(0, PY - 0.076, Z - 0.012); lab.add(forkB);
  for (const dz of [-0.01, 0.01]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.004), lab.MAT.metal('aluminum')); f.position.set(0, PY - 0.03, Z + dz); lab.add(f); } // айыр: иінтірек екі пластинаның арасында
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.05, 12), lab.MAT.metal('steel')); axle.rotation.x = Math.PI / 2; axle.position.set(0, PY, Z); lab.add(axle);
  // тірекшелер (бұрылуды шектейді)
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.05), lab.MAT.rubber(0x8b1c1c)); st.position.set(s * 0.25, PY - 0.25 * Math.sin(LIM) - (E + 0.025) * Math.cos(LIM) - 0.01, Z - 0.01); lab.add(st); const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, st.position.y - TABLE_Y, 12), lab.MAT.metal('steel')); sp.position.set(s * 0.25, (st.position.y + TABLE_Y) / 2, Z - 0.03); lab.add(sp); }

  // ---------- иінтірек (бөліктері бар ағаш сызғыш) ----------
  const pivot = new THREE.Group(); pivot.position.set(0, PY, Z); lab.add(pivot);
  const face = lab.MAT.drawTexture(2048, 84, (c, w, h) => {
    c.fillStyle = '#d8b27c'; c.fillRect(0, 0, w, h);
    const px = w / L; c.strokeStyle = '#3a2814'; c.fillStyle = '#3a2814'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = -6; i <= 6; i++) {
      const x = w / 2 + i * U * px; c.lineWidth = 3; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h * 0.3); c.stroke();
      c.beginPath(); c.arc(x, h * 0.5, 5, 0, 7); c.fill(); // ілгіш тесігі — иінтіректің орта сызығында
      if (i) { c.font = '700 26px "IBM Plex Mono", monospace'; c.fillText(String(Math.abs(i)), x + 20, h * 0.34); }
    }
    for (let i = -60; i <= 60; i++) if (i % 10) { const x = w / 2 + i * 0.01 * px; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h * (i % 5 ? 0.14 : 0.22)); c.stroke(); }
  });
  const wood = lab.MAT.wood({ tone: [200, 160, 110], repeat: [3, 0.2] });
  const beamM = new THREE.Mesh(new THREE.BoxGeometry(L, 0.05, 0.012), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: face.tex, roughness: 0.6 }), wood]);
  beamM.position.y = -E; pivot.add(beamM);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.0125, 16), lab.MAT.metal('brass')); hole.rotation.x = Math.PI / 2; pivot.add(hole);

  // ---------- ілгіштер және жүктер ----------
  function hanger(m) {
    const g = new THREE.Group(), brass = lab.MAT.metal('brass'), steel = lab.MAT.metal('steel');
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.0012, 8, 20, Math.PI * 1.5), steel); hook.position.y = -0.004; g.add(hook);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.04, 8), steel); wire.position.y = -0.03; g.add(wire);
    // салмақ дискілері: 0,5 / 0,2 / 0,1 кг (ойығы бар латунь дискілер)
    let rest = Math.round(m * 10), y = -0.05; const parts = [];
    for (const [k, mm] of [[5, 0.5], [2, 0.2], [1, 0.1]]) while (rest >= k) { parts.push(mm); rest -= k; }
    const r = 0.026;
    const baseD = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.004, 32), brass);
    const stack = [];
    for (const mm of parts) { const h = mm / (8500 * Math.PI * r * r); const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h * 0.96, 32), brass); stack.push([d, h]); }
    const H = stack.reduce((s, [, h]) => s + h, 0);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, H + 0.02, 10), steel); rod.position.y = y - (H + 0.02) / 2; g.add(rod);
    let yy = y - H - 0.02; baseD.position.y = yy - 0.002; g.add(baseD);
    for (const [d, h] of stack) { d.position.y = yy + h / 2; g.add(d); yy += h; }
    return { group: g, bottom: y - H - 0.024 };
  }
  let hg = [null, null];
  function buildHangers() {
    hg.forEach((h) => h && lab.scene.remove(h.group));
    hg = [hanger(P.m1), hanger(P.m2)];
    hg.forEach((h, i) => {
      lab.add(h.group);
      lab.draggable(h.group, {
        normal: new THREE.Vector3(0, 0, 1),
        onDrag(p) { const d = Math.round(Math.min(6, Math.max(1, Math.abs(p.x) / U))); const k = i === 0 ? 'd1' : 'd2'; if (P[k] !== d) { lab.setP(k, d); P[k] = d; changed(k); } },
      });
    });
  }
  const arr = [I.arrow({ color: 0xd2382b }), I.arrow({ color: 0xd2382b })];
  arr.forEach((a) => lab.add(a.group));
  const tagObj = [new THREE.Object3D(), new THREE.Object3D()]; tagObj.forEach((o) => lab.add(o));
  const tg = tagObj.map((o) => lab.tag(o, ''));

  // ---------- физика ----------
  const S = { th: 0, om: 0, t: 0 };
  const par = () => {
    const o = { m1: P.m1, l1: P.d1 * U, m2: P.m2, l2: P.d2 * U, mb: MB, L, e: E };
    const J = (MB * L * L) / 12 + o.m1 * o.l1 * o.l1 + o.m2 * o.l2 * o.l2, k = G_EARTH * E * (MB + o.m1 + o.m2);
    o.c = 2 * 0.5 * Math.sqrt(k * J); // ζ ≈ 0,5 — осьтегі үйкеліс пен ауа кедергісі
    return o;
  };
  let pr = null;
  lab.onStep((dt) => {
    const n = Math.max(1, Math.ceil(dt / 0.002)), h = dt / n;
    for (let i = 0; i < n; i++) {
      S.om += leverAccel(S.th, S.om, pr) * h; S.th += S.om * h;
      if (S.th > LIM) { S.th = LIM; S.om = -0.25 * S.om; } else if (S.th < -LIM) { S.th = -LIM; S.om = -0.25 * S.om; }
    }
    S.t += dt;
    if (S.t <= 10) chT.push(0, S.t, (S.th * 180) / Math.PI);
  });
  const hookW = (x) => new THREE.Vector3(x * Math.cos(S.th) - E * Math.sin(S.th), -x * Math.sin(S.th) - E * Math.cos(S.th), 0).add(pivot.position);
  function draw() {
    pivot.rotation.z = -S.th;
    const pts = [hookW(-P.d1 * U), hookW(P.d2 * U)], ms = [P.m1, P.m2];
    hg.forEach((h, i) => h.group.position.copy(pts[i]));
    arr.forEach((a, i) => { a.group.visible = P.vec; if (P.vec) a.set(pts[i].clone().add(new THREE.Vector3(0, 0, 0.035)), new THREE.Vector3(0, -ms[i] * G_EARTH, 0), 0.008); });
    tagObj.forEach((o, i) => o.position.copy(pts[i]).add(new THREE.Vector3(0, 0.05, 0)));
    tg[0].set(`F₁ = ${fmt(P.m1 * G_EARTH, 1)} Н`); tg[1].set(`F₂ = ${fmt(P.m2 * G_EARTH, 1)} Н`);
  }
  lab.onFrame(draw);
  const seen = new Set(), recs = [];
  function changed(key) {
    if (key === 'vec') return;
    if (key === 'm1' || key === 'm2') buildHangers();
    pr = par(); S.t = 0; chT.clear();
    const M1 = P.m1 * P.d1, M2 = P.m2 * P.d2, k = `${P.m1}|${P.d1}|${P.m2}|${P.d2}`;
    if (Math.abs(M1 - M2) < 1e-9 && !seen.has(k)) { seen.add(k); recs.push([P.d2 / P.d1, P.m1 / P.m2]); chB.set(1, recs.slice()); }
    lab.play();
  }
  function read() {
    const M1 = P.m1 * G_EARTH * P.d1 * U, M2 = P.m2 * G_EARTH * P.d2 * U, d = M1 - M2;
    return { M1, M2, st: Math.abs(d) < 1e-9 ? 'Тепе-теңдік ✓' : d > 0 ? 'Сол жағы төмен түседі' : 'Оң жағы төмен түседі', gain: P.m1 / P.m2, th: (S.th * 180) / Math.PI };
  }
  lab.onReset(() => { S.th = 0; S.om = 0; S.t = 0; chT.clear(); lab.play(); });
  lab.view('Тірек', { target: new THREE.Vector3(0, PY, Z), r: 0.35, th: 0, ph: 1.5 });
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0, PY, Z), r: 1.1, th: 0, ph: 0.35 });
  buildHangers(); pr = par(); draw(); changed('init');
}
