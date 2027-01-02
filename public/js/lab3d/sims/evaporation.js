// Булану және конденсация. Ашық ыдыстан молекулалар ұшып шығады; жабық ыдыста бу қанығады (ұшып шыққан және қайта оралған
// молекулалар саны теңеледі — динамикалық тепе-теңдік). Желдің, температураның әсері. Ұшып шығу жиілігі қаныққан бу қысымына
// пропорционал (Антуан теңдеуі); молекулалар саны — шартты (бір шар — өте көп нақты молекула).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { psatWater } from '../physics.js';

export const meta = {
  title: 'Булану және конденсация: қаныққан бу',
  view: { target: new THREE.Vector3(0.05, TABLE_Y + 0.13, 0), r: 0.7, th: 0.2, ph: 1.32 },
  tip: 'Ыдысты жауып, бу молекулаларының санын бақыла: біраз уақыттан кейін бу қаныққан болады · желдеткішті қосып көр',
};
const Y = TABLE_Y, MAXM = 400;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'T', label: 'Судың температурасы', min: 5, max: 90, step: 1, value: 40, unit: '°C', digits: 0 },
    { type: 'check', key: 'lid', label: 'Ыдыстың қақпағы жабық', value: false },
    { type: 'check', key: 'wind', label: 'Жел (желдеткіш)', value: false },
  ], () => {});
  const S = { v: [], t: 0, o: 0, b: 0, ro: 0, rb: 0, lvl: 1, tt: 0 };
  lab.readouts([
    { key: 'n', label: 'Су үстіндегі бу молекулалары (модельде)', digits: 0 },
    { key: 'out', label: 'Ұшып шыққан / секундына', digits: 1 },
    { key: 'back', label: 'Қайта оралған / секундына', digits: 1 },
    { key: 'st', label: 'Будың күйі' },
    { key: 'ps', label: 'Қаныққан будың қысымы pₛ(t)', unit: 'кПа', digits: 2 },
  ], () => { const sat = P.lid && S.rb > S.ro * 0.8; return { n: S.v.length, out: S.ro, back: S.rb, st: P.lid ? (sat ? 'қаныққан (динамикалық тепе-теңдік)' : 'қанықпаған') : 'қанықпаған (бу кетіп жатыр)', ps: psatWater(P.T) }; });
  lab.charts();
  const ch = lab.chart({ title: 'Бу молекулаларының саны және алмасу жиіліктері', x: { label: 't, с', min: 0, minSpan: 30 }, y: { label: 'саны', min: 0, minSpan: 20 }, series: [{ name: 'су үстіндегі бу', color: '#2f7fd1', width: 2 }, { name: 'ұшып шыққан/с', color: '#d2382b', width: 1.5 }, { name: 'оралған/с', color: '#1d7a45', width: 1.5 }] });
  lab.note('Сұйықтың бетіндегі ең шапшаң молекулалар тартылыс күшін жеңіп ұшып шығады — булану кез келген температурада жүреді, бірақ температура артса жылдамдайды. Ашық ыдыста бу кетіп, су азаяды; жел буды алып кетіп, булануды күшейтеді. Жабық ыдыста бу молекулаларының бір бөлігі суға қайта оралады (конденсация); ұшып шығу мен оралу теңескенде бу қаныққан болады. Қаныққан будың қысымы тек температураға тәуелді.');

  // ---------- ыдыс ----------
  const bk = I.beaker('low', { r: 0.06, h: 0.16, vmax: 1500, step: 50, big: 500, midStep: 250 }); bk.group.position.set(0, Y, 0); lab.add(bk.group);
  const R = bk.r, H = bk.h, W0 = 0.05; // судың бастапқы деңгейі
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.008, R + 0.008, 0.005, 40), new THREE.MeshPhysicalMaterial({ color: 0xe8f2f3, transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false })); lid.position.set(0, Y + H + 0.004, 0); lab.add(lid);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.008, 16, 12), lab.MAT.plastic(0x333333)); knob.position.set(0, Y + H + 0.011, 0); lab.add(knob);
  const lidTag = lab.tag(lid, 'Шыны қақпақ', new THREE.Vector3(0, 0.03, 0));
  // термометр
  const thermo = new THREE.Group(); thermo.position.set(R * 0.55, Y + 0.02, -R * 0.4); lab.add(thermo);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.2, 10), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 })); tube.position.y = 0.1; thermo.add(tube);
  const bulbT = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 12, 10), new THREE.MeshStandardMaterial({ color: 0xd2382b })); thermo.add(bulbT);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0014, 1, 8), new THREE.MeshStandardMaterial({ color: 0xd2382b })); thermo.add(col);
  const tTag = lab.tag(tube, '', new THREE.Vector3(0.03, 0.1, 0));
  // желдеткіш
  const fan = new THREE.Group(); fan.position.set(-0.19, Y, 0); lab.add(fan);
  const fbase = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.012, 30), lab.MAT.plastic(0xeef1f3)); fbase.position.y = 0.006; fan.add(fbase);
  const fpost = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.17, 12), lab.MAT.metal('chrome')); fpost.position.y = 0.09; fan.add(fpost);
  const rotor = new THREE.Group(); rotor.position.set(0.012, 0.18, 0); fan.add(rotor);
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.05, 0.016), lab.MAT.plastic(0x2f6fd1)); b.position.y = 0.026; const p = new THREE.Group(); p.rotation.x = (i * Math.PI) / 2; b.rotation.y = 0.4; p.add(b); rotor.add(p); }
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.002, 6, 40), lab.MAT.metal('chrome')); guard.rotation.y = Math.PI / 2; guard.position.set(0.012, 0.18, 0); fan.add(guard);
  lab.tag(guard, 'Желдеткіш', new THREE.Vector3(0, 0.07, 0));
  // молекулалар
  const mm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0028, 10, 8), new THREE.MeshStandardMaterial({ color: 0x5fb0ff, emissive: 0x1a4a80, emissiveIntensity: 0.4 }), MAXM); mm.frustumCulled = false; mm.count = 0; lab.add(mm);
  const dummy = new THREE.Object3D();
  const lvl = () => W0 * S.lvl;
  lab.onStep((dt) => {
    const rate = psatWater(P.T) * 2.2; // 2D-мен бірдей: молекула/с = 2,2·pₛ (кПа)
    S.t += dt; S.tt += dt;
    for (let k = Math.floor(rate * dt + Math.random()); k > 0 && S.v.length < MAXM; k--) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.9; S.v.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0, vx: (Math.random() - 0.5) * 0.4, vz: (Math.random() - 0.5) * 0.4, vy: 0.3 + Math.random() * 0.4 }); S.o++; }
    const sp = 0.6 + P.T / 60, top = (H - lvl()) / H; // y — судан ыдыс жиегіне дейінгі салыстырмалы биіктік (1 = жиек)
    for (const m of S.v) {
      m.x += (m.vx + (P.wind && !P.lid && m.y > top * 0.6 ? 0.9 : 0)) * dt * sp; m.z += m.vz * dt * sp; m.y += m.vy * dt * sp;
      if (Math.random() < 0.05) { m.vx += (Math.random() - 0.5) * 0.6; m.vz += (Math.random() - 0.5) * 0.6; m.vy += (Math.random() - 0.5) * 0.6; }
      const rr = Math.hypot(m.x, m.z);
      if (m.y < top && rr > 0.97) { m.x *= 0.97 / rr; m.z *= 0.97 / rr; const nx = m.x / rr, nz = m.z / rr, vn = m.vx * nx + m.vz * nz; m.vx -= 2 * vn * nx; m.vz -= 2 * vn * nz; }
      if (P.lid && m.y > top * 0.98) { m.y = top * 0.98; m.vy = -Math.abs(m.vy); }
      if (m.y < 0) m.dead = 'back';
      if (!P.lid && (m.y > top + 0.6 || rr > 2.2)) m.dead = 'gone';
    }
    S.v = S.v.filter((m) => { if (m.dead === 'back') S.b++; return !m.dead; });
    if (!P.lid) S.lvl = Math.max(0.3, S.lvl - dt * rate * 0.00008);
    if (S.tt > 1) { S.ro = S.ro * 0.9 + S.o * 0.1; S.rb = S.rb * 0.9 + S.b * 0.1; S.o = 0; S.b = 0; S.tt = 0; ch.push(0, S.t, S.v.length); ch.push(1, S.t, S.ro); ch.push(2, S.t, S.rb); }
  });
  lab.onFrame((dt) => {
    bk.setLevel(lvl());
    const wy = Y + bk.wall + lvl(), span = Y + H - wy;
    S.v.forEach((m, i) => { dummy.position.set(m.x * R, wy + m.y * span, m.z * R); dummy.updateMatrix(); mm.setMatrixAt(i, dummy.matrix); });
    mm.count = S.v.length; mm.instanceMatrix.needsUpdate = true;
    lid.visible = knob.visible = P.lid; lidTag.hidden = !P.lid;
    rotor.rotation.x += (P.wind ? 25 : 0) * dt;
    const L = 0.02 + (P.T / 100) * 0.16; col.scale.y = L; col.position.y = L / 2;
    tTag.set(`t = ${P.T} °C`);
  });
  lab.onReset(() => { S.v = []; S.t = 0; S.o = 0; S.b = 0; S.ro = 0; S.rb = 0; S.lvl = 1; S.tt = 0; ch.clear(); });
  lab.play();
}
