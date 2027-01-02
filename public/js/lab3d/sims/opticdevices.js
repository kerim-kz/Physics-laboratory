// Оптикалық аспаптар: лупа, фотоаппарат, проектор. Үшеуі де — жинағыш линза; кескін түрі нәрсенің фокусқа қатысты орнына тәуелді
// (physics.js: thinLens, 1/F = 1/d + 1/f). Фокус аралықтары 2D нұсқадағыдай: лупа 10 см, фотоаппарат 5 см, проектор 8 см.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { thinLens } from '../physics.js';

const DEV = {
  loupe: { name: 'Лупа', F: 10, d: [3, 9], h: 1.5, LX: 0.15, hint: 'Нәрсе фокустың ішінде (d < F): кескін жалған, тура, үлкейтілген — оны көз линза арқылы көреді.' },
  camera: { name: 'Фотоаппарат', F: 5, d: [12, 60], h: 4, LX: 0.3, hint: 'Нәрсе екі фокустан алыс (d > 2F): кескін шын, төңкерілген, кішірейтілген — матрицада (сенсорда).' },
  projector: { name: 'Проектор', F: 8, d: [8.5, 15], h: 1.2, LX: -0.55, hint: 'Слайд F пен 2F аралығында: кескін шын, төңкерілген, үлкейтілген — экранда.' },
};
const CM = 0.01, Z = 0.05, AX = 0.2;

