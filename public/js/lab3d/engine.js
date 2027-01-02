// 3D виртуалды зертхана қозғалтқышы: физика кабинеті, PBR жарықтандыру, жұмсақ көлеңке, камера,
// құралдарды тышқанмен/саусақпен сүйреу, тұрақты қадамды физика циклі, уақыт масштабы, сапа деңгейлері,
// қазақша басқару панелі, нақты уақыттағы графиктер. Өлшем бірліктері — метр, килограмм, секунд.
import * as THREE from '/vendor/three/three.module.js';
import * as MAT from './materials.js';

export { THREE, MAT };

export const TABLE_Y = 0.76; // үстел бетінің биіктігі, м (мектеп зертхана үстелі)
const QNAME = { high: 'Жоғары', medium: 'Орта', low: 'Төмен' };
const SPEEDS = [[1, '1×'], [0.5, '½×'], [0.25, '¼×'], [0.1, '⅒×']];

export function webglOk() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
// Құрылғыға қарай бастапқы сапа: телефон/әлсіз GPU — төмен, планшет — орта, компьютер — жоғары.
function guessQuality() {
  try { const s = localStorage.getItem('lab3d.q'); if (s && QNAME[s]) return s; } catch { /* сақтау жоқ */ }
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 1100);
  let gpu = '';
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
  } catch { /* белгісіз */ }
  if (/SwiftShader|llvmpipe|Software|Basic Render/i.test(gpu)) return 'low';
  if (mobile) return (navigator.hardwareConcurrency || 4) >= 8 ? 'medium' : 'low';
  if (/Intel\(R\) (HD|UHD) Graphics [1-6]\d{2}\b|Mali|Adreno \(TM\) [1-5]/i.test(gpu)) return 'medium';
  return 'high';
}

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
export const fmt = (x, d = 2) => (x === null || x === undefined || !isFinite(x) ? '—' : (+x).toFixed(d).replace('.', ',').replace(/^-(0(,0+)?)$/, '$1'));

// ---------- кабинет ----------
function buildRoom(scene, q) {
  const room = new THREE.Group(); room.name = 'room';
  const W = 8, D = 7, H = 3.2;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), MAT.floor({ repeat: [W / 1.2, D / 1.2] }));
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; room.add(fl);
  const wm = MAT.wall({ repeat: [4, 1.6] });
  const mk = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wm); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; room.add(m); return m; };
  mk(W, H, 0, H / 2, -D / 2, 0); // артқы қабырға (тақта)
  mk(W, H, 0, H / 2, D / 2, Math.PI);
  mk(D, H, W / 2, H / 2, 0, -Math.PI / 2); // оң жақ — терезелер
  mk(D, H, -W / 2, H / 2, 0, Math.PI / 2);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: 0xf1f1ec, roughness: 0.95 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = H; room.add(ceil);
  // Панельдер (қабырғаның төменгі бөлігі — жуылатын бояу)
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(W, 1.0), MAT.wall({ color: [120, 146, 140], repeat: [4, 0.5] }));
  panel.position.set(0, 0.5, -D / 2 + 0.002); room.add(panel);
  // Мектеп тақтасы
  const board = new THREE.Group();
  const bm = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.2, 0.03), new THREE.MeshStandardMaterial({ color: 0x1f3a32, roughness: 0.85 }));
  const frame = MAT.metal('aluminum');
  board.add(bm);
  [[0, 0.615, 3.66, 0.03], [0, -0.615, 3.66, 0.03], [1.815, 0, 0.03, 1.26], [-1.815, 0, 0.03, 1.26]].forEach(([x, y, w, h]) => { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.045), frame); f.position.set(x, y, 0.005); board.add(f); });
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.02, 0.07), frame); shelf.position.set(0, -0.64, 0.04); board.add(shelf);
  // бордағы жазу (бормен)
  const chalk = MAT.drawTexture(1024, 340, (g, w, h) => {
    g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(235,240,232,0.55)'; g.fillStyle = 'rgba(235,240,232,0.6)'; g.lineWidth = 3;
    g.font = '600 46px "IBM Plex Sans", sans-serif'; g.fillText('F = ma', 70, 90); g.fillText('T = 2π√(l/g)', 360, 90);
    g.font = '500 38px "IBM Plex Sans", sans-serif'; g.fillText('F = kΔl', 70, 190); g.fillText('I = U / R', 360, 190); g.fillText('Fₐ = ρgV', 660, 190);
    g.beginPath(); g.moveTo(760, 60); g.lineTo(760, 130); g.lineTo(930, 130); g.stroke();
    g.beginPath(); g.moveTo(762, 125); for (let x = 0; x < 160; x += 4) g.lineTo(762 + x, 125 - 60 * Math.sin(x / 25) * Math.exp(-x / 120)); g.stroke();
  });
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.13), new THREE.MeshStandardMaterial({ map: chalk.tex, transparent: true, roughness: 0.9 }));
  cm.position.z = 0.017; board.add(cm);
  board.position.set(0, 1.55, -D / 2 + 0.04); room.add(board);
  // Терезелер (оң қабырға): жарқыраған әйнек + рама; күн сәулесі осы жақтан түседі
  const sky = new THREE.MeshBasicMaterial({ color: 0xdfeefa });
  const fr = MAT.painted(0xf3f3ef, 0.5);
  for (const z of [-1.8, 0.6]) {
    const win = new THREE.Group();
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.7), sky); pane.rotation.y = -Math.PI / 2; win.add(pane);
    const bars = [[0, 0.88, 1.62, 0.08], [0, -0.88, 1.62, 0.1], [0, 0, 0.05, 1.7], [0.78, 0, 0.07, 1.8], [-0.78, 0, 0.07, 1.8], [0, 0.25, 1.5, 0.04]];
    bars.forEach(([zz, y, w, h]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, w), fr); b.position.set(-0.01, y, zz); win.add(b); });
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.03, 1.7), fr); sill.position.set(-0.1, -0.92, 0); win.add(sill);
    win.position.set(W / 2 - 0.005, 1.75, z); room.add(win);
  }
  // Төбедегі жарық шамдары (жарқыраған панельдер)
  const lampM = new THREE.MeshBasicMaterial({ color: 0xfffbf2 });
  for (const x of [-2, 0, 2]) for (const z of [-1.5, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, 0.3), lampM); l.position.set(x, H - 0.02, z); room.add(l); }
  scene.add(room);
  return { W, D, H };
}

