// Архимед заңы: штативтегі динамометрге ілінген цилиндр 1 литрлік мензуркадағы сұйыққа батырылады.
// Дене динамометр серіппесінде тербеледі: m y'' = k·max(0, ұзару) − m g + ρ_с g V_б − кедергі; сұйық деңгейі
// H = H₀ + a·s/A (батқан көлем ыдыстағы сұйықты ығыстырады). Динамометр көрсетуі — серіппенің нақты созылуы.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH, integrate, hungBody, submerged } from '../physics.js';

export const meta = {
  title: 'Архимед заңы',
  view: { target: new THREE.Vector3(0.05, TABLE_Y + 0.25, 0.05), r: 0.95, th: 0.22, ph: 1.33 },
  tip: 'Динамометрді не денені тышқанмен жоғары-төмен жылжытып, денені сұйыққа батыр',
};
const MATS = { pine: [500, 'Қарағай', 'pine'], cork: [240, 'Тығын', 'cork'], ice: [900, 'Мұз', 'ice'], brick: [1800, 'Кірпіш', 'brick'], al: [2700, 'Алюминий', 'aluminum'], iron: [7800, 'Темір', 'iron'], lead: [11300, 'Қорғасын', 'lead'] };
const R_BODY = 0.02, A_BODY = Math.PI * R_BODY * R_BODY; // цилиндр Ø40 мм
const DYNS = [[2, 0.05, 1], [5, 0.1, 1], [10, 0.2, 1], [25, 0.5, 5], [50, 1, 10]]; // шкала шегі, бөлік құны, цифрлар қадамы (Н)

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mat', label: 'Дене материалы', value: 'al', options: Object.entries(MATS).map(([k, [r, n]]) => [k, `${n} (${r} кг/м³)`]) },
    { type: 'range', key: 'V', label: 'Дене көлемі V', min: 20, max: 100, step: 5, value: 80, unit: 'см³', digits: 0 },
    { type: 'select', key: 'liq', label: 'Сұйық', value: 'water', options: [['water', 'Су (1000 кг/м³)'], ['salt', 'Теңіз суы (1030 кг/м³)'], ['oil', 'Күнбағыс майы (930 кг/м³)'], ['kero', 'Керосин (800 кг/м³)'], ['merc', 'Сынап (13 600 кг/м³)']] },
    { type: 'range', key: 'hy', label: 'Штатив лапкасының биіктігі', min: 0.18, max: 0.56, step: 0.001, value: 0.52, unit: 'см', digits: 1, format: (v) => fmt(v * 100, 1) },
    { type: 'check', key: 'cut', label: 'Жіпті қиып, денені босату (жүзе ме, бата ма?)', value: false },
  ], changed);
  lab.readouts([
    { key: 'dyn', label: 'Динамометр көрсетуі P', unit: 'Н', digits: 2 },
    { key: 'Pair', label: 'Ауадағы салмағы P₀ = mg', unit: 'Н', digits: 2 },
    { key: 'FAm', label: 'Fₐ = P₀ − P (өлшенген)', unit: 'Н', digits: 2 },
    { key: 'FA', label: 'Fₐ = ρgV (теория)', unit: 'Н', digits: 2 },
    { key: 'Vs', label: 'Батқан бөлік көлемі V', unit: 'см³', digits: 0 },
    { key: 'lev', label: 'Мензурка көрсетуі', unit: 'мл', digits: 0 },
    { key: 'm', label: 'Дене массасы m = ρV', unit: 'г', digits: 0 },
    { key: 'st', label: 'Күйі' },
  ], read);
  lab.charts();
  const chF = lab.chart({ title: 'Архимед күшінің батқан көлемге тәуелділігі', x: { label: 'V, см³', min: 0, max: 100 }, y: { label: 'Fₐ, Н', min: 0 }, series: [{ name: 'Fₐ = ρgV (теория)', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Динамометр бойынша', color: '#d4531a', dots: true }] });
  const chP = lab.chart({ title: 'Динамометр көрсетуі P(t)', x: { label: 't, с', window: 10 }, y: { label: 'P, Н', min: 0 }, series: [{ name: 'P', color: '#1f6feb' }] });
  lab.note('Денені баяу батыр: динамометр көрсетуі батқан көлемге пропорционал азаяды, ал мензуркадағы деңгей дәл сонша миллилитрге көтеріледі.');

  // ---------- көрініс ----------
  const q = lab.quality;
  const bk = I.beaker(q, { r: 0.05, h: 0.15, wall: 0.0022, vmax: 1000, step: 20, label: 'мл' });
  bk.group.position.set(0.12, TABLE_Y, 0.02); lab.add(bk.group);
  const H0 = 600e-6 / bk.A; // 600 мл сұйық
  const st = I.stand({ height: 0.7, armLen: 0.26 });
  st.group.position.set(0, TABLE_Y, 0.02); lab.add(st.group);
  // штативті ілмек (және динамометрдің осі) дәл мензурка осінің үстінде болатындай жылжытамыз
  { st.setClamp(0.5); st.group.updateMatrixWorld(true); const w = st.hook.getWorldPosition(new THREE.Vector3()); st.group.position.x = bk.group.position.x - w.x; }
  const hookW = new THREE.Vector3();
  let dyn = null, dynSpec = null, body = null, bodyKey = '';
  const S = { y: 0.2, v: 0, t: 0 };
  let f, m, rhoL;

  function pickDyn() { const W = m * G_EARTH; return DYNS.find(([mx]) => mx >= W * 1.1) || DYNS[DYNS.length - 1]; }
  function build() {
    rhoL = MATS_L()[P.liq].rho;
    m = MATS[P.mat][0] * P.V * 1e-6;
    const spec = pickDyn();
    if (spec !== dynSpec) {
      if (dyn) lab.scene.remove(dyn.group);
      dynSpec = spec; dyn = I.dynamometer({ max: spec[0], k: spec[0] / 0.1, div: spec[1], every: spec[2] });
      lab.add(dyn.group);
      lab.draggable(dyn.group, dragSpec);
    }
    const h = (P.V * 1e-6) / A_BODY, key = P.mat + h.toFixed(4);
    if (key !== bodyKey) {
      if (body) lab.scene.remove(body.group);
      bodyKey = key; body = I.body({ kind: MATS[P.mat][2], r: R_BODY, h });
      lab.add(body.group);
      lab.draggable(body.group, dragSpec);
    }
    const Lq = MATS_L()[P.liq];
    bk.setLiquid(Lq.metal ? new THREE.MeshPhysicalMaterial({ color: 0xd8dde2, metalness: 1, roughness: 0.08 }) : lab.MAT.liquid(q, Lq));
    place();
    mkF();
  }
  // Динамометр корпусындағы үйкеліс тербелісті 1–2 с ішінде өшіреді: ζ ≈ 0,3 → b = 2ζ√(km)
  function mkF() { f = hungBody({ k: dyn.k, m, rhoL, H0, A: bk.A, a: A_BODY, h: body.h, top: topY(), hooked: !P.cut, bSpring: 0.6 * Math.sqrt(dyn.k * m) }); }
  // Лапка жылжығанда дене де бірге жылжиды (серіппенің созылуы сақталады), содан кейін Архимед күші жаңа тепе-теңдікке әкеледі
  function moveClamp(v) { const t0 = topY(); P.hy = v; place(); if (!P.cut) S.y = Math.max(0, S.y + topY() - t0); mkF(); }
  const MATS_L = () => lab.MAT.LIQUIDS;
  // Динамометр лапкаға ілінген: оның ілмегінің (серіппе созылмаған кездегі) биіктігі — ыдыс түбінен есептегенде
  function place() {
    st.setClamp(P.hy); st.group.updateMatrixWorld(true); st.hook.getWorldPosition(hookW);
    dyn.group.position.set(hookW.x - dyn.hookX, hookW.y - 0.02, bk.group.position.z);
  }
  const floorY = () => TABLE_Y + bk.wall;
  const topY = () => dyn.group.position.y + dyn.hook0 - 0.01 + body.top - floorY(); // дененің төбесі ілмекте: «top» = y + h

  const dragSpec = {
    onStart(p) { this.y0 = P.hy; this.p0 = p.y; },
    onDrag(p) { const v = Math.min(0.56, Math.max(0.18, this.y0 + (p.y - this.p0))); lab.setP('hy', v); moveClamp(v); hyPrev = v; },
  };

  let hyPrev = 0.52;
  function changed(key) {
    if (key === 'hy') { const v = P.hy; P.hy = hyPrev; moveClamp(v); hyPrev = v; return; }
    if (key === 'cut' && !P.cut) S.y = Math.min(S.y, topY() - body.h);
    build();
    if (key === 'mat' || key === 'V' || key === 'liq') { S.v = 0; S.y = Math.max(S.y, 0); rec.length = 0; chF.set(1, []); theory(); }
  }
  function theory() { const pts = []; for (let v = 0; v <= 100; v += 5) pts.push([v, rhoL * G_EARTH * v * 1e-6]); chF.set(0, pts); }
  const rec = [];
  lab.onStep((dt) => {
    const n = Math.max(1, Math.ceil(dt / 0.01));
    for (let i = 0; i < n; i++) {
      const y = integrate(f, S.t, [S.y, S.v], dt / n, 0.0005);
      S.y = Math.max(0, y[0]); S.v = S.y === 0 && y[1] < 0 ? 0 : y[1];
      S.t += dt / n;
      chP.push(0, S.t, reading());
    }
    const sub = submerged({ H0, A: bk.A, a: A_BODY, h: body.h, yb: S.y });
    if (P.cut === false && Math.abs(S.v) < 0.02) { const vcm = sub.V * 1e6; if (!rec.length || Math.abs(rec[rec.length - 1][0] - vcm) > 0.5) { rec.push([vcm, m * G_EARTH - reading()]); rec.sort((a, b) => a[0] - b[0]); chF.set(1, rec); } }
  });
  const ext = () => (P.cut ? 0 : Math.max(0, topY() - S.y - body.h));
  const reading = () => dyn.k * ext();
  function draw() {
    const sub = submerged({ H0, A: bk.A, a: A_BODY, h: body.h, yb: S.y });
    bk.setLevel(sub.H);
    dyn.set(reading());
    const x = hookW.x, z = bk.group.position.z;
    body.group.position.set(x, floorY() + S.y + body.h - body.top, z);
  }
  lab.onFrame(draw);
  function read() {
    const sub = submerged({ H0, A: bk.A, a: A_BODY, h: body.h, yb: S.y }), P0 = m * G_EARTH, Pd = reading();
    const fl = MATS[P.mat][0] < rhoL;
    return {
      dyn: P.cut ? null : Pd, Pair: P0, FAm: P.cut ? null : Math.max(0, P0 - Pd), FA: rhoL * G_EARTH * sub.V, Vs: sub.V * 1e6, lev: (sub.H * bk.A) / 1e-6, m: m * 1000,
      st: sub.s === 0 ? 'Дене ауада' : P.cut ? (fl ? 'Жүзіп жүр (қалқыды)' : S.y <= 0.0001 ? 'Батып, түбіне жетті' : 'Батып барады') : S.y <= 0.0002 ? 'Мензурка түбіне тіреліп тұр' : sub.s >= body.h - 1e-4 ? 'Толық батты' : Pd < 1e-3 ? 'Қалқып тұр — жіп босады' : 'Жартылай батты',
    };
  }
  lab.onReset(() => { lab.setP('hy', 0.52); P.hy = hyPrev = 0.52; lab.setP('cut', false); P.cut = false; build(); S.y = topY() - body.h - (m * G_EARTH) / dyn.k; S.v = 0; S.t = 0; rec.length = 0; chF.set(1, []); lab.play(); });
  lab.view('Динамометр шкаласы', { target: () => dyn.group.position.clone().add(new THREE.Vector3(0, -0.07, 0)), r: 0.28, th: 0, ph: 1.5 });
  lab.view('Мензурка', { target: () => bk.group.position.clone().add(new THREE.Vector3(0, 0.09, 0)), r: 0.35, th: 0, ph: 1.5 });
  build(); theory();
  S.y = topY() - body.h - (m * G_EARTH) / dyn.k; // тепе-теңдіктегі ауадағы күй
  build();
  lab.play();
}
