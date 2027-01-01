// Көлбеу жазықтық: 1 м ағаш тақтаның бір ұшы үстелде (топсада), екінші ұшы штатив лапкасына сүйенген.
// Дене сырғанайды, егер mg sin α > μ mg cos α (tg α > μ); сонда a = g(sin α − μ cos α), жолдың соңына t = √(2s/a).
// Тыныштық үйкелісінің коэффициенті сырғанау коэффициентіне тең деп алынған (2D нұсқадағыдай).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH, inclineAccel } from '../physics.js';

export const meta = {
  title: 'Көлбеу жазықтық',
  view: { target: new THREE.Vector3(0.05, TABLE_Y + 0.25, 0.05), r: 1.45, th: 0.18, ph: 1.32 },
  tip: 'Тақтаның жоғарғы ұшын тышқанмен көтер не түсір (бұрыш өзгереді) · денені тақта бойымен жоғары сүйреп қайта жібер',
};
const L = 1.0, PT = 0.018, PW = 0.16, S0 = 0.04, BW = 0.1, BH = 0.045, STOP = 0.03, M_BLOCK = 0.3;
const TRAVEL = L - S0 - BW - STOP; // дененің жүретін жолы, м

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'angle', label: 'Көлбеулік бұрышы α', min: 0, max: 60, step: 1, value: 30, unit: '°', digits: 0 },
    { type: 'range', key: 'mu', label: 'Үйкеліс коэффициенті μ', min: 0, max: 1, step: 0.05, value: 0.3, digits: 2 },
    { type: 'range', key: 'm', label: 'Дене массасы m', min: 0.5, max: 10, step: 0.5, value: 2, unit: 'кг', digits: 1 },
    { type: 'check', key: 'comp', label: 'Ауырлық күшінің құраушыларын көрсету', value: true },
  ], changed);
  lab.readouts([
    { key: 'state', label: 'Күйі' },
    { key: 'acc', label: 'Үдеу a', unit: 'м/с²', digits: 2 },
    { key: 'N', label: 'Тіректің реакция күші N', unit: 'Н', digits: 2 },
    { key: 'Ffr', label: 'Үйкеліс күші', unit: 'Н', digits: 2 },
    { key: 'Fpar', label: 'mg sin α', unit: 'Н', digits: 2 },
    { key: 'tg', label: 'tg α', digits: 2 },
    { key: 's', label: 'Жүрілген жол s', unit: 'м', digits: 3 },
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 2 },
    { key: 'tb', label: `Төменге жету уақыты √(2s/a), s = ${fmt(TRAVEL, 2)} м`, unit: 'с', digits: 2 },
  ], read);
  lab.charts();
  const chA = lab.chart({ title: 'Үдеудің бұрышқа тәуелділігі a(α)', x: { label: 'α, °', min: 0, max: 60 }, y: { label: 'a, м/с²', min: 0, max: 9 }, series: [{ name: 'a = g(sin α − μ cos α)', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшенген (2s/t²)', color: '#d4531a', dots: true }] });
  const chS = lab.chart({ title: 'Жолдың уақытқа тәуелділігі s(t)', x: { label: 't, с', min: 0, max: 3 }, y: { label: 's, м', min: 0, max: 1 }, series: [{ name: 's = at²/2', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Өлшеу', color: '#1f6feb' }] });
  lab.note('Бұрышты біртіндеп арттыр: дене tg α = μ болған сәтте ғана сырғи бастайды. Масса үдеуге әсер ете ме — тексеріп көр.');

  // ---------- көрініс ----------
  const Z = 0.05, HX = 0.5; // топса (тақтаның төменгі ұшы)
  const pivot = new THREE.Group(); pivot.position.set(HX, TABLE_Y, Z); lab.add(pivot);
  const plank = new THREE.Mesh(new THREE.BoxGeometry(L, PT, PW), lab.MAT.wood({ tone: [206, 168, 116], repeat: [3, 0.5] }));
  plank.position.set(-L / 2, PT / 2, 0); pivot.add(plank); plank.castShadow = plank.receiveShadow = true;
  const stopper = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, PW), lab.MAT.rubber(0x8b1c1c)); stopper.position.set(-0.006, PT + 0.015, 0); pivot.add(stopper);
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, PW, 16), lab.MAT.metal('steel')); hinge.rotation.x = Math.PI / 2; hinge.position.set(0, 0.004, 0); pivot.add(hinge);
  const blk = I.block({ w: BW, h: BH, d: 0.07 }); pivot.add(blk.group);
  let wts = null;
  function buildWeights() { if (wts) blk.group.remove(wts.group); wts = I.weightStack(Math.max(0, P.m - M_BLOCK)); wts.group.position.y = BH; blk.group.add(wts.group); }
  // тірек: штатив, лапкасы тақтаның астына көлденең кіреді
  const st = I.stand({ height: 1.0, armLen: 0.26 }); st.group.rotation.y = -Math.PI / 2; lab.add(st.group);
  const shim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1, 0.1), lab.MAT.wood({ tone: [150, 110, 70] })); lab.add(shim);
  const sw = I.stopwatch(); sw.group.position.set(0.32, TABLE_Y, 0.3); sw.group.rotation.y = -0.5; lab.add(sw.group);
  const swTag = lab.tag(sw.group, '0,00 с', new THREE.Vector3(0, 0.03, 0));
  const angTag = lab.tag(pivot, '', new THREE.Vector3(-0.16, 0.03, 0.1));
  const arrows = { G: I.arrow({ color: 0x6d4c41 }), N: I.arrow({ color: 0x2e7d32 }), Fr: I.arrow({ color: 0x1f6feb }), Gp: I.arrow({ color: 0xe08a2c, radius: 0.0022 }), Gn: I.arrow({ color: 0xe08a2c, radius: 0.0022 }) };
  Object.values(arrows).forEach((a) => lab.add(a.group));
  // тақтаның жоғарғы ұшын сүйреу — бұрыш өзгереді
  lab.draggable(plank, {
    normal: new THREE.Vector3(0, 0, 1),
    onDrag(p) { const a = Math.atan2(p.y - TABLE_Y, HX - p.x); const d = Math.round(Math.min(60, Math.max(0, (a * 180) / Math.PI))); if (d !== P.angle) { lab.setP('angle', d); changed('angle'); } },
  });
  // денені жоғары сүйреу
  lab.draggable(blk.group, {
    normal: new THREE.Vector3(0, 0, 1),
    onStart() { lab.pause(); },
    onDrag(p) { const loc = pivot.worldToLocal(p.clone()); S.s = Math.min(TRAVEL, Math.max(0, (L - S0 - BW / 2) + loc.x)); S.v = 0; draw(); },
    onEnd() { S.t = 0; S.s0 = S.s; S.done = false; chS.clear(); theoryS(); lab.play(); },
  });

  // ---------- физика ----------
  const S = { s: 0, s0: 0, v: 0, t: 0, done: false };
  const rad = () => (P.angle * Math.PI) / 180;
  const acc = () => inclineAccel(rad(), P.mu, G_EARTH);
  lab.onStep((dt) => {
    if (S.done) return;
    const a = acc();
    S.t += dt;
    if (a > 0) S.t = Math.min(S.t, Math.sqrt((2 * (TRAVEL - S.s0)) / a)); // секундомер тоқтаған дәл сәт (тірекке соғылу)
    sw.set(S.t); swTag.set(fmt(S.t, 2) + ' с');
    if (a <= 0) { if (S.t > 3) S.done = true; return; }
    S.v = a * S.t; S.s = Math.min(TRAVEL, S.s0 + 0.5 * a * S.t * S.t);
    chS.push(1, S.t, S.s - S.s0);
    if (S.s >= TRAVEL) { S.done = true; S.v = 0; if (S.s0 === 0) { recs.push([P.angle, (2 * TRAVEL) / (S.t * S.t)]); chA.set(1, recs.slice()); } }
  });
  const recs = [];
  function draw() {
    const al = rad();
    pivot.rotation.z = -al;
    blk.group.position.set(-(L - S0 - BW / 2) + S.s, PT, 0);
    pivot.updateMatrixWorld(true);
    angTag.set('α = ' + P.angle + '°');
    // тірек: тақтаның жоғарғы ұшының астында
    const topUnder = pivot.localToWorld(new THREE.Vector3(-L + 0.06, 0, 0));
    const hgt = topUnder.y - TABLE_Y;
    const useStand = hgt > 0.14;
    st.group.visible = useStand; shim.visible = !useStand && hgt > 0.004;
    if (useStand) {
      st.group.position.set(topUnder.x, TABLE_Y, Z - 0.3); st.setClamp(0.5); st.group.updateMatrixWorld(true);
      const hw = st.hook.getWorldPosition(new THREE.Vector3());
      st.group.position.x += topUnder.x - hw.x; st.group.position.z += Z - hw.z;
      st.setClamp(0.5 + (topUnder.y - 0.012) - hw.y);
    } else if (shim.visible) { shim.scale.y = hgt; shim.position.set(topUnder.x, TABLE_Y + hgt / 2, Z); }
    // күш векторлары (1 Н = 1 см; ауыр денеде кішірейтіледі)
    const on = P.comp, mg = P.m * G_EARTH, sc = 0.01 / Math.max(1, mg / 25);
    const c = blk.group.localToWorld(new THREE.Vector3(0, BH / 2, 0.055));
    const down = new THREE.Vector3(Math.cos(al), -Math.sin(al), 0), nrm = new THREE.Vector3(Math.sin(al), Math.cos(al), 0);
    const N = mg * Math.cos(al), Fpar = mg * Math.sin(al), Ffr = acc() > 0 ? P.mu * N : Fpar;
    arrows.G.set(c, new THREE.Vector3(0, -mg, 0), sc);
    arrows.N.set(c, nrm.clone().multiplyScalar(N), sc);
    arrows.Fr.set(c, down.clone().multiplyScalar(-Ffr), sc);
    arrows.Gp.set(c, down.clone().multiplyScalar(Fpar), sc); arrows.Gn.set(c, nrm.clone().multiplyScalar(-N), sc);
    arrows.Gp.group.visible = arrows.Gp.group.visible && on; arrows.Gn.group.visible = arrows.Gn.group.visible && on;
  }
  lab.onFrame(draw);
  function theoryA() { const pts = []; for (let d = 0; d <= 60; d += 1) pts.push([d, inclineAccel((d * Math.PI) / 180, P.mu)]); chA.set(0, pts); }
  function theoryS() { const a = acc(), pts = []; if (a > 0) for (let t = 0; t <= 3.0001; t += 0.05) { const s = 0.5 * a * t * t; if (s > TRAVEL - S.s0) { pts.push([Math.sqrt((2 * (TRAVEL - S.s0)) / a), TRAVEL - S.s0]); break; } pts.push([t, s]); } chS.set(0, pts); }
  function restart() { S.s = S.s0 = 0; S.v = 0; S.t = 0; S.done = false; sw.set(0); swTag.set('0,00 с'); chS.clear(); theoryS(); }
  function changed(key) {
    if (key === 'm') buildWeights();
    if (key === 'mu') { recs.length = 0; chA.set(1, []); }
    if (key === 'angle' || key === 'mu') restart();
    theoryA(); theoryS(); draw(); lab.play();
  }
  function read() {
    const al = rad(), mg = P.m * G_EARTH, N = mg * Math.cos(al), Fpar = mg * Math.sin(al), a = acc();
    return {
      state: a > 0 ? (S.done ? 'Төменге жетті' : 'Сырғанайды') : 'Тыныштықта',
      acc: a, N, Ffr: a > 0 ? P.mu * N : Fpar, Fpar, tg: Math.tan(al), s: S.s, t: S.t, tb: a > 0 ? Math.sqrt((2 * TRAVEL) / a) : null,
    };
  }
  lab.onReset(() => { restart(); lab.play(); });
  lab.view('Күштер (жақын)', { target: () => blk.group.localToWorld(new THREE.Vector3(0, BH, 0)), r: 0.45, th: 0, ph: 1.45 });
  lab.view('Бүйірден', { target: new THREE.Vector3(0.05, TABLE_Y + 0.3, Z), r: 1.5, th: 0, ph: 1.5 });
  buildWeights(); theoryA(); restart(); draw();
  lab.play();
}