// Үстел: ламинат беті, ағаш жиегі, металл аяқтары, артқы жағында розеткалы панель.
function buildTable(scene) {
  const g = new THREE.Group(); g.name = 'table';
  const Lx = 1.8, Lz = 0.85, th = 0.03;
  const top = new THREE.Mesh(new THREE.BoxGeometry(Lx, th, Lz), MAT.labTop({ repeat: [2, 1] }));
  top.position.y = TABLE_Y - th / 2; top.receiveShadow = true; top.castShadow = true; g.add(top);
  const edge = MAT.wood({ tone: [128, 86, 50] });
  [[0, Lz / 2 + 0.012, Lx + 0.05, 0.024], [0, -Lz / 2 - 0.012, Lx + 0.05, 0.024]].forEach(([x, z, w, d]) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, 0.045, d), edge); e.position.set(x, TABLE_Y - 0.02, z); e.castShadow = true; g.add(e); });
  const legM = MAT.painted(0x3d4a52, 0.5);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, TABLE_Y - 0.06, 0.05), legM);
    leg.position.set(sx * (Lx / 2 - 0.08), (TABLE_Y - 0.06) / 2, sz * (Lz / 2 - 0.08)); leg.castShadow = true; g.add(leg);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(Lx - 0.16, 0.08, 0.03), legM); rail.position.set(0, TABLE_Y - 0.1, -Lz / 2 + 0.08); g.add(rail);
  const rail2 = rail.clone(); rail2.position.z = Lz / 2 - 0.08; g.add(rail2);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(Lx - 0.2, 0.02, Lz - 0.2), edge); shelf.position.set(0, 0.18, 0); shelf.castShadow = true; shelf.receiveShadow = true; g.add(shelf);
  scene.add(g);
  return { Lx, Lz };
}

// Шағылу картасы (environment map): кабинеттің жарқын элементтері бар жеңіл көрініс PMREM арқылы өңделеді.
function buildEnv(renderer) {
  const env = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(8, 3.2, 7), new THREE.MeshBasicMaterial({ color: 0x8c948f, side: THREE.BackSide }));
  box.position.y = 1.6; env.add(box);
  const flo = new THREE.Mesh(new THREE.PlaneGeometry(8, 7), new THREE.MeshBasicMaterial({ color: 0x5e5a52 })); flo.rotation.x = -Math.PI / 2; flo.position.y = 0.01; env.add(flo);
  const bright = (w, h, x, y, z, ry, rx, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); env.add(m); };
  bright(1.5, 1.7, 3.95, 1.75, -1.8, -Math.PI / 2, 0, 0xdff0ff, 6);
  bright(1.5, 1.7, 3.95, 1.75, 0.6, -Math.PI / 2, 0, 0xdff0ff, 6);
  for (const x of [-2, 0, 2]) for (const z of [-1.5, 1]) bright(1.2, 0.3, x, 3.18, z, 0, Math.PI / 2, 0xfff6e6, 9);
  bright(3.6, 1.2, 0, 1.55, -3.45, 0, 0, 0x1f3a32, 1);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.02);
  pm.dispose();
  return rt.texture;
}

