// Аналогты-сандық түрлендіргіш (АСТ): сигнал генераторы → АСТ тақшасы (n жарық диоды — екілік код) → осциллограф.
// Дискреттеу (уақыт бойынша, f_д) және кванттау (деңгей бойынша, N = 2ⁿ). Котельников теоремасы: f_д > 2f_max.
// Сигнал: u(t) = 0,55 sin 2πf t + 0,3 sin(2π·0,37f t + 1), В (2D нұсқадағыдай), АСТ өлшеу ауқымы ±1 В.
// Қалпына келтіру — Котельников (sinc) интерполяциясы. Уақыт көрсетілімде 2000 есе баяулатылған.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { adcQuantize, aliasFreq } from '../physics.js';

export const meta = {
  title: 'Аналогты-сандық түрлендіргіш',
  view: { target: new THREE.Vector3(-0.03, TABLE_Y + 0.08, 0.0), r: 1.12, th: 0.0, ph: 1.12 },
  tip: '«Бастау» — осциллографта сәуле жүреді (2000 есе баяу), жарық диодтары әр өлшемнің кодын көрсетеді · f_д < 2f_max болғанда алиасингті бақыла',
};
const Y = TABLE_Y, TW = 2; // осциллограф терезесі, мс
const SLOW = 2000;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'fs', label: 'Дискреттеу жиілігі f_д', min: 2, max: 60, step: 1, value: 20, unit: 'кГц', digits: 0 },
    { type: 'range', key: 'n', label: 'Разряд саны n', min: 1, max: 8, step: 1, value: 3, unit: 'бит', digits: 0 },
    { type: 'range', key: 'fm', label: 'Сигналдың ең үлкен жиілігі f_max', min: 1, max: 10, step: 0.5, value: 4, unit: 'кГц', digits: 1 },
  ], update);
  lab.readouts([
    { key: 'N', label: 'Кванттау деңгейлері N = 2ⁿ', digits: 0 },
    { key: 'dU', label: 'Кванттау қадамы ΔU = 2 В/(N − 1)', unit: 'мВ', digits: 1 },
    { key: 'ok', label: 'Котельников шарты f_д > 2f_max' },
    { key: 'al', label: 'Қалпына келтірілген негізгі жиілік' },
    { key: 'rate', label: 'Ақпарат ағыны n·f_д', unit: 'кбит/с', digits: 0 },
    { key: 'err', label: 'Орташа кванттау қателігі (өлшеу ауқымынан)', unit: '%', digits: 2 },
    { key: 'code', label: 'Соңғы өлшемнің коды' },
  ], read);
  lab.charts();
  const ch1 = lab.chart({ title: 'Дискреттеу және кванттау', x: { label: 't, мс', min: 0, max: TW }, y: { label: 'U, В', min: -1.05, max: 1.05 }, series: [{ name: 'Аналогты сигнал', color: '#1f6feb', width: 1.5 }, { name: 'Сандық (баспалдақ)', color: '#d2382b', width: 2 }, { name: 'Өлшемдер', color: '#0b8a7a', dots: true }] });
  const ch2 = lab.chart({ title: 'Өлшемдерден қалпына келтіру (sinc интерполяциясы)', x: { label: 't, мс', min: 0, max: TW }, y: { label: 'U, В', min: -1.2, max: 1.2 }, series: [{ name: 'Бастапқы сигнал', color: '#1f6feb', dash: [5, 4], width: 1.5 }, { name: 'Қалпына келтірілген', color: '#d4531a', width: 2 }] });
  lab.note('Дискреттеу жиілігі сигналдың ең үлкен жиілігінен екі еседен артық болса, өлшемдерден сигналды толық қалпына келтіруге болады. Әйтпесе жоғары жиілік төменгі жиілікке «айналады» (алиасинг). Разряд саны артқан сайын баспалдақ ұсақталады, кванттау қателігі азаяды.');
  const sig = (t) => 0.55 * Math.sin(2 * Math.PI * P.fm * t) + 0.3 * Math.sin(2 * Math.PI * P.fm * 0.37 * t + 1); // t — мс, f — кГц

  // ---------- сигнал генераторы ----------
  const gen = new THREE.Group(); gen.position.set(-0.4, Y, 0.0); gen.rotation.y = 0.3; lab.add(gen);
  const gb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.16), lab.MAT.painted(0xd9dde0, 0.5)); gb.position.y = 0.045; gen.add(gb);
  const gdT = lab.MAT.drawTexture(512, 256, (c, w, h, f) => { c.fillStyle = '#10161a'; c.fillRect(0, 0, w, h); c.fillStyle = '#7fe0a0'; c.font = '700 64px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.fillText(`${fmt(f ?? 4, 1)} кГц`, w / 2, 110); c.font = '500 34px "IBM Plex Sans", sans-serif'; c.fillStyle = '#9fb3bf'; c.fillText('СИГНАЛ ГЕНЕРАТОРЫ', w / 2, 200); });
  const gd = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.075), new THREE.MeshBasicMaterial({ map: gdT.tex, toneMapped: false })); gd.position.set(0, 0.05, 0.0805); gen.add(gd);
  const gk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 24), lab.MAT.plastic(0x222222)); gk.rotation.x = Math.PI / 2; gk.position.set(0.08, 0.02, 0.085); gen.add(gk);
  // ---------- АСТ тақшасы ----------
  const brd = new THREE.Group(); brd.position.set(-0.08, Y, 0.08); lab.add(brd);
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.004, 0.14), lab.MAT.painted(0x1f6b3a, 0.45)); pcb.position.y = 0.014; brd.add(pcb);
  for (const [x, z] of [[-0.11, -0.06], [0.11, -0.06], [-0.11, 0.06], [0.11, 0.06]]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 10), lab.MAT.metal('brass')); s.position.set(x, 0.006, z); brd.add(s); }
  const chipT = lab.MAT.drawTexture(256, 160, (c, w, h) => { c.fillStyle = '#15171a'; c.fillRect(0, 0, w, h); c.fillStyle = '#cfd6dc'; c.font = '700 44px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.fillText('АСТ', w / 2, 70); c.font = '500 24px "IBM Plex Mono", monospace'; c.fillText('8-бит', w / 2, 118); });
  const chip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.008, 0.04), [lab.MAT.plastic(0x15171a), lab.MAT.plastic(0x15171a), new THREE.MeshStandardMaterial({ map: chipT.tex, roughness: 0.6 }), lab.MAT.plastic(0x15171a), lab.MAT.plastic(0x15171a), lab.MAT.plastic(0x15171a)]);
  chip.position.set(-0.05, 0.02, -0.025); brd.add(chip);
  for (let i = 0; i < 8; i++) for (const sz of [-1, 1]) { const pin = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.004, 0.006), lab.MAT.metal('steel')); pin.position.set(-0.05 - 0.025 + i * 0.0071, 0.018, -0.025 + sz * 0.023); brd.add(pin); }
  const leds = [], ledTags = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.MeshStandardMaterial({ color: 0x3a0f0f, emissive: 0x000000, roughness: 0.3 });
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m); d.position.set(0.085 - i * 0.022, 0.016, 0.045); brd.add(d);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.0048, 0.0048, 0.003, 16), lab.MAT.plastic(0x7a1010)); base.position.set(d.position.x, 0.0165, 0.045); brd.add(base);
    leds.push({ d, m, base }); const t = lab.tag(d, `2${'⁰¹²³⁴⁵⁶⁷'[i]}`, new THREE.Vector3(0, -0.005, 0.03)); ledTags.push(t);
  }
  lab.tag(chip, 'АСТ: екілік код жарық диодтарында', new THREE.Vector3(0, 0.07, 0));
  // ---------- осциллограф ----------
  const osc = new THREE.Group(); osc.position.set(0.3, Y, -0.05); osc.rotation.y = -0.3; lab.add(osc);
  const ob = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.2), lab.MAT.painted(0x3c4650, 0.45)); ob.position.y = 0.1; osc.add(ob);
  const W = 640, H = 480;
  const scr = lab.MAT.drawTexture(W, H, (c, w, h, st) => {
    c.fillStyle = '#06130c'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(120,200,150,.18)'; c.lineWidth = 1.5;
    for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo((i * w) / 10, 0); c.lineTo((i * w) / 10, h); c.stroke(); }
    for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(0, (i * h) / 8); c.lineTo(w, (i * h) / 8); c.stroke(); }
    if (!st) return;
    const X = (t) => (t / TW) * w, Yv = (u) => h / 2 - u * h * 0.42, tc = st.tc;
    c.strokeStyle = '#ffd84a'; c.lineWidth = 3; c.beginPath();
    for (let x = 0; x <= X(tc); x += 2) { const u = sig((x / w) * TW); x ? c.lineTo(x, Yv(u)) : c.moveTo(x, Yv(u)); } c.stroke();
    c.strokeStyle = '#4ee0ff'; c.lineWidth = 3; c.beginPath(); let first = true;
    for (const s of st.smp) { if (s.t > tc) break; const x0 = X(s.t), x1 = X(Math.min(tc, s.t + 1 / P.fs)); if (first) { c.moveTo(x0, Yv(s.q)); first = false; } else c.lineTo(x0, Yv(s.q)); c.lineTo(x1, Yv(s.q)); }
    c.stroke(); c.fillStyle = '#ffffff';
    for (const s of st.smp) { if (s.t > tc) break; c.beginPath(); c.arc(X(s.t), Yv(s.q), 5, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(X(tc), 0); c.lineTo(X(tc), h); c.stroke();
    c.font = '600 24px "IBM Plex Mono", monospace'; c.textAlign = 'left'; c.fillStyle = '#ffd84a'; c.fillText('CH1 аналог', 14, 30); c.fillStyle = '#4ee0ff'; c.fillText('CH2 сандық', 14, 60); c.fillStyle = '#9fb3bf'; c.textAlign = 'right'; c.fillText('0,2 мс/бөл · 0,24 В/бөл', w - 12, h - 14);
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.15), new THREE.MeshBasicMaterial({ map: scr.tex, toneMapped: false })); screen.position.set(-0.05, 0.105, 0.1025); osc.add(screen);
  const bez = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.165, 0.004), lab.MAT.plastic(0x15181b)); bez.position.set(-0.05, 0.105, 0.099); osc.add(bez);
  for (let i = 0; i < 6; i++) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.01, 20), lab.MAT.plastic(0x1d2226)); k.rotation.x = Math.PI / 2; k.position.set(0.1 + (i % 2) * 0.035, 0.16 - Math.floor(i / 2) * 0.045, 0.104); osc.add(k); }
  lab.tag(osc, 'Осциллограф', new THREE.Vector3(0, 0.24, 0));
  // сымдар
  const w1 = I.wire({ color: 0x222222, radius: 0.0022 }), w2 = I.wire({ color: 0x222222, radius: 0.0022 }), w3 = I.wire({ color: 0x1565c0, radius: 0.0022 });
  [w1, w2, w3].forEach((w) => lab.add(w.group));
  const wp = (g, v) => g.localToWorld(v.clone());
  function wires() {
    gen.updateMatrixWorld(); osc.updateMatrixWorld(); brd.updateMatrixWorld();
    w1.set(wp(gen, new THREE.Vector3(0.06, 0.03, 0.085)), wp(brd, new THREE.Vector3(-0.11, 0.02, 0.0)), Y);
    w2.set(wp(brd, new THREE.Vector3(-0.11, 0.02, -0.04)), wp(osc, new THREE.Vector3(0.12, 0.04, 0.1)), Y);
    w3.set(wp(brd, new THREE.Vector3(0.11, 0.02, -0.03)), wp(osc, new THREE.Vector3(0.155, 0.04, 0.1)), Y);
  }
  wires();

  // ---------- күй ----------
  const S = { tc: 0, smp: [], last: null };
  function samples() {
    const a = [], dt = 1 / P.fs; for (let k = 0; k * dt <= TW + 1e-9; k++) { const t = k * dt, v = sig(t), q = adcQuantize(v, P.n); a.push({ t, v, q: q.q, code: q.code }); } return a;
  }
  function showCode(code) {
    leds.forEach((l, i) => {
      const act = i < P.n, on = act && code && code[code.length - 1 - i] === '1';
      l.d.visible = l.base.visible = act; ledTags[i].hidden = !act;
      l.m.color.setHex(on ? 0xff4a3a : 0x3a0f0f); l.m.emissive.setHex(on ? 0xff2a1a : 0x000000); l.m.emissiveIntensity = on ? 1.6 : 0;
    });
  }
  lab.onStep((dt) => {
    S.tc += (dt * 1000) / SLOW; if (S.tc > TW) S.tc = 0;
    let last = null; for (const s of S.smp) { if (s.t > S.tc) break; last = s; } S.last = last;
    showCode(last && last.code); scr.redraw(S);
  });
  function update() {
    S.smp = samples(); S.tc = lab.clock.running ? S.tc : TW; S.last = S.smp[S.smp.length - 1];
    gdT.redraw(P.fm); showCode(S.last.code); scr.redraw(S);
    const an = [], st = [], dots = [];
    for (let i = 0; i <= 600; i++) { const t = (TW * i) / 600; an.push([t, sig(t)]); }
    S.smp.forEach((s) => { st.push([s.t, s.q], [Math.min(TW, s.t + 1 / P.fs), s.q]); dots.push([s.t, s.q]); });
    ch1.set(0, an); ch1.set(1, st); ch1.set(2, dots);
    // Котельников қатары: шеткі әсерлерді азайту үшін өлшемдер терезеден тыс та алынады
    const T = 1 / P.fs, ks = []; for (let k = Math.floor(-6 / T); k <= Math.ceil((TW + 6) / T); k++) ks.push([k * T, sig(k * T)]);
    const rec = []; for (let i = 0; i <= 400; i++) { const t = (TW * i) / 400; let u = 0; for (const [tk, vk] of ks) { const x = (t - tk) / T; u += vk * (Math.abs(x) < 1e-9 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x)); } rec.push([t, Math.max(-1.2, Math.min(1.2, u))]); }
    ch2.set(0, an); ch2.set(1, rec);
  }
  lab.onReset(() => { S.tc = 0; update(); S.tc = 0; showCode(null); scr.redraw(S); });
  function read() {
    const N = 2 ** P.n, ok = P.fs > 2 * P.fm, fa = aliasFreq(P.fm, P.fs);
    let e = 0; for (let i = 0; i <= 2000; i++) { const v = sig((TW * i) / 2000); e += Math.abs(v - adcQuantize(v, P.n).q); } e /= 2001;
    return {
      N, dU: 2000 / (N - 1), ok: ok ? 'орындалады ✓' : 'орындалмайды ✗ (алиасинг)',
      al: ok ? `${fmt(P.fm, 1)} кГц — бұрмаланбайды` : `${fmt(P.fm, 1)} кГц орнына ${fmt(fa, 1)} кГц`,
      rate: P.n * P.fs, err: (e / 2) * 100, code: S.last ? `${S.last.code} (${parseInt(S.last.code, 2)}-деңгей)` : '—',
    };
  }
  lab.view('Жарық диодтары', { target: new THREE.Vector3(0.0, Y + 0.02, 0.1), r: 0.32, th: 0.0, ph: 0.85 });
  lab.view('Осциллограф', { target: () => osc.localToWorld(new THREE.Vector3(-0.05, 0.105, 0.1)), r: 0.38, th: -0.3, ph: 1.5 });
  update();
}
