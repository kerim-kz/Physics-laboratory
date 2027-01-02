// Гюйгенс принципі толқындық ваннада: жазық толқын шекараға көлбеу түседі; шекараның әр нүктесі толқын жеткен сәттен
// бастап екінші реттік (жарты шеңбер) толқын шығарады, олардың ортақ жанамасы (орауыш) — жаңа толқын майданы.
// Шағылу: кедергіден, β = α. Сыну: тайыз аймақта (су астындағы шыны пластина) толқын баяулайды, sin α / sin β = v₁/v₂ = n.
// Су бетіндегі ақ жолақтар — толқын өркештері: cos(k·r − ωt) (шекарада фазалар үйлеседі).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { huygensAngle } from '../physics.js';

export const meta = {
  title: 'Гюйгенс принципі: толқынның шағылуы мен сынуы',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.1, 0), r: 0.95, th: 0, ph: 0.75 },
  tip: 'Шекараның әр нүктесіне толқын жеткенде, ол жерден екінші реттік толқын шығады · олардың ортақ жанамасы — шағылған (сынған) майдан',
};
const TW = 0.62, TD = 0.42, L = 0.36, X0 = -L / 2, WY = TABLE_Y + 0.1, NPT = 7, UMAX = 1.4, LAM0 = 0.03;

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'mode', label: 'Құбылыс', value: 'refl', options: [['refl', 'Шағылу'], ['refr', 'Сыну']] },
    { type: 'range', key: 'a', label: 'Түсу бұрышы α', min: 10, max: 70, step: 5, value: 40, unit: '°', digits: 0 },
    { type: 'range', key: 'n', label: 'Салыстырмалы сыну көрсеткіші n = v₁/v₂', min: 1, max: 2.4, step: 0.1, value: 1.5, digits: 1, when: (p) => p.mode === 'refr' },
    { type: 'check', key: 'waves', label: 'Толқын өркештері (су беті)', value: true },
  ], () => rebuild());
  const S = { u: 0 };
  lab.readouts([
    { key: 'a', label: 'Түсу бұрышы α', unit: '°', digits: 0 },
    { key: 'b', label: 'Шағылу / сыну бұрышы β', unit: '°', digits: 1 },
    { key: 'v', label: 'Жылдамдықтар қатынасы v₁/v₂', digits: 2 },
    { key: 'lam', label: 'Толқын ұзындығы λ₁ / λ₂', },
    { key: 'chk', label: 'Тексеру: sin α / sin β', digits: 3 },
  ], () => { const h = huygensAngle(P.mode, P.a, P.n); return { a: P.a, b: h.b, v: h.n, lam: `${fmt(S.lam * 100, 2)} см / ${fmt((S.lam * 100) / h.n, 2)} см`, chk: Math.sin((P.a * Math.PI) / 180) / Math.sin((h.b * Math.PI) / 180) }; });
  lab.note('Гюйгенс принципі: толқын майданының әр нүктесі екінші реттік толқындардың көзі болады; келесі сәттегі майдан — олардың орауышы. Шекараның А нүктесіне толқын ертерек жетеді, сондықтан ондағы екінші реттік толқынның радиусы ең үлкен. Шағылуда толқын сол ортада қалады (жылдамдығы өзгермейді), сондықтан β = α. Сынуда екінші ортада жылдамдық n есе аз, шеңберлер кіші, майдан бұрылады: sin α / sin β = v₁/v₂ = n; толқын ұзындығы λ₂ = λ₁/n, жиілік өзгермейді. Толқындық ваннада тайыз жерде су толқыны баяулайды — жарықтың сынуының механикалық үлгісі.');

  // ---------- толқындық ванна ----------
  const frameM = lab.MAT.wood({ tone: [120, 84, 52] });
  [[0, -TD / 2 - 0.01, TW + 0.04, 0.02], [0, TD / 2 + 0.01, TW + 0.04, 0.02]].forEach(([x, z, w, d]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), frameM); m.position.set(x, WY - 0.005, z); lab.add(m); });
  [[-TW / 2 - 0.01, 0], [TW / 2 + 0.01, 0]].forEach(([x, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, TD), frameM); m.position.set(x, WY - 0.005, z); lab.add(m); });
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, WY - TABLE_Y, 10), lab.MAT.metal('chrome')); m.position.set(sx * (TW / 2 - 0.01), (WY + TABLE_Y) / 2 - 0.01, sz * (TD / 2 - 0.01)); lab.add(m); });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(TW + 0.2, TD + 0.2), new THREE.MeshStandardMaterial({ color: 0xf3f3f0, roughness: 0.95 })); sheet.rotation.x = -Math.PI / 2; sheet.position.set(0, TABLE_Y + 0.001, 0); lab.add(sheet);
  const wm = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { sa: { value: 0 }, ca: { value: 1 }, sb: { value: 0 }, cb: { value: 1 }, n: { value: 1 }, k: { value: 200 }, front: { value: 0 }, mode: { value: 0 }, on: { value: 1 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vP; uniform float sa, ca, sb, cb, n, k, front, mode, on;
      void main(){ float x = vP.x, z = -vP.y; float w = 0.0;
        if (z < 0.0) { w = cos(k * (x * sa + z * ca - front)); if (mode < 0.5) w = 0.5 * (w + cos(k * (x * sa - z * ca - front))); }
        else if (mode > 0.5) { w = cos(k * (n * (x * sb + z * cb) - front)); }
        float c = on * smoothstep(0.55, 0.95, w);
        vec3 base = mix(vec3(0.10, 0.36, 0.42), vec3(0.08, 0.30, 0.36), step(0.0, z) * mode);
        gl_FragColor = vec4(base + c * vec3(0.75, 0.85, 0.82), 0.82); }`,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(TW, TD, 1, 1), wm); water.rotation.x = -Math.PI / 2; water.position.set(0, WY, 0); lab.add(water);
  const barrier = new THREE.Mesh(new THREE.BoxGeometry(TW, 0.02, 0.008), lab.MAT.metal('aluminum')); barrier.position.set(0, WY + 0.002, 0.004); lab.add(barrier);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(TW - 0.004, 0.008, TD / 2 - 0.004), lab.MAT.glass(lab.quality)); plate.position.set(0, WY - 0.006, TD / 4); lab.add(plate);
  const tB = lab.tag(barrier, 'Кедергі (металл пластина)', new THREE.Vector3(TW / 2 - 0.08, 0.03, 0)), tP = lab.tag(plate, 'Тайыз аймақ: v₂ = v₁/n', new THREE.Vector3(TW / 2 - 0.1, 0.03, 0.05));
  const gen = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.012), lab.MAT.painted(0x2f3a44)); lab.add(gen); const tG = lab.tag(gen, 'Толқын генераторы (тербелетін жолақ)', new THREE.Vector3(0, 0.03, 0));

  // ---------- Гюйгенс тұрғызуы ----------
  const Y2 = WY + 0.004, lineM = (c) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.95, depthTest: false });
  const mkLine = (n, c) => { const l = new THREE.Line(new THREE.BufferGeometry(), lineM(c)); l.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); l.frustumCulled = false; l.renderOrder = 5; lab.add(l); return l; };
  const arcs = []; for (let i = 0; i < NPT; i++) arcs.push(mkLine(33, 0xffd24a));
  const inc = mkLine(2, 0x5fb0ff), out = mkLine(2, 0xff6a4a), norm = mkLine(2, 0xffffff); norm.material = new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.01, gapSize: 0.008, depthTest: false });
  const dotsG = new THREE.InstancedMesh(new THREE.SphereGeometry(0.004, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd24a, depthTest: false }), NPT); dotsG.frustumCulled = false; dotsG.renderOrder = 6; lab.add(dotsG);
  const aIn = I.arrow({ color: 0x5fb0ff, radius: 0.003 }), aOut = I.arrow({ color: 0xff6a4a, radius: 0.003 }); lab.add(aIn.group, aOut.group);
  const tA = lab.tag(norm, 'α', new THREE.Vector3()), tBt = lab.tag(norm, 'β', new THREE.Vector3()), tFi = lab.tag(inc, 'түсетін майдан', new THREE.Vector3()), tFo = lab.tag(out, '', new THREE.Vector3());
  const cl = (v, m) => Math.max(-m, Math.min(m, v)); // ванна шетінен шықпасын
  const setL = (l, pts) => { const a = l.geometry.attributes.position; pts.forEach((p, i) => a.setXYZ(i, cl(p[0], TW / 2 - 0.004), Y2, cl(p[1], TD / 2 - 0.004))); a.needsUpdate = true; l.geometry.setDrawRange(0, pts.length); if (l.material.isLineDashedMaterial) l.computeLineDistances(); };
  function rebuild() {
    const h = huygensAngle(P.mode, P.a, P.n), a = (P.a * Math.PI) / 180, b = (h.b * Math.PI) / 180, v1 = L * Math.sin(a);
    const N = Math.max(3, Math.round((v1 * UMAX) / LAM0)); S.lam = (v1 * UMAX) / N;
    Object.assign(S, { a, b, v1, n: h.n });
    wm.uniforms.sa.value = Math.sin(a); wm.uniforms.ca.value = Math.cos(a); wm.uniforms.sb.value = Math.sin(b); wm.uniforms.cb.value = Math.cos(b); wm.uniforms.n.value = h.n; wm.uniforms.k.value = (2 * Math.PI) / S.lam; wm.uniforms.mode.value = P.mode === 'refr' ? 1 : 0;
    barrier.visible = P.mode === 'refl'; plate.visible = P.mode === 'refr'; tB.hidden = !barrier.visible; tP.hidden = !plate.visible;
    gen.position.set(-0.2 * Math.sin(a), WY + 0.008, Math.max(-TD / 2 + 0.03, -0.2 * Math.cos(a)) - 0.02); gen.rotation.y = a;
    setL(norm, [[0, -0.15], [0, 0.15]]);
    tA.offset.set(-0.035, Y2 + 0.01, -0.07); tBt.offset.set(P.mode === 'refl' ? 0.035 : 0.03, Y2 + 0.01, P.mode === 'refl' ? -0.07 : 0.07);
  }
  lab.onStep((dt) => { S.u = (S.u + dt * 0.25) % UMAX; });
  const dm = new THREE.Object3D();
  lab.onFrame(() => {
    const { a, b, v1 } = S, n = P.mode === 'refr' ? S.n : 1, u = Math.min(1, S.u), ux = Math.sin(a), uz = Math.cos(a), dir = P.mode === 'refl' ? -1 : 1;
    wm.uniforms.front.value = X0 * ux + v1 * S.u; wm.uniforms.on.value = P.waves ? 1 : 0;
    // түсетін майдан: A'(x0 + L·u, 0) нүктесінен B-ге дейін
    if (S.u < 1) { const Bx = X0 + L - ux * v1 * (1 - u), Bz = -uz * v1 * (1 - u); setL(inc, [[X0 + L * u, 0], [Bx, Bz]]); inc.visible = true; tFi.hidden = false; tFi.offset.set((X0 + L * u + Bx) / 2 - 0.02, Y2 + 0.01, Bz / 2 - 0.02); } else { inc.visible = false; tFi.hidden = true; }
    let k = 0;
    for (let i = 0; i < NPT; i++) {
      const px = X0 + (L * i) / (NPT - 1), r = (Math.max(0, S.u - i / (NPT - 1)) * v1) / n;
      dm.position.set(px, Y2, 0); dm.updateMatrix(); dotsG.setMatrixAt(i, dm.matrix);
      if (r <= 0) { arcs[i].visible = false; continue; } arcs[i].visible = true; k++;
      const pts = []; for (let j = 0; j <= 32; j++) { const th = (Math.PI * j) / 32; pts.push([px + r * Math.cos(th), dir * r * Math.sin(th)]); } setL(arcs[i], pts);
    }
    dotsG.instanceMatrix.needsUpdate = true;
    // орауыш: A-дағы шеңберге жанама, соңғы жеткен нүктеге дейін
    const R = (Math.min(UMAX, S.u) * v1) / n, T = [X0 + R * Math.sin(b), dir * R * Math.cos(b)], E = S.u < 1 ? [X0 + L * u, 0] : [X0 + L + ((S.u - 1) * v1 / n) * Math.sin(b), dir * ((S.u - 1) * v1 / n) * Math.cos(b)];
    out.visible = S.u > 0.02; setL(out, [T, E]); tFo.hidden = !out.visible; tFo.set(P.mode === 'refl' ? 'шағылған майдан (орауыш)' : 'сынған майдан (орауыш)'); tFo.offset.set((T[0] + E[0]) / 2, Y2 + 0.01, (T[1] + E[1]) / 2 + dir * 0.02);
    const c = new THREE.Vector3(0, Y2, 0); aIn.set(c.clone().add(new THREE.Vector3(-0.15 * ux, 0, -0.15 * uz)), new THREE.Vector3(ux, 0, uz), 0.14); aOut.set(c, new THREE.Vector3(Math.sin(b), 0, dir * Math.cos(b)), 0.14);
  });
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0, WY, 0), r: 0.75, th: 0, ph: 0.02 });
  rebuild(); lab.play();
}
