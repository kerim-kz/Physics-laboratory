// Гидравликалық пресс (шыны цилиндрлі демонстрациялық модель). Паскаль заңы: p = F₁/S₁ = F₂/S₂.
// Май сығылмайды: S₁h₁ = S₂h₂, сондықтан F₁h₁ = F₂h₂ — күштен ұтсақ, жолдан сонша есе ұтыламыз.
// Поршеньдердің салмағы мен үйкеліс ескерілмейді; манометр артық (өлшеуіш) қысымды көрсетеді.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { hydraulic } from '../physics.js';

export const meta = {
  title: 'Гидравликалық пресс',
  view: { target: new THREE.Vector3(-0.05, TABLE_Y + 0.24, 0.0), r: 1.2, th: 0.08, ph: 1.3 },
  tip: '«Бастау» — кіші поршень h₁-ге басылады · кіші поршеньнің тұтқасын тышқанмен төмен-жоғары сүйреуге болады',
};
const X1 = -0.24, X2 = 0.1, Z = 0.0, BASE = 0.05, CYLH = 0.34, Y0 = 0.24, PT = 0.02, WALL = 0.003;
const GR = [100, 160, 250, 400, 600, 1000]; // манометр шкалалары, кПа

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'S1', label: 'Кіші поршень ауданы S₁', min: 2, max: 20, step: 1, value: 5, unit: 'см²', digits: 0 },
    { type: 'range', key: 'S2', label: 'Үлкен поршень ауданы S₂', min: 50, max: 400, step: 10, value: 200, unit: 'см²', digits: 0 },
    { type: 'range', key: 'F1', label: 'Кіші поршеньге түсетін күш F₁', min: 10, max: 200, step: 5, value: 50, unit: 'Н', digits: 0 },
    { type: 'range', key: 'h1', label: 'Кіші поршеньнің жылжуы h₁', min: 1, max: 20, step: 1, value: 10, unit: 'см', digits: 0 },
  ], changed);
  lab.readouts([
    { key: 'p', label: 'Сұйық қысымы p = F₁/S₁', unit: 'кПа', digits: 1 },
    { key: 'F2', label: 'Үлкен поршеньдегі күш F₂', unit: 'Н', digits: 0 },
    { key: 'k', label: 'Күштен ұтыс F₂/F₁', digits: 1 },
    { key: 'h1', label: 'Кіші поршень жылжыды h₁', unit: 'см', digits: 1 },
    { key: 'h2', label: 'Үлкен поршень көтерілді h₂', unit: 'мм', digits: 2 },
    { key: 'A1', label: 'A₁ = F₁h₁', unit: 'Дж', digits: 2 },
    { key: 'A2', label: 'A₂ = F₂h₂', unit: 'Дж', digits: 2 },
  ], read);
  lab.charts();
  const chF = lab.chart({ title: 'Үлкен поршеньдегі күш F₂ = pS₂', x: { label: 'S₂, см²', min: 0, max: 400 }, y: { label: 'F₂, Н', min: 0 }, series: [{ name: 'Теория (p тұрақты)', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Қазір', color: '#d4531a', dots: true }] });
  const chH = lab.chart({ title: 'Поршеньдердің жылжуы: S₁h₁ = S₂h₂', x: { label: 'h₁, см', min: 0, max: 20 }, y: { label: 'h₂, мм', min: 0 }, series: [{ name: 'Теория h₂ = h₁S₁/S₂', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Тәжірибе', color: '#1f6feb' }] });
  lab.note('Қысым сұйықтың барлық нүктесіне бірдей беріледі (Паскаль заңы), сондықтан манометр бір ғана p көрсетеді. Күштен ұтыс S₂/S₁-ге тең, бірақ үлкен поршень сонша есе аз жылжиды: жұмыстан ұтыс жоқ.');

  const Y = TABLE_Y + BASE;
  const S = { h: 0, phase: 'ready' };
  // ---------- тұрақты бөлшектер ----------
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, BASE, 0.22), lab.MAT.painted(0x2f3a44, 0.5)); base.position.set((X1 + X2) / 2 + 0.02, TABLE_Y + BASE / 2, Z); lab.add(base);
  const oilMat = lab.MAT.liquid('low', { color: 0xe6b834, opacity: 0.72 });
  const steel = lab.MAT.metal('steel'), rubber = lab.MAT.rubber(0x202326);
  // байланыстырушы түтік (табанның алдыңғы жағында, мөлдір)
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, X2 - X1, 20), lab.MAT.glass('low')); pipe.rotation.z = Math.PI / 2; pipe.position.set((X1 + X2) / 2, Y + 0.012, Z + 0.0); pipe.userData.shadow = false; lab.add(pipe);
  const pipeOil = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, X2 - X1, 20), oilMat); pipeOil.rotation.z = Math.PI / 2; pipeOil.position.copy(pipe.position); lab.add(pipeOil);
  // манометр: түтіктің ортасынан жоғары тіреуіш, циферблат алға қарайды
  const XM = (X1 + X2) / 2 - 0.03;
  const gStem = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 12), lab.MAT.metal('brass')); gStem.position.set(XM, Y + 0.012 + 0.065, Z); lab.add(gStem);
  const gBody = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.025, 48), lab.MAT.metal('chrome')); gBody.rotation.x = Math.PI / 2; gBody.position.set(XM, Y + 0.19, Z); lab.add(gBody);
  let gMax = 250;
  const dial = lab.MAT.drawTexture(512, 512, (c, w, h, max = 250) => {
    c.fillStyle = '#f8f7f2'; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2); c.fill();
    const cx = w / 2, cy = h / 2, R = w * 0.42, a0 = Math.PI * 0.75, span = Math.PI * 1.5;
    c.strokeStyle = '#1b1a14'; c.fillStyle = '#1b1a14'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const big = max / 5, minor = max / 50;
    for (let v = 0; v <= max + 1e-9; v += minor) {
      const a = a0 + (v / max) * span, B = Math.abs(v / big - Math.round(v / big)) < 1e-6;
      c.lineWidth = B ? 5 : 2; c.beginPath(); c.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.lineTo(cx + Math.cos(a) * (R - (B ? 34 : 16)), cy + Math.sin(a) * (R - (B ? 34 : 16))); c.stroke();
      if (B) { c.font = '600 40px "IBM Plex Mono", monospace'; c.fillText(String(Math.round(v)), cx + Math.cos(a) * (R - 64), cy + Math.sin(a) * (R - 64)); }
    }
    c.font = '700 40px "IBM Plex Sans", sans-serif'; c.fillText('кПа', cx, cy + 90);
    c.font = '500 26px "IBM Plex Sans", sans-serif'; c.fillText('МАНОМЕТР', cx, cy + 135);
  });
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.045, 48), new THREE.MeshStandardMaterial({ map: dial.tex, roughness: 0.5 })); face.position.set(XM, Y + 0.19, Z + 0.0126); lab.add(face);
  const gGlass = new THREE.Mesh(new THREE.CircleGeometry(0.046, 48), lab.MAT.glass('low')); gGlass.position.set(XM, Y + 0.19, Z + 0.0135); gGlass.userData.shadow = false; lab.add(gGlass);
  const needleM = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.036, 0.001), new THREE.MeshStandardMaterial({ color: 0xc0202a })); needleM.geometry.translate(0, 0.014, 0);
  const needleG = new THREE.Group(); needleG.position.set(XM, Y + 0.19, Z + 0.0132); needleG.add(needleM); lab.add(needleG);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.002, 16), new THREE.MeshStandardMaterial({ color: 0x222222 })); hub.rotation.x = Math.PI / 2; hub.position.set(XM, Y + 0.19, Z + 0.0138); lab.add(hub);
  let nAng = 0, nVel = 0;

  // ---------- цилиндрлер (аудан өзгерсе қайта құрылады) ----------
  let parts = null, drag = null;
  function cylinder(x, S_cm2, small) {
    const ri = Math.sqrt((S_cm2 * 1e-4) / Math.PI), g = new THREE.Group(); g.position.set(x, Y, Z);
    const prof = [[ri, 0], [ri + WALL, 0], [ri + WALL, CYLH], [ri, CYLH]].map(([r, y]) => new THREE.Vector2(r, y));
    const tube = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), lab.MAT.glass('low')); tube.userData.shadow = false; tube.renderOrder = 2; g.add(tube);
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(ri + WALL + 0.003, 0.004, 8, 48), steel); ringB.rotation.x = Math.PI / 2; ringB.position.y = 0.004; g.add(ringB);
    const oil = new THREE.Mesh(new THREE.CylinderGeometry(ri - 0.0004, ri - 0.0004, 1, 48), oilMat); oil.userData.shadow = false; oil.renderOrder = 1; g.add(oil);
    const pg = new THREE.Group(); g.add(pg);
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(ri - 0.0005, ri - 0.0005, PT, 48), steel); disk.position.y = PT / 2; pg.add(disk);
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(ri - 0.0003, ri - 0.0003, 0.005, 48), rubber); seal.position.y = 0.004; pg.add(seal);
    let knob = null, plat = null;
    if (small) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 16), steel); rod.position.y = PT + 0.08; pg.add(rod);
      knob = new THREE.Mesh(new THREE.SphereGeometry(0.016, 24, 16), lab.MAT.plastic(0x1d2226)); knob.position.y = PT + 0.165; pg.add(knob);
    } else {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 20), steel); rod.position.y = PT + 0.03; pg.add(rod);
      plat = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.05, ri), Math.max(0.05, ri), 0.012, 48), lab.MAT.metal('iron')); plat.position.y = PT + 0.066; pg.add(plat);
      const load = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.08), lab.MAT.painted(0x6b4a2e, 0.7)); load.position.y = PT + 0.102; pg.add(load);
      plat.userData.load = load;
    }
    lab.add(g);
    return { g, ri, oil, pg, knob, plat, A: Math.PI * ri * ri };
  }
  const a1 = I.arrow({ color: 0xd2382b }), a2 = I.arrow({ color: 0x1f6feb, radius: 0.005 });
  lab.add(a1.group); lab.add(a2.group);
  const t1 = lab.tag(a1.group, ''), t2 = lab.tag(a2.group, '');
  function build() {
    if (parts) for (const c of parts) { lab.scene.remove(c.g); c.g.traverse((o) => o.geometry && o.geometry.dispose()); }
    parts = [cylinder(X1, P.S1, true), cylinder(X2, P.S2, false)];
    if (drag) { drag.obj = parts[0].knob; return; }
    drag = lab.draggable(parts[0].knob, {
      normal: new THREE.Vector3(0, 0, 1),
      onStart(p) { lab.pause(); S.phase = 'drag'; this.h0 = S.h; this.y0 = p.y; },
      onDrag(p) { S.h = Math.min(P.h1 / 100, Math.max(0, this.h0 - (p.y - this.y0))); track(); },
      onEnd() { S.phase = 'ready'; },
    });
  }
  // ---------- күй ----------
  const calc = () => hydraulic({ S1: P.S1 * 1e-4, S2: P.S2 * 1e-4, F1: P.F1, h1: S.h });
  function track() { const c = calc(); chH.push(1, S.h * 100, c.h2 * 1000); }
  lab.onStep((dt) => {
    if (S.phase === 'done') restart();
    S.phase = 'press';
    S.h = Math.min(P.h1 / 100, S.h + 0.05 * dt); // 5 см/с
    track();
    if (S.h >= P.h1 / 100 - 1e-9) { S.phase = 'done'; lab.pause(); }
  });
  lab.onFrame((dt) => {
    const [c1, c2] = parts, c = calc();
    const y1 = Y0 - S.h, y2 = Y0 + c.h2;
    c1.oil.scale.y = y1; c1.oil.position.y = y1 / 2; c1.pg.position.y = y1;
    c2.oil.scale.y = y2; c2.oil.position.y = y2 / 2; c2.pg.position.y = y2;
    // F₁ жебесі тұтқаға төмен (0,6 мм/Н), F₂ жебесі жүктің астынан жоғары (ұзындығы шектелген)
    const top1 = new THREE.Vector3(X1, Y + y1 + PT + 0.185, Z);
    const L1 = 0.03 + P.F1 * 0.0006;
    a1.set(top1.clone().add(new THREE.Vector3(0, L1, 0)), new THREE.Vector3(0, -1, 0), L1);
    const L2 = Math.min(0.22, L1 * Math.sqrt(P.S2 / P.S1));
    a2.set(new THREE.Vector3(X2 + c2.ri + 0.03, Y + y2 + PT - 0.01, Z + 0.02), new THREE.Vector3(0, 1, 0), L2);
    t1.set(`F₁ = ${fmt(P.F1, 0)} Н`); t2.set(`F₂ = ${fmt(c.F2, 0)} Н`);
    // манометр тілшесі (серпімді түтікше — аздап тербеледі)
    const target = Math.min(1.02, c.p / 1000 / gMax) * Math.PI * 1.5;
    const k = 180, z = 2 * 0.6 * Math.sqrt(k), n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
    for (let i = 0; i < n; i++) { nVel += (k * (target - nAng) - z * nVel) * h; nAng += nVel * h; }
    needleG.rotation.z = -(Math.PI * 0.75 + nAng) - Math.PI / 2;
  });
  function restart() { S.h = 0; S.phase = 'ready'; chH.set(1, [[0, 0]]); }
  function theory() {
    const p = P.F1 / (P.S1 * 1e-4), pk = p / 1000;
    const gm = GR.find((m) => m >= pk * 1.05) || GR[GR.length - 1];
    if (gm !== gMax) { gMax = gm; dial.redraw(gMax); }
    chF.set(0, [[0, 0], [400, p * 0.04]]); chF.set(1, [[P.S2, p * P.S2 * 1e-4]]);
    chH.set(0, [[0, 0], [20, (20 * P.S1 * 10) / P.S2]]);
  }
  function changed(key) {
    if (key === 'S1' || key === 'S2') { lab.pause(); build(); restart(); }
    if (key === 'h1' && S.h > P.h1 / 100) S.h = P.h1 / 100;
    theory();
  }
  function read() {
    const c = calc();
    return { p: c.p / 1000, F2: c.F2, k: P.S2 / P.S1, h1: S.h * 100, h2: c.h2 * 1000, A1: P.F1 * S.h, A2: c.F2 * c.h2 };
  }
  lab.onReset(() => restart());
  lab.view('Манометр', { target: new THREE.Vector3(XM, Y + 0.19, Z), r: 0.32, th: 0, ph: 1.5 });
  lab.view('Үлкен поршень', { target: new THREE.Vector3(X2, Y + Y0 + 0.04, Z), r: 0.5, th: 0.2, ph: 1.4 });
  dial.redraw(gMax); build(); restart(); theory();
}
