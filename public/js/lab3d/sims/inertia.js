// Инерция: стақанның үстіндегі картонда тиын жатыр. Картонды баяу тартса — үйкеліс тиынды бірге алып кетеді;
// шапшаң шертсе — тиынға әсер ететін үйкеліс күші шектеулі (a_т ≤ μg), ол аз ғана ығысып, картон шығып кеткенде стақанға түседі.
// Қозғалыс 12 есе баяулатылған; уақыт пен ығысу оқулары — нақты. μ: тиын–картон 0,3, өшіргіш–картон 0,8 (болжам, 2D нұсқадағыдай).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { INERTIA, inertiaStep } from '../physics.js';

export const meta = {
  title: 'Инерция: картон, тиын және стақан',
  view: { target: new THREE.Vector3(0.03, TABLE_Y + 0.09, 0), r: 0.5, th: 0.15, ph: 1.35 },
  tip: 'Картонды тарту үдеуін өзгертіп, «Бастау» бас · қозғалыс 12 есе баяулатылған',
};
const SLOW = 12, GH = 0.1, { CARD, GLASSR, COINR, XACC } = INERTIA;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'a', label: 'Картонды тарту шапшаңдығы (үдеуі)', min: 1, max: 60, step: 1, value: 40, unit: 'м/с²', digits: 0 },
    { type: 'select', key: 'coin', label: 'Дене', value: 'coin', options: [['coin', 'Тиын (100 теңге), μ ≈ 0,3'], ['eraser', 'Өшіргіш (резеңке), μ ≈ 0,8']] },
  ], () => { lab.pause(); init(); });
  const S = {}, mu = () => (P.coin === 'coin' ? 0.3 : 0.8);
  lab.readouts([
    { key: 'res', label: 'Нәтиже' },
    { key: 'amax', label: 'Тиынның ең үлкен үдеуі μg', unit: 'м/с²', digits: 2 },
    { key: 't', label: 'Уақыт (нақты)', unit: 'с', digits: 3 },
    { key: 'dx', label: 'Тиынның ығысуы', unit: 'см', digits: 1 },
    { key: 'lim', label: 'Стақанға түсу шарты: |Δx| <', unit: 'см', digits: 1 },
  ], () => ({ res: !S.done ? (S.t > 0 ? '…' : '—') : S.inGlass ? 'Тиын стақанға түсті: инерциясымен орнында қалды' : S.on ? 'Тиын картонмен бірге кетті' : 'Тиын стақаннан тыс түсті', amax: mu() * 9.8, t: S.t, dx: S.xk * 100, lim: (GLASSR - COINR * 0.5) * 100 }));
  lab.charts();
  const ch = lab.chart({ title: 'Картон мен тиынның координаталары x(t)', x: { label: 't, с', min: 0, minSpan: 0.2 }, y: { label: 'x, см', min: 0, minSpan: 10 }, series: [{ name: 'картон', color: '#c8a46a', width: 2 }, { name: P.coin === 'coin' ? 'тиын' : 'өшіргіш', color: '#d2382b', width: 2 }, { name: 'стақанның шеті', color: '#8a94a0', dash: [4, 4], width: 1 }] });
  lab.note('Инерция — дененің жылдамдығын сақтау қасиеті. Тиынға картон тарапынан тек үйкеліс күші әсер етеді, ол μmg-дан аспайды, сондықтан тиын μg-дан үлкен үдеу ала алмайды. Картонды шапшаң шерткенде ол тиынның астынан өте қысқа уақытта шығып кетеді, тиын аз ғана ығысып, стақанға түседі. Баяу тартқанда (a < μg) тиын картонмен бірге қозғалады. Үйкелісі үлкен дене (өшіргіш) картонмен оңай ілесіп кетеді — оны стақанға түсіру үшін шапшаңырақ шерту керек.');

  // ---------- көрініс ----------
  const glass = new THREE.Group(); lab.add(glass); glass.position.set(0, TABLE_Y, 0);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(GLASSR + 0.002, GLASSR - 0.002, GH, 40, 1, true), lab.MAT.glass(lab.quality)); wall.material = wall.material.clone(); wall.material.side = THREE.DoubleSide; wall.position.y = GH / 2; glass.add(wall);
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(GLASSR - 0.002, GLASSR - 0.002, 0.008, 40), lab.MAT.glass(lab.quality)); bottom.position.y = 0.004; glass.add(bottom);
  const cardM = lab.MAT.drawTexture(256, 256, (c, w, h) => { c.fillStyle = '#d9c39a'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(120,90,50,0.15)'; for (let i = 0; i < 400; i++) c.fillRect(Math.random() * w, Math.random() * h, 2, 2); c.strokeStyle = '#a88a5a'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6); });
  const card = new THREE.Mesh(new THREE.BoxGeometry(CARD, 0.0012, CARD), new THREE.MeshStandardMaterial({ map: cardM.tex, roughness: 0.9 })); lab.add(card);
  const coinTex = lab.MAT.drawTexture(128, 128, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 5, w / 2, h / 2, w / 2); g.addColorStop(0, '#d7dade'); g.addColorStop(0.6, '#b9bec4'); g.addColorStop(0.62, '#c9a64a'); g.addColorStop(1, '#a9862a'); c.fillStyle = g; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill(); c.fillStyle = '#5b5f66'; c.font = '700 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('100', w / 2, h / 2); });
  const coinG = new THREE.CylinderGeometry(COINR, COINR, 0.0018, 40), coin = new THREE.Mesh(coinG, [new THREE.MeshStandardMaterial({ color: 0xc9a64a, metalness: 0.9, roughness: 0.3 }), new THREE.MeshStandardMaterial({ map: coinTex.tex, metalness: 0.7, roughness: 0.35 }), new THREE.MeshStandardMaterial({ map: coinTex.tex, metalness: 0.7, roughness: 0.35 })]);
  const eraser = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 0.02), new THREE.MeshStandardMaterial({ color: 0xd84a4a, roughness: 0.85 })); lab.add(coin, eraser);
  const finger = new THREE.Group(); const fg = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.03, 6, 12), lab.MAT.painted(0xe6b894, 0.6)); fg.rotation.z = Math.PI / 2; finger.add(fg); lab.add(finger);
  const tK = lab.tag(coin, '', new THREE.Vector3(0, 0.02, 0)), tC = lab.tag(card, 'Картон', new THREE.Vector3(0.04, 0.006, CARD / 2));
  const aF = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 0.05, 0x1f5fd1, 0.012, 0.008); lab.add(aF);

  function init() { Object.assign(S, { t: 0, xc: 0, vc: 0, xk: 0, vk: 0, on: true, y: 0, vy: 0, done: false, inGlass: false }); ch.clear(); ch.set(2, [[0, (GLASSR - COINR * 0.5) * 100], [0.4, (GLASSR - COINR * 0.5) * 100]]); }
  lab.onStep((dt) => {
    if (S.done) init();
    const h = dt / SLOW, n = Math.ceil(h / 2e-4); for (let i = 0; i < n && !S.done; i++) inertiaStep(S, P.a, mu(), h / n);
    ch.push(0, S.t, Math.min(40, S.xc * 100)); ch.push(1, S.t, S.xk * 100);
    if (S.done || S.t > 0.4) { S.done = true; lab.pause(); }
  });
  lab.onFrame((rdt, t) => {
    const top = TABLE_Y + GH + 0.0006, isC = P.coin === 'coin', body = isC ? coin : eraser, hb = isC ? 0.0009 : 0.005;
    coin.visible = isC; eraser.visible = !isC;
    const xc = Math.min(S.xc, 0.3); card.position.set(xc, top, 0);
    // тиын: картонда — картонмен бірге; түскенде — стақан ішінде (түбіне) немесе үстел үстінде
    let y;
    if (S.on) y = top + 0.0006 + hb; else { const floorY = S.inGlass || Math.abs(S.xk) < GLASSR ? TABLE_Y + 0.008 + hb : TABLE_Y + hb; y = Math.max(floorY, top + hb - S.y); }
    body.position.set(S.xk, y, 0);     const fx = S.t === 0 ? -CARD / 2 - 0.03 - 0.01 * Math.abs(Math.sin(t * 3)) : Math.min(xc - CARD / 2 - 0.012, -CARD / 2 + 0.02);
    finger.position.set(fx, top + 0.002, 0);
    aF.visible = S.t === 0 || (S.xc < XACC && !S.done); aF.position.set(xc - CARD / 2 - 0.07, top, 0.03); aF.setLength(0.02 + Math.min(0.06, P.a * 0.001), 0.012, 0.008);
    tK.set(S.done ? (S.inGlass ? 'стақанда' : S.on ? 'картонмен бірге кетті' : 'стақаннан тыс') : isC ? 'Тиын' : 'Өшіргіш'); tK.offset.set(0, isC ? 0.02 : 0.025, 0);
    tC.hidden = xc > 0.2;
  });
  lab.onReset(init);
  lab.view('Бүйірінен', { target: new THREE.Vector3(0.05, TABLE_Y + 0.07, 0), r: 0.4, th: 0, ph: Math.PI / 2 - 0.05 });
  init();
}
