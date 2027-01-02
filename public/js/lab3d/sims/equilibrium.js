// Тепе-теңдік түрлері: ойыс бетте (орнықты), дөңес бетте (орнықсыз), жазық бетте (талғаусыз) тұрған шар. Шарды итеріп,
// потенциалдық энергия графигімен байланыстыр. Бет пішіні y = ±K·x² (K = 0,6 1/м), шар — материалдық нүкте, әлсіз кедергі 0,15 1/с (2D-мен бірдей).
// Макет 1 : 5 (бет ені 2,2 м).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { skateStep } from '../physics.js';

export const meta = {
  title: 'Тепе-теңдік түрлері: орнықты, орнықсыз, талғаусыз',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.12, 0), r: 0.85, th: 0, ph: 1.35 },
  tip: '«Итеру» батырмасын бас · шар тепе-теңдік күйіне қайта орала ма? Потенциалдық энергия графигімен байланыстыр',
};
const Y = TABLE_Y + 0.13, g = 9.81, KK = 0.6, SC = 0.2;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'type', label: 'Беттің пішіні', value: 'stable', options: [['stable', 'Ойыс (орнықты тепе-теңдік)'], ['unstable', 'Дөңес (орнықсыз тепе-теңдік)'], ['neutral', 'Жазық (талғаусыз тепе-теңдік)']] },
    { type: 'button', key: 'push', label: 'Итеру' },
  ], (k) => { if (k === 'push') { S.u += 0.35; lab.play(); } else { S.x = 0; S.u = 0; build(); ch.clear(); plotEp(); } });
  const S = { x: 0, u: 0, t: 0 };
  const f = () => { const s = P.type === 'stable' ? 1 : P.type === 'unstable' ? -1 : 0; return { y: (x) => s * KK * x * x, d: (x) => 2 * s * KK * x, dd: () => 2 * s * KK }; };
  lab.readouts([
    { key: 'x', label: 'Ығысу x', unit: 'см', digits: 1 },
    { key: 'Ep', label: 'Eₚ = mgy (m = 1 кг)', unit: 'Дж', digits: 3 },
    { key: 'kind', label: 'Тепе-теңдік' },
  ], () => ({ x: S.x * 100, Ep: g * f().y(S.x), kind: P.type === 'stable' ? 'орнықты: Eₚ — минимум' : P.type === 'unstable' ? 'орнықсыз: Eₚ — максимум' : 'талғаусыз: Eₚ = const' }));
  lab.charts();
  const ch = lab.chart({ title: 'Потенциалдық энергия Eₚ(x) және шардың орны', x: { label: 'x, м', min: -1.1, max: 1.1 }, y: { label: 'Eₚ, Дж', min: -8, max: 8 }, series: [{ name: 'Eₚ(x)', color: '#7a3fb0', width: 2 }, { name: 'шар', color: '#d2382b', width: 0, dots: true }] });
  const plotEp = () => { const pts = []; for (let x = -1.1; x <= 1.101; x += 0.04) pts.push([x, g * f().y(x)]); ch.set(0, pts); };
  lab.note('Тепе-теңдік күйінде денеге әсер ететін күштердің қорытқысы нөлге тең. Орнықты тепе-теңдікте потенциалдық энергия минимум: ауытқыған денені қайтарушы күш пайда болады. Орнықсызда Eₚ максимум: кішкене ауытқудың өзі дененің одан әрі алыстауына әкеледі. Талғаусызда Eₚ тұрақты: дене кез келген жаңа орнында тепе-теңдікте қалады.');

  const surf = new THREE.Group(); lab.add(surf);
  const woodM = lab.MAT.wood({ tone: [180, 130, 80] });
  function build() {
    surf.children.forEach((c) => c.geometry && c.geometry.dispose()); surf.clear();
    const F = f(), sh = new THREE.Shape(), lo = -0.13;
    sh.moveTo(-1.1 * SC, lo); for (let x = -1.1; x <= 1.1001; x += 0.02) sh.lineTo(x * SC, F.y(x) * SC); sh.lineTo(1.1 * SC, lo); sh.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false, curveSegments: 4 }), woodM); m.position.set(0, Y, -0.04); surf.add(m);
    const stopM = lab.MAT.painted(0x3a4249, 0.5);
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.03, 0.08), stopM); st.position.set(s * 1.1 * SC, Y + F.y(1.1) * SC + 0.015, 0); surf.add(st); }
  }
  const R0 = 0.012;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R0, 32, 20), lab.MAT.metal('steel')); lab.add(ball);
  const gArr = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 0.05, 0xd2382b, 0.01, 0.007); lab.add(gArr);
  const nArr = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 0.05, 0x1f5fd1, 0.01, 0.007); lab.add(nArr);
  const rArr = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 0.05, 0x1d7a45, 0.01, 0.007); lab.add(rArr);
  lab.tag(gArr, 'mg', new THREE.Vector3(0.012, -0.04, 0)); lab.tag(nArr, 'N', new THREE.Vector3(0.01, 0.045, 0)); const rT = lab.tag(rArr, 'Қорытқы', new THREE.Vector3(0, 0.02, 0));
  lab.onStep((dt) => {
    const n = 10, h = dt / n, F = f();
    for (let i = 0; i < n; i++) { const r = skateStep(F, S.x, S.u, 0.15, h, g); S.x = r.x; S.u = r.u; }
    if (Math.abs(S.x) > 1.1) { S.x = Math.sign(S.x) * 1.1; S.u = 0; }
  });
  lab.onFrame(() => {
    const F = f(), s = F.d(S.x), nl = Math.sqrt(1 + s * s), nx = -s / nl, ny = 1 / nl;
    const px = S.x * SC + nx * R0, py = Y + F.y(S.x) * SC + ny * R0; ball.position.set(px, py, 0); ball.rotation.z = -S.x * SC / R0;
    gArr.position.set(px, py, 0.015); nArr.position.set(px, py, 0.015); nArr.setDirection(new THREE.Vector3(nx, ny, 0)); nArr.setLength(0.05 * ny, 0.01, 0.007);
    const rx = -ny * nx * 0.05, ry = (ny * ny - 1) * 0.05, rl = Math.hypot(rx, ry); // N + mg (масштабпен)
    rArr.visible = rl > 0.003; rT.hidden = !rArr.visible; if (rArr.visible) { rArr.position.set(px, py, 0.015); rArr.setDirection(new THREE.Vector3(rx / rl, ry / rl, 0)); rArr.setLength(Math.max(0.012, rl * 2), 0.01, 0.007); }
    ch.set(1, [[S.x, g * F.y(S.x)]]);
  });
  lab.onReset(() => { S.x = 0; S.u = 0; ch.clear(); plotEp(); });
  build(); plotEp();
}
