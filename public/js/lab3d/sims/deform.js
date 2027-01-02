// Деформация түрлері (созылу, сығылу, иілу) және серпімді/пластикалық деформация. Күшті алып тастағанда серпімді дене бастапқы
// пішініне оралады, пластикалық дене оралмайды. Модель 2D нұсқамен бірдей: серпімді денеде 1 Н → 3 мм, пластикалық денеде деформация
// 1,6 есе үлкен және күш алынғанда сақталады (материалдардың нақты қатаңдығы емес — сапалық салыстыру).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';

export const meta = {
  title: 'Деформация түрлері: серпімді және пластикалық',
  view: { target: new THREE.Vector3(0, TABLE_Y + 0.15, 0), r: 0.75, th: 0.2, ph: 1.32 },
  tip: 'Күшті өзгертіп, сосын «Күшті алып тастау» батырмасын бас · дене бастапқы пішініне орала ма?',
};
const Y = TABLE_Y, K = 3; // мм/Н

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'type', label: 'Деформация түрі', value: 'stretch', options: [['stretch', 'Созылу'], ['compress', 'Сығылу'], ['bend', 'Иілу']] },
    { type: 'select', key: 'mat', label: 'Материал', value: 'elastic', options: [['elastic', 'Серпімді (болат серіппе / губка / ағаш сызғыш)'], ['plastic', 'Пластикалық (пластилин / қорғасын)']] },
    { type: 'range', key: 'F', label: 'Түсірілген күш F', min: 0, max: 10, step: 0.5, value: 4, unit: 'Н', digits: 1 },
    { type: 'button', key: 'off', label: 'Күшті алып тастау' },
    { type: 'button', key: 'fresh', label: 'Жаңа үлгі алу', when: (p) => p.mat === 'plastic' },
  ], (k) => {
    if (k === 'off') lab.setP('F', 0);
    if (k === 'fresh') { S.d = 0; S.perm = 0; lab.setP('F', 0); }
    if (k === 'type' || k === 'mat') { S.d = 0; S.perm = 0; build(); }
  });
  const S = { d: 0, perm: 0 };
  const el = () => P.mat === 'elastic';
  const NAMES = { stretch: ['Болат серіппе', 'Пластилин білеуше'], compress: ['Губка (көбік резеңке)', 'Пластилин кесегі'], bend: ['Ағаш сызғыш', 'Қорғасын пластина'] };
  lab.readouts([
    { key: 'F', label: 'Күш F', unit: 'Н', digits: 1 },
    { key: 'd', label: 'Деформация', unit: 'мм', digits: 1 },
    { key: 'p', label: 'Қалдық деформация', unit: 'мм', digits: 1 },
    { key: 'kind', label: 'Деформация сипаты' },
  ], () => ({ F: P.F, d: S.d, p: el() ? 0 : S.perm, kind: S.d < 0.2 ? 'деформация жоқ' : P.F === 0 ? (el() ? 'серпімді: пішіні қалпына келеді' : 'пластикалық: пішіні қалпына келмейді') : 'дене деформацияланған' }));
  lab.charts();
  const ch = lab.chart({ title: 'Деформацияның күшке тәуелділігі', x: { label: 'F, Н', min: 0, max: 10 }, y: { label: 'Δ, мм', min: 0, max: 50 }, series: [{ name: 'Серпімді: Δ = kF', color: '#1f6feb', width: 2 }, { name: 'Өлшенген нүктелер', color: '#d2382b', dots: true, width: 0 }] });
  ch.set(0, [[0, 0], [10, 30]]);
  lab.note('Серпімді деформация — күш алынғанда толық жойылатын деформация (серіппе, резеңке, болат сызғыш). Пластикалық деформация — күш алынғаннан кейін де сақталатын деформация (пластилин, қорғасын, сазбалшық). Шамадан тыс үлкен күште серпімді дененің өзі де пластикалық деформацияланады немесе бұзылады.');

  const root = new THREE.Group(); lab.add(root);
  const steel = lab.MAT.metal('steel'), plast = new THREE.MeshStandardMaterial({ color: 0x4fae4c, roughness: 0.65 }), leadM = lab.MAT.painted(0x7a8086, 0.5);
  const sponge = lab.MAT.drawTexture(256, 256, (c, w, h) => { c.fillStyle = '#e8c23a'; c.fillRect(0, 0, w, h); let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); c.fillStyle = 'rgba(150,110,20,.45)'; for (let i = 0; i < 260; i++) { c.beginPath(); c.ellipse(r() * w, r() * h, 2 + r() * 5, 2 + r() * 5, 0, 0, 7); c.fill(); } });
  const spongeM = new THREE.MeshStandardMaterial({ map: sponge.tex, roughness: 0.95 });
  const wood = lab.MAT.wood({ tone: [196, 160, 110] });
  const arF = I.arrow({ color: 0xd2382b, radius: 0.003 }); lab.add(arF.group);
  const fTag = lab.tag(arF.group, '', new THREE.Vector3());
  let spec = null, tagS = null, upd = () => {};
  const mkWeight = () => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 40), lab.MAT.metal('brass')); g.add(m); return { g, m }; };
  function build() {
    root.clear(); if (tagS) tagS.hidden = true;
    const t = P.type;
    if (t === 'stretch') {
      const st = I.stand({ height: 0.45, armLen: 0.2 }); st.group.position.set(-0.12, Y, 0); root.add(st.group); lab.scene.updateMatrixWorld(true);
      const top = st.hook.getWorldPosition(new THREE.Vector3());
      const ru = I.ruler({ length: 0.2, width: 0.025 }); ru.group.position.set(top.x + 0.06, top.y - 0.2, -0.01); root.add(ru.group);
      const L0 = 0.12, hs = I.helix({ R: 0.012, wire: 0.0013, turns: 16, L: L0 }); hs.mesh.position.copy(top); root.add(hs.mesh);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 32), plast); root.add(rod);
      const w = mkWeight(); root.add(w.g); const hook = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.0012, 8, 20), steel); root.add(hook);
      hs.mesh.visible = el(); rod.visible = !el();
      upd = () => {
        const L = L0 + S.d / 1000, yB = top.y - L;
        if (el()) hs.set(L); else { const r = 0.007 * Math.sqrt(L0 / L); rod.scale.set(r, L, r); rod.position.set(top.x, top.y - L / 2, 0); }
        hook.position.set(top.x, yB - 0.004, 0);
        const m = P.F / 9.8, h = Math.max(0.002, m / (8500 * Math.PI * 0.022 ** 2));
        w.g.visible = P.F > 0; w.m.scale.y = h; w.m.position.set(top.x, yB - 0.01 - h / 2, 0);
        arF.set(new THREE.Vector3(top.x + 0.045, yB - 0.01, 0.02), new THREE.Vector3(0, -P.F, 0), 0.008); fTag.offset.set(0.02, -P.F * 0.008, 0);
        return new THREE.Vector3(top.x, top.y - L / 2, 0);
      };
    } else if (t === 'compress') {
      const H0 = 0.11, W0 = 0.14, blk = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), el() ? spongeM : plast); root.add(blk);
      const press = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.08), steel); root.add(press);
      const ru = I.ruler({ length: 0.15, width: 0.025 }); ru.group.position.set(0.13, Y, 0.04); root.add(ru.group);
      upd = () => {
        const h = Math.max(0.02, H0 - (S.d / 1000) * 1.2), w = W0 * (el() ? 1 : Math.sqrt(H0 / h)), d = 0.09 * (el() ? 1 : Math.sqrt(H0 / h));
        blk.scale.set(w, h, d); blk.position.set(0, Y + h / 2, 0);
        press.visible = P.F > 0; press.position.set(0, Y + h + 0.0125, 0);
        arF.set(new THREE.Vector3(0, Y + h + 0.03 + P.F * 0.008, 0), new THREE.Vector3(0, -P.F, 0), 0.008); fTag.offset.set(0.02, P.F * 0.004, 0);
        return new THREE.Vector3(0, Y + h / 2, 0);
      };
    } else {
      const SPAN = 0.46, N = 60, geo = new THREE.BoxGeometry(SPAN + 0.06, el() ? 0.004 : 0.005, 0.03, N, 1, 1), base = geo.attributes.position.array.slice();
      const bar = new THREE.Mesh(geo, el() ? wood : leadM); root.add(bar);
      for (const s of [-1, 1]) { const sup = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.05), lab.MAT.painted(0x3a4249, 0.6)); sup.position.set((s * SPAN) / 2, Y + 0.05, 0); root.add(sup); const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 12), steel); edge.rotation.x = Math.PI / 2; edge.position.set((s * SPAN) / 2, Y + 0.102, 0); root.add(edge); }
      const w = mkWeight(); root.add(w.g);
      const ru = I.ruler({ length: 0.12, width: 0.02 }); ru.group.position.set(0.02, Y, 0.05); root.add(ru.group);
      const ys = Y + 0.108;
      upd = () => {
        const defl = (S.d / 1000) * 1.4, a = geo.attributes.position.array;
        for (let i = 0; i < a.length; i += 3) { const x = base[i], u = Math.max(0, Math.min(1, (x + SPAN / 2) / SPAN)); a[i + 1] = base[i + 1] - defl * Math.sin(Math.PI * u); }
        geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
        bar.position.set(0, ys, 0);
        const m = P.F / 9.8, h = Math.max(0.002, m / (8500 * Math.PI * 0.022 ** 2));
        w.g.visible = P.F > 0; w.m.scale.y = h; w.m.position.set(0, ys - defl + 0.003 + h / 2, 0);
        arF.set(new THREE.Vector3(0.05, ys - defl + 0.004 + P.F * 0.008, 0.02), new THREE.Vector3(0, -P.F, 0), 0.008); fTag.offset.set(0.02, P.F * 0.004, 0);
        return new THREE.Vector3(-0.12, ys, 0);
      };
    }
    spec = upd();
    tagS = lab.tag(new THREE.Object3D(), NAMES[P.type][el() ? 0 : 1], new THREE.Vector3(0, 0.08, 0)); tagS.obj.position.copy(spec); root.add(tagS.obj);
    ch.set(1, []);
  }
  let lastF = -1;
  lab.onFrame((dt) => {
    const target = el() ? P.F * K : Math.max(S.perm, P.F * K * 1.6);
    S.d += (target - S.d) * Math.min(1, dt * 6);
    if (!el()) S.perm = Math.max(S.perm, S.d);
    upd(); fTag.set(P.F > 0 ? `F = ${fmt(P.F, 1)} Н` : ''); fTag.hidden = P.F === 0;
    if (P.F !== lastF && Math.abs(S.d - target) < 0.05) { lastF = P.F; ch.push(1, P.F, S.d); }
  });
  build();
}