// ---------- камера басқаруы (айналдыру, жақындату, жылжыту; тышқан, саусақ, пернетақта) ----------
function orbit(camera, dom, o) {
  const st = { target: o.target.clone(), r: o.r, th: o.th, ph: o.ph, gR: o.r, gTh: o.th, gPh: o.ph, gT: o.target.clone(), enabled: true };
  const lim = { rMin: o.rMin || 0.25, rMax: o.rMax || 3.2, phMin: 0.12, phMax: 1.48 };
  const apply = () => {
    const s = Math.sin(st.ph);
    camera.position.set(st.target.x + st.r * s * Math.sin(st.th), st.target.y + st.r * Math.cos(st.ph), st.target.z + st.r * s * Math.cos(st.th));
    camera.lookAt(st.target);
  };
  const ptrs = new Map(); let mode = null, last = null, pinch = null;
  const clamp = () => { st.gR = Math.min(lim.rMax, Math.max(lim.rMin, st.gR)); st.gPh = Math.min(lim.phMax, Math.max(lim.phMin, st.gPh)); st.gT.y = Math.max(0.3, Math.min(2.2, st.gT.y)); };
  const pan = (dx, dy) => {
    st.follow = null;
    const k = st.r * 0.0016, right = new THREE.Vector3(), up = new THREE.Vector3();
    camera.matrix.extractBasis(right, up, new THREE.Vector3());
    st.gT.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
  };
  dom.addEventListener('pointerdown', (e) => {
    if (!st.enabled || e.defaultPrevented) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dom.setPointerCapture(e.pointerId);
    mode = ptrs.size === 2 ? 'pinch' : e.button === 2 || e.shiftKey ? 'pan' : 'rot';
    last = { x: e.clientX, y: e.clientY };
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; }
  });
  dom.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId) || !st.enabled) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (mode === 'pinch' && ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      st.gR *= pinch.d / d; pan(cx - pinch.cx, cy - pinch.cy); pinch = { d, cx, cy }; clamp(); return;
    }
    const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY };
    if (mode === 'rot') { st.gTh -= dx * 0.0055; st.gPh -= dy * 0.0045; } else if (mode === 'pan') pan(dx, dy);
    clamp();
  });
  const up = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) mode = null; else { mode = 'rot'; const p = [...ptrs.values()][0]; last = { ...p }; } };
  dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up);
  dom.addEventListener('wheel', (e) => { if (!st.enabled) return; e.preventDefault(); st.gR *= Math.exp(e.deltaY * 0.0012); clamp(); }, { passive: false });
  dom.addEventListener('contextmenu', (e) => e.preventDefault());
  dom.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: () => (st.gTh += 0.08), ArrowRight: () => (st.gTh -= 0.08), ArrowUp: () => (st.gPh -= 0.06), ArrowDown: () => (st.gPh += 0.06), '+': () => (st.gR *= 0.9), '=': () => (st.gR *= 0.9), '-': () => (st.gR *= 1.1) }[e.key];
    if (k) { k(); clamp(); e.preventDefault(); }
  });
  return {
    st,
    update(dt) {
      const a = 1 - Math.exp(-dt * 10);
      if (st.follow) st.gT.copy(st.follow());
      st.r += (st.gR - st.r) * a; st.th += (st.gTh - st.th) * a; st.ph += (st.gPh - st.ph) * a; st.target.lerp(st.gT, a);
      apply();
    },
    // target функция болса, камера оны үздіксіз қадағалайды (мысалы, қозғалатын арбашамен бірге); пайдаланушы жылжытса — тоқтайды
    fly(v) { st.follow = typeof v.target === 'function' ? v.target : null; if (v.target) st.gT.copy(st.follow ? st.follow() : v.target); if (v.r) st.gR = v.r; if (v.th !== undefined) st.gTh = v.th; if (v.ph !== undefined) st.gPh = v.ph; clamp(); },
    snap() { st.r = st.gR; st.th = st.gTh; st.ph = st.gPh; st.target.copy(st.gT); apply(); },
    get cancelPointers() { return () => { ptrs.clear(); mode = null; }; },
  };
}

