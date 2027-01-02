// Өлшеу құралдары: бөлік құнын анықтау, көрсетуін оқу, аспаптық қателік Δx = c/2, нәтижені x ± Δx түрінде жазу.
// Бөлік құны: c = (шкаладағы екі көрші сан айырмасы) / (олардың арасындағы бөліктер саны). Шамалар кездейсоқ таңдалады.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';

const INST = {
  ruler: { name: 'Сызғыш (қарындаш ұзындығы)', unit: 'см', v: [{ max: 20, step: 0.1, big: 1 }] },
  beaker: { name: 'Мензурка (судың көлемі)', unit: 'мл', v: [{ max: 50, step: 1, big: 10 }, { max: 100, step: 2, big: 20 }, { max: 250, step: 5, big: 50 }, { max: 200, step: 4, big: 40 }] },
  thermo: { name: 'Термометр (ауа температурасы)', unit: '°C', v: [{ min: -30, max: 50, step: 1, big: 10 }, { min: -20, max: 60, step: 2, big: 10 }] },
  dyn: { name: 'Динамометр (жүктің салмағы)', unit: 'Н', v: [{ max: 4, step: 0.1, big: 1 }, { max: 10, step: 0.2, big: 1 }] },
};
const Y = TABLE_Y, POS = { ruler: [-0.42, 0.12], beaker: [-0.14, -0.05], thermo: [0.07, -0.08], dyn: [0.42, -0.08] };
const VIEW = {
  ruler: { target: new THREE.Vector3(-0.31, Y + 0.01, 0.1), r: 0.22, th: 0, ph: 0.5 },
  beaker: { target: new THREE.Vector3(-0.14, Y + 0.09, -0.05), r: 0.3, th: 0, ph: 1.52 },
  thermo: { target: new THREE.Vector3(0.07, Y + 0.18, -0.08), r: 0.42, th: 0, ph: 1.5 },
  dyn: { target: () => dynC(), r: 0.36, th: 0, ph: 1.5 },
};
let dynC = () => new THREE.Vector3(0.42, Y + 0.35, -0.08);
const dec = (s) => (s < 0.1 ? 2 : s < 1 ? 1 : 0);
const rnd = (a, b, s) => Math.round((a + Math.random() * (b - a)) / s) * s;

