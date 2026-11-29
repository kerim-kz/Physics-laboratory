/**
 * ҰБТ Дайындық Алаңы: сервер (Google Apps Script + Google Sheets).
 * Оқушыларды тіркейді, кіргізеді, прогресін сақтайды және нәтижелерін кестеге жазады.
 *
 * Орнату (бір рет):
 *  1. Жаңа Google кестесін ашыңыз → Кеңейтімдер (Extensions) → Apps Script.
 *  2. Осы файлдың мазмұнын толық көшіріп қойыңыз.
 *  3. Төмендегі CLASS_CODES тізіміне өз сынып кодтарыңызды жазыңыз да, сақтаңыз.
 *  4. Тізімнен «setup» функциясын таңдап, «Іске қосу» (Run) басыңыз. Рұқсат беріңіз.
 *  5. Deploy → New deployment → түрі: Web app.
 *       Execute as: Me (өзім),  Who has access: Anyone (кез келген адам).
 *  6. Шыққан …/exec сілтемесін сайттағы config.js файлына қойыңыз.
 *
 * Кодты кейін өзгертсеңіз: Deploy → Manage deployments → қарындаш → Version: New version → Deploy.
 */

// Тіркелу кезінде сұралатын сынып кодтары. Бос тізім [] болса, код сұралмайды.
const CLASS_CODES = ['FIZ11'];

const ACC = 'Оқушылар';
const RES = 'Нәтижелер';
const SUM = 'Жиынтық';
const ACC_HEAD = ['Логин', 'Аты-жөні', 'Сынып', 'Сынып коды', 'Тіркелген', 'Соңғы кіру', 'Уақытша құпиясөз', 'hash', 'salt', 'token', 'progress'];
const RES_HEAD = ['Уақыты', 'Логин', 'Аты-жөні', 'Сынып', 'Режим', 'Пән', 'Балл', 'Максимум', '%', '140-қа шаққанда', 'Тақырыптар / бөлімдер'];
// бағандар нөмірі (0-ден)
const C = { login: 0, name: 1, cls: 2, code: 3, created: 4, seen: 5, temp: 6, hash: 7, salt: 8, token: 9, progress: 10 };