// ---------- шынайы уақыттағы график ----------
export function makeChart(host, o) {
  const wrap = el('figure', 'l3-chart'), cv = el('canvas'), cap = el('figcaption', '', o.title);
  wrap.append(cap, cv); host.appendChild(wrap);
  const series = o.series.map((s) => ({ ...s, pts: [] }));
  let dirty = true;
  const css = (n, d) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || d;
  function draw() {
    if (!dirty) return; dirty = false;
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    const W = Math.max(50, r.width), H = Math.max(50, r.height);
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const all = series.flatMap((s) => s.pts).filter((p) => isFinite(p[0]) && isFinite(p[1])), L = 44, B = 26, T = 8, R = 10;
    let x0 = o.x.min ?? Math.min(0, ...all.map((p) => p[0])), x1 = o.x.max ?? Math.max(x0 + (o.x.span || 1), ...all.map((p) => p[0]));
    if (o.x.window && all.length) { x1 = Math.max(o.x.window, Math.max(...all.map((p) => p[0]))); x0 = x1 - o.x.window; }
    // y.auto: ось нөлден емес, деректердің ең кіші мәнінен басталады
    let y0 = o.y.min ?? (o.y.auto && all.length ? Math.min(...all.map((p) => p[1])) : Math.min(0, ...all.map((p) => p[1]))), y1 = o.y.max ?? Math.max(y0 + 1e-9, ...all.map((p) => p[1]));
    if (o.y.sym) { const m = Math.max(Math.abs(y0), Math.abs(y1), o.y.minSpan || 0); y0 = -m; y1 = m; }
    if (y1 - y0 < (o.y.minSpan || 0)) y1 = y0 + o.y.minSpan;
    const X = (v) => L + ((v - x0) / (x1 - x0 || 1)) * (W - L - R), Y = (v) => H - B - ((v - y0) / (y1 - y0 || 1)) * (H - B - T);
    const ink = css('--ink', '#1b2329'), muted = css('--muted', '#69737c'), line = css('--line', '#d9dee2');
    g.font = '11px "IBM Plex Mono", monospace'; g.fillStyle = muted; g.strokeStyle = line; g.lineWidth = 1;
    const nice = (a, b) => { const s = Math.pow(10, Math.floor(Math.log10((b - a) / 4 || 1))); const m = (b - a) / s / 4; return s * (m > 5 ? 10 : m > 2 ? 5 : m > 1 ? 2 : 1); };
    const sx = nice(x0, x1), sy = nice(y0, y1);
    g.textAlign = 'center';
    for (let v = Math.ceil(x0 / sx) * sx; v <= x1 + 1e-9; v += sx) { g.beginPath(); g.moveTo(X(v), T); g.lineTo(X(v), H - B); g.stroke(); g.fillText(fmt(v, sx < 1 ? (sx < 0.1 ? 2 : 1) : 0), X(v), H - B + 14); }
    g.textAlign = 'right';
    for (let v = Math.ceil(y0 / sy) * sy; v <= y1 + 1e-9; v += sy) { g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(W - R, Y(v)); g.stroke(); g.fillText(fmt(v, sy < 1 ? (sy < 0.1 ? (sy < 0.01 ? 3 : 2) : 1) : 0), L - 4, Y(v) + 4); }
    g.fillStyle = ink; g.textAlign = 'right'; g.fillText(o.x.label, W - R, H - 2); g.textAlign = 'left'; g.fillText(o.y.label, L + 4, T + 10);
    g.save(); g.beginPath(); g.rect(L, T, W - L - R, H - B - T); g.clip();
    for (const s of series) {
      g.strokeStyle = s.color; g.fillStyle = s.color; g.lineWidth = s.width || 2; g.setLineDash(s.dash || []);
      if (s.dots) s.pts.forEach((p) => { g.beginPath(); g.arc(X(p[0]), Y(p[1]), 3.5, 0, 7); g.fill(); });
      else { g.beginPath(); let pen = false; s.pts.forEach((p) => { if (!isFinite(p[0]) || !isFinite(p[1])) { pen = false; return; } if (pen) g.lineTo(X(p[0]), Y(p[1])); else g.moveTo(X(p[0]), Y(p[1])); pen = true; }); g.stroke(); } // NaN — сызықтың үзілісі
    }
    g.restore();
    if (series.length > 1) { let lx = L + 8; g.textAlign = 'left'; for (const s of series) { g.fillStyle = s.color; g.fillRect(lx, T + 18, 10, 3); g.fillStyle = ink; g.fillText(s.name, lx + 14, T + 23); lx += g.measureText(s.name).width + 30; } }
  }
  new ResizeObserver(() => { dirty = true; draw(); }).observe(cv);
  return {
    push(i, x, y) { const s = series[i].pts; s.push([x, y]); if (s.length > (o.max || 1500)) s.splice(0, s.length - (o.max || 1500)); dirty = true; },
    set(i, pts) { series[i].pts = pts.slice(); dirty = true; },
    clear() { series.forEach((s) => (s.pts = [])); dirty = true; },
    // тақырыпты, осьтерді және сериялар атауларын ауыстыру (бір сахнада бірнеше тәжірибе режимі болғанда)
    config({ title, x, y, names } = {}) {
      if (title !== undefined) { o.title = title; cap.textContent = title; }
      if (x) o.x = x; if (y) o.y = y;
      if (names) names.forEach((n, i) => { if (series[i] && n != null) series[i].name = n; });
      series.forEach((s) => (s.pts = [])); dirty = true;
    },
    draw,
  };
}

