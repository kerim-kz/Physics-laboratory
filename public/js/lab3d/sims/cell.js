// Гальваникалық элемент: лимонға (картопқа, тұзды суға, әлсіз қышқылға) екі түрлі металл электрод батырылған.
// Элементтер қысқышты сымдармен тізбектей жалғанады, мультиметр батарея кернеуін көрсетеді, қосқыш арқылы жарықдиод жалғанады.
// ЭҚК мәндері 2D нұсқадағыдай (жұп ЭҚК-і × электролит коэффициенті). Жорамалдар (бағалау): бір элементтің ішкі кедергісі —
// лимон 2 кОм, картоп 3 кОм, тұзды су 0,5 кОм, әлсіз қышқыл 0,3 кОм; қызыл жарықдиод: тура кернеуі 1,8 В, ашық күйдегі кедергісі 100 Ом.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { cellBattery } from '../physics.js';

export const meta = {
  title: 'Гальваникалық элемент: лимон батареясы',
  view: { target: new THREE.Vector3(0.0, TABLE_Y + 0.05, 0.02), r: 0.95, th: 0.0, ph: 1.05 },
  tip: 'Элементтер санын өзгертіп, батарея кернеуі қалай қосылатынын тексер · жарықдиодты қосып, ол қай кезде жанатынын бақыла',
};
const Y = TABLE_Y;
const PAIRS = { zncu: ['Мырыш — мыс', 1.0, 'zn', 'cu'], mgcu: ['Магний — мыс', 1.6, 'mg', 'cu'], fecu: ['Темір шеге — мыс', 0.6, 'fe', 'cu'], znc: ['Мырыш — графит', 1.3, 'zn', 'c'], cucu: ['Мыс — мыс', 0, 'cu', 'cu'] };
const ELEC = { lemon: ['Лимон', 0.95, 2000], potato: ['Картоп', 0.85, 3000], salt: ['Тұзды су', 0.9, 500], acid: ['Әлсіз қышқыл', 1, 300] };
const METAL = { zn: ['Zn', 0xa9b2b9, 0.6, 0.35], cu: ['Cu', 0xc06c3e, 0.85, 0.3], mg: ['Mg', 0xd5d9de, 0.6, 0.3], fe: ['Fe', 0x6d747b, 0.8, 0.45], c: ['C', 0x2e3136, 0.1, 0.8] };
const XS = [-0.33, -0.15, 0.03, 0.21];

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'pair', label: 'Электродтар', value: 'zncu', options: Object.keys(PAIRS).map((k) => [k, PAIRS[k][0]]) },
    { type: 'select', key: 'el', label: 'Электролит', value: 'lemon', options: Object.keys(ELEC).map((k) => [k, ELEC[k][0]]) },
    { type: 'range', key: 'n', label: 'Тізбектей жалғанған элементтер саны', min: 1, max: 4, step: 1, value: 2, digits: 0 },
    { type: 'check', key: 'led', label: 'Жарықдиодты қосу', value: false },
  ], changed);
  const calc = (n = P.n) => cellBattery({ E1: PAIRS[P.pair][1] * ELEC[P.el][1], n, r1: ELEC[P.el][2], led: P.led });
  lab.readouts([
    { key: 'e1', label: 'Бір элементтің ЭҚК-і', unit: 'В', digits: 2 },
    { key: 'E', label: 'Батареяның ЭҚК-і E = nE₁', unit: 'В', digits: 2 },
    { key: 'U', label: 'Мультиметр көрсетуі U = E − Ir', unit: 'В', digits: 2 },
    { key: 'I', label: 'Тізбектегі ток I', unit: 'мА', digits: 2 },
    { key: 'st', label: 'Жарықдиод' },
  ], () => { const c = calc(); return { e1: c.E / P.n, E: c.E, U: c.U, I: c.I * 1000, st: !P.led ? 'ажыратулы' : c.I > 0.05e-3 ? (c.I > 0.5e-3 ? 'жанады' : 'әлсіз жанады') : c.E > 1.8 ? 'жанбайды дерлік (ток аз)' : 'жанбайды (кернеу 1,8 В-тан аз)' }; });
  lab.charts();
  const ch1 = lab.chart({ title: 'Батарея ЭҚК-інің элементтер санына тәуелділігі', x: { label: 'n', min: 0, max: 4.5 }, y: { label: 'E, В', min: 0, minSpan: 2 }, series: [{ name: 'E = nE₁', color: '#1f6feb', width: 2, dots: true }, { name: 'Жарықдиодтың тура кернеуі 1,8 В', color: '#d2382b', dash: [6, 4], width: 1.5 }, { name: 'Қазіргі батарея', color: '#111', dots: true, width: 0 }] });
  const ch2 = lab.chart({ title: 'Жарықдиод арқылы өтетін ток', x: { label: 'n', min: 0, max: 4.5 }, y: { label: 'I, мА', min: 0, minSpan: 0.5 }, series: [{ name: 'I = (E − 1,8 В)/(nr + R_д)', color: '#d4531a', width: 2, dots: true }, { name: 'Қазіргі батарея', color: '#111', dots: true, width: 0 }] });
  lab.note('Екі түрлі металл электролитке батырылғанда олардың арасында ЭҚК пайда болады: белсендірек металл (мырыш, магний) теріс полюс, мыс — оң полюс. Бірдей электродтарда (мыс — мыс) ЭҚК жоқ. Элементтерді тізбектей жалғағанда ЭҚК-тер қосылады, бірақ ішкі кедергілер де қосылады. Жеміс элементтерінің ішкі кедергісі үлкен, сондықтан жарықдиод арқылы өтетін ток аз.');

  // ---------- элементтер ----------
  const cells = XS.map((x, i) => {
    const g = new THREE.Group(); g.position.set(x, Y, 0); lab.add(g);
    const fruitM = new THREE.MeshStandardMaterial({ color: 0xf2d03b, roughness: 0.55 });
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), fruitM); g.add(fruit);
    const cup = new THREE.Group(); g.add(cup);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.037, 0.09, 40, 1, true), lab.MAT.glass('low')); glass.position.y = 0.045; cup.add(glass);
    const gb = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.004, 40), lab.MAT.glass('low')); gb.position.y = 0.002; cup.add(gb);
    const liquidM = lab.MAT.liquid('low', { color: 0x9ccbe8, opacity: 0.55 }); const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.065, 40), liquidM); liq.position.y = 0.0365; cup.add(liq);
    const el = [0, 1].map((j) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.09, 0.02), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.8, roughness: 0.35 })); g.add(m); return m; });
    const t = lab.tag(g, '', new THREE.Vector3(0, 0.15, 0));
    return { g, fruit, fruitM, cup, liquidM, el, t, i };
  });
  // мультиметр, жарықдиод тақтасы
  const mm = I.multimeter({ unit: 'В', color: 0xe7b92f }); mm.group.position.set(0.37, Y, 0.1); mm.group.rotation.y = -0.4; lab.add(mm.group);
  lab.tag(mm.group, 'Мультиметр (вольтметр)', new THREE.Vector3(0, 0.1, 0));
  const board = new THREE.Group(); board.position.set(0.37, Y, -0.1); lab.add(board);
  const bb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.07), lab.MAT.plastic(0xf1f1ec)); bb.position.y = 0.006; board.add(bb);
  const ledM = new THREE.MeshStandardMaterial({ color: 0xcc2020, emissive: 0xff2010, emissiveIntensity: 0, transparent: true, opacity: 0.9, roughness: 0.2 });
  const ledBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.006, 20), ledM); ledBody.position.set(0.015, 0.02, 0); board.add(ledBody);
  const ledDome = new THREE.Mesh(new THREE.SphereGeometry(0.0025, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), ledM); ledDome.position.set(0.015, 0.023, 0); board.add(ledDome);
  ledBody.scale.setScalar(2); ledDome.scale.setScalar(2); ledDome.position.y = 0.026;
  const glowL = new THREE.PointLight(0xff3020, 0, 0.35, 2); glowL.position.set(0.37 + 0.015, Y + 0.05, -0.1); lab.scene.add(glowL);
  const sw = new THREE.Group(); sw.position.set(-0.025, 0.014, 0); board.add(sw);
  const swB = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.008, 0.012), lab.MAT.plastic(0x222222)); sw.add(swB);
  const swL = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.012, 0.004), lab.MAT.metal('chrome')); swL.position.y = 0.008; sw.add(swL);
  const ledTag = lab.tag(board, '', new THREE.Vector3(0, 0.07, 0));
  const wires = []; for (let i = 0; i < 8; i++) { const w = I.wire({ color: i % 2 ? 0xb71c1c : 0x222222, radius: 0.0014 }); lab.add(w.group); wires.push(w); }
  const clips = []; for (let i = 0; i < 10; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.006, 0.016), lab.MAT.metal('chrome')); lab.add(c); clips.push(c); }

  function layout() {
    const [, , a, b] = PAIRS[P.pair], fr = P.el === 'lemon' || P.el === 'potato';
    let top = 0;
    for (const c of cells) {
      const on = c.i < P.n; c.g.visible = on; c.t.hidden = !on;
      c.fruit.visible = fr; c.cup.visible = !fr;
      if (P.el === 'lemon') { c.fruit.scale.set(0.045, 0.036, 0.036); c.fruit.position.y = 0.034; c.fruitM.color.setHex(0xf2d03b); top = 0.07; }
      if (P.el === 'potato') { c.fruit.scale.set(0.05, 0.032, 0.036); c.fruit.position.y = 0.03; c.fruitM.color.setHex(0xc7a06a); top = 0.062; }
      if (!fr) { c.liquidM.color.setHex(P.el === 'salt' ? 0xa8d4f0 : 0xcfe8b0); top = 0.069; }
      c.el.forEach((m, j) => {
        const k = j ? b : a, mt = METAL[k];
        m.material.color.setHex(mt[1]); m.material.metalness = mt[2]; m.material.roughness = mt[3];
        if (k === 'fe' || k === 'c') { m.geometry.dispose(); m.geometry = k === 'fe' ? new THREE.CylinderGeometry(0.0025, 0.0025, 0.09, 12) : new THREE.CylinderGeometry(0.004, 0.004, 0.09, 16); }
        else if (!(m.geometry instanceof THREE.BoxGeometry)) { m.geometry.dispose(); m.geometry = new THREE.BoxGeometry(0.004, 0.09, 0.02); }
        m.position.set(j ? 0.022 : -0.022, top - 0.01, 0); // электрод 5,5 см батырылған
      });
      c.t.set(`${METAL[a][0]} (−) · ${METAL[b][0]} (+)`);
    }
    lab.scene.updateMatrixWorld(true);
    // сымдар: 1-элементтің теріс полюсі → мультиметр/жарықдиод; i-элементтің «+» → (i+1)-нің «−»; соңғы «+» → мультиметр
    const tipW = (c, j) => c.el[j].localToWorld(new THREE.Vector3(0, 0.045, 0));
    const used = cells.slice(0, P.n); let wi = 0, ci = 0;
    const put = (a2, b2) => { wires[wi++].set(a2, b2, Y); clips[ci++].position.copy(a2); clips[ci++].position.copy(b2); };
    wires.forEach((w) => (w.group.visible = false)); clips.forEach((c) => (c.position.y = -10));
    for (let i = 0; i + 1 < used.length; i++) { wires[wi].group.visible = true; put(tipW(used[i], 1), tipW(used[i + 1], 0)); }
    const mmNeg = mm.terms[0].getWorldPosition(new THREE.Vector3()), mmPos = mm.terms[1].getWorldPosition(new THREE.Vector3());
    wires[wi].group.visible = true; put(tipW(used[0], 0), mmNeg);
    wires[wi].group.visible = true; put(tipW(used[used.length - 1], 1), mmPos);
    const bl = board.localToWorld(new THREE.Vector3(-0.045, 0.014, 0.02)), br = board.localToWorld(new THREE.Vector3(0.045, 0.014, 0.02));
    wires[wi].group.visible = true; wires[wi++].set(mmNeg.clone(), bl, Y);
    wires[wi].group.visible = true; wires[wi++].set(mmPos.clone(), br, Y);
    // графиктер
    const es = [], is = [];
    for (let n = 1; n <= 4; n++) { const c = cellBattery({ E1: PAIRS[P.pair][1] * ELEC[P.el][1], n, r1: ELEC[P.el][2], led: true }); es.push([n, c.E]); is.push([n, c.I * 1000]); }
    ch1.set(0, es); ch1.set(1, [[0, 1.8], [4.5, 1.8]]); ch1.set(2, [[P.n, calc().E]]);
    ch2.set(0, is); ch2.set(1, [[P.n, cellBattery({ E1: PAIRS[P.pair][1] * ELEC[P.el][1], n: P.n, r1: ELEC[P.el][2], led: true }).I * 1000]]);
  }
  lab.onFrame(() => {
    const c = calc(), k = Math.min(1, c.I / 2e-3); // 2 мА — толық жарықтық
    ledM.emissiveIntensity = P.led ? 0.15 + 3.5 * Math.sqrt(k) * (c.I > 1e-6 ? 1 : 0) : 0; if (!P.led || c.I <= 1e-6) ledM.emissiveIntensity = 0;
    glowL.intensity = P.led ? 0.6 * k : 0;
    swL.rotation.z = P.led ? -0.5 : 0.5;
    mm.show(fmt(c.U, 2));
    ledTag.set(P.led ? (c.I > 1e-6 ? `Жарықдиод: I = ${fmt(c.I * 1000, 2)} мА` : 'Жарықдиод жанбайды') : 'Жарықдиод (қосқыш ажыратулы)');
  });
  function changed() { layout(); }
  lab.view('Элементтер', { target: new THREE.Vector3(-0.06, Y + 0.05, 0), r: 0.55, th: 0.0, ph: 1.15 });
  lab.view('Жарықдиод', { target: new THREE.Vector3(0.37, Y + 0.03, -0.1), r: 0.25, th: -0.3, ph: 1.1 });
  changed();
}
