// Электромагниттік толқындар шкаласы: радиотолқындардан гамма-сәулелерге дейін. λ = c/ν, фотон энергиясы E = hν = hc/λ.
// Үстелдегі шкала логарифмдік (10⁻¹⁴ … 10³ м); үстіндегі толқын макеті тек сапалық (нақты λ-ны масштабтау мүмкін емес — 17 рет ретке жуық айырма).
// Диапазон шекаралары — шартты, 2D нұсқамен бірдей.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { H_PL } from '../physics.js';

export const meta = {
  title: 'Электромагниттік толқындар шкаласы',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.16, 0), r: 1.2, th: 0, ph: 1.28 },
  tip: 'Жүгірткімен немесе жүгіргішті сүйреп толқын ұзындығын өзгерт · λ кемігенде жиілік пен фотон энергиясы қалай өзгереді?',
};
const Y = TABLE_Y, C = 2.998e8, EV = 1.602176634e-19, LMIN = -14, LMAX = 3, X0 = -0.6, X1 = 0.6;
const BANDS = [
  ['Радиотолқындар', 1e-3, 1e4, 0x7a8fa6, 'Радиостанция антенналары, найзағай, ғарыш объектілері', 'Радио, теледидар, ұялы байланыс, Wi‑Fi'],
  ['Инфрақызыл сәулелер', 7.6e-7, 1e-3, 0xc0392b, 'Кез келген қызған дене (адам, пеш, Күн)', 'Жылу көргіштер, қашықтан басқару пульті, термометр'],
  ['Көрінетін жарық', 3.8e-7, 7.6e-7, null, 'Күн, шамдар, жалын', 'Көру, фотография, оптикалық талшық'],
  ['Ультракүлгін сәулелер', 1e-8, 3.8e-7, 0x7b3fe0, 'Күн, кварц шамы, электр доғасы', 'Залалсыздандыру, D дәрумені, банкнот тексеру'],
  ['Рентген сәулелері', 1e-11, 1e-8, 0x3a7bd5, 'Рентген түтігі, Күн тәжі', 'Медицина, әуежайдағы тексеру, кристалл құрылымы'],
  ['Гамма-сәулелер', 1e-15, 1e-11, 0x0b8a7a, 'Радиоактивті ядролар, ғарыштық сәулелер', 'Обырды емдеу, стерильдеу, дефектоскопия'],
];
const bandOf = (l) => BANDS.find((b) => l >= b[1] && l < b[2]) || BANDS[0];
export function visRGB(nm) {
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = -(nm - 440) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = -(nm - 510) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = -(nm - 645) / 65; } else r = 1;
  const f = nm < 420 ? 0.3 + (0.7 * (nm - 380)) / 40 : nm > 700 ? 0.3 + (0.7 * (760 - nm)) / 60 : 1;
  return [Math.max(0, r * f), Math.max(0, g * f), Math.max(0, b * f)];
}
const fmtL = (l) => (l >= 1000 ? fmt(l / 1000, 2) + ' км' : l >= 1 ? fmt(l, 2) + ' м' : l >= 1e-2 ? fmt(l * 100, 2) + ' см' : l >= 1e-3 ? fmt(l * 1000, 2) + ' мм' : l >= 1e-6 ? fmt(l * 1e6, 2) + ' мкм' : l >= 1e-9 ? fmt(l * 1e9, 1) + ' нм' : fmt(l * 1e12, 3) + ' пм');
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sci = (v, d = 3) => { if (v === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(v))); if (e >= -2 && e <= 3) return fmt(v, d); return fmt(v / 10 ** e, d - 1) + '·10' + String(e).split('').map((c) => SUP[c]).join(''); };
const Xof = (lg) => X0 + ((LMAX - lg) / (LMAX - LMIN)) * (X1 - X0); // солдан оңға: λ кемиді

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'lg', label: 'lg λ (толқын ұзындығының ондық логарифмі, λ метрмен)', min: -14, max: 3, step: 0.05, value: -6.27, digits: 2 },
  ], () => {});
  const L = () => 10 ** P.lg;
  lab.readouts([
    { key: 'band', label: 'Диапазон' },
    { key: 'l', label: 'Толқын ұзындығы λ' },
    { key: 'nu', label: 'Жиілік ν = c / λ, Гц' },
    { key: 'E', label: 'Фотон энергиясы E = hν, эВ' },
    { key: 'src', label: 'Көздері' },
    { key: 'use', label: 'Қолданылуы' },
  ], () => { const l = L(), b = bandOf(l); return { band: b[0], l: fmtL(l), nu: sci(C / l), E: sci((H_PL * C) / l / EV), src: b[4], use: b[5] }; });
  lab.charts();
  const ch = lab.chart({ title: 'Фотон энергиясы толқын ұзындығына тәуелді (екі ось те логарифмдік)', x: { label: 'lg λ (м)', min: LMIN, max: LMAX }, y: { label: 'lg E (эВ)', min: -10, max: 8 }, series: [{ name: 'lg E = lg(hc/λ)', color: '#7b3fe0', width: 2 }, { name: 'таңдалған', color: '#d2382b', width: 0, dots: true }] });
  const pts = []; for (let lg = LMIN; lg <= LMAX; lg += 0.5) pts.push([lg, Math.log10((H_PL * C) / 10 ** lg / EV)]); ch.set(0, pts);
  lab.note('Барлық электромагниттік толқындар вакуумда бірдей c ≈ 3·10⁸ м/с жылдамдықпен таралады, тек толқын ұзындығымен (жиілігімен) ерекшеленеді: ν = c/λ. Толқын ұзындығы кеміген сайын фотон энергиясы E = hc/λ артады — сондықтан ультракүлгін, рентген және гамма-сәулелер атомдарды иондай алады, ал радиотолқындар — жоқ. Көрінетін жарық — шкаланың өте жіңішке бөлігі (380–760 нм).');

  // ---------- шкала ----------
  const base = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0 + 0.08, 0.02, 0.22), lab.MAT.wood({ tone: [120, 86, 52] })); base.position.set(0, Y + 0.01, 0); lab.add(base);
  const visT = lab.MAT.drawTexture(256, 8, (c, w) => { for (let i = 0; i < w; i++) { const [r, g, b] = visRGB(760 - (i / w) * 380); c.fillStyle = `rgb(${r * 255},${g * 255},${b * 255})`; c.fillRect(i, 0, 1, 8); } });
  for (const b of BANDS) {
    const xa = Xof(Math.min(LMAX, Math.log10(b[2]))), xb = Xof(Math.max(LMIN, Math.log10(b[1]))), w = xb - xa;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, 0.06), b[3] == null ? new THREE.MeshStandardMaterial({ map: visT.tex, emissive: 0xffffff, emissiveMap: visT.tex, emissiveIntensity: 0.5 }) : lab.MAT.painted(b[3], 0.5));
    m.position.set((xa + xb) / 2, Y + 0.035, 0); lab.add(m);
    lab.tag(m, b[0].split(' ')[0], new THREE.Vector3(0, b[3] == null ? 0.2 : 0.04, b[3] == null ? 0 : 0.06));
  }
  // шкала белгілері
  const tickT = lab.MAT.drawTexture(2048, 96, (c, w, h) => { c.fillStyle = '#f4efe2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c1a12'; c.font = '600 30px ui-monospace, monospace'; c.textAlign = 'center'; for (let e = LMAX; e >= LMIN; e--) { const x = ((LMAX - e) / (LMAX - LMIN)) * (w - 60) + 30; c.fillRect(x - 1.5, 0, 3, 26); c.fillText(e === 0 ? '1 м' : '10^' + e, x, 66); } });
  const tick = new THREE.Mesh(new THREE.PlaneGeometry(((X1 - X0) * 2048) / (2048 - 60), 0.05), new THREE.MeshStandardMaterial({ map: tickT.tex, roughness: 0.8 }));
  tick.rotation.x = -Math.PI / 2; tick.position.set(0, Y + 0.0205, 0.065); lab.add(tick);
  // көрінетін аймақты үлкейтіп көрсету (тірек үстіндегі жолақ)
  const vx0 = Xof(Math.log10(7.6e-7)), vx1 = Xof(Math.log10(3.8e-7));
  const zoom = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.01), new THREE.MeshStandardMaterial({ map: visT.tex, emissive: 0xffffff, emissiveMap: visT.tex, emissiveIntensity: 0.7 })); zoom.position.set((vx0 + vx1) / 2, Y + 0.17, -0.02); lab.add(zoom);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.15, 8), lab.MAT.metal('chrome')); p.position.set((vx0 + vx1) / 2 + s * 0.17, Y + 0.095, -0.02); lab.add(p); }
  const zl = lab.MAT.drawTexture(512, 40, (c, w, h) => { c.fillStyle = '#2b3138'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '600 22px ui-monospace, monospace'; c.textAlign = 'center'; [750, 700, 650, 600, 550, 500, 450, 400].forEach((nm) => c.fillText(String(nm), ((760 - nm) / 380) * (w - 40) + 20, 28)); });
  const zlab = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.028), new THREE.MeshBasicMaterial({ map: zl.tex })); zlab.position.set((vx0 + vx1) / 2, Y + 0.14, -0.0145); lab.add(zlab);
  lab.tag(zoom, 'Көрінетін жарық, нм (үлкейтілген)', new THREE.Vector3(0, 0.04, 0));
  // ---------- жүгіргіш ----------
  const slider = new THREE.Group(); lab.add(slider);
  const ptr = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.03, 20), lab.MAT.painted(0xd2382b, 0.4)); ptr.rotation.x = Math.PI; ptr.position.y = 0.07; slider.add(ptr);
  const rod = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.05, 0.08), new THREE.MeshStandardMaterial({ color: 0xd2382b, transparent: true, opacity: 0.5 })); rod.position.y = 0.035; slider.add(rod);
  lab.draggable(ptr, { normal: new THREE.Vector3(0, 0, 1), onDrag: (p) => { const lg = LMAX - ((p.x - X0) / (X1 - X0)) * (LMAX - LMIN); lab.setP('lg', Math.round(Math.max(LMIN, Math.min(LMAX, lg)) * 20) / 20); } });
  const sTag = lab.tag(ptr, '', new THREE.Vector3(0, 0.03, 0));
  // ---------- толқын макеті (сапалық) ----------
  const N = 600, wavePos = new Float32Array(N * 3), waveG = new THREE.BufferGeometry(); waveG.setAttribute('position', new THREE.BufferAttribute(wavePos, 3));
  const waveM = new THREE.LineBasicMaterial({ color: 0xd2382b }); const wave = new THREE.Line(waveG, waveM); lab.add(wave);
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.001, X1 - X0, 6), lab.MAT.painted(0x555555, 0.6)); axis.rotation.z = Math.PI / 2; axis.position.set(0, Y + 0.32, -0.05); lab.add(axis);
  lab.tag(axis, 'Толқын (сапалық көрініс: λ кемісе — толқын жиілейді)', new THREE.Vector3(0, 0.08, 0));
  lab.onFrame((dt, t) => {
    const l = L(), b = bandOf(l), x = Xof(P.lg);
    slider.position.set(x, Y + 0.02, 0);
    sTag.set(`λ = ${fmtL(l)}`);
    let hex = b[3]; if (hex == null) { const [r, g, bb] = visRGB(l * 1e9); hex = new THREE.Color(r, g, bb).getHex(); }
    waveM.color.setHex(hex);
    const per = 0.012 + ((P.lg + 14) / 17) * 0.4; // экрандағы период (сапалық)
    for (let i = 0; i < N; i++) { const xx = X0 + (i / (N - 1)) * (X1 - X0); wavePos[i * 3] = xx; wavePos[i * 3 + 1] = Y + 0.32 + 0.05 * Math.sin(((xx - X0) / per) * 2 * Math.PI - t * 4); wavePos[i * 3 + 2] = -0.05; }
    waveG.attributes.position.needsUpdate = true;
    ch.set(1, [[P.lg, Math.log10((H_PL * C) / l / EV)]]);
  });
  lab.view('Көрінетін аймақ', { target: new THREE.Vector3((vx0 + vx1) / 2, Y + 0.12, 0), r: 0.5, th: 0, ph: 1.3 });
  lab.play();
}
