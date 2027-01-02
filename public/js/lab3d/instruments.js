// Зертхана құралдарының 3D модельдері (нақты өлшемдерімен, метрмен): штатив, серіппе, жүктер, динамометр,
// амперметр/вольтметр, ток көзі, реостат, резистор, шам, сымдар, мензурка, сұйық, секундомер, сызғыш, транспортир, шар.
import * as THREE from '/vendor/three/three.module.js';
import * as MAT from './materials.js';
import { fmt, TABLE_Y } from './engine.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const FONT = '"IBM Plex Sans", system-ui, sans-serif', MONO = '"IBM Plex Mono", monospace';

// Айналу денесі (шыны ыдыс, шар ілмегі т.б.): профиль [r, y] нүктелері.
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

// ---------- штатив ----------
// Табаны (шойын, 0,25 × 0,15 м), діңгегі (болат, Ø12 мм), муфта мен қысқыш (лапка). Муфтаның биіктігін өзгертуге болады.
export function stand({ height = 0.7, armLen = 0.22 } = {}) {
  const g = new THREE.Group(); g.name = 'stand';
  const iron = MAT.painted(0x3a4249, 0.6), steel = MAT.metal('steel'), chrome = MAT.metal('chrome');
  const base = mesh(new THREE.BoxGeometry(0.25, 0.022, 0.15), iron, 0, 0.011, 0);
  const bevel = mesh(new THREE.BoxGeometry(0.24, 0.006, 0.14), iron, 0, 0.025, 0);
  g.add(base, bevel);
  for (const [x, z] of [[-0.11, -0.065], [0.11, -0.065], [-0.11, 0.065], [0.11, 0.065]]) g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.004, 16), MAT.rubber(), x, 0.002, z));
  const rodX = -0.08;
  const boss = mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.03, 24), iron, rodX, 0.04, 0);
  const rod = mesh(new THREE.CylinderGeometry(0.006, 0.006, height, 24), chrome, rodX, height / 2 + 0.02, 0);
  const cap = mesh(new THREE.SphereGeometry(0.0062, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), chrome, rodX, height + 0.02, 0);
  g.add(boss, rod, cap);
  // муфта + лапка
  const clamp = new THREE.Group(); clamp.name = 'clamp';
  const muff = mesh(new THREE.BoxGeometry(0.03, 0.035, 0.03), MAT.metal('aluminum'), 0, 0, 0);
  const screw = mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.03, 12), steel, -0.028, 0, 0); screw.rotation.z = Math.PI / 2;
  const knob = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 20), MAT.plastic(0x222222), -0.046, 0, 0); knob.rotation.z = Math.PI / 2;
  const arm = mesh(new THREE.CylinderGeometry(0.005, 0.005, armLen, 20), steel, armLen / 2 + 0.01, 0, 0); arm.rotation.z = Math.PI / 2;
  const tip = mesh(new THREE.BoxGeometry(0.018, 0.012, 0.022), MAT.metal('aluminum'), armLen + 0.01, 0, 0);
  clamp.add(muff, screw, knob, arm, tip);
  clamp.position.set(rodX, height - 0.05, 0);
  g.add(clamp);
  // лапканың ұшындағы ілгек нүктесі (дүниелік координатада алу үшін)
  const hook = new THREE.Object3D(); hook.position.set(armLen + 0.01, -0.006, 0); clamp.add(hook);
  return { group: g, clamp, hook, rodX, height, armLen, setClamp(y) { clamp.position.y = Math.min(height, Math.max(0.12, y)); } };
}

// ---------- бұрандалы серіппе ----------
// Геометрия бір рет құрылып, ұзындық өзгергенде төбелері орнында қайта есептеледі (сымның жуандығы сақталады —
// масштабтау кезіндегідей сопақшаланбайды). Ось — төмен (−y) бағытта.
export function helix({ R = 0.009, wire = 0.0009, turns = 30, L = 0.06, seg = 14, rad = 7, material } = {}) {
  const N = Math.round(turns * seg) + 1, geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * rad * 3), nor = new Float32Array(N * rad * 3), idx = [];
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < rad; j++) { const a = i * rad + j, b = i * rad + ((j + 1) % rad), c = a + rad, d = b + rad; idx.push(a, c, b, b, c, d); }
  geo.setIndex(idx); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const m = new THREE.Mesh(geo, material || MAT.metal('steel'));
  const T = V(0, 0, 0), Nn = V(0, 0, 0), B = V(0, 0, 0), P = V(0, 0, 0), dir = V(0, 0, 0);
  function set(len) {
    const pitch = Math.max(len / turns, wire * 2.05); // витоктар бір-біріне тиіп тұрса, одан әрі қысылмайды
    const total = pitch * turns;
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), a = u * turns * Math.PI * 2;
      P.set(R * Math.cos(a), -u * total, R * Math.sin(a));
      T.set(-R * Math.sin(a) * turns * Math.PI * 2, -total, R * Math.cos(a) * turns * Math.PI * 2).normalize();
      Nn.set(-Math.cos(a), 0, -Math.sin(a)); B.crossVectors(T, Nn).normalize(); Nn.crossVectors(B, T).normalize();
      for (let j = 0; j < rad; j++) {
        const b = (j / rad) * Math.PI * 2, c = Math.cos(b), s = Math.sin(b), k = (i * rad + j) * 3;
        dir.set(Nn.x * c + B.x * s, Nn.y * c + B.y * s, Nn.z * c + B.z * s);
        pos[k] = P.x + dir.x * wire; pos[k + 1] = P.y + dir.y * wire; pos[k + 2] = P.z + dir.z * wire;
        nor[k] = dir.x; nor[k + 1] = dir.y; nor[k + 2] = dir.z;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
    geo.computeBoundingSphere();
    return total;
  }
  set(L);
  return { mesh: m, set, R, wire };
}

