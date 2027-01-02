// Жылулық сәулелену: абсолют қара дененің моделі — ішкі қабырғалары қызған қуыс пештің кішкене тесігі.
// Планк формуласы B(λ,T) = 2hc²/λ⁵ · 1/(e^{hc/λkT} − 1), Вин заңы λ_max = b/T, Стефан — Больцман заңы R = σT⁴.
// Тесіктің түсі CIE 1931 көру функцияларының аналитикалық жуықтауы (Wyman, Sloan, Shirley, 2013) арқылы есептеледі.
// Ескерту: зертханалық пеш ≈ 1500–2000 К-ге дейін ғана қызады; жоғары температуралар (Күн, жұлдыздар) салыстыру үшін.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { planck, rayleighJeans, WIEN_B, SIGMA_SB } from '../physics.js';
import { spectrumRGB } from '../materials.js';

export const meta = {
  title: 'Абсолют қара дененің сәулеленуі',
  view: { target: new THREE.Vector3(0.06, TABLE_Y + 0.13, 0.0), r: 0.95, th: 0.32, ph: 1.2 },
  tip: 'Температураны өзгертіп, тесіктің түсін, спектрді және Вин, Стефан — Больцман заңдарын бақыла',
};
const Y = TABLE_Y, HOLE = 0.012;
const gs = (l, m, s1, s2) => Math.exp(-0.5 * ((l - m) / (l < m ? s1 : s2)) ** 2);
const cmf = (l) => [
  1.056 * gs(l, 599.8, 37.9, 31.0) + 0.362 * gs(l, 442.0, 16.0, 26.7) - 0.065 * gs(l, 501.1, 20.4, 26.2),
  0.821 * gs(l, 568.8, 46.9, 40.5) + 0.286 * gs(l, 530.9, 16.3, 31.1),
  1.217 * gs(l, 437.0, 11.8, 36.0) + 0.681 * gs(l, 459.0, 26.0, 13.8),
];
// T → сызықтық sRGB (ең үлкен компонент = 1) және салыстырмалы жарықтылық Y
export function blackbodyColor(T) {
  let X = 0, Yv = 0, Z = 0;
  for (let l = 380; l <= 780; l += 5) { const b = planck(l * 1e-9, T), c = cmf(l); X += b * c[0]; Yv += b * c[1]; Z += b * c[2]; }
  const r = 3.2406 * X - 1.5372 * Yv - 0.4986 * Z, g = -0.9689 * X + 1.8758 * Yv + 0.0415 * Z, bl = 0.0557 * X - 0.204 * Yv + 1.057 * Z;
  const rgb = [r, g, bl].map((v) => Math.max(0, v)), m = Math.max(...rgb);
  return { rgb: rgb.map((v) => v / m), Y: Yv * 5e-9 };
}
const example = (T) => (T < 1300 ? 'қою қызыл шоқ (электр плитасы)' : T < 1900 ? 'қызыл-сарғыш шоқ (пеш, балқыған металл)' : T < 3300 ? 'қыздыру шамының қылы (≈ 2800 К)' : T < 6500 ? 'Күннің беті (≈ 5800 К)' : 'ыстық көгілдір жұлдыз (мысалы, Сириус ≈ 9900 К)');

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'T', label: 'Температура T', min: 1000, max: 10000, step: 100, value: 5800, unit: 'К', digits: 0 },
    { type: 'check', key: 'rj', label: 'Классикалық Рэлей — Джинс қисығы', value: true },
    { type: 'check', key: 'cmp', label: '3000 К қисығымен салыстыру', value: true },
  ], update);
  lab.readouts([
    { key: 'lm', label: 'Вин заңы λ_max = b/T', unit: 'нм', digits: 0 },
    { key: 'reg', label: 'Максимум аймағы' },
    { key: 'Re', label: 'Энергетикалық жарқырау R = σT⁴', unit: 'МВт/м²', digits: 3 },
    { key: 'Ph', label: 'Тесіктен шығатын қуат P = σT⁴·S (d = 2,4 см)', unit: 'Вт', digits: 0 },
    { key: 'ex', label: 'Мысал' },
  ], read);
  lab.charts();
  const ch1 = lab.chart({ title: 'Спектрлік энергетикалық жарқырау (Планк формуласы)', x: { label: 'λ, нм', min: 100, max: 3000 }, y: { label: 'B, отн. бірл.', min: 0, max: 1.15 }, series: [{ name: 'T (қазір)', color: '#d4531a', width: 2.5 }, { name: '3000 К', color: '#1f6feb', width: 1.5 }, { name: 'Рэлей — Джинс', color: '#6a1b9a', dash: [6, 4], width: 1.5 }, { name: 'λ_max', color: '#111', dots: true }, { name: 'көрінетін аймақ', color: '#c9a400', width: 1 }] });
  const ch2 = lab.chart({ title: 'Стефан — Больцман заңы R = σT⁴', x: { label: 'T, К', min: 0, max: 10000 }, y: { label: 'R, МВт/м²', min: 0, max: 600 }, series: [{ name: 'R = σT⁴', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Қазір', color: '#d4531a', dots: true }] });
  lab.note('Температура артқанда сәулеленудің максимумы қысқа толқындарға ығысады (Вин заңы): қызыл → сары → ақ → көгілдір. Жалпы сәулелену қуаты T⁴-ке пропорционал өседі. Классикалық физика (Рэлей — Джинс) қысқа толқындарда шексіз энергия береді — «ультракүлгін апаты»; оны Планк кванттар гипотезасымен шешті.');

  // ---------- пеш (абсолют қара дене моделі) ----------
  const furn = new THREE.Group(); furn.position.set(-0.12, Y, 0); lab.add(furn);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 48), lab.MAT.painted(0xe6e1d6, 0.7)); body.rotation.x = Math.PI / 2; body.position.set(0, 0.13, 0); furn.add(body);
  const front = new THREE.Mesh(new THREE.RingGeometry(HOLE, 0.09, 64), lab.MAT.painted(0x2a2622, 0.85)); front.position.set(0, 0.13, 0.1202); furn.add(front);
  const frontRing = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.004, 10, 64), lab.MAT.metal('steel')); frontRing.position.set(0, 0.13, 0.12); furn.add(frontRing);
  for (const x of [-0.06, 0.06]) for (const z of [-0.08, 0.08]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 12), lab.MAT.metal('steel')); l.position.set(x, 0.025, z); furn.add(l); }
  // қуыс: ішкі қабырғалар біркелкі жарқырайды — тесіктің «түсі»
  const glowM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const cav = new THREE.Mesh(new THREE.CylinderGeometry(HOLE, HOLE, 0.03, 32, 1, true), glowM); cav.material.side = THREE.BackSide; cav.rotation.x = Math.PI / 2; cav.position.set(0, 0.13, 0.106); furn.add(cav);
  const back = new THREE.Mesh(new THREE.CircleGeometry(HOLE, 32), glowM); back.position.set(0, 0.13, 0.091); furn.add(back);
  const haloM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.022, 48), haloM); halo.position.set(0, 0.13, 0.122); halo.renderOrder = 3; furn.add(halo);
  const lightG = new THREE.PointLight(0xffffff, 0, 1.2, 2); lightG.position.set(0, 0.13, 0.32); furn.add(lightG);
  lab.tag(back, 'қуыстың тесігі — абсолют қара дене', new THREE.Vector3(0, 0.11, 0.03));
  // басқару блогы
  const ctl = I.multimeter({ unit: 'К', color: 0x37474f }); ctl.group.position.set(-0.16, Y, 0.2); ctl.group.rotation.y = 0.35; lab.add(ctl.group);
  lab.tag(ctl.group, 'Пеш температурасы', new THREE.Vector3(0, 0.1, 0));
  const cw = I.wire({ color: 0x222222, radius: 0.0025 }); lab.add(cw.group); cw.set(new THREE.Vector3(-0.18, Y + 0.1, -0.02), ctl.group.position.clone().add(new THREE.Vector3(0.0, 0.03, -0.04)), Y);
  // радиометр (термобаған) тесікке қаратылған
  const head = new THREE.Group(); head.position.set(0.06, Y + 0.13, 0.32); lab.add(head);
  const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.06, 32), lab.MAT.painted(0x263238, 0.4)); hb.rotation.x = Math.PI / 2; head.add(hb);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.02, 32, 1, true), lab.MAT.metal('chrome')); cone.rotation.x = Math.PI / 2; cone.position.z = -0.04; head.add(cone);
  head.lookAt(new THREE.Vector3(-0.12, Y + 0.13, 0.12)); head.rotateY(Math.PI);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 12), lab.MAT.metal('chrome')); post.position.set(0.06, Y + 0.065, 0.32); lab.add(post);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.008, 24), lab.MAT.painted(0x263238, 0.5)); foot.position.set(0.06, Y + 0.004, 0.32); lab.add(foot);
  const rad = I.multimeter({ unit: 'МВт/м²', color: 0xe7b92f }); rad.group.position.set(0.24, Y, 0.27); rad.group.rotation.y = -0.4; lab.add(rad.group);
  lab.tag(rad.group, 'Радиометр (термобаған)', new THREE.Vector3(0, 0.1, 0));
  const rw = I.wire({ color: 0xb71c1c }); lab.add(rw.group); rw.set(new THREE.Vector3(0.07, Y + 0.12, 0.345), rad.group.position.clone().add(new THREE.Vector3(-0.03, 0.03, -0.03)), Y);
  // спектр экраны (көрінетін аймақ, салыстырмалы жарықтылық)
  const scr = lab.MAT.drawTexture(1200, 420, (c, w, h, T) => {
    c.fillStyle = '#0b0d10'; c.fillRect(0, 0, w, h);
    const x0 = 40, x1 = w - 40, l0 = 380, l1 = 750, top = 70, bot = 300;
    let mx = 0; for (let l = l0; l <= l1; l += 2) mx = Math.max(mx, planck(l * 1e-9, T));
    for (let x = x0; x < x1; x++) {
      const l = l0 + ((x - x0) / (x1 - x0)) * (l1 - l0), k = planck(l * 1e-9, T) / mx, c3 = spectrumRGB(Math.min(719, l)).map((v) => Math.max(0, v));
      c.fillStyle = `rgb(${c3.map((v) => Math.round(255 * Math.min(1, v * k) ** 0.8)).join(',')})`; c.fillRect(x, top, 1.5, bot - top);
      if (x % 2 === 0) { c.fillStyle = '#e9eef2'; c.fillRect(x, bot - 6 - (bot - top - 20) * k, 2, 3); }
    }
    c.fillStyle = '#c9d2da'; c.font = '600 30px "IBM Plex Sans", sans-serif'; c.textAlign = 'left'; c.fillText('Көрінетін спектр: салыстырмалы жарықтылық', x0, 46);
    c.font = '500 26px "IBM Plex Mono", monospace'; c.textAlign = 'center';
    for (let l = 400; l <= 750; l += 50) { const x = x0 + ((l - l0) / (l1 - l0)) * (x1 - x0); c.fillRect(x - 1, bot + 6, 2, 14); c.fillText(String(l), x, bot + 48); }
    c.textAlign = 'right'; c.fillText('λ, нм', x1, bot + 100);
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.126), new THREE.MeshBasicMaterial({ map: scr.tex, toneMapped: false })); screen.position.set(0.3, Y + 0.2, -0.12); screen.rotation.y = -0.45; lab.add(screen);
  const sf = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.146, 0.01), lab.MAT.painted(0x1d2226, 0.5)); sf.position.copy(screen.position); sf.rotation.y = -0.45; sf.translateZ(-0.006); lab.add(sf);
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.13, 12), lab.MAT.metal('chrome')); sp.position.set(0.3, Y + 0.065, -0.125); lab.add(sp);
  const spf = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.008, 24), lab.MAT.painted(0x263238, 0.5)); spf.position.set(0.3, Y + 0.004, -0.125); lab.add(spf);

  // графиктің жоғарғы шегінен асатын бөлігі кесіледі (Рэлей — Джинс қисығы қысқа толқындарда шексіз өседі)
  function curve(T, f, norm) { const a = []; let prev = null; for (let l = 100; l <= 3000; l += 10) { const v = f(l * 1e-9, T) / norm; if (v > 1.15) { prev = l; continue; } if (prev !== null && !a.length) a.push([prev, 1.15]); a.push([l, v]); } return a; }
  function update() {
    const T = P.T, col = blackbodyColor(T), lm = (WIEN_B / T) * 1e9;
    // тесіктің түсі мен жарықтығы (көрінетін жарықтылық T-мен күрт өседі; экранда логарифмдік сығылған)
    const br = Math.min(1, 0.18 + 0.82 * Math.max(0, Math.log10(col.Y / blackbodyColor(1000).Y) / Math.log10(blackbodyColor(10000).Y / blackbodyColor(1000).Y)));
    glowM.color.setRGB(col.rgb[0] * br, col.rgb[1] * br, col.rgb[2] * br);
    haloM.color.setRGB(col.rgb[0], col.rgb[1], col.rgb[2]); haloM.opacity = 0.1 + 0.35 * br; halo.scale.setScalar(0.8 + 0.7 * br);
    lightG.color.setRGB(col.rgb[0], col.rgb[1], col.rgb[2]); lightG.intensity = 0.25 * br * br;
    ctl.show(fmt(T, 0)); rad.show(fmt((SIGMA_SB * T ** 4) / 1e6, 2)); scr.redraw(T);
    const norm = planck((WIEN_B / T), T), n2 = Math.max(norm, P.cmp ? planck(WIEN_B / 3000, 3000) : 0);
    ch1.set(0, curve(T, planck, n2)); ch1.set(1, P.cmp ? curve(3000, planck, n2) : []); ch1.set(2, P.rj ? curve(T, rayleighJeans, n2) : []);
    ch1.set(3, lm <= 3000 ? [[lm, norm / n2]] : []); ch1.set(4, [[380, 0], [380, 1.1], [750, 1.1], [750, 0]]);
    const sb = []; for (let t = 0; t <= 10000; t += 100) sb.push([t, (SIGMA_SB * t ** 4) / 1e6]); ch2.set(0, sb); ch2.set(1, [[T, (SIGMA_SB * T ** 4) / 1e6]]);
  }
  lab.onReset(update);
  function read() {
    const T = P.T, lm = (WIEN_B / T) * 1e9;
    return { lm, reg: lm < 380 ? 'ультракүлгін' : lm > 750 ? 'инфрақызыл' : 'көрінетін жарық', Re: (SIGMA_SB * T ** 4) / 1e6, Ph: SIGMA_SB * T ** 4 * Math.PI * HOLE * HOLE, ex: example(T) };
  }
  lab.view('Тесік', { target: new THREE.Vector3(-0.12, Y + 0.13, 0.12), r: 0.3, th: 0.0, ph: 1.5 });
  lab.view('Спектр', { target: new THREE.Vector3(0.3, Y + 0.2, -0.12), r: 0.45, th: -0.45, ph: 1.5 });
  update();
}