function doGet() {
  return out_({ ok: true, app: 'ubt' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return out_({ ok: false, error: 'busy' });
  try {
    const d = JSON.parse(e.postData.contents);
    const fn = { register: register_, login: login_, me: me_, save: save_, result: result_ }[d.action];
    if (!fn) return out_({ ok: false, error: 'bad_action' });
    return out_(fn(d));
  } catch (err) {
    return out_({ ok: false, error: 'server' });
  } finally {
    lock.releaseLock();
  }
}

function register_(d) {
  const codes = CLASS_CODES.map(c => String(c).trim().toUpperCase());
  const code = String(d.code || '').trim().toUpperCase();
  if (codes.length && codes.indexOf(code) < 0) return { ok: false, error: 'bad_code' };
  const login = String(d.login || '').trim().toLowerCase();
  if (!/^[a-z0-9_.]{3,20}$/.test(login)) return { ok: false, error: 'bad_login' };
  const pw = String(d.password || '');
  if (pw.length < 6 || pw.length > 100) return { ok: false, error: 'bad_password' };
  const name = String(d.name || '').trim();
  if (name.length < 2 || name.length > 60) return { ok: false, error: 'bad_name' };
  const cls = String(d.cls || '').trim().toUpperCase();
  if (cls.length < 1 || cls.length > 8) return { ok: false, error: 'bad_class' };
  const sh = sheet_(ACC, ACC_HEAD);
  if (find_(sh, C.login, login)) return { ok: false, error: 'login_taken' };
  const salt = Utilities.getUuid();
  const token = Utilities.getUuid() + Utilities.getUuid();
  const now = new Date();
  sh.appendRow([login, text_(name), text_(cls), code, now, now, '', hash_(salt, pw), salt, token, '']);
  return { ok: true, token: token, login: login, name: name, cls: cls, state: null };
}

function login_(d) {
  const sh = sheet_(ACC, ACC_HEAD);
  const login = String(d.login || '').trim().toLowerCase();
  const pw = String(d.password || '');
  const hit = find_(sh, C.login, login);
  if (!hit || !pw) return { ok: false, error: 'wrong' };
  const row = hit.values;
  const temp = String(row[C.temp] || '');
  let ok = false;
  if (temp && pw === temp) {
    // мұғалім берген уақытша құпиясөз: оны тұрақты етіп сақтап, бағанды тазалаймыз
    const salt = Utilities.getUuid();
    sh.getRange(hit.row, C.temp + 1, 1, 3).setValues([['', hash_(salt, pw), salt]]);
    ok = true;
  } else {
    ok = row[C.hash] && hash_(row[C.salt], pw) === row[C.hash];
  }
  if (!ok) return { ok: false, error: 'wrong' };
  let token = row[C.token];
  if (!token) { token = Utilities.getUuid() + Utilities.getUuid(); sh.getRange(hit.row, C.token + 1).setValue(token); }
  sh.getRange(hit.row, C.seen + 1).setValue(new Date());
  return profile_(row, token);
}

function me_(d) {
  const sh = sheet_(ACC, ACC_HEAD);
  const hit = d.token ? find_(sh, C.token, String(d.token)) : null;
  if (!hit) return { ok: false, error: 'bad_token' };
  sh.getRange(hit.row, C.seen + 1).setValue(new Date());
  return profile_(hit.values, hit.values[C.token]);
}

function save_(d) {
  const sh = sheet_(ACC, ACC_HEAD);
  const hit = d.token ? find_(sh, C.token, String(d.token)) : null;
  if (!hit) return { ok: false, error: 'bad_token' };
  const st = d.state || {};
  const clean = {
    attempts: Array.isArray(st.attempts) ? st.attempts.slice(-40) : [],
    wrong: st.wrong && typeof st.wrong === 'object' ? st.wrong : {},
    stats: st.stats && typeof st.stats === 'object' ? st.stats : {},
    updatedAt: Number(st.updatedAt) || Date.now()
  };
  let json = JSON.stringify(clean);
  while (json.length > 45000 && clean.attempts.length) { clean.attempts.shift(); json = JSON.stringify(clean); }
  if (json.length > 45000) return { ok: false, error: 'too_big' };
  sh.getRange(hit.row, C.progress + 1).setValue(json);
  return { ok: true };
}

function result_(d) {
  const acc = sheet_(ACC, ACC_HEAD);
  const hit = d.token ? find_(acc, C.token, String(d.token)) : null;
  if (!hit) return { ok: false, error: 'bad_token' };
  const v = hit.values;
  const pts = Number(d.pts) || 0;
  const max = Number(d.max) || 0;
  const scaled = (d.scaled === '' || d.scaled == null) ? '' : Number(d.scaled);
  sheet_(RES, RES_HEAD).appendRow([
    new Date(), v[C.login], v[C.name], v[C.cls],
    text_(d.mode, 20), text_(d.subject, 80), pts, max,
    max ? Math.round(pts / max * 100) : '', scaled, text_(d.details, 500)
  ]);
  return { ok: true };
}

/* ---------- көмекші функциялар ---------- */
function profile_(row, token) {
  let state = null;
  try { state = row[C.progress] ? JSON.parse(row[C.progress]) : null; } catch (e) { state = null; }
  return { ok: true, token: token, login: row[C.login], name: String(row[C.name]).replace(/^'/, ''), cls: String(row[C.cls]).replace(/^'/, ''), state: state };
}

function find_(sh, col, value) {
  const last = sh.getLastRow();
  if (last < 2) return null;
  const vals = sh.getRange(2, 1, last - 1, ACC_HEAD.length).getValues();
  for (let i = 0; i < vals.length; i++) {
    if (String(vals[i][col]) === value) return { row: i + 2, values: vals[i] };
  }
  return null;
}

function hash_(salt, pw) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + pw, Utilities.Charset.UTF_8);
  return Utilities.base64Encode(bytes);
}

// Оқушы енгізген мәтін формула ретінде оқылмауы үшін.
function text_(v, n) {
  let s = String(v == null ? '' : v).slice(0, n || 100);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function sheet_(name, head) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(head);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, head.length).setFontWeight('bold');
  }
  return sh;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Бір рет іске қосыңыз: үш парақты жасайды және қызметтік бағандарды жасырады.
function setup() {
  const acc = sheet_(ACC, ACC_HEAD);
  acc.hideColumns(C.hash + 1, 4);                       // hash, salt, token, progress
  acc.getRange('E:F').setNumberFormat('dd.MM.yyyy HH:mm');
  acc.getRange('G1').setNote('Оқушы құпиясөзін ұмытса: осы бағанға уақытша құпиясөз жазыңыз. Оқушы сонымен кіреді, содан кейін ол оның тұрақты құпиясөзі болады.');
  const res = sheet_(RES, RES_HEAD);
  res.getRange('A:A').setNumberFormat('dd.MM.yyyy HH:mm');
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sum = ss.getSheetByName(SUM);
  if (!sum) sum = ss.insertSheet(SUM);
  sum.clear();
  sum.getRange('A1').setFormula(
    "=QUERY('" + RES + "'!A:K, \"select D, C, count(G), avg(I), max(J), max(A) " +
    "where B is not null group by D, C order by D, C " +
    "label D 'Сынып', C 'Оқушы', count(G) 'Тест саны', avg(I) 'Орташа %', max(J) 'Ең жоғары симуляция (/140)', max(A) 'Соңғы тест'\", 1)");
  sum.setFrozenRows(1);
  sum.getRange(1, 1, 1, 6).setFontWeight('bold');
  sum.getRange('D:D').setNumberFormat('0');
  sum.getRange('F:F').setNumberFormat('dd.MM.yyyy HH:mm');
}
