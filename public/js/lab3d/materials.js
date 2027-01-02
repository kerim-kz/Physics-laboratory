// Процедуралық PBR материалдар: ағаш, еден, қабырға, металдар, шыны, су, резеңке, пластик.
// Текстуралар сыртқы суретсіз, canvas-та шу (fbm) арқылы жасалады: түс, кедір-бұдыр (roughness) және нормаль карталары.
import * as THREE from '/vendor/three/three.module.js';

// ---------- шу ----------
function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, s = 1, oct = 5) { let f = 0, amp = 0.5, fr = 1; for (let i = 0; i < oct; i++) { f += amp * vnoise(x * fr, y * fr, s + i * 17); fr *= 2; amp *= 0.5; } return f; }
// Қайталанатын (tileable) шу: шетінде бір-біріне жалғасуы үшін төрт нүктені араластыру.
function tfbm(x, y, w, h, sc, s, oct) {
  const a = fbm(x * sc, y * sc, s, oct), b = fbm((x + w) * sc, y * sc, s, oct), c = fbm(x * sc, (y + h) * sc, s, oct), d = fbm((x + w) * sc, (y + h) * sc, s, oct);
  const u = x / w, v = y / h;
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

let MAX_ANISO = 4, TEX = 1024;
export function setQuality(q, renderer) {
  TEX = q === 'high' ? 1024 : q === 'medium' ? 512 : 256;
  MAX_ANISO = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
}
const cache = new Map();
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, { srgb = false, repeat = [1, 1] } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = MAX_ANISO; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}
// Биіктік картасынан нормаль картасы (Собель операторы).
function normalFromHeight(hgt, w, h, strength) {
  const c = canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
  const H = (x, y) => hgt[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    d[i] = ((-dx / l) * 0.5 + 0.5) * 255; d[i + 1] = ((dy / l) * 0.5 + 0.5) * 255; d[i + 2] = ((1 / l) * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
function maps(key, w, h, fn, strength = 2) {
  const k = key + TEX;
  if (cache.has(k)) return cache.get(k);
  const col = canvas(w, h), rough = canvas(w, h), gc = col.getContext('2d'), gr = rough.getContext('2d');
  const ic = gc.createImageData(w, h), ir = gr.createImageData(w, h), hgt = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [r, g, b, ro, he] = fn(x, y), i = (y * w + x) * 4;
    ic.data[i] = r; ic.data[i + 1] = g; ic.data[i + 2] = b; ic.data[i + 3] = 255;
    ir.data[i] = 0; ir.data[i + 1] = ro * 255; ir.data[i + 2] = 0; ir.data[i + 3] = 255; // three.js: roughness — G арнасы
    hgt[y * w + x] = he;
  }
  gc.putImageData(ic, 0, 0); gr.putImageData(ir, 0, 0);
  const out = { col, rough, nrm: normalFromHeight(hgt, w, h, strength) };
  cache.set(k, out);
  return out;
}
const mix = (a, b, t) => a + (b - a) * t;

// ---------- ағаш (емен, лакпен жабылған үстел беті) ----------
export function wood({ repeat = [1, 1], tone = [150, 104, 62], lacquer = 0.35 } = {}) {
  const w = TEX, h = TEX / 2;
  const m = maps('wood' + tone.join(), w, h, (x, y) => {
    const n = tfbm(x, y, w, h, 0.02, 3, 4);
    const rings = Math.sin((y / h) * 38 + n * 9 + Math.sin(x * 0.004) * 2.2) * 0.5 + 0.5;
    const grain = fbm(x * 0.6, y * 0.02, 9, 3);
    const t = 0.55 * rings + 0.45 * grain;
    const k = mix(0.72, 1.08, t);
    return [tone[0] * k, tone[1] * k, tone[2] * k, lacquer + 0.25 * (1 - t) * 0.6, rings * 0.6 + grain * 0.4];
  }, 1.2);
  return new THREE.MeshPhysicalMaterial({
    map: tex(m.col, { srgb: true, repeat }), roughnessMap: tex(m.rough, { repeat }), normalMap: tex(m.nrm, { repeat }),
    normalScale: new THREE.Vector2(0.35, 0.35), roughness: 1, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.35,
  });
}
// Зертхана үстелінің химияға төзімді ламинат беті (қою сұр-жасыл), шеті — ағаш.
export function labTop({ repeat = [2, 1] } = {}) {
  const w = TEX, h = TEX;
  const m = maps('labtop', w, h, (x, y) => {
    const n = tfbm(x, y, w, h, 0.05, 11, 5), sp = hash(x, y, 5) > 0.985 ? 0.08 : 0;
    const v = 0.93 + n * 0.12 + sp;
    return [52 * v, 62 * v, 60 * v, 0.42 + n * 0.2, n];
  }, 0.6);
  return new THREE.MeshPhysicalMaterial({
    map: tex(m.col, { srgb: true, repeat }), roughnessMap: tex(m.rough, { repeat }), normalMap: tex(m.nrm, { repeat }),
    normalScale: new THREE.Vector2(0.25, 0.25), roughness: 1, clearcoat: 0.2, clearcoatRoughness: 0.5,
  });
}
// Еден: линолеум тақталары.
export function floor({ repeat = [4, 4] } = {}) {
  const w = TEX, h = TEX;
  const m = maps('floor', w, h, (x, y) => {
    const tile = w / 2, tx = x % tile, ty = y % tile, seam = tx < 2 || ty < 2 ? 1 : 0;
    const n = tfbm(x, y, w, h, 0.03, 21, 5), id = hash(Math.floor(x / tile), Math.floor(y / tile), 4) * 0.08;
    const v = (0.88 + n * 0.2 + id) * (seam ? 0.75 : 1);
    return [176 * v, 168 * v, 150 * v, seam ? 0.9 : 0.55 + n * 0.25, seam ? 0 : 0.5 + n * 0.5];
  }, 1.5);
  return new THREE.MeshStandardMaterial({ map: tex(m.col, { srgb: true, repeat }), roughnessMap: tex(m.rough, { repeat }), normalMap: tex(m.nrm, { repeat }), roughness: 1 });
}
// Қабырға: сырланған сылақ.
export function wall({ color = [214, 222, 216], repeat = [3, 1.5] } = {}) {
  const w = TEX, h = TEX;
  const m = maps('wall' + color.join(), w, h, (x, y) => {
    const n = tfbm(x, y, w, h, 0.06, 31, 5), v = 0.96 + n * 0.06;
    return [color[0] * v, color[1] * v, color[2] * v, 0.85, n];
  }, 1.2);
  return new THREE.MeshStandardMaterial({ map: tex(m.col, { srgb: true, repeat }), normalMap: tex(m.nrm, { repeat }), normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.9 });
}
// Тегістелген (brushed) металл: бір бағытты сызаттар кедір-бұдыр картасында.
function brushed(key) {
  const w = TEX / 2, h = TEX / 2;
  return maps('brush' + key, w, h, (x, y) => {
    const s = fbm(x * 0.02, y * 1.4, 41, 3), n = fbm(x * 0.05, y * 0.05, 43, 3);
    return [255, 255, 255, 0.22 + s * 0.22 + n * 0.08, s];
  }, 0.5);
}
export function metal(kind = 'steel') {
  const P = {
    steel: [0xc9ced3, 0.32], chrome: [0xe8ebee, 0.08], brass: [0xd6a75b, 0.3], copper: [0xd9895f, 0.28],
    aluminum: [0xd4d8dc, 0.38], iron: [0x7c8086, 0.45], lead: [0x8a8f96, 0.55], zinc: [0xbfc5ca, 0.4],
  }[kind] || [0xc9ced3, 0.32];
  const m = brushed(kind);
  return new THREE.MeshPhysicalMaterial({ color: P[0], metalness: 1, roughness: P[1] / 0.33, roughnessMap: tex(m.rough, { repeat: [2, 2] }), normalMap: tex(m.nrm, { repeat: [2, 2] }), normalScale: new THREE.Vector2(0.15, 0.15) });
}
// Ұнтақпен боялған металл (штатив табаны, құрал корпусы).
export function painted(color = 0x2f3a44, roughness = 0.55) {
  const w = TEX / 2, h = TEX / 2;
  const m = maps('paint', w, h, (x, y) => { const n = tfbm(x, y, w, h, 0.12, 51, 4); return [255, 255, 255, 0.85 + n * 0.3, n]; }, 1.5);
  return new THREE.MeshPhysicalMaterial({ color, roughness, roughnessMap: tex(m.rough), normalMap: tex(m.nrm), normalScale: new THREE.Vector2(0.3, 0.3), clearcoat: 0.15, clearcoatRoughness: 0.6 });
}
export const plastic = (color = 0x1d2226, roughness = 0.42) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.2, clearcoatRoughness: 0.4 });
export const rubber = (color = 0x17191b) => new THREE.MeshStandardMaterial({ color, roughness: 0.92 });
export const thread = () => new THREE.MeshStandardMaterial({ color: 0xe9e2cf, roughness: 0.95 });

