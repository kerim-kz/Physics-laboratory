// Жазық айна: кескін жорамал, айнаға қатысты симметриялы (f = d), өлшемі затқа тең; шағылу бұрышы түсу бұрышына тең (β = α).
// Көзге жететін сәуле: O жалынынан айнадағы M нүктесіне, одан көзге. M — кескін O′ мен көзді қосатын түзудің айнамен қиылысуы.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';

export const meta = {
  title: 'Жазық айна: шағылу заңы және кескін',
  view: { target: new THREE.Vector3(-0.05, TABLE_Y + 0.08, 0.0), r: 0.95, th: -0.75, ph: 0.9 },
  tip: 'Шамды (затты) және көзді үстел бетінде сүйреп жылжыт · «Жоғарыдан» көрінісінде бұрыштарды транспортирмен салыстыр',
};
const Y = TABLE_Y, MZ = 0.22, MH = 0.22, HF = 0.095; // айнаның жарты ені, биіктігі; жалын биіктігі

export default function (lab) {
  const P = lab.controls([
    { type: 'check', key: 'many', label: 'Бірнеше сәулені көрсету', value: false },
    { type: 'check', key: 'normal', label: 'Перпендикулярды (нормальды) көрсету', value: true },
    { type: 'check', key: 'img', label: 'Кескінді көрсету (айна артында)', value: true },
  ], () => update());
  const S = { o: new THREE.Vector3(-0.2, 0, -0.08), e: new THREE.Vector3(-0.3, 0, 0.16), a: null, ok: true };
  lab.readouts([
    { key: 'a', label: 'Түсу бұрышы α', unit: '°', digits: 1 },
    { key: 'b', label: 'Шағылу бұрышы β', unit: '°', digits: 1 },
    { key: 'd', label: 'Заттан айнаға дейін d', unit: 'см', digits: 1 },
    { key: 'f', label: 'Айнадан кескінге дейін f', unit: 'см', digits: 1 },
    { key: 'st', label: 'Кескін' },
  ], () => ({ a: S.ok ? S.a : null, b: S.ok ? S.a : null, d: -S.o.x * 100, f: -S.o.x * 100, st: S.ok ? 'жорамал, тура, өлшемі затқа тең' : 'көз кескінді көрмейді — айнаның шетінен тыс' }));
  lab.note('Жарықтың шағылу заңы: түскен сәуле, шағылған сәуле және түсу нүктесіне тұрғызылған перпендикуляр бір жазықтықта жатады; шағылу бұрышы түсу бұрышына тең (β = α). Жазық айнадағы кескін жорамал (шағылған сәулелердің өздері емес, олардың айна артындағы жалғасы қиылысады), тура, өлшемі затқа тең және айнаға қатысты симметриялы: f = d. Көз шағылған сәулелерді айнаның арғы жағындағы O′ нүктесінен шыққандай қабылдайды.');

  // ---------- айна ----------
  const mir = new THREE.Group(); mir.position.set(0, Y, 0); lab.add(mir);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.004, MH, 2 * MZ), new THREE.MeshStandardMaterial({ color: 0xe6eef4, metalness: 0.85, roughness: 0.03, transparent: true, opacity: 0.3, depthWrite: false }));
  glass.position.set(0.002, 0.012 + MH / 2, 0); glass.renderOrder = 2; mir.add(glass);
  const frameM = lab.MAT.painted(0x2f3a44, 0.5);
  for (const z of [-MZ - 0.004, MZ + 0.004]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.012, MH + 0.01, 0.008), frameM); f.position.set(0.002, 0.012 + MH / 2, z); mir.add(f); }
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 2 * MZ + 0.04), lab.MAT.wood({ tone: [170, 128, 86] })); base.position.set(0.024, 0.006, 0); mir.add(base);
  lab.tag(mir, 'Жазық айна', new THREE.Vector3(0.02, MH + 0.05, MZ - 0.04));

  // ---------- шам (зат) және оның кескіні ----------
  function candle(ghost) {
    const g = new THREE.Group();
    const op = ghost ? { transparent: true, opacity: 0.45, depthWrite: false } : {};
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.07, 24), new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.6, ...op })); wax.position.y = 0.045; g.add(wax);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.008, 32), ghost ? new THREE.MeshStandardMaterial({ color: 0xb08a3c, ...op }) : lab.MAT.metal('brass')); dish.position.y = 0.004; g.add(dish);
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.0008, 0.0008, 0.006, 6), new THREE.MeshStandardMaterial({ color: 0x222222, ...op })); wick.position.y = 0.083; g.add(wick);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.006, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffc45a, transparent: true, opacity: ghost ? 0.55 : 0.95 })); flame.scale.set(1, 2.1, 1); flame.position.y = HF; g.add(flame);
    return { g, flame };
  }
  const can = candle(false); lab.add(can.g);
  const light = new THREE.PointLight(0xffb060, 0.5, 0.8, 2); light.position.y = HF; can.g.add(light);
  const img = candle(true); lab.add(img.g);
  const oT = lab.tag(can.g, 'Зат O', new THREE.Vector3(0, 0.14, 0)), iT = lab.tag(img.g, 'Кескін O′ (жорамал)', new THREE.Vector3(0, 0.14, 0));
  lab.draggable(can.g, { normal: new THREE.Vector3(0, 1, 0), onStart(p) { this.o = S.o.clone().sub(p); }, onDrag(p) { const q = p.clone().add(this.o); S.o.set(Math.min(-0.04, Math.max(-0.5, q.x)), 0, Math.min(0.3, Math.max(-0.3, q.z))); update(); } });

  // ---------- көз ----------
  const eye = new THREE.Group(); lab.add(eye);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.016, 24, 16), new THREE.MeshStandardMaterial({ color: 0xf8f8f4, roughness: 0.3 })); eye.add(ball);
  const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0075, 24), new THREE.MeshStandardMaterial({ color: 0x3f7fbf, roughness: 0.4 })); iris.position.z = 0.0158; eye.add(iris);
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.0035, 20), new THREE.MeshBasicMaterial({ color: 0x050505 })); pupil.position.z = 0.0161; eye.add(pupil);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, HF - 0.016, 8), lab.MAT.metal('steel')); lab.add(post);
  const eT = lab.tag(eye, 'Көз', new THREE.Vector3(0, 0.04, 0));
  lab.draggable(eye, { normal: new THREE.Vector3(0, 1, 0), onStart(p) { this.o = S.e.clone().sub(new THREE.Vector3(p.x, 0, p.z)); }, onDrag(p) { S.e.set(Math.min(-0.04, Math.max(-0.5, p.x + this.o.x)), 0, Math.min(0.3, Math.max(-0.3, p.z + this.o.z))); update(); } });

  // ---------- сәулелер ----------
  const beamIn = I.beam({ color: 0xffd23a, radius: 0.0016 }), beamOut = I.beam({ color: 0xffd23a, radius: 0.0016 }); lab.add(beamIn.group); lab.add(beamOut.group);
  const dashM = new THREE.LineDashedMaterial({ color: 0x8a94a0, dashSize: 0.008, gapSize: 0.006 });
  const mkLine = (m, n = 2) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: n }, () => new THREE.Vector3())), m); l.frustumCulled = false; lab.add(l); return l; };
  const setLine = (l, a, b) => { l.geometry.setFromPoints([a, b]); l.computeLineDistances(); };
  const ext = mkLine(dashM), nrm = mkLine(new THREE.LineDashedMaterial({ color: 0x2b8a3e, dashSize: 0.01, gapSize: 0.006 })), sym = mkLine(new THREE.LineDashedMaterial({ color: 0x6b7683, dashSize: 0.006, gapSize: 0.006 }));
  const arcA = mkLine(new THREE.LineBasicMaterial({ color: 0xd2382b }), 25), arcB = mkLine(new THREE.LineBasicMaterial({ color: 0x1f5fd1 }), 25);
  const aT = lab.tag(new THREE.Object3D(), '', new THREE.Vector3()), bT = lab.tag(new THREE.Object3D(), '', new THREE.Vector3());
  const dT = lab.tag(new THREE.Object3D(), '', new THREE.Vector3()), fT = lab.tag(new THREE.Object3D(), '', new THREE.Vector3());
  const many = [], manyExt = [];
  for (let k = 0; k < 7; k++) { const a = I.beam({ color: 0xffe9a0, radius: 0.0009 }), b = I.beam({ color: 0xffe9a0, radius: 0.0009 }); lab.add(a.group); lab.add(b.group); many.push([a, b]); manyExt.push(mkLine(new THREE.LineDashedMaterial({ color: 0xb0b8c0, dashSize: 0.005, gapSize: 0.005 }))); }
  function arc(line, c, u, v, r) { // u, v — бірлік векторлар (xz жазықтығында)
    const a0 = Math.atan2(u.z, u.x), a1 = Math.atan2(v.z, v.x); let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const pts = []; for (let i = 0; i <= 24; i++) { const a = a0 + (da * i) / 24; pts.push(new THREE.Vector3(c.x + r * Math.cos(a), c.y, c.z + r * Math.sin(a))); }
    line.geometry.setFromPoints(pts); return new THREE.Vector3(c.x + 1.5 * r * Math.cos(a0 + da / 2), c.y, c.z + 1.5 * r * Math.sin(a0 + da / 2));
  }
  function update() {
    const O = new THREE.Vector3(S.o.x, Y + HF, S.o.z), Oi = new THREE.Vector3(-S.o.x, Y + HF, S.o.z), E = new THREE.Vector3(S.e.x, Y + HF, S.e.z);
    can.g.position.set(S.o.x, Y, S.o.z); img.g.position.set(-S.o.x, Y, S.o.z); img.g.visible = P.img; iT.hidden = !P.img;
    eye.position.copy(E); post.position.set(E.x, Y + (HF - 0.016) / 2, E.z);
    const t = -E.x / (Oi.x - E.x), M = E.clone().lerp(Oi, t); S.ok = Math.abs(M.z) <= MZ;
    eye.lookAt(S.ok ? M : new THREE.Vector3(0, Y + HF, E.z));
    const u = O.clone().sub(M).normalize(), v = E.clone().sub(M).normalize(), n = new THREE.Vector3(-1, 0, 0);
    S.a = THREE.MathUtils.radToDeg(Math.acos(Math.min(1, u.dot(n))));
    beamIn.group.visible = beamOut.group.visible = S.ok; ext.visible = S.ok && P.img;
    if (S.ok) { beamIn.set(O, M, 1); beamOut.set(M, E, 1); setLine(ext, M, Oi); }
    nrm.visible = S.ok && P.normal; arcA.visible = arcB.visible = nrm.visible; aT.hidden = bT.hidden = !nrm.visible;
    if (nrm.visible) {
      setLine(nrm, M.clone().add(new THREE.Vector3(-0.16, 0, 0)), M.clone().add(new THREE.Vector3(0.03, 0, 0)));
      const pa = arc(arcA, M, n, u, 0.045), pb = arc(arcB, M, n, v, 0.06);
      aT.offset.copy(pa); aT.set(`α = ${fmt(S.a, 1)}°`); bT.offset.copy(pb); bT.set(`β = ${fmt(S.a, 1)}°`);
    }
    // симметрия: O — O′ перпендикуляры үстел бетінде
    const Ot = new THREE.Vector3(S.o.x, Y + 0.002, S.o.z), Oit = new THREE.Vector3(-S.o.x, Y + 0.002, S.o.z); setLine(sym, Ot, Oit); sym.visible = P.img;
    dT.offset.set(S.o.x / 2, Y + 0.012, S.o.z + 0.03); dT.set(`d = ${fmt(-S.o.x * 100, 1)} см`); fT.offset.set(-S.o.x / 2, Y + 0.012, S.o.z + 0.03); fT.set(`f = ${fmt(-S.o.x * 100, 1)} см`); fT.hidden = !P.img;
    many.forEach(([a, b], k) => {
      const on = P.many; a.group.visible = b.group.visible = on; manyExt[k].visible = on && P.img; if (!on) return;
      const Mk = new THREE.Vector3(0, Y + HF, -MZ + 0.02 + (k * (2 * MZ - 0.04)) / 6), d = Mk.clone().sub(O).normalize(); d.x = -d.x;
      a.set(O, Mk, 0.7); b.set(Mk, Mk.clone().addScaledVector(d, 0.35), 0.7); setLine(manyExt[k], Mk, Oi);
    });
  }
  lab.view('Жоғарыдан (бұрыштар)', { target: new THREE.Vector3(-0.08, Y + HF, 0.02), r: 0.85, th: 0, ph: 0.02 });
  lab.view('Көздің орнынан', { target: () => new THREE.Vector3(0, Y + HF, S.e.z * 0.3), r: 0.45, th: -1.3, ph: 1.45 });
  update();
}