// ---------- ілмекті жүк (латунь, ρ ≈ 8500 кг/м³) ----------
export function hookMass(mass = 0.1, r = 0.0125) {
  const g = new THREE.Group(); g.name = 'mass';
  const vol = mass / 8500, h = vol / (Math.PI * r * r);
  const brass = MAT.metal('brass');
  const body = mesh(new THREE.CylinderGeometry(r, r, h, 40), brass, 0, -h / 2 - 0.012, 0);
  const chamfer = mesh(new THREE.TorusGeometry(r - 0.0006, 0.0006, 6, 40), brass, 0, -0.012, 0); chamfer.rotation.x = Math.PI / 2;
  const stem = mesh(new THREE.CylinderGeometry(0.0014, 0.0014, 0.012, 10), brass, 0, -0.006, 0);
  const loop = mesh(new THREE.TorusGeometry(0.004, 0.0011, 8, 20, Math.PI * 1.6), brass, 0, 0.002, 0); loop.rotation.z = -Math.PI * 0.3;
  const label = MAT.drawTexture(128, 64, (c, w, hh) => { c.fillStyle = '#2b2314'; c.font = `700 34px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(Math.round(mass * 1000) + ' г', w / 2, hh / 2); });
  const lab = mesh(new THREE.CylinderGeometry(r + 0.0002, r + 0.0002, Math.min(h * 0.5, 0.012), 40, 1, true, -0.6, 1.2), new THREE.MeshStandardMaterial({ map: label.tex, transparent: true, roughness: 0.6, metalness: 0.5 }), 0, -h / 2 - 0.012, 0);
  g.add(body, chamfer, stem, loop, lab);
  return { group: g, height: h + 0.012, mass, bottom: -(h + 0.012) };
}

// ---------- динамометр (жазық, 0,17 м, шкаласы Н) ----------
// Серіппе мөлдір терезенің ішінде нақты созылады, көрсеткіш серіппенің төменгі ұшына бекітілген.
export function dynamometer({ max = 5, k = 50, div = 0.1, every = 1 } = {}) {
  const g = new THREE.Group(); g.name = 'dynamometer';
  const travel = max / k; // толық шкаланың ұзындығы, м
  const W = 0.042, top = 0.012, scaleTop = -0.035;
  const H = -scaleTop + travel + 0.03;
  const body = mesh(new THREE.BoxGeometry(W, H, 0.012), MAT.plastic(0xe7e3d6, 0.5), 0, -H / 2, -0.004);
  g.add(body);
  // шкала (сары-ақ пластина, бөліктері — әр 0,1 Н, цифрлар — әр 1 Н)
  const px = 1400, sh = Math.round(px * (travel + 0.02) / 0.17);
  const sc = MAT.drawTexture(256, Math.max(256, sh), (c, w, h) => {
    c.fillStyle = '#f5edc8'; c.fillRect(0, 0, w, h);
    const y0 = (0.01 / (travel + 0.02)) * h, ppm = (h - 2 * y0) / max;
    c.strokeStyle = '#1b1a14'; c.fillStyle = '#1b1a14'; c.textBaseline = 'middle';
    for (let i = 0; i <= Math.round(max / div); i++) {
      const v = i * div, y = y0 + v * ppm, big = Math.abs(v / every - Math.round(v / every)) < 1e-6, half = !big && Math.abs((v * 2) / every - Math.round((v * 2) / every)) < 1e-6;
      c.lineWidth = big ? 4 : 2; c.beginPath(); c.moveTo(w * 0.62, y); c.lineTo(w * (big ? 0.98 : half ? 0.86 : 0.78), y); c.stroke();
      if (big) { c.font = `600 ${Math.round(w * 0.2)}px ${MONO}`; c.textAlign = 'right'; c.fillText(String(Math.round(v)), w * 0.55, y); }
    }
    c.font = `700 ${Math.round(w * 0.16)}px ${FONT}`; c.textAlign = 'left'; c.fillText('Н', w * 0.08, h - y0 * 0.5);
  });
  const sp = mesh(new THREE.PlaneGeometry(W * 0.55, travel + 0.02), new THREE.MeshStandardMaterial({ map: sc.tex, roughness: 0.55 }), -W * 0.16, scaleTop - (travel + 0.02) / 2 + 0.01, 0.0025);
  g.add(sp);
  // серіппе терезесі + серіппе
  const spring = helix({ R: 0.0045, wire: 0.0005, turns: 26, L: 0.03, rad: 6, seg: 12 });
  spring.mesh.position.set(W * 0.22, scaleTop + 0.02, 0.0);
  g.add(spring.mesh);
  const slot = mesh(new THREE.BoxGeometry(0.012, H - 0.02, 0.002), new THREE.MeshStandardMaterial({ color: 0x20252a, roughness: 0.8 }), W * 0.22, -H / 2, 0.0021);
  g.add(slot);
  const cover = mesh(new THREE.BoxGeometry(W * 0.96, H * 0.96, 0.002), MAT.glass('low'), 0, -H / 2, 0.0045); cover.userData.shadow = false;
  g.add(cover);
  // көрсеткіш (қызыл үшбұрыш тіл) және ілмек штангасы
  const pointer = new THREE.Group();
  const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(0.014, 0.0022); tri.lineTo(0.014, -0.0022); tri.closePath();
  const pm = mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.001, bevelEnabled: false }), MAT.plastic(0xc62828, 0.4), -0.004, 0, 0.0025);
  pm.rotation.y = Math.PI; pm.position.x = W * 0.22 - 0.002;
  pointer.add(pm);
  const rod = mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 1, 10), MAT.metal('steel'), W * 0.22, 0, 0);
  pointer.add(rod);
  g.add(pointer);
  const hookG = new THREE.Group();
  const hk = mesh(new THREE.TorusGeometry(0.0045, 0.0011, 8, 24, Math.PI * 1.5), MAT.metal('steel'), 0, -0.004, 0); hk.rotation.z = Math.PI * 0.75;
  hookG.add(hk); g.add(hookG);
  const ring = mesh(new THREE.TorusGeometry(0.007, 0.0014, 10, 28), MAT.metal('steel'), W * 0.22, top, 0); g.add(ring);
  const hook = new THREE.Object3D(); g.add(hook);
  let F = 0;
  // Серіппенің жоғарғы ұшы y = −0,015 м-де бекітулі, бос ұзындығы 0,02 м; көрсеткіш — серіппенің төменгі ұшында,
  // сондықтан F = 0 кезде ол шкаланың нөлінде (scaleTop), F = max кезде — соңғы бөлікте тұрады.
  const rodL = scaleTop + H + 0.012; // көрсеткіштен ілмекке дейінгі штанга (корпустан 12 мм шығып тұрады)
  rod.scale.y = rodL; rod.position.y = -rodL / 2;
  function set(force) {
    F = Math.max(0, force);
    const ext = Math.min(travel + 0.004, F / k); // шектегіштен әрі созылмайды
    spring.set(0.02 + ext);
    pointer.position.y = scaleTop - ext;
    hookG.position.set(W * 0.22, scaleTop - ext - rodL, 0);
    hook.position.set(W * 0.22, scaleTop - ext - rodL - 0.008, 0);
    return ext;
  }
  set(0);
  return { group: g, set, hook, ring, get F() { return F; }, travel, max, k, width: W, height: H, hook0: scaleTop - rodL - 0.008, hookX: W * 0.22 };
}

// ---------- аналогтық амперметр / вольтметр ----------
// min < 0 — нөлі ортадағы аспап (гальванометр, бағыты өзгеретін ток үшін)
export function meter({ kind = 'A', max = 2, min = 0, minor = 0.05, labels = 0.5, unitLabel } = {}) {
  const g = new THREE.Group(); g.name = kind === 'A' ? 'ammeter' : 'voltmeter';
  const Wd = 0.13, Hd = 0.11, D = 0.06;
  const body = mesh(new THREE.BoxGeometry(Wd, Hd, D), MAT.plastic(0x2c3136, 0.5), 0, Hd / 2, 0);
  const bezel = mesh(new THREE.BoxGeometry(Wd * 0.92, Hd * 0.72, 0.004), MAT.plastic(0x15181b, 0.35), 0, Hd * 0.6, D / 2 + 0.001);
  g.add(body, bezel);
  const ang = 0.95; // ±54°
  const dial = MAT.drawTexture(1024, 800, (c, w, h) => {
    c.fillStyle = '#f7f4ea'; c.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h * 0.92, R = h * 0.72;
    c.strokeStyle = '#1b1a14'; c.fillStyle = '#1b1a14';
    c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, R, -Math.PI / 2 - ang, -Math.PI / 2 + ang); c.stroke();
    // айна жолағы (параллакс қатесін болдырмау үшін)
    c.strokeStyle = '#9aa3ab'; c.lineWidth = 14; c.beginPath(); c.arc(cx, cy, R - 40, -Math.PI / 2 - ang, -Math.PI / 2 + ang); c.stroke();
    c.strokeStyle = '#1b1a14';
    const n = Math.round((max - min) / minor);
    for (let i = 0; i <= n; i++) {
      const v = min + i * minor, a = -Math.PI / 2 - ang + (2 * ang * (v - min)) / (max - min);
      const big = Math.abs(v / labels - Math.round(v / labels)) < 1e-6, mid = !big && Math.abs((v * 2) / labels - Math.round((v * 2) / labels)) < 1e-6;
      const L = big ? 46 : mid ? 32 : 20; c.lineWidth = big ? 5 : 3;
      c.beginPath(); c.moveTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); c.lineTo(cx + (R + L) * Math.cos(a), cy + (R + L) * Math.sin(a)); c.stroke();
      if (big) { c.font = `600 50px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(fmt(v, labels < 1 ? 1 : 0).replace(',0', ''), cx + (R + 86) * Math.cos(a), cy + (R + 86) * Math.sin(a)); }
    }
    c.font = `700 120px ${FONT}`; c.textAlign = 'center'; c.fillText(unitLabel || kind, cx, cy - R * 0.42);
    c.font = `500 30px ${FONT}`; c.fillStyle = '#4a4a40'; c.fillText('⊓  1,5', cx + R * 0.62, cy - 20); c.fillText('Ғылым Ордасы', cx - R * 0.55, cy - 20);
  });
  const dp = mesh(new THREE.PlaneGeometry(Wd * 0.88, Hd * 0.68), new THREE.MeshStandardMaterial({ map: dial.tex, roughness: 0.6 }), 0, Hd * 0.6, D / 2 + 0.0032);
  g.add(dp);
  // тіл: айналу осі шкаланың төменгі ортасында
  const pivot = new THREE.Group(); pivot.position.set(0, Hd * 0.6 - Hd * 0.34 + 0.0055, D / 2 + 0.0045);
  const needleLen = Hd * 0.68 * 0.8;
  const nm = mesh(new THREE.BoxGeometry(0.0008, needleLen, 0.0006), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 }), 0, needleLen / 2, 0);
  const hub = mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.003, 20), MAT.plastic(0x111111), 0, 0, 0); hub.rotation.x = Math.PI / 2;
  pivot.add(nm, hub); g.add(pivot);
  const glass = mesh(new THREE.PlaneGeometry(Wd * 0.9, Hd * 0.7), MAT.glass('low'), 0, Hd * 0.6, D / 2 + 0.007); glass.userData.shadow = false; g.add(glass);
  // түзеткіш бұранда және клеммалар (қызыл «+», қара «−»)
  const zero = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.003, 20), MAT.plastic(0x111111), 0, Hd * 0.16, D / 2 + 0.002); zero.rotation.x = Math.PI / 2; g.add(zero);
  const terms = [];
  for (const [x, col] of [[-0.035, 0x1a1a1a], [0.035, 0xb71c1c]]) {
    const t = new THREE.Group();
    t.add(mesh(new THREE.CylinderGeometry(0.0055, 0.006, 0.014, 20), MAT.plastic(col, 0.35), 0, 0.007, 0));
    t.add(mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.008, 12), MAT.metal('brass'), 0, 0.018, 0));
    t.position.set(x, Hd, 0.008); g.add(t); terms.push(t);
  }
  const dyn = { th: -min / (max - min), om: 0 };
  return {
    group: g, terms, max,
    // тілдің динамикасы: өшетін тербеліс (ζ ≈ 0,65), шкаладан асса — тірекке соғылады
    update(value, dt) {
      const target = Math.max(-0.03, Math.min(1.04, (value - min) / (max - min)));
      const n = Math.max(1, Math.ceil(dt / 0.002)), h = dt / n, w0 = 13, z = 0.62;
      for (let i = 0; i < n; i++) { dyn.om += (w0 * w0 * (target - dyn.th) - 2 * z * w0 * dyn.om) * h; dyn.th += dyn.om * h; if (dyn.th > 1.05) { dyn.th = 1.05; dyn.om = -0.3 * dyn.om; } if (dyn.th < -0.04) { dyn.th = -0.04; dyn.om = -0.3 * dyn.om; } }
      pivot.rotation.z = ang - 2 * ang * dyn.th;
    },
    get reading() { return min + dyn.th * (max - min); },
  };
}

