// Тығыздықты өлшеу: электрондық таразыда дененің массасы, мензуркада ығыстырылған судың көлемі, ρ = m / V.
// Мензурканың ішкі ауданы A, денені жіппен біртіндеп батырғанда су деңгейі: A·L = V₀ + S·(L − y_дене), S — дене қимасы.
// Судан жеңіл денелер (мұз, қарағай, парафин) жіңішке инемен толық батырылады.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';

export const meta = {
  title: 'Тығыздықты өлшеу',
  view: { target: new THREE.Vector3(-0.02, TABLE_Y + 0.1, 0.05), r: 0.6, th: 0.05, ph: 1.38 },
  tip: 'Денені тышқанмен мензуркаға апар (не «Мензуркаға салу» батырмасы) · таразы мен мензурканың көрсетуін жаз',
};
// [атауы, ρ г/см³, материал]
const MATS = {
  al: ['Алюминий', 2.7, 'aluminum'], fe: ['Темір', 7.8, 'iron'], cu: ['Мыс', 8.9, 'copper'], pb: ['Қорғасын', 11.3, 'lead'],
  au: ['Алтын', 19.3, 'gold'], ice: ['Мұз', 0.9, 'ice'], wood: ['Қарағай', 0.52, 'wood'], wax: ['Парафин', 0.9, 'wax'], x: ['Белгісіз дене', 7.1, 'zinc'],
};
const V0 = 100, RB = 0.016, Z = 0.05, SX = -0.17, CX = 0.13;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mat', label: 'Дененің заты', value: 'al', options: Object.entries(MATS).map(([k, v]) => [k, v[0]]) },
    { type: 'range', key: 'V', label: 'Дененің көлемі', min: 10, max: 80, step: 2, value: 40, unit: 'см³', digits: 0 },
    { type: 'button', key: 'go', label: 'Мензуркаға салу / таразыға қайтару' },
  ], changed);
  lab.readouts([
    { key: 'm', label: 'Таразы: масса m', unit: 'г', digits: 1 },
    { key: 'v1', label: 'Мензурка: бастапқы көлем V₁', unit: 'мл', digits: 0 },
    { key: 'v2', label: 'Мензурка: денемен V₂', unit: 'мл', digits: 0 },
    { key: 'V', label: 'Дене көлемі V = V₂ − V₁', unit: 'см³', digits: 0 },
    { key: 'rho', label: 'ρ = m / V', unit: 'г/см³', digits: 2 },
    { key: 'rhoSI', label: 'ХБЖ-да', unit: 'кг/м³', digits: 0 },
  ], read);
  lab.charts();
  const chM = lab.chart({ title: 'Массаның көлемге тәуелділігі m(V): көлбеулігі — тығыздық', x: { label: 'V, см³', min: 0, max: 80 }, y: { label: 'm, г', min: 0, minSpan: 100 }, series: [{ name: 'm = ρV (таңдалған зат)', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Су (ρ = 1 г/см³)', color: '#5aa9c9', dash: [2, 4], width: 1.2 }, { name: 'Өлшеулер', color: '#d4531a', dots: true }] });
  lab.note('Мензурканың бөлік құны — 2 мл, 1 мл = 1 см³. Бір заттан жасалған әр түрлі көлемді денелерді өлше: барлық нүкте бір түзудің бойында жатады. Белгісіз дененің тығыздығын тауып, кестеден затын анықта.');

  // ---------- электрондық таразы ----------
  const sc = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.035, 0.19), lab.MAT.plastic(0xe3e1da, 0.5)); body.position.y = 0.0175; sc.add(body);
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.004, 64), lab.MAT.metal('steel')); pan.position.set(0, 0.041, -0.015); sc.add(pan);
  const panPost = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.006, 16), lab.MAT.plastic(0x333333)); panPost.position.set(0, 0.037, -0.015); sc.add(panPost);
  const disp = lab.MAT.drawTexture(512, 140, (c, w, h, m = 0) => {
    c.fillStyle = '#a9b89a'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1c2416'; c.font = '700 92px "IBM Plex Mono", monospace'; c.textAlign = 'right'; c.textBaseline = 'middle';
    c.fillText(m.toFixed(1), w - 70, h / 2 + 4); c.font = '700 48px "IBM Plex Sans", sans-serif'; c.fillText('г', w - 22, h / 2 + 8);
  });
  const dm = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.023), new THREE.MeshBasicMaterial({ map: disp.tex }));
  dm.position.set(-0.02, 0.018, 0.0955); sc.add(dm); // алдыңғы беттегі дисплей
  const tare = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.004, 16), lab.MAT.plastic(0x2a6fb0)); tare.rotation.x = Math.PI / 2; tare.position.set(0.055, 0.018, 0.096); sc.add(tare);
  sc.position.set(SX, TABLE_Y, Z); lab.add(sc);
  const panTop = TABLE_Y + 0.043;
  // ---------- мензурка (250 мл, бөлік құны 2 мл) ----------
  const cyl = I.beaker(lab.quality, { r: 0.024, h: 0.24, vmax: 250, step: 2, big: 20, midStep: 10 });
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.01, 6), new THREE.MeshPhysicalMaterial({ color: 0xdfeef0, transparent: true, opacity: 0.5, roughness: 0.1 }));
  foot.position.set(CX, TABLE_Y + 0.005, Z); lab.add(foot);
  cyl.group.position.set(CX, TABLE_Y + 0.01, Z); lab.add(cyl.group);
  const cylBottom = TABLE_Y + 0.01 + cyl.wall; // мензурканың ішкі түбі
  // ---------- дене (цилиндр) және жіп / ине ----------
  const mats = {
    gold: new THREE.MeshPhysicalMaterial({ color: 0xe8b83e, metalness: 1, roughness: 0.22 }),
    ice: new THREE.MeshPhysicalMaterial({ color: 0xeaf6fb, transmission: 0.55, roughness: 0.2, thickness: 0.02, ior: 1.31, transparent: true }),
    wood: lab.MAT.wood({ tone: [214, 172, 116] }),
    wax: new THREE.MeshStandardMaterial({ color: 0xf1e8c9, roughness: 0.55 }),
  };
  const bodyM = new THREE.Mesh(new THREE.CylinderGeometry(RB, RB, 1, 48)); lab.add(bodyM);
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.004, 0.001, 8, 16), lab.MAT.metal('steel')); lab.add(eye);
  const thread = I.string(1); lab.add(thread.mesh);
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, 0.3, 8), lab.MAT.metal('steel')); needle.geometry.translate(0, 0.15, 0); lab.add(needle);
  let hb = 0.05;
  function buildBody() {
    const k = MATS[P.mat][2];
    bodyM.material = mats[k] || lab.MAT.metal(k);
    hb = (P.V * 1e-6) / (Math.PI * RB * RB);
    bodyM.scale.y = hb;
  }
  // дененің орны: S.u ∈ [0, 1] — таразыдан мензурканың түбіне дейінгі жол (көтеру → апару → түсіру)
  const S = { u: 0, target: 0 };
  const lift = TABLE_Y + 0.3;
  function bodyBottom(u) {
    const floor = cylBottom + 0.002;
    if (u <= 0.25) return [SX, panTop + (lift - panTop) * (u / 0.25)];
    if (u <= 0.5) return [SX + (CX - SX) * ((u - 0.25) / 0.25), lift];
    return [CX, lift + (floor - lift) * ((u - 0.5) / 0.5)];
  }
  // су деңгейі (мензурканың түбінен, м): A·L = V₀ + S·min(max(L − y, 0), h)
  function level(yb) {
    const a = Math.PI * RB * RB, Vw = V0 * 1e-6, Ac = cyl.A, y = yb - cylBottom;
    let L = Vw / Ac;
    if (L <= y) return L;
    L = (Vw - a * y) / (Ac - a);
    if (L - y <= hb) return L;
    return (Vw + a * hb) / Ac;
  }
  lab.draggable(bodyM, {
    normal: new THREE.Vector3(0, 0, 1),
    onDrag(p) { S.drag = true; S.px = Math.min(CX, Math.max(SX, p.x)); },
    onEnd() { S.drag = false; S.target = S.px > (SX + CX) / 2 ? 1 : 0; },
  });
  lab.onFrame((dt) => {
    if (S.drag) { S.u = Math.min(0.5, 0.25 + 0.25 * ((S.px - SX) / (CX - SX))); }
    else if (S.u !== S.target) { const d = S.target - S.u, st = Math.sign(d) * Math.min(Math.abs(d), dt * 0.7); S.u += st; }
    const [x, yb] = bodyBottom(S.u);
    bodyM.position.set(x, yb + hb / 2, Z); eye.position.set(x, yb + hb + 0.004, Z); eye.rotation.y = Math.PI / 2;
    const L = level(yb);
    cyl.setLevel(L);
    const onPan = S.u === 0;
    disp.redraw(onPan ? MATS[P.mat][1] * P.V : 0);
    const light = MATS[P.mat][1] < 1;
    // жеңіл дене судың бетінде қалқымасын — инемен басамыз; ауыр дене — жіпке ілінген
    needle.visible = light && S.u > 0.5; thread.mesh.visible = !needle.visible && S.u > 0;
    if (needle.visible) needle.position.set(x + 0.004, yb + hb, Z);
    if (thread.mesh.visible) { const top = Math.max(lift + hb + 0.12, yb + hb + 0.1); thread.mesh.position.set(x, top, Z); thread.set(top - (yb + hb + 0.008)); }
  });
  const recs = [];
  function record() {
    const k = `${P.mat}|${P.V}`;
    if (recs.some((r) => r[2] === k)) return;
    recs.push([P.V, MATS[P.mat][1] * P.V, k]);
    chM.set(2, recs.filter((r) => r[2].startsWith(P.mat + '|')).map(([v, m]) => [v, m]));
  }
  let recT = 0;
  lab.onFrame(() => { if (S.u === 1 && S.target === 1 && !recT) { recT = 1; record(); } if (S.u < 1) recT = 0; });
  function theory() { const r = MATS[P.mat][1]; chM.set(0, [[0, 0], [80, 80 * r]]); chM.set(1, [[0, 0], [80, 80]]); chM.set(2, recs.filter((x) => x[2].startsWith(P.mat + '|')).map(([v, m]) => [v, m])); }
  function changed(key) {
    if (key === 'go') { S.target = S.target === 1 ? 0 : 1; return; }
    S.u = 0; S.target = 0; buildBody(); theory();
  }
  function read() {
    const m = MATS[P.mat][1] * P.V, inCyl = S.u === 1;
    const v2 = Math.round(level(bodyBottom(S.u)[1]) * cyl.A * 1e6); // шкаладан оқылған көлем, мл
    return { m, v1: V0, v2: inCyl ? v2 : null, V: inCyl ? P.V : null, rho: inCyl ? m / P.V : null, rhoSI: inCyl ? (m / P.V) * 1000 : null };
  }
  lab.view('Таразы', { target: new THREE.Vector3(SX, TABLE_Y + 0.04, Z + 0.06), r: 0.3, th: 0, ph: 1.2 });
  lab.view('Мензурка шкаласы', { target: () => new THREE.Vector3(CX, cylBottom + level(bodyBottom(S.u)[1]), Z), r: 0.2, th: 0, ph: Math.PI / 2 });
  buildBody(); theory();
}
