// Трансформатор: құрастырмалы П-тәрізді болат өзекше, ауыстырылатын орамалар. U₁/U₂ = N₁/N₂ = k.
// Жүктемеде: I₂ = U₂/R, P₁ = P₂/η, I₁ = P₁/U₁. Бос жүріс (магниттеу) тогы және кернеудің жүктемеде төмендеуі ескерілмейді.
// Аспаптар — айнымалы токтың әсерлік мәнін көрсететін сандық мультиметрлер.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { transformer } from '../physics.js';

export const meta = {
  title: 'Трансформатор',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.05, 0.03), r: 1.15, th: 0.0, ph: 0.95 },
  tip: 'Ток көзінің тұтқасын жоғары-төмен сүйре · орамаларды ауыстырып, жоғарылатқыш не төмендеткіш трансформатор құрастыр',
};
const Y = TABLE_Y, COILS = [50, 100, 200, 400, 800, 1600];
const copts = COILS.map((n) => [String(n), `${n} орам`]);

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'U1', label: 'Көздің кернеуі U₁ (әсерлік)', min: 2, max: 36, step: 1, value: 12, unit: 'В', digits: 0 },
    { type: 'select', key: 'N1', label: 'Бірінші реттік орама N₁', value: '400', options: copts },
    { type: 'select', key: 'N2', label: 'Екінші реттік орама N₂', value: '100', options: copts },
    { type: 'check', key: 'load', label: 'Жүктеме қосулы', value: true },
    { type: 'range', key: 'Rl', label: 'Жүктеме кедергісі R', min: 5, max: 500, step: 5, value: 20, unit: 'Ом', digits: 0, when: (p) => p.load },
    { type: 'range', key: 'eta', label: 'ПӘК η', min: 80, max: 100, step: 1, value: 96, unit: '%', digits: 0 },
  ], changed);
  lab.readouts([
    { key: 'k', label: 'k = N₁/N₂', digits: 2 },
    { key: 'ku', label: 'U₁/U₂ (аспаптар бойынша)', digits: 2 },
    { key: 'U2', label: 'Екінші реттік кернеу U₂', unit: 'В', digits: 2 },
    { key: 'I2', label: 'Жүктеме тогы I₂', unit: 'А', digits: 3 },
    { key: 'I1', label: 'Бірінші реттік ток I₁', unit: 'А', digits: 3 },
    { key: 'P2', label: 'Пайдалы қуат P₂ = U₂I₂', unit: 'Вт', digits: 2 },
    { key: 'P1', label: 'Тұтынылған қуат P₁ = U₁I₁', unit: 'Вт', digits: 2 },
    { key: 'type', label: 'Түрі' },
  ], read);
  lab.charts();
  const chO = lab.chart({ title: 'Кернеулердің осциллограммасы (50 Гц)', x: { label: 't, мс', min: 0, max: 40 }, y: { label: 'u, В', minSpan: 10 }, series: [{ name: 'u₁(t)', color: '#1f6feb' }, { name: 'u₂(t)', color: '#d4531a' }] });
  const chN = lab.chart({ title: 'U₂-нің N₂-ге тәуелділігі (U₁, N₁ тұрақты)', x: { label: 'N₂', min: 0, max: 1600 }, y: { label: 'U₂, В', min: 0 }, series: [{ name: 'U₂ = U₁N₂/N₁', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Қазір', color: '#111', dots: true }] });
  lab.note('Орамалардағы кернеулердің қатынасы орам сандарының қатынасына тең: U₁/U₂ = N₁/N₂. Жүктеме тогы артқанда бірінші реттік орамадағы ток та артады (P₁ = P₂/η). 42 В-тан жоғары кернеу адамға қауіпті — мектеп зертханасында тек төмен кернеумен жұмыс істейді.');

  // ---------- айнымалы ток көзі ----------
  const src = new THREE.Group(); src.position.set(-0.36, Y, -0.24); lab.add(src);
  src.add(new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.09, 0.14), lab.MAT.painted(0x2f3a44, 0.5))); src.children[0].position.y = 0.045;
  const sdisp = lab.MAT.drawTexture(256, 96, (c, w, h, v = 0) => { c.fillStyle = '#0c1410'; c.fillRect(0, 0, w, h); c.font = '700 60px "IBM Plex Mono", monospace'; c.fillStyle = '#5aff8a'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(`${v.toFixed(0)}`, w - 86, h / 2 + 2); c.font = '700 40px "IBM Plex Sans", sans-serif'; c.fillText('В ~', w - 10, h / 2 + 4); });
  const sdm = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.026), new THREE.MeshBasicMaterial({ map: sdisp.tex })); sdm.position.set(-0.045, 0.062, 0.0705); src.add(sdm);
  const slbl = lab.MAT.drawTexture(512, 128, (c, w, h) => { c.fillStyle = '#e8ecef'; c.font = '600 38px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('АЙНЫМАЛЫ ТОК КӨЗІ', w / 2, h * 0.3); c.font = '500 34px "IBM Plex Sans", sans-serif'; c.fillText('~ 0…36 В · 50 Гц', w / 2, h * 0.74); });
  const slm = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.0275), new THREE.MeshBasicMaterial({ map: slbl.tex, transparent: true })); slm.position.set(-0.03, 0.026, 0.0705); src.add(slm);
  const knob = new THREE.Group(); knob.position.set(0.055, 0.06, 0.08); src.add(knob);
  const kb = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.018, 32), lab.MAT.plastic(0x15181b)); kb.rotation.x = Math.PI / 2; knob.add(kb);
  const km = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.01, 0.001), lab.MAT.plastic(0xffffff)); km.position.set(0, 0.008, 0.0095); knob.add(km);
  const sterms = [-0.04, 0.04].map((x) => { const t = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.0065, 0.016, 20), lab.MAT.plastic(0x2a2a2a)); b.rotation.x = Math.PI / 2; b.position.z = 0.008; t.add(b); t.position.set(x, 0.012, 0.07); src.add(t); return t; });
  lab.draggable(knob, {
    normal: new THREE.Vector3(0, 0, 1),
    onStart(p) { this.u0 = P.U1; this.y0 = p.y; },
    onDrag(p) { const v = Math.round(Math.min(36, Math.max(2, this.u0 + (p.y - this.y0) * 600))); if (v !== P.U1) { lab.setP('U1', v); P.U1 = v; show(); } },
  });

  // ---------- трансформатор: П-тәрізді өзекше + ярмо ----------
  const tr = new THREE.Group(); tr.position.set(0, Y, -0.05); lab.add(tr);
  const lam = lab.MAT.drawTexture(256, 256, (c, w, h) => { c.fillStyle = '#4a5058'; c.fillRect(0, 0, w, h); c.fillStyle = '#2d3238'; for (let y = 0; y < h; y += 8) c.fillRect(0, y, w, 2); });
  lam.tex.wrapS = lam.tex.wrapT = THREE.RepeatWrapping;
  const coreM = new THREE.MeshStandardMaterial({ map: lam.tex, metalness: 0.55, roughness: 0.45 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.012, 0.12), lab.MAT.wood({ tone: [170, 128, 84] })); base.position.y = 0.006; tr.add(base);
  const S = 0.03, XL = 0.065;
  const box = (w, h, d, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), coreM); m.position.set(x, y, 0); tr.add(m); return m; };
  box(2 * XL + S, S, S, 0, 0.012 + S / 2); box(S, 0.1, S, -XL, 0.042 + 0.05); box(S, 0.1, S, XL, 0.042 + 0.05); box(2 * XL + S, S, S, 0, 0.142 + S / 2);
  for (const s of [-1, 1]) { const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.034, 12), lab.MAT.metal('steel')); bolt.rotation.x = Math.PI / 2; bolt.position.set(s * (XL + S / 2 + 0.012), 0.157, 0); tr.add(bolt); }
  // ауыстырылатын орама (пластмасса каркас + мыс сым + белгі)
  function coil(x) {
    const g = new THREE.Group(); g.position.set(x, 0.045, 0); tr.add(g);
    const wtex = lab.MAT.drawTexture(512, 256, (c, w, h, N = 100) => {
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#b0602a'); gr.addColorStop(0.5, '#d98c4a'); gr.addColorStop(1, '#a1541f'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(70,30,8,.55)'; c.lineWidth = 2; const n = Math.min(80, 16 + N / 25); for (let i = 0; i < n; i++) { const y = (i + 0.5) * (h / n); c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      c.fillStyle = '#f3efe2'; c.fillRect(w * 0.18, h * 0.3, w * 0.64, h * 0.4); c.fillStyle = '#1b1a14'; c.font = '700 66px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${N} орам`, w / 2, h / 2 + 3);
    });
    const wm = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.078, 0.056), new THREE.MeshStandardMaterial({ map: wtex.tex, roughness: 0.45, metalness: 0.35 })); wm.position.y = 0.047; g.add(wm);
    for (const y of [0.006, 0.088]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.004, 0.068), lab.MAT.plastic(0x1d2226)); f.position.y = y; g.add(f); }
    const terms = [-0.018, 0.018].map((tx) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 12), lab.MAT.metal('brass'))); t.position.set(tx, 0.096, 0.024); g.add(t); return t; });
    return { g, terms, setN: (N) => wtex.redraw(N) };
  }
  const C1 = coil(-XL), C2 = coil(XL);

  // ---------- аспаптар және жүктеме ----------
  const mm = (x, z, unit, ry) => { const m = I.multimeter({ unit }); m.group.position.set(x, Y, z); m.group.rotation.y = ry; lab.add(m.group); return m; };
  const V1 = mm(-0.13, 0.2, 'В~', 0.1), A1 = mm(-0.33, 0.1, 'А~', 0.3), V2 = mm(0.13, 0.2, 'В~', -0.1), A2 = mm(0.33, 0.1, 'А~', -0.3);
  const load = I.resistorBoard(P.Rl); load.group.position.set(0.38, Y, -0.2); load.group.rotation.y = Math.PI / 2; lab.add(load.group);
  // жүктеменің кілті
  const key = new THREE.Group(); key.position.set(0.24, Y, -0.29); lab.add(key);
  const kbase = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.04), lab.MAT.painted(0x2f3a44)); kbase.position.y = 0.005; key.add(kbase);
  const kterms = [-0.028, 0.028].map((x) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 12), lab.MAT.metal('brass'))); t.position.set(x, 0.016, -0.01); key.add(t); return t; });
  const blade = new THREE.Group(); blade.position.set(-0.028, 0.02, 0.006); key.add(blade);
  const bl = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.003, 0.007), lab.MAT.metal('copper')); bl.position.x = 0.029; blade.add(bl);
  const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.02, 12), lab.MAT.plastic(0x1d2226)); bk.position.set(0.05, 0.01, 0); blade.add(bk);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.014, 0.006), lab.MAT.metal('copper')); jaw.position.set(0.028, 0.018, 0.006); key.add(jaw);
  lab.draggable(blade, { normal: new THREE.Vector3(0, 1, 0), onStart() { lab.setP('load', !P.load); P.load = !P.load; changed('load'); } });

  // ---------- сымдар ----------
  const RED = 0xb71c1c, BLK = 0x1d1f22, BLU = 0x1f5fb0;
  const W = [RED, RED, BLK, BLU, BLU, RED, RED, RED, BLK, BLU, BLU].map((c, i) => { const w = I.wire({ color: c, slack: 1.2, radius: i === 3 || i === 4 || i === 9 || i === 10 ? 0.0013 : 0.0018 }); lab.add(w.group); return w; });
  const tp = (t, d = 0.008) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, d, 0));
  const front = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0, 0.018));
  function wires() {
    const L = [
      [front(sterms[1]), tp(A1.terms[1])], [tp(A1.terms[0]), tp(C1.terms[0])], [tp(C1.terms[1]), front(sterms[0])],
      [tp(V1.terms[1]), tp(C1.terms[0], 0.016)], [tp(V1.terms[0]), tp(C1.terms[1], 0.016)],
      [tp(C2.terms[0]), tp(A2.terms[1])], [tp(A2.terms[0]), tp(kterms[0])], [tp(kterms[1]), tp(load.terms[0])], [tp(load.terms[1]), tp(C2.terms[1])],
      [tp(V2.terms[1]), tp(C2.terms[0], 0.016)], [tp(V2.terms[0]), tp(C2.terms[1], 0.016)],
    ];
    W.forEach((w, i) => w.set(L[i][0], L[i][1], Y));
  }

  // ---------- есептеу ----------
  const calc = () => transformer({ U1: P.U1, N1: +P.N1, N2: +P.N2, Rl: P.load ? P.Rl : Infinity, eta: P.eta / 100 });
  const f3 = (v) => (v < 10 ? v.toFixed(3) : v < 100 ? v.toFixed(2) : v.toFixed(1));
  function show() {
    const c = calc();
    sdisp.redraw(P.U1); knob.rotation.z = -(P.U1 / 36) * Math.PI * 1.5 + Math.PI * 0.75;
    V1.show(f3(P.U1)); V2.show(f3(c.U2)); A1.show(f3(c.I1)); A2.show(f3(c.I2));
    load.setR(P.Rl); C1.setN(+P.N1); C2.setN(+P.N2);
    blade.rotation.z = P.load ? 0 : 0.9;
    const o1 = [], o2 = [];
    for (let i = 0; i <= 200; i++) { const t = (40 * i) / 200, w = 2 * Math.PI * 50 * t / 1000; o1.push([t, Math.SQRT2 * P.U1 * Math.sin(w)]); o2.push([t, Math.SQRT2 * c.U2 * Math.sin(w)]); }
    chO.set(0, o1); chO.set(1, o2);
    chN.set(0, [[0, 0], [1600, (P.U1 * 1600) / +P.N1]]); chN.set(1, [[+P.N2, c.U2]]);
  }
  lab.onFrame(() => wires());
  function changed() { show(); }
  function read() {
    const c = calc(), k = c.k;
    return {
      k, ku: P.U1 / c.U2, U2: c.U2, I2: c.I2, I1: c.I1, P2: c.P2, P1: c.P1,
      type: (k > 1.001 ? 'төмендеткіш' : k < 0.999 ? 'жоғарылатқыш' : 'k = 1 (бөлгіш)') + (c.U2 > 42 ? ' · ⚠ U₂ > 42 В — қауіпті' : ''),
    };
  }
  lab.view('Бірінші реттік', { target: new THREE.Vector3(-0.18, Y + 0.05, 0.0), r: 0.6, th: 0.2, ph: 1.0 });
  lab.view('Екінші реттік', { target: new THREE.Vector3(0.18, Y + 0.05, 0.0), r: 0.6, th: -0.2, ph: 1.0 });
  show(); wires();
}
