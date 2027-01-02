// Радиоактивті сәулеленудің табиғаты: қорғасын контейнердегі радий препараты, вакуумдық камера, магнит өрісі (B тік, жоғары),
// люминесцентті экран және Гейгер санағышы. α (He²⁺, 4,78 МэВ) мен β (e⁻) шеңбер доғасымен қарама-қарсы жаққа ауытқиды:
// R = p/(|q|B) (physics.js: gyroRadius), γ ауытқымайды. Траектория нақты масштабта (метрмен) есептеледі.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { gyroRadius } from '../physics.js';

const BY = TABLE_Y + 0.11, XS = -0.16, XF0 = 0, XF1 = 0.22, XSC = 0.34, ZW = 0.085, XABS = -0.05;
const ABS = { none: ['Жоқ', 0, 0, 0], paper: ['Қағаз парағы', 1, 0.05, 0.01], al: ['Алюминий, 3 мм', 1, 0.95, 0.06], pb: ['Қорғасын, 2 см', 1, 1, 0.75] }; // [атауы, α, β, γ жұтылу ықтималдығы]
const KIND = { a: ['α (гелий ядросы, +2e)', 0xff5a4a, 0.22], b: ['β (электрон, −e)', 0x4f8dff, 0.55], g: ['γ (фотон)', 0x19d3b5, 0.75] }; // көрнекі жылдамдық, м/с
export const meta = {
  title: 'Радиоактивті сәулелердің магнит өрісінде ажырауы',
  view: { target: new THREE.Vector3(0.08, BY, 0), r: 0.8, th: -0.15, ph: 0.55 },
  tip: 'Магнит өрісін арттырып, үш сәуленің қалай ажырайтынын бақыла · әр кедергі қай сәулені тоқтатады?',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'B', label: 'Магнит индукциясы B (тік, жоғары)', min: 0, max: 0.5, step: 0.005, value: 0.02, unit: 'Тл', digits: 2 },
    { type: 'select', key: 'abs', label: 'Сәулелер жолындағы кедергі', value: 'none', options: Object.keys(ABS).map((k) => [k, ABS[k][0]]) },
    { type: 'range', key: 'zc', label: 'Гейгер санағышының орны z', min: -7, max: 7, step: 0.5, value: 0, unit: 'см', digits: 1 },
    { type: 'check', key: 'a', label: 'α-сәулелері', value: true },
    { type: 'check', key: 'b', label: 'β-сәулелері', value: true },
    { type: 'check', key: 'g', label: 'γ-сәулелері', value: true },
  ], () => reset());
  const S = { t: 0, hits: [], hist: { a: new Array(80).fill(0), b: new Array(80).fill(0), g: new Array(80).fill(0) } };
  const Ra = () => (P.B > 0 ? gyroRadius('a', 4.78, P.B) : Infinity), Rb = () => (P.B > 0 ? gyroRadius('b', 1, P.B) : Infinity);
  const inWin = (z) => Math.abs(z - P.zc / 100) < 0.0075;
  const rate = (k) => S.hits.filter((h) => S.t - h.t < 2 && (!k || h.k === k) && inWin(h.z)).length / 2;
  lab.readouts([
    { key: 'cnt', label: 'Гейгер санағышы (импульс/с)', digits: 1 },
    { key: 'na', label: 'оның ішінде α', digits: 1 },
    { key: 'nb', label: 'β', digits: 1 },
    { key: 'ng', label: 'γ', digits: 1 },
    { key: 'Ra', label: 'α траекториясының радиусы R = p/(2eB)', unit: 'м', digits: 2 },
    { key: 'Rb', label: 'β (1 МэВ) траекториясының радиусы', unit: 'см', digits: 1 },
  ], () => ({ cnt: rate(), na: rate('a'), nb: rate('b'), ng: rate('g'), Ra: P.B > 0 ? Ra() : null, Rb: P.B > 0 ? Rb() * 100 : null }));
  lab.charts();
  const ch = lab.chart({ title: 'Экрандағы соққылардың z бойынша таралуы', x: { label: 'z, см (экранда)', min: -8, max: 8 }, y: { label: 'соққы саны', min: 0, minSpan: 10 }, series: [{ name: 'α', color: '#d2382b', width: 2 }, { name: 'β', color: '#1f5fd1', width: 2 }, { name: 'γ', color: '#0b8a7a', width: 2 }] });
  lab.note('Радий препаратынан үш түрлі сәуле шығады. Магнит өрісінде оң зарядты α-бөлшектер бір жаққа, теріс зарядты β-бөлшектер (электрондар) екінші жаққа ауытқиды, ал γ-сәулелер (фотондар) түзу өтеді. Лоренц күші F = qvB шеңбер бойымен қозғалтады: R = p/(|q|B). α-бөлшектің импульсі электроннан ~130 есе үлкен, сондықтан ол әлдеқайда аз ауытқиды (B = 0,02 Тл болғанда R_α ≈ 16 м, ал 1 МэВ электрон үшін R_β ≈ 24 см; α-ауытқуды байқау үшін өрісті 0,3–0,5 Тл-ға дейін арттыр). β-бөлшектердің энергиясы әртүрлі (үздіксіз спектр), сондықтан олар экранда «желпуіш» түзеді. Өтімділік: α-сәулелерді қағаз парағы, β-сәулелерді бірнеше миллиметр алюминий тоқтатады, ал γ-сәулелерді қорғасын тек әлсіретеді. Ауада α-бөлшектердің жүру жолы небәрі 3–4 см болғандықтан, тәжірибе вакуумда жүргізіледі.');

  // ---------- камера, контейнер, магнит, экран, санағыш ----------
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.03, 0.26), lab.MAT.painted(0x3a4249, 0.6)); base.position.set(0.08, TABLE_Y + 0.015, 0); lab.add(base);
  const cham = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.15, 0.22), new THREE.MeshPhysicalMaterial({ color: 0xdfe9f2, transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide })); cham.position.set(0.08, BY, 0); lab.add(cham);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(cham.geometry), new THREE.LineBasicMaterial({ color: 0x9aa7b3 })); edges.position.copy(cham.position); lab.add(edges);
  lab.tag(cham, 'Вакуумдық камера', new THREE.Vector3(-0.22, 0.1, 0));
  const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 12), lab.MAT.metal('steel')); pump.rotation.z = Math.PI / 2; pump.position.set(-0.27, BY - 0.04, 0.05); lab.add(pump);
  const lead = lab.MAT.metal('lead');
  const cont = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.07), lead); cont.position.set(XS - 0.005, BY, 0); lab.add(cont);
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.002, 16), new THREE.MeshBasicMaterial({ color: 0x000000 })); bore.rotation.z = Math.PI / 2; bore.position.set(XS + 0.036, BY, 0); lab.add(bore);
  const ra = new THREE.Mesh(new THREE.SphereGeometry(0.004, 16, 12), new THREE.MeshBasicMaterial({ color: 0x9dffcf })); ra.position.set(XS + 0.037, BY, 0); lab.add(ra);
  lab.tag(cont, 'Қорғасын контейнер, Ra-226', new THREE.Vector3(0, 0.07, 0));
  const poleW = XF1 - XF0, poleM = (c, o = 1) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.3, transparent: o < 1, opacity: o, depthWrite: o === 1 });
  const poleN = new THREE.Mesh(new THREE.BoxGeometry(poleW, 0.012, 0.18), poleM(0x6e2a24)); poleN.position.set((XF0 + XF1) / 2, BY - 0.06, 0); lab.add(poleN);
  const poleS = new THREE.Mesh(new THREE.BoxGeometry(poleW, 0.012, 0.18), poleM(0x2c5aa0, 0.15)); poleS.position.set((XF0 + XF1) / 2, BY + 0.06, 0); lab.add(poleS);
  const sEdge = new THREE.LineSegments(new THREE.EdgesGeometry(poleS.geometry), new THREE.LineBasicMaterial({ color: 0x2c5aa0 })); sEdge.position.copy(poleS.position); lab.add(sEdge);
  lab.tag(poleN, 'N', new THREE.Vector3(-poleW / 2 - 0.01, 0, 0.09)); lab.tag(poleS, 'S (көріну үшін мөлдір)', new THREE.Vector3(-poleW / 2, 0.02, 0.09));
  const bArr = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const a = I.arrow({ color: 0x7d8790, radius: 0.0012 }); lab.add(a.group); a.set(new THREE.Vector3(0.03 + i * 0.08, BY - 0.052, -0.06 + j * 0.12), new THREE.Vector3(0, 1, 0), 0.1); bArr.push(a); }
  const bT = lab.tag(new THREE.Object3D(), '', new THREE.Vector3(XF1 + 0.02, BY - 0.07, 0.1));
  const absM = { paper: new THREE.MeshStandardMaterial({ color: 0xf5f1e6, roughness: 0.9 }), al: lab.MAT.metal('aluminum'), pb: lead };
  const absMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.08, 0.1), absM.paper); lab.add(absMesh); const absT = lab.tag(absMesh, '', new THREE.Vector3(0, 0.06, 0));
  const scrT = lab.MAT.drawTexture(256, 160, (c, w, h) => { c.fillStyle = '#14301f'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(160,255,200,0.35)'; c.lineWidth = 1; c.font = '14px "IBM Plex Mono", monospace'; c.fillStyle = 'rgba(180,255,210,0.7)'; for (let i = -8; i <= 8; i += 2) { const x = w / 2 - (i / 16) * w * 0.94; c.beginPath(); c.moveTo(x, h - 18); c.lineTo(x, h - 8); c.stroke(); if (i % 4 === 0) c.fillText(String(i), x - 6, h - 22); } });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.1), new THREE.MeshStandardMaterial({ map: scrT.tex, emissive: 0x0a2416, roughness: 0.8 })); screen.rotation.y = -Math.PI / 2; screen.position.set(XSC, BY, 0); lab.add(screen);
  lab.tag(screen, 'ZnS экраны, z (см)', new THREE.Vector3(0, 0.07, 0));
  const gm = new THREE.Group(); lab.add(gm);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.06, 20), lab.MAT.metal('chrome')); tube.rotation.z = Math.PI / 2; tube.position.x = 0.031; gm.add(tube);
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.0075, 20), new THREE.MeshStandardMaterial({ color: 0x5b4633, roughness: 0.5 })); win.rotation.y = -Math.PI / 2; win.position.x = 0.0005; gm.add(win);
  const gT = lab.tag(gm, 'Гейгер санағышы', new THREE.Vector3(0.03, 0.03, 0));
  const spotG = new THREE.CircleGeometry(0.0022, 10), spots = new THREE.InstancedMesh(spotG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }), 400); spots.frustumCulled = false; lab.add(spots);
  const SP = []; let sph = 0;
  // бөлшектер
  const NP = 240, pm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0024, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), NP); pm.frustumCulled = false; lab.add(pm);
  const PT = Array.from({ length: NP }, () => ({ on: false, k: 'a', p: new THREE.Vector3(), d: new THREE.Vector3(), R: Infinity, E: 0 }));
  // сәуле жолдары (ізі): әр түрге бірнеше сипаттамалы траектория
  const trail = (col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 200), 3)); g.setDrawRange(0, 0); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.9 })); l.frustumCulled = false; lab.add(l); return l; };
  const trails = [['a', 4.78], ['g', 0], ['b', 0.3], ['b', 1], ['b', 2.5]].map(([k, E]) => ({ k, E, l: trail(KIND[k][1]) }));
  const Y = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3(), dm = new THREE.Object3D(), col = new THREE.Color();
  function advance(q, ds) { // бір қадам: өріс аймағында бағыт Лоренц күшімен бұрылады
    const inF = q.p.x > XF0 && q.p.x < XF1 && P.B > 0 && q.k !== 'g';
    if (inF) { const sg = q.k === 'a' ? 1 : -1; tmp.crossVectors(q.d, Y).multiplyScalar((sg * ds) / q.R); q.d.add(tmp).normalize(); }
    q.p.addScaledVector(q.d, ds);
  }
  function absorbP(k) { return ABS[P.abs][k === 'a' ? 1 : k === 'b' ? 2 : 3]; }
  function buildTrails() {
    trails.forEach((t) => {
      const show = P[t.k] && !(absorbP(t.k) >= 1), arr = t.l.geometry.attributes.position.array; t.l.visible = show; if (!show) return;
      const q = { k: t.k, p: new THREE.Vector3(XS + 0.037, BY, 0), d: new THREE.Vector3(1, 0, 0), R: t.k === 'g' || P.B === 0 ? Infinity : gyroRadius(t.k, t.E, P.B) };
      let n = 0; for (; n < 200; n++) { arr.set([q.p.x, q.p.y, q.p.z], 3 * n); if (q.p.x >= XSC || Math.abs(q.p.z) > ZW || q.p.x < XS) break; advance(q, 0.004); }
      t.l.geometry.setDrawRange(0, n + 1); t.l.geometry.attributes.position.needsUpdate = true;
    });
  }
  function reset() {
    S.hits = []; for (const k in S.hist) S.hist[k].fill(0); SP.length = 0;
    const has = P.abs !== 'none'; absMesh.visible = has; absT.hidden = !has;
    if (has) { absMesh.material = absM[P.abs]; absMesh.scale.x = { paper: 0.0015, al: 0.003, pb: 0.02 }[P.abs]; absMesh.position.set(XABS, BY, 0); absT.set(ABS[P.abs][0]); }
    bArr.forEach((a) => (a.group.visible = P.B > 0)); poleN.visible = poleS.visible = sEdge.visible = true;
    bT.set(P.B > 0 ? `B = ${fmt(P.B, 2)} Тл ↑` : 'B = 0');
    gm.position.set(XSC - 0.001, BY, P.zc / 100); buildTrails(); drawHist();
  }
  function drawHist() { ['a', 'b', 'g'].forEach((k, i) => ch.set(i, S.hist[k].map((v, j) => [-8 + (j + 0.5) * 0.2, v]))); }
  let acc = 0, hAcc = 0;
  lab.onStep((dt) => {
    S.t += dt; acc += dt;
    while (acc > 0.02) { acc -= 0.02; ['a', 'b', 'g'].forEach((k) => {
      if (!P[k] || Math.random() > 0.35) return; const q = PT.find((x) => !x.on); if (!q) return;
      const E = k === 'a' ? 4.78 : k === 'b' ? 0.2 + Math.random() * 2.6 : 1; // β-спектрі шартты түрде бірқалыпты 0,2–2,8 МэВ
      Object.assign(q, { on: true, k, E, R: k === 'g' || P.B === 0 ? Infinity : gyroRadius(k, E, P.B), passed: false });
      q.p.set(XS + 0.037, BY, 0); q.d.set(1, (Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.06).normalize();
    }); }
    PT.forEach((q, i) => {
      if (q.on) {
        const x0 = q.p.x; advance(q, KIND[q.k][2] * dt);
        if (!q.passed && x0 < XABS && q.p.x >= XABS) { q.passed = true; if (Math.random() < absorbP(q.k)) q.on = false; }
        if (q.on && q.p.x >= XSC) { q.on = false; if (Math.abs(q.p.z) < 0.08 && Math.abs(q.p.y - BY) < 0.05) { S.hits.push({ t: S.t, k: q.k, z: q.p.z }); const b = Math.floor((-q.p.z * 100 + 8) / 0.2); if (b >= 0 && b < 80) S.hist[q.k][b]++; SP[sph] = { y: q.p.y, z: q.p.z, k: q.k, t: S.t }; sph = (sph + 1) % 400; } }
        if (q.on && (Math.abs(q.p.z) > ZW || q.p.x < XS - 0.05 || Math.abs(q.p.y - BY) > 0.07)) q.on = false;
      }
      dm.position.copy(q.p); dm.scale.setScalar(q.on ? (q.k === 'a' ? 1.3 : 0.8) : 1e-5); dm.updateMatrix(); pm.setMatrixAt(i, dm.matrix); pm.setColorAt(i, col.set(KIND[q.k][1]));
    });
    pm.instanceMatrix.needsUpdate = true; if (pm.instanceColor) pm.instanceColor.needsUpdate = true;
    for (let i = 0; i < 400; i++) { const s = SP[i]; if (s && S.t - s.t < 3) { dm.position.set(XSC - 0.001, s.y, s.z); dm.rotation.set(0, -Math.PI / 2, 0); dm.scale.setScalar(1.2 - (S.t - s.t) * 0.3); spots.setColorAt(i, col.set(KIND[s.k][1])); } else dm.scale.setScalar(1e-5); dm.updateMatrix(); spots.setMatrixAt(i, dm.matrix); }
    dm.rotation.set(0, 0, 0); spots.instanceMatrix.needsUpdate = true; if (spots.instanceColor) spots.instanceColor.needsUpdate = true;
    S.hits = S.hits.filter((h) => S.t - h.t < 2);
    hAcc += dt; if (hAcc > 0.5) { hAcc = 0; drawHist(); }
    const r = rate(); win.material.emissive = win.material.emissive || new THREE.Color(); gT.set(`Гейгер санағышы: ${fmt(r, 1)} имп/с`);
  });
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0.08, BY, 0), r: 0.6, th: 0, ph: 0.05 });
  reset(); lab.play();
}
