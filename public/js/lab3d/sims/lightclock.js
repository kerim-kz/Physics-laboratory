// Жарық сағаты: екі айна арасында (h₀ = 3 м) фотон жүреді; бір «тық» τ₀ = 2h₀/c = 20 нс.
// Сағатқа қатысты қозғалатын бақылаушы үшін фотон көлбеу жолмен жүреді: τ = γτ₀, γ = 1/√(1 − v²/c²);
// қозғалыс бағытындағы өлшем қысқарады: L = L₀/γ. Екі сағат бар — кемедегі және станциядағы: әр бақылаушы үшін
// «басқа» сағат баяу жүреді (салыстырмалылық принципі). Көрсету: жарық жылдамдығы экранда 0,3 м/с-қа келтірілген.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { lorentzGamma } from '../physics.js';

export const meta = {
  title: 'Жарық сағаты: уақыттың баяулауы',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.42, -0.1), r: 0.95, th: 0, ph: 1.45 },
  tip: 'Кеме жылдамдығын жарық жылдамдығына жақындат: жердегі бақылаушы үшін кемедегі сағаттың фотоны көлбеу, ұзын жолмен жүреді — сағат баяулайды',
};
const C0 = new THREE.Vector3(0, TABLE_Y + 0.42, -0.1), H = 0.11, CS = 0.22, XW = 0.27, L0 = 0.18;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'b', label: 'Кеменің жылдамдығы v/c', min: 0, max: 0.95, step: 0.01, value: 0.6, digits: 2 },
    { type: 'select', key: 'frame', label: 'Кімнің көзімен', value: 'earth', options: [['earth', 'Станциядағы бақылаушы'], ['ship', 'Кемедегі ғарышкер']] },
    { type: 'check', key: 'trail', label: 'Фотонның ізін көрсету', value: true },
  ], () => reset());
  const S = { t: 0, x: 0, ph: [0, 0], n: [0, 0], tr: [[], []] };
  const g = () => lorentzGamma(P.b), tau0 = (2 * 3) / 3e8;
  lab.readouts([
    { key: 'g', label: 'Лоренц факторы γ = 1/√(1 − v²/c²)', digits: 3 },
    { key: 't0', label: 'Меншікті «тық» τ₀ = 2h₀/c', unit: 'нс', digits: 2 },
    { key: 't', label: 'Қозғалатын сағаттың «тығы» τ = γτ₀', unit: 'нс', digits: 2 },
    { key: 'L', label: 'Кеменің ұзындығы L = L₀/γ (L₀ = 100 м)', unit: 'м', digits: 1 },
    { key: 'n0', label: 'Кемедегі сағаттың тық саны', digits: 0 },
    { key: 'n1', label: 'Станциядағы сағаттың тық саны', digits: 0 },
  ], () => ({ g: g(), t0: tau0 * 1e9, t: g() * tau0 * 1e9, L: 100 / g(), n0: S.n[0], n1: S.n[1] }));
  lab.charts();
  const chG = lab.chart({ title: 'Лоренц факторы γ(v/c)', x: { label: 'v/c', min: 0, max: 1 }, y: { label: 'γ', min: 1, max: 5 }, series: [{ name: 'γ = 1/√(1 − β²)', color: '#1f5fd1', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  const chN = lab.chart({ title: 'Тық саны (бақылаушының уақытымен)', x: { label: 't, τ₀ бірлігінде', min: 0, window: 30 }, y: { label: 'тық саны', min: 0, minSpan: 10 }, series: [{ name: 'кемедегі сағат', color: '#d2382b', width: 2 }, { name: 'станциядағы сағат', color: '#1f5fd1', width: 2 }] });
  lab.note('Жарық жылдамдығы барлық инерциялық санақ жүйелерінде бірдей (c). Қозғалатын сағаттың фотоны бақылаушы үшін көлбеу жолмен жүреді: жол ұзын, жылдамдық сол c, демек бір «тыққа» көп уақыт кетеді: τ = γτ₀. Кемедегі ғарышкер үшін керісінше — станция қозғалады, станцияның сағаты баяу жүреді. Бұл қарама-қайшылық емес: «бір мезгілділік» салыстырмалы. Жылдамдықтың тек қозғалыс бағытындағы өлшемдері қысқарады (L = L₀/γ), айналар арасы h₀ өзгермейді.');

  // ---------- ғарыш ----------
  const dome = I.spaceDome({ R: 0.42, center: C0, stars: 280, seed: 7 }); lab.add(dome.group);
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.18, roughness: 0.1, depthWrite: false });
  const glowTex = lab.MAT.drawTexture(64, 64, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }).tex;
  function clock(color, title) {
    const gr = new THREE.Group(); lab.add(gr);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(L0, H + 0.04, 0.08), glassM); gr.add(hull);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(hull.geometry), new THREE.LineBasicMaterial({ color })); gr.add(edge);
    const mir = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.004, 0.05), lab.MAT.metal('chrome')); m.position.y = (s * H) / 2 + s * 0.002; gr.add(m); return m; });
    const ph = new THREE.Mesh(new THREE.SphereGeometry(0.006, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe14a })); gr.add(ph);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd33a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.set(0.03, 0.03, 1); ph.add(glow);
    const tag = lab.tag(gr, title, new THREE.Vector3(0, H / 2 + 0.05, 0));
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(400 * 3), 3)); tg.setDrawRange(0, 0);
    const trail = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xffd33a, depthTest: false })); trail.frustumCulled = false; trail.renderOrder = 5; lab.add(trail);
    return { gr, ph, tag, trail, mir };
  }
  const ship = clock(0xd2382b, 'Кемедегі жарық сағаты'), stat = clock(0x1f5fd1, 'Станциядағы жарық сағаты');
  const clocks = [ship, stat];
  const yS = C0.y + 0.09, yE = C0.y - 0.11;
  function reset() { S.t = 0; S.x = 0; S.ph = [0, 0]; S.n = [0, 0]; S.tr = [[], []]; chN.clear(); chG.set(1, [[P.b, g()]]); }
  const pts = []; for (let b = 0; b <= 0.951; b += 0.01) pts.push([b, lorentzGamma(b)]); chG.set(0, pts);
  reset();
  lab.onStep((dt) => {
    S.t += dt;
    // қай сағат қозғалады: станциядағы бақылаушы үшін — кеме (i = 0), кемедегі үшін — станция (i = 1)
    const mv = P.frame === 'earth' ? 0 : 1, v = P.b * CS, dir = mv === 0 ? 1 : -1;
    S.x += dir * v * dt; if (Math.abs(S.x) > XW) { S.x = -Math.sign(S.x) * XW; S.tr[mv] = []; }
    for (let i = 0; i < 2; i++) {
      const rate = (CS / (2 * H)) * (i === mv ? 1 / g() : 1); // тық/с
      S.ph[i] += rate * dt; if (S.ph[i] >= 1) { S.ph[i] -= 1; S.n[i]++; }
    }
    const tUnits = (S.t * CS) / (2 * H); chN.push(0, tUnits, S.n[0] + S.ph[0]); chN.push(1, tUnits, S.n[1] + S.ph[1]);
  });
  lab.onFrame(() => {
    const mv = P.frame === 'earth' ? 0 : 1;
    clocks.forEach((c, i) => {
      const moving = i === mv && P.b > 0, x = moving ? S.x : 0, y = i === 0 ? yS : yE;
      c.gr.position.set(C0.x + x, y, C0.z); c.gr.scale.x = moving ? 1 / g() : 1;
      const u = S.ph[i], yy = u < 0.5 ? -H / 2 + 2 * u * H : H / 2 - 2 * (u - 0.5) * H;
      c.ph.position.set(0, yy, 0); c.ph.scale.x = c.gr.scale.x ? 1 / c.gr.scale.x : 1;
      const wp = new THREE.Vector3(C0.x + x, y + yy, C0.z + 0.001);
      const tr = S.tr[i]; if (!tr.length || tr[tr.length - 1].distanceTo(wp) > 0.004) tr.push(wp); if (tr.length > 400) tr.shift();
      const pa = c.trail.geometry.attributes.position; tr.forEach((q, k) => pa.setXYZ(k, q.x, q.y, q.z)); pa.needsUpdate = true; c.trail.geometry.setDrawRange(0, tr.length); c.trail.visible = P.trail;
    });
    ship.tag.set(`Кемедегі сағат${mv === 0 && P.b > 0 ? ` — қозғалады, v = ${fmt(P.b, 2)}c` : ' — тыныштықта'}`);
    stat.tag.set(`Станциядағы сағат${mv === 1 && P.b > 0 ? ` — қозғалады, v = ${fmt(P.b, 2)}c` : ' — тыныштықта'}`);
  });
  lab.play();
}
