// Дифракциялық тор: оптикалық скамьяда жарық көзі → тор → кең экран (шкаласы бар). d sin φ = kλ, x_k = L tg φ_k.
// Экрандағы максимумдардың жарықтылығы шартты (жоғары ретте әлсірейді) — орындары ғана дәл есептеледі.
// Лазер, ақ жарық (380–760 нм тұтас спектр) не сынап шамы (405, 436, 546, 577, 579 нм сызықтары).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { grating } from '../physics.js';
import { spectrumRGB } from '../materials.js';

export const meta = {
  title: 'Дифракциялық тор',
  view: { target: new THREE.Vector3(-0.2, TABLE_Y + 0.18, -0.05), r: 1.35, th: 0.45, ph: 1.12 },
  tip: 'Экранды скамья бойымен тышқанмен жылжыт (L өзгереді) · жарық көзін, λ-ны және тордың периодын өзгертіп, максимумдардың орнын бақыла',
};
const AX = 0.15, XG = -0.7, XL = -0.84, Z0 = -0.05, SW = 0.6, SH = 0.12;
const HG = [[405, 0.6], [436, 0.9], [546, 1], [577, 0.8], [579, 0.8]];

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'light', label: 'Жарық көзі', value: 'laser', options: [['laser', 'Лазер (монохромат)'], ['white', 'Ақ жарық (қыздыру шамы)'], ['hg', 'Сынап шамы (сызықтық спектр)']] },
    { type: 'range', key: 'lam', label: 'Лазердің толқын ұзындығы λ', min: 400, max: 700, step: 10, value: 650, unit: 'нм', digits: 0, when: (p) => p.light === 'laser' },
    { type: 'range', key: 'N', label: 'Тордың сызықтар саны (1 мм-ге)', min: 100, max: 1200, step: 50, value: 300, digits: 0 },
    { type: 'range', key: 'L', label: 'Тордан экранға дейін L', min: 0.2, max: 1.5, step: 0.01, value: 0.5, unit: 'м', digits: 2 },
    { type: 'check', key: 'rays', label: 'Сәулелерді көрсету', value: true },
    { type: 'check', key: 'dark', label: 'Бөлмені күңгірттеу', value: true },
  ], changed);
  lab.readouts([
    { key: 'd', label: 'Тордың периоды d = 1/N', unit: 'мкм', digits: 3 },
    { key: 'kmax', label: 'Ең үлкен рет k_max = ⌊d/λ⌋', digits: 0 },
    { key: 'x1', label: 'Бірінші максимумның ығысуы x₁' },
    { key: 'phi1', label: 'Бірінші максимумның бұрышы φ₁' },
    { key: 'lm', label: 'λ = d·sin φ₁ = d·x₁/√(L² + x₁²)' },
    { key: 'spr', label: '1-рет спектрінің ені (380–760 нм)' },
  ], read);
  lab.charts();
  const chI = lab.chart({ title: 'Экрандағы жарықтың таралуы (x бойынша)', x: { label: 'x, см', min: -30, max: 30 }, y: { label: 'I, шартты', min: 0, max: 1.05 }, series: [{ name: 'I(x)', color: '#d4531a' }] });
  const chS = lab.chart({ title: 'sin φ_k-ның рет нөміріне тәуелділігі (көлбеулігі λ/d)', x: { label: 'k', min: -6, max: 6 }, y: { label: 'sin φ', min: -1, max: 1 }, series: [{ name: 'sin φ = kλ/d', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Максимумдар', color: '#111', dots: true }] });
  lab.note('Тордағы сызықтар жиі болған сайын (d кіші) максимумдар экранда алшақтайды. Ақ жарықта нөлінші максимум ақ, ал қалғандары — спектр: күлгін ортаға жақын, қызыл шетке жақын (призмаға қарама-қарсы).');

  // ---------- скамья, жарық көзі, тор ----------
  const bench = I.opticalBench({ L: 1.66 }); bench.group.position.set(-0.02, TABLE_Y, Z0); lab.add(bench.group);
  const yA = TABLE_Y + bench.top + AX;
  const mkRider = () => { const r = I.rider(AX); r.group.position.y = TABLE_Y + bench.top - 0.03; r.group.position.z = Z0; lab.add(r.group); return r; };
  const rL = mkRider(), rG = mkRider(), rS = mkRider();
  rL.group.position.x = XL; rG.group.position.x = XG;
  const laser = I.laserBox(); laser.group.position.set(XL + 0.03, yA, Z0); lab.add(laser.group);
  const lamp = new THREE.Group(); lamp.position.set(XL + 0.01, yA, Z0); lab.add(lamp);
  lamp.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.07), lab.MAT.painted(0x263238, 0.5)), {}));
  const slitM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2 });
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.04, 0.0015), slitM); slit.position.set(0.036, 0, 0); lamp.add(slit);
  const lampTag = lab.tag(lamp, '', new THREE.Vector3(0, 0.07, 0));
  // тор: жақтаудағы мөлдір пластина, бетінде сызықтар
  const grat = new THREE.Group(); grat.position.set(XG, yA, Z0); lab.add(grat);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.06, 0.06), lab.MAT.painted(0x2f3a44, 0.5)); grat.add(frame);
  const gTex = lab.MAT.drawTexture(256, 256, (c, w, h, n = 300) => {
    c.fillStyle = 'rgba(210,225,235,0.35)'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(60,70,80,0.55)'; c.lineWidth = 1;
    const step = Math.max(2, 18 - n / 75); for (let x = 0; x < w; x += step) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    c.fillStyle = '#fff'; c.font = '700 30px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.fillStyle = 'rgba(20,24,28,0.85)'; c.fillRect(0, h - 40, w, 40); c.fillStyle = '#fff'; c.fillText(`${n} /мм`, w / 2, h - 10);
  });
  const gp = new THREE.Mesh(new THREE.PlaneGeometry(0.046, 0.046), new THREE.MeshBasicMaterial({ map: gTex.tex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  gp.rotation.y = -Math.PI / 2; gp.position.x = -0.0025; grat.add(gp);
  const gp2 = gp.clone(); gp2.position.x = 0.0025; grat.add(gp2);
  // ---------- кең экран, шкаласы бар ----------
  const scr = new THREE.Group(); lab.add(scr);
  scr.add(new THREE.Mesh(new THREE.BoxGeometry(0.008, SH + 0.03, SW + 0.02), lab.MAT.painted(0x2f3a44)));
  const img = lab.MAT.drawTexture(2048, 448, (c, w, h, fn) => fn && fn(c, w, h));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH + 0.02), new THREE.MeshStandardMaterial({ map: img.tex, roughness: 0.9, emissive: 0xffffff, emissiveMap: img.tex, emissiveIntensity: 0.6 }));
  face.rotation.y = -Math.PI / 2; face.position.x = -0.0045; scr.add(face);
  lab.draggable(rS.group, dragL()); lab.draggable(scr, dragL());
  function dragL() { return { normal: new THREE.Vector3(0, 1, 0), onDrag(p) { const L = Math.round(Math.min(1.5, Math.max(0.2, p.x - XG)) * 100) / 100; if (L !== P.L) { lab.setP('L', L); P.L = L; update(); } } }; }
  const beams = []; for (let i = 0; i < 70; i++) { const b = I.beam({ color: 0xffffff, radius: 0.0007 }); lab.add(b.group); beams.push(b); }
  const inBeam = I.beam({ color: 0xff2a1a, radius: 0.0012 }); lab.add(inBeam.group);
  const lights = []; lab.scene.traverse((o) => { if (o.isLight && !o.isPointLight) lights.push([o, o.intensity]); });

  // ---------- есептеу ----------
  const d = () => 1e-3 / P.N;
  // [λ (нм), салмақ] — жарық көзінің спектрі
  function lines() {
    if (P.light === 'laser') return [[P.lam, 1]];
    if (P.light === 'hg') return HG;
    const a = []; for (let l = 380; l <= 760; l += 4) a.push([l, 0.16]); return a;
  }
  // экрандағы әр нүкте (z, м) үшін: [λ, реті, салмағы]
  function spots() {
    const out = [];
    for (const [lam, w] of lines()) {
      const g = grating({ d: d(), lam: lam * 1e-9, L: P.L });
      for (const o of g.orders) out.push({ lam, k: o.k, x: o.x, phi: o.phi, I: w / (1 + 0.45 * Math.abs(o.k)) });
    }
    return out;
  }
  function drawScreen(sp) {
    img.redraw((c, W, H) => {
      c.fillStyle = P.dark ? '#46443f' : '#b9b6ae'; c.fillRect(0, 0, W, H);
      const ppm = W / SW, cy = (H - 80) / 2;
      c.globalCompositeOperation = 'lighter';
      for (const s of sp) {
        const u = W / 2 + s.x * ppm; if (u < -30 || u > W + 30) continue;
        const [r, g, b] = s.k === 0 && P.light !== 'laser' ? [1, 1, 1] : spectrumRGB(s.lam);
        const a = Math.min(1, s.I * (P.light === 'white' ? 1.6 : 1));
        const rad = P.light === 'laser' ? 16 : P.light === 'hg' ? 7 : 9;
        const grd = c.createRadialGradient(u, cy, 0, u, cy, rad * 2.2);
        grd.addColorStop(0, `rgba(${(255 * Math.min(1, r + 0.35 * a)) | 0},${(255 * Math.min(1, g + 0.35 * a)) | 0},${(255 * Math.min(1, b + 0.35 * a)) | 0},${a})`);
        grd.addColorStop(0.45, `rgba(${(255 * r) | 0},${(255 * g) | 0},${(255 * b) | 0},${a * 0.6})`); grd.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = grd; c.fillRect(u - rad * 2.2, cy - (P.light === 'laser' ? rad * 2.2 : 90), rad * 4.4, P.light === 'laser' ? rad * 4.4 : 180);
      }
      c.globalCompositeOperation = 'source-over';
      // шкала (см)
      c.fillStyle = '#f3f1e9'; c.fillRect(0, H - 80, W, 80); c.fillStyle = '#1b1a14'; c.textAlign = 'center';
      for (let cm = -30; cm <= 30; cm++) { const u = W / 2 + cm * 0.01 * ppm, big = cm % 5 === 0; c.fillRect(u - 1, H - 80, 2, big ? 30 : 16); if (big) { c.font = '600 30px "IBM Plex Mono", monospace'; c.fillText(String(cm), u, H - 12); } }
      for (let mm = -300; mm <= 300; mm++) if (mm % 10) { const u = W / 2 + mm * 0.001 * ppm; c.fillRect(u - 0.5, H - 80, 1, 8); }
    });
  }
  function update() {
    const sp = spots(), L = P.L, xs = XG + L;
    rS.group.position.x = xs + 0.013; scr.position.set(xs + 0.004, yA, Z0); // жүгіртпенің діңгегі экранның артында
    drawScreen(sp);
    laser.group.visible = P.light === 'laser'; lamp.visible = !laser.group.visible;
    slitM.emissive.setHex(P.light === 'hg' ? 0xb9c8ff : 0xfff1d0); slitM.color.copy(slitM.emissive);
    lampTag.set(P.light === 'hg' ? 'Сынап шамы + саңылау' : 'Шам + саңылау'); lampTag.hidden = P.light === 'laser';
    gTex.redraw(P.N);
    const c0 = P.light === 'laser' ? new THREE.Color(...spectrumRGB(P.lam)) : new THREE.Color(0xfff6e0);
    inBeam.group.children.forEach((m) => m.material && m.material.color && m.material.color.copy(c0));
    inBeam.set(new THREE.Vector3(XL + 0.04, yA, Z0), new THREE.Vector3(XG, yA, Z0), P.light === 'laser' ? 1 : 0.6);
    // сәулелер: тордан әр максимумға (жоғары ретте әлсіз); ақ жарықта әр ретке шеткі екі түсті ғана саламыз
    let bi = 0;
    const show = P.light === 'white' ? sp.filter((s) => s.k === 0 ? s.lam === 380 : s.lam === 400 || s.lam === 700) : sp;
    for (const s of show) {
      if (bi >= beams.length) break;
      const b = beams[bi++], end = new THREE.Vector3(xs, yA, Z0 + s.x);
      if (Math.abs(s.x) > 1.2) { const dir = end.clone().sub(new THREE.Vector3(XG, yA, Z0)).normalize(); end.copy(new THREE.Vector3(XG, yA, Z0).addScaledVector(dir, 1.2)); }
      const col = s.k === 0 && P.light !== 'laser' ? [1, 1, 1] : spectrumRGB(s.lam);
      b.group.children.forEach((m) => m.material && m.material.color && m.material.color.setRGB(...col));
      if (P.rays) b.set(new THREE.Vector3(XG, yA, Z0), end, Math.min(1, 0.25 + s.I)); else b.group.visible = false;
    }
    for (; bi < beams.length; bi++) beams[bi].group.visible = false;
    // графиктер
    const prof = []; const sig = P.light === 'laser' ? 0.004 : 0.0025;
    for (let i = 0; i <= 600; i++) { const x = -0.3 + (0.6 * i) / 600; let v = 0; for (const s of sp) v += (P.light === 'white' ? 0.35 : 1) * s.I * Math.exp(-(((x - s.x) / sig) ** 2)); prof.push([x * 100, Math.min(1.05, v)]); }
    chI.set(0, prof);
    const lam0 = P.light === 'laser' ? P.lam : 546, g0 = grating({ d: d(), lam: lam0 * 1e-9, L });
    const th = []; for (let k = -6; k <= 6; k += 0.5) th.push([k, Math.max(-1, Math.min(1, (k * lam0 * 1e-9) / d()))]);
    chS.set(0, th); chS.set(1, g0.orders.filter((o) => Math.abs(o.k) <= 6).map((o) => [o.k, Math.sin(o.phi)]));
  }
  function changed(key) {
    if (key === 'dark') lights.forEach(([l, i0]) => (l.intensity = P.dark ? i0 * 0.3 : i0));
    update();
  }
  function read() {
    const lam = (P.light === 'laser' ? P.lam : 546) * 1e-9, D = d(), s = lam / D;
    const x1 = s < 1 ? P.L * Math.tan(Math.asin(s)) : null;
    const tag = P.light === 'laser' ? '' : ' (546 нм, жасыл)';
    const w1 = 380e-9 / D < 1 && 760e-9 / D < 1 ? P.L * (Math.tan(Math.asin(760e-9 / D)) - Math.tan(Math.asin(380e-9 / D))) : null;
    return {
      d: D * 1e6, kmax: Math.floor(D / lam - 1e-12),
      x1: x1 == null ? 'жоқ (λ > d)' : `${fmt(x1 * 100, 1)} см${tag}${Math.abs(x1) > SW / 2 ? ' — экраннан тыс' : ''}`,
      phi1: x1 == null ? '—' : `${fmt((Math.asin(s) * 180) / Math.PI, 1)}°`,
      lm: x1 == null ? '—' : `${fmt((D * x1) / Math.hypot(P.L, x1) * 1e9, 0)} нм`,
      spr: w1 == null ? 'спектр толық сыймайды (760 нм > d)' : `${fmt(w1 * 100, 1)} см`,
    };
  }
  lab.view('Экран (алдынан)', { target: () => new THREE.Vector3(XG + P.L, yA, Z0), r: 0.5, th: -1.15, ph: 1.32 });
  lab.view('Жоғарыдан', { target: () => new THREE.Vector3(XG + P.L / 2, yA, Z0), r: 1.3, th: 0, ph: 0.15 });
  changed('dark');
}
