// Жаңғырық (эхо): дыбыс кедергіден шағылып қайтады, s = v·t/2. Екі тәжірибе макетте: тауда айғайлау (ауадағы дыбыс, v = 331 + 0,6·t м/с)
// және кеменің эхолоты (теңіз суы, v ≈ 1500 м/с). Қашықтықтар макетке автоматты масштабпен түседі; импульс экранда ~4 с ұшады,
// ал секундомер нақты уақытты көрсетеді (2D нұсқамен бірдей).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { soundAir, echoDist } from '../physics.js';

export const meta = {
  title: 'Жаңғырық: дыбыстың шағылуы, s = vt/2',
  view: { target: new THREE.Vector3(0.05, TABLE_Y + 0.12, 0.08), r: 1.6, th: 0.12, ph: 1.2 },
  tip: '«Бастау» — дыбыс импульсі жіберіледі · жаңғырықтың қайтып келу уақыты бойынша қашықтықты есепте: s = vt/2',
};
const Y = TABLE_Y, BX = 1.3, BZ = 0.5;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Тәжірибе', value: 'cliff', options: [['cliff', 'Таудағы жаңғырық (ауа)'], ['sonar', 'Кеменің эхолоты (теңіз суы)']] },
    { type: 'range', key: 'd', label: 'Жартасқа дейінгі қашықтық', min: 50, max: 600, step: 10, value: 340, unit: 'м', digits: 0, when: (p) => p.mode === 'cliff' },
    { type: 'range', key: 'T', label: 'Ауаның температурасы', min: -30, max: 40, step: 5, value: 20, unit: '°C', digits: 0, when: (p) => p.mode === 'cliff' },
    { type: 'range', key: 'h', label: 'Теңіздің тереңдігі', min: 100, max: 3000, step: 100, value: 1200, unit: 'м', digits: 0, when: (p) => p.mode === 'sonar' },
  ], () => { lab.pause(); build(); init(); });
  const S = { t: 0, back: false };
  const v = () => (P.mode === 'cliff' ? soundAir(P.T) : 1500), dist = () => (P.mode === 'cliff' ? P.d : P.h), te = () => (2 * dist()) / v();
  lab.readouts([
    { key: 'v', label: 'Дыбыс жылдамдығы v', unit: 'м/с', digits: 0 },
    { key: 't', label: 'Уақыт (секундомер)', unit: 'с', digits: 3 },
    { key: 'te', label: 'Жаңғырықтың қайту уақыты', unit: 'с', digits: 3 },
    { key: 's', label: 'Есептелген қашықтық s = v·t / 2', unit: 'м', digits: 1 },
  ], () => ({ v: v(), t: S.t, te: S.back ? te() : null, s: S.back ? echoDist(v(), te()) : null }));
  lab.charts();
  const ch = lab.chart({ title: 'Импульстің көзден қашықтығы уақытқа тәуелді', x: { label: 't, с', min: 0, minSpan: 1 }, y: { label: 'x, м', min: 0, minSpan: 100 }, series: [{ name: 'x(t)', color: '#d2382b', width: 2 }] });
  const note = lab.note('');
  const root = new THREE.Group(); lab.add(root);
  const sw = I.stopwatch(); sw.group.position.set(-0.45, Y, 0.34); sw.group.rotation.y = 0.2; lab.add(sw.group);
  const pulse = new THREE.Group(); lab.add(pulse);
  const arcs = [0, 1, 2, 3].map((k) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.004, 6, 48, Math.PI * 0.55), new THREE.MeshBasicMaterial({ color: 0xd2382b, transparent: true, opacity: 0.9 - k * 0.2 })); pulse.add(m); return m; });
  let geo = null, scaleTag = null, mouthTag = null;
  function build() {
    root.clear(); if (scaleTag) scaleTag.hidden = true; if (mouthTag) mouthTag.hidden = true;
    const base = new THREE.Mesh(new THREE.BoxGeometry(BX, 0.02, BZ), lab.MAT.wood({ tone: [120, 86, 52] })); base.position.set(0, Y + 0.01, 0); root.add(base);
    if (P.mode === 'cliff') {
      const k = (BX - 0.35) / P.d; // м → макет
      const grass = new THREE.Mesh(new THREE.BoxGeometry(BX - 0.02, 0.004, BZ - 0.02), lab.MAT.painted(0x6e9a4a, 0.95)); grass.position.set(0, Y + 0.022, 0); root.add(grass);
      const x0 = -BX / 2 + 0.12, x1 = x0 + P.d * k;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 1), lab.MAT.painted(0x8a8076, 0.95)); rock.scale.set(0.4, 1.0, 1.1); rock.position.set(x1 + 0.065, Y + 0.13, 0); root.add(rock);
      const fig = new THREE.Group(); fig.position.set(x0, Y + 0.024, 0); root.add(fig);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.022, 4, 10), lab.MAT.painted(0xd2382b, 0.6)); body.position.y = 0.022; fig.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.007, 14, 10), lab.MAT.painted(0xe9c39b, 0.6)); head.position.y = 0.046; fig.add(head);
      mouthTag = lab.tag(fig, '«Ау-у!»', new THREE.Vector3(0, 0.08, 0));
      scaleTag = lab.tag(rock, `Жартасқа дейін ${P.d} м (макет 1 : ${Math.round(1 / k)})`, new THREE.Vector3(-0.1, 0.27, 0));
      geo = { x0, x1, y: Y + 0.07, dir: 1, k };
      note.textContent = 'Дыбыс кедергіге жетіп шағылады да, кері қайтады: толық жол 2s. Сондықтан s = v·t/2. Ауаның температурасы артса, дыбыс жылдамдығы артады: v ≈ 331 + 0,6·t (м/с). Адам жаңғырықты бастапқы дыбыстан бөлек есту үшін ол кемінде ≈ 0,1 с кешігуі керек — демек кедергі кемінде ≈ 17 м қашықта болуы тиіс.';
    } else {
      const k = 0.36 / P.h, depth = P.h * k;
      const water = new THREE.Mesh(new THREE.BoxGeometry(BX - 0.02, depth, BZ - 0.02), new THREE.MeshPhysicalMaterial({ color: 0x2c7bb8, transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false })); water.position.set(0, Y + 0.02 + depth / 2 + 0.02, 0); water.userData.shadow = false; root.add(water);
      const floorG = new THREE.PlaneGeometry(BX - 0.02, BZ - 0.02, 40, 12); floorG.rotateX(-Math.PI / 2); const a = floorG.attributes.position.array; for (let i = 0; i < a.length; i += 3) a[i + 1] = 0.01 * Math.sin(a[i] * 14) * Math.cos(a[i + 2] * 11); floorG.computeVertexNormals();
      const floor = new THREE.Mesh(floorG, lab.MAT.painted(0xc8b48a, 0.95)); floor.position.set(0, Y + 0.03, 0); root.add(floor);
      const ship = new THREE.Group(); ship.position.set(-0.15, Y + 0.04 + depth, 0); root.add(ship);
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.06), lab.MAT.painted(0x2b3138, 0.5)); ship.add(hull);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.045), lab.MAT.painted(0xf2f2f0, 0.5)); deck.position.set(0.02, 0.03, 0); ship.add(deck);
      mouthTag = lab.tag(ship, 'Эхолот', new THREE.Vector3(0, 0.07, 0));
      scaleTag = lab.tag(floor, `Тереңдігі ${P.h} м (макет 1 : ${Math.round(1 / k)})`, new THREE.Vector3(0.3, 0.02, 0.2));
      geo = { x0: Y + 0.04 + depth - 0.016, x1: Y + 0.035, sx: -0.15, dir: -1, k };
      note.textContent = 'Эхолот кеменің түбінен ультрадыбыс импульсін жібереді де, оның теңіз түбінен шағылып қайтқан уақытын өлшейді: h = v·t/2. Теңіз суында дыбыс ауадағыдан ≈ 4,4 есе жылдам (≈ 1500 м/с). Осы әдіспен теңіз түбінің картасы жасалады, балық үйірлері ізделеді.';
    }
    ch.config({ x: { label: 't, с', min: 0, max: Math.max(0.5, te() * 1.05) }, y: { label: P.mode === 'cliff' ? 'x, м' : 'тереңдік, м', min: 0, max: dist() * 1.05 } });
  }
  lab.onStep((dt) => {
    if (S.back) init();
    const T = te(); S.t = Math.min(T, S.t + (dt * T) / 4);
    const x = v() * S.t, pos = x <= dist() ? x : 2 * dist() - x; ch.push(0, S.t, pos);
    if (S.t >= T) { S.back = true; lab.pause(); }
  });
  lab.onFrame(() => {
    sw.set(S.t);
    const x = v() * S.t, going = x <= dist(), r = (going ? x : 2 * dist() - x) * geo.k;
    pulse.visible = S.t > 0 && !S.back;
    arcs.forEach((m, i) => {
      const rr = Math.max(0.002, (going ? r : dist() * geo.k - r) - i * 0.012); m.scale.set(rr, rr, 1); m.material.color.setHex(going ? 0xd2382b : 0x1f5fd1); m.visible = rr > 0.004;
      if (P.mode === 'cliff') { m.rotation.set(0, 0, going ? -Math.PI * 0.275 : Math.PI - Math.PI * 0.275); m.position.set(going ? geo.x0 : geo.x1, geo.y, 0); }
      else { m.rotation.set(0, 0, going ? -Math.PI / 2 - Math.PI * 0.275 : Math.PI / 2 - Math.PI * 0.275); m.position.set(geo.sx, going ? geo.x0 : geo.x1, 0); }
    });
    if (mouthTag) { mouthTag.hidden = !(S.t > 0 && S.t < te() * 0.15) && !S.back; mouthTag.set(S.back ? (P.mode === 'cliff' ? '«…у-у!» (жаңғырық)' : `Шағылған сигнал қайтты: ${fmt(te(), 3)} с`) : P.mode === 'cliff' ? '«Ау-у!»' : 'Импульс жіберілді'); }
  });
  function init() { S.t = 0; S.back = false; ch.clear(); }
  lab.onReset(init);
  build(); init();
}
