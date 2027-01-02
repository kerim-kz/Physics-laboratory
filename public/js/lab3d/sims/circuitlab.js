// 8-сынып: электр тізбегінің 3D конструкторы. Тақтада тор бойынша жез қысқыштар (клеммалар) орналасқан. Элементті тізімнен таңдап,
// «Тақтаға қою» батырмасымен қоясың да, сүйреп жылжытасың; сым салу үшін бір қысқыштан екіншісіне сүйре. Тізбек әр өзгерісте
// түйіндік потенциалдар әдісімен есептеледі. Тапсырмалар жиналған тізбектің өлшеу нәтижелері бойынша тексеріледі (2D нұсқадағыдай).
// Элементтер: ток көзі (ішкі кедергісі 0,3 Ом), шам (6 В, 12 Ом; 9,5 В-тан жоғары кернеуде күйеді), кілт, резистор, реостат (0–30 Ом),
// амперметр (0,05 Ом), вольтметр (1 МОм), сақтандырғыш (2 А). Сымның кедергісі 0,01 Ом.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { nodalSolve } from '../physics.js';

export const meta = {
  title: 'Электр тізбегінің конструкторы (8-сынып)',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.02, 0.02), r: 0.66, th: 0.0, ph: 0.9 },
  tip: 'Элементті сүйреп жылжыт · сым салу үшін бір жез қысқыштан екіншісіне сүйре · элементті түртсең, баптаулары оң жақта шығады',
};
const Y = TABLE_Y, COLS = 9, ROWS = 6, G = 0.07, BT = 0.018, PH = 0.012;
const R_WIRE = 0.01, R_BAT = 0.3, R_AM = 0.05, R_VM = 1e6, R_FUSE = 0.05, LAMP_R = 12, LAMP_BURN = 9.5, FUSE_I = 2, RHEO_MAX = 30;
const TYPES = {
  battery: { name: 'Ток көзі', pre: 'ε', polar: true }, lamp: { name: 'Шам', pre: 'Л' }, switch: { name: 'Кілт', pre: 'К' }, resistor: { name: 'Резистор', pre: 'R' },
  rheostat: { name: 'Реостат', pre: 'Rр' }, ammeter: { name: 'Амперметр', pre: 'A', polar: true }, voltmeter: { name: 'Вольтметр', pre: 'V', polar: true }, fuse: { name: 'Сақтандырғыш', pre: 'С' },
};
const INFO = { lamp: 'Шам: 6 В, 0,5 А (R = 12 Ом). 9,5 В-тан жоғары кернеуде күйіп кетеді.', ammeter: 'Амперметр: ішкі кедергісі 0,05 Ом, тізбектей қосылады. «+» қысқышы — қызыл.', voltmeter: 'Вольтметр: ішкі кедергісі 1 МОм, параллель қосылады. «+» қысқышы — қызыл.', fuse: 'Сақтандырғыш: ток 2 А-ден асса, балқып үзіледі. Түртсең, жаңасы қойылады.', switch: 'Кілт: түртсең, тұйықталады немесе ажырайды.', rheostat: 'Реостат: кедергісі 0,5–30 Ом.', battery: 'Ток көзі: ішкі кедергісі 0,3 Ом. «+» қысқышы — қызыл.', resistor: 'Резистор: кедергісін өзгертуге болады.' };
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const defVal = (t) => (t === 'battery' ? 4.5 : t === 'resistor' ? 10 : t === 'rheostat' ? 0.5 : 0);
const ends = (e) => { const d = DIRS[e.r]; return [[e.c[0] - d[0], e.c[1] - d[1]], [e.c[0] + d[0], e.c[1] + d[1]]]; };
const key = (n) => n[0] + ',' + n[1];
const inB = (n) => n[0] >= 0 && n[1] >= 0 && n[0] < COLS && n[1] < ROWS;
// Үлгі тізбектер (тапсырмаларға): [түрі, a-ұшы, b-ұшы] — ток көзінің «+», өлшеуіш құралдардың «+» қысқышы туралы: батареяда b, құралда a
const T0 = [['battery', 1, 4, 1, 2], ['w', 1, 2, 1, 1]];
const TEMPL = [
  [...T0, ['switch', 1, 1, 3, 1], ['w', 3, 1, 5, 1], ['lamp', 5, 1, 5, 3], ['w', 5, 3, 5, 4], ['w', 5, 4, 1, 4]],
  [...T0, ['switch', 1, 1, 3, 1], ['ammeter', 3, 1, 5, 1], ['w', 5, 1, 6, 1], ['lamp', 6, 1, 6, 3], ['w', 6, 3, 6, 4], ['w', 6, 4, 1, 4]],
  [...T0, ['switch', 1, 1, 3, 1], ['w', 3, 1, 5, 1], ['lamp', 5, 1, 5, 3], ['w', 5, 1, 7, 1], ['voltmeter', 7, 1, 7, 3], ['w', 5, 3, 7, 3], ['w', 5, 3, 5, 4], ['w', 5, 4, 1, 4]],
  [...T0, ['switch', 1, 1, 3, 1], ['lamp', 3, 1, 5, 1], ['lamp', 5, 1, 7, 1], ['w', 7, 1, 7, 4], ['w', 7, 4, 1, 4]],
  [...T0, ['switch', 1, 1, 3, 1], ['w', 3, 1, 4, 1], ['lamp', 4, 1, 4, 3], ['w', 4, 1, 6, 1], ['lamp', 6, 1, 6, 3], ['w', 4, 3, 6, 3], ['w', 6, 3, 6, 4], ['w', 6, 4, 1, 4]],
  [...T0, ['rheostat', 1, 1, 3, 1], ['w', 3, 1, 5, 1], ['lamp', 5, 1, 5, 3], ['w', 5, 3, 5, 4], ['w', 5, 4, 1, 4]],
  [...T0, ['switch', 1, 1, 3, 1], ['w', 3, 1, 5, 1], ['resistor', 5, 1, 5, 3], ['w', 5, 1, 7, 1], ['voltmeter', 7, 1, 7, 3], ['w', 5, 3, 7, 3], ['w', 5, 3, 5, 4], ['ammeter', 5, 4, 3, 4], ['w', 3, 4, 1, 4]],
  [...T0, ['fuse', 1, 1, 3, 1], ['w', 3, 1, 5, 1], ['lamp', 5, 1, 5, 3], ['w', 5, 3, 5, 4], ['w', 5, 4, 1, 4]],
];

