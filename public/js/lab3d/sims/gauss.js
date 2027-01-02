// Гаусс теоремасы: тұйық беттен шығатын кернеулік ағыны тек беттің ішіндегі зарядқа тәуелді: Φ = q_ішкі/ε₀.
// Екі зарядталған шар (q₁ > 0, q₂ — кез келген таңбалы), күш сызықтары кеңістікте (3D) жүргізіледі: 1 нКл-ға 8 сызық.
// Оң зарядтан шыққан сызықтар алға, теріс зарядқа шексіздіктен келетіндері кері бағытта ізделеді; Гаусс сферасын қиған сызықтар саналады.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { K_COUL, EPS0 } from '../physics.js';

export const meta = {
  title: 'Гаусс теоремасы: электр өрісінің ағыны',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.28, 0), r: 0.95, th: 0.2, ph: 1.35 },
  tip: 'Мөлдір сфераны (Гаусс беті) тышқанмен жылжыт: зарядты бет ішіне кіргізіп, сыртқа шығар · сызықтардың айырмасы тек ішкі зарядқа тәуелді',
};
const Y = TABLE_Y + 0.28, D = 0.15, PER = 8, STEP = 0.004, RMAX = 0.7;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'q1', label: 'Сол жақ заряд q₁', min: 1, max: 4, step: 1, value: 3, unit: 'нКл', digits: 0 },
    { type: 'range', key: 'q2', label: 'Оң жақ заряд q₂', min: -3, max: 3, step: 1, value: -2, unit: 'нКл', digits: 0 },
    { type: 'range', key: 'r', label: 'Гаусс сферасының радиусы', min: 4, max: 20, step: 1, value: 10, unit: 'см', digits: 0 },
  ], () => rebuild());
  const Q = () => [[new THREE.Vector3(-D, Y, 0), P.q1], [new THREE.Vector3(D, Y, 0), P.q2]];
  const G = { c: new THREE.Vector3(-D, Y, 0), out: 0, inn: 0, qin: 0 };
  lab.readouts([
    { key: 'qin', label: 'Сфера ішіндегі заряд q', unit: 'нКл', digits: 0 },
    { key: 'flux', label: 'Ағын Φ = q/ε₀', unit: 'В·м', digits: 0 },
    { key: 'out', label: 'Шығатын сызықтар', digits: 0 },
    { key: 'inn', label: 'Кіретін сызықтар', digits: 0 },
    { key: 'net', label: 'Айырмасы (шығатын − кіретін)', digits: 0 },
    { key: 'exp', label: `Күтілетіні ${PER}·q (1 нКл-ға ${PER} сызық)`, digits: 0 },
  ], () => ({ qin: G.qin, flux: (G.qin * 1e-9) / EPS0, out: G.out, inn: G.inn, net: G.out - G.inn, exp: PER * G.qin }));
  lab.note('Электр өрісінің тұйық бет арқылы ағыны Φ = q_ішкі/ε₀ — беттің пішіні мен өлшеміне, сыртқы зарядтарға тәуелсіз. Сыртқы заряд сызықтары бетке кіреді де, қайта шығады (айырмасы нөл). Ішкі оң заряд сызықтары тек шығады, ішкі теріс зарядқа тек кіреді. Сызықтар саны — шартты, ол зарядқа пропорционал; санау дискретті болғандықтан ±1 ауытқуы мүмкін.');

  // ---------- көрініс ----------
  const mkBall = () => { const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.SphereGeometry(0.018, 32, 24), lab.MAT.metal('chrome')); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, Y - TABLE_Y - 0.018, 12), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); st.position.y = -(Y - TABLE_Y) / 2 - 0.009; const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.012, 24), lab.MAT.painted(0x2f3a44)); ft.position.y = -(Y - TABLE_Y) + 0.006; g.add(s, st, ft); lab.add(g); return { g, s }; };
  const b1 = mkBall(), b2 = mkBall(); b1.g.position.set(-D, Y, 0); b2.g.position.set(D, Y, 0);
  const t1 = lab.tag(b1.s, '', new THREE.Vector3(0, 0.04, 0)), t2 = lab.tag(b2.s, '', new THREE.Vector3(0, 0.04, 0));
  const gsM = new THREE.MeshPhysicalMaterial({ color: 0xffd24a, transparent: true, opacity: 0.16, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const gs = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), gsM); lab.add(gs);
  const gsW = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: 0xe0a800, wireframe: true, transparent: true, opacity: 0.25 })); gs.add(gsW);
  lab.tag(gs, 'Гаусс беті (сфера)', new THREE.Vector3(0, 0.0, 0));
  const lineM = new THREE.LineBasicMaterial({ color: 0x3a4450, transparent: true, opacity: 0.75 });
  const lines = new THREE.Group(); lab.add(lines);
  const xOut = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd2382b }), 400), xIn = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0035, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1f5fd1 }), 400);
  xOut.frustumCulled = xIn.frustumCulled = false; lab.add(xOut, xIn);
  lab.draggable(gs, { normal: new THREE.Vector3(0, 0, 1), onDrag(p) { G.c.set(Math.max(-0.4, Math.min(0.4, p.x)), Math.max(TABLE_Y + 0.08, Math.min(Y + 0.2, p.y)), 0); rebuild(); } });

  const E = (p, qs, out) => { out.set(0, 0, 0); for (const [c, q] of qs) { if (!q) continue; const d = p.clone().sub(c), r = d.length(); out.addScaledVector(d, (K_COUL * q * 1e-9) / (r * r * r)); } return out; };
  // Фибоначчи сферасы — бағыттарды бірқалыпты бөлу
  const dirs = (n) => { const out = [], ga = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const y = 1 - ((i + 0.5) / n) * 2, rr = Math.sqrt(1 - y * y), th = ga * i; out.push(new THREE.Vector3(Math.cos(th) * rr, y, Math.sin(th) * rr)); } return out; };
  function trace(start, sign, qs, stopAt) {
    const pts = [start.clone()], p = start.clone(), e = new THREE.Vector3();
    for (let s = 0; s < 500; s++) {
      E(p, qs, e); const l = e.length(); if (!l) break;
      p.addScaledVector(e, (sign * STEP) / l); pts.push(p.clone());
      if (Math.abs(p.x) > RMAX || p.y < TABLE_Y + 0.005 || p.y > Y + RMAX * 0.6 || Math.abs(p.z) > RMAX) return { pts, end: 'inf' };
      for (const [c, q] of qs) if (q && stopAt(q) && p.distanceTo(c) < 0.018) return { pts, end: 'charge' };
    }
    return { pts, end: 'inf' };
  }
  const dm = new THREE.Object3D();
  function rebuild() {
    const qs = Q(), R = P.r / 100; gs.scale.setScalar(R); gs.position.copy(G.c);
    t1.set(`q₁ = +${P.q1} нКл`); t2.set(P.q2 ? `q₂ = ${P.q2 > 0 ? '+' : '−'}${Math.abs(P.q2)} нКл` : 'q₂ = 0');
    b2.s.material = P.q2 ? lab.MAT.metal('chrome') : lab.MAT.metal('aluminum');
    lines.clear(); let nO = 0, nI = 0; const inside = (p) => p.distanceTo(G.c) < R;
    const count = (pts, sign) => { let was = inside(pts[0]); for (let i = 1; i < pts.length; i++) { const now = inside(pts[i]); if (now !== was) { const fwdOut = sign > 0 ? was : now; if (fwdOut) { if (nO < 400) { dm.position.copy(pts[i]); dm.updateMatrix(); xOut.setMatrixAt(nO, dm.matrix); } nO++; } else { if (nI < 400) { dm.position.copy(pts[i]); dm.updateMatrix(); xIn.setMatrixAt(nI, dm.matrix); } nI++; } was = now; } } };
    for (const [c, q] of qs) {
      if (!q) continue; const n = PER * Math.abs(q);
      for (const d of dirs(n)) {
        const st = c.clone().addScaledVector(d, 0.02);
        if (q > 0) { const r = trace(st, 1, qs, (qq) => qq < 0); count(r.pts, 1); lines.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(r.pts), lineM)); }
        else { const r = trace(st, -1, qs, (qq) => qq > 0); if (r.end === 'inf') { count(r.pts, -1); lines.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(r.pts), lineM)); } } // тек шексіздіктен келетін сызықтар
      }
    }
    xOut.count = Math.min(400, nO); xIn.count = Math.min(400, nI); xOut.instanceMatrix.needsUpdate = xIn.instanceMatrix.needsUpdate = true;
    G.out = nO; G.inn = nI; G.qin = qs.reduce((a, [c, q]) => a + (c.distanceTo(G.c) < R ? q : 0), 0);
  }
  lab.view('Алдынан', { target: new THREE.Vector3(0, Y, 0), r: 0.8, th: 0, ph: Math.PI / 2 });
  rebuild();
}
