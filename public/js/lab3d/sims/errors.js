// Өлшеу нәтижелерін өңдеу: маятниктің периодын қол секундомерімен бірнеше рет өлшеу. Орташа мән, орташа абсолют қателік,
// салыстырмалы қателік, гистограмма. Маятник ұзындығы 0,8 м (T₀ = 2π√(L/g) ≈ 1,794 с). Адам реакциясының кездейсоқ қателігі —
// қалыпты үлестірім, σ ≈ 0,12 с (бастау және тоқтату сәттерінің айырымы; 2D нұсқадағы модель).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';
import { measStats } from '../physics.js';

export const meta = {
  title: 'Өлшеу қателіктері: маятник периоды',
  view: { target: new THREE.Vector3(0.02, TABLE_Y + 0.35, 0.1), r: 1.7, th: 0.1, ph: 1.35 },
  tip: '«Өлшеу» батырмасын бірнеше рет бас · N тербелістің уақытын өлшеп, бір тербелістің периодын тап · N өскенде қателік қалай өзгереді?',
};
const L = 0.8, g = 9.81, T0 = 2 * Math.PI * Math.sqrt(L / g), SIG = 0.12, AMP = 0.22;
const randn = () => Math.sqrt(-2 * Math.log(Math.random() + 1e-12)) * Math.cos(2 * Math.PI * Math.random());

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'N', label: 'Бір өлшеудегі тербелістер саны N', value: '10', options: [['1', '1 тербеліс'], ['5', '5 тербеліс'], ['10', '10 тербеліс'], ['20', '20 тербеліс']] },
    { type: 'button', key: 'meas', label: 'Өлшеу (секундомер)' },
    { type: 'button', key: 'clr', label: 'Кестені тазалау' },
  ], (k) => {
    if (k === 'meas') { const N = +P.N; let t = N * T0 + SIG * randn() - SIG * randn() * 0.6; t = Math.round(t * 100) / 100; S.list.push(t / N); S.raw.push({ t, N }); S.sw = t; S.flash = 1; drawTable(); hist(); }
    if (k === 'clr') { S.list = []; S.raw = []; S.sw = 0; drawTable(); hist(); }
  });
  const S = { t: 0, list: [], raw: [], sw: 0, flash: 0 };
  lab.readouts([
    { key: 'n', label: 'Өлшеулер саны', digits: 0 },
    { key: 'mean', label: 'Орташа период T̄', unit: 'с', digits: 3 },
    { key: 'd', label: 'Орташа абсолют қателік ΔT', unit: 'с', digits: 3 },
    { key: 'eps', label: 'Салыстырмалы қателік ε', unit: '%', digits: 1 },
    { key: 'res', label: 'Нәтиже' },
  ], () => { const st = measStats(S.list); if (!st) return { n: 0, mean: null, d: null, eps: null, res: '—' }; return { n: st.n, mean: st.mean, d: st.d, eps: st.eps, res: `T = (${fmt(st.mean, 2)} ± ${fmt(st.d, 2)}) с` }; });
  lab.charts();
  const ch = lab.chart({ title: 'Өлшенген периодтардың таралуы (гистограмма)', x: { label: 'T, с', min: T0 - 0.15, max: T0 + 0.15 }, y: { label: 'саны', min: 0, minSpan: 3 }, series: [{ name: 'өлшеулер', color: '#2f7fd1', width: 2 }, { name: 'T̄', color: '#d2382b', width: 2 }, { name: 'T̄ ± ΔT', color: '#d2382b', width: 1, dash: [5, 4] }] });
  lab.note(`Кез келген өлшеудің қателігі бар. Қол секундомерінің негізгі қателігі — адамның реакция уақыты (≈ 0,1–0,2 с): ол N тербеліске бір-ақ рет кіреді, сондықтан бір тербеліске келетін қателік N есе азаяды. Бірнеше өлшеудің орташасы T̄ — ең ықтимал мән, ал ΔT = Σ|Tᵢ − T̄|/n — орташа абсолют қателік. Нәтиже T = T̄ ± ΔT түрінде жазылады. Теориялық мән: T₀ = 2π√(l/g) = ${fmt(T0, 3)} с (l = 0,8 м).`);

  // ---------- маятник ----------
  const st = I.stand({ height: 1.0, armLen: 0.25 }); st.group.position.set(-0.2, TABLE_Y, 0.15); st.group.rotation.y = -Math.PI / 2; lab.add(st.group);
  const pivot = new THREE.Group(); lab.scene.add(pivot);
  const str = I.string(); pivot.add(str.mesh);
  const ball = I.bob({ r: 0.0125 }); lab.add(ball.group);
  const sw = I.stopwatch(); sw.group.position.set(0.12, TABLE_Y, 0.3); sw.group.rotation.y = -0.3; lab.add(sw.group);
  const swTag = lab.tag(sw.group, 'Секундомер', new THREE.Vector3(0, 0.04, 0));
  const piv = new THREE.Vector3(); lab.scene.updateMatrixWorld(true); st.hook.getWorldPosition(piv); pivot.position.copy(piv);
  // ---------- өлшеу журналы (тақта) ----------
  const TW = 512, TH = 640, tab = lab.MAT.drawTexture(TW, TH, () => {});
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.4), new THREE.MeshStandardMaterial({ map: tab.tex, roughness: 0.9 })); sheet.position.set(0.42, TABLE_Y + 0.27, -0.05); sheet.rotation.y = -0.2; lab.add(sheet);
  const easel = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.01), lab.MAT.wood({ tone: [150, 110, 70] })); easel.position.set(0.42, TABLE_Y + 0.27, -0.056); easel.rotation.y = -0.2; lab.add(easel);
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.1, 0.012), lab.MAT.wood({ tone: [120, 86, 52] })); leg.position.set(0.42 + s * 0.13, TABLE_Y + 0.05, -0.06 + s * 0.026); leg.rotation.y = -0.2; lab.add(leg); }
  lab.tag(sheet, 'Өлшеу журналы', new THREE.Vector3(0, 0.22, 0));
  function drawTable() {
    const c = tab.canvas.getContext('2d'); c.fillStyle = '#fbfaf5'; c.fillRect(0, 0, TW, TH);
    c.fillStyle = '#1c2a3a'; c.font = '700 28px system-ui'; c.fillText('Өлшеу нәтижелері', 24, 44);
    c.font = '600 22px ui-monospace, monospace'; c.fillText('№    N    t, с     T = t/N, с', 24, 90); c.fillRect(20, 100, TW - 40, 2);
    const rows = S.raw.slice(-16), off = Math.max(0, S.raw.length - 16);
    c.font = '22px ui-monospace, monospace';
    rows.forEach((r, i) => { c.fillStyle = i === rows.length - 1 && S.flash > 0 ? '#c0392b' : '#243140'; c.fillText(`${String(off + i + 1).padStart(2)}   ${String(r.N).padStart(2)}   ${r.t.toFixed(2).replace('.', ',').padStart(6)}    ${(r.t / r.N).toFixed(3).replace('.', ',')}`, 24, 132 + i * 28); });
    if (!rows.length) { c.fillStyle = '#7a8590'; c.fillText('«Өлшеу» батырмасын бас', 24, 140); }
    const s = measStats(S.list); if (s) { c.fillStyle = '#c0392b'; c.font = '700 24px ui-monospace, monospace'; c.fillText(`T = (${s.mean.toFixed(2).replace('.', ',')} ± ${s.d.toFixed(2).replace('.', ',')}) с`, 24, TH - 30); }
    tab.tex.needsUpdate = true;
  }
  function hist() {
    const lo = T0 - 0.15, hi = T0 + 0.15, nb = 12, bins = new Array(nb).fill(0);
    S.list.forEach((T) => { const k = Math.floor(((T - lo) / (hi - lo)) * nb); if (k >= 0 && k < nb) bins[k]++; });
    const pts = []; bins.forEach((c, k) => { const a = lo + ((hi - lo) * k) / nb, b = lo + ((hi - lo) * (k + 1)) / nb; pts.push([a, 0], [a, c], [b, c], [b, 0]); }); ch.set(0, pts);
    const s = measStats(S.list), mx = Math.max(3, ...bins); if (s) { ch.set(1, [[s.mean, 0], [s.mean, mx]]); ch.set(2, [[s.mean - s.d, mx], [s.mean - s.d, 0], [s.mean + s.d, 0], [s.mean + s.d, mx]]); } else { ch.set(1, []); ch.set(2, []); }
  }
  lab.onStep((dt) => { S.t += dt; S.flash = Math.max(0, S.flash - dt * 0.5); });
  lab.onFrame(() => {
    const th = AMP * Math.cos((2 * Math.PI * S.t) / T0); pivot.rotation.z = th;
    str.set(L - 0.0125); ball.group.position.set(piv.x + Math.sin(th) * L, piv.y - Math.cos(th) * L, piv.z);
    sw.set(S.sw); swTag.set(S.sw ? `Секундомер: ${fmt(S.sw, 2)} с (${P.N} тербеліс)` : 'Секундомер');
  });
  lab.view('Журнал', { target: new THREE.Vector3(0.42, TABLE_Y + 0.27, -0.05), r: 0.55, th: -0.2, ph: 1.5 });
  drawTable(); hist(); lab.play();
}