export default function (lab) {
  // ---------- күй ----------
  let els = [], wires = [], nextId = 1, sel = null, sol = null, done = {}, cur = 0, mem = [];
  const S = { msg: '', msgT: 0 };
  const LS = 'circuitlab3d.v1';
  const save = () => { try { localStorage.setItem(LS, JSON.stringify({ els: els.map(({ id, t, c, r, v, on, broken, blew }) => ({ id, t, c, r, v, on, broken, blew })), wires: wires.map(({ id, a, b }) => ({ id, a, b })), done, cur })); } catch { /* жеке режим */ } };
  const note = (s) => { S.msg = s; S.msgT = performance.now(); };

  // ---------- есептеу ----------
  function cond(e) {
    switch (e.t) {
      case 'lamp': return e.broken ? 0 : 1 / LAMP_R;
      case 'resistor': return 1 / e.v;
      case 'rheostat': return 1 / Math.max(0.5, e.v * RHEO_MAX);
      case 'switch': return e.on ? 1 / R_WIRE : 0;
      case 'ammeter': return 1 / R_AM;
      case 'voltmeter': return 1 / R_VM;
      case 'fuse': return e.broken ? 0 : 1 / R_FUSE;
      case 'battery': return 1 / R_BAT;
    }
    return 0;
  }
  function solveOnce() {
    const idx = {}; let n = 0; const node = (p) => { const k = key(p); if (!(k in idx)) idx[k] = n++; return idx[k]; };
    const items = [];
    els.forEach((e) => { const en = ends(e); items.push({ e, a: node(en[0]), b: node(en[1]), g: cond(e), E: e.t === 'battery' ? e.v : 0 }); });
    wires.forEach((w) => items.push({ w, a: node(w.a), b: node(w.b), g: 1 / R_WIRE }));
    const { V, I: cur2 } = n ? nodalSolve(n, items) : { V: [], I: [] };
    const par = Array.from({ length: n }, (_, j) => j), find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    items.forEach((it) => { if (it.w || (it.e && it.e.t === 'switch' && it.e.on)) par[find(it.a)] = find(it.b); });
    const res = { byId: {} };
    items.forEach((it, i) => {
      const Va = V[it.a] || 0, Vb = V[it.b] || 0, r = { I: cur2[i], U: Math.abs(Va - Vb), Uab: Va - Vb, ea: find(it.a), eb: find(it.b) };
      r.P = it.e && it.e.t === 'battery' ? Math.abs(r.I) * it.e.v : Math.abs(r.I) * r.U;
      res.byId[(it.e || it.w).id] = r;
    });
    return res;
  }
  let alerts = [];
  function solve() {
    let s = solveOnce(), again = false;
    els.forEach((e) => {
      const r = s.byId[e.id];
      if (e.t === 'lamp' && !e.broken && r.U > LAMP_BURN) { e.broken = true; again = true; note('Шам күйіп кетті: кернеуі номиналдан (6 В) әлдеқайда жоғары. Шамды түртсең, жаңасы қойылады.'); }
      if (e.t === 'fuse' && !e.broken && Math.abs(r.I) > FUSE_I) { e.broken = true; e.blew = true; again = true; note('Сақтандырғыш балқып үзілді: ток 2 А-ден асты. Ол тізбекті үзіп, сымдарды қызудан сақтады. Түртсең, жаңасы қойылады.'); }
    });
    if (again) s = solveOnce();
    sol = s;
    alerts = [];
    els.forEach((e) => {
      const r = s.byId[e.id];
      if (e.t === 'battery' && Math.abs(r.I) > 4) alerts.push('Қысқа тұйықталу! Ток көзі арқылы өте үлкен ток жүріп жатыр — сымдар қызады.');
      if (e.t === 'ammeter' && Math.abs(r.I) > 3) alerts.push('Амперметр арқылы өте үлкен ток! Амперметр тізбекке тек тізбектей қосылады.');
      if (e.t === 'ammeter' && r.I < -0.005) alerts.push('Амперметр кері жалғанған: оның «+» (қызыл) қысқышы ток көзінің «+» жағына қарап тұруы керек. «Бұру» батырмасын екі рет бас.');
      if (e.t === 'voltmeter' && r.Uab < -0.05) alerts.push('Вольтметр кері жалғанған: «+» (қызыл) қысқышын ток көзінің «+» жағына жалға.');
      if (e.t === 'voltmeter' && Math.abs(r.I) > 1e-9) {
        const ser = els.some((o) => (o.t === 'lamp' || o.t === 'resistor') && Math.abs(s.byId[o.id].I) > 1e-9 && Math.abs(Math.abs(s.byId[o.id].I) - Math.abs(r.I)) < 0.05 * Math.abs(r.I));
        if (ser) alerts.push('Вольтметр тізбектей қосылған: оның кедергісі өте үлкен, сондықтан ток жүрмейді. Вольтметр элементке параллель қосылады.');
      }
    });
    alerts = [...new Set(alerts)];
  }

  // ---------- тапсырмалар (2D нұсқамен бірдей тексерулер) ----------
  const R0 = (e) => sol.byId[e.id];
  const lit = (e) => e.t === 'lamp' && !e.broken && R0(e).P >= 0.15;
  const of = (t) => els.filter((e) => e.t === t);
  const same = (a, b) => Math.abs(Math.abs(a) - Math.abs(b)) <= 0.02 * Math.max(Math.abs(a), Math.abs(b)) + 1e-6;
  const across = (m, e) => { const a = R0(m), b = R0(e); return (a.ea === b.ea && a.eb === b.eb) || (a.ea === b.eb && a.eb === b.ea); };
  const inSeries = (m, e) => { const a = R0(m), b = R0(e); return Math.abs(b.I) > 0.005 && same(a.I, b.I) && !across(m, e); };
  const TASKS = [
    { t: 'Шамды кілт арқылы жақ', goal: 'Ток көзі, кілт, шам және сымдардан тұйық тізбек жина. Кілтті тұйықтап (түрт), шамды жақ, сосын кілтті ажыратып, сөндір.',
      check(m) {
        if (!m.sw) { const L = of('lamp').filter(lit)[0]; if (!L) return false; const K = of('switch').find((k) => k.on && inSeries(k, L)); if (K) { m.sw = K.id; m.lamp = L.id; note('Шам жанды! Енді кілтті ажыратып көр.'); } return false; }
        const k2 = els.find((e) => e.id === m.sw), l2 = els.find((e) => e.id === m.lamp); if (!k2 || !l2) { m.sw = null; return false; }
        return !k2.on && !lit(l2);
      } },
    { t: 'Амперметрмен шамдағы ток күшін өлше', goal: 'Амперметрді шаммен тізбектей жалға. Амперметрдің «+» (қызыл) қысқышы ток көзінің «+» жағына қарап тұрсын.',
      check: () => of('lamp').filter(lit).some((L) => of('ammeter').some((A) => R0(A).I > 0.02 && inSeries(A, L))) },
    { t: 'Вольтметрмен шамдағы кернеуді өлше', goal: 'Вольтметрді шамға параллель жалға: вольтметрдің екі қысқышы шамның екі ұшына қосылады.',
      check: () => of('lamp').filter(lit).some((L) => of('voltmeter').some((V) => R0(V).Uab > 0.1 && across(V, L))) },
    { t: 'Екі шамды тізбектей жалға', goal: 'Екі шамды бірінен кейін бірін (тізбектей) жалға. Екеуі де жансын. Олардың жарықтығы бір шамнан неге әлсіз?',
      check: () => { const Ls = of('lamp').filter(lit); for (let i = 0; i < Ls.length; i++) for (let j = i + 1; j < Ls.length; j++) if (same(R0(Ls[i]).I, R0(Ls[j]).I) && !across(Ls[i], Ls[j])) return true; return false; } },
    { t: 'Екі шамды параллель жалға', goal: 'Екі шамның ұштарын бір-біріне қосып (параллель), ток көзіне жалға. Біреуін алып тастасаң, екіншісі жана ма?',
      check: () => { const Ls = of('lamp').filter(lit); for (let i = 0; i < Ls.length; i++) for (let j = i + 1; j < Ls.length; j++) if (across(Ls[i], Ls[j])) return true; return false; } },
    { t: 'Реостатпен шамның жарықтығын өзгерт', goal: 'Реостатты шаммен тізбектей жалға. Реостатты таңдап, оның кедергісін өзгертіп, шамның қуатын кемінде 2 есе өзгерт.',
      check(m) {
        let ok = false;
        of('lamp').filter((L) => !L.broken).forEach((L) => of('rheostat').forEach((Rh) => {
          if (!inSeries(Rh, L)) return; const Pw = R0(L).P;
          m.min = m.min === undefined ? Pw : Math.min(m.min, Pw); m.max = m.max === undefined ? Pw : Math.max(m.max, Pw);
          if (m.max >= 0.15 && m.max >= 2 * Math.max(m.min, 0.02)) ok = true;
        }));
        return ok;
      } },
    { t: 'Ом заңын тексер: U / I = const', goal: 'Резисторға амперметрді тізбектей, вольтметрді параллель жалға. Ток көзінің ЭҚК-ін өзгертіп, 3 түрлі кернеуде өлше. U / I қатынасы өзгере ме?',
      check(m) {
        m.u = m.u || [];
        of('resistor').forEach((Rs) => {
          const A = of('ammeter').find((a) => R0(a).I > 0.005 && inSeries(a, Rs)), V = of('voltmeter').find((v) => R0(v).Uab > 0.1 && across(v, Rs));
          if (!A || !V) return; const U = R0(V).Uab;
          if (m.u.every((x) => Math.abs(x - U) > 0.4)) { m.u.push(U); note(`Өлшеу жазылды: U = ${fmt(U, 2)} В, I = ${fmt(R0(A).I, 3)} А, U / I = ${fmt(U / R0(A).I, 1)} Ом (${m.u.length} / 3)`); }
        });
        return m.u.length >= 3;
      } },
    { t: 'Қысқа тұйықталу және сақтандырғыш', goal: 'Ток көзі, сақтандырғыш және шамнан тізбек жина. Сосын шамның екі ұшын сыммен тұйықта (қысқа тұйықталу). Сақтандырғыш не істейді?',
      check: () => els.some((e) => e.t === 'fuse' && e.blew) },
  ];
  mem = TASKS.map(() => ({}));
  function checkTasks() {
    TASKS.forEach((t, i) => {
      if (done[i] || !t.check(mem[i])) return;
      done[i] = true; note(`Жарайсың! «${t.t}» тапсырмасы орындалды.`);
      if (i === cur) { const nx = TASKS.findIndex((x, j) => !done[j]); if (nx >= 0) { cur = nx; mem[cur] = {}; lab.setP('task', String(cur)); } }
    });
  }

  // ---------- басқару ----------
  const P = lab.controls([
    { type: 'select', key: 'task', label: 'Тапсырма', value: '0', options: TASKS.map((t, i) => [String(i), `${i + 1}. ${t.t}`]) },
    { type: 'button', key: 'tmpl', label: 'Осы тапсырманың үлгі тізбегін жинау' },
    { type: 'select', key: 'add', label: 'Жаңа элемент', value: 'lamp', options: Object.keys(TYPES).map((k) => [k, TYPES[k].name]) },
    { type: 'button', key: 'put', label: 'Тақтаға қою' },
    { type: 'range', key: 'bv', label: 'Таңдалған ток көзінің ЭҚК-і', min: 1.5, max: 12, step: 0.5, value: 4.5, unit: 'В', digits: 1, when: (p) => p.selT === 'battery' },
    { type: 'range', key: 'rv', label: 'Таңдалған резистордың кедергісі', min: 1, max: 100, step: 1, value: 10, unit: 'Ом', digits: 0, when: (p) => p.selT === 'resistor' },
    { type: 'range', key: 'rh', label: 'Таңдалған реостаттың кедергісі', min: 0, max: 1, step: 0.02, value: 0.5, format: (v) => fmt(Math.max(0.5, v * RHEO_MAX), 1) + ' Ом', when: (p) => p.selT === 'rheostat' },
    { type: 'button', key: 'tog', label: 'Кілтті тұйықтау / ажырату', when: (p) => p.selT === 'switch' },
    { type: 'button', key: 'rot', label: 'Таңдалған элементті бұру', when: (p) => !!p.selT && p.selT !== 'wire' },
    { type: 'button', key: 'del', label: 'Таңдалғанды өшіру', when: (p) => !!p.selT },
    { type: 'button', key: 'clear', label: 'Тақтаны тазалау' },
    { type: 'button', key: 'rtask', label: 'Тапсырмаларды басынан бастау' },
  ], onCtl);
  P.selT = '';
  const ctlBox = lab.side.querySelector('.l3-controls');
  const syncWhen = () => ctlBox && ctlBox.dispatchEvent(new Event('change'));
  const names = () => { const cnt = {}, out = {}; [...els].sort((a, b) => a.id - b.id).forEach((e) => { cnt[e.t] = (cnt[e.t] || 0) + 1; out[e.id] = TYPES[e.t].pre + (e.t === 'battery' && cnt[e.t] === 1 ? '' : cnt[e.t]); }); return out; };
  lab.readouts([
    { key: 'prog', label: 'Орындалған тапсырмалар' },
    { key: 'sel', label: 'Таңдалған элемент' },
    { key: 'U', label: 'Оның кернеуі U', unit: 'В', digits: 2 },
    { key: 'I', label: 'Ондағы ток күші I', unit: 'А', digits: 3 },
    { key: 'Pw', label: 'Қуаты P', unit: 'Вт', digits: 2 },
    { key: 'msg', label: 'Хабар' },
  ], () => {
    const e = sel && sel.e && els.includes(sel.e) ? sel.e : null, w = sel && sel.w && wires.includes(sel.w) ? sel.w : null, r = e ? sol.byId[e.id] : w ? sol.byId[w.id] : null;
    const msg = alerts[0] || (performance.now() - S.msgT < 9000 ? S.msg : '') || '—';
    return { prog: `${TASKS.filter((t, i) => done[i]).length} / ${TASKS.length}`, sel: e ? `${names()[e.id]} — ${TYPES[e.t].name.toLowerCase()}` : w ? 'сым' : 'жоқ (элементті түрт)', U: r ? r.U : null, I: r ? Math.abs(r.I) : null, Pw: r ? r.P : null, msg };
  });
  const goal = lab.note('');
  const info = lab.note('Сым салу: бір жез қысқыштан екіншісіне саусақпен (тінтуірмен) сүйре. Элементті жылжыту: денесінен ұстап сүйре. Сымды немесе элементті өшіру үшін оны түртіп, «Таңдалғанды өшіру» бас.');
  void info;
  const showGoal = () => { goal.textContent = `${cur + 1}-тапсырма${done[cur] ? ' (орындалды ✓)' : ''}: ${TASKS[cur].goal}`; };

  // ---------- тақта ----------
  const X0 = -((COLS - 1) * G) / 2, Z0 = -((ROWS - 1) * G) / 2;
  const nodeW = (n, h = BT + PH) => new THREE.Vector3(X0 + n[0] * G, Y + h, Z0 + n[1] * G);
  const nearestNode = (p) => [Math.max(0, Math.min(COLS - 1, Math.round((p.x - X0) / G))), Math.max(0, Math.min(ROWS - 1, Math.round((p.z - Z0) / G)))];
  const board = new THREE.Mesh(new THREE.BoxGeometry(COLS * G + 0.02, BT, ROWS * G + 0.02), lab.MAT.wood({ tone: [196, 160, 112] })); board.position.set(0, Y + BT / 2, 0); lab.add(board);
  const postGeo = new THREE.CylinderGeometry(0.0055, 0.0065, PH, 16), postMat = lab.MAT.metal('brass'), posts = new THREE.Group(); lab.add(posts);
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) { const m = new THREE.Mesh(postGeo, postMat); m.position.copy(nodeW([i, j], BT + PH / 2)); posts.add(m); }
  lab.draggable(posts, { normal: new THREE.Vector3(0, 1, 0), onStart: (p) => start(p, {}), onDrag: (p) => drag(p), onEnd: () => end() });
  const tmpWire = I.wire({ color: 0xe0a020, radius: 0.0016 }); tmpWire.group.visible = false; lab.add(tmpWire.group);
  const hl = new THREE.Mesh(new THREE.BoxGeometry(2 * G + 0.02, 0.002, 0.05), new THREE.MeshBasicMaterial({ color: 0x3d8bfd, transparent: true, opacity: 0.35, depthWrite: false })); hl.visible = false; lab.add(hl);
  const WCOL = [0xb71c1c, 0x222222, 0x1f5fd1, 0xd4a017, 0x2e7d32];

  // ---------- элемент модельдері (жергілікті жүйе: x — элемент бойымен, ±G — қысқыштар) ----------
  const cyl = (r, l, mat) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 16), mat);
  const leadM = lab.MAT.metal('steel');
  const lead = (g, x1, x2, h = PH + 0.004) => { const m = cyl(0.0012, Math.abs(x2 - x1), leadM); m.rotation.z = Math.PI / 2; m.position.set((x1 + x2) / 2, h, 0); g.add(m); };
  const clip = (g, x, red) => { const m = cyl(0.0045, 0.008, red ? lab.MAT.plastic(0xc62f22, 0.4) : lab.MAT.metal('brass')); m.position.set(x, PH + 0.004, 0); g.add(m); };
  function meterFace(letter) {
    return lab.MAT.drawTexture(256, 200, (c, w, h, v = 0, mx = 1) => {
      c.fillStyle = '#f7f5ee'; c.fillRect(0, 0, w, h);
      const cx = w / 2, cy = 150, R = 105, a0 = Math.PI * 1.2, a1 = Math.PI * 1.8;
      c.strokeStyle = '#222'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R, a0, a1); c.stroke();
      c.fillStyle = '#222'; c.font = '600 18px sans-serif'; c.textAlign = 'center';
      for (let i = 0; i <= 10; i++) { const a = a0 + ((a1 - a0) * i) / 10, r2 = i % 5 ? R - 10 : R - 18; c.lineWidth = i % 5 ? 1.5 : 3; c.beginPath(); c.moveTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); c.lineTo(cx + r2 * Math.cos(a), cy + r2 * Math.sin(a)); c.stroke(); if (!(i % 5)) c.fillText(fmt((mx * i) / 10, mx < 2 ? 1 : 0), cx + (R - 34) * Math.cos(a), cy + (R - 34) * Math.sin(a) + 6); }
      c.font = '700 40px sans-serif'; c.fillText(letter, cx, cy - 18);
      const f = Math.max(-0.03, Math.min(1.03, v / mx)), a = a0 + (a1 - a0) * f;
      c.strokeStyle = '#c62f22'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + (R - 4) * Math.cos(a), cy + (R - 4) * Math.sin(a)); c.stroke();
      c.fillStyle = '#333'; c.beginPath(); c.arc(cx, cy, 7, 0, 7); c.fill();
      c.font = '600 20px "IBM Plex Mono", monospace'; c.fillStyle = '#0b6b78'; c.fillText(`${fmt(v, mx < 2 ? 3 : 2)} ${letter === 'A' ? 'А' : 'В'} (шегі ${fmt(mx, mx < 2 ? 1 : 0)})`, cx, h - 8);
    });
  }
  function build(e) {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const V = {};
    if (e.t === 'battery') {
      lead(g, -G, -0.045); lead(g, 0.045, G); clip(g, -G); clip(g, G, true);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.034, 0.04), lab.MAT.plastic(0x1d2a36, 0.4)); b.position.y = 0.03; body.add(b);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.036, 0.042), lab.MAT.plastic(0xc62f22, 0.4)); cap.position.set(0.045, 0.03, 0); body.add(cap);
      V.label = lab.MAT.drawTexture(256, 96, (c, w, h, v = 4.5) => { c.fillStyle = '#1d2a36'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd45a'; c.font = '700 54px sans-serif'; c.textAlign = 'center'; c.fillText(`${fmt(v, 1)} В`, w / 2 - 20, 66); c.fillStyle = '#ff6b5a'; c.fillText('+', w - 26, 66); });
      const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.032), new THREE.MeshBasicMaterial({ map: V.label.tex })); lb.rotation.x = -Math.PI / 2; lb.position.y = 0.0475; body.add(lb);
    } else if (e.t === 'lamp') {
      lead(g, -G, -0.012); lead(g, 0.012, G); clip(g, -G); clip(g, G);
      const sock = cyl(0.012, 0.03, lab.MAT.plastic(0x1f1f1f)); sock.position.y = 0.02; body.add(sock);
      const base = cyl(0.0085, 0.012, lab.MAT.metal('zinc')); base.position.y = 0.041; body.add(base);
      V.fil = new THREE.MeshStandardMaterial({ color: 0x55504a, emissive: 0xffa040, emissiveIntensity: 0 });
      const fil = new THREE.Mesh(new THREE.TorusGeometry(0.004, 0.0005, 6, 20, Math.PI), V.fil); fil.position.y = 0.058; body.add(fil);
      V.glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, roughness: 0.05, emissive: 0xffc070, emissiveIntensity: 0, depthWrite: false });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.015, 28, 20), V.glass); bulb.position.y = 0.06; bulb.userData.shadow = false; body.add(bulb);
      V.x = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0015, 6, 24), new THREE.MeshBasicMaterial({ color: 0x333333 })); V.x.position.y = 0.06; V.x.visible = false; body.add(V.x);
    } else if (e.t === 'switch') {
      lead(g, -G, -0.035); lead(g, 0.035, G); clip(g, -G); clip(g, G);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.008, 0.032), new THREE.MeshPhysicalMaterial({ color: 0xf3efe6, roughness: 0.3, clearcoat: 0.6 })); b.position.y = 0.012; body.add(b);
      for (const x of [-0.03, 0.03]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.016, 0.012), lab.MAT.metal('copper')); p.position.set(x, 0.024, 0); body.add(p); }
      V.blade = new THREE.Group(); V.blade.position.set(-0.03, 0.028, 0); body.add(V.blade);
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.003, 0.008), lab.MAT.metal('copper')); bl.position.x = 0.032; V.blade.add(bl);
      const hd = cyl(0.004, 0.018, lab.MAT.plastic(0x222222)); hd.rotation.z = Math.PI / 2; hd.position.set(0.066, 0, 0); hd.rotation.set(0, 0, 0); hd.position.set(0.064, 0.008, 0); V.blade.add(hd);
    } else if (e.t === 'resistor') {
      lead(g, -G, -0.026); lead(g, 0.026, G); clip(g, -G); clip(g, G);
      const bands = lab.MAT.drawTexture(256, 64, (c, w, h) => { c.fillStyle = '#e3cfa3'; c.fillRect(0, 0, w, h); [['#7a4a1c', 50], ['#111', 80], ['#111', 110], ['#c9a24a', 200]].forEach(([col, x]) => { c.fillStyle = col; c.fillRect(x, 0, 14, h); }); });
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.052, 24), new THREE.MeshStandardMaterial({ map: bands.tex, roughness: 0.5 })); b.rotation.z = Math.PI / 2; b.position.y = PH + 0.004; body.add(b);
    } else if (e.t === 'rheostat') {
      lead(g, -G, -0.05); lead(g, 0.05, G); clip(g, -G); clip(g, G);
      const coil = lab.MAT.drawTexture(512, 64, (c, w, h) => { c.fillStyle = '#6b5640'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d7b46a'; c.lineWidth = 2.2; for (let x = 0; x < w; x += 5) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 2, h); c.stroke(); } });
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 28), new THREE.MeshStandardMaterial({ map: coil.tex, roughness: 0.5, metalness: 0.3 })); tube.rotation.z = Math.PI / 2; tube.position.y = 0.03; body.add(tube);
      for (const x of [-0.052, 0.052]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.05, 0.03), lab.MAT.painted(0x2b3138, 0.5)); s.position.set(x, 0.025, 0); body.add(s); }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.005, 0.005), lab.MAT.metal('steel')); rail.position.y = 0.05; body.add(rail);
      V.slider = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.016, 0.012), lab.MAT.plastic(0x1f5fd1, 0.4)); V.slider.position.y = 0.045; body.add(V.slider);
    } else if (e.t === 'ammeter' || e.t === 'voltmeter') {
      lead(g, -G, -0.02); lead(g, 0.02, G); clip(g, -G, true); clip(g, G);
      const mb = new THREE.Group(); body.add(mb); V.face = meterFace(e.t === 'ammeter' ? 'A' : 'V'); V.mb = mb; V.shown = '';
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.05, 0.03), lab.MAT.painted(e.t === 'ammeter' ? 0x2b4a6b : 0x3b5b3b, 0.45)); box.position.set(0, 0.04, 0); mb.add(box);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.0515), new THREE.MeshBasicMaterial({ map: V.face.tex })); face.position.set(0, 0.04, 0.0152); mb.add(face);
    } else if (e.t === 'fuse') {
      lead(g, -G, -0.028); lead(g, 0.028, G); clip(g, -G); clip(g, G);
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.042, 20), new THREE.MeshPhysicalMaterial({ color: 0xdff0f5, transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false })); gl.rotation.z = Math.PI / 2; gl.position.y = PH + 0.006; body.add(gl);
      for (const x of [-0.024, 0.024]) { const cp = cyl(0.0065, 0.008, lab.MAT.metal('chrome')); cp.rotation.z = Math.PI / 2; cp.position.set(x, PH + 0.006, 0); body.add(cp); }
      V.wire = cyl(0.0006, 0.04, lab.MAT.metal('copper')); V.wire.rotation.z = Math.PI / 2; V.wire.position.y = PH + 0.006; body.add(V.wire);
      V.soot = new THREE.Mesh(new THREE.SphereGeometry(0.005, 12, 10), new THREE.MeshBasicMaterial({ color: 0x333333, transparent: true, opacity: 0.6 })); V.soot.position.y = PH + 0.006; body.add(V.soot);
    }
    lab.add(g); e.g = g; e.V = V;
    e.tag = lab.tag(g, '', new THREE.Vector3(0, e.t === 'lamp' ? 0.1 : e.t === 'ammeter' || e.t === 'voltmeter' ? 0.09 : 0.065, 0));
    e.drag = lab.draggable(g, { normal: new THREE.Vector3(0, 1, 0), onStart: (p) => start(p, { e }), onDrag: (p) => drag(p), onEnd: () => end() });
    place(e);
  }
  function place(e) {
    const en = ends(e), a = nodeW(en[0], BT), b = nodeW(en[1], BT);
    e.g.position.copy(a).lerp(b, 0.5); e.g.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    if (e.V.mb) e.V.mb.rotation.y = -e.g.rotation.y; // құрал бетін әрқашан оқушыға қаратамыз
  }
  function dispose(x) { if (x.g) { lab.scene.remove(x.g); x.g.traverse((m) => m.geometry && m.geometry.dispose()); } if (x.tag) x.tag.hidden = true; if (x.drag) x.drag.enabled = false; if (x.wg) { lab.scene.remove(x.wg.group); x.wg.group.traverse((m) => m.geometry && m.geometry.dispose()); } }
  function addWire(a, b) {
    if (key(a) === key(b) || wires.some((w) => (key(w.a) === key(a) && key(w.b) === key(b)) || (key(w.a) === key(b) && key(w.b) === key(a)))) return null;
    const w = { id: nextId++, a: a.slice(), b: b.slice() }; wires.push(w); buildWire(w); return w;
  }
  function buildWire(w) {
    w.wg = I.wire({ color: WCOL[w.id % WCOL.length], radius: 0.0016, slack: 1.15 }); lab.add(w.wg.group); w.wg.set(nodeW(w.a), nodeW(w.b), Y + BT + 0.003);
    w.drag = lab.draggable(w.wg.group, { normal: new THREE.Vector3(0, 1, 0), onStart: (p) => start(p, { w }), onDrag: (p) => drag(p), onEnd: () => end() });
  }
  function fits(e) {
    const en = ends(e); if (!inB(en[0]) || !inB(en[1])) return false;
    return !els.some((o) => o !== e && Math.max(Math.abs(o.c[0] - e.c[0]), Math.abs(o.c[1] - e.c[1])) < 2);
  }
  function addEl(t, c, r, v) {
    const e = { id: nextId++, t, c: c.slice(), r, v: v ?? defVal(t), on: t !== 'switch' ? true : false };
    if (!c) return null;
    els.push(e); build(e); return e;
  }
  function freeSpot(t) {
    const e = { t, c: [0, 0], r: 0 }; let best = null;
    for (let r = 0; r < 2; r++) for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) { e.c = [i, j]; e.r = r; if (!fits(e)) continue; const d = Math.hypot(i - (COLS - 1) / 2, (j - (ROWS - 1) / 2) * 1.4) + r * 0.5; if (!best || d < best.d) best = { c: [i, j], r, d }; }
    return best;
  }

  // ---------- нұсқағыш: сым салу, жылжыту, таңдау ----------
  let act = null;
  function start(p, tgt) {
    const n = nearestNode(p), np = nodeW(n);
    const endNode = !tgt.e || ends(tgt.e).some((q) => key(q) === key(n)); // элементтің астындағы (ортаңғы) қысқыш — сым үшін емес
    if (endNode && Math.hypot(p.x - np.x, p.z - np.z) < 0.016) { act = { kind: 'wire', a: n, moved: false, tgt }; tmpWire.group.visible = false; return; } // қысқыштың үстінен — жаңа сым
    if (tgt.e) { const e = tgt.e, cw = nodeW(e.c); act = { kind: 'move', e, off: new THREE.Vector3(cw.x - p.x, 0, cw.z - p.z), c0: e.c.slice(), moved: false }; }
    else act = { kind: 'tap', tgt };
  }
  function drag(p) {
    if (!act) return;
    if (act.kind === 'wire') {
      const a = nodeW(act.a), q = new THREE.Vector3(p.x, Y + BT + PH, p.z);
      if (a.distanceTo(q) > 0.02) { act.moved = true; tmpWire.group.visible = true; tmpWire.set(a, q, Y + BT + 0.003); }
      act.last = q;
    } else if (act.kind === 'move') {
      const e = act.e, c = nearestNode(new THREE.Vector3(p.x + act.off.x, 0, p.z + act.off.z)), old = e.c;
      if (key(c) !== key(old)) { e.c = c; if (fits(e)) { act.moved = true; place(e); changed(); } else e.c = old; }
    }
  }
  function end() {
    if (!act) return;
    const a = act; act = null; tmpWire.group.visible = false;
    if (a.kind === 'wire' && a.moved && a.last) {
      const b = nearestNode(a.last), bp = nodeW(b);
      if (Math.hypot(a.last.x - bp.x, a.last.z - bp.z) < G * 0.45) { const w = addWire(a.a, b); if (w) { select({ w }); changed(); } }
      return;
    }
    if (a.kind === 'wire' && !a.moved) { if (a.tgt.e) tap(a.tgt.e); else if (a.tgt.w) select({ w: a.tgt.w }); return; }
    if (a.kind === 'move' && !a.moved) { tap(a.e); return; }
    if (a.kind === 'move') select({ e: a.e });
    if (a.kind === 'tap' && a.tgt.w) select({ w: a.tgt.w });
  }
  function tap(e) {
    select({ e });
    if (e.t === 'switch') { e.on = !e.on; changed(); }
    else if ((e.t === 'lamp' || e.t === 'fuse') && e.broken) { e.broken = false; e.blew = false; note(e.t === 'lamp' ? 'Жаңа шам қойылды.' : 'Жаңа сақтандырғыш қойылды.'); changed(); }
  }
  function select(s) {
    sel = s;
    const e = s && s.e; P.selT = e ? e.t : s && s.w ? 'wire' : '';
    if (e && e.t === 'battery') lab.setP('bv', e.v);
    if (e && e.t === 'resistor') lab.setP('rv', e.v);
    if (e && e.t === 'rheostat') lab.setP('rh', e.v);
    syncWhen();
  }
  function rotate(e) { const r0 = e.r; for (let k = 1; k <= 4; k++) { e.r = (r0 + k) % 4; if (!TYPES[e.t].polar && e.r >= 2) e.r -= 2; if (fits(e)) { place(e); return; } } e.r = r0; }

  function onCtl(k) {
    const e = sel && sel.e && els.includes(sel.e) ? sel.e : null;
    if (k === 'task') { cur = +P.task; mem[cur] = {}; showGoal(); save(); return; }
    if (k === 'put') { const f = freeSpot(P.add); if (!f) { note('Тақтада бос орын жоқ: кейбір элементтерді өшір немесе жылжыт.'); return; } const ne = addEl(P.add, f.c, f.r); select({ e: ne }); note(INFO[P.add]); changed(); return; }
    if (k === 'tmpl') { clearAll(); TEMPL[cur].forEach(([t, ax, ay, bx, by]) => { if (t === 'w') addWire([ax, ay], [bx, by]); else { const d = [(bx - ax) / 2, (by - ay) / 2], r = DIRS.findIndex((q) => q[0] === d[0] && q[1] === d[1]); addEl(t, [(ax + bx) / 2, (ay + by) / 2], r); } }); mem[cur] = {}; note('Үлгі тізбек жиналды. Кілт ажыратулы тұр — оны түртіп тұйықта.'); changed(); return; }
    if (k === 'clear') { clearAll(); mem = TASKS.map(() => ({})); changed(); return; }
    if (k === 'rtask') { done = {}; cur = 0; mem = TASKS.map(() => ({})); lab.setP('task', '0'); showGoal(); save(); return; }
    if (k === 'bv' && e && e.t === 'battery') { e.v = P.bv; changed(); return; }
    if (k === 'rv' && e && e.t === 'resistor') { e.v = P.rv; changed(); return; }
    if (k === 'rh' && e && e.t === 'rheostat') { e.v = P.rh; changed(); return; }
    if (k === 'tog' && e && e.t === 'switch') { e.on = !e.on; changed(); return; }
    if (k === 'rot' && e) { rotate(e); changed(); return; }
    if (k === 'del') {
      if (e) { els.splice(els.indexOf(e), 1); dispose(e); }
      const w = sel && sel.w; if (w && wires.includes(w)) { wires.splice(wires.indexOf(w), 1); dispose(w); }
      select(null); changed();
    }
  }
  function clearAll() { els.forEach(dispose); wires.forEach(dispose); els = []; wires = []; select(null); }
  function changed() { solve(); checkTasks(); showGoal(); save(); }

  // ---------- кадр ----------
  const meterMax = (v) => [0.5, 1, 2, 5, 10, 20].find((m) => m >= Math.abs(v) * 1.1) || 20;
  const nm0 = { t: 0 };
  lab.onFrame((dt) => {
    if (!sol) solve();
    nm0.t += dt; const nm = names();
    for (const e of els) {
      const r = sol.byId[e.id] || { I: 0, U: 0, P: 0, Uab: 0 }, V = e.V;
      if (e.t === 'lamp') { const k = e.broken ? 0 : Math.min(1.3, Math.sqrt(r.P / 3)); V.fil.emissiveIntensity = 10 * k * k; V.glass.emissiveIntensity = 1.6 * k * k; V.glass.opacity = 0.3 + 0.5 * Math.min(1, k); V.x.visible = !!e.broken; }
      if (e.t === 'switch') { const target = e.on ? 0 : 0.9; V.blade.rotation.z += (target - V.blade.rotation.z) * Math.min(1, dt * 12); }
      if (e.t === 'rheostat') V.slider.position.x = -0.045 + 0.09 * e.v;
      if (e.t === 'fuse') { V.wire.visible = !e.broken; V.soot.visible = !!e.broken; }
      if (e.t === 'battery') { if (V.lv !== e.v) { V.lv = e.v; V.label.redraw(e.v); } }
      if (V.face) { const val = e.t === 'ammeter' ? r.I : r.Uab, mx = meterMax(val), s = fmt(val, 3) + '|' + mx; if (s !== V.shown) { V.shown = s; V.face.redraw(val, mx); } }
      e.tag.set(nm[e.id] + (e.t === 'battery' ? ` ${fmt(e.v, 1)} В` : e.t === 'resistor' ? ` ${fmt(e.v, 0)} Ом` : e.t === 'rheostat' ? ` ${fmt(Math.max(0.5, e.v * RHEO_MAX), 1)} Ом` : e.t === 'switch' ? (e.on ? ' (тұйық)' : ' (ажыратулы)') : ''));
    }
    const se = sel && sel.e && els.includes(sel.e) ? sel.e : null, sw = sel && sel.w && wires.includes(sel.w) ? sel.w : null;
    hl.visible = !!se; if (se) { hl.position.copy(se.g.position).setY(Y + BT + 0.0015); hl.rotation.y = se.g.rotation.y; }
    wires.forEach((w) => { const m = w.wg.group.children[0].material; m.emissive.setHex(w === sw ? 0x2a6fd8 : 0x000000); });
  });

  // ---------- жүктеу ----------
  try {
    const d = JSON.parse(localStorage.getItem(LS) || 'null');
    if (d) { done = d.done || {}; cur = typeof d.cur === 'number' ? d.cur : 0; (d.els || []).filter((e) => TYPES[e.t]).forEach((e) => { els.push(e); nextId = Math.max(nextId, e.id + 1); build(e); }); (d.wires || []).forEach((w) => { wires.push(w); nextId = Math.max(nextId, w.id + 1); buildWire(w); }); }
  } catch { /* бұзылған дерек */ }
  if (!els.length && !wires.length) TEMPL[0].filter((x) => x[0] !== 'w').forEach(([t, ax, ay, bx, by]) => { const d = [(bx - ax) / 2, (by - ay) / 2]; addEl(t, [(ax + bx) / 2, (ay + by) / 2], DIRS.findIndex((q) => q[0] === d[0] && q[1] === d[1])); });
  const url = new URLSearchParams(location.search); if (url.has('task')) { const tq = parseInt(url.get('task'), 10) - 1; if (TASKS[tq]) cur = tq; }
  lab.setP('task', String(cur));
  lab.view('Жоғарыдан', { target: new THREE.Vector3(0, Y, 0), r: 0.7, th: 0.0, ph: 0.02 });
  changed(); syncWhen();
}
