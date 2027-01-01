// Меншікті жылусыйымдылық: массалары бірдей екі затты бірдей қыздырғыштармен қыздыру. Q = Pt = cmΔt.
// Сұйықтар стақанда, батырмалы қыздырғышпен; металдар — ішінде қыздырғыш патроны бар цилиндр-блок.
// Мұз −20 °C-тан: 0 °C-қа дейін қызады, балқиды (λ = 3,3·10⁵ Дж/кг), содан кейін су ретінде қызады. Жылу шығыны ескерілмейді.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { heatSubstance } from '../physics.js';

export const meta = {
  title: 'Заттың меншікті жылусыйымдылығы',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.1, 0.02), r: 1.05, th: 0.0, ph: 1.2 },
  tip: '«Бастау» — екі қыздырғыш бірдей қуатпен қосылады · «Уақыт» жылдамдығын 10× не 60× қылуға болады',
};
// [атауы, c, ρ, түрі, материал/түс]
const SUB = {
  water: ['Су', 4200, 1000, 'liq', 0x7fb9e6], oil: ['Күнбағыс майы', 1700, 920, 'liq', 0xe6b834], ice: ['Мұз (−20 °C-тан)', 2100, 917, 'ice', 0xe8f4fa],
  al: ['Алюминий', 920, 2700, 'metal', 'aluminum'], fe: ['Болат', 500, 7800, 'metal', 'steel'], cu: ['Мыс', 400, 8900, 'metal', 'copper'],
};
const XS = [-0.2, 0.2], Z = 0.02;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'a', label: 'Сол жақтағы зат', value: 'water', options: Object.entries(SUB).map(([k, v]) => [k, `${v[0]} (c = ${v[1]})`]) },
    { type: 'select', key: 'b', label: 'Оң жақтағы зат', value: 'oil', options: Object.entries(SUB).map(([k, v]) => [k, `${v[0]} (c = ${v[1]})`]) },
    { type: 'range', key: 'm', label: 'Әр заттың массасы m', min: 0.1, max: 1, step: 0.1, value: 0.2, unit: 'кг', digits: 1 },
    { type: 'range', key: 'P', label: 'Әр қыздырғыштың қуаты P', min: 50, max: 500, step: 10, value: 200, unit: 'Вт', digits: 0 },
    { type: 'select', key: 'speed', label: 'Уақыт', value: '10', options: [['1', 'Нақты уақыт (1×)'], ['10', '10 есе жылдам'], ['60', '60 есе жылдам']] },
  ], changed);
  lab.readouts([
    { key: 't', label: 'Уақыт', unit: 'с', digits: 0 },
    { key: 'Q', label: 'Әрқайсысына берілген жылу Q = Pt', unit: 'кДж', digits: 1 },
    { key: 'ta', label: 'Сол жақтағы температура', unit: '°C', digits: 1 },
    { key: 'tb', label: 'Оң жақтағы температура', unit: '°C', digits: 1 },
    { key: 'ca', label: 'c (сол) = Q / (mΔt)', unit: 'Дж/(кг·°C)', digits: 0 },
    { key: 'cb', label: 'c (оң) = Q / (mΔt)', unit: 'Дж/(кг·°C)', digits: 0 },
  ], read);
  lab.charts();
  const chT = lab.chart({ title: 'Температураның уақытқа тәуелділігі', x: { label: 't, с', min: 0, minSpan: 60 }, y: { label: 't, °C', min: -20, max: 110 }, series: [{ name: 'Сол жақ', color: '#1f6feb' }, { name: 'Оң жақ', color: '#d4531a' }] });
  const chQ = lab.chart({ title: 'Δt-ның берілген жылуға тәуелділігі', x: { label: 'Q, кДж', min: 0, minSpan: 10 }, y: { label: 'Δt, °C', min: 0, minSpan: 20 }, series: [{ name: 'Сол жақ (көлбеулігі 1/(cm))', color: '#1f6feb' }, { name: 'Оң жақ', color: '#d4531a' }] });
  lab.note('Бірдей жылу алғанда меншікті жылусыйымдылығы кіші зат тезірек қызады: Δt = Q/(cm). Мұз 0 °C-та балқып біткенше температурасы өзгермейді — бұл балқу жылуы. Су 100 °C-та қайнайды. Термометрлердің шегі 100 °C, сондықтан бір зат 100 °C-қа жеткенде тәжірибе тоқтайды.');

  // ---------- екі станция ----------
  function station(x, side) {
    const g = new THREE.Group(); g.position.set(x, TABLE_Y, Z); lab.add(g);
    // қуат блогы (ваттметрмен)
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.08), lab.MAT.painted(0xd9d6cc, 0.5)); box.position.set(side * 0.15, 0.03, -0.03); box.rotation.y = -side * 0.5; g.add(box);
    const disp = lab.MAT.drawTexture(400, 160, (c, w, h, Pw = 0, Q = 0) => { c.fillStyle = '#0c1410'; c.fillRect(0, 0, w, h); c.font = '700 56px "IBM Plex Mono", monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = '#ffb14a'; c.fillText(`${Math.round(Pw)} Вт`, w - 16, h * 0.3); c.fillStyle = '#5aff8a'; c.fillText(`${(Q / 1000).toFixed(1)} кДж`, w - 16, h * 0.74); });
    const dm = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.036), new THREE.MeshBasicMaterial({ map: disp.tex })); dm.position.set(0, 0.004, 0.0405); box.add(dm);
    // сандық термометр
    const tb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.045), lab.MAT.plastic(0xe7b92f, 0.45)); tb.position.set(-side * 0.1, 0.015, 0.1); tb.rotation.y = side * 0.3; g.add(tb);
    const tdisp = lab.MAT.drawTexture(256, 96, (c, w, h, T = 20) => { c.fillStyle = '#0c1410'; c.fillRect(0, 0, w, h); c.font = '700 58px "IBM Plex Mono", monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = '#e8ecef'; c.fillText(`${T.toFixed(1)}°`, w - 12, h / 2 + 2); });
    const tdm = new THREE.Mesh(new THREE.PlaneGeometry(0.048, 0.018), new THREE.MeshBasicMaterial({ map: tdisp.tex })); tdm.rotation.x = -Math.PI / 2; tdm.position.set(0, 0.0155, 0); tb.add(tdm);
    const bk = I.beaker('low', { r: 0.055, h: 0.17, vmax: 1200, step: 50, big: 200, midStep: 100 }); bk.group.children[0].renderOrder = 2; g.add(bk.group);
    const block = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48)); g.add(block);
    // батырмалы қыздырғыш (иілген түтік + сап) / патрон
    const heater = new THREE.Group(); g.add(heater);
    const hc = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.003, 10, 32), lab.MAT.metal('chrome')); hc.rotation.x = Math.PI / 2; heater.add(hc);
    const hr = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.2, 10), lab.MAT.metal('chrome')); hr.position.set(0.02, 0.1, 0); heater.add(hr);
    const hh = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 16), lab.MAT.plastic(0x1d2226)); hh.position.set(0.02, 0.22, 0); heater.add(hh);
    const glow = new THREE.MeshStandardMaterial({ color: 0x8a8f96, emissive: 0xff4a10, emissiveIntensity: 0, roughness: 0.4 });
    const cart = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 16), glow); g.add(cart);
    const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 1, 8), lab.MAT.metal('steel')); g.add(probe);
    const ices = Array.from({ length: 8 }, (_, i) => { const c = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshPhysicalMaterial({ color: 0xeef8ff, roughness: 0.15, transparent: true, opacity: 0.8, depthWrite: false })); c.renderOrder = 1; c.userData.i = i; g.add(c); return c; });
    const w1 = I.wire({ color: 0x1d1f22, slack: 1.15 }), w2 = I.wire({ color: 0x1f5fb0, slack: 1.15, radius: 0.0012 }); lab.add(w1.group); lab.add(w2.group);
    return { g, disp, tdisp, bk, block, heater, glow, cart, probe, ices, w1, w2, tb, box };
  }
  const ST = XS.map((x, i) => station(x, i ? 1 : -1));

  // ---------- күй ----------
  const S = { t: 0, T: [20, 20], done: false, last: 0 };
  const keys = () => [P.a, P.b];
  const T0 = (k) => (SUB[k][3] === 'ice' ? -20 : 20);
  const temp = (k, Q) => heatSubstance(Q, { c: SUB[k][1], m: P.m, t0: T0(k), ice: SUB[k][3] === 'ice', boil: k === 'water' || k === 'ice' ? 100 : undefined });
  const melted = (k, Q) => { if (SUB[k][3] !== 'ice') return 1; const q1 = SUB[k][1] * P.m * 20; return Math.min(1, Math.max(0, (Q - q1) / (3.3e5 * P.m))); };
  function setup() {
    keys().forEach((k, i) => {
      const s = ST[i], [, , rho, kind, mat] = SUB[k];
      s.bk.group.visible = kind !== 'metal'; s.block.visible = s.cart.visible = kind === 'metal'; s.heater.visible = kind !== 'metal';
      s.ices.forEach((c) => (c.visible = kind === 'ice'));
      if (kind === 'metal') {
        const V = P.m / rho, r = Math.cbrt(V / (1.5 * Math.PI)), h = 1.5 * r;
        s.block.material = lab.MAT.metal(mat); s.block.scale.set(r, h, r); s.block.position.y = h / 2;
        s.cart.scale.y = h * 0.9 + 0.03; s.cart.position.set(-r * 0.4, h * 0.45 + 0.015 + h * 0.05, 0);
        s.hTop = h;
      } else if (kind === 'liq') {
        s.bk.setLiquid(lab.MAT.liquid('low', { color: mat, opacity: 0.6 }));
      } else s.bk.setLiquid(lab.MAT.liquid('low', { color: 0x7fb9e6, opacity: 0.6 }));
    });
  }
  function restart() { S.t = 0; S.T = keys().map(T0); S.done = false; chT.set(0, [[0, S.T[0]]]); chT.set(1, [[0, S.T[1]]]); chQ.set(0, [[0, 0]]); chQ.set(1, [[0, 0]]); setup(); }
  lab.onStep((dt) => {
    if (S.done) restart();
    S.last = performance.now();
    // бір зат 100 °C-қа жететін сәт (кадр қадамы үлкен болса да асып кетпейді)
    const need = (k) => (SUB[k][3] === 'ice' ? SUB[k][1] * P.m * 20 + 3.3e5 * P.m + 4200 * P.m * 100 : SUB[k][1] * P.m * (100 - T0(k)));
    const tStop = Math.min(...keys().map(need)) / P.P;
    S.t = Math.min(tStop, S.t + dt * +P.speed); const Q = P.P * S.t;
    S.T = keys().map((k) => temp(k, Q));
    chT.push(0, S.t, S.T[0]); chT.push(1, S.t, S.T[1]);
    chQ.push(0, Q / 1000, S.T[0] - T0(P.a)); chQ.push(1, Q / 1000, S.T[1] - T0(P.b));
    // термометрлердің шегі 100 °C: кез келгені жеткенде тәжірибе тоқтатылады
    if (S.t >= tStop - 1e-9 || S.t > 3600) { S.done = true; lab.pause(); }
  });
  lab.onFrame(() => {
    const Q = P.P * S.t, on = performance.now() - S.last < 250 && !S.done;
    keys().forEach((k, i) => {
      const s = ST[i], kind = SUB[k][3], bk = s.bk;
      s.disp.redraw(on ? P.P : 0, Q); s.tdisp.redraw(S.T[i]);
      s.glow.emissiveIntensity = on ? 0.6 + Math.min(1.5, (S.T[i] - 20) / 60) : 0;
      let top;
      if (kind === 'metal') { top = s.hTop; s.probe.position.set(s.block.scale.x * 0.45, top * 0.6, 0); s.probe.scale.y = top * 0.8 + 0.04; }
      else {
        const f = melted(k, Q), rho = kind === 'ice' ? 1000 : SUB[k][2];
        const Lq = kind === 'ice' ? (f * P.m) / 1000 / bk.A : P.m / rho / bk.A;
        // мұз кесектері: балқыған сайын кішірейеді, судың бетінде қалқиды
        if (kind === 'ice') {
          const side = 0.022 * Math.cbrt(Math.max(0.001, 1 - f)) * Math.cbrt(P.m / 0.2), n = s.ices.length;
          const iceV = ((1 - f) * P.m) / 917, lvl = Lq + (Math.min(iceV * 0.917, iceV) / bk.A);
          bk.setLevel(f > 0.001 ? lvl : 0);
          s.ices.forEach((c, j) => { c.visible = f < 0.999; c.scale.setScalar(side); const a = (j / n) * Math.PI * 2 + j; const rr = 0.028 * (j % 2 ? 1 : 0.45); c.position.set(Math.cos(a) * rr, bk.wall + Math.max(side / 2 + Math.floor(j / 4) * side, (f > 0.001 ? lvl : 0) - side * 0.4), Math.sin(a) * rr); c.rotation.y = j; });
          top = Math.max(lvl, side * 2);
        } else { bk.setLevel(Lq); top = Lq; }
        s.heater.position.set(-0.012, bk.wall + 0.012, 0);
        s.probe.position.set(0.03, bk.wall + 0.09, -0.015); s.probe.scale.y = 0.16;
      }
      const base = s.g.position, pr = s.probe.position;
      s.w2.set(s.tb.localToWorld(new THREE.Vector3(0, 0.01, -0.02)), new THREE.Vector3(base.x + pr.x, base.y + pr.y + s.probe.scale.y / 2, base.z + pr.z), TABLE_Y);
      const hp = kind === 'metal' ? new THREE.Vector3(base.x + s.cart.position.x, base.y + s.cart.position.y + s.cart.scale.y / 2, base.z) : new THREE.Vector3(base.x + 0.008, base.y + bk.wall + 0.012 + 0.245, base.z);
      s.w1.set(s.box.localToWorld(new THREE.Vector3(0, 0.02, 0.04)), hp, TABLE_Y);
    });
  });
  function changed(key) { if (key === 'speed') return; lab.pause(); restart(); }
  function read() {
    const Q = P.P * S.t, c = (k, T) => { const d = T - T0(k); return d > 0.5 && T < 99.9 && SUB[k][3] !== 'ice' ? Q / (P.m * d) : null; };
    return { t: S.t, Q: Q / 1000, ta: S.T[0], tb: S.T[1], ca: c(P.a, S.T[0]), cb: c(P.b, S.T[1]) };
  }
  lab.onReset(() => restart());
  lab.view('Сол жақ', { target: new THREE.Vector3(XS[0], TABLE_Y + 0.1, Z), r: 0.5, th: 0.1, ph: 1.3 });
  lab.view('Оң жақ', { target: new THREE.Vector3(XS[1], TABLE_Y + 0.1, Z), r: 0.5, th: -0.1, ph: 1.3 });
  restart();
}
