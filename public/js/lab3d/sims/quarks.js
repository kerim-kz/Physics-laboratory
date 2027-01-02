// Элементар бөлшектер: адрондарды кварктардан құрастыру (physics.js: QUARKS, hadron). Бариондар — үш кварк (qqq), мезондар — кварк пен
// антикварк (qq̄). Заряд пен бариондық сан кварктардікінің қосындысына тең. Кварктар «түсті» зарядпен глюон жіптері арқылы байланысқан.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { QUARKS, hadron } from '../physics.js';

const KNOWN = {
  'd,u,u': ['Протон p', 'тұрақты; сутегі атомының ядросы', 938.3], 'd,d,u': ['Нейтрон n', 'ядродан тыс ~15 мин ішінде ыдырайды', 939.6],
  'u,u,u': ['Δ⁺⁺ бариону', 'өте қысқа өмір сүреді (~10⁻²³ с)', 1232], 'd,d,d': ['Δ⁻ бариону', 'өте қысқа өмір сүреді', 1232],
  'd,s,u': ['Λ⁰ (лямбда) гиперон', 'тосын кварк s бар', 1115.7], 's,u,u': ['Σ⁺ гиперон', 'тосын кварк s бар', 1189.4], 'd,d,s': ['Σ⁻ гиперон', 'тосын кварк s бар', 1197.4], 's,s,s': ['Ω⁻ (омега) бариону', 'болжанып, кейін ашылған (1964)', 1672.5],
  'ad,u': ['π⁺ мезон (пион)', 'ядролық күштерді тасымалдайды (Юкава)', 139.6], 'au,d': ['π⁻ мезон (пион)', 'ядролық күштерді тасымалдайды', 139.6], 'au,u': ['π⁰ мезон (пион)', 'екі фотонға ыдырайды', 135.0], 'ad,d': ['π⁰ мезон (пион)', 'екі фотонға ыдырайды', 135.0],
  'as,u': ['K⁺ мезон (каон)', 'тосын антикварк бар', 493.7], 'au,s': ['K⁻ мезон (каон)', 'тосын кварк бар', 493.7],
};
const QCOL = { u: 0xd2382b, d: 0x1f5fd1, s: 0x3a9a5c, au: 0xf08a80, ad: 0x8fb0ff, as: 0x8fd0a0 };
const OPTS = [...Object.keys(QUARKS).map((k) => [k, `${QUARKS[k][0]} (${frac(QUARKS[k][1])}e)`]), ['none', '— бос —']];
function frac(x) { const n = Math.round(x * 3); return n === 0 ? '0' : (n > 0 ? '+' : '−') + (Math.abs(n) % 3 === 0 ? Math.abs(n) / 3 : `${Math.abs(n)}/3`); }
const C0 = new THREE.Vector3(0, TABLE_Y + 0.38, -0.05), RB = 0.13;

