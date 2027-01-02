// Жарықтың корпускулалық-толқындық табиғаты: екі саңылаулы тәжірибе. Бөлшектер (фотондар немесе электрондар) бір-бірлеп ұшып,
// экранда жеке нүкте қалдырады, ал мыңдаған нүктеден интерференциялық жолақтар жиналады. Саңылауды «бақыласа» (детектор),
// интерференция жойылып, екі жолақ қалады. Ықтималдық таралуы — 2D нұсқадағы сапалық формула: cos²(k·y) × дифракциялық қабықша.
import { THREE, TABLE_Y, fmt } from '../engine.js';

export const meta = {
  title: 'Екі саңылаулы тәжірибе: толқын-бөлшек екіжақтылығы',
  view: { target: new THREE.Vector3(0.02, TABLE_Y + 0.12, 0), r: 0.9, th: 0.55, ph: 1.25 },
  tip: 'Бөлшектер бір-бірлеп ұшады, әрқайсысы экранда бір нүкте қалдырады · мыңдаған нүктеден не пайда болады? · детекторды қосып көр',
};
const Y = TABLE_Y, AY = Y + 0.12, XS = -0.38, XW = -0.08, XE = 0.3, SH = 0.2, NB = 120, MAXH = 6000;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'rate', label: 'Бөлшектер ағыны', min: 5, max: 300, step: 5, value: 80, unit: '1/с', digits: 0 },
    { type: 'range', key: 'd', label: 'Саңылаулар арасы (салыстырмалы)', min: 2, max: 8, step: 0.5, value: 4, digits: 1 },
    { type: 'check', key: 'det', label: 'Қай саңылаудан өткенін бақылау (детектор)', value: false },
    { type: 'select', key: 'part', label: 'Бөлшек', value: 'ph', options: [['ph', 'Фотон'], ['el', 'Электрон']] },
  ], (k) => { if (k !== 'rate') clear(); });
  const S = { fly: [], acc: 0, hist: new Array(NB).fill(0), n: 0 };
  // ықтималдық таралуы (y ∈ [−1, 1] — экран биіктігінің жартысына нормаланған)
  const prob = (y) => { const env = Math.cos(y * 1.3) ** 2 * Math.exp(-y * y * 1.2); if (P.det) { const a = Math.exp(-(((y - 0.12) * 4) ** 2)), b = Math.exp(-(((y + 0.12) * 4) ** 2)); return 0.6 * (a + b) * env + 0.02; } return env * Math.cos(y * P.d * 3.2) ** 2 + 0.005; };
  let pmax = 1; const upMax = () => { pmax = 0; for (let y = -1; y <= 1; y += 0.01) pmax = Math.max(pmax, prob(y)); };
  const sample = () => { for (let k = 0; k < 500; k++) { const y = Math.random() * 2 - 1; if (Math.random() * pmax < prob(y)) return y; } return 0; };
  lab.readouts([
    { key: 'n', label: 'Тіркелген бөлшектер саны', digits: 0 },
    { key: 'pic', label: 'Экрандағы сурет' },
  ], () => ({ n: S.n, pic: S.n < 60 ? 'кездейсоқ нүктелер' : P.det ? 'жолақтар жоқ (екі саңылаудың жай қосындысы)' : 'интерференциялық жолақтар' }));
  lab.charts();
  const ch = lab.chart({ title: 'Экрандағы бөлшектердің таралуы (гистограмма) және ықтималдық', x: { label: 'экрандағы орны y (салыстырмалы)', min: -1, max: 1 }, y: { label: 'саны', min: 0, minSpan: 5 }, series: [{ name: 'Тіркелген', color: '#1f8fb8', width: 2 }, { name: 'Кванттық ықтималдық |ψ|²', color: '#d2382b', width: 1.5, dash: [6, 4] }] });
  const note = lab.note('');

  // ---------- көз ----------
  const src = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.06), lab.MAT.painted(0x2b3138, 0.5)); src.position.set(XS - 0.04, AY, 0); lab.add(src);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.02, 20), lab.MAT.metal('steel')); nozzle.rotation.z = Math.PI / 2; nozzle.position.set(XS + 0.01, AY, 0); lab.add(nozzle);
  const srcTag = lab.tag(src, '', new THREE.Vector3(0, 0.06, 0));
  for (const x of [XS - 0.04, XW, XE + 0.01]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, AY - Y - 0.03, 10), lab.MAT.metal('chrome')); p.position.set(x, Y + (AY - Y - 0.03) / 2, 0); lab.add(p); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.01, 24), lab.MAT.painted(0x2b3138, 0.6)); b.position.set(x, Y + 0.005, 0); lab.add(b); }
  // ---------- саңылаулы қалқа ----------
  const wall = new THREE.Group(); wall.position.set(XW, AY, 0); lab.add(wall);
  const wM = lab.MAT.painted(0x3a4249, 0.6); let sep = 0.02;
  const wParts = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.006, 1, 0.12), wM); wall.add(m); return m; });
  const dets = [-1, 1].map(() => { const d = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.002, 8, 20), new THREE.MeshStandardMaterial({ color: 0xe0761b, emissive: 0x7a3000, emissiveIntensity: 0.6 })); d.rotation.y = Math.PI / 2; wall.add(d); return d; });
  lab.tag(wParts[1], 'Екі саңылауы бар қалқа', new THREE.Vector3(0, 0.12, 0));
  const detTag = lab.tag(dets[0], 'Детектор', new THREE.Vector3(0.02, 0.03, 0));
  function buildWall() {
    sep = P.d * 0.005; const sw = 0.004, H = 0.2;
    const top = H / 2 - (sep / 2 + sw / 2), mid = sep - sw;
    wParts[0].scale.y = top; wParts[0].position.y = sep / 2 + sw / 2 + top / 2;
    wParts[2].scale.y = top; wParts[2].position.y = -(sep / 2 + sw / 2 + top / 2);
    wParts[1].scale.y = mid; wParts[1].position.y = 0;
    dets.forEach((d, i) => { d.position.set(0.006, (i ? 1 : -1) * (sep / 2), 0); d.visible = P.det; }); detTag.hidden = !P.det;
  }
  // ---------- экран ----------
  const scrT = lab.MAT.drawTexture(256, 512, (c, w, h) => { c.fillStyle = '#0a0f14'; c.fillRect(0, 0, w, h); });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.12, SH), new THREE.MeshBasicMaterial({ map: scrT.tex })); screen.rotation.y = -Math.PI / 2; screen.position.set(XE, AY, 0); lab.add(screen);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.008, SH + 0.01, 0.13), lab.MAT.painted(0x2b3138, 0.6)); frame.position.set(XE + 0.005, AY, 0); lab.add(frame);
  lab.tag(screen, 'Сезгіш экран', new THREE.Vector3(0, SH / 2 + 0.02, 0));
  const hits = []; const dotC = () => (P.part === 'ph' ? 'rgba(255,230,120,.85)' : 'rgba(120,190,255,.85)');
  const drawHit = (y) => { const c = scrT.canvas.getContext('2d'); const px = Math.random() * 236 + 10, py = 256 - y * 246; c.fillStyle = dotC(); c.fillRect(256 - px, py, 2.2, 2.2); scrT.tex.needsUpdate = true; };
  // ---------- ұшып бара жатқан бөлшектер ----------
  const MAXF = 200, dummy = new THREE.Object3D();
  const flyM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0022, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe066 }), MAXF); flyM.frustumCulled = false; lab.add(flyM);
  function clear() {
    S.fly = []; S.hist.fill(0); S.n = 0; const c = scrT.canvas.getContext('2d'); c.fillStyle = '#0a0f14'; c.fillRect(0, 0, 256, 512); scrT.tex.needsUpdate = true;
    buildWall(); upMax();
    const th = []; let sum = 0; for (let j = 0; j < NB; j++) sum += prob(-1 + (2 * (j + 0.5)) / NB);
    flyM.material.color.setHex(P.part === 'ph' ? 0xffe066 : 0x6fb6ff);
    srcTag.set(P.part === 'ph' ? 'Әлсіз лазер (фотондар бір-бірлеп)' : 'Электрон зеңбірегі');
    note.textContent = P.det
      ? 'Детектор қосулы: әр бөлшектің қай саңылаудан өткені белгілі. Өлшеу бөлшектің толқындық күйін «бұзады» — интерференция жойылып, экранда екі саңылаудан жеке өткен бөлшектердің жай қосындысы — бір кең дақ қалады. Бұл — кванттық механиканың негізгі ерекшелігі.'
      : 'Әр бөлшек экранға жеке нүкте болып түседі (бөлшек қасиеті), бірақ нүктелердің жиналуы интерференциялық жолақтар береді (толқын қасиеті): бөлшек екі саңылаудан бір мезгілде «өткендей» болады. Саңылаулар арасы артса, жолақтар жиілейді.';
    ch.set(0, []); ch.userTh = sum;
  }
  lab.onStep((dt) => {
    S.acc += dt * P.rate;
    while (S.acc >= 1) { S.acc -= 1; if (S.fly.length < MAXF) S.fly.push({ u: 0, y: sample(), s: Math.random() < 0.5 ? -1 : 1 }); }
    S.fly.forEach((f) => { f.u += dt * 1.5; });
    S.fly = S.fly.filter((f) => { if (f.u >= 1) { const b = Math.floor(((f.y + 1) / 2) * NB); if (b >= 0 && b < NB) S.hist[b]++; S.n++; drawHit(f.y); return false; } return true; });
    S.tc = (S.tc || 0) + dt; if (S.tc > 0.25) { S.tc = 0; const pts = S.hist.map((c, k) => [-1 + (2 * (k + 0.5)) / NB, c]); ch.set(0, pts); const tot = S.n || 1; const th = []; for (let j = 0; j <= 200; j++) { const y = -1 + (2 * j) / 200; th.push([y, (prob(y) / ch.userTh) * tot]); } ch.set(1, th); }
  });
  lab.onFrame(() => {
    S.fly.forEach((f, i) => {
      let x, y, z = 0;
      if (f.u < 0.4) { x = XS + 0.02 + (XW - XS - 0.02) * (f.u / 0.4); y = AY + ((f.s * sep) / 2) * (f.u / 0.4); }
      else { const v = (f.u - 0.4) / 0.6; x = XW + (XE - XW) * v; y = AY + ((f.s * sep) / 2) * (1 - v) + ((f.y * SH) / 2) * v; z = 0; }
      dummy.position.set(x, y, z); dummy.updateMatrix(); flyM.setMatrixAt(i, dummy.matrix);
    });
    flyM.count = S.fly.length; flyM.instanceMatrix.needsUpdate = true;
  });
  lab.onReset(() => { clear(); lab.play(); });
  lab.view('Экран', { target: new THREE.Vector3(XE, AY, 0), r: 0.32, th: -Math.PI / 2 + 0.2, ph: 1.45 });
  clear(); lab.play();
}