// Шыны мен су: жоғары сапада — нақты сыну (transmission + ior), төменде — жай мөлдірлік.
export function glass(q, { tint = 0xffffff, thickness = 0.003 } = {}) {
  if (q === 'low') return new THREE.MeshPhysicalMaterial({ color: 0xdfeef0, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2 });
  return new THREE.MeshPhysicalMaterial({ color: tint, transmission: 1, thickness, ior: 1.5, roughness: 0.04, metalness: 0, transparent: true, side: THREE.DoubleSide, specularIntensity: 1, envMapIntensity: 1.1, attenuationColor: 0xe6f4ef, attenuationDistance: 0.6 });
}
export function liquid(q, { color = 0xd7eef2, ior = 1.333, attenuation = 0x9fd3d6, dist = 0.35, opacity = 0.55 } = {}) {
  if (q === 'low') return new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity, roughness: 0.05, depthWrite: false });
  return new THREE.MeshPhysicalMaterial({ color, transmission: 1, thickness: 0.06, ior, roughness: 0.02, transparent: true, attenuationColor: attenuation, attenuationDistance: dist, envMapIntensity: 1 });
}
export const LIQUIDS = {
  water: { rho: 1000, name: 'Су', ior: 1.333, color: 0xe4f4f6, attenuation: 0x9fd3d6, dist: 0.5 },
  salt: { rho: 1030, name: 'Теңіз суы', ior: 1.339, color: 0xdff0ee, attenuation: 0x8ccac4, dist: 0.35 },
  oil: { rho: 930, name: 'Күнбағыс майы', ior: 1.47, color: 0xf4dc7a, attenuation: 0xd9a520, dist: 0.12 },
  kero: { rho: 800, name: 'Керосин', ior: 1.39, color: 0xf2f0e4, attenuation: 0xe3dcb2, dist: 0.6 },
  merc: { rho: 13600, name: 'Сынап', metal: true },
};