export const meta = {
  title: 'Оптикалық аспаптар: лупа, фотоаппарат, проектор',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.2, 0.05), r: 1.35, th: 0.1, ph: 1.38 },
  tip: 'Аспапты таңда да, нәрсенің қашықтығын өзгерт · кескін қай жерде, қандай болатынын бақыла',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'dev', label: 'Аспап', value: 'camera', options: Object.keys(DEV).map((k) => [k, DEV[k].name]) },
    { type: 'range', key: 'k', label: 'Нәрсенің қашықтығы (аспап шегінде)', min: 0, max: 100, step: 1, value: 50, unit: '%', digits: 0 },
    { type: 'check', key: 'rays', label: 'Сипаттамалық сәулелерді көрсету', value: true },
  ], (k) => { if (k === 'dev') { build(); update(); lab.fly(camFor()); } else update(); });
  const D = () => DEV[P.dev];
  const calc = () => { const dv = D(), d = dv.d[0] + ((dv.d[1] - dv.d[0]) * P.k) / 100, c = thinLens(dv.F * CM, d * CM); return { F: dv.F, d, f: c.f / CM, G: c.G, real: c.real }; };
  lab.readouts([
    { key: 'F', label: 'Фокус аралығы F', unit: 'см', digits: 1 },
    { key: 'd', label: 'Нәрседен линзаға дейін d', unit: 'см', digits: 1 },
    { key: 'f', label: 'Линзадан кескінге дейін f', unit: 'см', digits: 1 },
    { key: 'G', label: 'Ұлғайту Γ = |f|/d', digits: 2 },
    { key: 'kind', label: 'Кескін' },
    { key: 'pos', label: 'Нәрсенің орны' },
  ], () => {
    const c = calc(), G = Math.abs(c.f / c.d);
    return { F: c.F, d: c.d, f: c.f, G, kind: (c.real ? 'шын, төңкерілген, ' : 'жалған, тура, ') + (G > 1 ? 'үлкейтілген' : 'кішірейтілген'), pos: c.d < c.F ? 'd < F (фокус ішінде)' : c.d < 2 * c.F ? 'F < d < 2F' : 'd > 2F' };
  });
  lab.charts();
  const ch = lab.chart({ title: 'Ұлғайтудың нәрсе қашықтығына тәуелділігі Γ(d)', x: { label: 'd, см', min: 0 }, y: { label: 'Γ', min: 0, minSpan: 2 }, series: [{ name: 'Γ = |F/(d − F)|', color: '#8a94a0', width: 2 }, { name: 'аспаптың жұмыс аралығы', color: '#1f5fd1', width: 4 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  lab.note('Лупа, фотоаппарат және проектор — бір ғана жинағыш линзаның үш түрлі қолданысы. Нәрсе фокустың ішінде болса (d < F), сынған сәулелер тарайды, ал олардың созындылары тура, үлкейтілген жалған кескін береді — лупа осылай жұмыс істейді. Нәрсе 2F-тен алыс болса, кескін шын, төңкерілген, кішірейтілген және F пен 2F аралығында түзіледі — фотоаппарат. Нәрсе F пен 2F аралығында болса, кескін 2F-тен ары, үлкейтілген — проектор. Ұлғайту Γ = |f|/d = |F/(d − F)|.');

  // ---------- скамья ----------
  const Y0 = TABLE_Y;
  const bench = I.opticalBench({ L: 1.7 }); bench.group.position.set(0, Y0, Z); lab.add(bench.group);
  const yA = Y0 + bench.top + AX;
  const mkRider = () => { const r = I.rider(AX); r.group.position.y = Y0 + bench.top - 0.03; r.group.position.z = Z; lab.add(r.group); return r; };
  const rObj = mkRider(), rLens = mkRider(), rImg = mkRider();
  const obj = I.lightObject(); lab.add(obj.group);
  const scr = I.screen({ w: 0.36, h: 0.3 }); lab.add(scr.group);
  const ghost = new THREE.Group(); lab.add(ghost);
  const rays = [0, 1, 2].map(() => [I.beam({ color: 0xffc83a, radius: 0.0008 }), I.beam({ color: 0xffc83a, radius: 0.0008 }), I.beam({ color: 0xffe9a8, radius: 0.0005 })]);
  rays.flat().forEach((b) => lab.add(b.group));
  const fpts = [-2, -1, 1, 2].map((k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.004, 12, 8), new THREE.MeshBasicMaterial({ color: 0xd2382b })); lab.add(m); return { k, m, t: lab.tag(m, k === -1 || k === 1 ? 'F' : '2F', new THREE.Vector3(0, -0.02, 0)) }; });
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, 1.7, 6), new THREE.MeshBasicMaterial({ color: 0x5b6670 })); axis.rotation.z = Math.PI / 2; axis.position.set(0, yA, Z); lab.add(axis);
  // фотоаппарат корпусы (жартылай мөлдір), матрица
  const body = new THREE.Mesh(new THREE.BoxGeometry(1, 0.12, 0.12), new THREE.MeshStandardMaterial({ color: 0x26292d, transparent: true, opacity: 0.35, roughness: 0.5, depthWrite: false })); lab.add(body);
  const sensor = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.06), new THREE.MeshStandardMaterial({ color: 0x3a6fb0, roughness: 0.3, metalness: 0.4, side: THREE.DoubleSide })); sensor.rotation.y = -Math.PI / 2; lab.add(sensor);
  const bodyTag = lab.tag(body, 'Фотоаппарат (корпусы мөлдір көрсетілген)', new THREE.Vector3(0, 0.1, 0));
  // проектор шамы
  const lampBox = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.12), lab.MAT.painted(0x3a4249, 0.5)); lab.add(lampBox);
  // лупаға қарайтын көз
  const eye = new THREE.Group(); lab.add(eye);
  const eb = new THREE.Mesh(new THREE.SphereGeometry(0.016, 24, 16), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.4 })); eye.add(eb);
  const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 16, 12), new THREE.MeshStandardMaterial({ color: 0x3f6d8c, roughness: 0.3 })); iris.position.x = -0.011; eye.add(iris);
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 12, 8), new THREE.MeshBasicMaterial({ color: 0x050505 })); pupil.position.x = -0.016; eye.add(pupil);
  const eyeTag = lab.tag(eye, 'Көз', new THREE.Vector3(0, 0.03, 0));
  const imgTag = lab.tag(new THREE.Object3D(), '', new THREE.Vector3());
  const hintTag = lab.tag(new THREE.Object3D(), '', new THREE.Vector3(0, TABLE_Y + 0.52, Z));
  let lens = null;

  function build() {
    const dv = D();
    if (lens) lab.scene.remove(lens.group);
    lens = I.lensModel(lab.quality, { F: dv.F * CM, conv: true, D: 0.05 }); lens.group.position.set(dv.LX, yA, Z); lab.add(lens.group);
    rLens.group.position.x = dv.LX;
    const r0 = thinLens(dv.F * CM, dv.d[0] * CM), r1 = thinLens(dv.F * CM, dv.d[1] * CM);
    const th = [], wk = []; for (let d = 0.5; d <= Math.max(2.5 * dv.F, dv.d[1] * 1.15); d += 0.1) { if (Math.abs(d - dv.F) < 0.15) { th.push([d, NaN]); continue; } th.push([d, Math.abs(dv.F / (d - dv.F))]); }
    for (let d = dv.d[0]; d <= dv.d[1] + 1e-9; d += (dv.d[1] - dv.d[0]) / 60) wk.push([d, Math.abs(dv.F / (d - dv.F))]);
    const ymax = Math.min(20, Math.max(2, ...wk.map((p) => p[1])) * 1.2);
    ch.config({ x: { label: 'd, см', min: 0, max: th[th.length - 1][0] }, y: { label: 'Γ', min: 0, max: ymax } });
    ch.set(0, th.map(([x, y]) => [x, y > ymax * 1.5 ? NaN : y])); ch.set(1, wk);
    void r0; void r1;
    hintTag.set(dv.hint);
  }
  function camFor() {
    const dv = D();
    if (P.dev === 'camera') return { target: new THREE.Vector3(dv.LX - 0.17, yA, Z), r: 0.75, th: -0.25, ph: 1.35 };
    if (P.dev === 'projector') return { target: new THREE.Vector3(-0.2, yA - 0.03, Z), r: 1.05, th: -0.55, ph: 1.4 };
    return { target: new THREE.Vector3(dv.LX - 0.06, yA + 0.03, Z), r: 0.5, th: -0.2, ph: 1.4 };
  }
  function setRay(b, p, q, on, I0 = 0.9) { if (on) b.set(p, q, I0); else b.group.visible = false; }
  function update() {
    const dv = D(), c = calc(), LX = dv.LX, F = dv.F * CM, d = c.d * CM, f = c.f * CM, h = dv.h * CM, G = c.G;
    const W = (x, y) => new THREE.Vector3(LX + x, yA + y, Z);
    obj.setH(h); obj.group.position.set(LX - d, yA, Z); rObj.group.position.x = LX - d;
    fpts.forEach((p) => { p.m.position.copy(W(p.k * F, 0)); p.t.hidden = false; });
    const cam = P.dev === 'camera', proj = P.dev === 'projector', lp = P.dev === 'loupe';
    body.visible = cam; sensor.visible = cam; bodyTag.hidden = !cam; lampBox.visible = proj; eye.visible = lp; eyeTag.hidden = !lp;
    scr.group.visible = proj; rImg.group.visible = proj || cam;
    if (cam) { body.scale.x = f + 0.03; body.position.set(LX + (f + 0.03) / 2 - 0.01, yA, Z); sensor.position.copy(W(f + 0.001, 0)); rImg.group.position.x = LX + f; }
    if (proj) { scr.group.position.copy(W(f, 0)); rImg.group.position.x = LX + f; lampBox.position.set(LX - d - 0.07, yA, Z); }
    if (lp) eye.position.copy(W(0.06, 0));
    obj.group.children[0].visible = !lp; // лупада нәрсенің қорабы жалған кескінді жаппасын
    // кескін «елесі» — «F» әрпі Γ есе ұлғайтылған
    while (ghost.children.length) ghost.remove(ghost.children[0]);
    const far = c.real ? f > 1.4 : Math.abs(f) > 0.75;
    if (!far) {
      const m = new THREE.MeshBasicMaterial({ color: c.real ? 0xff8a00 : 0xffd27a, transparent: true, opacity: c.real ? 1 : 0.6, depthWrite: false });
      const t = Math.max(0.002, h * 0.14);
      for (const [z0, y0, zw, yh] of [[-t / 2, 0, t, h], [-t / 2, h - t, h * 0.55, t], [-t / 2, h * 0.55 - t / 2, h * 0.38, t]]) {
        const bx = new THREE.Mesh(new THREE.BoxGeometry(0.003, Math.abs(yh * G), Math.abs(zw * G)), m);
        bx.position.set(LX + f - (proj ? 0.004 : 0), yA + G * (y0 + yh / 2), Z + G * (z0 + zw / 2)); bx.userData.shadow = false; ghost.add(bx);
      }
    }
    imgTag.hidden = false; imgTag.offset.copy(far ? W(lp ? -0.55 : 0.6, 0.12) : W(f, Math.max(G * h, 0) + 0.025));
    imgTag.set(far ? 'Кескін өте алыста (|f| > 75 см)' : c.real ? `шын кескін, Γ = ${fmt(Math.abs(G), 2)}` : `жалған кескін, Γ = ${fmt(Math.abs(G), 2)}`);
    // сипаттамалық сәулелер
    const P0 = W(-d, h), xEnd = c.real ? f : 0.25, yI = G * h;
    [[h, (x) => h - (h / F) * x], [0, (x) => (-h / d) * x], [(h * F) / (F - d), () => (h * F) / (F - d)]].forEach(([y1, yOut], i) => {
      const [bIn, bOut, bVirt] = rays[i];
      const on = P.rays && Math.abs(y1) < 0.03;
      setRay(bIn, P0, W(0, y1), on); setRay(bOut, W(0, y1), W(xEnd, yOut(xEnd)), on);
      setRay(bVirt, W(0, y1), W(f, yI), on && !c.real && !far, 0.35);
    });
    ch.set(2, [[c.d, Math.abs(G)]]);
  }
  lab.view('Линза мен кескін (жақыннан)', { target: () => new THREE.Vector3(D().LX + (calc().real ? calc().f * CM / 2 : -0.05), yA, Z), r: 0.5, th: 0.35, ph: 1.35 });
  build(); update(); lab.fly(camFor());
}