// ---------- ток көзі (зертханалық түзеткіш, 0–12 В) ----------
export function powerSupply() {
  const g = new THREE.Group(); g.name = 'supply';
  const W = 0.2, H = 0.1, D = 0.16;
  g.add(mesh(new THREE.BoxGeometry(W, H, D), MAT.painted(0xd9d6cc, 0.5), 0, H / 2, 0));
  const face = mesh(new THREE.BoxGeometry(W * 0.96, H * 0.9, 0.003), MAT.plastic(0x2a3036, 0.45), 0, H / 2, D / 2 + 0.0015); g.add(face);
  const disp = MAT.drawTexture(256, 96, (c, w, h, v = 0) => {
    c.fillStyle = '#0c1410'; c.fillRect(0, 0, w, h);
    c.font = `700 64px ${MONO}`; c.fillStyle = '#ff5a3a'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.shadowColor = '#ff3b1f'; c.shadowBlur = 12;
    c.fillText(v.toFixed(1).padStart(4, ' '), w - 50, h / 2 + 2); c.shadowBlur = 0; c.font = `700 40px ${FONT}`; c.fillText('В', w - 10, h / 2 + 4);
  });
  const dm = mesh(new THREE.PlaneGeometry(0.07, 0.026), new THREE.MeshBasicMaterial({ map: disp.tex }), -0.05, H * 0.66, D / 2 + 0.0035); dm.userData.shadow = false; g.add(dm);
  const knob = new THREE.Group();
  const kb = mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.018, 32), MAT.plastic(0x15181b, 0.5), 0, 0, 0); kb.rotation.x = Math.PI / 2;
  const mark = mesh(new THREE.BoxGeometry(0.002, 0.01, 0.001), MAT.plastic(0xffffff), 0, 0.008, 0.0095);
  knob.add(kb, mark); knob.position.set(0.05, H * 0.62, D / 2 + 0.012); g.add(knob);
  const lbl = MAT.drawTexture(512, 128, (c, w, h) => { c.fillStyle = '#e8ecef'; c.font = `600 36px ${FONT}`; c.textAlign = 'center'; c.fillText('ТОК КӨЗІ', w * 0.3, 50); c.fillText('0…12 В', w * 0.72, 50); c.font = `500 30px ${FONT}`; c.fillText('–          +', w * 0.5, 112); });
  const lm = mesh(new THREE.PlaneGeometry(0.18, 0.045), new THREE.MeshBasicMaterial({ map: lbl.tex, transparent: true }), 0, H * 0.28, D / 2 + 0.0032); lm.userData.shadow = false; g.add(lm);
  const terms = [];
  for (const [x, col] of [[-0.04, 0x1a1a1a], [0.04, 0xb71c1c]]) {
    const t = new THREE.Group();
    const bp = mesh(new THREE.CylinderGeometry(0.006, 0.0065, 0.016, 20), MAT.plastic(col, 0.35), 0, 0, 0.008); bp.rotation.x = Math.PI / 2; t.add(bp);
    t.position.set(x, H * 0.18, D / 2); g.add(t); terms.push(t);
  }
  g.add(mesh(new THREE.BoxGeometry(0.012, 0.008, 0.004), MAT.plastic(0x1a1a1a), -0.085, H * 0.86, D / 2 + 0.003));
  const led = mesh(new THREE.SphereGeometry(0.0025, 12, 8), new THREE.MeshStandardMaterial({ color: 0x27d34a, emissive: 0x27d34a, emissiveIntensity: 2 }), -0.085, H * 0.7, D / 2 + 0.003); g.add(led);
  return { group: g, knob, terms, setU(U) { disp.redraw(U); knob.rotation.z = -(U / 12) * Math.PI * 1.5 + Math.PI * 0.75; } };
}

// ---------- реостат (сырғытпалы, керамикалық түтік + никелин орамы) ----------
export function rheostat({ Rmax = 20 } = {}) {
  const g = new THREE.Group(); g.name = 'rheostat';
  const L = 0.2, r = 0.018, y = 0.05;
  const iron = MAT.painted(0x47515a, 0.55);
  for (const x of [-L / 2 - 0.01, L / 2 + 0.01]) g.add(mesh(new THREE.BoxGeometry(0.012, y + 0.03, 0.05), iron, x, (y + 0.03) / 2, 0));
  const tube = mesh(new THREE.CylinderGeometry(r, r, L, 40), new THREE.MeshStandardMaterial({ color: 0xe6dccb, roughness: 0.8 }), 0, y, 0); tube.rotation.z = Math.PI / 2; g.add(tube);
  // орам — бұрандалы сым
  const coil = helix({ R: r + 0.0005, wire: 0.0005, turns: 110, L, seg: 10, rad: 5, material: MAT.metal('copper') });
  coil.mesh.rotation.z = Math.PI / 2; coil.mesh.position.set(-L / 2, y, 0); g.add(coil.mesh);
  const rail = mesh(new THREE.BoxGeometry(L + 0.03, 0.006, 0.006), MAT.metal('steel'), 0, y + r + 0.016, 0); g.add(rail);
  const slider = new THREE.Group();
  slider.add(mesh(new THREE.BoxGeometry(0.022, 0.016, 0.018), MAT.plastic(0x1f2327, 0.45), 0, y + r + 0.016, 0));
  slider.add(mesh(new THREE.BoxGeometry(0.004, 0.018, 0.004), MAT.metal('brass'), 0, y + r + 0.002, 0));
  g.add(slider);
  const terms = [];
  for (const x of [-L / 2 - 0.01, L / 2 + 0.018]) { const t = new THREE.Group(); t.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 12), MAT.metal('brass'), 0, 0.006, 0)); t.position.set(x, x > 0 ? y + r + 0.02 : y + 0.03, 0.02); g.add(t); terms.push(t); }
  let u = 0.5;
  return {
    group: g, slider, terms, L, Rmax,
    set(frac) { u = Math.min(1, Math.max(0, frac)); slider.position.x = -L / 2 + u * L; return u * Rmax; },
    get R() { return u * Rmax; }, get u() { return u; },
  };
}

