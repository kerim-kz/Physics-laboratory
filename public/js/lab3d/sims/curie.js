// Ферромагнетиктер және Кюри нүктесі: жіпке ілінген үлгі (шеге) магнитке тартылып тұрады. Оны спирт шамымен қыздырғанда Кюри
// температурасынан жоғары магниттік қасиетін жоғалтып, магниттен ажырайды, жалыннан шығып суиды да, қайта тартылады (Кюри «қозғалтқышы»).
// Магниттелу M(T) = (1 − T/Tк)^0,35 (T, Tк — кельвинмен), қыздыру/суыту — жуықтап экспоненциал; барлық коэффициенттер 2D нұсқамен бірдей
// (сапалық модель: маятник теңдеуі өлшемсіз, жылу берілу жылдамдығы болжам).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { curieM } from '../physics.js';

export const meta = {
  title: 'Ферромагнетиктер және Кюри нүктесі',
  view: { target: new THREE.Vector3(0.03, TABLE_Y + 0.2, 0), r: 0.85, th: 0.2, ph: 1.3 },
  tip: 'Шамды қосып, үлгінің температурасын бақыла: Кюри нүктесінде не болады? · шамды сөндіргенде үлгі қайта тартыла ма?',
};
const Y = TABLE_Y, MATS = { fe: ['Темір', 770], ni: ['Никель', 358], gd: ['Гадолиний', 20] }, L = 0.3, AMAX = 0.45;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'm', label: 'Ферромагнетик', value: 'ni', options: Object.keys(MATS).map((k) => [k, `${MATS[k][0]} (Tк = ${MATS[k][1]} °C)`]) },
    { type: 'check', key: 'fire', label: 'Жылытқыш қосулы', value: true },
  ], (k) => { if (k === 'm') init(); });
  const S = { t: 0, T: 20, ang: AMAX, w: 0, lastH: 0 };
  const Tc = () => MATS[P.m][1], amb = () => (Tc() < 50 ? 5 : 20);
  lab.readouts([
    { key: 't', label: 'Үлгінің температурасы', unit: '°C', digits: 0 },
    { key: 'tc', label: 'Кюри температурасы', unit: '°C', digits: 0 },
    { key: 'M', label: 'Магниттелу (салыстырмалы) M/M₀', digits: 2 },
    { key: 'a', label: 'Жіптің тіктен ауытқуы', unit: '°', digits: 0 },
    { key: 'st', label: 'Күйі' },
  ], () => ({ t: S.T, tc: Tc(), M: curieM(S.T, Tc()), a: (S.ang * 180) / Math.PI, st: S.T < Tc() ? 'ферромагнетик — магнитке тартылады' : 'парамагнетик — магниттік қасиеті әлсіз' }));
  lab.charts();
  const ch = lab.chart({ title: 'Үлгінің температурасы және магниттелуі', x: { label: 't, с', min: 0, window: 60 }, y: { label: 'T, °C', min: 0, minSpan: 50 }, series: [{ name: 'T(t)', color: '#d4531a', width: 2 }, { name: 'Кюри нүктесі Tк', color: '#8a94a0', dash: [6, 4], width: 1.5 }] });
  const chM = lab.chart({ title: 'Магниттелудің температураға тәуелділігі M(T)', x: { label: 'T, °C', min: 0, max: 1000 }, y: { label: 'M/M₀', min: 0, max: 1.05 }, series: [{ name: 'M(T)', color: '#1f6feb', width: 2 }, { name: 'Қазіргі күй', color: '#d2382b', dots: true, width: 0 }] });
  lab.note('Ферромагнетикте атомдардың магниттік моменттері домендер ішінде бір бағытта тізіледі. Температура артқанда жылулық қозғалыс бұл ретті бұзады, ал Кюри температурасында домендер ыдырайды — зат парамагнетикке айналады. Суығанда ферромагниттік қасиеті қайта оралады. Гадолинийдің Кюри нүктесі бөлме температурасына жақын (≈ 20 °C), сондықтан оны жылы ауамен де «сөндіруге» болады.');

  // ---------- штатив, жіп, үлгі ----------
  const st = I.stand({ height: 0.42, armLen: 0.22 }); st.group.position.set(-0.2, Y, 0); lab.add(st.group);
  lab.scene.updateMatrixWorld(true);
  const piv = st.hook.getWorldPosition(new THREE.Vector3());
  const thr = I.string(); thr.mesh.position.copy(piv); lab.add(thr.mesh);
  const nail = new THREE.Group(); lab.add(nail);
  const nailM = new THREE.MeshStandardMaterial({ color: 0x8f99a3, metalness: 0.85, roughness: 0.4, emissive: 0xff3a00, emissiveIntensity: 0 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.07, 16), nailM); shaft.rotation.z = Math.PI / 2; nail.add(shaft);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.002, 20), nailM); head.rotation.z = Math.PI / 2; head.position.x = -0.035; nail.add(head);
  const tipC = new THREE.Mesh(new THREE.ConeGeometry(0.0042, 0.012, 16), nailM); tipC.rotation.z = -Math.PI / 2; tipC.position.x = 0.041; nail.add(tipC);
  const sTag = lab.tag(nail, '', new THREE.Vector3(-0.02, 0.05, 0));
  const at = (a) => new THREE.Vector3(piv.x + Math.sin(a) * L, piv.y - Math.cos(a) * L, 0);
  // ---------- магнит ----------
  const stuck = at(AMAX), MX = stuck.x + 0.046 + 0.05;
  const sup = new THREE.Mesh(new THREE.BoxGeometry(0.08, stuck.y - Y - 0.012, 0.05), lab.MAT.wood({ tone: [150, 110, 70] })); sup.position.set(MX + 0.02, Y + (stuck.y - Y - 0.012) / 2, 0); lab.add(sup);
  const mag = new THREE.Group(); mag.position.set(MX, stuck.y, 0); lab.add(mag);
  const mN = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.024, 0.024), lab.MAT.painted(0xd2382b, 0.45)); mN.position.x = -0.025; mag.add(mN);
  const mS = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.024, 0.024), lab.MAT.painted(0x1f5fd1, 0.45)); mS.position.x = 0.025; mag.add(mS);
  const lblT = lab.MAT.drawTexture(256, 64, (c, w, h) => { c.fillStyle = '#fff'; c.font = '700 44px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', w / 4, h / 2); c.fillText('S', (3 * w) / 4, h / 2); });
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.025), new THREE.MeshBasicMaterial({ map: lblT.tex, transparent: true })); lbl.position.set(0, 0, 0.0125); mag.add(lbl);
  lab.tag(mag, 'Тұрақты магнит', new THREE.Vector3(0.02, 0.03, 0));
  // ---------- спирт шамы ----------
  const lamp = new THREE.Group(); lamp.position.set(stuck.x - 0.006, Y, 0); lab.add(lamp);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xe8f2f3, transmission: 0.9, roughness: 0.05, thickness: 0.004, transparent: true, opacity: 0.5 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.03, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), glass); body.rotation.x = Math.PI; body.scale.y = 0.9; body.position.y = 0.027; lamp.add(body);
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.012, 24), new THREE.MeshPhysicalMaterial({ color: 0xcfe7ff, transparent: true, opacity: 0.55, roughness: 0.1 })); liquid.position.y = 0.01; lamp.add(liquid);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.018, 20), lab.MAT.metal('brass')); neck.position.y = 0.036; lamp.add(neck);
  const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.008, 10), lab.MAT.painted(0x3a3027, 1)); wick.position.y = 0.049; lamp.add(wick);
  const flM = new THREE.MeshBasicMaterial({ color: 0xffa531, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
  const flIn = new THREE.MeshBasicMaterial({ color: 0x6f9bff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
  const fl = new THREE.Mesh(new THREE.SphereGeometry(0.009, 20, 14), flM); fl.position.y = 0.072; fl.scale.set(1, 2.6, 1); fl.userData.shadow = false; lamp.add(fl);
  const fl2 = new THREE.Mesh(new THREE.SphereGeometry(0.005, 16, 10), flIn); fl2.position.y = 0.062; fl2.scale.set(1, 2, 1); fl2.userData.shadow = false; lamp.add(fl2);
  const fLight = new THREE.PointLight(0xff9a40, 0, 0.6, 2); fLight.position.y = 0.08; lamp.add(fLight);
  const lampTag = lab.tag(lamp, '', new THREE.Vector3(-0.05, 0.02, 0.04));
  // ---------- пирометр (қашықтан өлшейтін термометр) ----------
  const pyro = new THREE.Group(); pyro.position.set(-0.13, Y, 0.17); pyro.rotation.y = 0.35; lab.add(pyro);
  const pb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, 0.06), lab.MAT.plastic(0xe7b92f, 0.45)); pb.position.y = 0.0175; pyro.add(pb);
  const pd = lab.MAT.drawTexture(320, 112, (c, w, h, T = 20) => { c.fillStyle = '#0c1410'; c.fillRect(0, 0, w, h); c.font = '700 64px "IBM Plex Mono", monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = '#e8ecef'; c.fillText(`${Math.round(T)} °C`, w - 14, h / 2 + 4); });
  const pdm = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.028), new THREE.MeshBasicMaterial({ map: pd.tex })); pdm.rotation.x = -Math.PI / 2; pdm.position.y = 0.0356; pyro.add(pdm);
  lab.tag(pyro, 'Пирометр (үлгінің температурасы)', new THREE.Vector3(0, 0.06, 0));
  // ---------- домендер моделі ----------
  const board = new THREE.Group(); board.position.set(0.36, Y + 0.2, -0.12); board.rotation.y = -0.45; lab.add(board);
  const bp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.008), lab.MAT.painted(0x1c2630, 0.7)); board.add(bp);
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.02), lab.MAT.painted(0x2b3138, 0.6)); leg.position.set(0, -0.2, -0.01); board.add(leg);
  const legB = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.01, 0.06), lab.MAT.painted(0x2b3138, 0.6)); legB.position.set(0, -0.295, -0.01); board.add(legB);
  lab.tag(bp, 'Үлгідегі магниттік домендер (модель)', new THREE.Vector3(0, 0.12, 0));
  const doms = [], rng = (() => { let s = 11; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const arM = new THREE.MeshStandardMaterial({ color: 0x8fd0ff, emissive: 0x2a6fa8, emissiveIntensity: 0.5, roughness: 0.5 });
  for (let i = 0; i < 36; i++) {
    const g = new THREE.Group(); g.position.set(-0.075 + (i % 6) * 0.03, 0.075 - Math.floor(i / 6) * 0.03, 0.007); board.add(g);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.016, 8), arM); sh.position.y = -0.003; g.add(sh);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(0.0045, 0.009, 12), arM); hd.position.y = 0.009; g.add(hd);
    doms.push({ g, a0: rng() * 6.283 });
  }
  // ---------- қозғалыс ----------
  lab.onStep((dt) => {
    const tc = Tc(), M = curieM(S.T, tc);
    S.t += dt;
    const target = P.fire ? (S.ang > 0.3 ? tc * 1.25 + 60 : tc * 0.6) : amb(); // жалыннан алыстаса, баяу қызады / суиды
    S.T += (target - S.T) * dt * (P.fire ? 0.25 : 0.18);
    const Fm = S.T < tc ? 2.6 + 3 * M : 0, acc = -4 * Math.sin(S.ang) + Fm * (S.ang > 0.2 ? 1 : 0.4) - 0.6 * S.w;
    if (S.ang >= AMAX && Fm > 4 * Math.sin(AMAX)) { S.ang = AMAX; S.w = 0; }
    else { S.w += acc * dt; S.ang += S.w * dt; if (S.ang > AMAX) { S.ang = AMAX; S.w = 0; } }
    if (S.t - S.lastH > 0.25) { S.lastH = S.t; ch.push(0, S.t, S.T); ch.push(1, S.t, tc); }
  });
  lab.onFrame((dt, t) => {
    const tc = Tc(), M = curieM(S.T, tc), p = at(S.ang);
    thr.mesh.rotation.z = S.ang; thr.set(L - 0.003);
    nail.position.copy(p); nail.rotation.z = S.ang * 0.3;
    const hot = Math.max(0, Math.min(1, (S.T - 450) / 450));
    nailM.emissiveIntensity = hot * 1.4; nailM.color.setHex(P.m === 'gd' ? 0xb9bec4 : 0x8f99a3);
    sTag.set(`${MATS[P.m][0]}: ${Math.round(S.T)} °C`);
    const on = P.fire, f = 1 + 0.08 * Math.sin(t * 23) + 0.05 * Math.sin(t * 37);
    fl.visible = fl2.visible = on; fl.scale.set(1, 2.6 * f, 1); fLight.intensity = on ? 0.5 * f : 0;
    lampTag.set(P.m === 'gd' ? (on ? 'Жылытқыш (≈ 85 °C-қа дейін)' : 'Жылытқыш сөндірілген') : on ? 'Спирт шамы жанып тұр' : 'Спирт шамы сөндірілген');
    pd.redraw(S.T);
    doms.forEach((d, i) => { const a = (d.a0 - Math.PI) * (S.T < tc ? Math.pow(1 - M, 2) * 0.6 : 1), jit = S.T >= tc ? Math.sin(t * 7 + i) * 1.2 : 0; d.g.rotation.z = -(a + jit); });
    arM.color.setHex(S.T < tc ? 0x8fd0ff : 0xb8c0c8);
    chM.set(1, [[S.T, M]]);
  });
  function init() {
    const tc = Tc(); S.t = 0; S.lastH = 0; S.T = amb(); S.ang = AMAX; S.w = 0; ch.clear();
    ch.config({ y: { label: 'T, °C', min: 0, minSpan: tc < 50 ? 100 : 1100 } });
    const hi = tc < 50 ? 100 : 1000, pts = []; for (let i = 0; i <= 200; i++) { const T = (hi * i) / 200; pts.push([T, curieM(T, tc)]); }
    chM.config({ x: { label: 'T, °C', min: 0, max: hi } }); chM.set(0, pts);
  }
  lab.onReset(() => { init(); lab.play(); });
  lab.view('Үлгі мен магнит', { target: stuck.clone(), r: 0.35, th: 0.2, ph: 1.4 });
  lab.view('Домендер', { target: board.position.clone(), r: 0.4, th: -0.45, ph: 1.45 });
  init(); lab.play();
}
