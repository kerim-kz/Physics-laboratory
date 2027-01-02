// Тұрақты ток электрқозғалтқышы: магнит өрісінде тогы бар рамкаға Ампер күштері F = N·B·I·l әсер етеді, олар айналдырушы момент
// M = N·B·I·S·|cos α| тудырады; коллектор (жарты сақиналар) әр жарты айналымда рамкадағы ток бағытын ауыстырады (physics.js: motorStep).
// Ток көзі тұрақты ток береді деп алынған; N = 20, l = 6 см, w = 4 см; инерция моменті мен үйкеліс — болжамды мәндер.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { MOTOR, motorStep, motorOmegaAvg } from '../physics.js';

export const meta = {
  title: 'Тұрақты ток электрқозғалтқышы',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.12, 0.04), r: 0.7, th: 0.45, ph: 0.92 },
  tip: 'Ток күшін не магнит өрісін өзгерт — айналу жылдамдығы қалай өзгереді? · «Баяу» жылдамдықпен коллектордың ток бағытын ауыстыруын бақыла',
};
const Y = TABLE_Y, AX = Y + 0.14, { N, l: L, w: WF } = MOTOR;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'I', label: 'Ток күші I', min: 0, max: 3, step: 0.25, value: 1.5, unit: 'А', digits: 2 },
    { type: 'range', key: 'B', label: 'Магнит индукциясы B', min: 0.1, max: 1, step: 0.05, value: 0.5, unit: 'Тл', digits: 2 },
    { type: 'check', key: 'rev', label: 'Ток бағытын ауыстыру', value: false },
  ]);
  const S = { a: 0.3, w: 0, M: 0, t: 0 };
  lab.readouts([
    { key: 'F', label: 'Бүйірге әсер ететін Ампер күші F = NBIl', unit: 'Н', digits: 3 },
    { key: 'M', label: 'Айналдырушы момент M = NBIS·|cos α|', unit: 'мН·м', digits: 2 },
    { key: 'n', label: 'Айналу жиілігі', unit: 'айн/с', digits: 2 },
    { key: 'na', label: 'Орнаққан жиілік (теория)', unit: 'айн/с', digits: 2 },
    { key: 'dir', label: 'Айналу бағыты (алдынан)' },
  ], () => ({ F: N * P.B * P.I * L, M: S.M * 1e3, n: Math.abs(S.w) / (2 * Math.PI), na: motorOmegaAvg(P.B, P.I) / (2 * Math.PI), dir: Math.abs(S.w) < 0.05 ? 'тұр' : S.w < 0 ? 'сағат тілімен' : 'сағат тіліне қарсы' }));
  lab.charts();
  const chM = lab.chart({ title: 'Айналдырушы момент M(t)', x: { label: 't, с', window: 4 }, y: { label: 'M, мН·м', min: 0, minSpan: 10 }, series: [{ name: 'M', color: '#e0761b', width: 2 }] });
  const chW = lab.chart({ title: 'Айналу жиілігі n(t)', x: { label: 't, с', window: 10 }, y: { label: 'n, айн/с', min: 0, minSpan: 2 }, series: [{ name: 'n', color: '#1f5fd1', width: 2 }, { name: 'теория (орнаққан)', color: '#8a94a0', width: 1.5, dash: [5, 4] }] });
  lab.note('Магнит өрісіндегі тогы бар өткізгішке Ампер күші әсер етеді: F = BIl (бағыты — сол қол ережесі бойынша). Рамканың екі бүйіріндегі токтар қарама-қарсы, сондықтан күштер де қарама-қарсы — олар рамканы айналдырады. Рамка жазықтығы өріске перпендикуляр болғанда момент нөлге тең: дәл осы кезде коллектор (екі жарты сақина мен щеткалар) рамкадағы ток бағытын ауыстырады, сондықтан момент әрқашан бір бағытта әсер етіп, қозғалтқыш үздіксіз айналады. Ток бағытын не магнит полюстерін ауыстырса, айналу бағыты өзгереді.');

  // ---------- магниттер ----------
  const GAP = 0.13;
  for (const [sx, col, txt] of [[-1, 0xd2382b, 'N'], [1, 0x1f5fd1, 'S']]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.075, 0.1), lab.MAT.painted(col, 0.4)); m.position.set(sx * (GAP / 2 + 0.03), AX, 0); lab.add(m);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, AX - 0.0375 - Y, 0.1), lab.MAT.painted(0x3a4249, 0.5)); st.position.set(sx * (GAP / 2 + 0.03), (Y + AX - 0.0375) / 2, 0); lab.add(st);
    lab.tag(m, txt, new THREE.Vector3(0, 0.06, 0));
  }
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.012, 0.26), lab.MAT.wood({ tone: [170, 128, 86] })); base.position.set(0, Y + 0.006, 0.04); lab.add(base);
  // өріс сызықтары (N → S)
  for (const y of [-0.025, 0.025]) for (const z of [-0.035, 0.035]) { const a = I.arrow({ color: 0x2b8a3e, radius: 0.0012 }); a.set(new THREE.Vector3(-GAP / 2 + 0.003, AX + y, z), new THREE.Vector3(1, 0, 0), GAP - 0.006); a.group.children.forEach((c) => { c.material = c.material.clone(); c.material.transparent = true; c.material.opacity = 0.55; }); lab.add(a.group); }
  lab.tag(new THREE.Object3D(), 'B', new THREE.Vector3(0.02, AX + 0.06, -0.05));

  // ---------- рамка (ротор) ----------
  const rot = new THREE.Group(); rot.position.set(0, AX, 0); lab.add(rot);
  const cu = lab.MAT.metal('copper');
  const side = (x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.009, L), cu); m.position.set(x, 0, 0); rot.add(m); return m; };
  side(-WF / 2); side(WF / 2);
  for (const z of [-L / 2, L / 2]) { const m = new THREE.Mesh(new THREE.BoxGeometry(WF + 0.009, 0.009, 0.009), cu); m.position.set(0, 0, z); rot.add(m); }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, L + 0.14, 12), lab.MAT.metal('steel')); axle.rotation.x = Math.PI / 2; axle.position.z = 0.03; rot.add(axle);
  // коллектор: екі жарты сақина
  const CZ = L / 2 + 0.045;
  for (const s of [0, 1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.018, 24, 1, false, s * Math.PI + 0.12, Math.PI - 0.24), cu); h.rotation.x = Math.PI / 2; h.position.z = CZ; rot.add(h); }
  const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.0185, 16), lab.MAT.plastic(0x2a2a2a)); ins.rotation.x = Math.PI / 2; ins.position.z = CZ; rot.add(ins);
  // подшипник тіректері
  for (const z of [-L / 2 - 0.03, L / 2 + 0.075]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.012, AX - Y - 0.004, 0.01), lab.MAT.painted(0x5b636b, 0.5)); p.position.set(0, (AX - 0.004 + Y) / 2, z); lab.add(p); }
  // щеткалар
  const brushes = [-1, 1].map((sx) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.008, 0.012), lab.MAT.painted(0x2b2b2b, 0.9)); b.position.set(sx * 0.018, AX, CZ); lab.add(b); return b; });
  lab.tag(brushes[1], 'Коллектор мен щеткалар', new THREE.Vector3(0.03, 0.05, 0.02));
  // ток көзі (тұрақты ток) және амперметр
  const src = new THREE.Group(); src.position.set(-0.22, Y, 0.2); lab.add(src);
  const sb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.08), lab.MAT.painted(0xe7e3d6, 0.5)); sb.position.y = 0.03; src.add(sb);
  const lbl = lab.MAT.drawTexture(512, 256, (c, w, h, I0 = 1.5) => { c.fillStyle = '#1d2226'; c.fillRect(0, 0, w, h); c.fillStyle = '#7dff9a'; c.font = '700 96px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${fmt(I0, 2)} А`, w / 2, h * 0.45); c.fillStyle = '#c9d1d9'; c.font = '600 40px "IBM Plex Sans", sans-serif'; c.fillText('ТҰРАҚТЫ ТОК КӨЗІ', w / 2, h * 0.85); });
  const lm = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.05), new THREE.MeshBasicMaterial({ map: lbl.tex })); lm.position.set(0, 0.03, 0.0405); src.add(lm);
  const am = I.meter({ kind: 'A', max: 3, minor: 0.1, labels: 0.5 }); am.group.position.set(0.22, Y, 0.2); lab.add(am.group);
  const w1 = I.wire({ color: 0xb71c1c }), w2 = I.wire({ color: 0x1d1f22 }), w3 = I.wire({ color: 0x1d1f22 }); [w1, w2, w3].forEach((w) => lab.add(w.group));
  const tp = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.014, 0));
  // ток бағыты мен күш көрсеткіштері (әлемдік координатада)
  const fA = [I.arrow({ color: 0xd2382b, radius: 0.0025 }), I.arrow({ color: 0xd2382b, radius: 0.0025 })]; fA.forEach((a) => lab.add(a.group));
  const iA = [I.arrow({ color: 0xffb21a, radius: 0.0018 }), I.arrow({ color: 0xffb21a, radius: 0.0018 })]; iA.forEach((a) => lab.add(a.group));
  const fT = fA.map(() => lab.tag(new THREE.Object3D(), 'F', new THREE.Vector3())), iT = lab.tag(new THREE.Object3D(), 'I', new THREE.Vector3());
  const zT = lab.tag(rot, '', new THREE.Vector3(0, 0.08, -0.04));

  lab.onStep((dt) => {
    const s = P.rev ? -1 : 1, n = Math.max(1, Math.ceil(dt / 0.002));
    for (let k = 0; k < n; k++) motorStep(S, P.B, P.I, s, dt / n);
    S.t += dt; chM.push(0, S.t, S.M * 1e3); chW.push(0, S.t, Math.abs(S.w) / (2 * Math.PI)); chW.push(1, S.t, motorOmegaAvg(P.B, P.I) / (2 * Math.PI));
  });
  lab.onFrame((dt) => {
    rot.rotation.z = S.a;
    const s = P.rev ? -1 : 1, F = N * P.B * P.I * L;
    // бүйірлердің әлемдегі орны: x = ±(w/2)cos α, y = ±(w/2)sin α; сол жақтағы (x < 0) бүйірде ток +z·s, күш +y·s
    const c = Math.cos(S.a), sn = Math.sin(S.a);
    const pts = [new THREE.Vector3((-WF / 2) * c, AX + (-WF / 2) * sn, 0), new THREE.Vector3((WF / 2) * c, AX + (WF / 2) * sn, 0)];
    pts.forEach((p, i) => {
      const left = p.x < 0 || (Math.abs(p.x) < 1e-6 && i === 0), dirF = new THREE.Vector3(0, left ? s : -s, 0), len = Math.min(0.07, F * 0.08);
      fA[i].group.visible = P.I > 0; fT[i].hidden = !(P.I > 0);
      if (P.I > 0) { fA[i].set(p.clone().add(new THREE.Vector3(0, 0, L / 2 + 0.005)), dirF, len); fT[i].offset.copy(p).add(new THREE.Vector3(0, dirF.y * (len + 0.012), L / 2 + 0.005)); fT[i].set(`F = ${fmt(F, 3)} Н`); }
      iA[i].group.visible = P.I > 0; if (P.I > 0) iA[i].set(p.clone().add(new THREE.Vector3(0, 0.009, left ? -0.02 * s : 0.02 * s)), new THREE.Vector3(0, 0, left ? s : -s), 0.03);
    });
    iT.offset.copy(pts[0]).add(new THREE.Vector3(-0.02, 0.025, 0)); iT.hidden = !(P.I > 0);
    zT.set(Math.abs(c) < 0.12 ? 'M ≈ 0: коллектор ток бағытын ауыстырады' : ''); zT.hidden = Math.abs(c) >= 0.12;
    am.update(P.I, dt); if (lm.userData.I !== P.I) { lbl.redraw(P.I); lm.userData.I = P.I; }
    w1.set(tp(sb).add(new THREE.Vector3(0.03, 0.02, 0)), tp(am.terms[1]), Y);
    w2.set(tp(am.terms[0]), brushes[1].getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0.01, 0, 0)), Y);
    w3.set(brushes[0].getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(-0.01, 0, 0)), tp(sb).add(new THREE.Vector3(-0.03, 0.02, 0)), Y);
  });
  lab.view('Алдынан (ось бойымен)', { target: new THREE.Vector3(0, AX, 0), r: 0.45, th: 0, ph: 1.5 });
  lab.view('Коллектор (жақыннан)', { target: new THREE.Vector3(0, AX, CZ), r: 0.2, th: 0.6, ph: 1.2 });
  lab.play();
}
