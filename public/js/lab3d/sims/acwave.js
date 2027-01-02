// Айнымалы ток: кернеу мен токтың синусоидалы тербелістері, айналатын вектор (фазор) және әсерлік мәндер.
// Бірдей екі шам: біреуі айнымалы кернеуге (u = U_m sin ωt), екіншісі тұрақты кернеуге қосылған; шамдардың орташа жарықтығы
// тұрақты кернеу U = U_m/√2 болғанда теңеседі. Жиілік көрнекілік үшін 0,2–2 Гц-ке дейін баяулатылған (желіде — 50 Гц).
// Жорамал: шамның кедергісі тұрақты (R); қылдың жылулық инерциясы τ = 0,15 с (баяу жиілікте шам «жыпылықтайды»).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { rms } from '../physics.js';

export const meta = {
  title: 'Айнымалы ток',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.1, 0.02), r: 1.3, th: 0.0, ph: 1.1 },
  tip: '«Бастау» — айнымалы кернеу тербеледі (баяулатылған) · тұрақты кернеуді өзгертіп, екі шамның орташа қуатын теңестір',
};
const Y = TABLE_Y, TAU = 0.15, PREF = 100;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'Um', label: 'Кернеу амплитудасы U_m', min: 50, max: 340, step: 10, value: 310, unit: 'В', digits: 0 },
    { type: 'range', key: 'f', label: 'Жиілік ν (баяулатылған)', min: 0.2, max: 2, step: 0.1, value: 0.5, unit: 'Гц', digits: 1 },
    { type: 'range', key: 'Udc', label: 'Салыстыру: тұрақты кернеу', min: 0, max: 340, step: 5, value: 150, unit: 'В', digits: 0 },
    { type: 'range', key: 'R', label: 'Шамның кедергісі R', min: 100, max: 1000, step: 50, value: 500, unit: 'Ом', digits: 0 },
    { type: 'button', key: 'eq', label: 'Тұрақты кернеуді U_m/√2-ге қою' },
  ], changed);
  lab.readouts([
    { key: 'u', label: 'Лездік кернеу u = U_m sin ωt', unit: 'В', digits: 0 },
    { key: 'i', label: 'Лездік ток i = u/R', unit: 'А', digits: 3 },
    { key: 'Ue', label: 'Әсерлік кернеу U = U_m/√2', unit: 'В', digits: 1 },
    { key: 'Ie', label: 'Әсерлік ток I = U/R', unit: 'А', digits: 3 },
    { key: 'P', label: 'Орташа қуат P = UI', unit: 'Вт', digits: 1 },
    { key: 'Pdc', label: 'Тұрақты ток шамының қуаты U²/R', unit: 'Вт', digits: 1 },
    { key: 'cmp', label: 'Салыстыру' },
  ], read);
  lab.charts();
  const ch1 = lab.chart({ title: 'Кернеу u(t) және ток i(t)', x: { label: 't, с', min: 0, window: 6 }, y: { label: 'u, В; i·100, А', sym: true, minSpan: 350 }, series: [{ name: 'u(t)', color: '#d2382b', width: 2 }, { name: 'i(t)·100', color: '#1f6feb', width: 2 }, { name: 'U_тұр', color: '#2e7d32', dash: [6, 4], width: 1.5 }] });
  const ch2 = lab.chart({ title: 'Лездік қуат p(t) = ui', x: { label: 't, с', min: 0, window: 6 }, y: { label: 'p, Вт', min: 0, minSpan: 100 }, series: [{ name: 'p(t)', color: '#d4531a', width: 2 }, { name: 'Орташа P = U_m²/2R', color: '#8a94a0', dash: [6, 4], width: 1.5 }, { name: 'Тұрақты ток шамы', color: '#2e7d32', dash: [2, 4], width: 2 }] });
  lab.note('Айнымалы токтың әсерлік мәні — сондай жылу бөлетін тұрақты токтың мәні: U = U_m/√2 ≈ 0,707U_m. Желідегі «220 В» — әсерлік мән, амплитудасы ≈ 311 В. Лездік қуат p = ui жиілігі екі есе үлкен тербеледі, ал оның орташасы P = U_m I_m/2.');

  // ---------- айнымалы кернеу көзі ----------
  const src = new THREE.Group(); src.position.set(-0.42, Y, -0.05); src.rotation.y = 0.25; lab.add(src);
  const sb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.14), lab.MAT.painted(0xd9dde0, 0.5)); sb.position.y = 0.055; src.add(sb);
  const sdT = lab.MAT.drawTexture(512, 280, (c, w, h, Um, f) => { c.fillStyle = '#10161a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffb347'; c.font = '700 60px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.fillText(`~ ${Um ?? 310} В`, w / 2, 100); c.fillText(`${fmt(f ?? 0.5, 1)} Гц`, w / 2, 180); c.font = '500 30px "IBM Plex Sans", sans-serif'; c.fillStyle = '#9fb3bf'; c.fillText('АЙНЫМАЛЫ КЕРНЕУ (U_m)', w / 2, 250); });
  const sd = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.082), new THREE.MeshBasicMaterial({ map: sdT.tex, toneMapped: false })); sd.position.set(0, 0.06, 0.0705); src.add(sd);
  lab.tag(src, 'Айнымалы кернеу көзі', new THREE.Vector3(0, 0.16, 0));
  // тұрақты кернеу көзі (реттелетін, 0–340 В)
  const dc = { group: new THREE.Group(), terms: [] }; dc.group.position.set(0.42, Y, -0.05); dc.group.rotation.y = -0.25; lab.add(dc.group);
  const db = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.14), lab.MAT.painted(0x37474f, 0.5)); db.position.y = 0.055; dc.group.add(db);
  const ddT = lab.MAT.drawTexture(512, 280, (c, w, h, U) => { c.fillStyle = '#10161a'; c.fillRect(0, 0, w, h); c.fillStyle = '#7fe0a0'; c.font = '700 72px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.fillText(`= ${U ?? 150} В`, w / 2, 130); c.font = '500 30px "IBM Plex Sans", sans-serif'; c.fillStyle = '#9fb3bf'; c.fillText('ТҰРАҚТЫ КЕРНЕУ', w / 2, 230); });
  const dd = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.082), new THREE.MeshBasicMaterial({ map: ddT.tex, toneMapped: false })); dd.position.set(0, 0.065, 0.0705); dc.group.add(dd);
  for (const [i, x] of [[0, -0.05], [1, 0.05]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.014, 16), lab.MAT.plastic(i ? 0xb71c1c : 0x1d1f22)); t.position.set(x, 0.117, 0.03); dc.group.add(t); dc.terms.push(t); }
  lab.tag(dc.group, 'Тұрақты кернеу көзі', new THREE.Vector3(0, 0.16, 0));
  // шамдар
  const lA = I.lamp(), lB = I.lamp(); lA.group.scale.setScalar(1.6); lB.group.scale.setScalar(1.6);
  lA.group.position.set(-0.14, Y, 0.12); lB.group.position.set(0.14, Y, 0.12); lab.add(lA.group); lab.add(lB.group);
  const tA = lab.tag(lA.group, '', new THREE.Vector3(0, 0.17, 0)), tB = lab.tag(lB.group, '', new THREE.Vector3(0, 0.17, 0));
  // вольтметрлер: айнымалы кернеудің лездік мәні (нөлі ортада, баяу жиілікте тілі тербеледі) және тұрақты
  const vA = I.meter({ kind: 'V', max: 350, min: -350, minor: 10, labels: 100, unitLabel: 'u, В' }); vA.group.position.set(-0.2, Y, -0.16); vA.group.rotation.y = 0.15; lab.add(vA.group);
  const vB = I.meter({ kind: 'V', max: 350, minor: 10, labels: 50, unitLabel: 'U, В' }); vB.group.position.set(0.2, Y, -0.16); vB.group.rotation.y = -0.15; lab.add(vB.group);
  const rmsM = I.multimeter({ unit: 'В ~', color: 0xe7b92f }); rmsM.group.position.set(-0.36, Y, 0.24); rmsM.group.rotation.y = 0.4; lab.add(rmsM.group);
  lab.tag(rmsM.group, 'Мультиметр (әсерлік мән)', new THREE.Vector3(0, 0.1, 0));
  lab.tag(vA.group, 'Лездік кернеу', new THREE.Vector3(0, 0.14, 0)); lab.tag(vB.group, 'Тұрақты кернеу', new THREE.Vector3(0, 0.14, 0));
  // фазор экраны
  const scrT = lab.MAT.drawTexture(800, 400, (c, w, h, st) => {
    c.fillStyle = '#06130c'; c.fillRect(0, 0, w, h); if (!st) return;
    const cx = 170, cy = h / 2, R = 140, ph = st.ph;
    c.strokeStyle = 'rgba(160,220,180,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.moveTo(cx - R - 10, cy); c.lineTo(w - 20, cy); c.stroke();
    const ex = cx + R * Math.cos(ph), ey = cy - R * Math.sin(ph);
    c.strokeStyle = '#ff6b5a'; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, cy); c.lineTo(ex, ey); c.stroke();
    c.setLineDash([6, 6]); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(ex, ey); c.lineTo(340, ey); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#ff6b5a'; c.lineWidth = 4; c.beginPath();
    for (let x = 0; x <= w - 360; x += 3) { const a = ph - (x / (w - 360)) * 4 * Math.PI, y = cy - R * Math.sin(a); x ? c.lineTo(340 + x, y) : c.moveTo(340 + x, y); } c.stroke();
    c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(340, ey, 8, 0, 7); c.fill();
    c.fillStyle = '#9fb3bf'; c.font = '600 28px "IBM Plex Mono", monospace'; c.fillText('U_m', ex + 10, ey - 10); c.fillText('φ = ωt', cx + 20, cy + 40);
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshBasicMaterial({ map: scrT.tex, toneMapped: false })); screen.position.set(0, Y + 0.2, -0.3); lab.add(screen);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.17, 0.02), lab.MAT.painted(0x2f3a44, 0.4)); frame.position.set(0, Y + 0.2, -0.311); lab.add(frame);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 12), lab.MAT.metal('chrome')); leg.position.set(0, Y + 0.06, -0.31); lab.add(leg);
  lab.tag(screen, 'Айналатын вектор және оның проекциясы', new THREE.Vector3(0, 0.1, 0));
  // сымдар
  const W = [];
  const wire = (a, b, col) => { const w = I.wire({ color: col }); lab.add(w.group); W.push(() => w.set(a(), b(), Y)); };
  const wp = (o, v) => () => { o.updateMatrixWorld(); return o.localToWorld(v.clone()); };
  wire(wp(src, new THREE.Vector3(0.06, 0.03, 0.07)), () => lA.terms[0].getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.03, 0)), 0xb71c1c);
  wire(wp(src, new THREE.Vector3(-0.06, 0.03, 0.07)), () => lA.terms[1].getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.03, 0)), 0x222222);
  wire(() => dc.terms[1].getWorldPosition(new THREE.Vector3()), () => lB.terms[1].getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.03, 0)), 0xb71c1c);
  wire(() => dc.terms[0].getWorldPosition(new THREE.Vector3()), () => lB.terms[0].getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.03, 0)), 0x222222);
  wire(wp(src, new THREE.Vector3(0.02, 0.03, -0.07)), () => vA.terms[0].getWorldPosition(new THREE.Vector3()), 0x222222);
  wire(() => dc.terms[1].getWorldPosition(new THREE.Vector3()), () => vB.terms[1].getWorldPosition(new THREE.Vector3()), 0xb71c1c);
  wire(wp(src, new THREE.Vector3(-0.02, 0.03, 0.07)), () => rmsM.terms ? rmsM.terms[0].getWorldPosition(new THREE.Vector3()) : rmsM.group.position.clone().add(new THREE.Vector3(0.0, 0.03, -0.03)), 0x222222);
  lab.scene.updateMatrixWorld(true); W.forEach((f) => f());

  // ---------- күй ----------
  const S = { t: 0, pf: 0 };
  const u = () => P.Um * Math.sin(2 * Math.PI * P.f * S.t);
  lab.onStep((dt) => {
    S.t += dt; const uu = u(), p = (uu * uu) / P.R;
    S.pf += (p - S.pf) * Math.min(1, dt / TAU);
    ch1.push(0, S.t, uu); ch1.push(1, S.t, (uu / P.R) * 100); ch1.push(2, S.t, P.Udc);
    ch2.push(0, S.t, p); ch2.push(1, S.t, (P.Um * P.Um) / (2 * P.R)); ch2.push(2, S.t, (P.Udc * P.Udc) / P.R);
  });
  lab.onFrame((dt) => {
    const uu = u(); if (!lab.clock.running && S.t === 0) S.pf = (P.Um * P.Um) / (2 * P.R) * 0; // басында сөнік
    lA.glow((3 * S.pf) / PREF); lB.glow((3 * (lab.clock.running || S.t > 0 ? (P.Udc * P.Udc) / P.R : 0)) / PREF);
    vA.update(uu, dt); vB.update(P.Udc, dt); rmsM.show(fmt(rms(P.Um), 1));
    scrT.redraw({ ph: 2 * Math.PI * P.f * S.t });
    tA.set(`~ p = ${fmt((uu * uu) / P.R, 0)} Вт (орташа ${fmt((P.Um * P.Um) / (2 * P.R), 0)} Вт)`); tB.set(`= P = ${fmt((P.Udc * P.Udc) / P.R, 0)} Вт`);
  });
  function changed(key) {
    if (key === 'eq') { const v = Math.round(rms(P.Um) / 5) * 5; lab.setP('Udc', v); P.Udc = v; }
    sdT.redraw(P.Um, P.f); ddT.redraw(P.Udc);
  }
  lab.onReset(() => { S.t = 0; S.pf = 0; });
  function read() {
    const uu = u(), Ue = rms(P.Um), Pac = (Ue * Ue) / P.R, Pdc = (P.Udc * P.Udc) / P.R, d = (Pdc - Pac) / Pac;
    return { u: uu, i: uu / P.R, Ue, Ie: Ue / P.R, P: Pac, Pdc, cmp: Math.abs(d) < 0.03 ? 'шамдардың орташа қуаттары тең ✓' : d > 0 ? 'тұрақты ток шамы жарығырақ' : 'айнымалы ток шамы жарығырақ (орташа)' };
  }
  lab.view('Шамдар', { target: new THREE.Vector3(0, Y + 0.08, 0.12), r: 0.55, th: 0.0, ph: 1.3 });
  lab.view('Фазор', { target: new THREE.Vector3(0, Y + 0.2, -0.3), r: 0.45, th: 0.0, ph: 1.5 });
  changed();
}
