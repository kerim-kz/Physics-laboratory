// Джоуль–Ленц заңы: тізбектей жалғанған екі нихром спираль екі калориметрдегі суды қыздырады. Q = I²Rt.
// Ток бірдей болғандықтан Q₁/Q₂ = R₁/R₂. Су мен шыны стақан бірге жылиды: Δt = Q/(c_су·m + C_ст), C_ст = 80 Дж/°C (≈ 95 г шыны).
// Сыртқа жылу шығыны ескерілмейді, спиральдың кедергісі температурамен өзгермейді (нихром үшін бұл жуықтау жақсы).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { jouleLenz } from '../physics.js';

export const meta = {
  title: 'Джоуль–Ленц заңы',
  view: { target: new THREE.Vector3(-0.08, TABLE_Y + 0.05, 0.0), r: 1.15, th: 0.0, ph: 0.92 },
  tip: '«Бастау» — ток жүреді, су қызады · реостаттың жүгіртпесін сүйреп, токты өзгерт · «Уақыт» жылдамдығын 10× не 60× қылуға болады',
};
const Y = TABLE_Y, CCAL = 80, AR = [1, 2, 5, 10], XC = [0.02, 0.3], ZC = -0.02;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'U', label: 'Көздің кернеуі U', min: 1, max: 12, step: 0.5, value: 12, unit: 'В', digits: 1 },
    { type: 'range', key: 'R1', label: 'Бірінші спираль R₁', min: 1, max: 10, step: 0.5, value: 4, unit: 'Ом', digits: 1 },
    { type: 'range', key: 'R2', label: 'Екінші спираль R₂', min: 1, max: 10, step: 0.5, value: 2, unit: 'Ом', digits: 1 },
    { type: 'range', key: 'Rr', label: 'Реостат R_р', min: 0, max: 10, step: 0.5, value: 0, unit: 'Ом', digits: 1 },
    { type: 'range', key: 'm', label: 'Әр калориметрдегі су массасы m', min: 0.1, max: 0.25, step: 0.05, value: 0.15, unit: 'кг', digits: 2 },
    { type: 'select', key: 'speed', label: 'Уақыт', value: '10', options: [['1', 'Нақты уақыт (1×)'], ['10', '10 есе жылдам'], ['60', '60 есе жылдам']] },
  ], changed);
  lab.readouts([
    { key: 'I', label: 'Ток I', unit: 'А', digits: 3 },
    { key: 'U1', label: 'U₁ (бірінші спиральда)', unit: 'В', digits: 2 },
    { key: 'U2', label: 'U₂ (екінші спиральда)', unit: 'В', digits: 2 },
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 0 },
    { key: 'T1', label: 'Бірінші калориметр', unit: '°C', digits: 1 },
    { key: 'T2', label: 'Екінші калориметр', unit: '°C', digits: 1 },
    { key: 'Q1', label: 'Q₁ = I²R₁t', unit: 'кДж', digits: 2 },
    { key: 'Q2', label: 'Q₂ = I²R₂t', unit: 'кДж', digits: 2 },
    { key: 'qr', label: 'Q₁/Q₂ (R₁/R₂)', text: true },
  ], read);
  lab.charts();
  const chT = lab.chart({ title: 'Судың температурасы T(t)', x: { label: 't, с', min: 0, minSpan: 60 }, y: { label: 'T, °C', minSpan: 10, auto: true }, series: [{ name: 'R₁ калориметрі', color: '#d4531a' }, { name: 'R₂ калориметрі', color: '#1f6feb' }] });
  const chQ = lab.chart({ title: 'Бөлінген жылу мөлшері Q(t)', x: { label: 't, с', min: 0, minSpan: 60 }, y: { label: 'Q, кДж', min: 0, minSpan: 1 }, series: [{ name: 'Q₁ = I²R₁t', color: '#d4531a' }, { name: 'Q₂ = I²R₂t', color: '#1f6feb' }] });
  lab.note('Тізбектей жалғанған спиральдарда ток бірдей, сондықтан кедергісі үлкен спиральда көбірек жылу бөлінеді: Q₁/Q₂ = R₁/R₂. Ток екі есе артса, жылу төрт есе артады (Q ∝ I²). Шыны стақанның жылусыйымдылығы (80 Дж/°C) ескерілген, сыртқа жылу шығыны ескерілмеген.');

  // ---------- ток көзі, амперметр, реостат ----------
  const ps = I.powerSupply(); ps.group.position.set(-0.5, Y, -0.14); lab.add(ps.group);
  lab.draggable(ps.knob, {
    normal: new THREE.Vector3(0, 0, 1),
    onStart(q) { this.u0 = P.U; this.y0 = q.y; },
    onDrag(q) { const v = Math.round(Math.min(12, Math.max(1, this.u0 + (q.y - this.y0) * 250)) * 2) / 2; if (v !== P.U) { lab.setP('U', v); P.U = v; changed('U'); } },
  });
  let amm = null, arange = 0;
  function mkAmm(max) { if (amm) lab.scene.remove(amm.group); amm = I.meter({ kind: 'A', max, minor: max / 20, labels: max / 5 }); amm.group.position.set(-0.27, Y, -0.26); lab.add(amm.group); arange = max; }
  const rh = I.rheostat({ Rmax: 10 }); rh.group.position.set(-0.26, Y, 0.16); lab.add(rh.group);
  lab.draggable(rh.slider, {
    normal: new THREE.Vector3(0, 0, 1),
    onDrag(q) { const f = (q.x - rh.group.position.x + rh.L / 2) / rh.L, v = Math.round(Math.min(10, Math.max(0, f * 10)) * 2) / 2; if (v !== P.Rr) { lab.setP('Rr', v); P.Rr = v; changed('Rr'); } },
  });

  // ---------- калориметрлер ----------
  const nichrome = lab.MAT.metal('steel');
  function rod(g, a, b, r = 0.0014, mat = lab.MAT.metal('steel')) { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(m); return m; }
  function calorimeter(x, label) {
    const g = new THREE.Group(); g.position.set(x, Y, ZC); lab.add(g);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.008, 40), lab.MAT.plastic(0x2a3036)); foot.position.y = 0.004; g.add(foot);
    const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.112, 48, 1, true), lab.MAT.glass('low')); jacket.position.y = 0.064; jacket.renderOrder = 3; jacket.userData.shadow = false; g.add(jacket);
    const bk = I.beaker('low', { r: 0.032, h: 0.105, vmax: 300, step: 25, big: 100, midStep: 50 }); bk.group.position.y = 0.008; bk.group.children[0].renderOrder = 2; g.add(bk.group);
    bk.setLiquid(lab.MAT.liquid('low', { color: 0x7fb9e6, opacity: 0.5 }));
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.008, 48), lab.MAT.plastic(0x1d2226, 0.5)); lid.position.y = 0.124; g.add(lid);
    const terms = [-0.024, 0.024].map((tx) => { const t = new THREE.Group(); t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.014, 14), lab.MAT.metal('brass'))); t.position.set(tx, 0.135, 0.012); g.add(t); return t; });
    // спираль стақанның түбіне жақын — ең аз су (0,1 кг) болғанда да толық батып тұрады
    const hel = I.helix({ R: 0.009, wire: 0.0009, turns: 9, L: 0.025, material: nichrome }); hel.mesh.position.set(0, 0.043, 0); g.add(hel.mesh);
    rod(g, new THREE.Vector3(-0.024, 0.128, 0.012), new THREE.Vector3(-0.009, 0.043, 0)); rod(g, new THREE.Vector3(0.024, 0.128, 0.012), new THREE.Vector3(0.009, 0.018, 0));
    const probe = rod(g, new THREE.Vector3(0.018, 0.15, -0.018), new THREE.Vector3(0.018, 0.024, -0.018), 0.002);
    // көпіршіктер (су қатты қызғанда)
    const bm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
    const bub = Array.from({ length: 10 }, () => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.0016, 8, 6), bm); b.visible = false; b.renderOrder = 4; g.add(b); return { b, y: 0, x: 0, z: 0 }; });
    // сандық термометр
    const tb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.045), lab.MAT.plastic(0xe7b92f, 0.45)); tb.position.set(x - 0.085, Y + 0.015, ZC + 0.14); tb.rotation.y = 0.2; lab.add(tb);
    const td = lab.MAT.drawTexture(256, 96, (c, w, h, T = 20) => { c.fillStyle = '#0c1410'; c.fillRect(0, 0, w, h); c.font = '700 58px "IBM Plex Mono", monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = '#e8ecef'; c.fillText(`${T.toFixed(1)}°`, w - 12, h / 2 + 2); });
    const tdm = new THREE.Mesh(new THREE.PlaneGeometry(0.048, 0.018), new THREE.MeshBasicMaterial({ map: td.tex })); tdm.rotation.x = -Math.PI / 2; tdm.position.y = 0.0155; tb.add(tdm);
    const tw = I.wire({ color: 0x1f5fb0, slack: 1.15, radius: 0.0012 }); lab.add(tw.group);
    const vm = I.multimeter({ unit: 'В' }); vm.group.position.set(x, Y, -0.27); lab.add(vm.group);
    const tg = lab.tag(lid, label, new THREE.Vector3(0, 0.05, 0));
    return { g, bk, terms, bub, tb, td, tw, vm, tg, last: -1 };
  }
  const CAL = [calorimeter(XC[0], 'R₁'), calorimeter(XC[1], 'R₂')];

  // ---------- сымдар ----------
  const RED = 0xb71c1c, BLK = 0x1d1f22, BLU = 0x1f5fb0;
  const W = [RED, RED, RED, RED, BLK, BLU, BLU, BLU, BLU].map((c, i) => { const w = I.wire({ color: c, slack: 1.2, radius: i >= 5 ? 0.0013 : 0.0018 }); lab.add(w.group); return w; });
  const tp = (t, d = 0.009) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, d, 0));
  const front = (t) => t.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0, 0.018));
  function wires() {
    const [c1, c2] = CAL;
    const L = [
      [front(ps.terms[1]), tp(amm.terms[1])], [tp(amm.terms[0]), tp(rh.terms[0])], [tp(rh.terms[1]), tp(c1.terms[0])], [tp(c1.terms[1]), tp(c2.terms[0])], [tp(c2.terms[1]), front(ps.terms[0])],
      [tp(c1.vm.terms[1]), tp(c1.terms[0], 0.017)], [tp(c1.vm.terms[0]), tp(c1.terms[1], 0.017)], [tp(c2.vm.terms[1]), tp(c2.terms[0], 0.017)], [tp(c2.vm.terms[0]), tp(c2.terms[1], 0.017)],
    ];
    W.forEach((w, i) => w.set(L[i][0], L[i][1], Y));
    CAL.forEach((c) => c.tw.set(c.tb.localToWorld(new THREE.Vector3(0, 0.01, -0.02)), c.g.localToWorld(new THREE.Vector3(0.018, 0.15, -0.018)), Y));
  }

  // ---------- күй ----------
  const S = { t: 0, done: false, r: null, on: 0 };
  const calc = (t = S.t) => jouleLenz({ U: P.U, R1: P.R1, R2: P.R2, Rr: P.Rr, t, m: P.m, Ccal: CCAL });
  function tStop() { const c = calc(1), C = 4200 * P.m + CCAL; return Math.min((80 * C) / c.P1, (80 * C) / c.P2, 3600); }
  function restart() { S.t = 0; S.done = false; S.r = calc(); [chT, chQ].forEach((ch) => { ch.set(0, [[0, ch === chT ? 20 : 0]]); ch.set(1, [[0, ch === chT ? 20 : 0]]); }); setup(); }
  function setup() {
    const need = AR.find((m) => m >= calc().I * 1.1) || AR[AR.length - 1]; if (need !== arange) mkAmm(need);
    ps.setU(P.U); rh.set(P.Rr / 10);
    CAL.forEach((c) => c.bk.setLevel(P.m / 1000 / c.bk.A));
  }
  lab.onStep((dt) => {
    if (S.done) restart();
    S.on = performance.now();
    const ts = tStop(); S.t = Math.min(ts, S.t + dt * +P.speed); S.r = calc();
    chT.push(0, S.t, S.r.T1); chT.push(1, S.t, S.r.T2); chQ.push(0, S.t, S.r.Q1 / 1000); chQ.push(1, S.t, S.r.Q2 / 1000);
    if (S.t >= ts - 1e-9) { S.done = true; lab.pause(); }
  });
  lab.onFrame((dt) => {
    const r = S.r || calc(), on = performance.now() - S.on < 250 && !S.done;
    amm.update(r.I, dt);
    [[r.T1, r.U1, r.P1], [r.T2, r.U2, r.P2]].forEach(([T, U, Pw], k) => {
      const c = CAL[k], lvl = c.bk.wall + P.m / 1000 / c.bk.A + 0.008;
      if (Math.abs(T - c.last) > 0.05) { c.td.redraw(T); c.last = T; }
      c.vm.show(U.toFixed(2));
      // көпіршіктер: қуат неғұрлым көп, соғұрлым жиі; су 60 °C-тан жоғары болса ғана
      const rate = on && T > 60 ? Math.min(1, Pw / 20) * (0.4 + (T - 60) / 60) : 0;
      c.bub.forEach((b) => {
        if (!b.b.visible) { if (Math.random() < rate * dt * 8) { b.b.visible = true; const a = Math.random() * 6.28; b.x = Math.cos(a) * 0.009; b.z = Math.sin(a) * 0.009; b.y = 0.02 + Math.random() * 0.022; } return; }
        b.y += dt * 0.06; b.b.position.set(b.x, b.y, b.z); if (b.y > lvl) b.b.visible = false;
      });
    });
    wires();
  });
  function changed(key) { if (key === 'speed') return; lab.pause(); restart(); }
  function read() {
    const r = S.r || calc();
    return { I: r.I, U1: r.U1, U2: r.U2, t: S.t, T1: r.T1, T2: r.T2, Q1: r.Q1 / 1000, Q2: r.Q2 / 1000, qr: S.t > 0 ? `${fmt(r.Q1 / r.Q2, 2)} (${fmt(P.R1 / P.R2, 2)})` : `— (${fmt(P.R1 / P.R2, 2)})` };
  }
  lab.onReset(() => restart());
  lab.view('Калориметрлер', { target: new THREE.Vector3(0.16, Y + 0.07, ZC), r: 0.55, th: 0, ph: 1.15 });
  lab.view('Амперметр', { target: () => amm.group.position.clone().add(new THREE.Vector3(0, 0.06, 0)), r: 0.35, th: 0, ph: 1.35 });
  restart(); wires();
}
