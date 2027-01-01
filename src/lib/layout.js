import { unreadCount } from './notify.js';
import { config } from '../config.js';
import { ROLE_NAME } from '../data/catalog.js';
import { html, raw } from './html.js';
import { asset } from './assets.js';
import { icon } from './icons.js';
import { getSettings } from './settings.js';
import { takeFlash } from './util.js';
import { SIMS } from '../data/sims.js';
import { clientDict, LANG_LABEL, LANG_NAME, LANGS, translateHtml } from './i18n.js';

const SIM_COUNT = SIMS.length;

// Бүйір мәзірдің бөлімдері: [мекенжай, атауы, белсенді кілт, белгіше]
const NAV = [
  ['', [['/', 'Басты бет', 'home', 'home']]],
  ['Оқу', [
    ['/formulas', 'Формулалар', 'formulas', 'formula'],
    ['/library', 'Кітапхана', 'library', 'book'],
    ['/olympiad', 'Олимпиадалық есептер', 'olympiad', 'trophy'],
    ['/scientists', 'Ғалымдар', 'scientists', 'user'],
  ]],
  ['Интерактив', [
    ['/sims', 'Симуляциялар', 'sims', 'sim'],
    ['/labs', 'Зертханалар', 'labs', 'lab'],
    ['/games', 'Ойындар', 'games', 'game'],
  ]],
  ['Құралдар', [
    ['/ai', 'ЖИ-көмекші', 'ai', 'spark'],
    ['/units', 'Бірліктер түрлендіргіші', 'units', 'swap'],
  ]],
  ['Емтиханға дайындық', [
    ['/intl', 'Халықаралық зерттеулер', 'intl', 'globe'],
    ['/exams/bbzhm', 'ББЖМ', 'bbzhm', 'exam'],
    ['/exams/ubt', 'ҰБТ', 'ubt', 'cap'],
  ]],
  ['Платформа', [
    ['/shop', 'Ақылы материалдар', 'shop', 'shop'],
    ['/schools', 'Мектептер', 'schools', 'school'],
  ]],
];

function navLink([href, label, key, ic], active) {
  const on = key === active;
  return html`<a href="${href}" class="${on ? 'on' : ''}"${on ? raw(' aria-current="page"') : ''}>${icon(ic, 17)}<span>${label}</span></a>`;
}

export const initials = (name) =>
  String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

function userSlot(user, csrf, unread = 0) {
  if (!user) {
    return html`<a class="btn ghost sm" href="/login">Кіру</a><a class="btn sm" href="/register">Тіркелу</a>`;
  }
  const sub = user.role === 'student' && user.class_grade
    ? `${user.class_grade}${user.class_letter || ''} сынып`
    : ROLE_NAME[user.role];
  return html`
    <a class="iconbtn bell" href="/notifications" title="Хабарламалар" aria-label="Хабарламалар${unread ? `: ${unread} жаңа` : ''}">${icon('bell')}${unread ? html`<span class="badge">${unread > 99 ? '99+' : unread}</span>` : ''}</a>
    <a class="who" href="${user.role === 'admin' ? '/admin' : '/cabinet'}" title="Жеке кабинет">
      <span class="ava">${initials(user.full_name)}</span>
      <span><b>${user.full_name}</b><i>${sub}</i></span>
    </a>
    <form method="post" action="/logout" class="inline">
      <input type="hidden" name="_csrf" value="${csrf}">
      <button class="iconbtn" type="submit" title="Шығу" aria-label="Шығу">${icon('logout')}</button>
    </form>`;
}