// ---------- резистор (тақташадағы сымды резистор) және қыздыру шамы ----------
export function resistorBoard(R = 10) {
  const g = new THREE.Group(); g.name = 'resistor';
  g.add(mesh(new THREE.BoxGeometry(0.12, 0.012, 0.07), MAT.wood({ tone: [180, 140, 96] }), 0, 0.006, 0));
  const body = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 24), new THREE.MeshStandardMaterial({ color: 0x3f6fa8, roughness: 0.5 }), 0, 0.03, 0); body.rotation.z = Math.PI / 2; g.add(body);
  const bands = [[0.01, 0x8b4513], [0.004, 0x111111], [-0.002, 0x111111], [-0.016, 0xd4af37]];
  for (const [x, c] of bands) { const b = mesh(new THREE.CylinderGeometry(0.0082, 0.0082, 0.003, 24), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }), x, 0.03, 0); b.rotation.z = Math.PI / 2; g.add(b); }
  const lead = MAT.metal('steel');
  for (const s of [-1, 1]) { const l = mesh(new THREE.CylinderGeometry(0.0006, 0.0006, 0.02, 8), lead, s * 0.035, 0.03, 0); l.rotation.z = Math.PI / 2; g.add(l); }
  const lbl = MAT.drawTexture(256, 64, (c, w, h, r = R) => { c.fillStyle = '#2a2015'; c.font = `700 40px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(r >= 1000 ? `${+(r / 1000).toFixed(1)} кОм` : Math.round(r) + ' Ом', w / 2, h / 2); });
  const lm = mesh(new THREE.PlaneGeometry(0.05, 0.0125), new THREE.MeshBasicMaterial({ map: lbl.tex, transparent: true }), 0, 0.0122, 0.024); lm.rotation.x = -Math.PI / 2; lm.userData.shadow = false; g.add(lm);
  const terms = [];
  for (const s of [-1, 1]) { const t = new THREE.Group(); t.add(mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.014, 16), MAT.metal('brass'), 0, 0.019, 0)); t.position.set(s * 0.05, 0, 0); g.add(t); terms.push(t); }
  return { group: g, terms, setR(r) { lbl.redraw(r); } };
}
export function lamp() {
  const g = new THREE.Group(); g.name = 'lamp';
  g.add(mesh(new THREE.BoxGeometry(0.08, 0.012, 0.07), MAT.wood({ tone: [180, 140, 96] }), 0, 0.006, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.022, 24), MAT.plastic(0x1f1f1f), 0, 0.023, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, 24), MAT.metal('zinc'), 0, 0.04, 0));
  const bulb = mesh(lathe([[0.001, 0.046], [0.0085, 0.046], [0.009, 0.05], [0.014, 0.062], [0.0145, 0.07], [0.012, 0.078], [0.006, 0.083], [0.001, 0.0845]], 40), MAT.glass('high', { thickness: 0.0008 }), 0, 0, 0);
  bulb.userData.shadow = false; g.add(bulb);
  const filMat = new THREE.MeshStandardMaterial({ color: 0x55504a, emissive: 0xffa040, emissiveIntensity: 0, roughness: 0.6 });
  const fil = mesh(new THREE.TorusGeometry(0.004, 0.0004, 6, 24, Math.PI), filMat, 0, 0.066, 0); g.add(fil);
  for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.0003, 0.0003, 0.02, 6), MAT.metal('steel'), s * 0.004, 0.056, 0));
  const light = new THREE.PointLight(0xffb45e, 0, 1.2, 2); light.position.set(0, 0.066, 0); g.add(light);
  const terms = [];
  for (const s of [-1, 1]) { const t = new THREE.Group(); t.add(mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.014, 16), MAT.metal('brass'), 0, 0.019, 0)); t.position.set(s * 0.03, 0, 0.022); g.add(t); terms.push(t); }
  return { group: g, terms, glow(P) { const k = Math.min(1.5, P / 3); filMat.emissiveIntensity = 12 * k * k; light.intensity = 0.6 * k * k; } };
}

// ---------- иілгіш сым (резеңке оқшаулағыш, ұштарында штекерлер) ----------
// Сымның пішіні — екі ұшы арасындағы салбыраған қисық (ұзындығы тұрақты, ауырлықтан иіледі),
// ұштары клеммадан жоғары қарай шығып, кейін төмен түседі — нақты сым сияқты.
export function wire({ color = 0xb71c1c, slack = 1.25, radius = 0.0018 } = {}) {
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.5 });
  const m = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  const plugM = MAT.plastic(color, 0.35);
  const plugs = [0, 1].map(() => { const p = new THREE.Group(); p.add(mesh(new THREE.CylinderGeometry(0.0035, 0.004, 0.02, 16), plugM, 0, 0.01, 0)); p.add(mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.01, 8), MAT.metal('brass'), 0, -0.004, 0)); return p; });
  const g = new THREE.Group(); g.add(m, ...plugs);
  let key = '';
  function set(a, b, floorY) {
    const k = a.toArray().map((x) => x.toFixed(4)).join() + b.toArray().map((x) => x.toFixed(4)).join();
    if (k === key) return; key = k;
    plugs[0].position.copy(a); plugs[1].position.copy(b);
    const a1 = a.clone().add(V(0, 0.03, 0)), b1 = b.clone().add(V(0, 0.03, 0));
    const span = a1.distanceTo(b1), sag = Math.max(0.03, Math.sqrt(Math.max(0, (slack * span) ** 2 - span * span)) / 2);
    const mid = a1.clone().lerp(b1, 0.5); let low = mid.y - sag;
    if (floorY !== undefined) low = Math.max(low, floorY + radius);
    const pts = [a.clone().add(V(0, 0.02, 0)), a1];
    for (let i = 1; i < 8; i++) { const t = i / 8, p = a1.clone().lerp(b1, t); const s = 4 * t * (1 - t); p.y = p.y * (1 - s) + Math.min(p.y, low) * s; pts.push(p); }
    pts.push(b1, b.clone().add(V(0, 0.02, 0)));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(curve, 64, radius, 8, false);
  }
  return { group: g, set };
}

// ---------- мензурка / шыны ыдыс (бөліктері бар) және ішіндегі сұйық ----------
export function beaker(q, { r = 0.04, h = 0.16, wall = 0.0022, vmax = 700, step = 10, label = 'мл', big = 100, midStep = 50 } = {}) {
  const g = new THREE.Group(); g.name = 'beaker';
  const prof = [[0.0001, 0], [r, 0], [r, h], [r + 0.003, h + 0.002], [r - wall + 0.002, h + 0.003], [r - wall, h], [r - wall, wall], [0.0001, wall]];
  const gl = mesh(lathe(prof, 64), MAT.glass(q, { thickness: 0.002 })); gl.userData.shadow = false; g.add(gl);
  const ri = r - wall, A = Math.PI * ri * ri, ml = 1e-6; // 1 мл = 10⁻⁶ м³
  const top = (vmax * ml) / A + wall;
  const grad = MAT.drawTexture(512, 1024, (c, w, hh) => {
    c.clearRect(0, 0, w, hh); c.fillStyle = 'rgba(245,250,255,0.95)'; c.strokeStyle = 'rgba(245,250,255,0.95)';
    const Y = (v) => hh - ((v * ml) / A / (h - wall)) * hh;
    for (let v = step; v <= vmax + 1e-9; v += step) {
      const isBig = v % big === 0, mid = v % midStep === 0; c.lineWidth = isBig ? 5 : 3;
      c.beginPath(); c.moveTo(w * 0.3, Y(v)); c.lineTo(w * (isBig ? 0.72 : mid ? 0.6 : 0.5), Y(v)); c.stroke();
      if (isBig) { c.font = `600 44px ${MONO}`; c.textBaseline = 'middle'; c.fillText(String(v), w * 0.75, Y(v)); }
    }
    c.font = `700 40px ${FONT}`; c.fillText(label, w * 0.32, 40);
  });
  const gm = mesh(new THREE.CylinderGeometry(r + 0.0004, r + 0.0004, h - wall, 64, 1, true, -0.7, 1.4), new THREE.MeshBasicMaterial({ map: grad.tex, transparent: true, depthWrite: false }), 0, wall + (h - wall) / 2, 0);
  gm.userData.shadow = false; gm.renderOrder = 3; g.add(gm);
  // сұйық: бүйір бетімен цилиндр + мениск сақинасы
  let liqMat = MAT.liquid(q);
  const liq = mesh(new THREE.CylinderGeometry(ri - 0.0003, ri - 0.0003, 1, 64), liqMat, 0, 0, 0);
  liq.userData.shadow = false; liq.renderOrder = 1; g.add(liq);
  const men = mesh(new THREE.TorusGeometry(ri - 0.0012, 0.0012, 8, 64, Math.PI * 2), liqMat, 0, 0, 0); men.rotation.x = Math.PI / 2; men.userData.shadow = false; g.add(men);
  let H = 0;
  return {
    group: g, r: ri, A, h, wall,
    setLevel(level) { H = Math.max(0.0005, Math.min(h - 0.002, level)); liq.scale.y = H; liq.position.y = wall + H / 2; men.position.y = wall + H - 0.0006; liq.visible = men.visible = level > 0.0004; },
    setLiquid(mat) { liqMat = mat; liq.material = mat; men.material = mat; },
    get level() { return H; }, top,
  };
}

// ---------- батырылатын дене (цилиндр, ілмегі бар) ----------
export function body({ kind = 'aluminum', r = 0.018, h = 0.05, color } = {}) {
  const g = new THREE.Group(); g.name = 'body';
  let m;
  if (kind === 'wood' || kind === 'pine') m = MAT.wood({ tone: [200, 160, 110] });
  else if (kind === 'cork') m = new THREE.MeshStandardMaterial({ color: 0xb88a5a, roughness: 0.95 });
  else if (kind === 'ice') m = new THREE.MeshPhysicalMaterial({ color: 0xeaf6fb, transmission: 0.6, roughness: 0.25, thickness: 0.02, ior: 1.31, transparent: true });
  else if (kind === 'brick') m = new THREE.MeshStandardMaterial({ color: 0xa8523a, roughness: 0.9 });
  else if (kind === 'plastic') m = MAT.plastic(color || 0x2f7dd1, 0.4);
  else m = MAT.metal(kind);
  const b = mesh(new THREE.CylinderGeometry(r, r, h, 48), m, 0, -h / 2 - 0.01, 0);
  const eye = mesh(new THREE.TorusGeometry(0.004, 0.0012, 8, 20), MAT.metal('steel'), 0, -0.004, 0);
  const stem = mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.008, 8), MAT.metal('steel'), 0, -0.008, 0);
  g.add(b, eye, stem);
  return { group: g, r, h, top: -0.01, setMaterial(mm) { b.material = mm; } };
}

// ---------- секундомер (сандық) ----------
export function stopwatch() {
  const g = new THREE.Group(); g.name = 'stopwatch';
  g.add(mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.014, 48), MAT.plastic(0x1f4e79, 0.4), 0, 0.007, 0));
  const disp = MAT.drawTexture(256, 96, (c, w, h, t = 0) => {
    c.fillStyle = '#b8c4a6'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1d2418'; c.font = `700 56px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const m = Math.floor(t / 60), s = t - m * 60; c.fillText(`${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`, w / 2, h / 2 + 2);
  });
  const d = mesh(new THREE.PlaneGeometry(0.04, 0.015), new THREE.MeshStandardMaterial({ map: disp.tex, roughness: 0.3 }), 0, 0.0145, 0.002); d.rotation.x = -Math.PI / 2; g.add(d);
  g.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.008, 16), MAT.metal('chrome'), 0, 0.007, -0.035));
  const btns = [-0.6, 0.6].map((a) => { const b = mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.006, 12), MAT.metal('chrome'), Math.sin(a) * 0.034, 0.007, -Math.cos(a) * 0.034); b.rotation.x = Math.PI / 2; b.rotation.z = a; return b; });
  g.add(...btns);
  let shown = -1;
  return { group: g, set(t) { const v = Math.floor(t * 100) / 100; if (v !== shown) { shown = v; disp.redraw(v); } } };
}