// Шкалалар мен дисплейлерге арналған canvas текстурасы (сызу функциясы әр жаңартқанда қайта шақырылады).
export function drawTexture(w, h, draw) {
  const c = canvas(w, h), g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MAX_ANISO;
  const redraw = (...a) => { g.clearRect(0, 0, w, h); draw(g, w, h, ...a); t.needsUpdate = true; };
  redraw();
  return { tex: t, redraw, canvas: c };
}

// Толқын ұзындығы (нм) → экрандағы түс [r, g, b] (0…1). Көрінетін аралықтың шеттерінде жарықтылық кемиді.
export function spectrumRGB(nm) {
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = -(nm - 440) / 40; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = -(nm - 645) / 65; } else r = 1;
  const f = nm < 420 ? 0.3 + (0.7 * (nm - 380)) / 40 : nm > 680 ? 0.3 + (0.7 * (720 - nm)) / 40 : 1;
  return [r * f, g * f, b * f];
}

// ---------- ғарыш денелерінің шартты текстуралары (тең бұрышты проекция) ----------
// Жер — мұхит, шартты материктер, полюс мұздары, бұлттар (нақты карта емес); Ай — теңіздер мен кратерлер; Күн — грануляция және дақтар.
const planetCache = {};
export function planetTexture(kind = 'earth') {
  if (planetCache[kind]) return planetCache[kind];
  let sd = { earth: 11, moon: 7, sun: 3, mars: 5 }[kind] || 1; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const blob = (c, x, y, r, col, w) => { for (const dx of [-w, 0, w]) { c.fillStyle = col; c.beginPath(); c.arc(x + dx, y, r, 0, 7); c.fill(); } };
  const t = drawTexture(1024, 512, (c, w, h) => {
    if (kind === 'earth') {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1a3f73'); g.addColorStop(0.5, '#1f5c9e'); g.addColorStop(1, '#1a3f73'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 7; k++) { const cx = rnd() * w, cy = h * (0.22 + rnd() * 0.56), n = 40 + rnd() * 60; for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = rnd() ** 0.6 * (40 + rnd() * 90), y = cy + Math.sin(a) * d * 0.8, lat = Math.abs(y / h - 0.5); blob(c, cx + Math.cos(a) * d * 1.4, y, 6 + rnd() * 22, lat < 0.12 && rnd() < 0.5 ? '#b89a5a' : rnd() < 0.5 ? '#3f7a3a' : '#5a8a45', w); } }
      c.fillStyle = '#eef4f8'; c.fillRect(0, 0, w, h * 0.06); c.fillRect(0, h * 0.93, w, h * 0.07);
      c.globalAlpha = 0.35; for (let i = 0; i < 160; i++) blob(c, rnd() * w, h * (0.1 + rnd() * 0.8), 4 + rnd() * 16, '#ffffff', w); c.globalAlpha = 1;
    } else if (kind === 'moon') {
      c.fillStyle = '#9a9a96'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) blob(c, rnd() * w, h * (0.25 + rnd() * 0.5), 30 + rnd() * 60, 'rgba(70,70,72,0.55)', w);
      for (let i = 0; i < 260; i++) { const x = rnd() * w, y = rnd() * h, r = 1.5 + rnd() ** 3 * 18; c.strokeStyle = 'rgba(60,60,60,0.5)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.fillStyle = 'rgba(200,200,196,0.35)'; c.beginPath(); c.arc(x - r * 0.2, y - r * 0.2, r * 0.7, 0, 7); c.fill(); }
    } else if (kind === 'mars') {
      c.fillStyle = '#b4532a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) blob(c, rnd() * w, h * (0.2 + rnd() * 0.6), 10 + rnd() * 50, 'rgba(90,40,25,0.45)', w); c.fillStyle = '#f2ece6'; c.fillRect(0, 0, w, h * 0.04); c.fillRect(0, h * 0.96, w, h * 0.04);
    } else {
      c.fillStyle = '#ffb437'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(255,${200 + Math.floor(rnd() * 55)},${90 + Math.floor(rnd() * 80)},0.5)`; c.beginPath(); c.arc(rnd() * w, rnd() * h, 2 + rnd() * 6, 0, 7); c.fill(); }
      for (let i = 0; i < 5; i++) blob(c, rnd() * w, h * (0.35 + rnd() * 0.3), 4 + rnd() * 6, 'rgba(90,40,10,0.8)', w);
    }
  });
  planetCache[kind] = t.tex; return t.tex;
}
