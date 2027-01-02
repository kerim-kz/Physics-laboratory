// №8 зертханалық жұмыс: тұрақты магниттің өрісі. Магниттердің үстіне тірекке мөлдір пластина мен ақ қағаз қойылған;
// қағазға шашылған темір үгінділері өріс сызықтары бойымен тізіледі, компастар өріс бағытын көрсетеді (компастарды жылжытуға болады).
// Модель: әр магнит — екі нүктелік полюс (±q), B ∝ Σ q r / r³ (пішіні сапалық дұрыс; өріс шамасы шартты). Жердің магнит өрісі ескерілмейді.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { poleField } from '../physics.js';

export const meta = {
  title: 'Тұрақты магниттің өрісі',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.03, 0.02), r: 0.6, th: 0.0, ph: 0.55 },
  tip: 'Компастарды тышқанмен қағаз бетімен жылжыт: қызыл ұшы (N) өріс бағытын көрсетеді · «Үгінділерді шашу» — қайта шашу',
};
const Y = TABLE_Y, PW = 0.56, PD = 0.36, PY = Y + 0.03, MY = Y + 0.011, BL = 0.12, BT = 0.022;
const TW = 1536, TH = Math.round((TW * PD) / PW);

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'cfg', label: 'Магниттер', value: 'bar', options: [['bar', 'Жолақ магнит'], ['attract', 'Екі магнит: әр аттас полюстер'], ['repel', 'Екі магнит: аттас полюстер'], ['horse', 'Таға тәрізді магнит']] },
    { type: 'check', key: 'filings', label: 'Темір үгінділері', value: true },
    { type: 'check', key: 'lines', label: 'Өріс сызықтары', value: false },
    { type: 'button', key: 'shake', label: 'Үгінділерді қайта шашу' },
  ], changed);
  lab.readouts([
    { key: 'info', label: 'Ереже' },
    { key: 'c1', label: 'Компас 1: өріс бағыты (x осінен)' },
    { key: 'c2', label: 'Компас 2' },
    { key: 'c3', label: 'Компас 3' },
  ], read);
  lab.charts();
  const chB = lab.chart({ title: 'Магнит осі бойындағы өріс индукциясы (салыстырмалы)', x: { label: 'x, см', min: -28, max: 28 }, y: { label: 'B / B_max', min: 0, max: 1.05 }, series: [{ name: '|B| қағаз бетінде', color: '#1f6feb' }] });
  lab.note('Өріс сызықтары магниттен тыс жерде N полюстен шығып, S полюске кіреді; олар полюстердің жанында жиі — өріс сол жерде күшті. Аттас полюстердің арасында үгінділер бір-бірінен тебілгендей тарайды, әр аттас полюстердің арасында — көпір сияқты жалғасады.');

  // ---------- магниттер ----------
  const mags = new THREE.Group(); lab.add(mags);
  const redM = new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.45, metalness: 0.2 }), blueM = new THREE.MeshStandardMaterial({ color: 0x1e5fb4, roughness: 0.45, metalness: 0.2 });
  const letter = (L) => lab.MAT.drawTexture(64, 64, (c, w, h) => { c.fillStyle = '#fff'; c.font = '700 48px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(L, w / 2, h / 2 + 3); }).tex;
  const texN = letter('N'), texS = letter('S');
  function bar(cx, dir) { // dir = +1: N оң жақта
    const g = new THREE.Group(); g.position.set(cx, MY, 0);
    for (const s of [1, -1]) {
      const half = new THREE.Mesh(new THREE.BoxGeometry(BL / 2, BT, BT), s === dir ? redM : blueM); half.position.x = (s * BL) / 4; g.add(half);
      const lm = new THREE.Mesh(new THREE.PlaneGeometry(0.016, 0.016), new THREE.MeshBasicMaterial({ map: s === dir ? texN : texS, transparent: true })); lm.rotation.x = -Math.PI / 2; lm.position.set(s * BL * 0.36, BT / 2 + 0.0005, 0); g.add(lm);
    }
    mags.add(g);
    return [{ x: cx + dir * (BL / 2 - 0.008), y: MY, z: 0, q: 1 }, { x: cx - dir * (BL / 2 - 0.008), y: MY, z: 0, q: -1 }];
  }
  function horse() {
    const g = new THREE.Group(); g.position.set(0, MY, 0.02);
    const R0 = 0.035, arm = 0.06;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(R0, BT / 2, 16, 40, Math.PI), lab.MAT.painted(0x9aa4ab, 0.4)); arc.rotation.x = Math.PI / 2; g.add(arc); // доға +z жақта, екі иығы −z бағытта
    for (const [s, m, t] of [[-1, redM, texN], [1, blueM, texS]]) {
      const a = new THREE.Mesh(new THREE.CylinderGeometry(BT / 2, BT / 2, arm, 20), m); a.rotation.x = Math.PI / 2; a.position.set(s * R0, 0, -arm / 2); g.add(a);
      const lm = new THREE.Mesh(new THREE.PlaneGeometry(0.016, 0.016), new THREE.MeshBasicMaterial({ map: t, transparent: true })); lm.rotation.x = -Math.PI / 2; lm.position.set(s * R0, BT / 2 + 0.0005, -arm + 0.01); g.add(lm);
    }
    mags.add(g);
    return [{ x: -R0, y: MY, z: 0.02 - 0.06 + 0.004, q: 1 }, { x: R0, y: MY, z: 0.02 - 0.06 + 0.004, q: -1 }];
  }
  // ---------- пластина, қағаз, тіректер ----------
  const plate = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.02, 0.003, PD + 0.02), lab.MAT.glass('low')); plate.position.set(0, PY - 0.002, 0); plate.renderOrder = 2; lab.add(plate);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, PY - Y - 0.003, 12), lab.MAT.wood({ tone: [150, 110, 70] })); leg.position.set((x * PW) / 2, (PY - Y) / 2 + Y - 0.002, (z * PD) / 2); lab.add(leg); }
  const paper = lab.MAT.drawTexture(TW, TH, (c, w, h, fn) => { c.fillStyle = '#f7f6f1'; c.fillRect(0, 0, w, h); if (fn) fn(c, w, h); });
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), new THREE.MeshStandardMaterial({ map: paper.tex, roughness: 0.92, transparent: true, opacity: 0.8 }));
  pm.rotation.x = -Math.PI / 2; pm.position.set(0, PY, 0); pm.receiveShadow = true; lab.add(pm);
  // ---------- компастар ----------
  const mkCompass = (x, z, n) => {
    const g = new THREE.Group(); g.position.set(x, PY + 0.001, z);
    const cs = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.021, 0.009, 36), lab.MAT.metal('brass')); cs.position.y = 0.0045; g.add(cs);
    const dial = lab.MAT.drawTexture(128, 128, (c, w, h) => { c.fillStyle = '#f3efe2'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.strokeStyle = '#333'; for (let a = 0; a < 360; a += 30) { const r = (a * Math.PI) / 180; c.beginPath(); c.moveTo(64 + 50 * Math.cos(r), 64 + 50 * Math.sin(r)); c.lineTo(64 + 60 * Math.cos(r), 64 + 60 * Math.sin(r)); c.stroke(); } c.fillStyle = '#333'; c.font = '700 20px sans-serif'; c.textAlign = 'center'; c.fillText(String(n), 64, 110); });
    const dm = new THREE.Mesh(new THREE.CircleGeometry(0.0175, 36), new THREE.MeshStandardMaterial({ map: dial.tex, roughness: 0.7 })); dm.rotation.x = -Math.PI / 2; dm.position.y = 0.0092; g.add(dm);
    const needle = new THREE.Group(); needle.position.y = 0.011; g.add(needle);
    const nN = new THREE.Mesh(new THREE.ConeGeometry(0.003, 0.016, 4), new THREE.MeshStandardMaterial({ color: 0xd32f2f, roughness: 0.4 })); nN.rotation.z = -Math.PI / 2; nN.position.x = 0.008; needle.add(nN);
    const nS = new THREE.Mesh(new THREE.ConeGeometry(0.003, 0.016, 4), new THREE.MeshStandardMaterial({ color: 0x1e5fb4, roughness: 0.4 })); nS.rotation.z = Math.PI / 2; nS.position.x = -0.008; needle.add(nS);
    const glassTop = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.001, 36), lab.MAT.glass('low')); glassTop.position.y = 0.0135; glassTop.renderOrder = 2; g.add(glassTop);
    lab.add(g);
    const c = { g, needle, ang: 0, w: 0 };
    lab.draggable(g, { normal: new THREE.Vector3(0, 1, 0), onStart(p) { this.o = g.position.clone().sub(p); }, onDrag(p) { const q = p.clone().add(this.o); g.position.set(Math.max(-PW / 2 + 0.02, Math.min(PW / 2 - 0.02, q.x)), PY + 0.001, Math.max(-PD / 2 + 0.02, Math.min(PD / 2 - 0.02, q.z))); } });
    return c;
  };
  const comps = [mkCompass(0.17, 0.0, 1), mkCompass(0.0, 0.08, 2), mkCompass(-0.17, -0.09, 3)];

  // ---------- өріс ----------
  let poles = [];
  const B = (x, z) => poleField(poles, x, PY, z);
  function bRef() { let m = 0; for (let x = -0.26; x <= 0.26; x += 0.005) { const b = B(x, 0); m = Math.max(m, Math.hypot(b[0], b[2])); } return m; }
  function drawPaper() {
    const ppm = TW / PW, toX = (u) => u / ppm - PW / 2, toZ = (v) => v / ppm - PD / 2, toU = (x) => (x + PW / 2) * ppm, toV = (z) => (z + PD / 2) * ppm;
    // сілтеме шамасы: полюстен ~5 см қашықтықтағы өріс
    const p0 = poles[0], br = Math.hypot(...poleField([p0], p0.x + 0.05, PY, p0.z).filter((_, i) => i !== 1));
    paper.redraw((c, w, h) => {
      if (P.filings) {
        let seed = S.seed; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        c.strokeStyle = 'rgba(40,40,44,0.85)'; c.lineCap = 'round';
        for (let i = 0; i < 30000; i++) {
          const u = rnd() * w, v = rnd() * h, x = toX(u), z = toZ(v), b = B(x, z), bm = Math.hypot(b[0], b[2]);
          if (poles.some((p) => Math.hypot(x - p.x, z - p.z) < 0.004)) continue;
          const pr = Math.min(1, 0.015 + Math.pow(bm / br, 0.8)); if (rnd() > pr) continue; // үгінділер өріс күшті жерде жиналады
          const len = 4 + 6 * Math.min(1, Math.pow(bm / br, 0.35)), ux = b[0] / bm, uz = b[2] / bm;
          c.lineWidth = 1.6 + rnd() * 1.0; c.beginPath(); c.moveTo(u - ux * len, v - uz * len); c.lineTo(u + ux * len, v + uz * len); c.stroke();
        }
      }
      if (P.lines) {
        c.strokeStyle = 'rgba(21,90,210,0.95)'; c.fillStyle = 'rgba(21,90,210,1)'; c.lineWidth = 3.2;
        for (const p of poles.filter((q) => q.q > 0)) {
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * Math.PI * 2; let x = p.x + 0.006 * Math.cos(a), z = p.z + 0.006 * Math.sin(a);
            c.beginPath(); c.moveTo(toU(x), toV(z)); let n = 0, arrowDone = false;
            for (let s = 0; s < 1400; s++) {
              const b = B(x, z), bm = Math.hypot(b[0], b[2]); if (bm < 1e-9) break;
              x += (0.0015 * b[0]) / bm; z += (0.0015 * b[2]) / bm; c.lineTo(toU(x), toV(z)); n++;
              if (!arrowDone && n === 45) { arrowDone = true; const ang = Math.atan2(b[2], b[0]), U0 = toU(x), V0 = toV(z); c.stroke(); c.beginPath(); c.moveTo(U0 + 11 * Math.cos(ang), V0 + 11 * Math.sin(ang)); c.lineTo(U0 + 7 * Math.cos(ang + 2.5), V0 + 7 * Math.sin(ang + 2.5)); c.lineTo(U0 + 7 * Math.cos(ang - 2.5), V0 + 7 * Math.sin(ang - 2.5)); c.fill(); c.beginPath(); c.moveTo(U0, V0); }
              if (Math.abs(x) > PW / 2 || Math.abs(z) > PD / 2 || poles.some((q) => q.q < 0 && Math.hypot(x - q.x, z - q.z) < 0.004)) break;
            }
            c.stroke();
          }
        }
      }
    });
  }
  function changed(key) {
    if (key === 'shake') S.seed = 1 + Math.floor(Math.random() * 1e6);
    if (key === 'cfg' || !key) {
      while (mags.children.length) mags.remove(mags.children[0]);
      const gap = 0.045;
      poles = P.cfg === 'bar' ? bar(0, 1)
        : P.cfg === 'attract' ? [...bar(-(BL + gap) / 2, 1), ...bar((BL + gap) / 2, 1)]
        : P.cfg === 'repel' ? [...bar(-(BL + gap) / 2, 1), ...bar((BL + gap) / 2, -1)]
        : horse();
      const a = [], m = bRef(); for (let x = -0.28; x <= 0.28; x += 0.002) { const b = B(x, 0); a.push([x * 100, Math.min(1.05, Math.hypot(b[0], b[2]) / m)]); } chB.set(0, a);
    }
    drawPaper();
  }
  const S = { seed: 12345 };
  lab.onFrame((dt) => {
    for (const c of comps) {
      const b = B(c.g.position.x, c.g.position.z), target = Math.atan2(-b[2], b[0]);
      let d = target - c.ang; d = Math.atan2(Math.sin(d), Math.cos(d));
      c.w += (40 * d - 6 * c.w) * Math.min(dt, 0.05); c.ang += c.w * Math.min(dt, 0.05); c.needle.rotation.y = c.ang; // тілше сөнетін тербеліспен бұрылады
    }
  });
  function read() {
    const deg = (c) => { const b = B(c.g.position.x, c.g.position.z); return `${fmt((Math.atan2(-b[2], b[0]) * 180) / Math.PI, 0)}°`; };
    return {
      info: P.cfg === 'repel' ? 'Аттас полюстер тебіледі' : P.cfg === 'attract' ? 'Әр аттас полюстер тартылады' : 'Өріс сызықтары N-нен шығып, S-ке кіреді',
      c1: deg(comps[0]), c2: deg(comps[1]), c3: deg(comps[2]),
    };
  }
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0, PY, 0), r: 0.62, th: 0, ph: 0.12 });
  lab.view('Компас 1', { target: () => comps[0].g.position.clone(), r: 0.25, th: 0.3, ph: 0.7 });
  changed();
}