// Тіл ауыстырғыш: ҚАЗ / РУС / ENG (JavaScript-сіз жұмыс істейді).
function langSwitch(req) {
  const lang = req.lang || 'kk';
  const here = req.originalUrl.replace(/([?&])lang=[^&]*&?/, '$1').replace(/[?&]$/, '');
  return html`<details class="langsw" translate="no">
    <summary class="iconbtn" title="Тіл / Язык / Language" aria-label="Тіл / Язык / Language">${LANG_LABEL[lang]}</summary>
    <div class="langsw-m">${LANGS.map((l) => html`<a href="/lang/${l}?next=${encodeURIComponent(here)}" lang="${l}" class="${l === lang ? 'on' : ''}"${l === lang ? raw(' aria-current="true"') : ''}><b>${LANG_LABEL[l]}</b> ${LANG_NAME[l]}</a>`)}</div>
  </details>`;
}

export async function page(req, res, opts) {
  const { title, active = '', body, scripts = [], modules = [], styles = [], katex = false, description = '' } = opts;
  const lang = req.lang || 'kk';
  const settings = await getSettings();
  const flash = takeFlash(req, res);
  const user = req.user;
  const siteName = settings.site_name || config.siteName;
  const nav = [...NAV];
  if (user) {
    nav.splice(1, 0, ['', [user.role === 'admin'
      ? ['/admin', 'Әкімші панелі', 'admin', 'shield']
      : ['/cabinet', 'Жеке кабинет', 'cabinet', 'user'],
    ['/results', 'Нәтижелер', 'results', 'chart']]]);
  }
  const drawer = html`
<nav class="drawer" id="drawer" aria-label="Бөлімдер" data-open="0">
  <div class="drawer-h">
    <a class="brand" href="/">
      <span class="mark" aria-hidden="true">Фз</span>
      <span class="brand-t"><b>${siteName}</b><span>физика пәнінің платформасы</span></span>
    </a>
    <button class="iconbtn drawer-x" type="button" id="drawerClose" aria-label="Мәзірді жабу">${icon('x')}</button>
  </div>
  ${nav.map(([group, links]) => html`<div class="dgroup">${group ? html`<span class="dgroup-t">${group}</span>` : ''}${links.map((l) => navLink(l, active))}</div>`)}
  ${user ? '' : html`<div class="dgroup dgroup-auth"><a class="btn" href="/register">Тіркелу</a><a class="btn ghost" href="/login">Кіру</a></div>`}
  <div class="side-note"><b>7–11-сынып · ${SIM_COUNT} симуляция</b><span>Қазақша, орысша және ағылшынша</span></div>
</nav>
<div class="scrim" id="drawerScrim" hidden></div>`;

  const doc = html`<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title ? `${title} · ${siteName}` : siteName}</title>
<meta name="description" content="${description || 'Физика пәнінің оқу платформасы: материалдар, формулалар, ойындар, симуляциялар, зертханалар, PISA, ББЖМ, ҰБТ.'}">
<meta name="author" content="Әбілқасым Керім Шәмшитұлы, №54 орта мектептің физика пәні мұғалімі">
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/vendor/fonts/sans/400.css">
<link rel="stylesheet" href="/vendor/fonts/sans/500.css">
<link rel="stylesheet" href="/vendor/fonts/sans/600.css">
<link rel="stylesheet" href="/vendor/fonts/sans/700.css">
<link rel="stylesheet" href="/vendor/fonts/serif/600.css">
<link rel="stylesheet" href="/vendor/fonts/mono/400.css">
<link rel="stylesheet" href="/vendor/fonts/mono/600.css">
${katex ? raw('<link rel="stylesheet" href="/vendor/katex/katex.min.css">') : ''}
<link rel="stylesheet" href="${asset('/css/app.css')}">
${styles.map((s) => raw(`<link rel="stylesheet" href="${asset(s)}">`))}
<script src="${asset('/js/theme.js')}"></script>
</head>
<body>
<a class="skip" href="#main">Негізгі мазмұнға өту</a>
<div class="shell">
${drawer}
<div class="shell-main">
<header class="bar">
  <div class="bar-in">
    <button class="iconbtn menubtn" type="button" id="menuBtn" aria-controls="drawer" aria-expanded="false" aria-label="Мәзір">${icon('menu', 20)}<span>Мәзір</span></button>
    <a class="brand bar-brand" href="/">
      <span class="mark" aria-hidden="true">Фз</span>
      <span class="brand-t"><b>${siteName}</b><span>физика пәнінің платформасы</span></span>
    </a>
    <form class="gsearch" method="get" action="/search" role="search">
      ${icon('search', 18)}
      <label class="sr" for="gq">Іздеу</label>
      <input id="gq" type="search" name="q" placeholder="Симуляция, формула, зертхана немесе ғалым іздеу…" value="${active === 'search' ? String(req.query.q || '') : ''}" autocomplete="off">
      <kbd aria-hidden="true">/</kbd>
    </form>
    <div class="bar-act">
      ${langSwitch(req)}
      <button class="iconbtn" id="themeBtn" type="button" title="Жарық / қараңғы тақырып" aria-label="Тақырыпты ауыстыру">${icon('sun')}</button>
      ${userSlot(user, req.csrfToken, user ? await unreadCount(user.id) : 0)}
    </div>
  </div>
</header>
<noscript><nav class="nav-ns" aria-label="Бөлімдер">${nav.flatMap(([, links]) => links).map(([href, label]) => html`<a href="${href}">${label}</a>`)}</nav></noscript>
${settings.announcement ? html`<div class="announce"><b>Хабарландыру</b><span>${settings.announcement}</span></div>` : ''}
${flash ? html`<div class="flash ${flash.type}" role="status">${flash.text}</div>` : ''}
<main id="main" class="sheet">
${body}
</main>
<footer class="foot">
  <b>${siteName}</b>
  <span>Физика · 7–11 сыныптар</span>
  ${settings.contact ? html`<span>Байланыс: ${settings.contact}</span>` : ''}
  <span class="grow"></span>
  <a href="/sims">Симуляциялар</a>
  <a href="/formulas">Формулалар</a>
  <a href="/olympiad">Олимпиада</a>
  <a href="/schools">Мектептер</a>
  <p class="credit">Құрастырушы: <b>Әбілқасым Керім Шәмшитұлы</b>, №54 орта мектептің физика пәні мұғалімі</p>
</footer>
</div>
</div>
${lang !== 'kk' ? raw(`<script src="/i18n/${lang}.js?v=${encodeURIComponent(clientDict(lang).etag.replace(/"/g, ''))}" defer></script><script src="${asset('/js/i18n.js')}" defer></script>`) : ''}
<script src="${asset('/js/app.js')}" defer></script>
${scripts.map((s) => raw(`<script src="${asset(s)}" defer></script>`))}
${modules.map((s) => raw(`<script type="module" src="${asset(s)}"></script>`))}
</body>
</html>`;
  res.type('html').send(translateHtml(doc.toString(), lang));
}

// Ортақ шағын компоненттер
export const csrfField = (req) => html`<input type="hidden" name="_csrf" value="${req.csrfToken}">`;

export function vhead(title, lede, actions = '') {
  return html`<div class="vhead"><div><h1>${title}</h1>${lede ? html`<p>${lede}</p>` : ''}</div>${actions ? html`<div class="vhead-act">${actions}</div>` : ''}</div>`;
}

export function emptyBox(title, text) {
  return html`<div class="empty"><b>${title}</b>${text}</div>`;
}

export function pager(url, page, hasMore) {
  if (page <= 1 && !hasMore) return '';
  const u = (p) => { const x = new URL(url, 'http://x'); x.searchParams.set('page', p); return x.pathname + x.search; };
  return html`<nav class="pager" aria-label="Беттер">
    ${page > 1 ? html`<a class="btn ghost sm" href="${u(page - 1)}">← Алдыңғы</a>` : ''}
    <span class="mono">${page}-бет</span>
    ${hasMore ? html`<a class="btn ghost sm" href="${u(page + 1)}">Келесі →</a>` : ''}
  </nav>`;
}
