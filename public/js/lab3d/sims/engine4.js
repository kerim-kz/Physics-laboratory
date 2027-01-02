// Төрт тактілі іштен жану қозғалтқышы: сору, сығу, жұмыс жүрісі, шығару (иінді білік екі айналымы = бір цикл). ПӘК η = A / Q₁ = (Q₁ − Q₂)/Q₁.
// Кесінді макет: цилиндр, поршень, шатун, иінді білік, екі клапан, от алдырғыш шам. Поршень орны — нақты кривошип-шатун кинематикасы.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import { pistonX } from '../physics.js';

export const meta = {
  title: 'Төрт тактілі іштен жану қозғалтқышы',
  view: { target: new THREE.Vector3(0.08, TABLE_Y + 0.22, 0), r: 0.95, th: 0.25, ph: 1.35 },
  tip: 'Айналу жиілігін азайтып, әр тактіні бақыла · тек 3-тактіде газ пайдалы жұмыс атқарады',
};
const Y = TABLE_Y, STROKES = ['1. Сору: жанармай қоспасы цилиндрге кіреді', '2. Сығу: қоспа сығылып, қызады', '3. Жұмыс жүрісі: от алдырғыштан ұшқын, газ поршеньді итереді', '4. Шығару: пайдаланылған газ шығады'];
const CR = 0.035, RL = 0.11, CY = Y + 0.12, BORE = 0.08, TOPY = CY + CR + RL + 0.045; // иін радиусы, шатун, білік биіктігі, цилиндр диаметрі

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'rpm', label: 'Айналу жиілігі (баяулатылған)', min: 2, max: 60, step: 1, value: 10, unit: 'айн/мин', digits: 0 },
    { type: 'range', key: 'Q1', label: 'Бір циклдегі жанармай жылуы Q₁', min: 500, max: 2000, step: 100, value: 1200, unit: 'Дж', digits: 0 },
    { type: 'range', key: 'Q2', label: 'Суытқышқа берілетін жылу Q₂', min: 300, max: 1800, step: 100, value: 800, unit: 'Дж', digits: 0 },
  ], () => {});
  const S = { ang: 0 };
  const ph = () => ((S.ang % (4 * Math.PI)) + 4 * Math.PI) % (4 * Math.PI), stroke = () => Math.floor(ph() / Math.PI);
  lab.readouts([
    { key: 'st', label: 'Такт' },
    { key: 'deg', label: 'Иінді біліктің бұрылу бұрышы (цикл ішінде)', unit: '°', digits: 0 },
    { key: 'A', label: 'Пайдалы жұмыс A = Q₁ − Q₂', unit: 'Дж', digits: 0 },
    { key: 'eta', label: 'ПӘК η = A / Q₁', unit: '%', digits: 0 },
  ], () => { const A = Math.max(0, P.Q1 - P.Q2); return { st: STROKES[stroke()], deg: (ph() * 180) / Math.PI, A, eta: (A / P.Q1) * 100 }; });
  lab.charts();
  const ch = lab.chart({ title: 'Поршеньнің жоғарғы өлі нүктеден қашықтығы, цикл бойы', x: { label: 'иінді білік бұрышы, °', min: 0, max: 720 }, y: { label: 'x, см', min: 0, max: 7.5 }, series: [{ name: 'x(φ)', color: '#2f6fd1', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  const pts = []; for (let d = 0; d <= 720; d += 5) pts.push([d, pistonX((d * Math.PI) / 180, CR, RL) * 100]); ch.set(0, pts);
  lab.note('Цикл иінді біліктің екі айналымында (720°) өтеді, поршень төрт рет жүреді. Сору кезінде кіріс клапаны ашық, сығу мен жұмыс жүрісінде екі клапан да жабық, шығаруда шығыс клапаны ашық. Газ тек жұмыс жүрісінде оң жұмыс атқарады, қалған үш такт маховиктің инерциясымен өтеді. Q₂ < Q₁ болуы міндетті — жылудың бір бөлігі суытқышқа (атмосфераға) беріледі, сондықтан η < 100 %. Нақты бензин қозғалтқыштарында η ≈ 25–35 %.');

  // ---------- блок (кесінді) ----------
  const iron = lab.MAT.metal('iron');
  const blockShape = new THREE.Shape(); const w = BORE / 2 + 0.018, top = TOPY + 0.03, bot = CY + CR * 0.9;
  blockShape.moveTo(-w, bot); blockShape.lineTo(w, bot); blockShape.lineTo(w, top); blockShape.lineTo(-w, top); blockShape.closePath();
  const hole = new THREE.Path(); hole.moveTo(-BORE / 2, bot); hole.lineTo(BORE / 2, bot); hole.lineTo(BORE / 2, TOPY); hole.lineTo(-BORE / 2, TOPY); hole.closePath(); blockShape.holes.push(hole);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2 * w, top - bot, 0.004), iron); back.position.set(0, (top + bot) / 2, -0.045); lab.add(back);
  for (const s of [-1, 1]) { const wall = new THREE.Mesh(new THREE.BoxGeometry(0.018, TOPY - bot, 0.09), iron); wall.position.set(s * (BORE / 2 + 0.009), (TOPY + bot) / 2, 0); lab.add(wall); }
  const head = new THREE.Mesh(new THREE.BoxGeometry(2 * w + 0.01, 0.03, 0.09), lab.MAT.metal('aluminum')); head.position.set(0, TOPY + 0.015, 0); lab.add(head);
  const cutGlass = new THREE.Mesh(new THREE.PlaneGeometry(BORE, TOPY - bot), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, depthWrite: false })); cutGlass.position.set(0, (TOPY + bot) / 2, 0.045); lab.add(cutGlass);
  lab.tag(head, 'Цилиндр басы', new THREE.Vector3(0.1, -0.03, 0));
  // картер және тірек
  const crank = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.1), lab.MAT.painted(0x3a4249, 0.5)); crank.position.set(0, Y + 0.045, -0.02); lab.add(crank);
  crank.material = crank.material.clone(); crank.material.transparent = true; crank.material.opacity = 0.15; crank.material.depthWrite = false;
  // газ
  const gasM = new THREE.MeshStandardMaterial({ color: 0xa0d2ff, transparent: true, opacity: 0.5, emissive: 0x000000, depthWrite: false });
  const gas = new THREE.Mesh(new THREE.BoxGeometry(BORE - 0.002, 1, 0.086), gasM); lab.add(gas);
  // поршень
  const piston = new THREE.Group(); lab.add(piston);
  const pb = new THREE.Mesh(new THREE.CylinderGeometry(BORE / 2 - 0.001, BORE / 2 - 0.001, 0.04, 40), lab.MAT.metal('aluminum')); pb.position.y = -0.02; piston.add(pb);
  for (const y of [-0.006, -0.012]) { const r = new THREE.Mesh(new THREE.TorusGeometry(BORE / 2 - 0.001, 0.0012, 6, 40), lab.MAT.metal('steel')); r.rotation.x = Math.PI / 2; r.position.y = y; piston.add(r); }
  lab.tag(pb, 'Поршень', new THREE.Vector3(-0.08, 0, 0));
  // шатун және иінді білік
  const rod = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1, 0.01), lab.MAT.metal('steel')); lab.add(rod);
  const shaft = new THREE.Group(); shaft.position.set(0, CY, 0); lab.add(shaft);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 20), lab.MAT.metal('steel')); axle.rotation.x = Math.PI / 2; axle.position.z = -0.03; shaft.add(axle);
  const web = new THREE.Mesh(new THREE.BoxGeometry(0.022, CR + 0.02, 0.008), lab.MAT.metal('steel')); web.position.set(0, CR / 2, 0.012); shaft.add(web);
  const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.008, 30, 1, false, Math.PI / 2, Math.PI), lab.MAT.metal('iron')); cw.rotation.x = Math.PI / 2; cw.position.z = 0.012; shaft.add(cw);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.02, 16), lab.MAT.metal('chrome')); pin.rotation.x = Math.PI / 2; pin.position.set(0, CR, 0.012); shaft.add(pin);
  const fly = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 48), lab.MAT.metal('iron')); fly.rotation.x = Math.PI / 2; fly.position.z = -0.1; shaft.add(fly);
  const flyMark = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.05, 0.002), lab.MAT.painted(0xf2c230, 0.5)); flyMark.position.set(0, 0.03, -0.093); shaft.add(flyMark);
  lab.tag(fly, 'Маховик', new THREE.Vector3(-0.09, 0, 0)); lab.tag(web, 'Иінді білік', new THREE.Vector3(0.08, -0.03, 0.02));
  // клапандар
  const valves = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * BORE * 0.25, TOPY, 0); lab.add(g); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.05, 10), lab.MAT.metal('steel')); st.position.y = 0.03; g.add(st); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.006, 0.004, 24), lab.MAT.metal('steel')); d.position.y = 0.002; g.add(d); return g; });
  const vTags = [lab.tag(valves[0], 'Кіріс клапаны', new THREE.Vector3(-0.1, 0.03, 0)), lab.tag(valves[1], 'Шығыс клапаны', new THREE.Vector3(0.1, 0.03, 0))];
  [-1, 1].forEach((s) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.06, 16), lab.MAT.painted(s < 0 ? 0x2f6fd1 : 0x6c757d, 0.5)); p.rotation.z = Math.PI / 2 - s * 0.5; p.position.set(s * (BORE / 2 + 0.03), TOPY + 0.025, 0); lab.add(p); });
  const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.04, 12), lab.MAT.plastic(0xf4f4f2)); plug.position.set(0, TOPY + 0.045, 0); lab.add(plug);
  lab.tag(plug, 'От алдырғыш шам', new THREE.Vector3(0, 0.075, 0));
  const spark = new THREE.PointLight(0xffa040, 0, 0.5); spark.position.set(0, TOPY - 0.01, 0.02); lab.add(spark);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd080, transparent: true, opacity: 0 })); flash.position.set(0, TOPY - 0.008, 0); lab.add(flash);
  // энергия бағаналары
  const BX = 0.2, bars = [['Q₁', 0xd9733a], ['A', 0x1d7a45], ['Q₂', 0x6c757d]].map(([n, c], i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1, 0.04), lab.MAT.painted(c, 0.45)); m.position.x = BX + i * 0.07; lab.add(m); return { m, t: lab.tag(m, n, new THREE.Vector3(0, 0, 0)), n }; });
  const stTag = lab.tag(head, '', new THREE.Vector3(0, 0.125, 0));
  lab.onStep((dt) => { S.ang += ((dt * P.rpm) / 60) * Math.PI * 2; });
  lab.onFrame(() => {
    const a = S.ang, st = stroke(), p = ph(), ex = Math.sin(a) * CR, ey = CY + Math.cos(a) * CR, pinY = ey + Math.sqrt(RL * RL - ex * ex);
    shaft.rotation.z = -a;
    piston.position.set(0, pinY + 0.02, 0);
    const dy = pinY - ey; rod.scale.y = RL; rod.position.set(ex / 2, (ey + pinY) / 2, 0.012); rod.rotation.z = Math.atan2(ex, dy);
    const gTop = TOPY, gBot = pinY + 0.02; gas.scale.y = Math.max(0.001, gTop - gBot); gas.position.set(0, (gTop + gBot) / 2, 0);
    const u = (p - st * Math.PI) / Math.PI;
    if (st === 0) { gasM.color.setHex(0xa0d2ff); gasM.emissive.setHex(0x000000); gasM.opacity = 0.45; }
    else if (st === 1) { gasM.color.setRGB(1, 0.78 - u * 0.15, 0.47); gasM.emissive.setHex(0x000000); gasM.opacity = 0.5 + u * 0.15; }
    else if (st === 2) { gasM.color.setRGB(1, 0.47, 0.16); gasM.emissive.setRGB(0.9 * (1 - u), 0.3 * (1 - u), 0); gasM.opacity = 0.85 - u * 0.4; }
    else { gasM.color.setHex(0x7a7a7a); gasM.emissive.setHex(0x000000); gasM.opacity = 0.55 - u * 0.2; }
    valves[0].position.y = TOPY - (st === 0 ? 0.012 * Math.sin(u * Math.PI) : 0); valves[1].position.y = TOPY - (st === 3 ? 0.012 * Math.sin(u * Math.PI) : 0);
    vTags[0].set(st === 0 ? 'Кіріс клапаны — ашық' : 'Кіріс клапаны'); vTags[1].set(st === 3 ? 'Шығыс клапаны — ашық' : 'Шығыс клапаны');
    const fl = st === 2 && u < 0.15 ? 1 - u / 0.15 : 0; spark.intensity = fl * 2; flash.material.opacity = fl * 0.9; flash.scale.setScalar(0.5 + fl);
    stTag.set(STROKES[st]);
    const A = Math.max(0, P.Q1 - P.Q2), sc = 0.2 / 2000;
    [P.Q1, A, P.Q2].forEach((v, i) => { const h = Math.max(0.0005, v * sc); bars[i].m.scale.y = h; bars[i].m.position.set(BX + i * 0.07, Y + h / 2, 0); bars[i].t.offset.set(0, h / 2 + 0.02, 0); bars[i].t.set(`${bars[i].n} = ${fmt(v, 0)} Дж`); });
    ch.set(1, [[(p * 180) / Math.PI, pistonX(a, CR, RL) * 100]]);
  });
  lab.onReset(() => { S.ang = 0; });
  lab.view('Цилиндр', { target: new THREE.Vector3(0, TOPY - 0.05, 0), r: 0.42, th: 0, ph: 1.5 });
  lab.play();
}
