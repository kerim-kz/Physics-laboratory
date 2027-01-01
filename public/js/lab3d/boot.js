// Симуляция бетінде 3D зертхананы іске қосу. WebGL жоқ болса не оқушы «2D нұсқа» таңдаса — бұрынғы 2D симуляция қалады.
import { createLab, webglOk } from './engine.js';

const host = document.getElementById('lab3d');
const wrap2d = document.querySelector('.simwrap');
const to3d = document.getElementById('to3d');
const note = document.getElementById('lab3dNote');
const pref = () => { try { return localStorage.getItem('lab3d.mode'); } catch { return null; } };
const setPref = (v) => { try { localStorage.setItem('lab3d.mode', v); } catch { /* жеке режим */ } };
let started = false;

function show2d() {
  host.hidden = true; wrap2d.hidden = false; to3d.hidden = false;
  window.dispatchEvent(new Event('resize'));
}
async function start() {
  host.hidden = false; wrap2d.hidden = true; to3d.hidden = true;
  if (started) return;
  started = true;
  try {
    const mod = await import(`./sims/${host.dataset.sim}.js`);
    const lab = await createLab(host, { ...mod.meta, on2d: () => { setPref('2d'); show2d(); } });
    mod.default(lab);
    lab.ready();
    window.lab3d = lab; // тест пен мұғалімнің консольдан тексеруі үшін
  } catch (e) {
    console.error(e);
    started = false;
    note.hidden = false; note.textContent = '3D зертхананы бұл құрылғыда іске қосу мүмкін болмады — 2D нұсқа көрсетілді.';
    show2d();
  }
}
to3d.addEventListener('click', () => { setPref('3d'); start(); });
if (!webglOk()) { note.hidden = false; note.textContent = 'Бұл браузерде WebGL қолжетімсіз — 2D нұсқа көрсетілді.'; show2d(); to3d.hidden = true; }
else if (pref() === '2d') show2d();
else start();
