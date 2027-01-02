// Тамшылатқышы бар арбаша: тамшылар тең уақыт аралығында (0,5 с) тамып, үстелдегі қағаз жолаққа із қалдырады.
// Бірқалыпты қозғалыста іздер арасы бірдей, үдемелі қозғалыста — артады, баяулағанда — азаяды. Тамшы арбашаның жылдамдығымен
// бірге ұшып шығады да, еркін түседі (h = 9 см, t = √(2h/g) ≈ 0,14 с). Үдеулер 2D нұсқамен бірдей: +0,02 м/с² немесе 1,1 м-де тоқтайтын тежелу.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';

export const meta = {
  title: 'Тамшылатқышы бар арбаша: қозғалыс түрін анықтау',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.05, 0.02), r: 1.2, th: 0, ph: 0.95 },
  tip: '«Бастау» бас: тамшылар әр 0,5 с сайын тамады · іздердің арақашықтығын сызғышпен өлшеп, қозғалыс түрін анықта',
};
const Y = TABLE_Y, DT = 0.5, X0 = -0.6, HD = 0.09, G = 9.81;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Қозғалыс түрі', value: 'uniform', options: [['uniform', 'Бірқалыпты'], ['acc', 'Жылдамдайды'], ['dec', 'Баяулайды']] },
    { type: 'range', key: 'v', label: 'Бастапқы жылдамдық', min: 0.05, max: 0.3, step: 0.01, value: 0.12, unit: 'м/с', digits: 2 },
  ], () => { lab.pause(); init(); });
  const S = { t: 0, x: 0, v: 0, next: 0, drops: [], fall: [], done: false };
  const acc = () => (P.mode === 'acc' ? 0.02 : P.mode === 'dec' ? -(P.v * P.v) / (2 * 1.1) : 0);
  lab.readouts([
    { key: 't', label: 'Уақыт', unit: 'с', digits: 1 },
    { key: 'n', label: 'Тамшылар саны', digits: 0 },
    { key: 'last', label: 'Соңғы екі із арасы', unit: 'см', digits: 1 },
    { key: 'v', label: 'Арбашаның жылдамдығы', unit: 'м/с', digits: 3 },
    { key: 'a', label: 'Үдеу a', unit: 'м/с²', digits: 3 },
  ], () => { const d = S.drops, n = d.length; return { t: S.t, n, last: n > 1 ? (d[n - 1] - d[n - 2]) * 100 : null, v: S.v, a: acc() }; });
  lab.charts();
  const ch = lab.chart({ title: 'Көрші іздер арасындағы қашықтық', x: { label: 'аралық нөмірі', min: 0, max: 20 }, y: { label: 'Δx, см', min: 0, minSpan: 8 }, series: [{ name: 'Δx', color: '#1f6feb', width: 2, dots: true }] });
  lab.note('Тамшылар бірдей уақыт аралығында тамады, сондықтан іздер арасы арбашаның сол уақыт ішіндегі орын ауыстыруына тең: Δx = v·Δt. Іздер арасы бірдей — бірқалыпты қозғалыс; біртіндеп артады — жылдамдайды; кемиді — баяулайды. Бірқалыпты үдемелі қозғалыста көрші аралықтардың айырмасы тұрақты: Δx₂ − Δx₁ = a·Δt².');

  // ---------- қағаз жолақ және сызғыш ----------
  const paperT = lab.MAT.drawTexture(2048, 128, (c, w, h) => { c.fillStyle = '#f7f4ea'; c.fillRect(0, 0, w, h); });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.06), new THREE.MeshStandardMaterial({ map: paperT.tex, roughness: 0.9 })); paper.rotation.x = -Math.PI / 2; paper.position.set(X0 + 0.6, Y + 0.0008, 0.07); lab.add(paper);
  const rw = new THREE.Group(); rw.rotation.x = -Math.PI / 2; rw.position.set(X0, Y + 0.0025, 0.115); lab.add(rw);
  const ru = I.ruler({ length: 1.2, width: 0.03, vertical: false }); rw.add(ru.group);
  const inkMark = (x) => { const c = paperT.canvas.getContext('2d'), px = ((x - (X0 - 0.025)) / 1.25) * 2048; c.fillStyle = 'rgba(30,70,170,.85)'; c.beginPath(); c.ellipse(px, 64, 9, 11, 0, 0, 7); c.fill(); paperT.tex.needsUpdate = true; };
  // ---------- рельс және арбаша ----------
  const rail = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.008, 0.1), lab.MAT.metal('aluminum')); rail.position.set(X0 + 0.6, Y + 0.004, -0.02); lab.add(rail);
  const cart = I.cart(); lab.add(cart.group);
  const dropper = new THREE.Group(); cart.group.add(dropper);
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 24), new THREE.MeshPhysicalMaterial({ color: 0xdfeff5, transparent: true, opacity: 0.45, roughness: 0.05 })); bottle.position.set(0, cart.topY + 0.03, 0.045); dropper.add(bottle);
  const ink = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.04, 20), new THREE.MeshStandardMaterial({ color: 0x1e46aa, transparent: true, opacity: 0.8 })); ink.position.set(0, cart.topY + 0.022, 0.045); dropper.add(ink);
  const armB = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.006, 0.06), lab.MAT.metal('steel')); armB.position.set(0, cart.topY + 0.002, 0.03); dropper.add(armB);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.05, 8), new THREE.MeshPhysicalMaterial({ color: 0xdfeff5, transparent: true, opacity: 0.6 })); tube.position.set(0, cart.topY - 0.02, 0.07); dropper.add(tube);
  lab.tag(bottle, 'Тамшылатқыш', new THREE.Vector3(0, 0.06, 0));
  const NF = 10, fm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0025, 10, 8), new THREE.MeshStandardMaterial({ color: 0x1e46aa, roughness: 0.2 }), NF); fm.frustumCulled = false; lab.add(fm);
  const dummy = new THREE.Object3D(), yTip = () => cart.group.position.y + cart.topY - 0.045;
  lab.onStep((dt) => {
    if (S.done) init();
    const a = acc(); S.t += dt; const v0 = S.v; S.v = Math.max(0, S.v + a * dt); const dx = ((v0 + S.v) / 2) * dt; S.x += dx; cart.roll(dx);
    // тамшы дәл t = next мезетінде бөлінеді (кадр аралығына тәуелсіз): сол мезеттегі x пен v кері есептеледі
    while (S.t >= S.next && S.x < 1.15) { const lag = S.t - S.next, vr = Math.max(0, S.v - a * lag), xr = S.x - S.v * lag + (a * lag * lag) / 2; S.fall.push({ tr: S.next, x: xr, vx: vr, y0: yTip() }); S.next += DT; }
    S.fall = S.fall.filter((d) => {
      const tf = Math.sqrt((2 * (d.y0 - Y)) / G);
      if (S.t - d.tr >= tf) { const xl = d.x + d.vx * tf; S.drops.push(xl); inkMark(X0 + xl); const n = S.drops.length; if (n > 1) ch.push(0, n - 1, (S.drops[n - 1] - S.drops[n - 2]) * 100); return false; }
      return true;
    });
    if ((S.x > 1.15 || (P.mode === 'dec' && S.v < 0.002)) && S.fall.length === 0) { S.done = true; lab.pause(); }
  });
  lab.onFrame(() => {
    cart.group.position.set(X0 + S.x, Y + 0.008, -0.02 - 0.0);
    S.fall.forEach((d, i) => { const u = Math.max(0, S.t - d.tr); dummy.position.set(X0 + d.x + d.vx * u, d.y0 - (G * u * u) / 2, 0.07); dummy.updateMatrix(); fm.setMatrixAt(i, dummy.matrix); });
    fm.count = S.fall.length; fm.instanceMatrix.needsUpdate = true;
  });
  function init() {
    S.t = 0; S.x = 0; S.v = P.v; S.next = 0; S.drops = []; S.fall = []; S.done = false; ch.clear();
    const c = paperT.canvas.getContext('2d'); c.fillStyle = '#f7f4ea'; c.fillRect(0, 0, 2048, 128); paperT.tex.needsUpdate = true;
  }
  lab.onReset(init);
  lab.view('Жолақ (жоғарыдан)', { target: new THREE.Vector3(0, Y, 0.08), r: 0.9, th: 0, ph: 0.05 });
  init();
}
