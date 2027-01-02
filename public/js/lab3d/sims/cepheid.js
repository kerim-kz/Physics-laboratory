// Цефеидалар: жарқырауы периодты өзгеретін айнымалы жұлдыздар — «стандарт шырақтар». Үстелде — пульсацияланатын жұлдыз моделі
// (масштабсыз), телескоп және фотометр. Период — жарқырау тәуелділігі (V жолағы, Benedict т.б., 2007): M = −2,43(lg P − 1) − 4,05.
// Қашықтық: m − M = 5 lg r − 5. Жорамалдар: жарықтылық қисығы — тез жарқырап, баяу сөнетін типтік пішін, амплитудасы 0,8 шама,
// жұлдыз радиусы ±8 % өзгереді; жұлдызаралық жұтылу ескерілмейді. Уақыт: 1 тәулік = 0,25 с.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { cepheidM, distanceFromModulus } from '../physics.js';

export const meta = {
  title: 'Цефеидалар: период — жарқырау тәуелділігі және қашықтық',
  view: { target: new THREE.Vector3(0.03, TABLE_Y + 0.2, 0.0), r: 1.15, th: 0.0, ph: 1.25 },
  tip: '«Бастау» — жұлдыз пульсацияланады · жарықтылық қисығынан периодты өлшеп, M-ді тап, содан кейін қашықтықты есепте',
};
const Y = TABLE_Y, DAY = 0.25, AMP = 0.8, SC = new THREE.Vector3(-0.25, Y + 0.3, -0.05);
const shape = (ph) => { ph -= Math.floor(ph); return ph < 0.25 ? 1 - ph / 0.25 : (ph - 0.25) / 0.75; }; // 0 — ең жарық, 1 — ең сөнік (орташасы 0,5)

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'P', label: 'Цефеиданың периоды P', min: 2, max: 50, step: 1, value: 10, unit: 'тәулік', digits: 0 },
    { type: 'range', key: 'r', label: 'Нақты қашықтық (жасырын тексеру үшін)', min: 100, max: 50000, step: 100, value: 2000, unit: 'пк', digits: 0 },
    { type: 'check', key: 'show', label: 'Нақты қашықтықты көрсету', value: false },
  ], changed);
  const S = { t: 0, peaks: [], prev: [0, 0], Pm: null };
  const mean = () => cepheidM(P.P) + 5 * Math.log10(P.r) - 5;
  const mNow = () => mean() + AMP * (shape(S.t / P.P) - 0.5);
  lab.readouts([
    { key: 'mn', label: 'Фотометр: көрінерлік шама m', digits: 2 },
    { key: 'Pm', label: 'Жарықтылық қисығынан өлшенген период', unit: 'тәулік', digits: 1 },
    { key: 'M', label: 'Абсолют жұлдыздық шама M (P—L тәуелділігі)', digits: 2 },
    { key: 'm', label: 'Орташа көрінерлік шама m̄', digits: 2 },
    { key: 'd', label: 'Есептелген қашықтық r = 10^((m̄ − M + 5)/5)', unit: 'пк', digits: 0 },
    { key: 'L', label: 'Жарқырау (Күннің жарқырауымен, M☉ = 4,83)', digits: 0 },
    { key: 'rr', label: 'Нақты қашықтық', unit: 'пк', digits: 0 },
  ], () => { const M = cepheidM(P.P), m = mean(); return { mn: mNow(), Pm: S.Pm, M, m, d: distanceFromModulus(m, M), L: 10 ** ((4.83 - M) / 2.5), rr: P.show ? P.r : null }; });
  lab.charts();
  const ch1 = lab.chart({ title: 'Жарықтылық қисығы (шама кіші болса — жарығырақ)', x: { label: 't, тәулік', min: 0, window: 100 }, y: { label: 'm', minSpan: 1.2 }, series: [{ name: 'm(t)', color: '#d4531a', width: 2 }] });
  const ch2 = lab.chart({ title: 'Период — жарқырау тәуелділігі', x: { label: 'lg P (P — тәулікпен)', min: 0.2, max: 1.8 }, y: { label: 'M', min: -8, max: -1 }, series: [{ name: 'M = −2,43(lg P − 1) − 4,05', color: '#1f6feb', width: 2 }, { name: 'Осы цефеида', color: '#d2382b', dots: true, width: 0 }] });
  lab.note('Цефеиданың периоды неғұрлым ұзақ болса, оның жарқырауы (абсолют шамасы) соғұрлым үлкен. Сондықтан периодты өлшеу арқылы M-ді табамыз, ал бақыланатын орташа шамамен m̄ салыстырып, қашықтықты есептейміз: r = 10^((m̄ − M + 5)/5) пк. Э. Хаббл осы әдіспен Андромеда тұманы біздің Галактикадан тыс екенін дәлелдеді.');

  // ---------- жұлдыз моделі ----------
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, SC.y - Y - 0.08, 16), lab.MAT.metal('chrome')); stand.position.set(SC.x, (Y + SC.y - 0.08) / 2, SC.z); lab.add(stand);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 40), lab.MAT.painted(0x1d232a, 0.4)); foot.position.set(SC.x, Y + 0.01, SC.z); lab.add(foot);
  const starM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe2a8, emissiveIntensity: 1.5 });
  const star = new THREE.Mesh(new THREE.SphereGeometry(0.07, 48, 32), starM); star.position.copy(SC); lab.add(star);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffd080, transparent: true, opacity: 0.15, depthWrite: false })); halo.position.copy(SC); lab.add(halo);
  const sl = new THREE.PointLight(0xffe0b0, 1, 1.5, 1.5); sl.position.copy(SC); lab.scene.add(sl);
  lab.tag(star, 'Цефеида моделі (масштабсыз)', new THREE.Vector3(0, 0.13, 0));
  // ---------- телескоп және фотометр ----------
  const tel = new THREE.Group(); tel.position.set(0.3, Y, -0.12); lab.add(tel);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2, l = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.24, 10), lab.MAT.metal('aluminum')); l.position.set(0.05 * Math.cos(a), 0.11, 0.05 * Math.sin(a)); l.rotation.set(0.2 * Math.sin(a), 0, -0.2 * Math.cos(a)); tel.add(l); }
  const mount = new THREE.Group(); mount.position.set(0, 0.23, 0); tel.add(mount);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 32), lab.MAT.painted(0xeeeeee, 0.35)); tube.rotation.z = Math.PI / 2; mount.add(tube);
  const dew = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 32, 1, true), lab.MAT.painted(0x222222, 0.5)); dew.rotation.z = Math.PI / 2; dew.position.x = -0.17; mount.add(dew);
  const cam = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), lab.MAT.painted(0x2f3a44, 0.4)); cam.position.x = 0.175; mount.add(cam);
  const aim = SC.clone().sub(new THREE.Vector3(0.3, Y + 0.23, -0.12)); mount.rotation.y = Math.atan2(aim.z, -aim.x); mount.rotation.z = -Math.atan2(aim.y, Math.hypot(aim.x, aim.z));
  lab.tag(cam, 'Телескоп + фотометр (ПЗС камера)', new THREE.Vector3(0.0, 0.06, 0));
  const disp = I.multimeter({ unit: 'm', color: 0x3a7bd5 }); disp.group.position.set(0.3, Y, 0.16); disp.group.rotation.y = -0.3; lab.add(disp.group);
  lab.tag(disp.group, 'Фотометр: көрінерлік шама', new THREE.Vector3(0, 0.1, 0));
  const w = I.wire({ color: 0x222222, radius: 0.0015 }); lab.add(w.group); lab.scene.updateMatrixWorld(true); w.set(cam.getWorldPosition(new THREE.Vector3()), disp.terms[0].getWorldPosition(new THREE.Vector3()), Y);
  const hot = new THREE.Color(0xfff4e6), cool = new THREE.Color(0xffc27a), tmp = new THREE.Color();

  function theory() { const l = []; for (let i = 0; i <= 40; i++) { const lg = 0.2 + (i / 40) * 1.6; l.push([lg, cepheidM(10 ** lg)]); } ch2.set(0, l); ch2.set(1, [[Math.log10(P.P), cepheidM(P.P)]]); }
  lab.onStep((dt) => {
    S.t += dt / DAY; const m = mNow(); ch1.push(0, S.t, m);
    // период: жарықтықтың максимумдарын (m минимумы) тіркеу
    const [a, b] = S.prev; if (b < a && b <= m && S.t > 0.05) { S.peaks.push(S.t - dt / DAY); if (S.peaks.length > 4) S.peaks.shift(); if (S.peaks.length >= 2) S.Pm = (S.peaks[S.peaks.length - 1] - S.peaks[0]) / (S.peaks.length - 1); }
    S.prev = [b, m];
  });
  lab.onFrame(() => {
    const f = shape(S.t / P.P); // 0 — максимум
    const rr = 1 + 0.08 * Math.sin(2 * Math.PI * (S.t / P.P - 0.3)); star.scale.setScalar(rr); // радиус ±8 %, максимумы жарқыраудан кейін
    const flux = 10 ** (-0.4 * AMP * (f - 0.5)); starM.emissiveIntensity = 1.1 * flux; sl.intensity = 0.9 * flux; halo.material.opacity = 0.1 + 0.08 * flux;
    tmp.copy(cool).lerp(hot, 1 - f); starM.emissive.copy(tmp); halo.material.color.copy(tmp);
    disp.show(fmt(mNow(), 2));
  });
  function init() { S.t = 0; S.peaks = []; S.prev = [mNow(), mNow()]; S.Pm = null; ch1.clear(); theory(); }
  function changed(key) { if (key === 'show') return; init(); }
  lab.onReset(init);
  lab.view('Жұлдыз', { target: SC.clone(), r: 0.5, th: 0.3, ph: 1.4 });
  init();
}
