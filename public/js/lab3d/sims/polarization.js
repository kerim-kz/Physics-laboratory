// Жарықтың поляризациясы: табиғи жарық → поляризатор (өсі тік) → [45°-тағы үшінші поляроид] → анализатор (φ) → экран мен люксметр.
// Малюс заңы I = I₀cos²φ (physics.js: malus). Электр векторының тербелісі жарық шоғыры бойында таяқшалармен көрсетілген.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { malus } from '../physics.js';

const Y = TABLE_Y, AXY = Y + 0.2, XL = -0.5, XP = -0.22, XM = 0.0, XA = 0.2, XS = 0.45;
export const meta = {
  title: 'Жарықтың поляризациясы: Малюс заңы',
  view: { target: new THREE.Vector3(0.02, AXY - 0.03, 0.03), r: 1.2, th: 0.22, ph: 1.3 },
  tip: 'Анализаторды бұрап, экрандағы жарықтылықты бақыла · φ = 90° кезінде жарық өтпейді — ал ортаға үшінші поляроид қойсаң ше?',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'phi', label: 'Анализатордың бұрышы φ', min: 0, max: 180, step: 5, value: 45, unit: '°', digits: 0 },
    { type: 'check', key: 'mid', label: 'Ортаға үшінші поляроид (45°)', value: false },
    { type: 'check', key: 'auto', label: 'Анализаторды автоматты айналдыру', value: false },
  ], () => {});
  const S = { t: 0, a: 45 };
  lab.readouts([
    { key: 'I1', label: 'Поляризатордан кейін I₀ (табиғи жарықтың үлесі)', unit: '%', digits: 0 },
    { key: 'I2', label: 'Анализатордан кейін I', unit: '%', digits: 1 },
    { key: 'f', label: 'Формула' },
    { key: 'ang', label: 'Анализатор бұрышы φ', unit: '°', digits: 0 },
  ], () => ({ I1: 50, I2: malus(S.a, P.mid) * 100, f: P.mid ? 'I = ½·cos²45°·cos²(φ − 45°)' : 'I = I₀cos²φ', ang: S.a % 360 }));
  lab.charts();
  const ch = lab.chart({ title: 'Малюс заңы: I(φ)', x: { label: 'φ, °', min: 0, max: 360 }, y: { label: 'I, %', min: 0, max: 52 }, series: [{ name: 'I₀cos²φ', color: '#8a94a0', width: 1.5, dash: [5, 4] }, { name: 'үшінші поляроидпен', color: '#b58ad8', width: 1.5, dash: [2, 3] }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  const th0 = [], th1 = []; for (let f = 0; f <= 360; f += 2) { th0.push([f, malus(f) * 100]); th1.push([f, malus(f, true) * 100]); } ch.set(0, th0); ch.set(1, th1);
  lab.note('Табиғи жарықта электр өрісінің кернеулік векторы E барлық көлденең бағытта хаосты тербеледі. Поляроид тек өз өсі бойындағы құраушыны өткізеді — жарық сызықты поляризацияланады, ал қарқындылық екі есе кемиді (I₀ = ½). Анализатор поляризатордың өсіне φ бұрышпен бұрылса, E векторының тек E·cos φ құраушысы өтеді, қарқындылық амплитуданың квадратына пропорционал: I = I₀cos²φ (Малюс заңы). φ = 90° — жарық мүлде өтпейді. Таңғаларлығы: айқасқан поляроидтардың арасына 45°-тағы үшінші поляроид қойсақ, жарық қайта өтеді (I = ⅛) — әр поляроид алдыңғысының проекциясын алады. Жарықтың поляризациясы оның көлденең толқын екенін дәлелдейді.');

  // ---------- оптикалық скамья ----------
  const bench = I.opticalBench({ L: 1.2 }); bench.group.position.set(0, Y, 0); lab.add(bench.group);
  const lamp = I.lightObject(); lamp.setH(0.0001); lamp.group.position.set(XL, AXY, 0); lab.add(lamp.group);
  const bulbGlow = new THREE.Mesh(new THREE.CircleGeometry(0.02, 24), new THREE.MeshBasicMaterial({ color: 0xfff3d0 })); bulbGlow.rotation.y = Math.PI / 2; bulbGlow.position.set(XL + 0.002, AXY, 0); lab.add(bulbGlow);
  lab.tag(lamp.group, 'Табиғи жарық көзі', new THREE.Vector3(0, 0.09, 0));
  const mkRider = (x) => { const r = I.rider(AXY - Y - bench.top); r.group.position.set(x, Y + bench.top - 0.03, 0); lab.add(r.group); return r; };
  const film = new THREE.MeshStandardMaterial({ color: 0x3a3f46, transparent: true, opacity: 0.55, roughness: 0.4, side: THREE.DoubleSide, depthWrite: false });
  function polaroid(x, name, col) {
    const g = new THREE.Group(); g.position.set(x, AXY, 0); lab.add(g); const rd = mkRider(x);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 12, 48), lab.MAT.plastic(col, 0.4)); ring.rotation.y = Math.PI / 2; g.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.05, 48), film); disc.rotation.y = Math.PI / 2; g.add(disc);
    const rot = new THREE.Group(); g.add(rot); // айналатын бөлік (өсі)
    const axis = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.1, 0.004), new THREE.MeshBasicMaterial({ color: 0xffd166 })); rot.add(axis);
    for (let k = -4; k <= 4; k++) { if (!k) continue; const l = new THREE.Mesh(new THREE.BoxGeometry(0.0015, Math.sqrt(Math.max(0, 0.05 ** 2 - (k * 0.01) ** 2)) * 2, 0.0015), new THREE.MeshBasicMaterial({ color: 0x9aa3ab, transparent: true, opacity: 0.6 })); l.position.z = k * 0.01; rot.add(l); }
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 12), lab.MAT.plastic(0x1d2226)); knob.position.y = 0.062; rot.add(knob);
    // бұрыш шкаласы (сақина бойындағы белгілер)
    for (let d = 0; d < 360; d += 30) { const a = (d * Math.PI) / 180, m = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.002, 0.008), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.position.set(0.006, Math.cos(a) * 0.056, Math.sin(a) * 0.056); m.rotation.x = -a; g.add(m); }
    const t = lab.tag(g, name, new THREE.Vector3(0, 0.1, 0));
    return { g, rot, t, disc, rd };
  }
  const pol = polaroid(XP, 'Поляризатор (өсі тік)', 0x1f5fd1), mid = polaroid(XM, 'Үшінші поляроид (45°)', 0xb58ad8), ana = polaroid(XA, '', 0xd2382b);
  mid.rot.rotation.x = -Math.PI / 4;
  const scr = I.screen({ w: 0.16, h: 0.14 }); scr.group.position.set(XS, AXY, 0); lab.add(scr.group); mkRider(XS);
  // люксметр
  const lux = lab.MAT.drawTexture(256, 112, (c, w, h, v = 0) => { c.fillStyle = '#0d1317'; c.fillRect(0, 0, w, h); c.fillStyle = '#7dff9a'; c.font = '700 52px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${fmt(v, 1)} %`, w / 2, h / 2); });
  const lg = new THREE.Group(); lg.position.set(XS + 0.02, Y, 0.18); lg.rotation.y = -0.4; lab.add(lg);
  const lb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.06), lab.MAT.painted(0xe7b92f, 0.5)); lb.position.y = 0.025; lg.add(lb);
  const ls = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.035), new THREE.MeshBasicMaterial({ map: lux.tex })); ls.position.set(0, 0.03, 0.0305); lg.add(ls);
  lab.tag(lg, 'Фотометр', new THREE.Vector3(0, 0.08, 0));
  // жарық шоғырлары (сегменттер) және E векторы таяқшалары
  const segM = (o) => new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending });
  const seg = (a, b) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, b - a, 24, 1, true), segM(0.2)); m.rotation.z = Math.PI / 2; m.position.set((a + b) / 2, AXY, 0); lab.add(m); return m; };
  const s0 = seg(XL + 0.03, XP), s1 = seg(XP, XM), s2 = seg(XM, XA), s3 = seg(XA, XS);
  const NR = 60, rods = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffc83a }), NR); rods.frustumCulled = false; lab.add(rods);
  const dm = new THREE.Object3D();
  const spotM = new THREE.MeshBasicMaterial({ color: 0xfff3d0, transparent: true, opacity: 0.5, depthWrite: false });
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.03, 32), spotM); spot.rotation.y = -Math.PI / 2; spot.position.set(XS - 0.004, AXY, 0); lab.add(spot);
  lab.onStep((dt) => {
    S.t += dt; S.a = P.auto ? (S.a + dt * 30) % 360 : P.phi;
    const I0 = 0.5, Im = P.mid ? 0.25 : I0, If = malus(S.a, P.mid), ar = (S.a * Math.PI) / 180;
    ana.rot.rotation.x = -ar; ana.t.set(`Анализатор φ = ${fmt(S.a % 360, 0)}°`);
    mid.g.visible = mid.rd.group.visible = P.mid; mid.t.hidden = !P.mid;
    s0.material.opacity = 0.22; s1.material.opacity = 0.22 * I0 * 2 * 0.6; s2.material.opacity = 0.22 * Im * 2 * 0.6; s3.material.opacity = 0.22 * If * 2 * 0.6 + 0.001;
    spotM.opacity = 0.05 + If * 1.6; lux.redraw(Math.round(If * 1000) / 10);
    // E векторы: 4 аймақ бойынша таяқшалар
    let n = 0; const W = 30;
    const put = (x, ang, amp) => { if (n >= NR) return; const v = Math.sin((x * 60 - S.t * 8)) * amp; dm.position.set(x, AXY, 0); dm.rotation.set(-ang, 0, 0); dm.scale.set(0.002, Math.abs(v) * 0.09 + 0.0005, 0.002); dm.updateMatrix(); rods.setMatrixAt(n++, dm.matrix); };
    for (let k = 0; k < 15; k++) { const x = XL + 0.05 + (k / 15) * (XP - XL - 0.07); put(x, (k * 2.4 + Math.floor(S.t * 6)) % Math.PI, 1); }
    const a1 = 0, aM = P.mid ? Math.PI / 4 : 0;
    for (let k = 0; k < 10; k++) put(XP + 0.02 + (k / 10) * (XM - XP - 0.03), a1, Math.sqrt(I0 * 2) * 0.75);
    for (let k = 0; k < 10; k++) put(XM + 0.02 + (k / 10) * (XA - XM - 0.03), aM, Math.sqrt(Im * 2) * 0.75);
    for (let k = 0; k < 12; k++) put(XA + 0.02 + (k / 12) * (XS - XA - 0.04), ar, Math.sqrt(If * 2) * 0.75);
    for (; n < NR; n++) { dm.scale.setScalar(1e-5); dm.updateMatrix(); rods.setMatrixAt(n, dm.matrix); }
    rods.instanceMatrix.needsUpdate = true;
    ch.set(2, [[S.a % 360, If * 100]]);
  });
  lab.view('Анализатор мен экран', { target: new THREE.Vector3((XA + XS) / 2, AXY, 0), r: 0.45, th: -0.7, ph: 1.35 });
  lab.play();
}
