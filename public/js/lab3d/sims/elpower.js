// №7 зертханалық жұмыс: электр тогының жұмысы мен қуаты. Тұрмыстық құрал желіге (220 В) электр санауыш арқылы қосылған.
// A = P·t, I = P/U, құны = A·тариф. Уақыт жылдамдатылған: экрандағы 1 с = 10 мин (2D нұсқамен бірдей), 24 сағаттан кейін тоқтайды.
// Құралдардың қуаты — төлқұжаттағы номинал мәндер (тоңазытқыштың компрессоры іс жүзінде ауық-ауық қосылады — бұл ескерілмеген).
import { THREE, TABLE_Y, fmt } from '../engine.js';
import * as I from '../instruments.js';

export const meta = {
  title: 'Электр тогының жұмысы мен қуаты: электр санауыш',
  view: { target: new THREE.Vector3(0.02, TABLE_Y + 0.14, 0), r: 1.05, th: 0.1, ph: 1.3 },
  tip: 'Құралды таңда, «Бастау» бас: санауыш энергияны есептейді · экрандағы 1 с = 10 мин',
};
const Y = TABLE_Y, U = 220, DEV = { b40: ['Қыздыру шамы 40 Вт', 40], b100: ['Қыздыру шамы 100 Вт', 100], led: ['Жарықдиодты шам 10 Вт', 10], kettle: ['Электр шәйнек 2000 Вт', 2000], iron: ['Үтік 1000 Вт', 1000], tv: ['Теледидар 120 Вт', 120], fridge: ['Тоңазытқыш 150 Вт', 150] };

