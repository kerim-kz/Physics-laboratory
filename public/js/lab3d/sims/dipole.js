// Электрмагниттік толқынның шығарылуы және қабылдануы: ашық тербелмелі контур (Герц вибраторы) толқын шығарады.
// E векторы антеннаға параллель (тік), B векторы оған және таралу бағытына перпендикуляр. Қабылдағыш антеннадағы ЭҚК ∝ E·cos α,
// мұндағы α — антенна мен E арасындағы бұрыш. Тербеліс көрнекілік үшін 10⁸ есе баяулатылған (нақты жиілік 100 МГц, λ = 3 м).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';

export const meta = {
  title: 'Электрмагниттік толқынның шығарылуы мен қабылдануы',
  view: { target: new THREE.Vector3(0.02, TABLE_Y + 0.2, 0), r: 1.35, th: 0.4, ph: 1.25 },
  tip: 'Антеннадағы зарядтар тербеліп, кеңістікке толқын таралады · қабылдағыш антеннаны бұрып көр: ол E векторына параллель болғанда шам ең жарық жанады',
};
const Y = TABLE_Y, AY = Y + 0.2, X0 = -0.55, X1 = 0.5, LAM = 0.35, NA = 36;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'f', label: 'Тербеліс жиілігі (баяулатылған)', min: 0.3, max: 1.5, step: 0.1, value: 0.6, unit: 'Гц', digits: 1 },
    { type: 'range', key: 'ang', label: 'Қабылдағыш антеннаның бұрышы α', min: 0, max: 90, step: 5, value: 0, unit: '°', digits: 0 },
    { type: 'check', key: 'B', label: 'B векторын көрсету', value: true },
  ], () => {});
  const S = { t: 0, sig: 0 };
  lab.readouts([
    { key: 'sig', label: 'Қабылдағыштағы сигнал амплитудасы (cos α)', digits: 2 },
    { key: 'lam', label: 'Толқын ұзындығы λ = c/ν (нақты 100 МГц үшін)', unit: 'м', digits: 1 },
    { key: 'e', label: 'Қабылдағыштағы лездік сигнал', digits: 2 },
  ], () => ({ sig: Math.abs(Math.cos((P.ang * Math.PI) / 180)), lam: 3e8 / 1e8, e: S.sig }));
  lab.charts();
  const ch = lab.chart({ title: 'Қабылдағыштағы сигнал', x: { label: 't, с', min: 0, window: 10 }, y: { label: 'ЭҚК (салыстырмалы)', min: -1.1, max: 1.1 }, series: [{ name: 'ЭҚК', color: '#0b8a7a', width: 2 }] });
  lab.note('Вибратордың иіндеріндегі зарядтар тербелгенде олардың айналасындағы электр өрісі мен магнит өрісі бір-бірін тудырып, кеңістікке жарық жылдамдығымен таралады. Электрмагниттік толқын көлденең: E, B және таралу бағыты v өзара перпендикуляр. Қабылдағыш антенна E векторына параллель болса, ондағы электрондарды өріс ең күшті тербетеді — шам ең жарық жанады; перпендикуляр болса, сигнал жоқ.');

  // ---------- тарату антеннасы (Герц вибраторы) ----------
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.02, 32), lab.MAT.painted(0x2b3138, 0.6)); st.position.set(X0 - 0.03, Y + 0.01, 0); lab.add(st);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, AY - Y - 0.02, 12), lab.MAT.plastic(0xf2f0e8)); pole.position.set(X0 - 0.03, (Y + AY) / 2, 0); lab.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 0.012), lab.MAT.plastic(0xf2f0e8)); arm.position.set(X0 - 0.01, AY, 0); lab.add(arm);
  const rods = [1, -1].map((s) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 16), lab.MAT.metal('brass')); r.position.set(X0, AY + s * 0.08, 0); lab.add(r); const b = new THREE.Mesh(new THREE.SphereGeometry(0.008, 20, 14), lab.MAT.metal('brass')); b.position.set(X0, AY + s * 0.005, 0); lab.add(b); return b; });
  lab.tag(rods[0], 'Тарату антеннасы (Герц вибраторы)', new THREE.Vector3(0, 0.2, 0));
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.004, 12, 8), new THREE.MeshBasicMaterial({ color: 0xbfe4ff, transparent: true, opacity: 0.9 })); spark.position.set(X0, AY, 0); lab.add(spark);
  const qT = new THREE.Mesh(new THREE.SphereGeometry(0.011, 16, 12), new THREE.MeshBasicMaterial({ color: 0xd2382b, transparent: true, opacity: 0.55 })), qB = new THREE.Mesh(new THREE.SphereGeometry(0.011, 16, 12), new THREE.MeshBasicMaterial({ color: 0x1f5fd1, transparent: true, opacity: 0.55 })); lab.add(qT, qB);
  // ---------- толқын: E (тік, қызыл) және B (көлденең, көк) ----------
  const eA = [], bA = [];
  for (let i = 0; i < NA; i++) { const e = I.arrow({ color: 0xd2382b, radius: 0.0022 }), b = I.arrow({ color: 0x1f5fd1, radius: 0.002 }); lab.add(e.group, b.group); eA.push(e); bA.push(b); }
  const NW = 240, eG = new THREE.BufferGeometry(), bG = new THREE.BufferGeometry(); eG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NW * 3), 3)); bG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NW * 3), 3));
  const eL = new THREE.Line(eG, new THREE.LineBasicMaterial({ color: 0xd2382b })), bL = new THREE.Line(bG, new THREE.LineBasicMaterial({ color: 0x1f5fd1 })); eL.frustumCulled = bL.frustumCulled = false; lab.add(eL, bL);
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.001, X1 - X0, 6), new THREE.MeshBasicMaterial({ color: 0x8a94a0 })); axis.rotation.z = Math.PI / 2; axis.position.set((X0 + X1) / 2, AY, 0); lab.add(axis);
  const vA = I.arrow({ color: 0x0b8a7a, radius: 0.003 }); lab.add(vA.group); vA.set(new THREE.Vector3(X1 - 0.15, AY - 0.16, 0), new THREE.Vector3(1, 0, 0), 0.1);
  const vAnc = new THREE.Object3D(); vAnc.position.set(X1 - 0.02, AY - 0.14, 0); lab.scene.add(vAnc); lab.tag(vAnc, 'таралу бағыты, v = c', new THREE.Vector3());
  const eTag = lab.tag(eA[8].group, 'E', new THREE.Vector3()), bTag = lab.tag(bA[8].group, 'B', new THREE.Vector3());
  // λ белгісі
  const lamBar = new THREE.Mesh(new THREE.BoxGeometry(LAM, 0.002, 0.002), new THREE.MeshBasicMaterial({ color: 0x5b6670 })); lamBar.position.set(X0 + 0.1 + LAM / 2, AY + 0.15, 0); lab.add(lamBar);
  lab.tag(lamBar, 'λ', new THREE.Vector3(0, 0.02, 0));
  // ---------- қабылдағыш ----------
  const RX = X1 + 0.08;
  const rs = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.02, 32), lab.MAT.painted(0x2b3138, 0.6)); rs.position.set(RX, Y + 0.01, 0); lab.add(rs);
  const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, AY - Y - 0.02, 12), lab.MAT.plastic(0xf2f0e8)); rp.position.set(RX, Y + (AY - Y - 0.02) / 2 + 0.01, 0.0); lab.add(rp);
  const rec = new THREE.Group(); rec.position.set(RX, AY, 0.014); lab.add(rec);
  for (const s of [1, -1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 16), lab.MAT.metal('brass')); r.position.y = s * 0.072; rec.add(r); }
  const bulbM = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xffc04a, emissiveIntensity: 0, transparent: true, opacity: 0.85, roughness: 0.2 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.009, 20, 14), bulbM); rec.add(bulb);
  const bl = new THREE.PointLight(0xffc04a, 0, 0.5, 2); rec.add(bl);
  lab.tag(rec, 'Қабылдағыш антенна (ортасында шам)', new THREE.Vector3(0, 0.17, 0));
  lab.onStep((dt) => { S.t += dt; });
  let lastH = 0;
  lab.onFrame(() => {
    const w = 2 * Math.PI * P.f, t = S.t, k = (2 * Math.PI) / LAM, q = Math.sin(w * t), rang = (P.ang * Math.PI) / 180;
    qT.position.set(X0, AY + 0.06 * Math.sign(q) + 0.01 * q, 0); qB.position.set(X0, AY - 0.06 * Math.sign(q) - 0.01 * q, 0);
    qT.scale.setScalar(0.4 + Math.abs(q)); qB.scale.setScalar(0.4 + Math.abs(q)); qT.material.color.setHex(q > 0 ? 0xd2382b : 0x1f5fd1); qB.material.color.setHex(q > 0 ? 0x1f5fd1 : 0xd2382b);
    spark.visible = Math.abs(Math.cos(w * t)) > 0.92;
    const A0 = 0.09;
    for (let i = 0; i < NA; i++) {
      const x = X0 + 0.03 + ((X1 - X0 - 0.05) * i) / (NA - 1), ph = k * (x - X0) - w * t, amp = Math.cos(ph) * A0 * Math.min(1, (x - X0) / 0.08);
      eA[i].set(new THREE.Vector3(x, AY, 0), new THREE.Vector3(0, amp, 0), 1); bA[i].set(new THREE.Vector3(x, AY, 0), new THREE.Vector3(0, 0, amp * 0.8), 1);
      bA[i].group.visible = P.B && Math.abs(amp) > 0.01;
    }
    const ea = eG.attributes.position.array, ba = bG.attributes.position.array;
    for (let i = 0; i < NW; i++) { const x = X0 + 0.03 + ((X1 - X0 - 0.05) * i) / (NW - 1), amp = Math.cos(k * (x - X0) - w * t) * A0 * Math.min(1, (x - X0) / 0.08); ea[i * 3] = x; ea[i * 3 + 1] = AY + amp; ea[i * 3 + 2] = 0; ba[i * 3] = x; ba[i * 3 + 1] = AY; ba[i * 3 + 2] = amp * 0.8; }
    eG.attributes.position.needsUpdate = true; bG.attributes.position.needsUpdate = true; bL.visible = P.B;
    eTag.offset.set(0, 0.11, 0); bTag.offset.set(0, 0, 0.1); bTag.hidden = !P.B;
    rec.rotation.x = rang;
    S.sig = Math.cos(k * (RX - X0) - w * t) * Math.cos(rang);
    bulbM.emissiveIntensity = 3 * Math.abs(S.sig); bl.intensity = 0.4 * Math.abs(S.sig);
    if (t - lastH > 0.05) { lastH = t; ch.push(0, t, S.sig); }
  });
  lab.view('Қабылдағыш', { target: new THREE.Vector3(RX, AY, 0), r: 0.45, th: 1.25, ph: 1.35 });
  lab.play();
}
