// Ядролық реактор (бассейн типті зерттеу реакторының қимасы): басқарушы стерженьдер көбею коэффициентін k өзгертеді.
// k = 1 — тұрақты қуат, k > 1 — қуат өседі, k < 1 — реакция өшеді. Температура өссе k азаяды (теріс кері байланыс).
// Модель сапалық (physics.js: reactorK, reactorStep), уақыт шкаласы баяулатылған. Судағы көгілдір жарық — Черенков сәулесі.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { reactorK, reactorStep } from '../physics.js';

const Y = TABLE_Y, CX = -0.1, PR = 0.17, PH = 0.36, CORE_Y = Y + 0.09, CH = 0.12, NF = 7;
export const meta = {
  title: 'Ядролық реактор: тізбекті реакцияны басқару',
  view: { target: new THREE.Vector3(0.02, Y + 0.18, 0), r: 1.15, th: 0.25, ph: 1.15 },
  tip: 'Басқарушы стерженьдерді баяу көтеріп, k = 1 болатын күйді тап · қуат 120 %-дан асса, апаттық қорғаныс (АҚ) іске қосылады',
};

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'rod', label: 'Басқарушы стерженьдердің батырылуы', min: 0, max: 100, step: 1, value: 50, unit: '%', digits: 0 },
    { type: 'check', key: 'cool', label: 'Жылу тасығыш (су) айналады', value: true },
    { type: 'button', key: 'scram', label: 'Апаттық қорғаныс (АҚ)' },
    { type: 'button', key: 'unscram', label: 'Қорғанысты қайтару' },
  ], (k) => { if (k === 'scram') S.scram = true; if (k === 'unscram') S.scram = false; });
  const S = { t: 0, N: 50, T: 300, scram: false, rodPos: 50 };
  lab.readouts([
    { key: 'k', label: 'Көбею коэффициенті k', digits: 4 },
    { key: 'Pw', label: 'Қуат (номиналдан)', unit: '%', digits: 1 },
    { key: 'T', label: 'Белсенді аймақтың температурасы', unit: '°C', digits: 0 },
    { key: 'st', label: 'Күй' },
  ], () => { const k = reactorK(P.rod, S.T, S.scram); return { k, Pw: S.N, T: S.T, st: S.scram ? 'АПАТТЫҚ ҚОРҒАНЫС: стерженьдер түсірілді' : Math.abs(k - 1) < 0.002 ? 'k ≈ 1: тұрақты (басқарылатын) реакция' : k > 1 ? 'k > 1: қуат өсуде' : 'k < 1: реакция өшуде' }; });
  lab.charts();
  const chP = lab.chart({ title: 'Реактордың қуаты және белсенді аймақтың температурасы', x: { label: 't, с', min: 0, minSpan: 30 }, y: { label: 'P, %; T/4, °C', min: 0, max: 150 }, series: [{ name: 'қуат, %', color: '#d2382b', width: 2 }, { name: 'номинал 100 %', color: '#8a94a0', width: 1, dash: [5, 4] }, { name: 'T/4', color: '#e0761b', width: 1.5 }] });
  lab.note('Уран-235 ядросы нейтронды жұтып, екі жарқыншаққа бөлінеді және 2–3 жаңа нейтрон шығарады. Бір ұрпақтағы нейтрондар санының алдыңғы ұрпаққа қатынасы — көбею коэффициенті k. k = 1 болғанда реакция тұрақты жүреді (реактордың қалыпты жұмысы), k > 1 болса қуат экспонента бойынша өседі, k < 1 болса реакция өшеді. Басқарушы стерженьдер (бор, кадмий) нейтрондарды жұтады: оларды тереңірек батырсақ, k азаяды. Су нейтрондарды баяулатады (баяулатқыш) және жылуды әкетеді (жылу тасығыш). Температура өскенде k азаяды — бұл реакторды өздігінен тұрақтандырады. Реакторды басқаруға кешіккен нейтрондар (≈ 0,65 %) мүмкіндік береді — олар қуаттың өзгеруін баяулатады.');

  // ---------- бассейн (қима), су, белсенді аймақ ----------
  const concrete = new THREE.MeshStandardMaterial({ color: 0xb8b4aa, roughness: 0.95, side: THREE.DoubleSide });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(PR + 0.03, PR + 0.03, PH, 48, 1, true, Math.PI * 0.5, Math.PI * 1.5), concrete); wall.position.set(CX, Y + PH / 2, 0); lab.add(wall);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(PR, PR, PH, 48, 1, true, Math.PI * 0.5, Math.PI * 1.5), new THREE.MeshStandardMaterial({ color: 0xdfe6ea, roughness: 0.6, side: THREE.BackSide })); inner.position.copy(wall.position); lab.add(inner);
  for (const a of [Math.PI * 0.5, Math.PI * 2]) { const cut = new THREE.Mesh(new THREE.PlaneGeometry(0.03, PH), concrete); cut.position.set(CX + Math.sin(a) * (PR + 0.015), Y + PH / 2, Math.cos(a) * (PR + 0.015)); cut.rotation.y = a + Math.PI / 2; lab.add(cut); }
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(PR + 0.03, PR + 0.03, 0.02, 48), concrete); floor.position.set(CX, Y + 0.01, 0); lab.add(floor);
  const waterM = new THREE.MeshStandardMaterial({ color: 0x3f8fd8, transparent: true, opacity: 0.35, roughness: 0.05, emissive: 0x2a7fff, emissiveIntensity: 0, depthWrite: false, side: THREE.DoubleSide });
  const water = new THREE.Mesh(new THREE.CylinderGeometry(PR - 0.002, PR - 0.002, PH - 0.04, 48, 1, false, Math.PI * 0.5, Math.PI * 1.5), waterM); water.position.set(CX, Y + 0.02 + (PH - 0.04) / 2, 0); lab.add(water);
  lab.tag(water, 'Су: баяулатқыш және жылу тасығыш', new THREE.Vector3(0, PH / 2 + 0.03, 0));
  const glow = new THREE.PointLight(0x5fb8ff, 0, 0.6, 2); glow.position.set(CX, CORE_Y + CH / 2, 0.02); lab.add(glow);
  // отын кассеталары және басқарушы стерженьдер (шахмат тәртібімен)
  const cells = []; for (let i = 0; i < NF; i++) for (let j = 0; j < NF; j++) { const x = (i - 3) * 0.02, z = (j - 3) * 0.02; if (x * x + z * z > 0.075 * 0.075) continue; cells.push([x, z, (i + j) % 4 === 0 && i % 2 === 0]); }
  const fuelCells = cells.filter((c) => !c[2]), rodCells = cells.filter((c) => c[2]);
  const fuel = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, CH, 0.014), new THREE.MeshStandardMaterial({ color: 0x8d949a, metalness: 0.7, roughness: 0.35, emissive: 0x3a6f2a, emissiveIntensity: 0 }), fuelCells.length);
  const dm = new THREE.Object3D(); fuelCells.forEach(([x, z], i) => { dm.position.set(CX + x, CORE_Y + CH / 2, z); dm.updateMatrix(); fuel.setMatrixAt(i, dm.matrix); }); lab.add(fuel);
  lab.tag(fuel, 'Отын (UO₂, U-235 байытылған)', new THREE.Vector3(CX + 0.12, CORE_Y + CH + 0.02, 0.1));
  const rods = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, CH, 0.012), new THREE.MeshStandardMaterial({ color: 0x25292e, metalness: 0.4, roughness: 0.5 }), rodCells.length); rods.frustumCulled = false; lab.add(rods);
  const drives = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0018, 0.0018, 1, 8), lab.MAT.metal('steel'), rodCells.length); drives.frustumCulled = false; lab.add(drives);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.05), lab.MAT.painted(0xe0a800, 0.5)); bridge.position.set(CX, Y + PH + 0.08, 0); lab.add(bridge);
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.04), lab.MAT.painted(0xe0a800, 0.5)); leg.position.set(CX + s * 0.2, Y + PH + 0.03, 0); lab.add(leg); }
  const rodT = lab.tag(bridge, '', new THREE.Vector3(0, 0.04, 0));
  // ---------- жылу алмастырғыш контур ----------
  const pipeM = lab.MAT.metal('steel');
  const loop = new THREE.CatmullRomCurve3([new THREE.Vector3(CX + 0.05, Y + PH - 0.03, -0.08), new THREE.Vector3(CX + 0.2, Y + PH + 0.02, -0.08), new THREE.Vector3(0.3, Y + PH + 0.02, -0.08), new THREE.Vector3(0.36, Y + 0.2, -0.08), new THREE.Vector3(0.36, Y + 0.06, -0.02), new THREE.Vector3(0.3, Y + 0.04, 0.04), new THREE.Vector3(CX + 0.2, Y + 0.04, 0.12), new THREE.Vector3(CX + 0.05, Y + 0.06, 0.08)]);
  const pipe = new THREE.Mesh(new THREE.TubeGeometry(loop, 160, 0.008, 12, false), new THREE.MeshPhysicalMaterial({ color: 0xcfd8dc, metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.35, depthWrite: false })); lab.add(pipe);
  const hx = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 32), lab.MAT.painted(0x7d8a6a, 0.5)); hx.position.set(0.36, Y + 0.13, -0.05); lab.add(hx);
  lab.tag(hx, 'Жылу алмастырғыш → турбинаға', new THREE.Vector3(0, 0.14, 0));
  const pumpM = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 24), lab.MAT.painted(0x1f5fd1, 0.5)); pumpM.position.set(0.2, Y + 0.04, 0.08); lab.add(pumpM);
  const imp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.004, 0.008), lab.MAT.metal('chrome')); imp.position.set(0.2, Y + 0.063, 0.08); lab.add(imp);
  lab.tag(pumpM, 'Сорғы', new THREE.Vector3(0, 0.05, 0));
  const NQ = 40, flow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.004, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), NQ); flow.frustumCulled = false; lab.add(flow);
  // нейтрондар
  const NN = 160, nm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0026, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff27a }), NN); nm.frustumCulled = false; lab.add(nm);
  const NS = Array.from({ length: NN }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, on: false }));
  // ---------- басқару пульті ----------
  const pan = lab.MAT.drawTexture(640, 400, (c, w, h, d = { k: 1, N: 50, T: 300, sc: false }) => {
    c.fillStyle = '#141a1f'; c.fillRect(0, 0, w, h); c.font = '600 30px "IBM Plex Sans", sans-serif'; c.fillStyle = '#9fb3c2'; c.fillText('РЕАКТОРДЫ БАСҚАРУ ПУЛЬТІ', 24, 44);
    const row = (y, name, val, col) => { c.fillStyle = '#9fb3c2'; c.font = '500 30px "IBM Plex Sans", sans-serif'; c.fillText(name, 24, y); c.fillStyle = col; c.font = '700 48px "IBM Plex Mono", monospace'; c.textAlign = 'right'; c.fillText(val, w - 24, y); c.textAlign = 'left'; };
    row(120, 'k', fmt(d.k, 4), Math.abs(d.k - 1) < 0.002 ? '#5dff9a' : d.k > 1 ? '#ffb020' : '#6fb7ff');
    row(200, 'Қуат', `${fmt(d.N, 1)} %`, d.N > 110 ? '#ff5a4a' : '#5dff9a'); row(280, 'T', `${fmt(d.T, 0)} °C`, '#ffd27a');
    c.fillStyle = d.sc ? '#ff3b30' : '#2b3338'; c.fillRect(24, 320, w - 48, 56); c.fillStyle = d.sc ? '#fff' : '#6b7780'; c.font = '700 32px "IBM Plex Sans", sans-serif'; c.textAlign = 'center'; c.fillText(d.sc ? 'АПАТТЫҚ ҚОРҒАНЫС!' : 'АҚ: дайын', w / 2, 358); c.textAlign = 'left';
  });
  const panel = new THREE.Group(); panel.position.set(0.3, Y, 0.22); panel.rotation.y = -0.5; lab.add(panel);
  const pb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.08), lab.MAT.painted(0x5b6670, 0.5)); pb.position.y = 0.07; pb.rotation.x = -0.25; panel.add(pb);
  const ps = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.119), new THREE.MeshBasicMaterial({ map: pan.tex })); ps.position.set(0, 0.075, 0.042); ps.rotation.x = -0.25; panel.add(ps);
  let t = 0, pAcc = 0, cAcc = 0; const hist = [], th = [];
  function place() {
    const h = S.rodPos / 100; // батырылу үлесі
    rodCells.forEach(([x, z], i) => { dm.position.set(CX + x, CORE_Y + CH / 2 + (1 - h) * CH, z); dm.scale.set(1, 1, 1); dm.updateMatrix(); rods.setMatrixAt(i, dm.matrix); const top = CORE_Y + CH + (1 - h) * CH, L = Y + PH + 0.07 - top; dm.position.set(CX + x, top + L / 2, z); dm.scale.set(1, L, 1); dm.updateMatrix(); drives.setMatrixAt(i, dm.matrix); });
    rods.instanceMatrix.needsUpdate = drives.instanceMatrix.needsUpdate = true; dm.scale.set(1, 1, 1);
    rodT.set(`Стерженьдер батырылған: ${fmt(S.rodPos, 0)} %`);
  }
  lab.onStep((dt) => {
    t += dt; S.t = t; reactorStep(S, P.rod, P.cool, dt);
    const target = S.scram ? 100 : P.rod; S.rodPos += Math.sign(target - S.rodPos) * Math.min(Math.abs(target - S.rodPos), dt * (S.scram ? 150 : 40)); place();
    const ch = Math.min(1, S.N / 120); waterM.emissiveIntensity = ch * 0.9; glow.intensity = ch * 1.5; fuel.material.emissiveIntensity = 0.05 + ch * 0.25;
    // нейтрондар: қуатқа пропорционал
    const spawn = Math.min(12, S.N * 0.06); let made = 0;
    NS.forEach((q, i) => {
      if (!q.on && made < spawn && Math.random() < 0.5) { made++; q.on = true; q.life = 0; const c = fuelCells[(Math.random() * fuelCells.length) | 0]; q.p.set(CX + c[0], CORE_Y + Math.random() * CH, c[1]); q.v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.12); }
      if (q.on) { q.p.addScaledVector(q.v, dt); q.life += dt; if (q.life > 0.5) q.on = false; }
      dm.position.copy(q.p); dm.scale.setScalar(q.on ? 1 : 1e-5); dm.updateMatrix(); nm.setMatrixAt(i, dm.matrix);
    }); nm.instanceMatrix.needsUpdate = true; dm.scale.setScalar(1);
    const sp = P.cool ? 0.25 : 0; for (let i = 0; i < NQ; i++) { const u = (i / NQ + t * sp * 0.4) % 1; dm.position.copy(loop.getPointAt(u)); dm.updateMatrix(); flow.setMatrixAt(i, dm.matrix); const hot = 1 - Math.abs(u - 0.2) * 1.6; flow.setColorAt(i, new THREE.Color().setHSL(0.6 - 0.6 * Math.max(0, Math.min(1, hot)) * Math.min(1, (S.T - 250) / 150), 0.9, 0.55)); }
    flow.instanceMatrix.needsUpdate = true; if (flow.instanceColor) flow.instanceColor.needsUpdate = true; imp.rotation.y += dt * (P.cool ? 20 : 0);
    pAcc += dt; if (pAcc > 0.15) { pAcc = 0; pan.redraw({ k: reactorK(P.rod, S.T, S.scram), N: S.N, T: S.T, sc: S.scram }); }
    cAcc += dt; if (cAcc > 0.2) { cAcc = 0; hist.push([t, Math.min(200, S.N)]); th.push([t, S.T / 4]); if (hist.length > 900) { hist.shift(); th.shift(); } chP.set(0, hist); chP.set(1, [[0, 100], [Math.max(30, t), 100]]); chP.set(2, th); }
  });
  lab.view('Белсенді аймақ', { target: new THREE.Vector3(CX, CORE_Y + CH / 2 + 0.02, 0), r: 0.6, th: 0.35, ph: 1.05 });
  lab.view('Басқару пульті', { target: new THREE.Vector3(0.3, Y + 0.08, 0.22), r: 0.35, th: -0.5, ph: 1.25 });
  place(); lab.play();
}