export default function (lab) {
  const P = lab.controls([
    { type: 'select', key: 'dev', label: 'Тұрмыстық құрал', value: 'b100', options: Object.keys(DEV).map((k) => [k, DEV[k][0]]) },
    { type: 'range', key: 'tariff', label: 'Тариф', min: 15, max: 40, step: 1, value: 25, unit: '₸/кВт·сағ', digits: 0 },
  ], (k) => { if (k === 'dev') { lab.pause(); build(); init(); } });
  const S = { t: 0, done: false, disk: 0 };
  const Pw = () => DEV[P.dev][1];
  lab.readouts([
    { key: 'U', label: 'Кернеу U', unit: 'В', digits: 0 },
    { key: 'I', label: 'Ток күші I = P / U', unit: 'А', digits: 2 },
    { key: 'P', label: 'Қуат P = UI', unit: 'Вт', digits: 0 },
    { key: 't', label: 'Жұмыс уақыты', unit: 'сағ', digits: 2 },
    { key: 'A', label: 'Жұмыс A = Pt', unit: 'кВт·сағ', digits: 3 },
    { key: 'cost', label: 'Құны', unit: '₸', digits: 1 },
  ], () => { const A = (Pw() * S.t) / 1000; return { U, I: Pw() / U, P: Pw(), t: S.t, A, cost: A * P.tariff }; });
  lab.charts();
  const ch = lab.chart({ title: 'Жұмсалған энергия уақытқа тәуелді: A = P·t', x: { label: 't, сағ', min: 0, max: 24 }, y: { label: 'A, кВт·сағ', min: 0, minSpan: 0.5 }, series: [{ name: 'A(t)', color: '#d2382b', width: 2 }] });
  lab.note('Электр тогының жұмысы A = UIt = Pt. Тұрмыста энергия киловатт-сағатпен өлшенеді: 1 кВт·сағ = 1000 Вт · 3600 с = 3,6·10⁶ Дж. Санауыштың дискісі (немесе жыпылықтайтын шамы) жұмсалған энергияға пропорционал айналады — қуатты құралда жылдам. Салыстыр: 100 Вт шам мен 10 Вт жарықдиодты шам бірдей жарық береді, бірақ энергияны 10 есе аз жұмсайды.');

  // ---------- санауыш ----------
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 0.015), lab.MAT.wood({ tone: [170, 128, 84] })); board.position.set(-0.32, Y + 0.17, -0.08); lab.add(board);
  const meterBox = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.19, 0.06), lab.MAT.painted(0xe9ecef, 0.5)); meterBox.position.set(-0.32, Y + 0.2, -0.045); lab.add(meterBox);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.055), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.05 })); win.position.set(-0.32, Y + 0.17, -0.0148); lab.add(win);
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.002, 48), lab.MAT.metal('aluminum')); disk.position.set(-0.32, Y + 0.152, -0.03); lab.add(disk);
  const mark = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0025, 0.004), lab.MAT.painted(0xd2382b, 0.5)); mark.position.set(0, 0, 0.033); disk.add(mark);
  const lcdT = lab.MAT.drawTexture(320, 80, (c, w, h, s) => { c.fillStyle = '#c5d6b0'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a2614'; c.font = '700 46px ui-monospace, monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(s || '0000,000', w - 14, h / 2 + 2); });
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.0225), new THREE.MeshBasicMaterial({ map: lcdT.tex })); lcd.position.set(-0.32, Y + 0.245, -0.0148); lab.add(lcd);
  const lbl = lab.MAT.drawTexture(256, 64, (c, w, h) => { c.fillStyle = '#e9ecef'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; c.font = '600 22px system-ui'; c.textAlign = 'center'; c.fillText('220 В · 50 Гц · кВт·сағ', w / 2, 24); c.font = '18px system-ui'; c.fillText('600 айн/(кВт·сағ)', w / 2, 50); });
  const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.025), new THREE.MeshBasicMaterial({ map: lbl.tex })); lb.position.set(-0.32, Y + 0.275, -0.0148); lab.add(lb);
  lab.tag(meterBox, 'Электр санауыш', new THREE.Vector3(0, 0.12, 0));
  // амперметр
  const am = I.meter({ kind: 'A', max: 10, minor: 0.2, labels: 2 }); am.group.position.set(-0.1, Y, 0.1); am.group.rotation.y = 0.25; lab.add(am.group);
  lab.tag(am.group, 'Амперметр', new THREE.Vector3(0, 0.12, 0));
  // розетка
  const sock = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.02), lab.MAT.plastic(0xf4f4f2)); sock.position.set(-0.32, Y + 0.06, -0.065); lab.add(sock);
  const wM = I.wire({ color: 0x222222 }); lab.add(wM.group);
  const wA = I.wire({ color: 0x222222 }); lab.add(wA.group);
  // ---------- құрал ----------
  const dev = new THREE.Group(); dev.position.set(0.2, Y, 0); lab.add(dev);
  let glow = null, steam = null, tvScreen = null, plugPt = new THREE.Vector3();
  const devTag = lab.tag(dev, '', new THREE.Vector3(0, 0.3, 0));
  function bulb(led) {
    const g = new THREE.Group();
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.02, 32), lab.MAT.painted(0x2b3138, 0.5)); stand.position.y = 0.01; g.add(stand);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 16), lab.MAT.metal('chrome')); pole.position.y = 0.08; g.add(pole);
    const sockB = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 20), lab.MAT.metal('brass')); sockB.position.y = 0.155; g.add(sockB);
    const mat = new THREE.MeshStandardMaterial({ color: led ? 0xf4f6f8 : 0xfff3c4, emissive: led ? 0xe8f2ff : 0xffb347, emissiveIntensity: 0, transparent: true, opacity: 0.85, roughness: 0.2 });
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.03, 32, 24), mat); gl.position.y = 0.195; gl.scale.y = 1.15; g.add(gl);
    const light = new THREE.PointLight(led ? 0xe8f2ff : 0xffc070, 0, 1.2); light.position.y = 0.2; g.add(light);
    glow = (on) => { mat.emissiveIntensity = on ? (led ? 1.4 : Math.min(1.6, Pw() / 70)) : 0; light.intensity = on ? (led ? 0.9 : Pw() / 100) : 0; };
    return g;
  }
  function build() {
    dev.clear(); glow = null; steam = null; tvScreen = null;
    const k = P.dev;
    if (k[0] === 'b' || k === 'led') { dev.add(bulb(k === 'led')); plugPt.set(0.2, Y + 0.01, -0.03); }
    else if (k === 'kettle') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.17, 40), lab.MAT.metal('chrome')); body.position.y = 0.1; dev.add(body);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.015, 40), lab.MAT.plastic(0x222222)); base.position.y = 0.0075; dev.add(base);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.009, 10, 30, Math.PI), lab.MAT.plastic(0x222222)); handle.rotation.z = -Math.PI / 2; handle.position.set(0.06, 0.1, 0); dev.add(handle);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.02, 40), lab.MAT.plastic(0x222222)); lid.position.y = 0.195; dev.add(lid);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.004, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2c7be5, emissive: 0x2c7be5, emissiveIntensity: 0 })); led.position.set(0.065, 0.02, 0.03); dev.add(led);
      steam = new THREE.Group(); steam.position.y = 0.22; dev.add(steam);
      for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false })); steam.add(s); }
      glow = (on) => { led.material.emissiveIntensity = on ? 2 : 0; steam.visible = on; };
      plugPt.set(0.2, Y + 0.01, -0.06);
    } else if (k === 'iron') {
      const sh = new THREE.Shape(); sh.moveTo(-0.08, 0); sh.lineTo(0.08, 0); sh.quadraticCurveTo(0.08, 0.02, -0.02, 0.035); sh.lineTo(-0.08, 0.035); sh.closePath();
      const body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005 }), lab.MAT.painted(0xc8382c, 0.4)); body.position.set(0, 0.012, -0.035); dev.add(body);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.01, 0.08), lab.MAT.metal('chrome')); sole.position.y = 0.006; dev.add(sole);
      const hnd = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 10, 24, Math.PI), lab.MAT.plastic(0x222222)); hnd.position.set(-0.025, 0.05, 0); dev.add(hnd);
      const heat = new THREE.MeshStandardMaterial({ color: 0xff5a1f, emissive: 0xff3000, emissiveIntensity: 0, transparent: true, opacity: 0.0 });
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.172, 0.004, 0.082), heat); h.position.y = 0.001; dev.add(h);
      glow = (on) => { heat.opacity = on ? 0.7 : 0; heat.emissiveIntensity = on ? 1.2 : 0; };
      plugPt.set(0.13, Y + 0.01, 0);
    } else if (k === 'tv') {
      const sc = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.015), lab.MAT.plastic(0x16181b)); sc.position.y = 0.13; dev.add(sc);
      tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.245, 0.145), new THREE.MeshStandardMaterial({ color: 0x050607, emissive: 0x2f6fd1, emissiveIntensity: 0 })); tvScreen.position.set(0, 0.13, 0.0078); dev.add(tvScreen);
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.02), lab.MAT.plastic(0x333333)); st.position.y = 0.03; dev.add(st);
      const ft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.008, 0.06), lab.MAT.plastic(0x333333)); ft.position.y = 0.004; dev.add(ft);
      glow = (on) => { tvScreen.material.emissiveIntensity = on ? 0.9 : 0; };
      plugPt.set(0.2, Y + 0.01, -0.02);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.29, 0.12), lab.MAT.painted(0xeef1f3, 0.35)); body.position.y = 0.145; dev.add(body);
      for (const y of [0.2, 0.09]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.05, 0.01), lab.MAT.metal('chrome')); h.position.set(0.05, y, 0.065); dev.add(h); }
      const gap = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.003, 0.002), lab.MAT.painted(0x9aa3ab, 0.5)); gap.position.set(0, 0.17, 0.061); dev.add(gap);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.003, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2ecc71, emissive: 0x2ecc71, emissiveIntensity: 0 })); led.position.set(-0.05, 0.26, 0.061); dev.add(led);
      glow = (on) => { led.material.emissiveIntensity = on ? 2 : 0; };
      plugPt.set(0.2, Y + 0.01, -0.06);
    }
    devTag.set(`${DEV[k][0]} · I = ${fmt(Pw() / U, 2)} А`); devTag.offset.set(0, k === 'fridge' ? 0.33 : k === 'iron' ? 0.1 : 0.26, 0);
    const sp = new THREE.Vector3(-0.32, Y + 0.06, -0.055);
    wM.set(sp, new THREE.Vector3(-0.15, Y + 0.02, 0.08), Y); wA.set(new THREE.Vector3(-0.05, Y + 0.02, 0.1), plugPt, Y);
  }
  lab.onStep((dt) => {
    if (S.done) init();
    S.t += dt / 6; // сағат: 1 с = 1/6 сағ = 10 мин
    S.disk += (((Pw() * dt) / 6 / 1000) * 600) * Math.PI * 2; // 600 айн/кВт·сағ
    ch.push(0, S.t, (Pw() * S.t) / 1000);
    if (S.t >= 24) { S.t = 24; S.done = true; lab.pause(); }
  });
  lab.onFrame((dt, t) => {
    const on = lab.clock.running || S.t > 0;
    if (glow) glow(on);
    am.update(on ? Pw() / U : 0, dt);
    disk.rotation.y = S.disk;
    lcdT.redraw(((Pw() * S.t) / 1000).toFixed(3).replace('.', ',').padStart(8, '0'));
    if (steam) steam.children.forEach((s, i) => { const u = (t * 0.5 + i / 6) % 1; s.position.set(Math.sin(i * 2 + t) * 0.01, u * 0.12, 0); s.scale.setScalar(0.5 + u * 1.5); s.material.opacity = 0.35 * (1 - u); });
    if (tvScreen && on) tvScreen.material.emissive.setHSL((t * 0.05) % 1, 0.6, 0.35);
  });
  function init() { S.t = 0; S.done = false; ch.clear(); }
  lab.onReset(init);
  lab.view('Санауыш', { target: new THREE.Vector3(-0.32, Y + 0.2, -0.02), r: 0.38, th: 0, ph: 1.5 });
  build(); init();
}
