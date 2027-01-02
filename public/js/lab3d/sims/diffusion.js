// Диффузия: суық және ыстық суға тамызылған сия. Температура жоғары болған сайын молекулалар жылдам қозғалады, сия тезірек таралады.
// Сия бөлшектері кездейсоқ қадаммен қозғалады (броундық қозғалыс моделі). Диффузия коэффициентінің температураға тәуелділігі
// 2D нұсқамен бірдей салыстырмалы формула: D ∝ √(T/283)·e^((t − 10)/30); уақыт 30 есе жылдамдатылған.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';

export const meta = {
  title: 'Диффузия: суық және ыстық судағы сия',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.09, 0), r: 0.62, th: 0, ph: 1.38 },
  tip: '«Бастау» бас: сия суық және ыстық суда қалай таралады? Уақыт 30 есе жылдамдатылған',
};
const Y = TABLE_Y, N = 420, BR = 0.055, BH = 0.16, WH = 0.13, XS = [-0.15, 0.15];

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 't1', label: 'Сол жақ стақан: су температурасы', min: 2, max: 40, step: 1, value: 10, unit: '°C', digits: 0 },
    { type: 'range', key: 't2', label: 'Оң жақ стақан: су температурасы', min: 40, max: 95, step: 1, value: 80, unit: '°C', digits: 0 },
  ], () => {});
  const S = { t: 0, a: [], b: [], done: false, lastH: 0 };
  // нормаланған координаталар: (x, z) — радиусы 1 дөңгелек, y — су бетінен тереңдік (0…1)
  const mk = (seed) => { let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); const a = []; for (let i = 0; i < N; i++) { const f = r() * 6.283, q = Math.sqrt(r()) * 0.08; a.push({ x: q * Math.cos(f), z: q * Math.sin(f), y: 0.02 + r() * 0.08 }); } return a; };
  const sd = (a, k) => { let m = 0, v = 0; a.forEach((p) => { m += p[k]; }); m /= a.length; a.forEach((p) => { v += (p[k] - m) ** 2; }); return Math.sqrt(v / a.length); };
  const mix = (a) => Math.min(100, 100 * Math.sqrt((Math.sqrt((sd(a, 'x') ** 2 + sd(a, 'z') ** 2) / 2) / 0.5) * (sd(a, 'y') / 0.2887)));
  lab.readouts([
    { key: 't', label: 'Уақыт (нақты)', unit: 'с', digits: 0 },
    { key: 'm1', label: 'Сол жақ: араласу дәрежесі', unit: '%', digits: 0 },
    { key: 'm2', label: 'Оң жақ: араласу дәрежесі', unit: '%', digits: 0 },
  ], () => ({ t: S.t, m1: mix(S.a), m2: mix(S.b) }));
  lab.charts();
  const ch = lab.chart({ title: 'Араласу дәрежесі уақытқа тәуелді', x: { label: 't, с (нақты)', min: 0, max: 600 }, y: { label: '%', min: 0, max: 100 }, series: [{ name: 'Суық су', color: '#1f6feb', width: 2 }, { name: 'Ыстық су', color: '#d2382b', width: 2 }] });
  lab.note('Диффузия — бір заттың молекулаларының екінші заттың молекулалары арасына өздігінен енуі. Оның себебі — молекулалардың үздіксіз ретсіз қозғалысы. Температура артқанда молекулалардың орташа жылдамдығы артады, сондықтан диффузия тездейді. Араласу дәрежесі — сия бөлшектерінің шашырауының толық біркелкі таралудағы мәнге қатынасы.');

  const glass = [], ink = [], therm = [], disp = [];
  const dummy = new THREE.Object3D();
  XS.forEach((x, k) => {
    const bk = I.beaker('low', { r: BR, h: BH, vmax: 1200, step: 50, big: 200, midStep: 100 }); bk.group.position.set(x, Y, 0); bk.setLevel(WH); lab.add(bk.group); glass.push(bk);
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0036, 10, 8), new THREE.MeshBasicMaterial({ color: 0x46148c, transparent: true, opacity: 0.2, depthWrite: false }), N); m.frustumCulled = false; m.renderOrder = 2; lab.add(m); ink.push(m);
    // сандық термометр
    const tb = new THREE.Group(); tb.position.set(x + 0.09, Y, 0.06); tb.rotation.y = -0.3 * (k ? -1 : 1); lab.add(tb);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.045), lab.MAT.plastic(0xe7b92f, 0.45)); box.position.y = 0.015; tb.add(box);
    const d = lab.MAT.drawTexture(256, 96, (c, w, h, T = 20) => { c.fillStyle = '#0c1410'; c.fillRect(0, 0, w, h); c.font = '700 58px "IBM Plex Mono", monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = '#e8ecef'; c.fillText(`${Math.round(T)} °C`, w - 12, h / 2 + 4); });
    const dm = new THREE.Mesh(new THREE.PlaneGeometry(0.048, 0.018), new THREE.MeshBasicMaterial({ map: d.tex })); dm.rotation.x = -Math.PI / 2; dm.position.y = 0.0305; tb.add(dm); disp.push(d);
    const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.15, 8), lab.MAT.metal('steel')); probe.position.set(x + 0.03, Y + 0.09, -0.02); probe.rotation.z = 0.12; lab.add(probe);
    therm.push(probe);
    lab.tag(bk.group, k ? 'Ыстық су' : 'Суық су', new THREE.Vector3(0, BH + 0.03, 0));
  });
  // бу (ыстық су үстінде)
  const NS = 30, steam = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, depthWrite: false }), NS); steam.frustumCulled = false; lab.add(steam);
  const sp = Array.from({ length: NS }, (_, i) => ({ u: i / NS, f: Math.random() * 6.283, r: Math.random() }));
  const Dc = (T) => 0.0006 * Math.sqrt((T + 273) / 283) * Math.exp((T - 10) / 30);
  lab.onStep((dt0) => {
    if (S.done) init();
    const dt = Math.min(dt0, 0.05); S.t += dt * 30;
    [[S.a, P.t1], [S.b, P.t2]].forEach(([arr, T]) => {
      const s = Math.sqrt(2 * Dc(T) * dt * 30);
      for (const m of arr) {
        // 2D нұсқадағы қадам ені 1-ге нормаланған; мұнда ыдыс диаметрі 2 бірлік, сондықтан көлденең қадам 2 есе
        m.x += (Math.random() - 0.5) * 4.8 * s; m.z += (Math.random() - 0.5) * 4.8 * s; m.y += (Math.random() - 0.5) * 2.4 * s + 0.0004 * dt * 30;
        const r = Math.hypot(m.x, m.z); if (r > 0.96) { const k = (1.92 - r) / r; m.x *= k; m.z *= k; }
        if (m.y < 0.01) m.y = 0.02 - m.y; if (m.y > 0.99) m.y = 1.98 - m.y; m.y = Math.min(0.99, Math.max(0.01, m.y));
      }
    });
    if (S.t - S.lastH > 10) { S.lastH = S.t; ch.push(0, S.t, mix(S.a)); ch.push(1, S.t, mix(S.b)); }
    if (S.t > 600) { S.done = true; lab.pause(); }
  });
  lab.onFrame((dt, t) => {
    [S.a, S.b].forEach((arr, k) => {
      const bk = glass[k], ri = bk.r - 0.004, top = Y + bk.wall + WH;
      arr.forEach((m, i) => { dummy.position.set(XS[k] + m.x * ri, top - 0.004 - m.y * (WH - 0.008), m.z * ri); dummy.updateMatrix(); ink[k].setMatrixAt(i, dummy.matrix); });
      ink[k].instanceMatrix.needsUpdate = true;
    });
    disp[0].redraw(P.t1); disp[1].redraw(P.t2);
    const hot = Math.max(0, (P.t2 - 45) / 50);
    sp.forEach((p, i) => { const u = (p.u + t * 0.12) % 1; dummy.position.set(XS[1] + Math.cos(p.f) * p.r * 0.04 + Math.sin(t + i) * 0.006, Y + BH + 0.005 + u * 0.12, Math.sin(p.f) * p.r * 0.04); dummy.scale.setScalar((0.6 + u * 1.6) * (hot > 0 ? 1 : 0.001)); dummy.updateMatrix(); steam.setMatrixAt(i, dummy.matrix); });
    steam.material.opacity = 0.14 * Math.min(1, hot); steam.instanceMatrix.needsUpdate = true;
  });
  function init() { S.t = 0; S.lastH = 0; S.done = false; S.a = mk(1); S.b = mk(2); ch.clear(); }
  lab.onReset(init);
  lab.view('Жақыннан', { target: new THREE.Vector3(0, Y + 0.08, 0), r: 0.42, th: 0, ph: 1.4 });
  init();
}
