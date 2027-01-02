// Вектордың координата осьтеріндегі проекциялары: aₓ = a cos α, a_y = a sin α; векторларды қосу проекциялар арқылы: cₓ = aₓ + bₓ.
// Үстелдегі тор қағаз: 1 тор көзі = 1 бірлік (4 см). Векторлардың басы мен ұшын тінтуірмен сүйреуге болады (тор түйіндеріне жабысады).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';

const Y = TABLE_Y + 0.004, U = 0.04, NX = 24, NY = 14;
export const meta = {
  title: 'Вектордың проекциялары және векторларды қосу',
  view: { target: new THREE.Vector3(0, Y, 0.0), r: 1.0, th: 0, ph: 0.42 },
  tip: 'Вектордың ұшын немесе басын (шарларды) сүйреп жылжыт · проекцияның таңбасы вектор мен осьтің арасындағы бұрышқа қалай тәуелді?',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Режим', value: 'one', options: [['one', 'Бір вектордың проекциялары'], ['sum', 'Екі векторды қосу: c = a + b']] },
    { type: 'check', key: 'vals', label: 'Сандық мәндерін көрсету', value: true },
  ], () => update());
  const S = { a: { x0: -4, y0: -2, x1: 3, y1: 3 }, b: { x0: 3, y0: 3, x1: 7, y1: 0 } };
  const comp = (v) => [v.x1 - v.x0, v.y1 - v.y0];
  lab.readouts([
    { key: 'a', label: '|a| = √(aₓ² + a_y²)', digits: 2 },
    { key: 'al', label: 'α (Ox осінен)', unit: '°', digits: 0 },
    { key: 'ax', label: 'aₓ = a cos α', digits: 2 },
    { key: 'ay', label: 'a_y = a sin α', digits: 2 },
    { key: 'cx', label: 'cₓ = aₓ + bₓ', digits: 2 },
    { key: 'cy', label: 'c_y = a_y + b_y', digits: 2 },
    { key: 'c', label: '|c|', digits: 2 },
  ], () => { const [ax, ay] = comp(S.a), [bx, by] = comp(S.b), sum = P.mode === 'sum'; return { a: Math.hypot(ax, ay), al: (((Math.atan2(ay, ax) * 180) / Math.PI) + 360) % 360, ax, ay, cx: sum ? ax + bx : null, cy: sum ? ay + by : null, c: sum ? Math.hypot(ax + bx, ay + by) : null }; });
  lab.note('Вектордың оське проекциясы — вектордың басы мен ұшынан оське түсірілген перпендикулярлардың арасындағы кесінді, таңбасымен алынады: aₓ = x₁ − x₀ = a cos α. Вектор осьпен сүйір бұрыш жасаса, проекция оң; доғал бұрыш болса — теріс; перпендикуляр болса — нөл. Проекциялар арқылы вектордың модулін табамыз: a = √(aₓ² + a_y²). Векторларды қосқанда олардың проекциялары да қосылады: cₓ = aₓ + bₓ, c_y = a_y + b_y — бұл үшбұрыш ережесімен бірдей нәтиже береді, бірақ есептеуге ыңғайлы.');

  // ---------- тор қағаз ----------
  const paperT = lab.MAT.drawTexture(1200, 700, (c, w, h) => {
    c.fillStyle = '#fbfcf7'; c.fillRect(0, 0, w, h); const cx = w / NX, cy = h / NY;
    c.strokeStyle = '#b9d3ea'; c.lineWidth = 2; for (let i = 0; i <= NX; i++) { c.beginPath(); c.moveTo(i * cx, 0); c.lineTo(i * cx, h); c.stroke(); } for (let j = 0; j <= NY; j++) { c.beginPath(); c.moveTo(0, j * cy); c.lineTo(w, j * cy); c.stroke(); }
    c.strokeStyle = '#e39a9a'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx * 1.5, 0); c.lineTo(cx * 1.5, h); c.stroke();
    c.fillStyle = '#1b2329'; c.font = '600 22px "IBM Plex Mono", monospace'; c.textAlign = 'center';
    const ox = w / 2, oy = h / 2; for (let i = -10; i <= 10; i += 2) if (i) c.fillText(String(i), ox + i * cx, oy + 26); c.textAlign = 'right'; for (let j = -6; j <= 6; j += 2) if (j) c.fillText(String(j), ox - 8, oy - j * cy + 8);
  });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(NX * U, NY * U), new THREE.MeshStandardMaterial({ map: paperT.tex, roughness: 0.9 })); paper.rotation.x = -Math.PI / 2; paper.position.set(0, Y, 0); lab.add(paper);
  const W = (x, y, h = 0.002) => new THREE.Vector3(x * U, Y + h, -y * U);
  const axX = I.arrow({ color: 0x1b2329, radius: 0.0018 }), axY = I.arrow({ color: 0x1b2329, radius: 0.0018 }); lab.add(axX.group); lab.add(axY.group);
  axX.set(W(-11.5, 0), new THREE.Vector3(1, 0, 0), 23 * U); axY.set(W(0, -6.5), new THREE.Vector3(0, 0, -1), 13 * U);
  lab.tag(new THREE.Object3D(), 'x', W(11.8, 0.6, 0.01)); lab.tag(new THREE.Object3D(), 'y', W(0.5, 6.7, 0.01));
  // векторлар, проекциялар, тамшы сызықтар
  const mkVec = (col) => { const a = I.arrow({ color: col, radius: 0.004 }); lab.add(a.group); return a; };
  const va = mkVec(0xd2382b), vb = mkVec(0x1f5fd1), vc = mkVec(0x2b8a3e);
  const mkSeg = (col) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.003, 0.008), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 })); lab.add(m); return m; };
  const pX = { a: mkSeg(0xd2382b), b: mkSeg(0x1f5fd1), c: mkSeg(0x2b8a3e) }, pY = { a: mkSeg(0xd2382b), b: mkSeg(0x1f5fd1), c: mkSeg(0x2b8a3e) };
  const dashM = new THREE.LineDashedMaterial({ color: 0x5b6670, dashSize: 0.008, gapSize: 0.006 });
  const drops = Array.from({ length: 12 }, () => { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]); const l = new THREE.Line(g, dashM); l.frustumCulled = false; lab.add(l); return l; });
  const tags = { a: lab.tag(new THREE.Object3D(), 'a', new THREE.Vector3()), b: lab.tag(new THREE.Object3D(), 'b', new THREE.Vector3()), c: lab.tag(new THREE.Object3D(), 'c = a + b', new THREE.Vector3()) };
  const ptags = Array.from({ length: 6 }, () => lab.tag(new THREE.Object3D(), '', new THREE.Vector3()));
  // сүйрейтін тұтқалар
  const hM = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, emissive: c, emissiveIntensity: 0.15 });
  const handles = [['a', 'x0', 'y0', 0xd2382b], ['a', 'x1', 'y1', 0xd2382b], ['b', 'x1', 'y1', 0x1f5fd1]].map(([v, kx, ky, c]) => {
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.009, 20, 14), hM(c)); lab.add(h);
    lab.draggable(h, { normal: new THREE.Vector3(0, 1, 0), onDrag(p) { const x = Math.max(-11, Math.min(11, Math.round(p.x / U))), y = Math.max(-6, Math.min(6, Math.round(-p.z / U))); if (S[v][kx] === x && S[v][ky] === y) return; S[v][kx] = x; S[v][ky] = y; if (v === 'a' && kx === 'x1') { const dx = S.b.x1 - S.b.x0, dy = S.b.y1 - S.b.y0; S.b.x0 = x; S.b.y0 = y; S.b.x1 = x + dx; S.b.y1 = y + dy; } update(); } });
    return { h, v, kx, ky };
  });
  function seg(m, a, b, along) { const d = b.clone().sub(a), L = d.length(); m.visible = L > 1e-6; if (!m.visible) return; m.scale.set(L, 1, 1); m.position.copy(a).add(b).multiplyScalar(0.5); m.rotation.set(0, along === 'x' ? 0 : Math.PI / 2, 0); }
  function drop(i, a, b) { const l = drops[i]; l.geometry.setFromPoints([a, b]); l.computeLineDistances(); l.visible = true; }
  function vec(arr, v, show, key, off) {
    arr.group.visible = show; tags[key].hidden = !show; pX[key].visible = pY[key].visible = show; if (!show) return;
    const a = W(v.x0, v.y0, 0.004), b = W(v.x1, v.y1, 0.004), d = b.clone().sub(a), L = d.length(); if (L > 1e-6) arr.set(a, d.normalize(), L);
    tags[key].offset.copy(a.clone().add(b).multiplyScalar(0.5)).add(new THREE.Vector3(0, 0.02, 0));
    // проекциялар осьтерде (ығыстырылған: a — осьте, b мен c — сәл төменірек/солға)
    seg(pX[key], W(v.x0, -off, 0.003), W(v.x1, -off, 0.003), 'x'); seg(pY[key], W(off, v.y0, 0.003), W(off, v.y1, 0.003), 'y');
  }
  function update() {
    const sum = P.mode === 'sum', a = S.a, b = S.b, c = { x0: a.x0, y0: a.y0, x1: a.x0 + (a.x1 - a.x0) + (b.x1 - b.x0), y1: a.y0 + (a.y1 - a.y0) + (b.y1 - b.y0) };
    vec(va, a, true, 'a', 0); vec(vb, b, sum, 'b', 0.35); vec(vc, c, sum, 'c', -0.35);
    handles[2].h.visible = sum;
    drops.forEach((l) => (l.visible = false)); let n = 0;
    const dd = (v, off) => { drop(n++, W(v.x0, v.y0, 0.004), W(v.x0, -off, 0.004)); drop(n++, W(v.x1, v.y1, 0.004), W(v.x1, -off, 0.004)); drop(n++, W(v.x0, v.y0, 0.004), W(off, v.y0, 0.004)); drop(n++, W(v.x1, v.y1, 0.004), W(off, v.y1, 0.004)); };
    dd(a, 0); if (sum) dd(c, -0.35);
    handles.forEach((h) => h.h.position.copy(W(S[h.v][h.kx], S[h.v][h.ky], 0.006)));
    const [ax, ay] = comp(a), [bx, by] = comp(b), pv = [[ax, ay, a, 'a'], ...(sum ? [[bx, by, b, 'b'], [ax + bx, ay + by, c, 'c']] : [])];
    ptags.forEach((t) => (t.hidden = true));
    if (P.vals) pv.forEach(([px, py, v, k], i) => { const off = [0, 0.35, -0.35][i]; ptags[2 * i].hidden = false; ptags[2 * i].offset.copy(W((v.x0 + v.x1) / 2, -off - 0.7, 0.01)); ptags[2 * i].set(`${k}ₓ = ${fmt(px, 0)}`); ptags[2 * i + 1].hidden = false; ptags[2 * i + 1].offset.copy(W(off - 1.3, (v.y0 + v.y1) / 2, 0.01)); ptags[2 * i + 1].set(`${k}_y = ${fmt(py, 0)}`); });
  }
  lab.view('Жоғарыдан (дәптер парағы)', { target: new THREE.Vector3(0, Y, 0), r: 0.75, th: 0, ph: 0.02 });
  update();
}
