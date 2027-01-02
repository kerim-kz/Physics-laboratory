// Линзалар жүйесі: бірінші линзаның кескіні екінші линза үшін нәрсе болады (жұқа линза, 1/F = 1/d + 1/f).
// d₂ = l − f₁ (теріс болса — жорамал нәрсе), Γ = Γ₁·Γ₂, Γᵢ = −fᵢ/dᵢ. Сәулелер параксиал жолмен есептеледі:
// линзадан өткенде сәуленің көлбеулігі u' = u − y/F. Экрандағы бұлыңғырлық — 2-линза апертурасы бойынша бағалау.
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { lensSystem } from '../physics.js';

export const meta = {
  title: 'Линзалар жүйесі',
  view: { target: new THREE.Vector3(-0.06, TABLE_Y + 0.2, 0.05), r: 1.15, th: 0.05, ph: 1.38 },
  tip: 'Бірінші линзаның кескіні (сарғыш нұсқар) екінші линза үшін нәрсе болады · экранды жылжытып, соңғы кескіннің анық орнын тап',
};
const AX = 0.16, CM = 0.01, L1X = -0.3, Z = 0.05, H0 = 0.02;

export default function (lab) {
  const P = lab.controls([
    { type: 'range', key: 'd1', label: 'Нәрседен 1-линзаға дейін d₁', min: 6, max: 40, step: 1, value: 15, unit: 'см', digits: 0 },
    { type: 'range', key: 'F1', label: '1-линзаның фокус аралығы F₁', min: -15, max: 20, step: 1, value: 10, unit: 'см', digits: 0 },
    { type: 'range', key: 'F2', label: '2-линзаның фокус аралығы F₂', min: -15, max: 20, step: 1, value: 8, unit: 'см', digits: 0 },
    { type: 'range', key: 'L', label: 'Линзалар арасы l', min: 10, max: 70, step: 1, value: 45, unit: 'см', digits: 0 },
    { type: 'range', key: 's', label: '2-линзадан экранға дейін s', min: 2, max: 60, step: 0.5, value: 20, unit: 'см', digits: 1 },
    { type: 'button', key: 'auto', label: 'Экранды кескінге қою' },
    { type: 'check', key: 'rays', label: 'Сәулелерді көрсету', value: true },
  ], changed);
  const calc = () => lensSystem(P.d1 * CM, P.F1 * CM, P.F2 * CM, P.L * CM);
  const cm = (v) => (isFinite(v) ? v / CM : null);
  lab.readouts([
    { key: 'f1', label: '1-линзаның кескіні f₁', unit: 'см', digits: 1 },
    { key: 'd2', label: '2-линза үшін нәрсе d₂ = l − f₁', unit: 'см', digits: 1 },
    { key: 'f2', label: '2-линзаның кескіні f₂', unit: 'см', digits: 1 },
    { key: 'G1', label: 'Γ₁ = −f₁/d₁', digits: 2 },
    { key: 'G2', label: 'Γ₂ = −f₂/d₂', digits: 2 },
    { key: 'G', label: 'Жүйенің үлкейтуі Γ = Γ₁·Γ₂', digits: 2 },
    { key: 'kind', label: 'Соңғы кескін' },
    { key: 'scr', label: 'Экрандағы кескін' },
  ], () => {
    const c = calc();
    const kind = !isFinite(c.f2) ? 'шексіздікте (параллель шоқ)' : `${c.f2 > 0 ? 'нақты' : 'жорамал'}, ${c.G > 0 ? 'тура' : 'төңкерілген'}, ${Math.abs(c.G) > 1 ? 'үлкейтілген' : 'кішірейтілген'}`;
    const scr = !(c.f2 > 0) ? 'жоқ (кескін жорамал)' : Math.abs(P.s * CM - c.f2) < 0.004 ? 'анық' : 'бұлыңғыр — экранды жылжыт';
    return { f1: cm(c.f1), d2: cm(c.d2), f2: cm(c.f2), G1: isFinite(c.G1) ? c.G1 : null, G2: isFinite(c.G2) ? c.G2 : null, G: isFinite(c.G) ? c.G : null, kind, scr };
  });
  lab.charts();
  const chF = lab.chart({ title: 'Соңғы кескін орнының линзалар арасына тәуелділігі f₂(l)', x: { label: 'l, см', min: 10, max: 70 }, y: { label: 'f₂, см', min: -60, max: 60 }, series: [{ name: 'f₂(l)', color: '#1f5fd1', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  const chG = lab.chart({ title: 'Жүйенің үлкейтуі Γ(l)', x: { label: 'l, см', min: 10, max: 70 }, y: { label: 'Γ', min: -10, max: 10 }, series: [{ name: 'Γ(l)', color: '#7a3fb0', width: 2 }, { name: 'қазір', color: '#d2382b', width: 0, dots: true }] });
  lab.note('Екі линзалы жүйеде кескінді біртіндеп саламыз: алдымен 1-линзаның кескінін табамыз, сол кескін 2-линза үшін нәрсе болады. Егер 1-линзаның кескіні 2-линзаның артында түзілсе (d₂ < 0), 2-линза үшін нәрсе жорамал. Жүйенің үлкейтуі — жеке үлкейтулердің көбейтіндісі. Микроскоп: қысқа фокусты объектив нақты үлкейтілген аралық кескін береді, окуляр оны лупа сияқты тағы үлкейтеді; телескоп (Кеплер түтігі): F₁ + F₂ = l болғанда шоқ параллель шығады.');

  // ---------- скамья ----------
  const bench = I.opticalBench({ L: 1.55 }); bench.group.position.set(0.02, TABLE_Y, Z); lab.add(bench.group);
  const yA = TABLE_Y + bench.top + AX;
  const mkRider = () => { const r = I.rider(AX); r.group.position.set(0, TABLE_Y + bench.top - 0.03, Z); lab.add(r.group); return r; };
  const rObj = mkRider(), rL1 = mkRider(), rL2 = mkRider(), rScr = mkRider();
  const obj = I.lightObject(); obj.setH(H0); lab.add(obj.group);
  const scr = I.screen({ w: 0.12, h: 0.1 }); lab.add(scr.group);
  let lens1 = null, lens2 = null;
  const buildLens = (old, F, x) => { if (old) lab.scene.remove(old.group); const l = I.lensModel(lab.quality, { F: Math.abs(F) * CM, conv: F > 0, D: 0.05 }); l.group.position.set(x, yA, Z); lab.add(l.group); return l; };
  const im1 = I.arrow({ color: 0xff9d2e, radius: 0.0022 }), im2 = I.arrow({ color: 0x2fa84f, radius: 0.0026 }); lab.add(im1.group, im2.group);
  const t1 = lab.tag(rL1.group, 'Линза 1', new THREE.Vector3(0, AX + 0.06, 0)), t2 = lab.tag(rL2.group, 'Линза 2', new THREE.Vector3(0, AX + 0.06, 0));
  const ti1 = lab.tag(im1.group, 'кескін 1', new THREE.Vector3()), ti2 = lab.tag(im2.group, 'соңғы кескін', new THREE.Vector3());
  const NR = 3, rays = Array.from({ length: NR }, () => [0, 1, 2].map(() => { const b = I.beam({ color: 0xffc83a, radius: 0.0007 }); lab.add(b.group); return b; }));
  const virt = Array.from({ length: NR }, () => { const b = I.beam({ color: 0xffe9a8, radius: 0.0004 }); lab.add(b.group); return b; });
  lab.draggable(scr.group, { normal: new THREE.Vector3(0, 0, 1), onDrag(p) { const x2 = L1X + P.L * CM, v = Math.min(60, Math.max(2, Math.round(((p.x - x2) / CM) * 2) / 2)); lab.setP('s', v); P.s = v; update(); } });

  function drawScreen(c) {
    const s = P.s * CM;
    scr.img.redraw((ctx, W, H) => {
      const ppm = W / scr.w, cx = W / 2, cy = H / 2;
      ctx.fillStyle = '#8d8a84'; ctx.fillRect(0, 0, W, H);
      if (!(c.f2 > 0) || !isFinite(c.G)) return;
      const blur = (2 * lens2.a * Math.abs(s - c.f2)) / c.f2, G = c.G, h = H0;
      const bright = Math.min(1, 0.9 / (0.35 + G * G * 0.5 + (blur * ppm) / 40));
      ctx.save(); ctx.filter = `blur(${Math.max(0, (blur * ppm) / 2.2).toFixed(1)}px)`; ctx.fillStyle = `rgba(255,246,220,${bright.toFixed(3)})`;
      const t = h * 0.14, rect = (z0, y0, zw, yh) => { const zA = G * z0, zB = G * (z0 + zw), ya = G * y0, yb = G * (y0 + yh); ctx.fillRect(cx + Math.min(zA, zB) * ppm, cy - Math.max(ya, yb) * ppm, Math.abs(zB - zA) * ppm, Math.abs(yb - ya) * ppm); };
      rect(-t / 2, 0, t, h); rect(-t / 2, h - t, h * 0.55, t); rect(-t / 2, h * 0.55 - t / 2, h * 0.38, t);
      ctx.restore();
    });
  }
  const W = (x, y) => new THREE.Vector3(x, yA + y, Z);
  function update() {
    const c = calc(), x1 = L1X, x2 = L1X + P.L * CM, x0 = x1 - P.d1 * CM, xs = x2 + P.s * CM;
    rObj.group.position.x = x0; rL1.group.position.x = x1; rL2.group.position.x = x2; rScr.group.position.x = xs;
    obj.group.position.set(x0, yA, Z); scr.group.position.set(xs, yA, Z);
    if (lens1) lens1.group.position.x = x1; if (lens2) lens2.group.position.x = x2;
    drawScreen(c);
    // аралық және соңғы кескін нұсқарлары
    const show = (a, tg, xi, hi, real) => { const ok = isFinite(xi) && isFinite(hi) && Math.abs(hi) < 0.2 && xi > -0.8 && xi < 0.85; a.group.visible = ok; tg.hidden = !ok; if (!ok) return; a.set(W(xi, 0), new THREE.Vector3(0, hi, 0), 1); a.group.children.forEach((m) => { m.material.transparent = true; m.material.opacity = real ? 1 : 0.45; }); tg.offset.set(0, hi + Math.sign(hi || 1) * 0.02, 0); };
    show(im1, ti1, x1 + c.f1, c.G1 * H0, c.f1 > 0 && c.d2 > 0); show(im2, ti2, x2 + c.f2, c.G * H0, c.f2 > 0);
    ti1.set(c.f1 > 0 && c.d2 < 0 ? 'кескін 1 (2-линза үшін жорамал нәрсе)' : `кескін 1 (${c.f1 > 0 ? 'нақты' : 'жорамал'})`); ti2.set(`соңғы кескін (${c.f2 > 0 ? 'нақты' : 'жорамал'})`);
    // параксиал сәулелер: нәрсенің ұшынан 3 сәуле (параллель, 1-линза центрі арқылы, F₁ арқылы)
    const F1 = P.F1 * CM, F2 = P.F2 * CM, d1 = P.d1 * CM, Lm = P.L * CM;
    const u0s = [0, -H0 / d1, -H0 / (d1 - F1)];
    const xEnd = c.f2 > 0 && isFinite(c.f2) ? Math.max(P.s * CM, Math.min(c.f2 * 1.15, 0.6)) : 0.3;
    u0s.forEach((u0, i) => {
      const [a, b, e] = rays[i];
      const on = P.rays && isFinite(u0) && Math.abs(d1 - F1) > 1e-6;
      let y = H0, u = u0; const p0 = W(x0, y); y += u * d1; const p1 = W(x1, y); u -= y / F1; y += u * Lm; const p2 = W(x2, y); u -= y / F2;
      const yEnd = y + u * Math.min(xEnd, P.s * CM < xEnd && c.f2 > 0 ? xEnd : xEnd);
      const clip = (q) => Math.abs(q.y - yA) < 0.15;
      if (on && clip(p1) && clip(p2)) { a.set(p0, p1, 0.9); b.set(p1, p2, 0.9); e.set(p2, W(x2 + xEnd, Math.max(-0.15, Math.min(0.15, yEnd))), 0.9); } else { a.group.visible = b.group.visible = e.group.visible = false; }
      // жорамал соңғы кескін: сынған сәуленің артқа созындысы
      if (on && clip(p2) && c.f2 < 0 && isFinite(c.f2) && Math.abs(c.f2) < 0.8) virt[i].set(p2, W(x2 + c.f2, y + u * c.f2), 0.35); else virt[i].group.visible = false;
          });
    chF.set(1, isFinite(c.f2) ? [[P.L, c.f2 / CM]] : []); chG.set(1, isFinite(c.G) ? [[P.L, c.G]] : []);
  }
  function theory() {
    const f = [], g = [];
    for (let l = 10; l <= 70.001; l += 0.25) { const c = lensSystem(P.d1 * CM, P.F1 * CM, P.F2 * CM, l * CM); f.push([l, isFinite(c.f2) && Math.abs(c.f2 / CM) < 60 ? c.f2 / CM : NaN]); g.push([l, isFinite(c.G) && Math.abs(c.G) < 10 ? c.G : NaN]); }
    chF.set(0, f); chG.set(0, g);
  }
  function changed(key) {
    for (const k of ['F1', 'F2']) if (P[k] === 0) { P[k] = key === k ? 1 : P[k]; lab.setP(k, P[k]); }
    if (key === 'auto') { const c = calc(); if (c.f2 > 0 && c.f2 / CM <= 60) { const v = Math.max(2, Math.round((c.f2 / CM) * 10) / 10); P.s = v; lab.setP('s', v); } }
    if (key === 'F1' || !lens1) lens1 = buildLens(lens1, P.F1, L1X);
    if (key === 'F2' || !lens2) lens2 = buildLens(lens2, P.F2, L1X + P.L * CM);
    if (key !== 's' && key !== 'rays' && key !== 'auto') theory();
    update();
  }
  changed(null); changed('auto');
  void fmt; void t1; void t2;
}
