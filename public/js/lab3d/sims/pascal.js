// Паскаль заңы: поршеньге түсірілген қысым сұйықтың барлық нүктелеріне өзгеріссіз беріледі. Паскаль шары: цилиндр (S = 12 см²),
// поршень және 9 тесігі бар шар (R = 5 см). Ағыстың бастапқы жылдамдығы v = √(2p/ρ) (Бернулли), тамшылар — ауырлық өрісінде.
// Шардың жоғарғы және төменгі нүктелерінің қысым айырмасы ρg·2R ≈ 1 кПа — гидростатикалық қосымша, оны да көрсетеміз.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';

const Y = TABLE_Y, SP = 12e-4, RB = 0.05, RHO = 1000, G = 9.81, NH = 9, C = new THREE.Vector3(0.12, Y + 0.3, 0);
export const meta = {
  title: 'Паскаль заңы: Паскаль шары',
  view: { target: new THREE.Vector3(0.02, Y + 0.28, 0), r: 1.05, th: 0.15, ph: 1.35 },
  tip: 'Поршеньді итеру күшін өзгерт · ағыстар барлық бағытта бірдей ме? · «Түтін» режимінде газ да қысымды жан-жаққа бірдей береді',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'F', label: 'Поршеньге түсірілген күш F', min: 0, max: 40, step: 2, value: 20, unit: 'Н', digits: 0 },
    { type: 'select', key: 'fl', label: 'Шардың ішінде', value: 'water', options: [['water', 'Су'], ['smoke', 'Түтін (газ)']] },
  ], () => {});
  const p = () => P.F / SP;
  lab.readouts([
    { key: 'S', label: 'Поршень ауданы S', unit: 'см²', digits: 0 },
    { key: 'p', label: 'Қосымша қысым p = F / S', unit: 'кПа', digits: 1 },
    { key: 'v', label: 'Ағыстың жылдамдығы v = √(2p/ρ)', unit: 'м/с', digits: 2 },
    { key: 'dh', label: 'Төменгі мен жоғарғы тесік айырмасы ρg·2R', unit: 'кПа', digits: 2 },
    { key: 'eq', label: 'Тесіктердегі қысым' },
  ], () => ({ S: SP * 1e4, p: p() / 1000, v: P.fl === 'water' ? Math.sqrt((2 * p()) / RHO) : null, dh: P.fl === 'water' ? (RHO * G * 2 * RB) / 1000 : null, eq: P.F > 0 ? `бәрінде бірдей ≈ ${fmt(p() / 1000, 1)} кПа` : '—' }));
  lab.charts();
  const ch = lab.chart({ title: 'Тесіктердегі қосымша қысым (тесік нөмірі бойынша)', x: { label: 'тесік', min: 0.5, max: 9.5 }, y: { label: 'p, кПа', min: 0, minSpan: 10 }, series: [{ name: 'p (поршеннен)', color: '#1f5fd1', width: 0, dots: true }, { name: 'p + ρgh (гидростатикамен)', color: '#d2382b', width: 0, dots: true }] });
  lab.note('Паскаль заңы: сұйыққа немесе газға түсірілген сыртқы қысым оның әрбір нүктесіне барлық бағытта өзгеріссіз беріледі. Сондықтан поршеньді итергенде шардың барлық тесігінен ағыстар бірдей жылдамдықпен атқылайды. Себебі — сұйық пен газ бөлшектерінің еркін қозғалғыштығы: қатты денеде қысым тек күш бағытында беріледі. Нақты шарда сұйықтың өз салмағы да қысым туғызады (ρgh): төменгі тесіктегі қысым жоғарғыдан ρg·2R ≈ 1 кПа-ға артық — бұл поршень қысымымен салыстырғанда аз. Паскаль заңына гидравликалық пресс, тежегіштер, домкраттар негізделген.');

  // ---------- Паскаль шары ----------
  const glass = lab.MAT.glass('low');
  const ball = new THREE.Mesh(new THREE.SphereGeometry(RB, 48, 32), glass); ball.position.copy(C); lab.add(ball);
  const liq = new THREE.Mesh(new THREE.SphereGeometry(RB * 0.96, 40, 28), new THREE.MeshStandardMaterial({ color: 0x4aa3df, transparent: true, opacity: 0.55, roughness: 0.1 })); liq.position.copy(C); lab.add(liq);
  const cylL = 0.22, cylR = Math.sqrt(SP / Math.PI), cylX0 = C.x - RB + 0.004;
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(cylR + 0.002, cylR + 0.002, cylL, 32, 1, true), glass); cyl.rotation.z = Math.PI / 2; cyl.position.set(cylX0 - cylL / 2, C.y, 0); lab.add(cyl);
  const cylLiq = new THREE.Mesh(new THREE.CylinderGeometry(cylR, cylR, 1, 28), liq.material); cylLiq.rotation.z = Math.PI / 2; lab.add(cylLiq);
  const piston = new THREE.Group(); lab.add(piston);
  const pd = new THREE.Mesh(new THREE.CylinderGeometry(cylR, cylR, 0.012, 28), lab.MAT.rubber()); pd.rotation.z = Math.PI / 2; piston.add(pd);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 12), lab.MAT.metal('steel')); rod.rotation.z = Math.PI / 2; rod.position.x = -0.086; piston.add(rod);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.05, 16), lab.MAT.plastic(0xd2382b, 0.4)); handle.position.x = -0.166; piston.add(handle);
  const fArr = I.arrow({ color: 0xd2382b, radius: 0.0035 }); lab.add(fArr.group);
  const fT = lab.tag(piston, '', new THREE.Vector3(-0.17, 0.05, 0));
  // тірек
  const st = I.stand({ height: 0.36, armLen: 0.06 }); st.group.position.set(C.x - RB - 0.1, Y, -0.08); lab.add(st.group);
  const clampR = new THREE.Mesh(new THREE.TorusGeometry(cylR + 0.004, 0.003, 8, 24), lab.MAT.metal('steel')); clampR.rotation.y = Math.PI / 2; clampR.position.set(cylX0 - 0.06, C.y, 0); lab.add(clampR);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.08, 8), lab.MAT.metal('steel')); arm.rotation.x = Math.PI / 2; arm.position.set(cylX0 - 0.06, C.y, -0.04); lab.add(arm);
  // тесіктер (xy жазықтығында, поршень жағынан басқа бағыттар) және шұңғыл науа
  const holes = [];
  for (let i = 0; i < NH; i++) {
    const a = Math.PI * 0.15 + (i / (NH - 1)) * Math.PI * 1.7 + Math.PI / 2 + Math.PI; // поршень −x жағында
    const zt = i % 3 === 0 ? 0 : i % 3 === 1 ? 0.5 : -0.5;
    const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), zt).normalize();
    const pos = C.clone().addScaledVector(dir, RB); holes.push({ dir, pos, h: C.y - pos.y });
    const nz = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.004, 0.008, 12), lab.MAT.metal('brass')); nz.position.copy(pos); nz.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); lab.add(nz);
  }
  const tray = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.02, 0.5), new THREE.MeshStandardMaterial({ color: 0xbfc7cf, roughness: 0.4, metalness: 0.3 })); tray.position.set(0.15, Y + 0.01, 0); lab.add(tray);
  lab.tag(ball, 'Паскаль шары', new THREE.Vector3(0, RB + 0.05, 0));
  // тамшылар (InstancedMesh)
  const ND = 1800, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9fd4ff, roughness: 0.1, transparent: true, opacity: 0.85 }), ND); drops.frustumCulled = false; lab.add(drops);
  const D = Array.from({ length: ND }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 }));
  const dm = new THREE.Object3D(); let head = 0, spawnAcc = 0, xp = 0;
  // су ағыстары: параболалар (түтік), ұшы тамшыларға ыдырайды
  const jetT = (v) => Math.min(0.35 / Math.max(v, 0.5), 0.3);
  const jetM = new THREE.MeshStandardMaterial({ color: 0x8fcaf5, roughness: 0.1, transparent: true, opacity: 0.8 });
  const jets = holes.map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), jetM); lab.add(m); return m; });
  let lastKey = '';
  function buildJets() {
    const key = `${P.F}|${P.fl}`; if (key === lastKey) return; lastKey = key;
    const on = P.F > 0 && P.fl === 'water';
    holes.forEach((hh, i) => {
      jets[i].visible = on; if (!on) return;
      const vv = Math.sqrt(Math.max(0, (2 * p()) / RHO + 2 * G * hh.h)), T = jetT(vv), pts = [];
      for (let k = 0; k <= 24; k++) { const t = (T * k) / 24, q = hh.pos.clone().addScaledVector(hh.dir, vv * t); q.y -= 0.5 * G * t * t; pts.push(q); }
      jets[i].geometry.dispose(); jets[i].geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0014, 6, false);
    });
  }
  function emit() {
    const gas = P.fl === 'smoke', v0 = gas ? 0.1 + Math.sqrt((2 * p()) / 1.2) * 0.0018 : Math.sqrt((2 * p()) / RHO);
    holes.forEach((hh) => {
      const d = D[head]; head = (head + 1) % ND;
      const vv = gas ? v0 : Math.sqrt(Math.max(0, v0 * v0 + 2 * G * hh.h)); // гидростатика: төменгі тесікте сәл жылдам
      d.on = true; d.life = 0; d.p.copy(hh.pos); d.v.copy(hh.dir).multiplyScalar(vv * (0.95 + Math.random() * 0.1));
      if (!gas) { const T = jetT(vv); d.p.addScaledVector(d.v, T); d.p.y -= 0.5 * G * T * T; d.v.y -= G * T; } d.v.x += (Math.random() - 0.5) * 0.05 * vv; d.v.z += (Math.random() - 0.5) * 0.05 * vv;
    });
  }
  lab.onStep((dt) => {
    const gas = P.fl === 'smoke'; buildJets();
    // поршень ығысуы (көрнекі): күш бар кезде баяу жылжиды, бос кезде артқа қайтады
    xp += (P.F > 0 ? dt * 0.004 * (P.F / 20) : -dt * 0.02); xp = Math.max(0, Math.min(0.08, xp)); if (xp >= 0.08) xp = 0;
    const px = cylX0 - cylL + 0.03 + xp; piston.position.set(px, C.y, 0);
    cylLiq.visible = !gas; cylLiq.scale.y = cylX0 - px - 0.006; cylLiq.position.set((cylX0 + px + 0.006) / 2, C.y, 0);
    liq.visible = !gas; liq.material.color.set(gas ? 0x9aa3ab : 0x4aa3df);
    fArr.group.visible = P.F > 0; if (P.F > 0) fArr.set(new THREE.Vector3(px - 0.24, C.y + 0.03, 0), new THREE.Vector3(1, 0, 0), 0.02 + P.F * 0.002);
    fT.set(P.F > 0 ? `F = ${P.F} Н` : 'F = 0');
    if (P.F > 0) { spawnAcc += dt; const rate = gas ? 1 / 90 : 1 / 40; while (spawnAcc > rate) { spawnAcc -= rate; emit(); } }
    const lifeMax = gas ? 1.6 : 0.8;
    for (let i = 0; i < ND; i++) {
      const d = D[i];
      if (d.on) { d.life += dt; if (gas) { d.v.multiplyScalar(1 - dt * 1.5); d.v.y += 0.02 * dt; } else d.v.y -= G * dt; d.p.addScaledVector(d.v, dt); if (d.life > lifeMax || d.p.y < Y + 0.02) d.on = false; }
      const s = d.on ? (gas ? 0.004 + d.life * 0.012 : 0.0022) : 0;
      dm.position.copy(d.p); dm.scale.setScalar(Math.max(1e-5, s)); dm.updateMatrix(); drops.setMatrixAt(i, dm.matrix);
    }
    drops.material.color.set(gas ? 0xc8ccd2 : 0x9fd4ff); drops.material.opacity = gas ? 0.25 : 0.85;
    drops.instanceMatrix.needsUpdate = true;
    const pp = p() / 1000; ch.set(0, holes.map((_, i) => [i + 1, pp])); ch.set(1, gas ? [] : holes.map((hh, i) => [i + 1, pp + (RHO * G * hh.h) / 1000]));
  });
  lab.view('Шар (жақыннан)', { target: C.clone(), r: 0.4, th: 0.2, ph: 1.35 });
  lab.play();
}