// ---------- сызғыш (ағаш метрлік сызғыш, мм бөліктері) ----------
export function ruler({ length = 0.5, width = 0.03, vertical = true } = {}) {
  const g = new THREE.Group(); g.name = 'ruler';
  const px = 4096, tx = MAT.drawTexture(256, px, (c, w, h) => {
    c.fillStyle = '#f0dea0'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#1c1a12'; c.fillStyle = '#1c1a12'; c.textBaseline = 'middle';
    const mm = h / (length * 1000);
    for (let i = 0; i <= length * 1000; i++) {
      const y = i * mm, big = i % 10 === 0, mid = i % 5 === 0; c.lineWidth = big ? 3 : 1.6;
      c.beginPath(); c.moveTo(0, y); c.lineTo(w * (big ? 0.45 : mid ? 0.32 : 0.2), y); c.stroke();
      if (big && i) { c.font = `600 ${Math.min(40, mm * 7)}px ${MONO}`; c.textAlign = 'left'; c.fillText(String(i / 10), w * 0.5, y); }
    }
    c.font = `700 30px ${FONT}`; c.fillText('см', w * 0.55, h - 30);
  });
  tx.tex.anisotropy = 8;
  const mats = [new THREE.MeshStandardMaterial({ color: 0xd9c27e, roughness: 0.6 })];
  const face = new THREE.MeshStandardMaterial({ map: tx.tex, roughness: 0.55 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(width, length, 0.004), [mats[0], mats[0], mats[0], mats[0], face, mats[0]]);
  box.position.y = -length / 2; // 0 белгісі — жоғарғы ұшында
  g.add(box);
  if (!vertical) g.rotation.z = Math.PI / 2;
  return { group: g, length };
}

// ---------- транспортир (мөлдір пластик, 0°–90° екі жаққа) ----------
export function protractor({ R = 0.07 } = {}) {
  const tx = MAT.drawTexture(1024, 540, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(210,235,245,0.35)'; c.beginPath(); c.arc(w / 2, 20, w / 2 - 4, 0, Math.PI); c.fill();
    c.strokeStyle = '#123'; c.fillStyle = '#123'; const cx = w / 2, cy = 20, Rr = w / 2 - 8;
    for (let d = -90; d <= 90; d++) {
      const a = Math.PI / 2 + (d * Math.PI) / 180, L = d % 10 === 0 ? 50 : d % 5 === 0 ? 34 : 20; c.lineWidth = d % 10 === 0 ? 3 : 1.5;
      c.beginPath(); c.moveTo(cx + Rr * Math.cos(a), cy + Rr * Math.sin(a)); c.lineTo(cx + (Rr - L) * Math.cos(a), cy + (Rr - L) * Math.sin(a)); c.stroke();
      if (d % 10 === 0) { c.font = '600 28px ' + MONO; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(Math.abs(d)), cx + (Rr - 76) * Math.cos(a), cy + (Rr - 76) * Math.sin(a)); }
    }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, R * 1.05), new THREE.MeshBasicMaterial({ map: tx.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.position.y = -R * 1.05 / 2 + R * 0.0; m.userData.shadow = false;
  const g = new THREE.Group(); g.add(m); m.position.y = -(R * 1.05) / 2 + 0.002;
  return { group: g };
}

// ---------- маятник шары + жіп ----------
export function bob({ r = 0.0125, material = 'steel' } = {}) {
  const g = new THREE.Group();
  const s = mesh(new THREE.SphereGeometry(r, 48, 32), MAT.metal(material));
  const eye = mesh(new THREE.TorusGeometry(0.0025, 0.0008, 8, 16), MAT.metal('steel'), 0, r + 0.002, 0);
  g.add(s, eye);
  return { group: g, r, setR(rr) { s.scale.setScalar(rr / r); eye.position.y = rr + 0.002; } };
}
export function string(len = 1) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0005, 0.0005, 1, 6), MAT.thread());
  m.geometry.translate(0, -0.5, 0);
  m.userData.shadow = true;
  return { mesh: m, set(l) { m.scale.y = Math.max(0.001, l); } };
}