// ---------- зертхана ----------
export async function createLab(host, o = {}) {
  let quality = guessQuality();
  host.classList.add('lab3d');
  host.innerHTML = '';
  const stage = el('div', 'l3-stage'), side = el('aside', 'l3-side'), bar = el('div', 'l3-bar');
  const canvas = el('canvas', 'l3-canvas'); canvas.tabIndex = 0; canvas.setAttribute('aria-label', (o.title || '3D зертхана') + ': үш өлшемді модель. Айналдыру — тышқанмен сүйреу, жақындату — дөңгелекше, жылжыту — оң батырма.');
  const labels = el('div', 'l3-labels'), hud = el('div', 'l3-hud'), loading = el('div', 'l3-loading', '<span class="l3-spin"></span> Зертхана дайындалуда…');
  const tip = el('div', 'l3-tip', o.tip || 'Құралды тышқанмен ұстап жылжыт · бос жерді сүйресең — камера айналады · дөңгелекше — жақындату');
  // Кеңес сахнаны жаппасын: алғашқы жанасудан кейін не 9 с өткенде жасырылады
  const hideTip = () => tip.classList.add('l3-tip-off');
  setTimeout(hideTip, 9000); stage.addEventListener('pointerdown', () => setTimeout(hideTip, 1500), { once: true });
  stage.append(canvas, labels, hud, tip, loading);
  host.append(stage, side, bar);
  await new Promise((r) => requestAnimationFrame(r));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'low', powerPreference: 'high-performance', preserveDrawingBuffer: true, stencil: true }); // трафарет: айнадағы жорамал кескінді айна шегімен кесу үшін
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  MAT.setQuality(quality, renderer);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcfd6d2);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 40);
  buildRoom(scene, quality);
  const table = buildTable(scene);
  scene.environment = buildEnv(renderer);
  scene.environmentIntensity = 0.85;
  // Жарық: аспан/еден шашыраңқы жарығы + терезеден түсетін күн (жұмсақ көлеңке) + төбе шамдары
  scene.add(new THREE.HemisphereLight(0xeaf2ff, 0x6b6357, 0.55));
  const sun = new THREE.DirectionalLight(0xfff3e0, 2.4);
  sun.position.set(3.2, 3.0, 1.2); sun.target.position.set(0, TABLE_Y, 0);
  sun.castShadow = true; sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.02;
  const sc = sun.shadow.camera; sc.left = -1.1; sc.right = 1.1; sc.top = 1.1; sc.bottom = -0.6; sc.near = 1; sc.far = 7;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xfff8ee, 0.6); fill.position.set(-1.5, 3, 2); scene.add(fill);
  const key = new THREE.SpotLight(0xfff5e8, 9, 5, 0.75, 0.6, 1.2); key.position.set(-0.4, 3.0, 0.9); key.target.position.set(0, TABLE_Y, 0);
  key.castShadow = true; key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015; key.shadow.radius = 4;
  scene.add(key, key.target);

  const clock = { t: 0, scale: 1, running: false, speedI: 0 };
  const steps = [], frames = [], resets = [], drags = [];
  const view0 = { target: new THREE.Vector3(0, TABLE_Y + 0.25, 0), r: 1.6, th: 0.35, ph: 1.12, ...(o.view || {}) };
  const cam = orbit(camera, canvas, { ...view0, rMin: o.rMin, rMax: o.rMax });
  cam.snap();

  function applyQuality() {
    const pr = Math.min(devicePixelRatio || 1, quality === 'high' ? 2 : quality === 'medium' ? 1.35 : 1);
    renderer.setPixelRatio(pr);
    // Көлеңке барлық деңгейде қосулы (оны өшіру шейдерлерді қайта құрастыруды талап етеді), тек картаның өлшемі өзгереді.
    const sz = quality === 'high' ? 2048 : quality === 'medium' ? 1024 : 512;
    for (const L of [sun, key]) { L.shadow.mapSize.set(sz, sz); L.shadow.radius = quality === 'high' ? 4 : 2; if (L.shadow.map) { L.shadow.map.dispose(); L.shadow.map = null; } }
    const keyShadow = quality === 'high';
    if (key.castShadow !== keyShadow) { key.castShadow = keyShadow; scene.traverse((m) => { if (m.material) [].concat(m.material).forEach((x) => (x.needsUpdate = true)); }); }
    resize();
  }
  function resize() {
    const r = stage.getBoundingClientRect();
    renderer.setSize(Math.max(10, r.width), Math.max(10, r.height), false);
    camera.aspect = r.width / Math.max(1, r.height);
    // Тік экранда (телефон, планшет) көлденең көру бұрышын 1,25 арақатынастағыдай сақтаймыз — аспаптар кадрдан шықпайды
    const A0 = 1.25, t = Math.tan(THREE.MathUtils.degToRad(20));
    camera.fov = camera.aspect < A0 ? Math.min(75, THREE.MathUtils.radToDeg(2 * Math.atan((t * A0) / camera.aspect))) : 40;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);

  // ---------- сүйреу ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tmp = new THREE.Vector3();
  let active = null, hover = null;
  function pick(e) {
    camera.updateMatrixWorld();
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    let best = null;
    for (const d of drags) {
      if (d.enabled === false) continue;
      const hit = ray.intersectObject(d.obj, true)[0];
      if (hit && (!best || hit.distance < best.hit.distance)) best = { d, hit };
    }
    return best;
  }
  function planeFor(d, point) {
    const n = d.normal ? d.normal.clone() : camera.getWorldDirection(tmp).clone().setY(0).normalize().negate();
    return new THREE.Plane().setFromNormalAndCoplanarPoint(n, point);
  }
  canvas.addEventListener('pointerdown', (e) => {
    const p = pick(e); if (!p) return;
    e.preventDefault(); canvas.setPointerCapture(e.pointerId);
    const plane = planeFor(p.d, p.hit.point), start = p.hit.point.clone();
    active = { ...p, plane, start, id: e.pointerId };
    p.d.onStart && p.d.onStart(start);
    host.classList.add('l3-dragging');
  }, { capture: true });
  canvas.addEventListener('pointermove', (e) => {
    if (active && e.pointerId === active.id) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(active.plane, tmp)) active.d.onDrag(tmp.clone(), active.start);
      e.stopImmediatePropagation();
      return;
    }
    if (e.pointerType === 'mouse') { const p = pick(e); const h = p && p.d; if (h !== hover) { hover = h; canvas.style.cursor = h ? 'grab' : ''; } }
  }, { capture: true });
  const end = (e) => { if (active && e.pointerId === active.id) { active.d.onEnd && active.d.onEnd(); active = null; host.classList.remove('l3-dragging'); } };
  canvas.addEventListener('pointerup', end, { capture: true }); canvas.addEventListener('pointercancel', end, { capture: true });

  // ---------- басқару панелі ----------
  const P = {};
  const inputs = {}, whens = [];
  function controls(defs, onChange) {
    const box = el('div', 'l3-controls');
    for (const c of defs) {
      P[c.key] = c.value;
      const row = el('label', 'l3-ctl');
      if (c.type === 'range') {
        const head = el('span', 'l3-ctl-h'), name = el('span', '', c.label), out = el('output', 'mono');
        head.append(name, out);
        const inp = el('input'); Object.assign(inp, { type: 'range', min: c.min, max: c.max, step: c.step, value: c.value });
        const show = () => { out.textContent = (c.format ? c.format(P[c.key]) : fmt(P[c.key], c.digits ?? 1)) + (c.unit ? ' ' + c.unit : ''); };
        inp.addEventListener('input', () => { P[c.key] = parseFloat(inp.value); show(); onChange(c.key, P[c.key]); });
        show(); row.append(head, inp); inputs[c.key] = { inp, show };
      } else if (c.type === 'select') {
        const name = el('span', 'l3-ctl-h', c.label), s = el('select');
        c.options.forEach(([v, t]) => { const op = el('option', '', t); op.value = v; s.appendChild(op); });
        s.value = c.value;
        s.addEventListener('change', () => { P[c.key] = s.value; onChange(c.key, P[c.key]); });
        row.append(name, s); inputs[c.key] = { inp: s };
      } else if (c.type === 'check') {
        row.className = 'l3-ctl l3-check';
        const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!c.value;
        cb.addEventListener('change', () => { P[c.key] = cb.checked; onChange(c.key, P[c.key]); });
        row.append(cb, el('span', '', c.label)); inputs[c.key] = { inp: cb };
      } else if (c.type === 'button') {
        const b = el('button', 'btn ghost sm', c.label); b.type = 'button';
        b.addEventListener('click', () => onChange(c.key, null)); row.appendChild(b);
      }
      if (c.note) row.appendChild(el('small', 'muted', c.note));
      if (c.when) whens.push([row, c.when]);
      box.appendChild(row);
    }
    const sync = () => whens.forEach(([r, f]) => { r.hidden = !f(P); });
    box.addEventListener('input', sync); box.addEventListener('change', sync); sync();
    side.appendChild(el('h2', '', 'Параметрлер')); side.appendChild(box);
    return P;
  }
  const setP = (k, v) => { P[k] = v; const i = inputs[k]; if (!i) return; if (i.inp.type === 'checkbox') i.inp.checked = !!v; else i.inp.value = v; i.show && i.show(); };
  let readDefs = [], readEls = [], readLbls = [], readFn = null, readT = 0;
  function readouts(defs, fn) {
    readDefs = defs; readFn = fn;
    side.appendChild(el('h2', '', 'Өлшеулер'));
    const box = el('div', 'readouts l3-readouts'); box.setAttribute('aria-live', 'polite');
    readLbls = [];
    readEls = defs.map((d) => { const r = el('div', 'readout'), v = el('b', 'mono'), l = el('span', '', d.label); r.append(l, v); box.appendChild(r); readLbls.push(l); return v; });
    side.appendChild(box);
  }
  function refreshReadouts() {
    if (!readFn) return;
    const v = readFn();
    // мән [атауы, мәні] түрінде берілсе, жолдың атауы да жаңарады
    readDefs.forEach((d, i) => { let x = v[d.key]; if (Array.isArray(x)) { if (readLbls[i].textContent !== x[0]) readLbls[i].textContent = x[0]; x = x[1]; } readEls[i].classList.toggle('l3-text', typeof x === 'string'); readEls[i].textContent = typeof x === 'string' ? x : fmt(x, d.digits ?? 2) + (d.unit && x !== null && x !== undefined ? ' ' + d.unit : ''); });
  }
  const charts = [];
  function chart(opts) { const c = makeChart(chartsBox, opts); charts.push(c); return c; }
  const chartsBox = el('div', 'l3-charts');

  // ---------- батырмалар ----------
  const btn = (txt, cls, title) => { const b = el('button', 'btn ' + (cls || 'ghost'), txt); b.type = 'button'; if (title) b.title = title; bar.appendChild(b); return b; };
  const bPlay = btn('Бастау', '', 'Бастау / тоқтату (бос орын пернесі)');
  const bSpeed = btn('Жылдамдық: 1×', 'ghost', 'Баяулату');
  const bReset = btn('Қайта бастау');
  const bView = btn('Камераны қалпына келтіру');
  const views = el('span', 'l3-views'); bar.appendChild(views);
  const grow = el('span', 'grow'); bar.appendChild(grow);
  const bQ = btn('Сапа: ' + QNAME[quality], 'ghost', 'Графика сапасы: әлсіз құрылғыда «Төмен» таңдаңыз');
  const bFull = btn('Толық экран');
  const b2d = btn('2D нұсқа', 'ghost', 'Ескі екі өлшемді нұсқаға ауысу');
  const setPlay = (on) => { clock.running = on; bPlay.textContent = on ? 'Тоқтату' : 'Бастау'; bPlay.classList.toggle('ghost', on); };
  bPlay.addEventListener('click', () => setPlay(!clock.running));
  bSpeed.addEventListener('click', () => { clock.speedI = (clock.speedI + 1) % SPEEDS.length; clock.scale = SPEEDS[clock.speedI][0]; bSpeed.textContent = 'Жылдамдық: ' + SPEEDS[clock.speedI][1]; });
  bReset.addEventListener('click', () => api.reset());
  bView.addEventListener('click', () => cam.fly(view0));
  bQ.addEventListener('click', () => {
    quality = quality === 'high' ? 'medium' : quality === 'medium' ? 'low' : 'high';
    try { localStorage.setItem('lab3d.q', quality); } catch { /* */ }
    bQ.textContent = 'Сапа: ' + QNAME[quality];
    applyQuality(); o.onQuality && o.onQuality(quality);
  });
  bFull.addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else host.requestFullscreen && host.requestFullscreen(); });
  document.addEventListener('fullscreenchange', () => { bFull.textContent = document.fullscreenElement ? 'Толық экраннан шығу' : 'Толық экран'; setTimeout(resize, 50); });
  b2d.addEventListener('click', () => o.on2d && o.on2d());
  canvas.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); setPlay(!clock.running); } });

  // ---------- жапсырмалар (құрал көрсеткіштері үстіндегі шағын белгілер) ----------
  const tags = [];
  function tag(obj, text, offset = new THREE.Vector3()) {
    const t = el('span', 'l3-tag', text); labels.appendChild(t);
    const rec = { obj, t, offset, hidden: false, set(s) { t.textContent = s; } };
    tags.push(rec); return rec;
  }
  function placeTags() {
    const r = stage.getBoundingClientRect(), v = new THREE.Vector3();
    for (const g of tags) {
      if (g.hidden) { g.t.style.display = 'none'; continue; }
      g.obj.getWorldPosition(v); v.add(g.offset).project(camera);
      const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      g.t.style.display = vis ? '' : 'none';
      g.t.style.transform = `translate(${((v.x + 1) / 2) * r.width}px, ${((1 - v.y) / 2) * r.height}px) translate(-50%, -100%)`;
    }
  }

  // ---------- цикл ----------
  let last = performance.now(), fpsT = 0, fpsN = 0, slow = 0, fps = 60, visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(stage);
  function loop(now) {
    requestAnimationFrame(loop);
    const real = Math.min(0.1, (now - last) / 1000); last = now;
    if (!visible || document.hidden) return;
    if (clock.running) {
      const dt = real * clock.scale;
      for (const f of steps) f(dt, clock.t);
      clock.t += dt;
    }
    for (const f of frames) f(real, clock.t);
    cam.update(real);
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
    placeTags();
    readT += real; if (readT > 0.1) { readT = 0; refreshReadouts(); charts.forEach((c) => c.draw()); }
    // FPS бақылауы: ұзақ уақыт 30 кадр/с-тан төмен болса, сапаны автоматты түрде төмендету
    fpsN++; fpsT += real;
    if (fpsT > 1) {
      fps = fpsN / fpsT; fpsN = 0; fpsT = 0; hud.textContent = Math.round(fps) + ' кадр/с · ' + QNAME[quality];
      slow = fps < 28 ? slow + 1 : 0;
      if (slow >= 4 && quality !== 'low') { quality = quality === 'high' ? 'medium' : 'low'; bQ.textContent = 'Сапа: ' + QNAME[quality]; applyQuality(); slow = 0; }
    }
  }

  const api = {
    THREE, MAT, scene, camera, renderer, canvas, host, stage, side, P, clock, table, TABLE_Y,
    get quality() { return quality; },
    add(...objs) { objs.forEach((x) => { x.traverse((m) => { if (m.isMesh && m.userData.shadow !== false) { m.castShadow = true; m.receiveShadow = true; } }); scene.add(x); }); },
    onStep(f) { steps.push(f); }, onFrame(f) { frames.push(f); }, onReset(f) { resets.push(f); },
    draggable(obj, d) { const rec = { obj, ...d }; drags.push(rec); return rec; },
    controls, setP, readouts, chart, tag,
    charts() { host.appendChild(chartsBox); },
    note(htmlText) { const p = el('p', 'l3-note muted small', htmlText); side.appendChild(p); return p; },
    view(name, v) { const b = el('button', 'btn ghost sm', name); b.type = 'button'; b.addEventListener('click', () => cam.fly(v)); views.appendChild(b); },
    fly: (v) => cam.fly(v),
    play: () => setPlay(true), pause: () => setPlay(false),
    reset() { clock.t = 0; setPlay(false); charts.forEach((c) => c.clear()); resets.forEach((f) => f()); refreshReadouts(); }, // алдымен графиктер тазаланады: onReset қайта салған теориялық қисықтар сақталады
    get fps() { return fps; },
    ready() { loading.remove(); refreshReadouts(); },
  };
  applyQuality();
  requestAnimationFrame(loop);
  return api;
}
