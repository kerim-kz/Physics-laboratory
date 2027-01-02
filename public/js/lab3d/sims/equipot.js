// Потенциал және эквипотенциал беттер: зарядтар жүйесінің потенциал картасы, эквипотенциал сызықтар және кернеулік сызықтары.
// Тақта 1 м × 0,62 м (1 : 1), зарядтар нКл. Қосымша: потенциалдың 3D «рельефі» — биіктік φ-ге пропорционал (оң — төбе, теріс — шұңқыр),
// ±2500 В-та кесілген. Жақындағы сингулярлықты болдырмау үшін r ≥ 1,2 см (2D нұсқамен бірдей).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { K_COUL } from '../physics.js';

export const meta = {
  title: 'Потенциал және эквипотенциал беттер',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.05, 0), r: 1.2, th: 0.35, ph: 0.85 },
  tip: 'Сары зондты сүйреп, потенциал мен кернеулікті өлше · эквипотенциал сызықтар кернеулік сызықтарына әрқашан перпендикуляр',
};
const Y = TABLE_Y + 0.014, BW = 1.0, BD = 0.62, NC = 1e-9, RMIN = 0.012, VCLIP = 2500, HR = 0.06 / VCLIP, RY = 0.065;
const SETS = { point: ['Нүктелік заряд', [[0.5, 0.5, 3]]], dipole: ['Диполь', [[0.35, 0.5, 3], [0.65, 0.5, -3]]], same: ['Екі оң заряд', [[0.35, 0.5, 3], [0.65, 0.5, 3]]], plates: ['Жазық конденсатор', 'plates'] };

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'set', label: 'Зарядтар жүйесі', value: 'dipole', options: Object.keys(SETS).map((k) => [k, SETS[k][0]]) },
    { type: 'range', key: 'step', label: 'Эквипотенциалдар арасындағы қадам Δφ', min: 50, max: 400, step: 50, value: 150, unit: 'В', digits: 0 },
    { type: 'check', key: 'lines', label: 'Кернеулік сызықтары', value: true },
    { type: 'check', key: 'map', label: 'Потенциал түсі', value: true },
    { type: 'check', key: 'relief', label: 'Потенциалдың 3D рельефі', value: false },
  ], () => { redraw(); });
  // тақта координаталары: u ∈ [0,1] (x бойынша, 1 м), v ∈ [0, 0.62] (z бойынша)
  let Q = [];
  const charges = () => { const s = SETS[P.set][1]; if (s === 'plates') { const o = []; for (let i = 0; i < 13; i++) { const v = BD * (0.2 + (0.6 * i) / 12); o.push([0.35, v, 0.8], [0.65, v, -0.8]); } return o; } return s.map((c) => [c[0], c[1] * BD, c[2]]); };
  const phi = (u, v) => { let V = 0; for (const c of Q) V += (K_COUL * c[2] * NC) / Math.max(Math.hypot(u - c[0], v - c[1]), RMIN); return V; };
  const field = (u, v) => { let Ex = 0, Ey = 0; for (const c of Q) { const dx = u - c[0], dy = v - c[1], r = Math.max(RMIN, Math.hypot(dx, dy)), E = (K_COUL * c[2] * NC) / (r * r); Ex += (E * dx) / r; Ey += (E * dy) / r; } return [Ex, Ey]; };
  const probe = { u: 0.5, v: 0.2 * BD }, A = [0.2, 0.25 * BD], B = [0.8, 0.78 * BD];
  const toW = (u, v) => new THREE.Vector3(u - 0.5, 0, v - BD / 2);
  lab.readouts([
    { key: 'phi', label: 'Зондтағы потенциал φ', unit: 'В', digits: 0 },
    { key: 'E', label: 'Кернеулік E', unit: 'В/м', digits: 0 },
    { key: 'A', label: '+1 нКл зарядты A-дан B-ға апару жұмысы A = q(φA − φB)', unit: 'мкДж', digits: 3 },
  ], () => { const e = field(probe.u, probe.v); return { phi: phi(probe.u, probe.v), E: Math.hypot(e[0], e[1]), A: (phi(A[0], A[1]) - phi(B[0], B[1])) * NC * 1e6 }; });
  lab.charts();
  const ch = lab.chart({ title: 'Потенциал зонд арқылы өтетін түзу бойында φ(x)', x: { label: 'x, м', min: 0, max: 1 }, y: { label: 'φ, В', minSpan: 200 }, series: [{ name: 'φ(x)', color: '#7a3fb0', width: 2 }, { name: 'зонд', color: '#e0a800', width: 0, dots: true }] });
  lab.note('Эквипотенциал бет — потенциалы бірдей нүктелер жиыны. Заряд эквипотенциал бет бойымен жылжығанда өріс жұмыс атқармайды (A = q·Δφ = 0), сондықтан кернеулік сызықтары эквипотенциал беттерге перпендикуляр. Өріс жұмысы жолдың пішініне тәуелсіз: A = q(φA − φB). Рельефте оң заряд — «төбе», теріс — «шұңқыр»: оң сынақ заряды төбеден төмен қарай «домалайды».');

  const board = new THREE.Mesh(new THREE.BoxGeometry(BW + 0.04, 0.014, BD + 0.04), lab.MAT.wood({ tone: [120, 86, 52] })); board.position.set(0, TABLE_Y + 0.007, 0); lab.add(board);
  const TW = 1000, TH = 620, tex = lab.MAT.drawTexture(TW, TH, () => {});
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(BW, BD), new THREE.MeshStandardMaterial({ map: tex.tex, roughness: 0.85 })); sheet.rotation.x = -Math.PI / 2; sheet.position.set(0, Y + 0.0005, 0); lab.add(sheet);
  // рельеф
  const NXr = 120, NZr = 74, rg = new THREE.PlaneGeometry(BW, BD, NXr, NZr); rg.rotateX(-Math.PI / 2);
  const relief = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: tex.tex, roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })); relief.position.set(0, Y + RY, 0); lab.add(relief);
  const rTag = lab.tag(relief, 'φ рельефі (биіктік ∝ φ)', new THREE.Vector3(-0.42, 0.08, -0.3));
  // зарядтар
  const chM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }), 30); chM.frustumCulled = false; lab.add(chM);
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  // зонд, A, B
  const pr = new THREE.Mesh(new THREE.SphereGeometry(0.009, 20, 14), new THREE.MeshStandardMaterial({ color: 0xf2c230, emissive: 0x6a5000, emissiveIntensity: 0.5 })); lab.add(pr);
  const prT = lab.tag(pr, '', new THREE.Vector3(0, 0.04, 0));
  lab.draggable(pr, { normal: new THREE.Vector3(0, 1, 0), onDrag: (p) => { probe.u = Math.max(0, Math.min(1, p.x + 0.5)); probe.v = Math.max(0, Math.min(BD, p.z + BD / 2)); place(); } });
  for (const [pt, n] of [[A, 'A'], [B, 'B']]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 16), lab.MAT.painted(0x1d7a45, 0.5)); m.position.copy(toW(pt[0], pt[1])).setY(Y + 0.005); lab.add(m); lab.tag(m, n, new THREE.Vector3(0, 0.03, 0)); }
  function place() {
    pr.position.copy(toW(probe.u, probe.v)).setY(Y + 0.009 + (P.relief ? RY + Math.max(-VCLIP, Math.min(VCLIP, phi(probe.u, probe.v))) * HR : 0));
    prT.set(`φ = ${fmt(phi(probe.u, probe.v), 0)} В`);
    const pts = []; for (let i = 0; i <= 200; i++) { const u = i / 200; pts.push([u, Math.max(-VCLIP, Math.min(VCLIP, phi(u, probe.v)))]); } ch.set(0, pts); ch.set(1, [[probe.u, Math.max(-VCLIP, Math.min(VCLIP, phi(probe.u, probe.v)))]]);
  }
  function redraw() {
    Q = charges();
    const c = tex.canvas.getContext('2d'), px = TW / BW; // 1 м = 1000 px
    c.fillStyle = '#f6f4ee'; c.fillRect(0, 0, TW, TH);
    const cs = 5, nx = Math.ceil(TW / cs) + 1, ny = Math.ceil(TH / cs) + 1, V = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[j * nx + i] = phi((i * cs) / px, (j * cs) / px);
    if (P.map) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const v = V[j * nx + i], a = Math.min(0.55, Math.abs(v) / 2500); c.fillStyle = v > 0 ? `rgba(220,60,40,${a})` : `rgba(40,90,220,${a})`; c.fillRect(i * cs, j * cs, cs, cs); }
    c.lineWidth = 2;
    for (let L = -12; L <= 12; L++) {
      if (!L && P.set !== 'dipole' && P.set !== 'plates') continue;
      const lv = L * P.step; c.strokeStyle = lv > 0 ? '#9b1d14' : lv < 0 ? '#163f96' : '#333'; c.beginPath();
      for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
        const a0 = V[y * nx + x] - lv, a1 = V[y * nx + x + 1] - lv, a2 = V[(y + 1) * nx + x + 1] - lv, a3 = V[(y + 1) * nx + x] - lv, p = [];
        if ((a0 > 0) !== (a1 > 0)) p.push([x + a0 / (a0 - a1), y]); if ((a1 > 0) !== (a2 > 0)) p.push([x + 1, y + a1 / (a1 - a2)]);
        if ((a2 > 0) !== (a3 > 0)) p.push([x + 1 - a2 / (a2 - a3), y + 1]); if ((a3 > 0) !== (a0 > 0)) p.push([x, y + 1 - a3 / (a3 - a0)]);
        if (p.length >= 2) { c.moveTo(p[0][0] * cs, p[0][1] * cs); c.lineTo(p[1][0] * cs, p[1][1] * cs); }
        if (p.length === 4) { c.moveTo(p[2][0] * cs, p[2][1] * cs); c.lineTo(p[3][0] * cs, p[3][1] * cs); }
      }
      c.stroke();
    }
    if (P.lines) {
      c.strokeStyle = 'rgba(40,40,40,.5)'; c.lineWidth = 1.5;
      Q.filter((q) => q[2] > 0).forEach((q) => {
        const n = P.set === 'plates' ? 1 : 14;
        for (let k = 0; k < n; k++) {
          const ang = P.set === 'plates' ? 0 : ((k + 0.5) / n) * 6.283; let x = q[0] + Math.cos(ang) * 0.008, y = q[1] + Math.sin(ang) * 0.008;
          c.beginPath(); c.moveTo(x * px, y * px);
          for (let s = 0; s < 600; s++) { const e = field(x, y), l = Math.hypot(e[0], e[1]); if (!l) break; x += (e[0] / l) * 0.003; y += (e[1] / l) * 0.003; c.lineTo(x * px, y * px); if (x < 0 || y < 0 || x > 1 || y > BD) break; if (Q.some((o) => o[2] < 0 && Math.hypot(x - o[0], y - o[1]) < 0.007)) break; }
          c.stroke();
        }
      });
    }
    c.fillStyle = '#5a6a78'; c.font = '16px system-ui'; c.fillText(`Эквипотенциалдар: әр ${P.step} В · қызыл — оң, көк — теріс`, 12, TH - 12);
    tex.tex.needsUpdate = true;
    // зарядтар
    Q.forEach((q, i) => { dummy.position.copy(toW(q[0], q[1])).setY(Y + 0.012); dummy.scale.setScalar(P.set === 'plates' ? 0.6 : 1); dummy.updateMatrix(); chM.setMatrixAt(i, dummy.matrix); chM.setColorAt(i, col.setHex(q[2] > 0 ? 0xd2382b : 0x1f5fd1)); });
    chM.count = Q.length; chM.instanceMatrix.needsUpdate = true; if (chM.instanceColor) chM.instanceColor.needsUpdate = true;
    // рельеф
    relief.visible = P.relief; rTag.hidden = !P.relief; sheet.visible = !P.relief;
    if (P.relief) { const a = rg.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) + 0.5, v = a.getZ(i) + BD / 2; a.setY(i, Math.max(-VCLIP, Math.min(VCLIP, phi(u, v))) * HR); } a.needsUpdate = true; rg.computeVertexNormals(); }
    chM.visible = !P.relief;
    place();
  }
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0, TABLE_Y, 0), r: 1.05, th: 0, ph: 0.02 });
  redraw();
}