export const meta = {
  title: 'Кварктар: адрондарды құрастыру',
  view: { target: C0.clone(), r: 0.75, th: 0, ph: 1.45 },
  tip: 'Үш кварктан протон (uud) мен нейтронды (udd) құрастыр · бір орынды бос қалдырып, кварк пен антикварктан мезон жаса',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'q1', label: '1-кварк', value: 'u', options: OPTS },
    { type: 'select', key: 'q2', label: '2-кварк', value: 'u', options: OPTS },
    { type: 'select', key: 'q3', label: '3-кварк', value: 'd', options: OPTS },
  ], () => build());
  const ks = () => [P.q1, P.q2, P.q3].filter((k) => k !== 'none');
  lab.readouts([
    { key: 'q', label: 'Заряд (элементар заряд бірлігімен)' },
    { key: 'b', label: 'Бариондық сан' },
    { key: 's', label: 'Тосындық S' },
    { key: 'kind', label: 'Түрі' },
    { key: 'name', label: 'Бөлшек' },
    { key: 'm', label: 'Тыныштық энергиясы mc²', unit: 'МэВ', digits: 1 },
    { key: 'note', label: 'Ескерту' },
  ], () => { const h = hadron(ks()), n = KNOWN[h.key]; return { q: frac(h.q), b: frac(h.b), s: String(h.S), kind: h.kind, name: n ? n[0] : 'белгісіз комбинация', m: n ? n[2] : null, note: n ? n[1] : '—' }; });
  lab.charts();
  const names = Object.values(KNOWN).filter((v, i, a) => a.findIndex((w) => w[0] === v[0]) === i);
  const ch = lab.chart({ title: 'Адрондардың тыныштық энергиясы', x: { label: 'бөлшек (1 — p, 2 — n, … мезондар соңында)', min: 0, max: names.length + 1 }, y: { label: 'mc², МэВ', min: 0, max: 1800 }, series: [{ name: 'белгілі адрондар', color: '#8a94a0', width: 0, dots: true }, { name: 'құрастырылған', color: '#d2382b', width: 0, dots: true }] });
  ch.set(0, names.map((n, i) => [i + 1, n[2]]));
  lab.note('Протон мен нейтрон элементар емес: олар кварктардан тұрады. Кварктардың заряды бөлшек: u — +2/3e, d мен s — −1/3e; антикварктардың заряды қарама-қарсы. Бариондар үш кварктан (протон uud: +2/3 + 2/3 − 1/3 = +1), мезондар кварк пен антикварктан тұрады (π⁺ = ud̄). Кварктар бос күйде ешқашан байқалмайды — олар «түсті» зарядпен глюондар арқылы байланысқан (конфайнмент): бариондағы үш кварктың «түстері» (қызыл, жасыл, көк) қосылып, ақ (бейтарап) түс береді. Протон массасының басым бөлігі (≈ 99 %) кварктардың массасынан емес, олардың өзара әсерлесу энергиясынан (E = mc²) шығады.');

  // ---------- ғарыш, «қап», кварктар, глюон жіптері ----------
  const dome = I.spaceDome({ R: 0.8, center: C0, stars: 300, seed: 41 }); lab.add(dome.group);
  const bag = new THREE.Mesh(new THREE.SphereGeometry(RB, 48, 32), new THREE.MeshStandardMaterial({ color: 0xb4c7ff, transparent: true, opacity: 0.12, roughness: 0.2, depthWrite: false })); bag.position.copy(C0); lab.add(bag);
  const glow = new THREE.PointLight(0xffffff, 0.6, 0.6, 2); glow.position.copy(C0).add(new THREE.Vector3(0, 0.15, 0.2)); lab.add(glow);
  const qs = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.028, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.25, clearcoat: 0.6 })); lab.add(m);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.004, 10, 40), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.add(ring);
    const t = lab.tag(m, '', new THREE.Vector3(0, 0.05, 0)); return { m, ring, t, ph: Math.random() * 6 };
  });
  const gl = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffb300, emissiveIntensity: 0.6, roughness: 0.4 })); lab.add(m); return m; });
  const nameT = lab.tag(bag, '', new THREE.Vector3(0, RB + 0.05, 0));
  const sumT = lab.tag(bag, '', new THREE.Vector3(0, -RB - 0.04, 0));
  const COLORS = [0xff3b30, 0x34c759, 0x3b82f6], ANTI = [0x00e5ff, 0xff4fd8, 0xffd60a];
  let list = [], t = 0;
  function build() {
    list = ks(); const h = hadron(list), n = KNOWN[h.key];
    qs.forEach((q, i) => {
      const k = list[i]; q.m.visible = !!k; q.t.hidden = !k; if (!k) return;
      q.m.material.color.set(QCOL[k]); q.t.set(`${QUARKS[k][0]}  ${frac(QUARKS[k][1])}e`);
      const anti = k[0] === 'a', ci = list.length === 2 ? 0 : i; q.ring.material.color.set(anti ? ANTI[ci] : COLORS[ci]);
    });
    nameT.set(n ? `${n[0]} · ${fmt(n[2], 1)} МэВ` : h.kind);
    sumT.set(`Q = ${list.map((k) => frac(QUARKS[k][1])).join(' ')} = ${frac(h.q)}e`);
    ch.set(1, n ? [[names.findIndex((w) => w[0] === n[0]) + 1, n[2]]] : []);
  }
  const base = (i, n) => { const a = (i / n) * Math.PI * 2 + Math.PI / 2, r = n === 2 ? 0.055 : 0.065; return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0); };
  lab.onStep((dt) => {
    t += dt; const n = list.length;
    qs.forEach((q, i) => { if (!list[i]) return; const b = base(i, n), j = new THREE.Vector3(Math.sin(t * 3.1 + q.ph) * 0.012, Math.cos(t * 2.7 + q.ph * 2) * 0.012, Math.sin(t * 2.3 + q.ph * 3) * 0.02); q.m.position.copy(C0).add(b).add(j); q.ring.rotation.set(t * 1.5 + i, t * 0.7, 0); });
    const pairs = n === 3 ? [[0, 1], [1, 2], [2, 0]] : n === 2 ? [[0, 1]] : [];
    gl.forEach((g, i) => {
      const pr = pairs[i]; g.visible = !!pr; if (!pr) return;
      const a = qs[pr[0]].m.position, b = qs[pr[1]].m.position, pts = [];
      for (let k = 0; k <= 30; k++) { const u = k / 30, p = a.clone().lerp(b, u), d = b.clone().sub(a), nrm = new THREE.Vector3(-d.y, d.x, 0).normalize(); p.addScaledVector(nrm, Math.sin(u * Math.PI * 8 - t * 12) * 0.004 * Math.sin(u * Math.PI)); p.z += Math.cos(u * Math.PI * 8 - t * 12) * 0.004 * Math.sin(u * Math.PI); pts.push(p); }
      g.geometry.dispose(); g.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.0022, 6, false);
    });
    bag.scale.setScalar(n === 2 ? 0.8 : 1); bag.visible = n >= 2;
  });
  build(); lab.play();
}
