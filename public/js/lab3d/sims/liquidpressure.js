// Сұйықтың қысымы: p = p₀ + ρgh. Датчик (резеңке жарғақты қорапша) резеңке түтікпен U-тәрізді манометрге жалғанған:
// манометрдегі сұйық деңгейлерінің айырымы Δh = ρgh/(ρ_м g) = ρh/ρ_м (ρ_м — манометр сұйығы: су; сынап үшін — сынап).
// Датчикті сүйреп тереңдігін өзгерт, жарғақты бұрып қысымның барлық бағытта бірдей екенін тексер (Паскаль заңы).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH } from '../physics.js';

export const meta = {
  title: 'Сұйықтың қысымы',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.3, 0.02), r: 1.3, th: 0.25, ph: 1.32 },
  tip: 'Датчикті (қызыл жарғақ) тышқанмен жоғары-төмен сүйре · жарғақты бұрып көр — бір тереңдікте қысым өзгермейді',
};
const LIQ = { water: ['Су', 1000, 0x5aa6e0], salt: ['Теңіз суы', 1030, 0x2f8fa8], oil: ['Керосин', 800, 0xe6c75a], hg: ['Сынап', 13600, 0xaab0b8] };
const XV = -0.18, RV = 0.09, HV = 0.5, HL = 0.45, XM = 0.2, ARM = 0.05, HM = 0.62, YM0 = TABLE_Y + 0.08;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'liq', label: 'Сұйық', value: 'water', options: Object.keys(LIQ).map((k) => [k, `${LIQ[k][0]} (ρ = ${LIQ[k][1]} кг/м³)`]) },
    { type: 'select', key: 'dir', label: 'Жарғақтың бағыты', value: 'up', options: [['up', 'Жоғары'], ['side', 'Бүйірге'], ['down', 'Төмен']] },
    { type: 'range', key: 'h', label: 'Датчиктің тереңдігі h', min: 0, max: 40, step: 0.5, value: 20, unit: 'см', digits: 1 },
    { type: 'check', key: 'atm', label: 'Атмосфералық қысымды қосу (p₀ = 101,3 кПа)', value: false },
  ], (k) => { if (k === 'liq') { recs.length = 0; theory(); setLiquid(); } update(); if (k === 'h' || k === 'liq') record(); });
  const rho = () => LIQ[P.liq][1], rhoM = () => (P.liq === 'hg' ? 13600 : 1000), ph = () => rho() * G_EARTH * P.h * 0.01;
  lab.readouts([
    { key: 'h', label: 'Тереңдік h', unit: 'см', digits: 1 },
    { key: 'ph', label: 'Гидростатикалық қысым ρgh', unit: 'кПа', digits: 3 },
    { key: 'p', label: 'Датчиктегі толық қысым', unit: 'кПа', digits: 2 },
    { key: 'dh', label: 'Манометрдегі деңгейлер айырымы Δh', unit: 'см', digits: 1 },
    { key: 'man', label: 'Манометр сұйығы' },
  ], () => ({ h: P.h, ph: ph() / 1000, p: (ph() + (P.atm ? 101325 : 0)) / 1000, dh: ((rho() * P.h) / rhoM()), man: P.liq === 'hg' ? 'сынап (су манометрге сыймайды)' : 'су' }));
  lab.charts();
  const ch = lab.chart({ title: 'Қысымның тереңдікке тәуелділігі p(h)', x: { label: 'h, см', min: 0, max: 40 }, y: { label: 'ρgh, кПа', min: 0, minSpan: 5 }, series: [{ name: 'p = ρgh', color: '#8a94a0', width: 1.5, dash: [5, 4] }, { name: 'өлшеулер', color: '#d2382b', width: 0, dots: true }] });
  lab.note('Сұйық ішіндегі қысым тек тереңдікке және сұйықтың тығыздығына тәуелді: p = ρgh (ыдыстың пішініне тәуелсіз — гидростатикалық парадокс). Бір тереңдікте қысым барлық бағытта бірдей (Паскаль заңы) — жарғақты жоғары, бүйірге, төмен бұрғанда манометрдің көрсетуі өзгермейді. Сұйық бетіне атмосфера қысымы p₀ әсер етеді, сондықтан толық қысым p = p₀ + ρgh.');

  // ---------- ыдыс ----------
  const glass = lab.MAT.glass(lab.quality);
  const ves = new THREE.Mesh(new THREE.CylinderGeometry(RV, RV, HV, 48, 1, true), glass); ves.position.set(XV, TABLE_Y + HV / 2 + 0.005, 0); lab.add(ves);
  const vbot = new THREE.Mesh(new THREE.CylinderGeometry(RV + 0.004, RV + 0.004, 0.01, 48), glass); vbot.position.set(XV, TABLE_Y + 0.005, 0); lab.add(vbot);
  let liqM = lab.MAT.liquid(lab.quality, { color: LIQ.water[2] });
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(RV - 0.003, RV - 0.003, HL, 48), liqM); liq.position.set(XV, TABLE_Y + 0.01 + HL / 2, 0); lab.add(liq);
  const Ysurf = TABLE_Y + 0.01 + HL;
  // тереңдік сызғышы (ыдыстың сыртында, беттен төмен қарай)
  const ruler = lab.MAT.drawTexture(96, 1024, (c, w, h) => { c.fillStyle = '#f3efe2'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; c.font = '600 30px "IBM Plex Mono", monospace'; for (let cm = 0; cm <= 44; cm++) { const y = (cm / 44) * h * 0.98 + 4; c.fillRect(0, y - 1, cm % 5 === 0 ? 40 : 22, 2); if (cm % 5 === 0 && cm > 0) c.fillText(String(cm), 44, y + 10); } });
  const rl = new THREE.Mesh(new THREE.PlaneGeometry(0.025, 0.44), new THREE.MeshBasicMaterial({ map: ruler.tex })); rl.position.set(XV + RV + 0.018, Ysurf - 0.22, 0.02); lab.add(rl);
  lab.tag(rl, 'h, см (беттен)', new THREE.Vector3(0.02, 0.25, 0));
  // датчик: жарғақты қорапша + түтік
  const probe = new THREE.Group(); lab.add(probe);
  const box = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 32), lab.MAT.painted(0x2f3a44, 0.4)); probe.add(box);
  const memb = new THREE.Mesh(new THREE.CircleGeometry(0.016, 32), new THREE.MeshStandardMaterial({ color: 0xd2382b, roughness: 0.7, side: THREE.DoubleSide })); probe.add(memb);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1, 10), lab.MAT.metal('steel')); lab.add(stem);
  const tube = I.wire({ color: 0x8a5a3a, slack: 1.1, radius: 0.0035 }); lab.add(tube.group);
  const pT = lab.tag(probe, 'Датчик', new THREE.Vector3(0.05, 0.03, 0));
  lab.draggable(probe, { normal: new THREE.Vector3(0, 0, 1), onDrag(p) { const h = Math.max(0, Math.min(40, Math.round(((Ysurf - p.y) / 0.01) * 2) / 2)); P.h = h; lab.setP('h', h); update(); }, onEnd() { record(); } });
  // U-манометр
  const man = new THREE.Group(); man.position.set(XM, YM0, 0); lab.add(man);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.16, HM + 0.06, 0.012), lab.MAT.wood({ tone: [200, 170, 130] })); board.position.set(0, HM / 2 - 0.01, -0.02); man.add(board);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.12), lab.MAT.painted(0x2f3a44, 0.5)); stand.position.set(XM, TABLE_Y + 0.006, -0.01); lab.add(stand);
  const stPost = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, YM0 - TABLE_Y, 10), lab.MAT.metal('steel')); stPost.position.set(XM, (YM0 + TABLE_Y) / 2, -0.03); lab.add(stPost);
  const tubeG = new THREE.CylinderGeometry(0.006, 0.006, HM, 20, 1, true);
  const armL = new THREE.Mesh(tubeG, glass), armR = new THREE.Mesh(tubeG, glass); armL.position.set(-ARM, HM / 2, 0); armR.position.set(ARM, HM / 2, 0); man.add(armL, armR);
  const bend = new THREE.Mesh(new THREE.TorusGeometry(ARM, 0.006, 12, 32, Math.PI), glass); bend.rotation.z = Math.PI; man.add(bend);
  let manM = lab.MAT.liquid(lab.quality, { color: 0x3f7fd8, opacity: 0.85 });
  const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 1, 16), manM), colR = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 1, 16), manM), colB = new THREE.Mesh(new THREE.TorusGeometry(ARM, 0.0052, 10, 32, Math.PI), manM);
  colB.rotation.z = Math.PI; man.add(colL, colR, colB);
  const scaleM = lab.MAT.drawTexture(96, 1024, (c, w, h) => { c.fillStyle = '#f7f3e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; c.font = '600 26px "IBM Plex Mono", monospace'; for (let cm = -30; cm <= 30; cm++) { const y = h / 2 - (cm / (HM * 100)) * h; c.fillRect(0, y - 1, cm % 5 === 0 ? 36 : 18, 2); if (cm % 5 === 0) c.fillText(String(cm), 40, y + 9); } });
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.03, HM), new THREE.MeshBasicMaterial({ map: scaleM.tex })); sm.position.set(0, HM / 2, -0.012); man.add(sm);
  const H0 = HM / 2; // нөлдік деңгей
  const mT = lab.tag(man, 'U-тәрізді манометр', new THREE.Vector3(0, HM + 0.06, 0)), dT = lab.tag(man, '', new THREE.Vector3(0.11, HM / 2, 0));
  const dhLine = new THREE.Mesh(new THREE.BoxGeometry(2 * ARM + 0.03, 0.0008, 0.0008), new THREE.MeshBasicMaterial({ color: 0xd2382b })); man.add(dhLine);
  const dhLine2 = dhLine.clone(); man.add(dhLine2);

  function setLiquid() {
    liqM = P.liq === 'hg' ? new THREE.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 0.9, roughness: 0.2 }) : new THREE.MeshPhysicalMaterial({ color: LIQ[P.liq][2], transparent: true, opacity: 0.6, roughness: 0.08, depthWrite: false }); liq.material = liqM; liq.renderOrder = 1;
    manM = P.liq === 'hg' ? new THREE.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 0.9, roughness: 0.2 }) : new THREE.MeshStandardMaterial({ color: 0x2f6fd0, roughness: 0.3 });
    colL.material = colR.material = colB.material = manM;
  }
  const recs = [], seen = new Set();
  function record() { const k = `${P.liq}|${P.h}`; if (seen.has(k)) return; seen.add(k); recs.push([P.h, ph() / 1000]); ch.set(1, recs.slice()); }
  function theory() { ch.set(0, [[0, 0], [40, (rho() * G_EARTH * 0.4) / 1000]]); ch.set(1, recs.slice()); seen.clear(); }
  function update() {
    const y = Ysurf - P.h * 0.01, x = XV + 0.02;
    probe.position.set(x, y, 0);
    probe.rotation.set(P.dir === 'up' ? 0 : P.dir === 'down' ? Math.PI : 0, 0, P.dir === 'side' ? -Math.PI / 2 : 0);
    memb.rotation.x = -Math.PI / 2; memb.position.y = 0.0085;
    // жарғақтың майысуы ~ қысым
    memb.scale.set(1, 1, 1); memb.position.y = 0.0085 - 0.004 * Math.min(1, ph() / 60000);
    // датчиктің тіреуіші (ыдыстан жоғары шығатын түтік)
    const top = Ysurf + 0.08; stem.scale.y = top - y; stem.position.set(x + (P.dir === 'side' ? -0.0 : 0), (top + y) / 2 + 0.005, 0);
    tube.set(new THREE.Vector3(x, top, 0), new THREE.Vector3(XM - ARM, YM0 + HM, 0), TABLE_Y);
    // манометр: сол иін датчикке жалғанған → сол жақ деңгей төмендейді
    const dh = (rho() * P.h * 0.01) / rhoM(), half = Math.min(0.29, dh / 2);
    const yl = H0 - half, yr = H0 + half;
    colL.scale.y = Math.max(0.001, yl); colL.position.set(-ARM, yl / 2, 0); colR.scale.y = Math.max(0.001, yr); colR.position.set(ARM, yr / 2, 0);
    dhLine.position.set(0, yl, 0.007); dhLine2.position.set(0, yr, 0.007);
    dT.offset.set(0.11, H0, 0); dT.set(`Δh = ${fmt(dh * 100, 1)} см`);
    pT.set(`Датчик: h = ${fmt(P.h, 1)} см`);
    mT.set(`U-тәрізді манометр (${P.liq === 'hg' ? 'сынап' : 'су'})`);
  }
  lab.view('Манометр (жақыннан)', { target: new THREE.Vector3(XM, YM0 + HM / 2, 0), r: 0.55, th: 0.1, ph: 1.5 });
  setLiquid(); theory(); update(); record();
}
