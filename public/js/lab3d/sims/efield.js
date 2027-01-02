// Нүктелік зарядтардың электр өрісі: E = kq/r², суперпозиция, күш сызықтары. Үстелдегі тақта 1 м × 0,62 м (нақты масштаб 1 : 1),
// зарядтар нКл-мен. Өріс сызықтары тақта жазықтығында (екі өлшемді қима) интегралданады. Зарядтарды және зондты сүйреп жылжыт.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { K_COUL } from '../physics.js';

export const meta = {
  title: 'Нүктелік зарядтардың электр өрісі',
  view: { target: new THREE.Vector3(0, TABLE_Y, 0.02), r: 1.15, th: 0, ph: 0.55 },
  tip: 'Зарядтарды және сары зондты сүйреп жылжыт · батырмалармен заряд қос · зондтағы E мен φ өлшеуіштерде',
};
const Y = TABLE_Y + 0.012, BW = 1.0, BD = 0.62, NC = 1e-9, MAXQ = 8;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'pre', label: 'Дайын жүйе', value: 'dipole', options: [['dipole', 'Диполь (+2 және −2 нКл)'], ['same', 'Екі оң заряд'], ['one', 'Бір оң заряд'], ['three', 'Үш заряд'], ['empty', 'Бос тақта']] },
    { type: 'range', key: 'q', label: 'Жаңа заряд модулі', min: 1, max: 5, step: 1, value: 2, unit: 'нКл', digits: 0 },
    { type: 'check', key: 'vec', label: 'Кернеулік векторлары', value: true },
    { type: 'check', key: 'lines', label: 'Күш сызықтары', value: true },
    { type: 'button', key: 'addp', label: 'Оң заряд қосу (+)' },
    { type: 'button', key: 'addn', label: 'Теріс заряд қосу (−)' },
    { type: 'button', key: 'dell', label: 'Соңғы зарядты өшіру' },
  ], (k) => {
    if (k === 'pre') preset();
    if (k === 'addp' || k === 'addn') { if (Q.length < MAXQ) Q.push({ x: (Math.random() - 0.5) * 0.5, z: (Math.random() - 0.5) * 0.3, q: (k === 'addp' ? 1 : -1) * P.q }); sync(); }
    if (k === 'dell') { Q.pop(); sync(); }
    dirty = true;
  });
  let Q = [], dirty = true;
  const probe = { x: 0, z: -0.14 };
  const field = (x, z) => { let Ex = 0, Ez = 0; for (const c of Q) { const dx = x - c.x, dz = z - c.z, r2 = dx * dx + dz * dz; if (r2 < 1e-8) continue; const r = Math.sqrt(r2), E = (K_COUL * c.q * NC) / r2; Ex += (E * dx) / r; Ez += (E * dz) / r; } return [Ex, Ez]; };
  const pot = (x, z) => { let V = 0; for (const c of Q) { const r = Math.hypot(x - c.x, z - c.z); if (r > 1e-4) V += (K_COUL * c.q * NC) / r; } return V; };
  lab.readouts([
    { key: 'n', label: 'Зарядтар саны', digits: 0 },
    { key: 'E', label: 'Зондтағы кернеулік E', unit: 'В/м', digits: 0 },
    { key: 'phi', label: 'Зондтағы потенциал φ', unit: 'В', digits: 1 },
    { key: 'F', label: '1 нКл сынақ зарядына күш F = qE', unit: 'мкН', digits: 2 },
  ], () => { const [Ex, Ez] = field(probe.x, probe.z), E = Math.hypot(Ex, Ez); return { n: Q.length, E, phi: pot(probe.x, probe.z), F: E * NC * 1e6 }; });
  lab.charts();
  const ch = lab.chart({ title: 'Зондтан өтетін түзу бойындағы E(x) (тақтаның ені бойынша)', x: { label: 'x, м', min: -0.5, max: 0.5 }, y: { label: 'E, В/м', min: 0, minSpan: 100 }, series: [{ name: 'E(x)', color: '#d2382b', width: 2 }, { name: 'зонд', color: '#e0a800', width: 0, dots: true }] });
  lab.note('Әр заряд өз өрісін жасайды: E = k|q|/r², бағыты оң зарядтан шығады, теріске кіреді. Бірнеше заряд болса, өрістер векторлық қосылады (суперпозиция принципі). Күш сызықтары оң зарядтан басталып, теріс зарядта аяқталады, бір-бірімен қиылыспайды; сызықтар жиі жерде өріс күшті.');

  // ---------- тақта ----------
  const gridT = lab.MAT.drawTexture(1000, 620, (c, w, h) => { c.fillStyle = '#f6f4ee'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(60,90,120,.18)'; c.lineWidth = 1; for (let x = 0; x <= w; x += 10) { c.lineWidth = x % 100 ? 0.6 : 1.6; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 10) { c.lineWidth = y % 100 ? 0.6 : 1.6; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.fillStyle = '#5a6a78'; c.font = '16px system-ui'; c.fillText('1 клетка = 1 см', 12, h - 12); });
  const board = new THREE.Mesh(new THREE.BoxGeometry(BW + 0.04, 0.012, BD + 0.04), lab.MAT.wood({ tone: [120, 86, 52] })); board.position.set(0, TABLE_Y + 0.006, 0); lab.add(board);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(BW, BD), new THREE.MeshStandardMaterial({ map: gridT.tex, roughness: 0.9 })); sheet.rotation.x = -Math.PI / 2; sheet.position.set(0, Y + 0.0005, 0); lab.add(sheet);
  // ---------- зарядтар ----------
  const redM = new THREE.MeshStandardMaterial({ color: 0xd2382b, roughness: 0.3, metalness: 0.2 }), blueM = new THREE.MeshStandardMaterial({ color: 0x1f5fd1, roughness: 0.3, metalness: 0.2 });
  const balls = [], tags = [];
  for (let i = 0; i < MAXQ; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.016, 28, 18), redM); b.visible = false; b.userData.i = i; lab.add(b); balls.push(b);
    tags.push(lab.tag(b, '', new THREE.Vector3(0, 0.035, 0)));
    lab.draggable(b, { normal: new THREE.Vector3(0, 1, 0), onDrag: (p) => { const c = Q[i]; if (!c) return; c.x = Math.max(-BW / 2 + 0.02, Math.min(BW / 2 - 0.02, p.x)); c.z = Math.max(-BD / 2 + 0.02, Math.min(BD / 2 - 0.02, p.z)); dirty = true; } });
  }
  const pr = new THREE.Group(); lab.add(pr);
  const prHead = new THREE.Mesh(new THREE.SphereGeometry(0.008, 20, 14), new THREE.MeshStandardMaterial({ color: 0xf2c230, emissive: 0x6a5000, emissiveIntensity: 0.5 })); prHead.position.y = 0.01; pr.add(prHead);
  const prRod = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.08, 8), lab.MAT.plastic(0x333333)); prRod.position.y = 0.055; pr.add(prRod);
  lab.draggable(prHead, { normal: new THREE.Vector3(0, 1, 0), onDrag: (p) => { probe.x = Math.max(-BW / 2, Math.min(BW / 2, p.x)); probe.z = Math.max(-BD / 2, Math.min(BD / 2, p.z)); dirty = true; } });
  const prTag = lab.tag(pr, '', new THREE.Vector3(0, 0.11, 0));
  const prArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 0.05, 0xe0a800, 0.014, 0.009); lab.add(prArrow);
  // ---------- векторлар торы ----------
  const NX = 25, NZ = 15, nV = NX * NZ;
  const coneG = new THREE.ConeGeometry(0.0045, 0.022, 8); coneG.rotateZ(-Math.PI / 2); coneG.translate(0.011, 0, 0);
  const vecM = new THREE.InstancedMesh(coneG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), nV); vecM.frustumCulled = false; lab.add(vecM);
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  // ---------- күш сызықтары ----------
  const lines = new THREE.Group(); lab.add(lines);
  const lineM = new THREE.LineBasicMaterial({ color: 0x2b3138, transparent: true, opacity: 0.75 });
  function traceLines() {
    lines.children.forEach((l) => l.geometry.dispose()); lines.clear();
    if (!P.lines || !Q.length) return;
    let src = Q.filter((c) => c.q > 0), sg = 1; if (!src.length) { src = Q.filter((c) => c.q < 0); sg = -1; }
    const h = 0.004;
    for (const c of src) {
      const n = 6 * Math.abs(c.q);
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n) * Math.PI * 2; let x = c.x + Math.cos(a) * 0.018, z = c.z + Math.sin(a) * 0.018; const pts = [new THREE.Vector3(x, Y + 0.003, z)];
        for (let s = 0; s < 500; s++) {
          const e = field(x, z), L = Math.hypot(e[0], e[1]); if (!L) break;
          const e2 = field(x + (sg * e[0] / L) * h, z + (sg * e[1] / L) * h), L2 = Math.hypot(e2[0], e2[1]) || 1;
          x += sg * (e[0] / L + e2[0] / L2) * h; z += sg * (e[1] / L + e2[1] / L2) * h;
          pts.push(new THREE.Vector3(x, Y + 0.003, z));
          if (Math.abs(x) > BW / 2 || Math.abs(z) > BD / 2) break;
          if (Q.some((o) => o !== c && Math.sign(o.q) !== Math.sign(c.q) && Math.hypot(x - o.x, z - o.z) < 0.016)) break;
        }
        lines.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineM));
      }
    }
  }
  function sync() {
    balls.forEach((b, i) => { const c = Q[i]; b.visible = !!c; tags[i].hidden = !c; if (c) { b.material = c.q > 0 ? redM : blueM; b.scale.setScalar(0.75 + Math.abs(c.q) * 0.12); tags[i].set((c.q > 0 ? '+' : '−') + Math.abs(c.q) + ' нКл'); } });
  }
  function preset() {
    Q = P.pre === 'dipole' ? [{ x: -0.14, z: 0, q: 2 }, { x: 0.14, z: 0, q: -2 }] : P.pre === 'same' ? [{ x: -0.14, z: 0, q: 2 }, { x: 0.14, z: 0, q: 2 }] : P.pre === 'one' ? [{ x: 0, z: 0, q: 2 }] : P.pre === 'three' ? [{ x: -0.2, z: 0.08, q: 3 }, { x: 0.2, z: 0.08, q: -2 }, { x: 0, z: -0.14, q: -1 }] : [];
    sync(); dirty = true;
  }
  lab.onFrame(() => {
    if (!dirty) return; dirty = false;
    Q.forEach((c, i) => balls[i].position.set(c.x, Y + 0.016, c.z));
    pr.position.set(probe.x, Y, probe.z);
    // векторлар
    vecM.visible = P.vec && Q.length > 0;
    if (vecM.visible) {
      let k = 0;
      for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
        const x = -BW / 2 + ((i + 0.5) * BW) / NX, z = -BD / 2 + ((j + 0.5) * BD) / NZ, [Ex, Ez] = field(x, z), E = Math.hypot(Ex, Ez);
        const near = Q.some((c) => Math.hypot(x - c.x, z - c.z) < 0.03);
        dummy.position.set(x, Y + 0.004, z); dummy.rotation.set(0, -Math.atan2(Ez, Ex), 0); dummy.scale.setScalar(near || !E ? 0.001 : 1); dummy.updateMatrix(); vecM.setMatrixAt(k, dummy.matrix);
        const t = Math.min(1, Math.log10(1 + E) / 4.5); col.setHSL(0.62 - 0.62 * t, 0.8, 0.45); vecM.setColorAt(k, col); k++;
      }
      vecM.instanceMatrix.needsUpdate = true; if (vecM.instanceColor) vecM.instanceColor.needsUpdate = true;
    }
    traceLines();
    const [Ex, Ez] = field(probe.x, probe.z), E = Math.hypot(Ex, Ez);
    prArrow.visible = E > 1; if (prArrow.visible) { prArrow.position.set(probe.x, Y + 0.01, probe.z); prArrow.setDirection(new THREE.Vector3(Ex / E, 0, Ez / E)); const L = Math.min(0.12, 0.02 + Math.log10(1 + E) * 0.02); prArrow.setLength(L, 0.014, 0.009); }
    prTag.set(`E = ${fmt(E, 0)} В/м`);
    const pts = []; for (let i = 0; i <= 200; i++) { const x = -0.5 + i / 200; const [a, b] = field(x, probe.z); const e = Math.hypot(a, b); pts.push([x, Math.min(e, 2e4)]); }
    ch.set(0, pts); ch.set(1, [[probe.x, Math.min(E, 2e4)]]);
  });
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0, TABLE_Y, 0), r: 1.05, th: 0, ph: 0.02 });
  preset();
}
