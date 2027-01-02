// Акустикалық резонанс: камертон бір ұшы су бетімен жабылған шыны түтіктің үстінде дыбыстайды. Су деңгейін қатынас ыдыспен
// (резервуарды көтеріп-түсіріп) өзгертеміз. Резонанс: L + 0,6r = (2k − 1)λ/4 (physics.js: tubeRes). L₂ − L₁ = λ/2 — түзетуге тәуелсіз.
// Резонанс қисығының ені (±1,2 см) шартты. Ауа бөлшектерінің тербелісі үлкейтілген және баяулатылған.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { tubeRes, soundV } from '../physics.js';

const FORKS = { 256: '256 Гц (до)', 320: '320 Гц (ми)', 384: '384 Гц (соль)', 440: '440 Гц (ля)', 512: '512 Гц (до²)' };
const Y = TABLE_Y, TX = -0.05, RT = 0.015, TB = Y + 0.08, TT = Y + 1.08; // түтіктің төменгі/жоғарғы ұшы
export const meta = {
  title: 'Ауа бағанындағы акустикалық резонанс',
  view: { target: new THREE.Vector3(0.05, Y + 0.62, 0), r: 2.0, th: 0.15, ph: 1.4 },
  tip: 'Су деңгейін баяу өзгертіп, дыбыс ең қатты естілетін ұзындықтарды тап · L₂ − L₁ = λ/2 арқылы дыбыс жылдамдығын есепте',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'f', label: 'Камертон', value: '440', options: Object.keys(FORKS).map((k) => [k, FORKS[k]]) },
    { type: 'range', key: 'L', label: 'Ауа бағанының ұзындығы L', min: 5, max: 95, step: 0.5, value: 12, unit: 'см', digits: 1 },
    { type: 'range', key: 'T', label: 'Ауаның температурасы', min: 0, max: 30, step: 5, value: 20, unit: '°C', digits: 0 },
    { type: 'check', key: 'wave', label: 'Тұрғын толқынның суретін көрсету', value: true },
  ], () => update());
  const R = () => tubeRes(+P.f, P.T, RT);
  const loud = (Lm = P.L / 100) => R().L.reduce((b, Lk) => Math.max(b, 1 / (1 + ((Lm - Lk) / 0.012) ** 2)), 0);
  lab.readouts([
    { key: 'db', label: 'Дыбыс деңгейі (салыстырмалы)', unit: '%', digits: 0 },
    { key: 'lam', label: 'Толқын ұзындығы λ = v / ν', unit: 'см', digits: 1 },
    { key: 'L1', label: 'Бірінші резонанс L₁ = λ/4 − 0,6r', unit: 'см', digits: 1 },
    { key: 'L2', label: 'Екінші резонанс L₂ = 3λ/4 − 0,6r', unit: 'см', digits: 1 },
    { key: 'd', label: 'L₂ − L₁ = λ/2', unit: 'см', digits: 1 },
    { key: 'v', label: 'Дыбыс жылдамдығы v = 331 + 0,6t', unit: 'м/с', digits: 0 },
  ], () => { const r = R(); return { db: loud() * 100, lam: r.lam * 100, L1: r.L[0] * 100, L2: r.L[1] * 100, d: (r.L[1] - r.L[0]) * 100, v: soundV(P.T) }; });
  lab.charts();
  const ch = lab.chart({ title: 'Дыбыс деңгейінің ауа бағанының ұзындығына тәуелділігі', x: { label: 'L, см', min: 5, max: 95 }, y: { label: 'дыбыс, %', min: 0, max: 105 }, series: [{ name: 'теория', color: '#8a94a0', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }, { name: 'өлшенген нүктелер', color: '#1f5fd1', width: 0, dots: true }] });
  lab.note('Камертоннан шыққан дыбыс толқыны түтіктегі су бетінен шағылады. Түсетін және шағылған толқындар қосылып, тұрғын толқын түзеді: су бетінде (жабық ұшта) ауа бөлшектері қозғалмайды — ығысу түйіні, ал түтіктің ашық ұшында — шоғыр. Бұл шарт ауа бағанының ұзындығы L = λ/4, 3λ/4, 5λ/4… болғанда орындалады — ауа бағанының меншікті жиілігі камертон жиілігімен сәйкес келіп, дыбыс қатты күшейеді (резонанс). Шоғыр түтік ұшынан сәл жоғары орналасады, сондықтан L + 0,6r = (2k − 1)λ/4 (r — түтік радиусы). Көрші резонанстардың арасы L₂ − L₁ = λ/2 түзетуге тәуелсіз — осыдан дыбыс жылдамдығын дәл табамыз: v = 2ν(L₂ − L₁).');

  // ---------- штатив, түтік, су, резервуар ----------
  const st = I.stand({ height: 1.15, armLen: 0.12 }); st.group.position.set(TX - 0.17, Y, -0.06); lab.add(st.group);
  for (const h of [0.25, 0.85]) { const cl = new THREE.Mesh(new THREE.TorusGeometry(RT + 0.004, 0.003, 8, 24), lab.MAT.metal('steel')); cl.rotation.x = Math.PI / 2; cl.position.set(TX, Y + h, 0); lab.add(cl); const arm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.006, 0.006), lab.MAT.metal('steel')); arm.position.set(TX - 0.09, Y + h, -0.03); arm.rotation.y = -0.35; lab.add(arm); }
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(RT, RT, TT - TB, 32, 1, true), lab.MAT.glass('low')); tube.position.set(TX, (TT + TB) / 2, 0); tube.renderOrder = 2; lab.add(tube);
  const waterM = new THREE.MeshStandardMaterial({ color: 0x3f8fd8, transparent: true, opacity: 0.6, roughness: 0.1 });
  const water = new THREE.Mesh(new THREE.CylinderGeometry(RT - 0.001, RT - 0.001, 1, 28), waterM); lab.add(water);
  const scT = lab.MAT.drawTexture(96, 2048, (c, w, h) => { c.fillStyle = '#f4efe0'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1a14'; c.strokeStyle = '#1b1a14'; c.font = '600 26px "IBM Plex Mono", monospace'; for (let cm = 0; cm <= 100; cm++) { const y = (cm / 100) * (h - 8) + 4, L = cm % 10 === 0 ? 46 : cm % 5 === 0 ? 32 : 18; c.lineWidth = cm % 10 === 0 ? 3 : 1.5; c.beginPath(); c.moveTo(0, y); c.lineTo(L, y); c.stroke(); if (cm % 10 === 0) c.fillText(String(cm), 50, Math.min(h - 6, y + 9)); } });
  const scale = new THREE.Mesh(new THREE.BoxGeometry(0.025, TT - TB, 0.003), [0, 0, 0, 0, new THREE.MeshStandardMaterial({ map: scT.tex, roughness: 0.7 }), 0].map((m) => m || new THREE.MeshStandardMaterial({ color: 0xe8e2cf }))); scale.position.set(TX + 0.032, (TT + TB) / 2, 0); lab.add(scale);
  lab.tag(scale, 'L, см (0 — түтік ұшы)', new THREE.Vector3(0.03, (TT - TB) / 2 + 0.03, 0));
  const res = I.beaker('low', { r: 0.045, h: 0.12, vmax: 600, step: 100, big: 200 }); lab.add(res.group);
  const resT = lab.tag(res.group, 'Резервуар (қатынас ыдыс)', new THREE.Vector3(0.0, 0.16, 0));
  const hoseM = new THREE.MeshStandardMaterial({ color: 0xb5651d, roughness: 0.6 }); let hose = null;
  const lvl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.0015, 0.0015), new THREE.MeshBasicMaterial({ color: 0x1f5fd1 })); lab.add(lvl);
  const LT = lab.tag(lvl, '', new THREE.Vector3(0.1, 0, 0));
  // ---------- камертон және дыбыс өлшеуіш ----------
  const fork = new THREE.Group(); fork.position.set(TX, TT + 0.03, 0); lab.add(fork);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.06, 10), lab.MAT.metal('chrome')); stem.position.y = 0.11; fork.add(stem);
  const base2 = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0035, 10, 20, Math.PI), lab.MAT.metal('chrome')); base2.rotation.z = Math.PI; base2.position.y = 0.08; fork.add(base2);
  const prongs = [-1, 1].map((s) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.08, 0.008), lab.MAT.metal('chrome')); p.position.set(s * 0.012, 0.04, 0); fork.add(p); return p; });
  const forkT = lab.tag(fork, '', new THREE.Vector3(0.04, 0.13, 0));
  const meterG = new THREE.Group(); meterG.position.set(TX + 0.2, TT - 0.05, 0.05); lab.add(meterG);
  const mst = I.stand({ height: 0.9, armLen: 0.1 }); mst.group.position.set(TX + 0.32, Y, 0.05); lab.add(mst.group);
  const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.06, 16), lab.MAT.painted(0x1f2428, 0.5)); mic.rotation.z = Math.PI / 2; mic.position.set(TX + 0.09, TT + 0.01, 0.05); lab.add(mic);
  const disp = lab.MAT.drawTexture(384, 200, (c, w, h, v = 0) => { c.fillStyle = '#10161a'; c.fillRect(0, 0, w, h); c.fillStyle = '#9fb3c2'; c.font = '600 28px "IBM Plex Sans", sans-serif'; c.fillText('ДЫБЫС ДЕҢГЕЙІ', 16, 36); c.fillStyle = '#2b3338'; c.fillRect(16, 60, w - 32, 50); const g = c.createLinearGradient(16, 0, w - 16, 0); g.addColorStop(0, '#5dff9a'); g.addColorStop(0.7, '#ffd400'); g.addColorStop(1, '#ff5a4a'); c.fillStyle = g; c.fillRect(16, 60, (w - 32) * v, 50); c.fillStyle = '#e8f0f5'; c.font = '700 56px "IBM Plex Mono", monospace'; c.textAlign = 'right'; c.fillText(`${Math.round(v * 100)} %`, w - 16, 180); });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.04), lab.MAT.painted(0xe0a800, 0.5)); meterG.add(box);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.06), new THREE.MeshBasicMaterial({ map: disp.tex })); scr.position.z = 0.0205; meterG.add(scr);
  lab.tag(meterG, 'Дыбыс өлшеуіш', new THREE.Vector3(0, 0.06, 0));
  // ---------- ауа бөлшектері (тұрғын толқын) ----------
  const NA = 220, air = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0018, 6, 4), new THREE.MeshBasicMaterial({ color: 0x1b2329 }), NA); air.frustumCulled = false; lab.add(air);
  const A = Array.from({ length: NA }, (_, i) => ({ u: (i + 0.5) / NA, a: Math.random() * Math.PI * 2, r: Math.sqrt(Math.random()) * (RT - 0.003) }));
  const env = [0, 1].map(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 200), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xd2382b })); l.frustumCulled = false; lab.add(l); return l; });
  const meas = []; let t = 0, dAcc = 0;
  function update() {
    const Lm = P.L / 100, wl = TT - Lm, r = R();
    water.scale.y = Math.max(0.001, wl - TB); water.position.set(TX, (wl + TB) / 2, 0);
    res.group.position.set(TX + 0.2, wl - 0.07, -0.02); res.setLevel(0.07);
    if (hose) lab.scene.remove(hose);
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(TX, TB, 0), new THREE.Vector3(TX, TB - 0.05, 0.02), new THREE.Vector3(TX + 0.2, Math.min(TB - 0.05, wl - 0.12), 0.02), new THREE.Vector3(TX + 0.2, wl - 0.07, -0.02)]);
    hose = new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.005, 10, false), hoseM); lab.add(hose);
    lvl.position.set(TX + 0.1, wl, 0); LT.set(`L = ${fmt(P.L, 1)} см`);
    forkT.set(`Камертон ${P.f} Гц`);
    const th = []; for (let L = 5; L <= 95; L += 0.25) th.push([L, loud(L / 100) * 100]); ch.set(0, th); ch.set(1, [[P.L, loud() * 100]]);
    const v = loud(); if (v > 0.6 && !meas.some((m) => Math.abs(m[0] - P.L) < 0.4)) { meas.push([P.L, v * 100]); ch.set(2, meas); }
    env.forEach((e) => (e.visible = P.wave));
  }
  lab.onStep((dt) => {
    t += dt; const v = loud(), Lm = P.L / 100, k = (2 * Math.PI) / R().lam, wl = TT - Lm, ph = Math.sin(t * 2 * Math.PI * 1.2);
    prongs.forEach((p, i) => (p.position.x = (i ? 1 : -1) * (0.012 + 0.0012 * Math.sin(t * 60))));
    const dm = new THREE.Object3D();
    A.forEach((q, i) => { const y0 = wl + q.u * Lm, d = y0 - wl; const s = 0.012 * v * Math.sin(k * d) * ph; dm.position.set(TX + Math.cos(q.a) * q.r, y0 + s, Math.sin(q.a) * q.r); dm.updateMatrix(); air.setMatrixAt(i, dm.matrix); });
    air.instanceMatrix.needsUpdate = true;
    if (P.wave) env.forEach((e, s) => { const arr = e.geometry.attributes.position.array; for (let j = 0; j < 200; j++) { const d = (j / 199) * (Lm + 0.02), amp = RT + 0.004 + 0.02 * v * Math.abs(Math.sin(k * d)); arr.set([TX + (s ? 1 : -1) * amp, wl + d, 0.02], 3 * j); } e.geometry.attributes.position.needsUpdate = true; });
    dAcc += dt; if (dAcc > 0.1) { dAcc = 0; disp.redraw(v * (0.95 + 0.05 * Math.random())); }
  });
  lab.view('Түтіктің жоғарғы ұшы', { target: new THREE.Vector3(TX + 0.05, TT - 0.1, 0), r: 0.55, th: 0.2, ph: 1.4 });
  lab.view('Су деңгейі', { target: () => new THREE.Vector3(TX + 0.08, TT - P.L / 100, 0), r: 0.5, th: 0.2, ph: 1.35 });
  update(); lab.play();
}
