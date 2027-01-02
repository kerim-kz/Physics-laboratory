// Ньютонның үшінші заңы: арасында сығылған серіппесі бар екі арбаша (physics.js: newton3Step). Жіпті күйдіргенде серіппе екеуін
// тең күштермен итереді: F₁₂ = −F₂₁; импульс сақталады: m₁v₁ = m₂v₂, сондықтан v₁/v₂ = m₂/m₁. Үйкеліс ескерілмейді.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { N3, newton3Step } from '../physics.js';

export const meta = {
  title: 'Ньютонның үшінші заңы: екі арбаша',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.05, 0.02), r: 0.95, th: 0.0, ph: 1.0 },
  tip: '«Бастау» — жіп күйіп, серіппе түзеледі · күш датчиктерінің көрсетулерін салыста · массалары әртүрлі болса, қай арбаша жылдамырақ?',
};
const Y = TABLE_Y, HALF = 0.62, SL = 0.034; // рельстің жарты ұзындығы, сығылған серіппенің ұзындығы

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'm1', label: 'Сол арбашаның массасы m₁', min: 0.5, max: 2, step: 0.25, value: 0.5, unit: 'кг', digits: 2 },
    { type: 'range', key: 'm2', label: 'Оң арбашаның массасы m₂', min: 0.5, max: 2, step: 0.25, value: 1, unit: 'кг', digits: 2 },
  ], () => init());
  const S = { t: 0, x1: 0, x2: 0, v1: 0, v2: 0, F: N3.K * N3.X0, burn: 0, done: false };
  lab.readouts([
    { key: 'F1', label: 'Сол датчик: F₂₁ (2-ден 1-ге)', unit: 'Н', digits: 2 },
    { key: 'F2', label: 'Оң датчик: F₁₂ (1-ден 2-ге)', unit: 'Н', digits: 2 },
    { key: 'v1', label: 'Сол арбашаның жылдамдығы |v₁|', unit: 'м/с', digits: 3 },
    { key: 'v2', label: 'Оң арбашаның жылдамдығы |v₂|', unit: 'м/с', digits: 3 },
    { key: 'rv', label: 'v₁ / v₂', digits: 2 },
    { key: 'rm', label: 'm₂ / m₁', digits: 2 },
    { key: 'p', label: 'Қосынды импульс m₁v₁ + m₂v₂', unit: 'кг·м/с', digits: 3 },
  ], () => ({ F1: S.F, F2: S.F, v1: Math.abs(S.v1), v2: Math.abs(S.v2), rv: S.v2 ? Math.abs(S.v1 / S.v2) : null, rm: P.m2 / P.m1, p: P.m1 * S.v1 + P.m2 * S.v2 }));
  lab.charts();
  const chF = lab.chart({ title: 'Датчиктердегі күштер (оңға қарай — оң)', x: { label: 't, с', min: 0, minSpan: 0.6 }, y: { label: 'F, Н', sym: true, minSpan: 20 }, series: [{ name: 'F₁₂ (2-ге)', color: '#d2382b', width: 2 }, { name: 'F₂₁ (1-ге)', color: '#1f5fd1', width: 2 }] });
  const chV = lab.chart({ title: 'Жылдамдықтар және импульс', x: { label: 't, с', min: 0, minSpan: 0.6 }, y: { label: 'v, м/с;  p, кг·м/с', sym: true, minSpan: 1 }, series: [{ name: 'v₁', color: '#1f5fd1', width: 2 }, { name: 'v₂', color: '#d2382b', width: 2 }, { name: 'm₁v₁ + m₂v₂', color: '#2b8a3e', width: 2, dash: [5, 4] }] });
  lab.note('Ньютонның үшінші заңы: екі дене бір-біріне шамасы тең, бағыттары қарама-қарсы күштермен әсер етеді: F₁₂ = −F₂₁. Бұл күштер әртүрлі денелерге түсірілген, сондықтан бірін-бірі теңгермейді. Күштер тең болғанымен, массасы кіші арбаша үлкен үдеу алады (a = F/m). Әсерлесу уақыты екеуі үшін бірдей, сондықтан олардың импульстері шамасы жағынан тең: m₁v₁ = m₂v₂, ал жүйенің қосынды импульсі нөл болып қалады.');

  // ---------- рельс ----------
  const rail = new THREE.Mesh(new THREE.BoxGeometry(2 * HALF + 0.1, 0.014, 0.12), lab.MAT.metal('aluminum')); rail.position.set(0, Y + 0.007, 0); lab.add(rail);
  for (const z of [-0.045, 0.045]) { const g = new THREE.Mesh(new THREE.BoxGeometry(2 * HALF + 0.1, 0.006, 0.006), lab.MAT.metal('steel')); g.position.set(0, Y + 0.017, z); lab.add(g); }
  const ruler = I.ruler({ length: 1.2, vertical: false }); ruler.group.position.set(-0.6, Y + 0.015, 0.066); lab.add(ruler.group);
  for (const sx of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.12), lab.MAT.painted(0x2f3a44, 0.5)); st.position.set(sx * (HALF + 0.04), Y + 0.025, 0); lab.add(st); }
  // ---------- арбашалар ----------
  const mk = (col) => { const c = I.cart(); c.group.children[0].material = lab.MAT.plastic(col, 0.45); lab.add(c.group); return c; };
  const c1 = mk(0x1f5fd1), c2 = mk(0xd2382b);
  const w1 = new THREE.Group(), w2 = new THREE.Group(); c1.group.add(w1); c2.group.add(w2);
  const sens = [c1, c2].map((c, i) => {
    const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.03, 0.04), lab.MAT.painted(0xe7b92f, 0.5)); g.add(b);
    const disp = lab.MAT.drawTexture(256, 128, (cx, w, h, F = 16) => { cx.fillStyle = '#10161c'; cx.fillRect(0, 0, w, h); cx.fillStyle = '#7dff9a'; cx.font = '700 64px "IBM Plex Mono", monospace'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(`${fmt(F, 1)} Н`, w / 2, h / 2); });
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.038, 0.019), new THREE.MeshBasicMaterial({ map: disp.tex })); sc.rotation.x = -Math.PI / 2; sc.position.y = 0.0152; g.add(sc);
    g.position.set((i === 0 ? 1 : -1) * (c.L / 2 + 0.013), c.hookY + 0.004, 0); c.group.add(g); return { g, disp, last: -1 };
  });
  const spring = I.helix({ R: 0.009, wire: 0.0011, turns: 9, L: SL }); spring.mesh.material = lab.MAT.metal('steel'); spring.mesh.rotation.z = Math.PI / 2; lab.add(spring.mesh);
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, 1, 6), new THREE.MeshStandardMaterial({ color: 0xf5f0e0 })); thread.rotation.z = Math.PI / 2; lab.add(thread);
  const flameT = lab.MAT.drawTexture(64, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h * 0.7, 2, w / 2, h * 0.6, h * 0.5); g.addColorStop(0, 'rgba(255,250,200,1)'); g.addColorStop(0.4, 'rgba(255,170,40,0.8)'); g.addColorStop(1, 'rgba(255,80,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameT.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); flame.scale.set(0.03, 0.06, 1); lab.add(flame);
  const t1 = lab.tag(c1.group, '', new THREE.Vector3(0, 0.1, 0)), t2 = lab.tag(c2.group, '', new THREE.Vector3(0, 0.1, 0));
  const a1 = I.arrow({ color: 0x1f5fd1, radius: 0.003 }), a2 = I.arrow({ color: 0xd2382b, radius: 0.003 }); lab.add(a1.group); lab.add(a2.group);
  let X1 = 0, X2 = 0; // арбаша орталықтарының бастапқы орны
  function init() {
    Object.assign(S, { t: 0, x1: 0, x2: 0, v1: 0, v2: 0, F: N3.K * N3.X0, burn: 0, done: false });
    X1 = -(c1.L / 2 + 0.026 + SL / 2); X2 = c2.L / 2 + 0.026 + SL / 2;
    [[w1, P.m1], [w2, P.m2]].forEach(([w, m]) => { while (w.children.length) w.remove(w.children[0]); const n = Math.round((m - 0.5) / 0.25); if (n > 0) { const ws = I.weightStack(n * 0.25); ws.group.position.y = c1.topY; w.add(ws.group); } });
    t1.set(`m₁ = ${fmt(P.m1, 2)} кг`); t2.set(`m₂ = ${fmt(P.m2, 2)} кг`);
    chF.set(0, [[0, N3.K * N3.X0]]); chF.set(1, [[0, -N3.K * N3.X0]]); chV.set(0, [[0, 0]]); chV.set(1, [[0, 0]]); chV.set(2, [[0, 0]]);
    place();
  }
  function place() {
    const x1 = X1 + S.x1, x2 = X2 + S.x2; c1.group.position.set(x1, Y + 0.014, 0); c2.group.position.set(x2, Y + 0.014, 0);
    c1.roll(0); const sy = Y + 0.014 + c1.hookY + 0.004, s1 = x1 + c1.L / 2 + 0.026, s2 = x2 - c2.L / 2 - 0.026;
    const len = Math.min(SL + N3.X0, s2 - s1); spring.mesh.position.set(s1, sy, 0); spring.set(Math.max(0.005, len));
    thread.visible = S.burn < 0.4; thread.scale.y = s2 - s1 + 0.03; thread.position.set((s1 + s2) / 2, sy + 0.016, 0);
    flame.visible = S.t > 0 && S.burn < 0.4; flame.position.set((s1 + s2) / 2, sy + 0.03, 0);
    sens.forEach((s) => { const F = Math.round(S.F * 10) / 10; if (F !== s.last) { s.last = F; s.disp.redraw(F); } });
    const on = S.F > 0.05 && S.burn >= 0.4; a1.group.visible = a2.group.visible = on;
    if (on) { a1.set(new THREE.Vector3(s1 - 0.01, sy + 0.04, 0), new THREE.Vector3(-1, 0, 0), S.F * 0.004); a2.set(new THREE.Vector3(s2 + 0.01, sy + 0.04, 0), new THREE.Vector3(1, 0, 0), S.F * 0.004); }
  }
  let px1 = 0, px2 = 0;
  lab.onStep((dt) => {
    if (S.done) init();
    if (S.burn < 0.4) { S.burn += dt; S.t += dt; place(); return; }
    const n = 40, h = dt / n; px1 = S.x1; px2 = S.x2;
    for (let i = 0; i < n; i++) newton3Step(S, P.m1, P.m2, h);
    c1.roll(S.x1 - px1); c2.roll(S.x2 - px2);
    S.t += dt; const te = S.t - 0.4;
    chF.push(0, te, S.F); chF.push(1, te, -S.F); chV.push(0, te, S.v1); chV.push(1, te, S.v2); chV.push(2, te, P.m1 * S.v1 + P.m2 * S.v2);
    place();
    if (X2 + S.x2 + c2.L / 2 > HALF || X1 + S.x1 - c1.L / 2 < -HALF || S.t > 6) { S.done = true; lab.pause(); }
  });
  lab.view('Серіппе мен датчиктер', { target: () => new THREE.Vector3((c1.group.position.x + c2.group.position.x) / 2, Y + 0.06, 0), r: 0.35, th: 0.3, ph: 1.15 });
  init();
}
