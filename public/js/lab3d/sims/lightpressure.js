// Жарық қысымы: p = I(1 + ρ)/c (ρ — шағылу коэффициенті). Лебедев тәжірибесі (1899): вакуумдағы жеңіл қанатшалар
// жіңішке жіпке ілінген; жарық түскен қанатшаға айналдырушы момент M = pSr әсер етеді, жіп θ = M/κ бұрышқа бұралады.
// Бұрыш «жарық тілі» әдісімен өлшенеді: айнадан шағылған шоқ D = 0,5 м қашықтықтағы шкалада x = D·tan 2θ ығысады.
// Күн желкені: F = pS, a = F/m (m = 10 кг). Макет өлшемдері үлкейтілген; физикалық параметрлер — physics.js: LEBEDEV.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { LEBEDEV, lightPressure, lebedevStep } from '../physics.js';

export const meta = {
  title: 'Жарық қысымы',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.15, 0.15), r: 0.78, th: 1.05, ph: 1.2 },
  tip: 'Шамды қос: жарық қанатшаны итереді, жіп бұралады · айна бетке қысым қара бетке қарағанда 2 есе үлкен — шкаладағы жарық дақ екі есе көп ығысады',
};
const Y = TABLE_Y, JR = 0.085, JH = 0.24, VY = TABLE_Y + 0.14, RV = 0.035, C0 = new THREE.Vector3(0, TABLE_Y + 0.42, -0.1);

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Тәжірибе', value: 'lebedev', options: [['lebedev', 'Лебедев тәжірибесі (вакуумда)'], ['sail', 'Күн желкені (ғарышта)']] },
    { type: 'check', key: 'on', label: 'Шамды қосу', value: true, when: (p) => p.mode === 'lebedev' },
    { type: 'range', key: 'I', label: 'Жарық қарқыны I', min: 100, max: 5000, step: 100, value: 1400, unit: 'Вт/м²', digits: 0 },
    { type: 'select', key: 'surf', label: 'Жарық түсетін бет', value: 'mirror', options: [['mirror', 'Айна (ρ = 1)'], ['black', 'Қара (ρ = 0)']] },
    { type: 'range', key: 'S', label: 'Желкен ауданы', min: 100, max: 10000, step: 100, value: 1000, unit: 'м²', digits: 0, when: (p) => p.mode === 'sail' },
  ], (k) => { if (k === 'mode') { reset(); scene(); } if (k === 'surf' && P.mode === 'sail') reset(); });
  const L = { th: 0, w: 0, t: 0 }, SL = { t: 0, v: 0, x: 0 };
  const rho = () => (P.surf === 'mirror' ? 1 : 0), p = () => lightPressure(P.I, rho());
  lab.readouts([
    { key: 'p', label: 'Жарық қысымы p = I(1 + ρ)/c', unit: 'мкПа', digits: 3 },
    { key: 'F', label: '' },
    { key: 'a', label: '' },
    { key: 'b', label: '' },
    { key: 'c', label: '' },
  ], () => {
    if (P.mode === 'lebedev') {
      const Iq = P.on ? P.I : 0, M = lightPressure(Iq, rho()) * LEBEDEV.S * LEBEDEV.r;
      return { p: p() * 1e6, F: ['Қанатшаға күш F = pS', fmt(lightPressure(Iq, rho()) * LEBEDEV.S * 1e12, 1) + ' пН'], a: ['Бұрау моменті M = Fr', fmt(M * 1e15, 2) + ' фН·м'], b: ['Жіптің бұралу бұрышы θ (теория M/κ)', `${fmt(L.th * 1e3, 1)} мрад (${fmt((M / LEBEDEV.kappa) * 1e3, 1)})`], c: ['Шкаладағы дақтың ығысуы x = D·tan 2θ', fmt(LEBEDEV.D * Math.tan(2 * L.th) * 1000, 1) + ' мм'] };
    }
    const F = p() * P.S, a = F / 10;
    return { p: p() * 1e6, F: ['Желкенге күш F = pS', fmt(F * 1e3, 2) + ' мН'], a: ['Үдеу a = F/m (m = 10 кг)', fmt(a * 1e3, 3) + ' мм/с²'], b: ['Жылдамдық v (өткен уақыт ' + fmt(SL.t / 86400, 1) + ' тәул.)', fmt(SL.v, 1) + ' м/с'], c: ['Жүрген жол s = at²/2', fmt(SL.x / 1000, 1) + ' км'] };
  });
  lab.charts();
  const ch = lab.chart({ title: 'Жіптің бұралу бұрышы θ(t)', x: { label: 't, с', min: 0, window: 60 }, y: { label: 'θ, мрад', minSpan: 10 }, series: [{ name: 'θ', color: '#1f5fd1', width: 2 }, { name: 'теория M/κ', color: '#8a94a0', width: 1.5, dash: [5, 4] }] });
  const chS = lab.chart({ title: 'Күн желкенінің жылдамдығы v(t)', x: { label: 't, тәулік', min: 0, window: 30 }, y: { label: 'v, м/с', min: 0, minSpan: 50 }, series: [{ name: 'v = at', color: '#d2382b', width: 2 }] });
  lab.note('Жарық — фотондар ағыны, әр фотонның импульсі p = E/c. Фотон қара бетке жұтылғанда импульсін береді, айна беттен шағылғанда импульсі кері бағытқа ауысады — берілген импульс екі есе көп, сондықтан айнаға қысым екі есе үлкен. Лебедев (1899) бұл өте аз қысымды (Күн жарығы үшін ~5–10 мкПа) вакуумдағы бұралмалы таразымен алғаш өлшеді: ауа болса, қыздырылған қанатшаның маңындағы газ ағыны (радиометрлік әсер) жарық қысымынан әлдеқайда күшті. Күн желкені: аз үдеу ұзақ уақытта үлкен жылдамдық береді (отын қажет емес).');

  // ---------- Лебедев қондырғысы ----------
  const leb = new THREE.Group(); lab.add(leb);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(JR + 0.02, JR + 0.025, 0.02, 48), lab.MAT.painted(0x2f3a44, 0.5)); plate.position.y = Y + 0.01; leb.add(plate);
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xdfeeff, transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(JR, JR, JH, 48, 1, true), glassM); jar.position.y = Y + 0.02 + JH / 2; leb.add(jar);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(JR, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), glassM); dome.position.y = Y + 0.02 + JH; leb.add(dome);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.02, 16), lab.MAT.metal('brass')); knob.position.y = Y + 0.02 + JH + JR + 0.005; leb.add(knob);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 12), lab.MAT.rubber); pipe.rotation.z = Math.PI / 2; pipe.position.set(-JR - 0.12, Y + 0.012, -0.03); leb.add(pipe);
  const fiberTop = Y + 0.02 + JH + 0.02;
  const fiber = new THREE.Mesh(new THREE.CylinderGeometry(0.0004, 0.0004, fiberTop - VY, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); fiber.position.y = (fiberTop + VY) / 2; leb.add(fiber);
  const rot = new THREE.Group(); rot.position.y = VY; leb.add(rot);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0008, 0.0008, 2 * RV, 8), lab.MAT.metal('steel')); rod.rotation.z = Math.PI / 2; rot.add(rod);
  const vane = (x, mirror) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.011, 32), mirror ? new THREE.MeshStandardMaterial({ color: 0xe8edf2, metalness: 1, roughness: 0.08, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.95, side: THREE.DoubleSide })); m.position.set(x, 0, 0); rot.add(m); return m; };
  const vM = vane(RV, true), vB = vane(-RV, false);
  const smallMir = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.01, 0.001), new THREE.MeshStandardMaterial({ color: 0xf2f6fa, metalness: 1, roughness: 0.05 })); smallMir.position.set(0, 0.03, 0); rot.add(smallMir);
  const tM = lab.tag(vM, 'айна қанатша', new THREE.Vector3(0, 0.025, 0)), tB = lab.tag(vB, 'қара қанатша', new THREE.Vector3(0, 0.025, 0));
  const tF = lab.tag(fiber, 'жіңішке жіп (бұралмалы таразы)', new THREE.Vector3(0.0, 0.06, 0)), tJ = lab.tag(jar, 'Вакуумдық қалпақ', new THREE.Vector3(-JR, 0.1, 0));
  // шам + конденсор: жарық z бағытымен қанатшаға түседі
  const lampG = new THREE.Group(); lampG.position.set(RV, VY, 0.3); leb.add(lampG);
  const lh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 32), lab.MAT.painted(0x3a4249, 0.5)); lh.rotation.x = Math.PI / 2; lampG.add(lh);
  const lensL = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.004, 32), lab.MAT.glass('low')); lensL.rotation.x = Math.PI / 2; lensL.position.z = -0.042; lampG.add(lensL);
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, VY - Y - 0.03, 10), lab.MAT.metal('steel')); lampPost.position.set(0, -(VY - Y) / 2 - 0.015, 0); lampG.add(lampPost);
  const lampBase = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.07), lab.MAT.painted(0x2f3a44, 0.6)); lampBase.position.set(0, -(VY - Y) + 0.006, 0); lampG.add(lampBase);
  const lampT = lab.tag(lampG, 'Шам', new THREE.Vector3(0, 0.05, 0));
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.024, 0.25, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); cone.rotation.x = Math.PI / 2; leb.add(cone);
  // жарық тілі: лазер → айнашық → шкала
  const laser = I.laserBox(); laser.group.position.set(0.0, VY + 0.03 - 0.02, 0.5); laser.group.rotation.y = Math.PI / 2; leb.add(laser.group);
  const scale = lab.MAT.drawTexture(1024, 96, (c, w, h) => { c.fillStyle = '#f4f2ec'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; c.font = '600 22px "IBM Plex Mono", monospace'; c.textAlign = 'center'; for (let mm = -60; mm <= 60; mm += 2) { const x = w / 2 + (mm / 120) * w * 0.96; c.fillRect(x - 1, 0, 2, mm % 10 === 0 ? 34 : 18); if (mm % 20 === 0) c.fillText(String(mm), x, 62); } c.fillText('мм', w - 30, 88); });
  const scl = new THREE.Mesh(new THREE.PlaneGeometry(0.125, 0.012), new THREE.MeshBasicMaterial({ map: scale.tex })); scl.position.set(0, VY + 0.03 + 0.03, LEBEDEV.D * 0.5 + 0.02); leb.add(scl);
  const sclPost = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, VY + 0.06 - Y, 10), lab.MAT.metal('steel')); sclPost.position.set(0.07, (VY + 0.06 + Y) / 2, scl.position.z); leb.add(sclPost);
  const tS = lab.tag(scl, 'Шкала (жарық тілі)', new THREE.Vector3(0, 0.02, 0));
  const bIn = I.beam({ color: 0xff2a1a, radius: 0.0007 }), bOut = I.beam({ color: 0xff2a1a, radius: 0.0007 }); leb.add(bIn.group, bOut.group);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.0025, 16), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); leb.add(spot);

  // ---------- Күн желкені ----------
  const sail = new THREE.Group(); lab.add(sail);
  const sd = I.spaceDome({ R: 0.42, center: C0, stars: 260, seed: 5 }); sail.add(sd.group);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.05, 32, 24), new THREE.MeshBasicMaterial({ map: lab.MAT.planetTexture('sun') })); sun.position.set(C0.x - 0.3, C0.y, C0.z); sail.add(sun);
  const sailG = new THREE.Group(); sail.add(sailG);
  const foilM = new THREE.MeshStandardMaterial({ color: 0xe8edf2, metalness: 0.9, roughness: 0.15, side: THREE.DoubleSide });
  const foil = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), foilM); foil.rotation.y = Math.PI / 2; sailG.add(foil);
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.085, 6), lab.MAT.metal('steel')); s.position.set(0, (a * 0.03), b * 0.03); s.rotation.x = (a * b > 0 ? 1 : -1) * Math.PI / 4; sailG.add(s); });
  const sailT = lab.tag(sailG, 'Күн желкені (m = 10 кг)', new THREE.Vector3(0, 0.09, 0));
  const NPh = 40, phot = new THREE.InstancedMesh(new THREE.SphereGeometry(0.003, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe06a }), NPh); phot.frustumCulled = false; sail.add(phot);
  const fA = I.arrow({ color: 0x2fa84f, radius: 0.003 }); sail.add(fA.group);

  function scene() { const lb = P.mode === 'lebedev'; leb.visible = lb; sail.visible = !lb; [tM, tB, lampT, tF, tJ, tS].forEach((t) => (t.hidden = !lb)); sailT.hidden = lb; lab.fly(lb ? meta.view : { target: C0, r: 0.9, th: 0, ph: 1.45 }); }
  function reset() { Object.assign(L, { th: 0, w: 0, t: 0 }); Object.assign(SL, { t: 0, v: 0, x: 0 }); ch.clear(); chS.clear(); }
  lab.onStep((dt) => {
    if (P.mode === 'lebedev') {
      const n = Math.ceil(dt / 0.01); for (let k = 0; k < n; k++) lebedevStep(L, P.on ? P.I : 0, rho(), dt / n);
      L.t += dt; const M = lightPressure(P.on ? P.I : 0, rho()) * LEBEDEV.S * LEBEDEV.r; ch.push(0, L.t, L.th * 1e3); ch.push(1, L.t, (M / LEBEDEV.kappa) * 1e3);
    } else { const a = (p() * P.S) / 10, T = dt * 86400; SL.t += T; SL.v = a * SL.t; SL.x = (a * SL.t * SL.t) / 2; chS.push(0, SL.t / 86400, SL.v); }
  });
  const dm = new THREE.Object3D();
  lab.onFrame((rdt, t) => {
    if (P.mode === 'lebedev') {
      // айна қанатша +x жақта; қара қанатша −x жақта. Жарық таңдалған қанатшаға түседі, момент бағыты — бірдей (таңдау бойынша шамды жылжытамыз)
      const xv = P.surf === 'mirror' ? RV : -RV, sgn = P.surf === 'mirror' ? 1 : -1;
      rot.rotation.y = -sgn * L.th * 8; // көзге көрінуі үшін бұрылу 8 есе үлкейтілген
      lampG.position.x = xv; cone.position.set(xv, VY, 0.3 - 0.042 - 0.125 - 0.005); cone.visible = P.on; cone.material.opacity = 0.05 + 0.2 * (P.I / 5000);
      // жарық тілі: лазер +z жақтан айнашыққа; шағылған шоқ 2θ бұрышпен шкалаға
      const mw = smallMir.getWorldPosition(new THREE.Vector3()), src = new THREE.Vector3(0, mw.y, 0.45);
      bIn.set(src, mw, 1);
      // дақтың ығысуы — нақты D = 0,5 м үшін (шкала 1:1 мм)
      const hit = new THREE.Vector3(Math.max(-0.06, Math.min(0.06, LEBEDEV.D * Math.tan(2 * L.th) * sgn)), scl.position.y, scl.position.z - 0.001);
      bOut.set(mw, hit, 1); spot.position.copy(hit).add(new THREE.Vector3(0, 0, 0.0005));
    } else {
      const xs = -0.12 + ((SL.t / 86400) % 30) * 0.013; // көрсету: желкен баяу алыстайды (масштабсыз)
      sailG.position.set(C0.x + xs, C0.y, C0.z);
      foil.material.color.set(P.surf === 'mirror' ? 0xe8edf2 : 0x1a1b1e); foil.material.metalness = P.surf === 'mirror' ? 0.9 : 0.1;
      for (let k = 0; k < NPh; k++) { const u = ((t * 0.5 + k / NPh) % 1), x0 = sun.position.x + 0.05, xe = sailG.position.x - 0.003; dm.position.set(x0 + (xe - x0) * u, C0.y + ((k * 37) % 11 - 5) * 0.011, C0.z + ((k * 53) % 9 - 4) * 0.012); dm.updateMatrix(); phot.setMatrixAt(k, dm.matrix); }
      phot.instanceMatrix.needsUpdate = true;
      fA.set(sailG.position.clone().add(new THREE.Vector3(0.01, 0, 0)), new THREE.Vector3(1, 0, 0), 0.02 + 0.06 * (p() * P.S) / (2 * 5000 * 10000 / 3e8));
    }
  });
  scene(); lab.play();
}