// ================= 2-топ: механика және оптика құралдары =================

// ---------- күш векторы (3D бағыттауыш) ----------
// set(бастауы, вектор Н-мен, масштаб м/Н): ұзындығы күшке пропорционал, өте кіші күште жасырылады.
export function arrow({ color = 0xd2382b, radius = 0.0035 } = {}) {
  const g = new THREE.Group(); g.name = 'arrow';
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.4 });
  const shaft = mesh(new THREE.CylinderGeometry(radius, radius, 1, 12), mat);
  const head = mesh(new THREE.ConeGeometry(radius * 2.6, radius * 7, 16), mat);
  shaft.userData.shadow = head.userData.shadow = false;
  g.add(shaft, head);
  const up = V(0, 1, 0), q = new THREE.Quaternion();
  return {
    group: g,
    set(o, vec, scale = 0.02) {
      const L = vec.length() * scale;
      g.visible = L > radius * 4;
      if (!g.visible) return;
      const hl = Math.min(radius * 7, L * 0.5);
      g.position.copy(o);
      q.setFromUnitVectors(up, vec.clone().normalize()); g.quaternion.copy(q);
      shaft.scale.y = L - hl; shaft.position.y = (L - hl) / 2;
      head.scale.setScalar(hl / (radius * 7)); head.position.y = L - hl / 2;
    },
  };
}

// ---------- ағаш білікше (екі ұшында ілмек) ----------
export function block({ w = 0.1, h = 0.04, d = 0.06, tone = [196, 150, 98] } = {}) {
  const g = new THREE.Group(); g.name = 'block';
  g.add(mesh(new THREE.BoxGeometry(w, h, d), MAT.wood({ tone, repeat: [0.5, 0.3] }), 0, h / 2, 0));
  const hooks = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group();
    const loop = mesh(new THREE.TorusGeometry(0.005, 0.0012, 8, 20), MAT.metal('steel'), s * 0.006, 0, 0); loop.rotation.y = Math.PI / 2; loop.rotation.x = Math.PI / 2;
    const screw = mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.008, 8), MAT.metal('steel'), 0, 0, 0); screw.rotation.z = Math.PI / 2;
    e.add(loop, screw); e.position.set(s * (w / 2 + 0.004), h * 0.5, 0); g.add(e); hooks.push(e);
  }
  return { group: g, w, h, d, hooks, tip: (s) => V(s * (w / 2 + 0.012), h * 0.5, 0) };
}

// ---------- латунь жүктер жиынтығы (1 кг, 500 г, 200 г, 100 г) — массаны үстіне қояды ----------
export function weightStack(total) {
  const g = new THREE.Group(); g.name = 'weights';
  const brass = MAT.metal('brass');
  let rest = Math.round(total * 10) / 10, y = 0, x = 0;
  const parts = [];
  for (const m of [1, 0.5, 0.2, 0.1]) while (rest >= m - 1e-9) { parts.push(m); rest = Math.round((rest - m) * 10) / 10; }
  // кезекпен екі бағанға тереміз
  const cols = [[], []];
  parts.forEach((m, i) => cols[i % 2].push(m));
  cols.forEach((col, ci) => {
    y = 0; x = (ci - 0.5) * 0.045 * (cols[1].length ? 1 : 0);
    for (const m of col) {
      const r = m >= 0.5 ? 0.02 : 0.0145, h = m / (8500 * Math.PI * r * r);
      g.add(mesh(new THREE.CylinderGeometry(r, r, h, 32), brass, x, y + h / 2, 0));
      const top = mesh(new THREE.TorusGeometry(r - 0.0006, 0.0006, 6, 32), brass, x, y + h, 0); top.rotation.x = Math.PI / 2; g.add(top);
      y += h;
    }
  });
  return { group: g };
}

// ---------- жазық тақта-бет (ағаш, резеңке, болат, мұз) ----------
export function surfacePlate(kind = 'wood', { L = 1.0, W = 0.14, T = 0.012 } = {}) {
  const g = new THREE.Group(); g.name = 'plate';
  let m;
  if (kind === 'wood') m = MAT.wood({ tone: [205, 165, 112], repeat: [3, 0.5] });
  else if (kind === 'rubber') m = new THREE.MeshStandardMaterial({ color: 0x4a4e53, roughness: 0.97 });
  else if (kind === 'metal') m = MAT.metal('steel');
  else m = new THREE.MeshPhysicalMaterial({ color: 0xdcecf4, roughness: 0.06, transmission: 0.25, thickness: 0.01, ior: 1.31, clearcoat: 1 });
  g.add(mesh(new THREE.BoxGeometry(L, T, W), m, 0, T / 2, 0));
  if (kind !== 'wood') g.add(mesh(new THREE.BoxGeometry(L + 0.01, 0.006, W + 0.01), MAT.wood({ tone: [160, 120, 80] }), 0, -0.003, 0));
  return { group: g, L, W, T: kind === 'wood' ? T : T };
}

// ---------- арбаша (динамикалық тележка) ----------
export function cart() {
  const g = new THREE.Group(); g.name = 'cart';
  const L = 0.17, W = 0.08, H = 0.035, r = 0.013;
  g.add(mesh(new THREE.BoxGeometry(L, H, W), MAT.plastic(0x2e7d46, 0.45), 0, r + H / 2 + 0.004, 0));
  g.add(mesh(new THREE.BoxGeometry(L * 0.9, 0.003, W * 0.8), MAT.metal('aluminum'), 0, r + H + 0.0055, 0));
  const wheels = [];
  for (const x of [-L * 0.32, L * 0.32]) for (const z of [-W / 2 - 0.004, W / 2 + 0.004]) {
    const wh = new THREE.Group();
    const tyre = mesh(new THREE.CylinderGeometry(r, r, 0.008, 28), MAT.rubber(0x141516)); tyre.rotation.x = Math.PI / 2;
    const hub = mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.0085, 20), MAT.metal('aluminum')); hub.rotation.x = Math.PI / 2;
    const spoke = mesh(new THREE.BoxGeometry(r * 1.2, 0.002, 0.0088), MAT.metal('steel'));
    wh.add(tyre, hub, spoke); wh.position.set(x, r, z); g.add(wh); wheels.push(wh);
  }
  const hooks = [];
  for (const s of [-1, 1]) { const e = mesh(new THREE.TorusGeometry(0.005, 0.0012, 8, 20), MAT.metal('steel'), s * (L / 2 + 0.006), r + H / 2 + 0.004, 0); e.rotation.x = Math.PI / 2; g.add(e); hooks.push(e); }
  return { group: g, L, r, topY: r + H + 0.007, hookY: r + H / 2 + 0.004, roll(dx) { for (const w of wheels) w.rotation.z -= dx / r; } };
}

// ---------- лазер сәулесі (жарқырайтын жіңішке цилиндр) ----------
export function beam({ color = 0xff2a1a, radius = 0.0012 } = {}) {
  const core = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
  const halo = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false });
  const g = new THREE.Group(); g.name = 'beam';
  const c = mesh(new THREE.CylinderGeometry(radius, radius, 1, 10, 1, true), core), h = mesh(new THREE.CylinderGeometry(radius * 3.2, radius * 3.2, 1, 12, 1, true), halo);
  c.userData.shadow = h.userData.shadow = false; c.renderOrder = h.renderOrder = 5;
  g.add(c, h);
  const up = V(0, 1, 0);
  return {
    group: g,
    set(a, b, I = 1) {
      const d = b.clone().sub(a), L = d.length();
      g.visible = I > 0.004 && L > 1e-4; if (!g.visible) return;
      g.position.copy(a).addScaledVector(d, 0.5); g.quaternion.setFromUnitVectors(up, d.normalize()); g.scale.set(1, L, 1);
      core.opacity = Math.min(1, 0.15 + 0.85 * I); halo.opacity = 0.28 * I;
    },
  };
}
// лазерлік жарық көзі (шағын корпус, алдыңғы тесігі +x бағытында)
export function laserBox() {
  const g = new THREE.Group(); g.name = 'laser';
  g.add(mesh(new THREE.BoxGeometry(0.06, 0.024, 0.03), MAT.painted(0x263238, 0.5), -0.03, 0, 0));
  const nose = mesh(new THREE.CylinderGeometry(0.006, 0.007, 0.012, 20), MAT.metal('aluminum'), 0.006, 0, 0); nose.rotation.z = Math.PI / 2; g.add(nose);
  const led = mesh(new THREE.SphereGeometry(0.0018, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff3020, emissive: 0xff3020, emissiveIntensity: 3 }), -0.05, 0.0125, 0.008); g.add(led);
  return { group: g };
}

