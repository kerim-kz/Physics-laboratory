// №8 зертханалық жұмыс: жазық фигураның массалар центрін ілу әдісімен анықтау. Фанера пластина штатив шегесіне бір тесігінен ілінеді,
// сол шегеден тіктеуіш (жіп пен жүк) салбырайды. Тербеліс тоқтағанда тіктеуіш бойымен сызық сызылады; екі-үш сызықтың қиылысы — массалар центрі.
// Тербеліс — физикалық маятник: J·θ″ = −mgd·sin(θ − θ₀) − βJθ′. Жорамал: біртекті пластина, өшу коэффициенті β = 0,8 с⁻¹ (шеге үйкелісі мен ауа).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { polygonProps, G_EARTH } from '../physics.js';

export const meta = {
  title: 'Жазық фигураның массалар центрі (№8 зертханалық жұмыс)',
  view: { target: new THREE.Vector3(-0.05, TABLE_Y + 0.3, 0.0), r: 0.8, th: 0.0, ph: 1.4 },
  tip: 'Фигураны бір тесігінен іл → тербеліс тоқтағанда «Тіктеуіш бойымен сызу» · басқа тесіктен іліп, тағы сыз · сызықтардың қиылысы — массалар центрі',
};
const Y = TABLE_Y, U = 0.001, PIN = new THREE.Vector3(0, Y + 0.46, 0.0), BETA = 0.8, TH = 0.004;
const SHAPES = {
  l: { name: 'Г тәрізді пластина', pts: [[0, 0], [60, 0], [60, 120], [140, 120], [140, 170], [0, 170]], holes: [[10, 10], [130, 160], [50, 10]] },
  tri: { name: 'Үшбұрыш', pts: [[0, 170], [160, 170], [40, 0]], holes: [[42, 14], [150, 162], [8, 160]] },
  blob: { name: 'Дұрыс емес пішін (Қазақстан картасына ұқсас)', pts: [[0, 60], [40, 20], [110, 30], [170, 0], [230, 40], [260, 110], [200, 150], [120, 140], [60, 160], [10, 120]], holes: [[45, 28], [250, 105], [70, 150]] },
};
const NAMES = ['A', 'B', 'C'];

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'shape', label: 'Фигура', value: 'l', options: Object.keys(SHAPES).map((k) => [k, SHAPES[k].name]) },
    { type: 'select', key: 'hole', label: 'Ілу тесігі', value: '0', options: [['0', 'A'], ['1', 'B'], ['2', 'C']] },
    { type: 'button', key: 'mark', label: 'Тіктеуіш бойымен сызу' },
    { type: 'button', key: 'clear', label: 'Сызықтарды өшіру' },
    { type: 'check', key: 'cm', label: 'Нақты массалар центрін көрсету', value: false },
  ], changed);
  // пластинаның жергілікті координаталары: x оңға, y жоғары (2D-дегі y төмен бағытталған — таңбасы ауыстырылады), метрмен
  const pts = () => SHAPES[P.shape].pts.map(([x, y]) => [x * U, -y * U]);
  const holes = () => SHAPES[P.shape].holes.map(([x, y]) => [x * U, -y * U]);
  const S = { th: 0, w: 0, t: 0, lines: [] };
  const props = () => polygonProps(pts());
  function eqAngle() { // центр тесіктің дәл астына келетін бұрыш
    const c = props(), h = holes()[+P.hole], vx = c.cx - h[0], vy = c.cy - h[1];
    return -Math.PI / 2 - Math.atan2(vy, vx);
  }
  lab.readouts([
    { key: 'n', label: 'Сызылған сызықтар', digits: 0 },
    { key: 'sw', label: 'Тербеліс амплитудасы', unit: '°', digits: 1 },
    { key: 'st', label: 'Күйі' },
    { key: 'err', label: 'Қиылысу нүктесі мен нақты центр арасы', unit: 'мм', digits: 1 },
    { key: 'T', label: 'Тербеліс периоды (физикалық маятник)', unit: 'с', digits: 2 },
  ], () => {
    const n = S.lines.length, X = crossing(), c = props(), amp = Math.abs(S.th - eqAngle()) * 180 / Math.PI;
    const h = holes()[+P.hole], d = Math.hypot(c.cx - h[0], c.cy - h[1]), T = 2 * Math.PI * Math.sqrt((c.Jc / c.A + d * d) / (G_EARTH * d));
    return { n, sw: amp, st: amp > 1 ? 'тербеліп тұр — тоқтағанын күт' : n < 2 ? 'кемінде екі сызық керек' : 'массалар центрі — сызықтардың қиылысында', err: X ? Math.hypot(X[0] - c.cx, X[1] - c.cy) * 1000 : null, T };
  });
  lab.charts();
  const ch = lab.chart({ title: 'Тіктеуіштен ауытқу бұрышы', x: { label: 't, с', min: 0, window: 15 }, y: { label: 'θ − θ₀, °', sym: true, minSpan: 10 }, series: [{ name: 'θ − θ₀', color: '#1f6feb', width: 2 }] });
  lab.note('Ілінген дене тыныштықта болғанда ауырлық күшінің моменті нөлге тең, яғни массалар центрі ілу нүктесі арқылы өтетін тік сызықта (тіктеуіш бойында) жатады. Екі түрлі нүктеден ілгенде алынған екі тік сызықтың қиылысы — массалар центрі. Үшінші сызық тексеру үшін: ол да сол нүктеден өтуі керек.');

  // ---------- штатив, шеге, тіктеуіш ----------
  const st = I.stand({ height: 0.55, armLen: 0.12 }); st.group.position.set(-st.rodX - 0.27, Y, -0.1); lab.add(st.group); // тірек пластинаның сол жағында, артқа қарай
  st.setClamp(PIN.y - Y + 0.01);
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.15, 12), lab.MAT.metal('steel')); armR.rotation.x = Math.PI / 2; armR.position.set(0, PIN.y + 0.01, -0.05); lab.add(armR);
  const armX = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.28, 12), lab.MAT.metal('steel')); armX.rotation.z = Math.PI / 2; armX.position.set(-0.135, PIN.y + 0.01, -0.1); lab.add(armX);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.05, 12), lab.MAT.metal('steel')); pin.rotation.x = Math.PI / 2; pin.position.set(PIN.x, PIN.y, 0.0); lab.add(pin);
  const pinHead = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.002, 16), lab.MAT.metal('steel')); pinHead.rotation.x = Math.PI / 2; pinHead.position.set(PIN.x, PIN.y, 0.025); lab.add(pinHead);
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0005, 0.0005, 0.3, 6), new THREE.MeshStandardMaterial({ color: 0x222222 })); thread.position.set(PIN.x, PIN.y - 0.15, 0.012); lab.add(thread);
  const bob = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.022, 20), lab.MAT.metal('brass')); bob.rotation.x = Math.PI; bob.position.set(PIN.x, PIN.y - 0.311, 0.012); lab.add(bob);
  lab.tag(bob, 'Тіктеуіш', new THREE.Vector3(0.03, 0, 0));
  // ---------- пластина ----------
  const plate = new THREE.Group(); plate.position.set(PIN.x, PIN.y, 0); lab.add(plate);
  const inner = new THREE.Group(); plate.add(inner); // inner: тесік координат басында тұруы үшін ығыстырылады
  const woodT = lab.MAT.drawTexture(512, 512, (c, w, h) => { c.fillStyle = '#d9b47a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(140,95,45,${0.08 + Math.random() * 0.15})`; c.lineWidth = 1 + Math.random() * 3; c.beginPath(); const y = Math.random() * h; c.moveTo(0, y); for (let x = 0; x <= w; x += 32) c.lineTo(x, y + Math.sin(x / 60 + i) * 6); c.stroke(); } });
  const plMat = [new THREE.MeshStandardMaterial({ map: woodT.tex, roughness: 0.75 }), new THREE.MeshStandardMaterial({ color: 0xc49a5e, roughness: 0.8 })];
  let plMesh = null; const lineMeshes = [], holeTags = [];
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x1f3fa8 });
  const cmDot = new THREE.Mesh(new THREE.SphereGeometry(0.004, 16, 12), new THREE.MeshStandardMaterial({ color: 0xd2382b, emissive: 0x801010 })); inner.add(cmDot);
  const xDot = new THREE.Mesh(new THREE.RingGeometry(0.004, 0.0065, 24), new THREE.MeshBasicMaterial({ color: 0x0a7f3f, side: THREE.DoubleSide })); inner.add(xDot);
  const cmTag = lab.tag(cmDot, 'массалар центрі', new THREE.Vector3(0.0, -0.015, 0.02)), xTag = lab.tag(xDot, '', new THREE.Vector3(0.0, 0.015, 0.02));
  function build() {
    if (plMesh) { inner.remove(plMesh); plMesh.geometry.dispose(); }
    const shp = new THREE.Shape(pts().map(([x, y]) => new THREE.Vector2(x, y)));
    holes().forEach(([x, y]) => { const hp = new THREE.Path(); hp.absarc(x, y, 0.003, 0, Math.PI * 2, true); shp.holes.push(hp); });
    const geo = new THREE.ExtrudeGeometry(shp, { depth: TH, bevelEnabled: false });
    // UV: пластина өлшемімен
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3.5, uv.getY(i) * 3.5);
    plMesh = new THREE.Mesh(geo, plMat); plMesh.position.z = -TH / 2; inner.add(plMesh);
    holeTags.forEach((t) => { t.hidden = true; }); holeTags.length = 0;
    holes().forEach(([x, y], i) => { const o = new THREE.Object3D(); o.position.set(x, y, TH); inner.add(o); const t = lab.tag(o, NAMES[i], new THREE.Vector3(0.012, -0.01, 0)); holeTags.push(t); });
    const c = props(); cmDot.position.set(c.cx, c.cy, TH / 2 + 0.002);
  }
  function drawLines() {
    lineMeshes.forEach((m) => { inner.remove(m); m.geometry.dispose(); }); lineMeshes.length = 0;
    for (const L of S.lines) {
      const len = insideLen(L), m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.0012, 0.0004), lineMat); // сызық пластина шетіне дейін
      m.rotation.z = Math.atan2(L.d[1], L.d[0]); inner.add(m); lineMeshes.push(m);
      const clipLen = len; m.position.set(L.p[0] + (L.d[0] * clipLen) / 2 - L.d[0] * 0.004, L.p[1] + (L.d[1] * clipLen) / 2 - L.d[1] * 0.004, TH / 2 + 0.0003);
    }
  }
  function insideLen(L) { // тесіктен бастап сызық бойымен пластина ішінде қалатын ең үлкен қашықтық
    const poly = pts(); let best = 0;
    for (let s = 0.004; s < 0.5; s += 0.002) { const x = L.p[0] + L.d[0] * s, y = L.p[1] + L.d[1] * s; if (inPoly(poly, x, y)) best = s; }
    return Math.max(0.01, best + 0.004);
  }
  function inPoly(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; }
  function crossing() {
    if (S.lines.length < 2) return null;
    let sx = 0, sy = 0, n = 0;
    for (let i = 0; i < S.lines.length; i++) for (let j = i + 1; j < S.lines.length; j++) {
      const a = S.lines[i], b = S.lines[j], den = a.d[0] * b.d[1] - a.d[1] * b.d[0]; if (Math.abs(den) < 1e-6) continue;
      const t = ((b.p[0] - a.p[0]) * b.d[1] - (b.p[1] - a.p[1]) * b.d[0]) / den; sx += a.p[0] + a.d[0] * t; sy += a.p[1] + a.d[1] * t; n++;
    }
    return n ? [sx / n, sy / n] : null;
  }
  function hang(kick = 0.5) { S.th = eqAngle() + kick; S.w = 0; S.t = 0; ch.clear(); }
  lab.onStep((dt) => {
    const c = props(), h = holes()[+P.hole], d = Math.hypot(c.cx - h[0], c.cy - h[1]), Jp = c.Jc / c.A + d * d, e = eqAngle();
    const n = 10, hh = dt / n;
    for (let i = 0; i < n; i++) { const a = (-(G_EARTH * d) / Jp) * Math.sin(S.th - e) - BETA * S.w; S.w += a * hh; S.th += S.w * hh; }
    S.t += dt; ch.push(0, S.t, ((S.th - e) * 180) / Math.PI);
  });
  lab.onFrame(() => {
    const h = holes()[+P.hole]; inner.position.set(-h[0], -h[1], 0); plate.rotation.z = S.th;
    cmDot.visible = !!P.cm; cmTag.hidden = !P.cm;
    const X = crossing(); xDot.visible = !!X; xTag.hidden = !X; if (X) { xDot.position.set(X[0], X[1], TH / 2 + 0.001); xTag.set('сызықтардың қиылысы'); }
  });
  function changed(key) {
    if (key === 'mark') {
      // әлемдегі тік бағыт (0, −1) → пластина жүйесі: −θ бұрышқа бұру
      const d = [-Math.sin(S.th), -Math.cos(S.th)]; // R(−θ)·(0, −1)
      const h = holes()[+P.hole]; S.lines.push({ p: [h[0], h[1]], d: [d[0], d[1]] }); drawLines(); return;
    }
    if (key === 'clear') { S.lines = []; drawLines(); return; }
    if (key === 'cm') return;
    if (key === 'shape' || key == null) { S.lines = []; build(); drawLines(); }
    hang(key == null ? 0.35 : 0.5); if (key) lab.play();
  }
  lab.onReset(() => hang(0.5));
  lab.view('Пластина', { target: new THREE.Vector3(0, PIN.y - 0.1, 0), r: 0.55, th: 0.0, ph: 1.5 });
  changed();
}
