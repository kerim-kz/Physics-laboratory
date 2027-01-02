// Релятивистік динамика: сызықтық үдеткіштегі электрон (протон). Жылдамдық c-ға тек жақындайды, ал энергия мен импульс шексіз өседі
// (physics.js: relKin). Үдеткіштің дрейф-түтіктерінің ұзындығы β-ға пропорционал (Видерое үдеткіші: L = βλ/2) — бөлшек релятивистік
// болғанда түтіктер бірдей ұзындыққа ие болады. Алдыңғы «жарыс» жолында: жарық импульсі (c), нақты бөлшек және Ньютон болжамы.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { RELP, relKin } from '../physics.js';

const Y = TABLE_Y, AX = -0.62, AL = 1.2, NTUB = 8, VC = 0.32; // c ↔ 0,32 м/с көрнекі
export const meta = {
  title: 'Релятивистік бөлшек: жылдамдық, энергия, импульс',
  view: { target: new THREE.Vector3(-0.02, Y + 0.02, 0.0), r: 1.75, th: 0, ph: 0.9 },
  tip: 'Кинетикалық энергияны арттыр: Ньютон бойынша бөлшек жарықтан озып кетеді, шын мәнінде ол c-ға тек жақындайды',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'p', label: 'Бөлшек', value: 'e', options: Object.keys(RELP).map((k) => [k, RELP[k][0]]) },
    { type: 'range', key: 'lg', label: 'Кинетикалық энергия lg(E_k / эВ)', min: 3, max: 10, step: 0.1, value: 5.7, digits: 1 },
  ], () => update());
  const q = () => relKin(10 ** P.lg / 1e6, RELP[P.p][1]), Ek = () => 10 ** P.lg / 1e6;
  lab.readouts([
    { key: 'Ek', label: 'Кинетикалық энергия E_k', unit: 'МэВ', digits: 3 },
    { key: 'g', label: 'γ = 1 + E_k/(mc²)', digits: 3 },
    { key: 'b', label: 'Жылдамдық v/c', digits: 6 },
    { key: 'bn', label: 'Ньютон бойынша v/c = √(2E_k/m)/c', digits: 3 },
    { key: 'p', label: 'Импульс pc', unit: 'МэВ', digits: 3 },
    { key: 'E', label: 'Толық энергия E = γmc²', unit: 'МэВ', digits: 3 },
  ], () => { const s = q(); return { Ek: Ek(), g: s.g, b: s.b, bn: s.bn, p: s.pc, E: s.E }; });
  lab.charts();
  const chB = lab.chart({ title: 'Жылдамдықтың энергияға тәуелділігі', x: { label: 'lg(E_k / эВ)', min: 3, max: 10 }, y: { label: 'v/c', min: 0, max: 2 }, series: [{ name: 'c', color: '#e0a800', width: 1.5, dash: [6, 4] }, { name: 'Ньютон', color: '#7a3fb0', width: 2, dash: [5, 4] }, { name: 'салыстырмалылық теориясы', color: '#d2382b', width: 2.5 }, { name: 'қазір', color: '#1b2329', width: 0, dots: true }] });
  const chE = lab.chart({ title: 'Энергиялар (МэВ, логарифмдік шкала)', x: { label: '1 — E₀ = mc², 2 — E_k, 3 — E = γmc², 4 — pc', min: 0.5, max: 4.5 }, y: { label: 'lg(E / МэВ)', min: -3, max: 4.5 }, series: [{ name: 'мәні', color: '#1f5fd1', width: 0, dots: true }, { name: '', color: '#1f5fd1', width: 8 }] });
  lab.note('Тыныштықтағы бөлшектің энергиясы E₀ = mc² (электрон үшін 0,511 МэВ, протон үшін 938 МэВ). Үдетілген бөлшектің толық энергиясы E = γmc², мұндағы γ = 1/√(1 − v²/c²). Кинетикалық энергия E_k ≪ mc² болғанда Ньютон формуласы E_k = mv²/2 дұрыс. Ал E_k ≥ mc² болғанда жылдамдық c-ға тек асимптоталық түрде жақындайды: энергияны 10 есе арттырсақ та, жылдамдық сәл ғана өседі, ал импульс pc ≈ E болып өседі. Сондықтан ҮАК-тағы (Үлкен адрон коллайдері) протондардың энергиясы 6,5 ТэВ, бірақ жылдамдығы c-дан тек ~3 м/с кем. Дрейф-түтіктердің ұзындығы бөлшек жылдамдығына пропорционал: релятивистік бөлшек үшін олар бірдей.');

  // ---------- сызықтық үдеткіш ----------
  const base = new THREE.Mesh(new THREE.BoxGeometry(AL + 0.2, 0.03, 0.12), lab.MAT.painted(0x3a4249, 0.6)); base.position.set(AX + AL / 2, Y + 0.015, -0.16); lab.add(base);
  const tubeG = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, AL + 0.1, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xdfe9f2, transparent: true, opacity: 0.15, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide })); tubeG.rotation.z = Math.PI / 2; tubeG.position.set(AX + AL / 2, Y + 0.09, -0.16); lab.add(tubeG);
  lab.tag(tubeG, 'Сызықтық үдеткіш (вакуумдық құбыр, дрейф-түтіктер)', new THREE.Vector3(0, 0.07, 0.0)); 
  const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 24), lab.MAT.painted(0x5b6670, 0.5)); gun.rotation.z = Math.PI / 2; gun.position.set(AX - 0.06, Y + 0.09, -0.16); lab.add(gun);
  const tubes = Array.from({ length: NTUB }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 28), lab.MAT.metal('copper')); m.rotation.z = Math.PI / 2; lab.add(m); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.07, 8), lab.MAT.metal('steel')); lab.add(s); return { m, s }; });
  const rf = lab.tag(new THREE.Object3D(), '', new THREE.Vector3(AX + AL / 2, Y + 0.2, -0.16));
  const pb = new THREE.Mesh(new THREE.SphereGeometry(0.006, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff5a4a })); lab.add(pb);
  // ---------- «жарыс» жолы ----------
  const lanes = [['Жарық импульсі (c)', 0xffd400, 0.06], ['Бөлшек (шын мәнінде)', 0xff5a4a, 0.12], ['Ньютон болжамы', 0xa070d8, 0.18]].map(([name, col, z]) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(AL, 0.002, 0.03), new THREE.MeshStandardMaterial({ color: 0x2a3036, roughness: 0.8 })); strip.position.set(AX + AL / 2, Y + 0.001, z); lab.add(strip);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.01, 18, 12), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.7, transparent: true, opacity: name.startsWith('Ньютон') ? 0.7 : 1 })); lab.add(m);
    const t = lab.tag(new THREE.Object3D(), name, new THREE.Vector3(AX + 0.12, Y + 0.03, z));
    const trail = new THREE.Mesh(new THREE.BoxGeometry(1, 0.003, 0.006), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5 })); lab.add(trail);
    return { m, z, trail, t };
  });
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.03, 0.16), new THREE.MeshBasicMaterial({ color: 0xffffff })); fin.position.set(AX + AL, Y + 0.015, 0.12); lab.add(fin);
  const resT = lab.tag(fin, '', new THREE.Vector3(0.02, 0.05, 0.1));
  let t = 0;
  function update() {
    const s = q(), E = Ek(), mc2 = RELP[P.p][1];
    const bs = Array.from({ length: NTUB }, (_, i) => relKin((E * (i + 1)) / NTUB, mc2).b), sum = bs.reduce((a, b) => a + b, 0), gap = 0.012, scale = (AL - gap * (NTUB + 1)) / sum;
    let x = AX + gap; tubes.forEach((tb, i) => { const L = bs[i] * scale; tb.m.scale.y = L; tb.m.position.set(x + L / 2, Y + 0.09, -0.16); tb.s.position.set(x + L / 2, Y + 0.055, -0.16); x += L + gap; });
    rf.set(`түтік ұзындықтары ∝ β: ${fmt(bs[0], 2)} … ${fmt(bs[NTUB - 1], 3)}`);
    const rel = [], cl = []; for (let lg = 3; lg <= 10; lg += 0.05) { const r = relKin(10 ** lg / 1e6, mc2); rel.push([lg, r.b]); cl.push([lg, Math.min(2.2, r.bn)]); }
    chB.set(0, [[3, 1], [10, 1]]); chB.set(1, cl); chB.set(2, rel); chB.set(3, [[P.lg, s.b]]);
    const lg = (v) => Math.log10(v), pts = [[1, lg(mc2)], [2, lg(E)], [3, lg(s.E)], [4, lg(s.pc)]]; chE.set(0, pts); chE.set(1, pts.flatMap(([i, v]) => [[i, -3], [i, v], [NaN, NaN]]));
    t = 0;
  }
  lab.onStep((dt) => {
    t += dt; const s = q(), per = AL / VC; // жарық жолды осы уақытта өтеді
    const u = (t % (per * 1.6)) / per; // 0…1,6
    const sp = [1, s.b, s.bn];
    lanes.forEach((ln, i) => { const d = Math.min(1, u * sp[i]) * AL, x = AX + d; ln.m.position.set(x, Y + 0.012, ln.z); ln.trail.scale.x = Math.max(0.001, d); ln.trail.position.set(AX + d / 2, Y + 0.003, ln.z); });
    resT.set(u < 1.02 ? 'мәре' : s.bn > 1 ? `Ньютон бойынша бөлшек жарықтан ${fmt(s.bn, 2)} есе жылдам — бұл мүмкін емес!` : `v/c = ${fmt(s.b, 4)}`);
    // үдеткіштегі бөлшек
    const k = (t * 0.6) % 1; pb.position.set(AX + k * AL, Y + 0.09, -0.16);
  });
  lab.view('Үдеткіш', { target: new THREE.Vector3(0, Y + 0.09, -0.16), r: 0.7, th: 0, ph: 1.3 });
  update(); lab.play();
}
