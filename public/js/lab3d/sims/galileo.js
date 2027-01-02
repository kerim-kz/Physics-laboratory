// Галилейдің салыстырмалылық принципі: бірқалыпты қозғалатын арбашадағы серіппелі атқыш допты тік жоғары атады.
// Арбаға қатысты: доп тік түзу бойымен көтеріліп, қайта атқышқа түседі. Жерге (үстелге) қатысты: парабола x = ut, y = v₀t − gt²/2.
// Жылдамдық — салыстырмалы (v_жер = u + v_арба), ал уақыт, үдеу g және биіктік — екі жүйеде бірдей. Нақты үстел үсті тәжірибесінің шамалары.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { G_EARTH, galileoBall } from '../physics.js';

export const meta = {
  title: 'Галилейдің салыстырмалылық принципі',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.2, 0), r: 1.35, th: 0, ph: 1.4 },
  tip: 'Санақ жүйесін ауыстырып көр: доптың траекториясы мен жылдамдығы өзгереді, ал ұшу уақыты мен үдеуі ше?',
};
const Y = TABLE_Y, X0 = -0.55, L = 1.3;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'u', label: 'Арбашаның жылдамдығы u', min: 0, max: 1, step: 0.1, value: 0.6, unit: 'м/с', digits: 1 },
    { type: 'range', key: 'v0', label: 'Допты жоғары ату жылдамдығы v₀ (арбаға қатысты)', min: 1, max: 3, step: 0.25, value: 2.5, unit: 'м/с', digits: 2 },
    { type: 'select', key: 'frame', label: 'Санақ жүйесі (камера)', value: 'ground', options: [['ground', 'Жермен (үстелмен) байланысты'], ['cart', 'Арбашамен байланысты']] },
  ], (k) => { if (k === 'frame') frameView(); else { lab.pause(); init(); } });
  const S = { t: 0, tr: -0.4, done: false, fired: false };
  const T = () => (2 * P.v0) / G_EARTH;
  lab.readouts([
    { key: 't', label: 'Ұшу уақыты t (екі жүйеде бірдей)', unit: 'с', digits: 3 },
    { key: 'vg', label: 'Доп жылдамдығы Жерге қатысты', unit: 'м/с', digits: 2 },
    { key: 'vc', label: 'Доп жылдамдығы арбашаға қатысты', unit: 'м/с', digits: 2 },
    { key: 'a', label: 'Үдеуі (екі жүйеде бірдей)', unit: 'м/с²', digits: 2 },
    { key: 'h', label: 'Биіктігі (екі жүйеде бірдей)', unit: 'м', digits: 3 },
    { key: 'sx', label: 'Доптың ұшу кезіндегі Жерге қатысты орын ауыстыруы uT', unit: 'м', digits: 3 },
  ], () => { const t = S.fired ? Math.min(S.t, T()) : 0, b = galileoBall(P.u, P.v0, t); return { t, vg: b.vg, vc: b.vc, a: G_EARTH, h: b.y, sx: P.u * T() }; });
  lab.charts();
  const ch = lab.chart({ title: 'Доптың траекториясы y(x) екі санақ жүйесінде', x: { label: 'x, м', min: -0.1, max: 0.9 }, y: { label: 'y, м', min: 0, max: 0.5 }, series: [{ name: 'Жерге қатысты (парабола)', color: '#d2382b', width: 2 }, { name: 'арбашаға қатысты (түзу)', color: '#2f7fd1', width: 2 }] });
  lab.note('Бірқалыпты түзу сызықты қозғалатын жүйеде барлық механикалық құбылыстар тыныш жүйедегідей өтеді (Галилейдің салыстырмалылық принципі). Арбашадағы бақылаушы үшін доп тік ұшып, атқышқа қайта түседі; үстел жанындағы бақылаушы үшін ол парабола сызады. Доп та, арбаша да горизонталь бойымен бірдей u жылдамдықпен қозғалады, сондықтан доп атқышқа дәл түседі.');

  // ---------- қондырғы ----------
  const track = new THREE.Mesh(new THREE.BoxGeometry(L + 0.2, 0.008, 0.12), lab.MAT.metal('aluminum')); track.position.set(X0 + L / 2, Y + 0.004, 0); lab.add(track);
  const rul = I.ruler({ length: 1.0, width: 0.03, vertical: false }); rul.group.position.set(X0 - 0.05, Y + 0.009, 0.075); lab.add(rul.group);
  const rulV = I.ruler({ length: 0.5, width: 0.03, vertical: true }); rulV.group.position.set(X0 - 0.12, Y, -0.1); lab.add(rulV.group);
  const cart = I.cart(); lab.add(cart.group);
  const lnch = new THREE.Group(); cart.group.add(lnch); lnch.position.y = cart.topY;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.07, 24, 1, true), lab.MAT.painted(0x2f3a44, 0.5)); tube.position.y = 0.035; tube.material = tube.material.clone(); tube.material.side = THREE.DoubleSide; lnch.add(tube);
  const spr = I.helix({ R: 0.009, wire: 0.001, turns: 8, L: 0.05 }); lnch.add(spr.mesh);
  lab.tag(tube, 'Серіппелі атқыш', new THREE.Vector3(0.03, 0.05, 0));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.011, 24, 16), lab.MAT.painted(0xffb020, 0.35)); lab.add(ball);
  const NT = 80, mkLine = (c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NT * 3), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: c })); l.frustumCulled = false; return l; };
  const trG = mkLine(0xd2382b), trC = mkLine(0x2f7fd1);
  lab.add(trG); cart.group.add(trC);
  const av = I.arrow({ color: 0x1d7a45, radius: 0.003 }); lab.add(av.group); const avT = lab.tag(av.group, '', new THREE.Vector3(0, 0, 0));
  const launchY = cart.topY + 0.07 + 0.011;
  const cartX = (tt) => X0 + 0.1 + P.u * Math.max(0, tt);
  function init() { S.t = 0; S.tr = -0.4; S.done = false; S.fired = false; ch.clear(); }
  function frameView() { if (P.frame === 'cart') lab.fly({ target: () => new THREE.Vector3(cartX(S.tr), Y + 0.2, 0), r: 0.9, th: 0, ph: 1.4 }); else lab.fly(meta.view); }
  lab.onStep((dt) => {
    if (S.done) init();
    S.tr += dt; if (S.tr >= 0 && !S.fired) S.fired = true; if (S.fired) S.t = Math.min(T(), S.tr);
    if (S.fired) { const b = galileoBall(P.u, P.v0, S.t); ch.push(0, b.xg, b.y); ch.push(1, 0, b.y); }
    if (S.tr > T() + 0.5 || cartX(S.tr) > X0 + L - 0.05) { S.done = true; lab.pause(); }
  });
  lab.onFrame(() => {
    const cx = cartX(S.tr), prevX = cart.group.position.x; cart.group.position.set(cx, Y + 0.008, 0); if (S.tr > -0.39) cart.roll(cx - prevX);
    const b = galileoBall(P.u, P.v0, S.fired ? S.t : 0), by = Y + 0.008 + launchY + b.y;
    ball.position.set(S.fired ? cartX(0) + b.xg : cx, by, 0);
    const land = S.fired && S.t >= T(); if (land) ball.position.x = cx;
    spr.set(S.fired ? 0.055 : 0.03); spr.mesh.position.y = 0.002;
    // траектория аналитикалық түрде салынады (кадр жиілігіне тәуелсіз)
    const tt = S.fired ? S.t : 0, pg = trG.geometry.attributes.position, pc = trC.geometry.attributes.position;
    for (let i = 0; i < NT; i++) { const q = galileoBall(P.u, P.v0, (tt * i) / (NT - 1)); pg.setXYZ(i, cartX(0) + q.xg, Y + 0.008 + launchY + q.y, 0); pc.setXYZ(i, 0, launchY + q.y, 0); }
    pg.needsUpdate = pc.needsUpdate = true; trG.visible = P.frame === 'ground' && tt > 0; trC.visible = P.frame === 'cart' && tt > 0;
    const vx = P.frame === 'cart' ? 0 : P.u, vy = S.fired && !land ? P.v0 - G_EARTH * S.t : 0;
    av.group.visible = S.fired && !land; avT.hidden = !av.group.visible;
    if (av.group.visible) { av.set(ball.position, new THREE.Vector3(vx, vy, 0), 0.06); avT.offset.set(vx * 0.06 + 0.02, vy * 0.06, 0); avT.set(`v = ${fmt(Math.hypot(vx, vy), 2)} м/с`); }
  });
  lab.onReset(init);
  init();
}
