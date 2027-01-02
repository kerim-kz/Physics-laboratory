// Өткізгіштің кедергісі R = ρl/S және сырғытпалы реостат (physics.js: RHO_W, rheoCircuit).
// Тізбек: ток көзі 6 В → амперметр → реостат → шам (6 Ом) → ток көзі; вольтметр шамға параллель. Шам кедергісі тұрақты деп алынған.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { RHO_W, rheoCircuit } from '../physics.js';

const Y = TABLE_Y;
export const meta = {
  title: 'Өткізгіш кедергісі және реостат',
  view: { target: new THREE.Vector3(0, Y + 0.05, 0.02), r: 1.25, th: 0, ph: 0.95 },
  tip: 'Реостаттың сырғытпасын тышқанмен жылжыт: ток және шамның жарықтылығы қалай өзгереді? · Сымның материалын, ұзындығын, қимасын да өзгерт',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'x', label: 'Реостат сырғытпасы (тізбекке қосылған орам үлесі)', min: 0, max: 100, step: 1, value: 50, unit: '%', digits: 0 },
    { type: 'select', key: 'mat', label: 'Реостат сымының материалы', value: 'nichrome', options: Object.keys(RHO_W).map((k) => [k, `${RHO_W[k][0]} (ρ = ${String(RHO_W[k][1]).replace('.', ',')} Ом·мм²/м)`]) },
    { type: 'range', key: 'l', label: 'Сымның толық ұзындығы l', min: 1, max: 10, step: 0.5, value: 5, unit: 'м', digits: 1 },
    { type: 'range', key: 's', label: 'Сымның көлденең қимасы S', min: 0.1, max: 1, step: 0.05, value: 0.5, unit: 'мм²', digits: 2 },
  ], () => update());
  const c = () => rheoCircuit(P.mat, P.l, P.s, P.x / 100);
  lab.readouts([
    { key: 'Rmax', label: 'Реостаттың толық кедергісі ρl/S', unit: 'Ом', digits: 2 },
    { key: 'Rr', label: 'Тізбекке қосылған бөлігі', unit: 'Ом', digits: 2 },
    { key: 'I', label: 'Ток күші I = U/(R_шам + R_р)', unit: 'А', digits: 3 },
    { key: 'Ul', label: 'Шамдағы кернеу', unit: 'В', digits: 2 },
    { key: 'Pl', label: 'Шамның қуаты', unit: 'Вт', digits: 2 },
  ], () => c());
  lab.charts();
  const ch = lab.chart({ title: 'Ток күшінің сырғытпа орнына тәуелділігі', x: { label: 'тізбекке қосылған орам, %', min: 0, max: 100 }, y: { label: 'I, А', min: 0, max: 1.05 }, series: [{ name: 'I(x)', color: '#1f5fd1', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  lab.note('Өткізгіштің кедергісі оның ұзындығына тура, көлденең қимасының ауданына кері пропорционал және материалына тәуелді: R = ρl/S. Меншікті кедергісі үлкен қорытпалар (нихром, константан) реостаттар мен қыздырғыштарда, ал мыс пен алюминий — сымдарда қолданылады. Реостат — керамикалық түтікке оралған сым; сырғытпа тізбекке қосылған орамдардың санын (сымның ұзындығын) өзгертеді. Қосылған ұзындық артса, кедергі өседі, ток азаяды, шам күңгірттенеді. Мыс сым реостат үшін жарамсыз: оның кедергісі тым аз, ток іс жүзінде өзгермейді.');

  // ---------- ток көзі, шам, реостат, аспаптар ----------
  const ps = I.powerSupply(); ps.group.position.set(-0.32, Y, -0.12); ps.group.rotation.y = 0.25; lab.add(ps.group); ps.setU(6);
  const lamp = I.lamp(); lamp.group.position.set(0.3, Y, -0.1); lab.add(lamp.group); lab.tag(lamp.group, 'Шам (6 В, 6 Ом)', new THREE.Vector3(0, 0.13, 0));
  const rh = I.rheostat({ Rmax: 11 }); rh.group.position.set(0.0, Y, 0.1); rh.group.scale.setScalar(1.3); lab.add(rh.group);
  const coil = rh.group.children[3];
  const rT = lab.tag(rh.group, '', new THREE.Vector3(0, 0.12, 0));
  const am = I.meter({ kind: 'A', max: 1, minor: 0.02, labels: 0.2 }); am.group.position.set(-0.26, Y, 0.24); am.group.rotation.y = 0.2; lab.add(am.group);
  const vm = I.meter({ kind: 'V', max: 6, minor: 0.1, labels: 1 }); vm.group.position.set(0.28, Y, 0.24); vm.group.rotation.y = -0.2; lab.add(vm.group);
  lab.tag(am.group, 'Амперметр', new THREE.Vector3(0, 0.16, 0)); lab.tag(vm.group, 'Вольтметр (шамда)', new THREE.Vector3(0, 0.16, 0));
  lab.draggable(rh.slider, { normal: new THREE.Vector3(0, 1, 0), onDrag(p) { const u = ((p.x - rh.group.position.x) / 1.3 + rh.L / 2) / rh.L; const v = Math.round(Math.min(1, Math.max(0, u)) * 100); if (v !== P.x) { lab.setP('x', v); P.x = v; update(); } } });
  // ток бағытын көрсететін бөлшектер (орамдағы қосылған бөлік)
  const W = [0, 1, 2, 3, 4, 5].map((i) => { const w = I.wire({ color: i >= 4 ? 0x1f5fb0 : i === 3 ? 0x1d1f22 : 0xb71c1c, slack: 1.2, radius: 0.0016 }); lab.add(w.group); return w; });
  const tp = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.014, 0));
  function wires() {
    W[0].set(tp(ps.terms[1]), tp(am.terms[1]), Y); W[1].set(tp(am.terms[0]), tp(rh.terms[0]), Y); W[2].set(tp(rh.terms[1]), tp(lamp.terms[0]), Y); W[3].set(tp(lamp.terms[1]), tp(ps.terms[0]), Y);
    W[4].set(tp(lamp.terms[0]).add(new THREE.Vector3(0, 0.006, 0)), tp(vm.terms[1]), Y); W[5].set(tp(lamp.terms[1]).add(new THREE.Vector3(0, 0.006, 0)), tp(vm.terms[0]), Y);
  }
  const hot = new THREE.Mesh(new THREE.CylinderGeometry(0.0195, 0.0195, 1, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.0, depthWrite: false })); hot.rotation.z = Math.PI / 2; rh.group.add(hot);
  function update() {
    const r = c(); rh.set(P.x / 100); coil.material = lab.MAT.metal(P.mat === 'cu' ? 'copper' : P.mat === 'al' ? 'aluminum' : 'steel'); if (P.mat === 'nichrome' || P.mat === 'const') { coil.material = coil.material.clone(); coil.material.color.set(RHO_W[P.mat][2]); }
    rT.set(`Реостат: R = ρl/S = ${fmt(r.Rmax, 2)} Ом; қосылғаны ${fmt(r.Rr, 2)} Ом`);
    lamp.glow(r.Pl * 0.5);
    const L = rh.L * P.x / 100; hot.scale.y = Math.max(0.001, L); hot.position.set(-rh.L / 2 + L / 2, 0.05, 0); hot.material.opacity = Math.min(0.35, r.I * r.I * r.Rr * 0.08);
    const a = []; for (let x = 0; x <= 100; x += 1) a.push([x, rheoCircuit(P.mat, P.l, P.s, x / 100).I]); ch.set(0, a); ch.set(1, [[P.x, r.I]]);
  }
  lab.onFrame((dt) => { const r = c(); am.update(r.I, dt); vm.update(r.Ul, dt); wires(); });
  lab.view('Реостат (жақыннан)', { target: new THREE.Vector3(0, Y + 0.07, 0.1), r: 0.4, th: 0, ph: 1.15 });
  update();
}
