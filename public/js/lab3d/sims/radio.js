// Радиобайланыс: дыбыс сигналы жоғары жиілікті тасымалдаушы тербелістерді модуляциялайды (АМ), антенна арқылы таратылады,
// қабылдағыштың тербелмелі контуры (L = 200 мкГн, айнымалы конденсатор) станцияға бапталады, диод детекторлайды, телефон дыбыс шығарады.
// f₀ = 1/(2π√(LC)); контурдың сапалылығы Q = 30 (шартты). Осциллограф кезеңдерді сапалы көрсетеді (тасымалдаушы жиілігі кішірейтілген).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { lcC, resonanceAmp } from '../physics.js';

const ST = [[600, 'Қазақ радиосы', 0xd2382b], [900, 'Шалқар', 0x2b8a3e], [1300, 'Жаңа станция', 0x1f5fd1]], LH = 200e-6, QF = 30;
const Y = TABLE_Y;
export const meta = {
  title: 'Радиобайланыс: модуляция, тарату, қабылдау, детекторлау',
  view: { target: new THREE.Vector3(-0.12, Y + 0.14, -0.06), r: 1.3, th: 0.12, ph: 1.22 },
  tip: 'Айнымалы конденсатордың тұтқасын бұрап (бапталу жиілігі), радиостанцияны «ұста» · резонанс: контурдың меншікті жиілігі станция жиілігіне тең',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'tune', label: 'Қабылдағыштың бапталу жиілігі', min: 400, max: 1500, step: 5, value: 600, unit: 'кГц', digits: 0 },
    { type: 'range', key: 'm', label: 'Модуляция тереңдігі', min: 0.1, max: 1, step: 0.1, value: 0.6, digits: 1 },
    { type: 'select', key: 'stage', label: 'Осциллографта', value: 'all', options: [['all', 'Барлық кезең'], ['mod', 'Модуляция (таратқыш)'], ['det', 'Детекторлау (қабылдағыш)']] },
  ], () => update());
  const gain = () => { let best = 0, idx = 0; ST.forEach((s, i) => { const g = resonanceAmp(P.tune, s[0], QF); if (g > best) { best = g; idx = i; } }); return { best, idx }; };
  lab.readouts([
    { key: 'C', label: 'Контурдың сыйымдылығы C = 1/(4π²f²L)', unit: 'пФ', digits: 0 },
    { key: 'lam', label: 'Толқын ұзындығы λ = c/ν', unit: 'м', digits: 0 },
    { key: 'g', label: 'Қабылданған сигналдың салыстырмалы амплитудасы', unit: '%', digits: 0 },
    { key: 'st', label: 'Қабылданған станция' },
  ], () => { const g = gain(); return { C: lcC(P.tune * 1e3, LH) * 1e12, lam: 3e8 / (P.tune * 1e3), g: g.best * 100, st: g.best > 0.5 ? `${ST[g.idx][1]} (${ST[g.idx][0]} кГц)` : 'шу… станция жоқ' }; });
  lab.charts();
  const ch = lab.chart({ title: 'Контурдың резонанстық қисығы және станциялар', x: { label: 'f, кГц', min: 400, max: 1500 }, y: { label: 'A/A₀', min: 0, max: 1.05 }, series: [{ name: 'контурдың сезімталдығы', color: '#8a94a0', width: 2 }, { name: 'станциялар', color: '#d2382b', width: 0, dots: true }, { name: 'қабылданатын сигнал', color: '#1f5fd1', width: 0, dots: true }] });
  lab.note('Дыбыс тербелістерінің жиілігі (20 Гц – 20 кГц) тым төмен, оларды антенна тиімді шығара алмайды. Сондықтан таратқышта дыбыс сигналы жоғары жиілікті (жүздеген кГц) тасымалдаушы тербелістердің амплитудасын өзгертеді — бұл амплитудалық модуляция. Антенна электромагниттік толқындарды λ = c/ν ұзындықпен таратады. Қабылдағыш антеннасында барлық станцияның сигналдары бар; тербелмелі контур тек өзінің меншікті жиілігіне f₀ = 1/(2π√(LC)) тең жиіліктегі сигналды күшейтеді (резонанс). Айнымалы конденсатордың сыйымдылығын өзгертіп, контурды керекті станцияға баптаймыз. Диод токты бір бағытта ғана өткізеді (детекторлау), ал телефонның мембранасы тек баяу өзгеретін дыбыс құраушысын «сезеді».');

  // ---------- таратқыш мұнаралар ----------
  const towers = ST.map(([f, name, col], i) => {
    const g = new THREE.Group(); g.position.set(-0.6 + i * 0.2, Y, -0.28 + (i % 2) * 0.06); lab.add(g);
    const st = lab.MAT.painted(0xe9ecef, 0.5), rd = lab.MAT.painted(0xd2382b, 0.5);
    for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.004 - k * 0.0004, 0.0045 - k * 0.0004, 0.05, 8), k % 2 ? st : rd); s.position.y = 0.025 + k * 0.05; g.add(s); }
    const house = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.04), lab.MAT.painted(0xcfd4d8, 0.6)); house.position.set(0.04, 0.015, 0); g.add(house);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.004, 12, 8), new THREE.MeshBasicMaterial({ color: col })); tip.position.y = 0.3; g.add(tip);
    lab.tag(g, `${name}, ${f} кГц`, new THREE.Vector3(0, 0.33 + i * 0.035, 0));
    const rings = Array.from({ length: 4 }, (_, k) => { const r = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false })); r.position.set(0, 0.3, 0); r.userData.ph = k / 4; g.add(r); return r; });
    return { g, rings, f };
  });
  // ---------- қабылдағыш тақтасы ----------
  const RX = 0.12, RZ = 0.05;
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.015, 0.2), lab.MAT.wood({ tone: [181, 140, 96] })); board.position.set(RX, Y + 0.0075, RZ); lab.add(board);
  const Yb = Y + 0.015;
  // ферриттік өзекке оралған катушка
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 16), lab.MAT.painted(0x2b2b2b, 0.7)); rod.rotation.z = Math.PI / 2; rod.position.set(RX - 0.09, Yb + 0.02, RZ - 0.05); lab.add(rod);
  const coil = I.helix({ R: 0.0095, wire: 0.0009, turns: 40, L: 0.07, material: lab.MAT.metal('copper') }); coil.mesh.rotation.z = Math.PI / 2; coil.mesh.position.set(RX - 0.09 - 0.035, Yb + 0.02, RZ - 0.05); lab.add(coil.mesh);
  lab.tag(rod, 'Катушка, L = 200 мкГн', new THREE.Vector3(0, 0.03, 0));
  // айнымалы конденсатор: статор және айналатын ротор пластиналары
  const vc = new THREE.Group(); vc.position.set(RX + 0.02, Yb + 0.035, RZ - 0.04); lab.add(vc);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.05), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false })); vc.add(frame);
  const al = lab.MAT.metal('aluminum');
  const half = new THREE.CylinderGeometry(0.024, 0.024, 0.0012, 32, 1, false, 0, Math.PI);
  for (let k = 0; k < 7; k++) { const s = new THREE.Mesh(half, al); s.rotation.x = Math.PI / 2; s.rotation.z = Math.PI; s.position.set(0, -0.002, -0.018 + k * 0.006); vc.add(s); }
  const rotor = new THREE.Group(); vc.add(rotor);
  for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(half, lab.MAT.metal('brass')); s.rotation.x = Math.PI / 2; s.position.set(0, 0, -0.015 + k * 0.006); rotor.add(s); }
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.09, 10), lab.MAT.metal('steel')); shaft.rotation.x = Math.PI / 2; shaft.position.z = 0.015; vc.add(shaft);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.012, 28), lab.MAT.plastic(0x1f2428, 0.4)); knob.rotation.x = Math.PI / 2; knob.position.z = 0.062; vc.add(knob);
  const mark = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.01, 0.002), new THREE.MeshBasicMaterial({ color: 0xffffff })); knob.add(mark); mark.position.set(0, 0.0065, 0.007);
  const cT = lab.tag(vc, '', new THREE.Vector3(0, 0.05, 0));
  // диод, телефон, антенна сымы
  const diode = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.016, 12), new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.4 })); diode.rotation.z = Math.PI / 2; diode.position.set(RX + 0.08, Yb + 0.005, RZ + 0.02); lab.add(diode);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.003, 12), new THREE.MeshBasicMaterial({ color: 0xcccccc })); band.rotation.z = Math.PI / 2; band.position.set(RX + 0.086, Yb + 0.005, RZ + 0.02); lab.add(band);
  lab.tag(diode, 'Диод', new THREE.Vector3(0, 0.02, 0));
  const phone = new THREE.Group(); phone.position.set(RX + 0.13, Yb + 0.01, RZ + 0.06); lab.add(phone);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.02, 28), lab.MAT.plastic(0x2b2b2b, 0.5)); cup.position.y = 0.01; phone.add(cup);
  const memb = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.002, 28), lab.MAT.metal('steel')); memb.position.y = 0.021; phone.add(memb);
  lab.tag(phone, 'Телефон', new THREE.Vector3(0, 0.05, 0));
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.34, 8), lab.MAT.metal('steel')); mast.position.set(RX - 0.15, Yb + 0.17, RZ - 0.08); lab.add(mast);
  lab.tag(mast, 'Антенна', new THREE.Vector3(0, 0.19, 0));
  const w1 = I.wire({ color: 0x1f2428, slack: 1.1, radius: 0.001 }); lab.add(w1.group); w1.set(new THREE.Vector3(RX - 0.15, Yb + 0.01, RZ - 0.08), new THREE.Vector3(RX - 0.13, Yb + 0.02, RZ - 0.05), Yb);
  const w2 = I.wire({ color: 0xb71c1c, slack: 1.1, radius: 0.001 }); lab.add(w2.group); w2.set(new THREE.Vector3(RX - 0.05, Yb + 0.02, RZ - 0.05), new THREE.Vector3(RX - 0.015, Yb + 0.02, RZ - 0.04), Yb);
  const w3 = I.wire({ color: 0xb71c1c, slack: 1.1, radius: 0.001 }); lab.add(w3.group); w3.set(new THREE.Vector3(RX + 0.055, Yb + 0.02, RZ - 0.03), new THREE.Vector3(RX + 0.072, Yb + 0.005, RZ + 0.02), Yb);
  const w4 = I.wire({ color: 0x1f2428, slack: 1.1, radius: 0.001 }); lab.add(w4.group); w4.set(new THREE.Vector3(RX + 0.09, Yb + 0.005, RZ + 0.02), new THREE.Vector3(RX + 0.115, Yb + 0.015, RZ + 0.06), Yb);
  // ---------- осциллограф ----------
  const NAMES = { sound: '1. Дыбыс сигналы (микрофон)', carrier: '2. Тасымалдаушы ЖЖ тербелістер', am: '3. АМ сигнал (антенна)', rect: '4. Диодтан кейін', out: '5. Телефондағы дыбыс' };
  let t = 0, ready = false;
  const osc = lab.MAT.drawTexture(1024, 640, (c, w, h) => {
    c.fillStyle = '#071410'; c.fillRect(0, 0, w, h); if (!ready) return;
    const g = gain(), rows = P.stage === 'all' ? ['sound', 'carrier', 'am', 'rect', 'out'] : P.stage === 'mod' ? ['sound', 'carrier', 'am'] : ['am', 'rect', 'out'], rh = h / rows.length;
    const snd = (x) => Math.sin(2 * Math.PI * (x * 1.5 - t * 0.6)) * 0.6 + Math.sin(2 * Math.PI * (x * 3.1 - t * 0.9)) * 0.3, car = (x) => Math.sin(2 * Math.PI * x * 40);
    rows.forEach((r, i) => {
      const y0 = i * rh, mid = y0 + rh * 0.58, amp = rh * 0.32; c.strokeStyle = 'rgba(120,255,170,0.12)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, mid); c.lineTo(w, mid); c.stroke();
      c.fillStyle = 'rgba(170,255,200,0.85)'; c.font = '600 24px "IBM Plex Mono", monospace'; c.fillText(NAMES[r], 14, y0 + 28);
      c.strokeStyle = '#5dff9a'; c.lineWidth = 2.4; c.beginPath();
      const gg = r === 'sound' || r === 'carrier' ? 1 : r === 'am' && P.stage === 'mod' ? 1 : g.best;
      for (let px = 0; px <= w; px += r === 'sound' || r === 'out' ? 3 : 1) {
        const x = px / w; let v;
        if (r === 'sound') v = snd(x); else if (r === 'carrier') v = car(x) * 0.8;
        else { const env = (1 + P.m * snd(x)) / (1 + P.m) * 0.8 * gg, noise = r === 'am' ? (1 - gg) * 0.25 * Math.sin(x * 517 + t * 40) * Math.sin(x * 91) : 0; v = r === 'am' ? env * car(x) + noise : r === 'rect' ? Math.max(0, env * car(x)) : env * 0.9; }
        const yy = mid - v * amp; px ? c.lineTo(px, yy) : c.moveTo(px, yy);
      }
      c.stroke();
    });
  });
  const oscG = new THREE.Group(); oscG.position.set(-0.22, Y, 0.08); oscG.rotation.y = 0.35; lab.add(oscG);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.12), lab.MAT.painted(0x4a5560, 0.5)); body.position.y = 0.09; oscG.add(body);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.125), new THREE.MeshBasicMaterial({ map: osc.tex })); scr.position.set(-0.015, 0.095, 0.0605); oscG.add(scr);
  for (let k = 0; k < 4; k++) { const kb = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 16), lab.MAT.plastic(0x1f2428, 0.4)); kb.rotation.x = Math.PI / 2; kb.position.set(0.105, 0.15 - k * 0.035, 0.062); oscG.add(kb); }
  lab.tag(oscG, 'Осциллограф', new THREE.Vector3(0, 0.21, 0));
  ready = true;
  function update() {
    const C = lcC(P.tune * 1e3, LH) * 1e12, g = gain();
    rotor.rotation.z = -Math.PI * Math.min(1, Math.max(0, (C - 60) / 700)); knob.rotation.set(Math.PI / 2, rotor.rotation.z, 0);
    cT.set(`Айнымалы конденсатор: C = ${fmt(C, 0)} пФ`);
    const th = []; for (let f = 400; f <= 1500; f += 4) th.push([f, resonanceAmp(f, P.tune, QF)]);
    ch.set(0, th); ch.set(1, ST.map((s) => [s[0], 1])); ch.set(2, ST.map((s) => [s[0], resonanceAmp(s[0], P.tune, QF)]));
  }
  let oAcc = 0;
  lab.onStep((dt) => {
    t += dt; const g = gain();
    towers.forEach((tw) => tw.rings.forEach((r) => { r.userData.ph = (r.userData.ph + dt * 0.25) % 1; const u = r.userData.ph; r.scale.setScalar(0.02 + u * 0.35); r.material.opacity = (1 - u) * 0.16 * (0.6 + 0.4 * Math.sin(t * 6 + u * 10) * P.m); }));
    const snd = Math.sin(2 * Math.PI * -t * 0.6 * 20) * 0.6 + Math.sin(2 * Math.PI * -t * 0.9 * 20) * 0.3;
    memb.position.y = 0.021 + snd * 0.0012 * (g.best > 0.2 ? g.best : 0);
    oAcc += dt; if (oAcc > 0.06) { oAcc = 0; osc.redraw(); }
  });
  lab.view('Қабылдағыш (жақыннан)', { target: new THREE.Vector3(RX, Yb + 0.03, RZ), r: 0.42, th: 0.1, ph: 1.0 });
  lab.view('Осциллограф', { target: new THREE.Vector3(-0.22, Y + 0.1, 0.08), r: 0.4, th: 0.35, ph: 1.5 });
  update(); lab.play();
}