// ---------- оптикалық скамья: миллиметрлік шкаласы бар рельс ----------
export function opticalBench({ L = 1.0 } = {}) {
  const g = new THREE.Group(); g.name = 'bench';
  const alu = MAT.metal('aluminum');
  g.add(mesh(new THREE.BoxGeometry(L, 0.02, 0.05), alu, 0, 0.02, 0));
  for (const x of [-L / 2 + 0.04, L / 2 - 0.04]) g.add(mesh(new THREE.BoxGeometry(0.03, 0.012, 0.14), MAT.painted(0x2f3a44), x, 0.006, 0));
  const sc = MAT.drawTexture(4096, 64, (c, w, h) => {
    c.fillStyle = '#f3f1e9'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1a14';
    const n = Math.round(L * 1000);
    for (let i = 0; i <= n; i++) { const x = (i / n) * w, big = i % 10 === 0, mid = i % 5 === 0; c.fillRect(x - 0.5, 0, 1.2, big ? 28 : mid ? 20 : 12); if (big && i % 50 === 0) { c.font = `600 22px ${MONO}`; c.textAlign = 'center'; c.fillText(String(i / 10), Math.min(w - 20, Math.max(14, x)), 52); } }
  });
  const s = mesh(new THREE.PlaneGeometry(L, 0.016), new THREE.MeshStandardMaterial({ map: sc.tex, roughness: 0.6 }), 0, 0.02, 0.0252); s.userData.shadow = false; g.add(s);
  return { group: g, L, top: 0.03 };
}
// рельстегі жүгіртпе + тірек діңгегі (бөлшектің оптикалық осі биіктігі = axisY)
export function rider(axisY = 0.16) {
  const g = new THREE.Group(); g.name = 'rider';
  g.add(mesh(new THREE.BoxGeometry(0.04, 0.02, 0.06), MAT.painted(0x37474f, 0.5), 0, 0.04, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.005, 0.005, axisY - 0.05, 16), MAT.metal('chrome'), 0, 0.05 + (axisY - 0.05) / 2 - 0.02, 0));
  g.add(mesh(new THREE.BoxGeometry(0.004, 0.004, 0.04), MAT.painted(0xd32f2f), 0.02, 0.03, 0.031));
  return { group: g };
}
// жұқа линза: жинағыш (екі жақты дөңес) не шашыратқыш (екі жақты ойыс). Қисықтық радиусы R = 2(n − 1)|F|, n = 1,5.
export function lensModel(q, { F = 0.06, conv = true, D = 0.04 } = {}) {
  const g = new THREE.Group(); g.name = 'lens';
  const Rc = Math.abs(F), a = Math.min(D / 2, Rc * 0.85);
  const sag = Rc - Math.sqrt(Rc * Rc - a * a), t0 = conv ? 0.0015 : 0.0018;
  const pts = [];
  for (let i = 0; i <= 24; i++) { const r = (a * i) / 24, s = Rc - Math.sqrt(Rc * Rc - r * r); const half = conv ? t0 / 2 + (sag - s) : t0 / 2 + s; pts.push([r, half]); }
  const prof = [...pts.map(([r, y]) => [r, y]), ...pts.slice().reverse().map(([r, y]) => [r, -y])];
  const geo = lathe(prof.map(([r, y]) => [Math.max(1e-4, r), y]), 64); geo.rotateZ(Math.PI / 2);
  const lm = mesh(geo, MAT.glass(q, { thickness: 0.004 })); lm.userData.shadow = false; g.add(lm);
  const rim = mesh(new THREE.TorusGeometry(a + 0.002, 0.0022, 10, 48), MAT.painted(0x263238)); rim.rotation.y = Math.PI / 2; g.add(rim);
  return { group: g, a };
}
// экран (ақ, артқы жақтауы бар), бетіне кескін салынады
export function screen({ w = 0.12, h = 0.1 } = {}) {
  const g = new THREE.Group(); g.name = 'screen';
  g.add(mesh(new THREE.BoxGeometry(0.006, h + 0.01, w + 0.01), MAT.painted(0x2f3a44), 0.004, 0, 0));
  const img = MAT.drawTexture(512, 426, (c, W, H, draw) => { c.fillStyle = '#f4f2ec'; c.fillRect(0, 0, W, H); if (draw) draw(c, W, H); });
  const face = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: img.tex, roughness: 0.9, emissive: 0xffffff, emissiveMap: img.tex, emissiveIntensity: 0.55 }), 0, 0, 0);
  face.rotation.y = -Math.PI / 2; g.add(face);
  return { group: g, img, w, h };
}
// жарық берілген нәрсе: жарық қорабы, алдыңғы бетінде жарқыраған «F» әрпі тәрізді тіке бағыттауыш (кескіннің төңкерілгенін көрсетеді)
export function lightObject() {
  const g = new THREE.Group(); g.name = 'object';
  g.add(mesh(new THREE.BoxGeometry(0.05, 0.08, 0.08), MAT.painted(0x263238, 0.5), -0.025, 0, 0));
  const glowM = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffd27a, emissiveIntensity: 2.2 });
  const shape = new THREE.Group();
  const bar = (w, h, y, z) => { const m = mesh(new THREE.BoxGeometry(0.002, h, w), glowM, 0.001, y, z); m.userData.shadow = false; shape.add(m); };
  g.add(shape);
  const light = new THREE.PointLight(0xffd9a0, 0.25, 0.6, 2); light.position.set(0.03, 0, 0); g.add(light);
  return {
    group: g,
    // h — нәрсе биіктігі (м): тік сызық + жоғарғы және ортаңғы көлденең сызық («F» пішіні)
    setH(h) {
      while (shape.children.length) shape.remove(shape.children[0]);
      const t = Math.max(0.002, h * 0.14);
      bar(t, h, h / 2, 0); bar(h * 0.55, t, h - t / 2, h * 0.275 - t / 2); bar(h * 0.38, t, h * 0.55, h * 0.19 - t / 2);
    },
  };
}

// ---------- сандық мультиметр (сұйық кристалды дисплей, екі клемма: «COM» қара, «+» қызыл) ----------
export function multimeter({ unit = 'В', color = 0xe7b92f } = {}) {
  const g = new THREE.Group(); g.name = 'multimeter';
  g.add(mesh(new THREE.BoxGeometry(0.08, 0.025, 0.14), MAT.plastic(color, 0.5), 0, 0.0125, 0));
  const d = MAT.drawTexture(384, 160, (c, w, h, v = '0.00') => { c.fillStyle = '#c9d4b8'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1f14'; c.font = `700 92px ${MONO}`; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(v, w - 92, h / 2 + 4); c.font = `700 44px ${FONT}`; c.fillText(unit, w - 8, h / 2 + 10); });
  const dm = mesh(new THREE.PlaneGeometry(0.066, 0.028), new THREE.MeshBasicMaterial({ map: d.tex }), 0, 0.0255, -0.035); dm.rotation.x = -Math.PI / 2; dm.userData.shadow = false; g.add(dm);
  const dial = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.006, 32), MAT.plastic(0x1d2226), 0, 0.028, 0.02); g.add(dial);
  const terms = [-0.02, 0.02].map((tx, i) => { const t = new THREE.Group(); t.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.006, 12), MAT.plastic(i ? 0xb71c1c : 0x1d1f22), 0, 0, 0)); t.position.set(tx, 0.027, 0.058); g.add(t); return t; });
  let last = null;
  return { group: g, terms, show(text) { if (text !== last) { last = text; d.redraw(text); } } };
}

