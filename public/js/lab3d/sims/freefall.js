// Еркін түсу және ауа кедергісі: үстелдегі тік қондырғының электромагниті тас пен қағаз шарды бір мезгілде босатады.
// Қозғалыс теңдеуі: m y'' = m g − F_кедергі(v), F = 6πηrv + ½ρ_ауа C S v² (Стокс + квадраттық). Ауасыз: y = gt²/2.
// Электрондық секундомер әр дене құмды науаға түскен сәтті жеке тіркейді. Стробоскоп әр 0,05 с сайын із қалдырады.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH, PLANETS, integrate, fallBody } from '../physics.js';

export const meta = {
  title: 'Еркін түсу',
  view: { target: new THREE.Vector3(0.05, TABLE_Y + 0.7, 0.05), r: 2.2, th: 0.15, ph: 1.42 },
  tip: '«Бастау» — электромагнит денелерді босатады · «Жылдамдық: ¼×» — баяу көру · стробоскоп ізін қосып көр',
};
// [атауы, масса кг, радиус м, C]
const BODIES = [['Тас', 0.1, 0.02, 0.47], ['Қағаз шар', 0.004, 0.03, 0.5]];
const TRAY = 0.06, STROBE = 0.05;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'h', label: 'Биіктік h (науа бетінен)', min: 0.2, max: 1.5, step: 0.05, value: 1.2, unit: 'м', digits: 2 },
    { type: 'check', key: 'air', label: 'Ауа кедергісін ескеру', value: true },
    { type: 'select', key: 'planet', label: 'Қай жерде?', value: 'earth', options: [['earth', 'Жер (g = 9,81 м/с²)'], ['moon', 'Ай (g = 1,62 м/с², ауа жоқ)']] },
    { type: 'check', key: 'strobe', label: 'Стробоскоптық із (әр 0,05 с)', value: true },
  ], changed);
  lab.readouts([
    { key: 't', label: 'Уақыт t', unit: 'с', digits: 3 },
    { key: 'v1', label: 'Тастың жылдамдығы', unit: 'м/с', digits: 2 },
    { key: 'v2', label: 'Қағаз шардың жылдамдығы', unit: 'м/с', digits: 2 },
    { key: 't1', label: 'Тастың құлау уақыты', unit: 'с', digits: 3 },
    { key: 't2', label: 'Шардың құлау уақыты', unit: 'с', digits: 3 },
    { key: 'tf', label: 'Есеп: t = √(2h/g)', unit: 'с', digits: 3 },
    { key: 'gm', label: 'Тас бойынша g = 2h/t²', unit: 'м/с²', digits: 2 },
  ], read);
  lab.charts();
  const chV = lab.chart({ title: 'Жылдамдықтың уақытқа тәуелділігі v(t)', x: { label: 't, с', min: 0, max: 0.7 }, y: { label: 'v, м/с', min: 0, max: 6 }, series: [{ name: 'v = gt (ауасыз)', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Тас', color: '#6d4c41' }, { name: 'Қағаз шар', color: '#1f6feb' }] });
  const chY = lab.chart({ title: 'Жүрілген жол s(t)', x: { label: 't, с', min: 0, max: 0.7 }, y: { label: 's, м', min: 0, max: 1.5 }, series: [{ name: 's = gt²/2', color: '#8a94a0', dash: [5, 4], width: 1.5 }, { name: 'Тас', color: '#6d4c41' }, { name: 'Қағаз шар', color: '#1f6feb' }] });
  lab.note('Ауа кедергісін өшірсең, тас пен қағаз шар бір мезгілде түседі (Галилей). Айда ауа жоқ — кедергі есептелмейді.');

  // ---------- қондырғы ----------
  const Z = 0.05, X = [-0.045, 0.045];
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.22), lab.MAT.painted(0x2f3a44, 0.55)); base.position.set(0, TABLE_Y + 0.0125, Z - 0.02); lab.add(base);
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.75, 0.03), lab.MAT.metal('aluminum')); col.position.set(-0.13, TABLE_Y + 0.025 + 0.875, Z - 0.07); lab.add(col);
  // құмды науа
  const tray = new THREE.Group();
  const wood = lab.MAT.wood({ tone: [170, 128, 84] });
  const tb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.008, 0.14), wood); tb.position.y = 0.004; tray.add(tb);
  for (const [w, d, x, z] of [[0.24, 0.008, 0, 0.066], [0.24, 0.008, 0, -0.066], [0.008, 0.14, 0.116, 0], [0.008, 0.14, -0.116, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, TRAY, d), wood); m.position.set(x, TRAY / 2, z); tray.add(m); }
  const sand = new THREE.Mesh(new THREE.BoxGeometry(0.224, TRAY - 0.014, 0.124), new THREE.MeshStandardMaterial({ color: 0xd9c08a, roughness: 1 })); sand.position.y = 0.008 + (TRAY - 0.014) / 2; tray.add(sand);
  tray.position.set(0, TABLE_Y + 0.025, Z); lab.add(tray);
  const floorY = TABLE_Y + 0.025 + TRAY - 0.006; // құм беті
  // электромагнит (жылжымалы кронштейнде)
  const mag = new THREE.Group();
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.02, 0.03), lab.MAT.metal('aluminum')); arm.position.set(-0.05, 0.035, -0.06); arm.rotation.y = 0; mag.add(arm);
  const armZ = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.08), lab.MAT.metal('aluminum')); armZ.position.set(-0.13, 0.035, -0.03); mag.add(armZ);
  const coilBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.05), lab.MAT.painted(0x8d1b1b, 0.5)); coilBox.position.set(0, 0.035, 0); mag.add(coilBox);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.02), lab.MAT.metal('aluminum')); beam.position.set(0, 0.035, -0.035); mag.add(beam);
  const poles = X.map((x) => { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 20), lab.MAT.metal('iron')); pole.position.x = x; mag.add(pole); return pole; });
  lab.add(mag);
  const ruler = I.ruler({ length: 1.5 }); lab.add(ruler.group);
  // денелер: тас (тегіс емес пішін) және қағаз шар (мыжылған)
  function lumpy(r, amp, seed, mat) {
    const geo = new THREE.IcosahedronGeometry(r, 4), pa = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); const n = Math.sin(v.x * 91 + seed) * Math.cos(v.y * 73 - seed) * Math.sin(v.z * 57 + 2 * seed); v.multiplyScalar(1 + amp * n); pa.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals(); return new THREE.Mesh(geo, mat);
  }
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7b7770, roughness: 0.85 }), paperMat = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.95, flatShading: true });
  const bodies = [lumpy(BODIES[0][2], 0.12, 1.3, stoneMat), lumpy(BODIES[1][2], 0.22, 4.1, paperMat)];
  // магнитке ілу үшін тасқа болат пластина, қағаз шарға болат қапсырма жабыстырылған
  bodies.forEach((b, i) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.003, 12), lab.MAT.metal('steel')); c.position.y = BODIES[i][2]; b.add(c); lab.add(b); });
  // екі арналы электрондық секундомер
  const tmr = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.12), lab.MAT.painted(0xd9d6cc, 0.5)); box.position.y = 0.04; tmr.add(box);
  const disp = lab.MAT.drawTexture(512, 192, (c, w, h, a = null, b = null) => {
    c.fillStyle = '#0c1410'; c.fillRect(0, 0, w, h);
    c.font = '700 64px "IBM Plex Mono", monospace'; c.fillStyle = '#ff5a3a'; c.shadowColor = '#ff3b1f'; c.shadowBlur = 10; c.textAlign = 'right'; c.textBaseline = 'middle';
    c.fillText(a === null ? '-.---' : a.toFixed(3), w - 60, h * 0.3); c.fillText(b === null ? '-.---' : b.toFixed(3), w - 60, h * 0.74);
    c.shadowBlur = 0; c.font = '600 30px "IBM Plex Sans", sans-serif'; c.fillStyle = '#e8ecef'; c.textAlign = 'left'; c.fillText('1', 14, h * 0.3); c.fillText('2', 14, h * 0.74); c.fillText('с', w - 48, h * 0.3); c.fillText('с', w - 48, h * 0.74);
  });
  const dm = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.056), new THREE.MeshBasicMaterial({ map: disp.tex })); dm.position.set(0, 0.042, 0.0605); tmr.add(dm);
  tmr.position.set(0.36, TABLE_Y, 0.12); tmr.rotation.y = -0.35; lab.add(tmr);
  const ghosts = new THREE.Group(); lab.add(ghosts);
  const gMat = [new THREE.MeshStandardMaterial({ color: 0x7b7770, transparent: true, opacity: 0.28, depthWrite: false }), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.32, depthWrite: false })];

  // ---------- физика ----------
  const g = () => PLANETS[P.planet];
  const airOn = () => P.air && P.planet === 'earth';
  const S = { t: 0, y: [[0, 0], [0, 0]], land: [null, null], next: STROBE };
  let F = [];
  const mk = () => { F = BODIES.map(([, m, r, cd]) => fallBody({ m, r, cd, g: g(), air: airOn() })); };
  const H = () => P.h; // дене астынан құм бетіне дейінгі қашықтық
  lab.onStep((dt) => {
    if (S.finished) { restart(); S.finished = false; }
    const n = Math.max(1, Math.ceil(dt / 0.001)), h = dt / n;
    for (let k = 0; k < n; k++) {
      const t1 = S.t + h;
      for (let i = 0; i < 2; i++) {
        if (S.land[i] !== null) continue;
        const y0 = S.y[i], y1 = integrate(F[i], S.t, y0, h, 0.001);
        if (y1[0] >= H()) { const fr = (H() - y0[0]) / (y1[0] - y0[0]); S.land[i] = S.t + fr * h; S.y[i] = [H(), y0[1] + fr * (y1[1] - y0[1])]; S.vland = S.vland || []; S.vland[i] = S.y[i][1]; }
        else S.y[i] = y1;
      }
      S.t = t1;
      if (P.strobe && S.t >= S.next) { S.next += STROBE; for (let i = 0; i < 2; i++) if (S.land[i] === null) { const gh = new THREE.Mesh(bodies[i].geometry, gMat[i]); gh.position.copy(bodies[i].position); gh.position.y = topY() + BODIES[i][2] - S.y[i][0]; gh.userData.shadow = false; ghosts.add(gh); } }
      if (S.land[0] !== null && S.land[1] !== null) break;
    }
    for (let i = 0; i < 2; i++) if (S.land[i] === null || S.land[i] > S.t - 0.02) { chV.push(1 + i, S.t, S.y[i][1]); chY.push(1 + i, S.t, S.y[i][0]); }
    disp.redraw(S.land[0] ?? S.t, S.land[1] ?? S.t);
    if (S.land[0] !== null && S.land[1] !== null) { S.finished = true; lab.pause(); } // келесі «Бастау» тәжірибені қайталайды
  });
  const topY = () => floorY + H(); // денелердің төменгі нүктесі басында осы биіктікте
  function draw() {
    const yTop = topY(), rmax = Math.max(BODIES[0][2], BODIES[1][2]);
    mag.position.set(0, yTop + 2 * rmax + 0.01, Z);
    const colH = mag.position.y + 0.12 - (TABLE_Y + 0.025); col.scale.y = colH / 1.75; col.position.y = TABLE_Y + 0.025 + colH / 2;
    const coilBottom = mag.position.y + 0.02;
    ruler.group.position.set(0.1, yTop, Z + 0.02);
    for (let i = 0; i < 2; i++) {
      const r = BODIES[i][2], len = coilBottom - (yTop + 2 * r + 0.0015);
      poles[i].scale.y = Math.max(0.001, len); poles[i].position.y = 0.02 - len / 2;
      // басында денелердің төменгі нүктелері бір деңгейде (yTop) — екеуі де бірдей h биіктіктен түседі
      bodies[i].position.set(X[i], yTop + r - S.y[i][0], Z);
    }
  }
  lab.onFrame(draw);
  function theory() {
    const gg = g(), tM = Math.min(0.7, Math.sqrt((2 * 1.5) / gg)), a = [], b = [];
    for (let t = 0; t <= 0.7001; t += 0.02) { a.push([t, Math.min(gg * t, gg * Math.sqrt((2 * H()) / gg))]); b.push([t, Math.min(H(), (gg * t * t) / 2)]); }
    chV.set(0, a); chY.set(0, b); void tM;
  }
  function restart() { S.t = 0; S.y = [[0, 0], [0, 0]]; S.land = [null, null]; S.vland = []; S.next = STROBE; while (ghosts.children.length) ghosts.remove(ghosts.children[0]); chV.set(1, []); chV.set(2, []); chY.set(1, []); chY.set(2, []); disp.redraw(null, null); mk(); theory(); }
  function changed(key) { if (key === 'strobe') { ghosts.visible = P.strobe; return; } lab.pause(); restart(); draw(); }
  function read() {
    const tf = Math.sqrt((2 * H()) / g());
    return {
      t: S.t, v1: S.y[0][1], v2: S.y[1][1], t1: S.land[0], t2: S.land[1], tf,
      gm: S.land[0] ? (2 * H()) / (S.land[0] * S.land[0]) : null,
    };
  }
  lab.onReset(() => { restart(); draw(); });
  lab.view('Секундомер', { target: () => tmr.position.clone().add(new THREE.Vector3(0, 0.04, 0)), r: 0.4, th: -0.35, ph: 1.35 });
  lab.view('Электромагнит', { target: () => mag.position.clone(), r: 0.45, th: 0.2, ph: 1.4 });
  lab.view('Науа', { target: new THREE.Vector3(0, floorY + 0.05, Z), r: 0.5, th: 0.2, ph: 1.2 });
  restart(); draw();
}