export const meta = {
  title: 'Өлшеу құралдары: бөлік құны және қателік',
  view: VIEW.beaker,
  tip: 'Алдымен бөлік құнын анықта: көрші екі санның айырмасын олардың арасындағы бөліктер санына бөл · сосын көрсетуін оқы · «Жауабын көрсету» — тексеру',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'inst', label: 'Өлшеу құралы', value: 'beaker', options: Object.keys(INST).map((k) => [k, INST[k].name]) },
    { type: 'button', key: 'new', label: 'Жаңа өлшеу' },
    { type: 'check', key: 'show', label: 'Жауабын көрсету', value: false },
  ], changed);
  const S = { var: null, x: 0 };
  lab.readouts([
    { key: 'c', label: 'Бөлік құны c' },
    { key: 'x', label: 'Көрсетуі' },
    { key: 'dx', label: 'Аспаптық қателік Δx = c/2' },
    { key: 'res', label: 'Нәтиже' },
    { key: 'eps', label: 'Салыстырмалы қателік ε = Δx/x', unit: '%', digits: 1 },
  ], () => {
    const I0 = INST[P.inst], c = S.var.step, d = dec(c), u = ' ' + I0.unit;
    if (!P.show) return { c: '?', x: '?', dx: '?', res: 'x = (… ± …)' + u, eps: null };
    return { c: fmt(c, d) + u, x: fmt(S.x, d) + u, dx: fmt(c / 2, d + 1) + u, res: `x = (${fmt(S.x, d)} ± ${fmt(c / 2, d + 1)})${u}`, eps: Math.abs(c / 2 / S.x) * 100 };
  });
  lab.note('Бөлік құны c — шкаланың ең кіші бөлігіне сәйкес шама: екі көрші сандалған сызықтың мәндерінің айырмасын олардың арасындағы бөліктер санына бөлеміз. Аспаптық қателік әдетте бөлік құнының жартысына тең: Δx = c/2. Нәтиже x = (x₀ ± Δx) түрінде жазылады, ал салыстырмалы қателік ε = Δx/x₀·100 %. Мензурканы оқығанда көзді сұйық деңгейімен бір деңгейде ұстап, менискінің төменгі шетімен оқы; термометрде — бағана ұшымен.');

  // ---------- сызғыш + қарындаш ----------
  const rW = new THREE.Group(); rW.position.set(POS.ruler[0], Y + 0.002, POS.ruler[1]); rW.rotation.x = -Math.PI / 2; lab.add(rW);
  const rul = I.ruler({ length: 0.21, width: 0.035, vertical: false }); rW.add(rul.group);
  const pen = new THREE.Group(); lab.add(pen);
  const PR = 0.0042;
  const penBody = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, 1, 6), new THREE.MeshStandardMaterial({ color: 0xf2b51b, roughness: 0.45 })); penBody.rotation.z = Math.PI / 2; pen.add(penBody);
  const wood = new THREE.Mesh(new THREE.ConeGeometry(PR, 0.016, 6), new THREE.MeshStandardMaterial({ color: 0xe8d2aa, roughness: 0.8 })); wood.rotation.z = -Math.PI / 2; pen.add(wood);
  const lead = new THREE.Mesh(new THREE.ConeGeometry(0.0013, 0.005, 8), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.4, metalness: 0.3 })); lead.rotation.z = -Math.PI / 2; pen.add(lead);
  const ferr = new THREE.Mesh(new THREE.CylinderGeometry(PR * 1.05, PR * 1.05, 0.006, 16), lab.MAT.metal('aluminum')); ferr.rotation.z = Math.PI / 2; pen.add(ferr);
  const eras = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, 0.007, 16), new THREE.MeshStandardMaterial({ color: 0xe88a9a, roughness: 0.9 })); eras.rotation.z = Math.PI / 2; pen.add(eras);
  function setPen(L) { // L, м: өшіргіштің ұшы — 0 белгісінде
    const x0 = POS.ruler[0], zP = POS.ruler[1] - 0.0175 - PR - 0.0008, yP = Y + PR;
    pen.position.set(0, yP, zP);
    eras.position.x = x0 + 0.0035; ferr.position.x = x0 + 0.01;
    const bodyL = L - 0.013 - 0.016; penBody.scale.y = bodyL; penBody.position.x = x0 + 0.013 + bodyL / 2;
    wood.position.x = x0 + L - 0.008; lead.position.x = x0 + L - 0.0025;
  }
  lab.tag(rW, '1 см-де 10 бөлік', new THREE.Vector3(0.03, 0.02, -0.03));

  // ---------- мензурка ----------
  let bk = null, bkKey = '';
  const water = new THREE.MeshPhysicalMaterial({ color: 0x5aa8e0, transparent: true, opacity: 0.55, roughness: 0.1, depthWrite: false });
  function mkBeaker(v) {
    const key = v.max + '/' + v.step; if (key === bkKey) return; bkKey = key;
    if (bk) lab.scene.remove(bk.group);
    const h = 0.17, r = Math.sqrt((v.max * 1e-6) / 0.15 / Math.PI) + 0.0022;
    bk = I.beaker('low', { r, h, vmax: v.max, step: v.step, big: v.big, midStep: v.big / 2 });
    bk.setLiquid(water); bk.group.children[0].renderOrder = 2; bk.group.position.set(POS.beaker[0], Y, POS.beaker[1]); lab.add(bk.group);
    // оқуға ыңғайлы ірі шкала (шыныға басылған)
    const H = bk.top - bk.wall, pad = 0.012, tex = lab.MAT.drawTexture(256, 2048, (c, w, hh) => {
      c.clearRect(0, 0, w, hh); c.fillStyle = '#10161c'; c.strokeStyle = '#10161c';
      const yOf = (V) => hh - ((pad + (V / v.max) * H) / (H + 2 * pad)) * hh;
      for (let V = 0; V <= v.max + 1e-9; V += v.step) {
        const y = yOf(V), big = Math.abs(V / v.big - Math.round(V / v.big)) < 1e-6, mid = !big && Math.abs((2 * V) / v.big - Math.round((2 * V) / v.big)) < 1e-6;
        c.lineWidth = big ? 6 : 3; c.beginPath(); c.moveTo(0, y); c.lineTo(w * (big ? 0.5 : mid ? 0.38 : 0.26), y); c.stroke();
        if (big && V > 0) { c.font = '700 58px "IBM Plex Mono", monospace'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(String(V), w * 0.54, y); }
      }
      c.font = '700 60px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.fillText('мл', w * 0.6, 40);
    });
    const dec = new THREE.Mesh(new THREE.PlaneGeometry(0.03, H + 2 * pad), new THREE.MeshBasicMaterial({ map: tex.tex, transparent: true, depthWrite: false }));
    dec.position.set(0.006, bk.wall + H / 2, bk.r + 0.0032); dec.renderOrder = 3; bk.group.add(dec);
  }

  // ---------- термометр (шкаласы ауыспалы) ----------
  const thG = new THREE.Group(); thG.position.set(POS.thermo[0], Y, POS.thermo[1]); lab.add(thG);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.008), lab.MAT.wood({ tone: [196, 160, 112] })); stand.position.set(0, 0.17 + 0.01, -0.006); thG.add(stand);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.01, 0.05), lab.MAT.wood({ tone: [160, 120, 80] })); foot.position.y = 0.005; thG.add(foot);
  const TL = 0.28, TY0 = 0.045;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, TL, 14), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.05 })); tube.position.set(0, TY0 + TL / 2, 0.004); thG.add(tube);
  const tbulb = new THREE.Mesh(new THREE.SphereGeometry(0.006, 16, 12), new THREE.MeshStandardMaterial({ color: 0xd2382b, roughness: 0.3 })); tbulb.position.set(0, TY0 - 0.002, 0.004); thG.add(tbulb);
  const tcol = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 1, 8), new THREE.MeshStandardMaterial({ color: 0xd2382b, roughness: 0.3 })); thG.add(tcol);
  const SC0 = TY0 + 0.02, SC1 = TY0 + TL - 0.015; // шкаланың басы мен соңы
  let thv = INST.thermo.v[0];
  const sc = lab.MAT.drawTexture(256, 1536, (c, w, h) => {
    const v = thv; c.fillStyle = '#f7f5ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d1d1d'; c.strokeStyle = '#1d1d1d';
    const yOf = (T) => h - ((SC0 - 0.005 + ((T - v.min) / (v.max - v.min)) * (SC1 - SC0)) / 0.34) * h;
    for (let T = v.min; T <= v.max + 1e-9; T += v.step) {
      const y = yOf(T), big = Math.abs(T / v.big - Math.round(T / v.big)) < 1e-6, mid = !big && Math.abs((2 * T) / v.big - Math.round((2 * T) / v.big)) < 1e-6;
      c.lineWidth = big ? 4 : 2; c.beginPath(); c.moveTo(w * 0.56, y); c.lineTo(w * (big ? 0.86 : mid ? 0.78 : 0.7), y); c.stroke();
      if (big) { c.font = '600 40px "IBM Plex Mono", monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(String(T), w * 0.5, y); }
    }
    c.font = '700 44px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.fillText('°C', w * 0.5, h * 0.03);
  });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.34), new THREE.MeshStandardMaterial({ map: sc.tex, roughness: 0.7 })); plate.position.set(0, 0.17 + 0.01, -0.0015); thG.add(plate);
  function setThermo(v, T) {
    if (v !== thv) { thv = v; sc.redraw(); }
    const yTop = SC0 + ((T - v.min) / (v.max - v.min)) * (SC1 - SC0) + 0.01 - 0.005, y0 = TY0; tcol.scale.y = yTop - y0; tcol.position.set(0, (yTop + y0) / 2, 0.004);
  }

  // ---------- динамометр ----------
  const st = I.stand({ height: 0.55 }); lab.add(st.group); st.group.position.set(0, Y, 0); st.group.updateMatrixWorld(true);
  const h0 = st.hook.getWorldPosition(new THREE.Vector3()); st.group.position.set(POS.dyn[0] - h0.x, Y, POS.dyn[1] - h0.z); st.group.updateMatrixWorld(true);
  const hook0 = st.hook.getWorldPosition(new THREE.Vector3());
  let dyn = null, dynKey = '', load = null;
  function mkDyn(v, F) {
    const key = v.max + '/' + v.step;
    if (key !== dynKey) { dynKey = key; if (dyn) lab.scene.remove(dyn.group); dyn = I.dynamometer({ max: v.max, k: v.max / 0.12, div: v.step, every: v.big }); dyn.group.position.set(hook0.x, hook0.y - 0.01, hook0.z); lab.add(dyn.group); dynC = () => dyn.group.position.clone().add(new THREE.Vector3(0, -0.1, 0)); }
    if (load) lab.scene.remove(load.group);
    load = I.hookMass(F / 9.81, 0.016); lab.add(load.group);
    dyn.set(F); dyn.group.updateMatrixWorld(true);
    const hp = dyn.hook.getWorldPosition(new THREE.Vector3()); load.group.position.set(hp.x, hp.y - 0.004, hp.z);
  }

  function newValue() {
    const I0 = INST[P.inst], v = I0.v[Math.floor(Math.random() * I0.v.length)]; S.var = v;
    if (P.inst === 'ruler') S.x = rnd(6, 17.5, 0.1);
    else if (P.inst === 'beaker') S.x = rnd(v.max * 0.2, v.max * 0.9, v.step);
    else if (P.inst === 'thermo') S.x = rnd(v.min + 10, v.max - 8, v.step);
    else S.x = rnd(v.max * 0.15, v.max * 0.9, v.step);
    apply();
  }
  const cur = { ruler: { v: INST.ruler.v[0], x: 12.3 }, beaker: null, thermo: null, dyn: null };
  function apply() {
    cur[P.inst] = { v: S.var, x: S.x };
    setPen(cur.ruler.x / 100);
    const b = cur.beaker || { v: INST.beaker.v[0], x: 32 }; mkBeaker(b.v); bk.setLevel((b.x * 1e-6) / bk.A);
    const t = cur.thermo || { v: INST.thermo.v[0], x: 21 }; setThermo(t.v, t.x);
    const d = cur.dyn || { v: INST.dyn.v[0], x: 2.4 }; mkDyn(d.v, d.x);
  }
  function changed(k) {
    if (k === 'inst') { lab.setP('show', false); P.show = false; const c = cur[P.inst]; if (c && c.v) { S.var = c.v; S.x = c.x; } else newValue(); lab.fly(VIEW[P.inst]); }
    else if (k === 'new') { lab.setP('show', false); P.show = false; newValue(); }
  }
  for (const k of Object.keys(VIEW)) lab.view(INST[k].name.split(' (')[0], VIEW[k]);
  lab.view('Барлық құралдар', { target: new THREE.Vector3(0, Y + 0.15, 0), r: 1.25, th: 0, ph: 1.1 });
  newValue();
}