// ---------- ғарыш диорамасы: іші қара сфера + жұлдыздар, тұғырда ----------
// Камера қай жақтан қараса да астрономиялық нысан қара аспан аясында көрінеді (сфера тұйық, үстелдің үстінде).
export function spaceDome({ R = 0.4, center = V(0, TABLE_Y + 0.42, -0.1), stars = 300, seed = 4 } = {}) {
  const g = new THREE.Group(); g.name = 'spaceDome';
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), new THREE.MeshBasicMaterial({ color: 0x03050b, side: THREE.BackSide })); dome.position.copy(center); dome.userData.shadow = false; g.add(dome);
  const hS = center.y - R - TABLE_Y;
  if (hS > 0.005) { const st = mesh(new THREE.CylinderGeometry(0.015, 0.03, hS, 16), MAT.metal('chrome'), center.x, TABLE_Y + hS / 2, center.z); g.add(st); }
  let sd = seed; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const bg = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0014, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), stars); bg.frustumCulled = false;
  const dm = new THREE.Object3D(); for (let i = 0; i < stars; i++) { const u = rnd() * 2 - 1, f = rnd() * 6.283, k = Math.sqrt(1 - u * u); dm.position.set(center.x + R * 0.985 * k * Math.cos(f), center.y + R * 0.985 * u, center.z + R * 0.985 * k * Math.sin(f)); dm.scale.setScalar(0.6 + rnd() * 0.9); dm.updateMatrix(); bg.setMatrixAt(i, dm.matrix); }
  g.add(bg);
  return { group: g, dome, center: center.clone(), R };
}

// ---------- шыны термометр (спирт бағанасы, шкала) ----------
// set(T) — бағана биіктігі T-ге сызықты; шкала min…max °C, әр 10 °C белгі.
export function thermometer({ L = 0.2, min = 0, max = 100 } = {}) {
  const g = new THREE.Group(); g.name = 'thermometer';
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.05, transmission: 0.6, thickness: 0.002 });
  g.add(mesh(new THREE.CylinderGeometry(0.0035, 0.0035, L, 14), glass, 0, L / 2 + 0.006, 0));
  const bulb = mesh(new THREE.SphereGeometry(0.0055, 16, 12), new THREE.MeshStandardMaterial({ color: 0xd2382b, roughness: 0.3 }), 0, 0.006, 0); g.add(bulb);
  const colM = new THREE.MeshStandardMaterial({ color: 0xd2382b, roughness: 0.3 }), col = mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 1, 8), colM); g.add(col);
  const sc = MAT.drawTexture(64, 512, (c, w, h) => { c.fillStyle = '#f7f5ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; c.font = '600 20px sans-serif'; for (let T = min; T <= max + 1e-9; T += 2) { const y = h - 8 - ((T - min) / (max - min)) * (h - 16); const big = Math.abs(T % 10) < 1e-9; c.fillRect(0, y - 1, big ? 22 : 12, 2); if (Math.abs(T % 20) < 1e-9) c.fillText(String(T), 26, y + 7); } });
  const plate = mesh(new THREE.PlaneGeometry(0.014, L - 0.01), new THREE.MeshStandardMaterial({ map: sc.tex, roughness: 0.7 }), 0.009, L / 2 + 0.008, 0); g.add(plate);
  const y0 = 0.006 + 0.005 + 0.003, span = L - 0.02;
  return { group: g, set(T) { const f = Math.max(0.01, Math.min(1, (T - min) / (max - min))); col.scale.y = f * span + 0.004; col.position.y = y0 - 0.004 + (f * span + 0.004) / 2; } };
}

// Тұрақты жолақ магнит: N (қызыл) +x жақта, S (көк) −x жақта; әріптер үсті мен бүйірлерінде.
const magLetter = {};
function magTex(L) { return (magLetter[L] ||= MAT.drawTexture(64, 64, (c, w, h) => { c.fillStyle = '#fff'; c.font = '700 48px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(L, w / 2, h / 2 + 3); }).tex); }
export function barMagnet({ L = 0.1, T = 0.016 } = {}) {
  const g = new THREE.Group(); g.name = 'magnet';
  const red = new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.45, metalness: 0.2 }), blue = new THREE.MeshStandardMaterial({ color: 0x1e5fb4, roughness: 0.45, metalness: 0.2 });
  for (const s of [1, -1]) {
    const half = new THREE.Mesh(new THREE.BoxGeometry(L / 2, T, T), s > 0 ? red : blue); half.position.x = (s * L) / 4; half.castShadow = true; g.add(half);
    const m = new THREE.MeshBasicMaterial({ map: magTex(s > 0 ? 'N' : 'S'), transparent: true }), sz = Math.min(T * 0.9, L * 0.2);
    for (const [rx, ry, y, z] of [[-Math.PI / 2, 0, T / 2 + 0.0005, 0], [0, 0, 0, T / 2 + 0.0005], [0, Math.PI, 0, -T / 2 - 0.0005]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), m); p.rotation.set(rx, ry, 0); p.position.set(s * L * 0.36, y, z); g.add(p); }
  }
  return { group: g, L, T };
}

// ---------- жол макеті (үстелдегі түзу жол, белгілері масштабпен) ----------
// redraw(xmin, xmax, unit): жолдың сол ұшы xmin, оң ұшы xmax шамасына сәйкес; белгілер 1–2–5·10ⁿ қадаммен.
export function road({ L = 1.5, W = 0.16 } = {}) {
  const g = new THREE.Group(); g.name = 'road';
  g.add(mesh(new THREE.BoxGeometry(L + 0.12, 0.012, W + 0.14), MAT.painted(0x5f7f4a, 0.9), 0, 0.006, 0));
  const tex = MAT.drawTexture(4096, 256, (c, w, h, xmin = 0, xmax = 100, unit = 'м') => {
    c.fillStyle = '#3b3f44'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(0, 10, w, 6); c.fillRect(0, h - 16, w, 6);
    for (let x = 0; x < w; x += 90) c.fillRect(x, h / 2 - 3, 50, 6);
    const pad = (0.04 / (L + 0.08)) * w, X = (v) => pad + ((v - xmin) / (xmax - xmin)) * (w - 2 * pad);
    let st = Math.pow(10, Math.floor(Math.log10((xmax - xmin) / 4))); if ((xmax - xmin) / st > 12) st *= 5; else if ((xmax - xmin) / st > 6) st *= 2;
    c.font = `700 64px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let v = Math.ceil(xmin / st) * st; v <= xmax + 1e-9; v += st) { const x = X(v); c.fillStyle = Math.abs(v) < 1e-9 ? '#ff6b5a' : '#ffd84a'; c.fillRect(x - 4, 16, 8, 44); c.fillText(fmt(v, st < 1 ? 1 : 0), x, 98); }
    c.fillStyle = '#ffffff'; c.textAlign = 'right'; c.fillText(unit, w - 14, h - 50);
  });
  const top = mesh(new THREE.PlaneGeometry(L + 0.08, W), new THREE.MeshStandardMaterial({ map: tex.tex, roughness: 0.85 }), 0, 0.0125, 0); top.rotation.x = -Math.PI / 2; g.add(top);
  return { group: g, L, W, redraw: (a, b, u) => tex.redraw(a, b, u) };
}
// ---------- ойыншық автокөлік (көрнекілік үшін, масштабсыз) ----------
export function toyCar({ color = 0x1565c0, opacity = 1 } = {}) {
  const g = new THREE.Group(); g.name = 'toyCar';
  const tr = opacity < 1 ? { transparent: true, opacity, depthWrite: false } : {};
  const body = mesh(new THREE.BoxGeometry(0.072, 0.018, 0.03), new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.2, ...tr }), 0, 0.015, 0); g.add(body);
  const cab = mesh(new THREE.BoxGeometry(0.038, 0.014, 0.027), new THREE.MeshStandardMaterial({ color: 0x1b2a36, roughness: 0.1, ...tr }), -0.005, 0.03, 0); g.add(cab);
  const wheels = [];
  for (const x of [-0.022, 0.022]) for (const z of [-0.015, 0.015]) { const w = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 16), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9, ...tr }), x, 0.009, z); w.rotation.x = Math.PI / 2; g.add(w); wheels.push(w); }
  return { group: g, wheels, spin(a) { wheels.forEach((w) => (w.rotation.y = a)); } };
}
