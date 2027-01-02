// №10 зертханалық жұмыс: көлбеу жазықтықтың ПӘК-і. Брусокты (жүктерімен) динамометрмен тақта бойымен бірқалыпты тартамыз.
// Бірқалыпты қозғалыста F = mg(sin α + μ cos α); пайдалы жұмыс A_п = P·h, толық жұмыс A_т = F·s (h = s·sin α), η = A_п/A_т = sin α/(sin α + μ cos α).
// Үйкеліс коэффициенттері (ағаш 0,3, шыны 0,12, мата 0,5) — 2D нұсқадағы болжам мәндер.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH, inclineEff } from '../physics.js';

export const meta = {
  title: 'Көлбеу жазықтықтың ПӘК-ін анықтау (№10 зертханалық жұмыс)',
  view: { target: new THREE.Vector3(0.2, TABLE_Y + 0.12, 0.05), r: 0.95, th: 0.12, ph: 1.32 },
  tip: '«Бастау» — брусок динамометрмен тақта бойымен бірқалыпты тартылады · биіктікті және бетті өзгертіп, ПӘК-ті салыстыр',
};
const SURF = { wood: ['Ағаш тақтай', 0.3], glass: ['Шыны', 0.12], cloth: ['Мата', 0.5] };
const L = 0.5, PT = 0.016, PW = 0.12, BW = 0.07, BH = 0.035, M_BLK = 0.1, S_START = 0.02, V_PULL = 0.1, HX = 0.45, Z = 0.05;
const TRAVEL = L - S_START - BW - 0.04; // брусоктың жүретін жолы s, м

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'm', label: 'Брусок + жүк массасы', min: 0.2, max: 1, step: 0.1, value: 0.4, unit: 'кг', digits: 1 },
    { type: 'range', key: 'h', label: 'Тақтаның жоғарғы ұшының биіктігі H (l = 0,5 м)', min: 0.05, max: 0.4, step: 0.01, value: 0.2, unit: 'м', digits: 2 },
    { type: 'select', key: 'surf', label: 'Жазықтықтың беті', value: 'wood', options: Object.keys(SURF).map((k) => [k, SURF[k][0]]) },
  ], (k) => { if (k === 'm') buildWeights(); if (k === 'surf') buildSurf(); lab.pause(); init(); });
  const S = { s: 0, done: false };
  const rad = () => Math.asin(P.h / L), calc = () => inclineEff(P.m, rad(), SURF[P.surf][1], G_EARTH);
  lab.readouts([
    { key: 'W', label: 'Брусоктың салмағы P = mg', unit: 'Н', digits: 2 },
    { key: 'F', label: 'Тарту күші F (динамометр)', unit: 'Н', digits: 2 },
    { key: 's', label: 'Жүрілген жол s', unit: 'м', digits: 3 },
    { key: 'hh', label: 'Көтерілу биіктігі h = s·sin α', unit: 'м', digits: 3 },
    { key: 'Ap', label: 'Пайдалы жұмыс A_п = P·h', unit: 'Дж', digits: 3 },
    { key: 'At', label: 'Толық жұмыс A_т = F·s', unit: 'Дж', digits: 3 },
    { key: 'eta', label: 'ПӘК η = A_п / A_т', unit: '%', digits: 0 },
  ], () => { const c = calc(), hh = S.s * Math.sin(rad()); return { W: c.W, F: S.s > 0 ? c.F : 0, s: S.s, hh, Ap: c.W * hh, At: c.F * S.s, eta: S.s > 0 ? ((c.W * hh) / (c.F * S.s)) * 100 : null }; });
  lab.charts();
  const ch = lab.chart({ title: 'ПӘК-тің биіктікке тәуелділігі η(H)', x: { label: 'H, м', min: 0, max: 0.4 }, y: { label: 'η, %', min: 0, max: 100 }, series: [{ name: 'η = sin α / (sin α + μ cos α)', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'өлшеу', color: '#d2382b', width: 0, dots: true }] });
  lab.note('Көлбеу жазықтық күштен ұтыс береді (F < P), бірақ жолдан сонша есе ұтыламыз — жұмыстан ұтыс жоқ. Үйкеліс болғандықтан толық жұмыс пайдалы жұмыстан көп: η < 100 %. Көлбеулік артқан сайын (H үлкейгенде) және үйкеліс азайғанда ПӘК артады. ПӘК жүктің массасына тәуелсіз — тексеріп көр. Динамометрді тақтаға параллель ұстап, брусокты бірқалыпты тарту керек (сонда F = mg sin α + μmg cos α).');

  // ---------- қондырғы ----------
  const pivot = new THREE.Group(); pivot.position.set(HX, TABLE_Y, Z); lab.add(pivot);
  const plank = new THREE.Mesh(new THREE.BoxGeometry(L, PT, PW), lab.MAT.wood({ tone: [206, 168, 116], repeat: [2, 0.4] })); plank.position.set(-L / 2, PT / 2, 0); pivot.add(plank);
  let surf = null;
  function buildSurf() { if (surf) pivot.remove(surf); surf = null; if (P.surf === 'wood') return; surf = new THREE.Mesh(new THREE.BoxGeometry(L - 0.01, 0.003, PW - 0.01), P.surf === 'glass' ? lab.MAT.glass(lab.quality) : new THREE.MeshStandardMaterial({ color: 0x3a6fb0, roughness: 1 })); surf.position.set(-L / 2, PT + 0.0015, 0); pivot.add(surf); }
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, PW, 16), lab.MAT.metal('steel')); hinge.rotation.x = Math.PI / 2; hinge.position.set(0, 0.004, 0); pivot.add(hinge);
  const shim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.08), lab.MAT.wood({ tone: [150, 110, 70] })); lab.add(shim);
  const blk = I.block({ w: BW, h: BH, d: 0.05 }); pivot.add(blk.group);
  let wts = null; function buildWeights() { if (wts) blk.group.remove(wts.group); wts = I.weightStack(Math.max(0, P.m - M_BLK)); wts.group.position.y = BH; wts.group.scale.setScalar(0.8); blk.group.add(wts.group); }
  const rul = I.ruler({ length: 0.5, width: 0.03, vertical: true }); lab.add(rul.group);
  const hT = lab.tag(shim, '', new THREE.Vector3(-0.05, 0, 0.05)), aT = lab.tag(pivot, '', new THREE.Vector3(-0.12, 0.03, 0.08));
  let dyn = null, dynMax = 0;
  function buildDyn() { const F = calc().F, need = F < 4.6 ? 5 : F < 9.2 ? 10 : 20; if (need === dynMax && dyn) return; if (dyn) pivot.remove(dyn.group); dynMax = need; dyn = I.dynamometer({ max: need, k: need / 0.1, div: need === 5 ? 0.1 : need === 10 ? 0.2 : 0.5, every: need === 20 ? 5 : 1 }); dyn.group.rotation.z = Math.PI / 2; pivot.add(dyn.group); }
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, 1, 6), lab.MAT.thread()); thread.rotation.z = Math.PI / 2; pivot.add(thread);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 12), lab.MAT.painted(0xe6b894, 0.6)); hand.scale.set(1.4, 0.8, 1); pivot.add(hand);
  const aF = I.arrow({ color: 0x1f5fd1, radius: 0.003 }); lab.add(aF.group); const fT = lab.tag(aF.group, '', new THREE.Vector3());

  function init() { S.s = 0; S.done = false; buildDyn(); theory(); }
  function theory() { const mu = SURF[P.surf][1], pts = []; for (let h = 0.01; h <= 0.4; h += 0.005) { const a = Math.asin(h / L); pts.push([h, inclineEff(1, a, mu).eta * 100]); } ch.set(0, pts); }
  const recs = [];
  lab.onStep((dt) => {
    if (S.done) init();
    S.s = Math.min(TRAVEL, S.s + V_PULL * dt);
    if (S.s >= TRAVEL) { S.done = true; lab.pause(); recs.push([P.h, calc().eta * 100]); ch.set(1, recs.slice()); }
  });
  lab.onFrame(() => {
    const al = rad(), c = calc(), moving = S.s > 0;
    pivot.rotation.z = -al; pivot.updateMatrixWorld(true);
    const bx = -(S_START + BW / 2) - S.s; blk.group.position.set(bx, PT + (surf ? 0.003 : 0), 0);
    // тірек: тақтаның жоғарғы ұшының астында
    const topUnder = pivot.localToWorld(new THREE.Vector3(-L + 0.03, 0, 0)), hg = topUnder.y - TABLE_Y;
    shim.scale.y = Math.max(0.001, hg); shim.position.set(topUnder.x, TABLE_Y + hg / 2, Z);
    hT.set(`H = ${fmt(P.h * 100, 0)} см`); aT.set(`α = ${fmt((al * 180) / Math.PI, 1)}°`);
    rul.group.position.set(topUnder.x - 0.05, TABLE_Y, Z - 0.07);
    // динамометр: ілмегі брусоктың жоғарғы жақ ілгегіне жіппен
    const F = moving ? c.F : 0; dyn.set(F);
    dyn.group.position.set(0, 0, 0); dyn.group.updateMatrixWorld(true);
    const hk = pivot.worldToLocal(dyn.hook.getWorldPosition(new THREE.Vector3())), tip = new THREE.Vector3(bx - BW / 2 - 0.004, PT + BH / 2 + (surf ? 0.003 : 0), 0), gap = 0.03;
    dyn.group.position.set(tip.x - gap - hk.x, tip.y - hk.y, 0.0);
    thread.scale.y = gap; thread.position.set(tip.x - gap / 2, tip.y, 0);
    dyn.group.updateMatrixWorld(true); const top = pivot.worldToLocal(dyn.group.localToWorld(new THREE.Vector3(0, 0.005, 0)));
    hand.position.set(top.x - 0.012, top.y, 0);
    const cw = blk.group.localToWorld(new THREE.Vector3(0, BH / 2, 0.04)); aF.set(cw, new THREE.Vector3(-Math.cos(al), Math.sin(al), 0).multiplyScalar(F), 0.012); fT.set(moving ? `F = ${fmt(F, 2)} Н` : ''); fT.hidden = !moving; fT.offset.set(-0.04, 0.05, 0);
  });
  lab.onReset(init);
  lab.view('Динамометр шкаласы', { target: () => pivot.localToWorld(new THREE.Vector3(-(S_START + BW) - S.s - 0.09, 0.03, 0)), r: 0.28, th: 0, ph: 1.5 });
  buildSurf(); buildWeights(); init();
}
