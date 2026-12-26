'use strict';
/* ---------- kleine Helfer ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* h('button.btn.primary', {onclick}, 'Text', kind) – baut DOM ohne innerHTML */
function h(sel, attrs, ...kids) {
  if (attrs != null && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  const m = /^([a-z0-9]*)(.*)$/i.exec(sel);
  const el = document.createElement(m[1] || 'div');
  for (const t of m[2].match(/[.#][^.#]+/g) || []) { if (t[0] === '.') el.classList.add(t.slice(1)); else el.id = t.slice(1); }
  let late = null;
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null) continue;
    if (k.startsWith('aria-')) { el.setAttribute(k, v); continue; }
    if (v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') { for (const s in v) s.startsWith('--') ? el.style.setProperty(s, v[s]) : (el.style[s] = v[s]); }
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'data') Object.assign(el.dataset, v);
    else if (k === 'class') el.className += ' ' + v;
    else if (k === 'value') late = v;
    else if (k in el) el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  const add = c => { if (c == null || c === false || c === true) return; if (Array.isArray(c)) c.forEach(add); else el.append(c instanceof Node ? c : document.createTextNode(String(c))); };
  kids.forEach(add);
  if (late != null) el.value = late;
  return el;
}

/* append/prepend vertragen hier auch Listen und leere Werte (null, false) – wie h() */
for (const fn of ['append', 'prepend']) {
  const orig = Element.prototype[fn];
  Element.prototype[fn] = function (...kids) { return orig.apply(this, kids.flat(Infinity).filter(k => k != null && k !== false && k !== true)); };
}

const ICONS = {
  dots: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  feather: '<path d="M20 4c-8 0-13 5-13 12v1"/><path d="M20 4c0 8-4 12-11 12H7"/><path d="M4 20l9-9"/>',
  book: '<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5z"/><path d="M12 6v13"/>',
  music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  chart: '<path d="M5 20V11M11 20V5M17 20v-7M2 20h20"/>',
  sliders: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',
  flame: '<path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 .7-3.2 1.8-4.4C9.4 10.6 11 8.5 12 2z"/>',
  leaf: '<path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14z"/><path d="M5 19l8-8"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  swap: '<path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2"/><path d="M20 4v4h-4M4 20v-4h4"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  play: '<path d="M7 5l12 7-12 7V5z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  next: '<path d="M6 5l10 7-10 7V5zM19 5v14"/>',
  prev: '<path d="M18 5L8 12l10 7V5zM5 5v14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  down: '<path d="M12 4v12M6 11l6 6 6-6M4 20h16"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  undo: '<path d="M8 5L3 10l5 5"/><path d="M3 10h11a6 6 0 0 1 0 12h-3"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  wave: '<path d="M3 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
};
function icon(name, size = 20) {
  const s = document.createElement('span'); s.className = 'ico';
  s.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  return s;
}

/* Ein Streichholz. lit: brennt, sonst farbiger Kopf. Das ist das Bild für einen Bereich, einen Tag, eine Sitzung. */
function match(color, lit) {
  const t = document.createElement('template');
  t.innerHTML = `<svg class="match" viewBox="0 0 60 268" aria-hidden="true"><path class="wd" d="M23 64h9v202h-9z"/><path class="wd2" d="M32 64h6v202h-6z"/>${lit
    ? '<path class="ch" d="M24 62h13l1 62-4 7-3-6-4 8-4-7z"/><ellipse class="ch" cx="30.5" cy="55" rx="9" ry="14"/><g class="fl"><path class="f1" d="M30 74C12 72 7 54 13 39 17 29 27 24 28-6c12 14 25 30 21 53-2 16-9 26-19 27z"/><path class="f2" d="M30 71c-11-2-15-14-10-25 4-8 10-12 11-28 9 12 15 22 12 36-2 11-7 16-13 17z"/><path class="f3" d="M30 68c-6-1-8-9-5-15 2-5 5-7 6-14 5 7 8 13 6 21-1 6-4 8-7 8z"/></g>'
    : `<path fill="${color}" d="M30.5 26c10 0 14 13 13 25-1 11-5 18-13 18s-12-7-13-18c-1-12 3-25 13-25z"/><path fill="#fff" opacity=".32" d="M23 50c-1-9 1-16 5-18-2 6-2 12-1 20z"/>`}</svg>`;
  return t.content.firstChild;
}
/* nur die Flamme, für den brennenden Balken im Fokus */
function flame() { const s = match('', true); s.setAttribute('viewBox', '0 -8 60 82'); s.querySelectorAll('.wd,.wd2,.ch').forEach(x => x.remove()); return s; }

const pad2 = n => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const keyDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = keyDate(k); d.setDate(d.getDate() + n); return dayKey(d); };
const dayIndex = (k = dayKey()) => Math.round(keyDate(k).getTime() / 864e5);
const fmtTime = s => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return (m >= 60 ? Math.floor(m / 60) + ':' + pad2(m % 60) : m) + ':' + pad2(s % 60); };
const fmtDate = k => keyDate(k).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const shuffle = (arr, r = Math.random) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const countWords = t => (String(t).trim().match(/\S+/g) || []).length;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function lev(a, b) {
  if (a === b) return 0; if (!a.length) return b.length; if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
async function download(name, text, type = 'text/plain') {
  /* auf dem Handy über das Teilen-Menü, dort kann man in Dateien sichern oder verschicken */
  try {
    const f = new File([text], name, { type });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

const CATS = {
  focus: { name: 'Fokus', icon: 'target', color: 'var(--c-focus)' },
  think: { name: 'Denken', icon: 'grid', color: 'var(--c-think)' },
  create: { name: 'Schaffen', icon: 'pen', color: 'var(--c-create)' },
  learn: { name: 'Lernen', icon: 'book', color: 'var(--c-learn)' },
  life: { name: 'Leben', icon: 'leaf', color: 'var(--c-life)' },
};
/* hellere Köpfe für das blaue Feld */
const HEADS = { focus: '#FF5A48', think: '#6FB4FF', create: '#FFC52E', learn: '#3FCB97', life: '#DB8CF5' };
/* mit eigenem Server auf dem Mac, sonst als Web-App aus dem Internet */
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const FINE = matchMedia('(pointer: fine)').matches;
const nDays = n => `${n} ${n === 1 ? 'Tag' : 'Tage'}`;
const NAV = [
  ['heute', 'Heute', 'sun'], ['fokus', 'Fokus', 'target'], ['denken', 'Denken', 'grid'], ['schreiben', 'Schreiben', 'pen'],
  ['poesie', 'Poesie', 'feather'], ['lernen', 'Lernen', 'book'], ['musik', 'Musik', 'music'], ['fortschritt', 'Fortschritt', 'chart'],
];

/* ---------- App-Kern ---------- */
const App = {
  S: null, views: {}, cur: null, curName: '', server: false,

  defaults() {
    return {
      v: 1, rev: 0, created: dayKey(), welcomed: false,
      settings: { name: '', theme: 'auto', sound: true, notify: false, gameCap: 25, wordGoal: 200, time: 15 },
      days: {}, best: { streak: 0 }, swaps: {},
      focus: { level: 1, wins: 0, history: [], opts: { where: 'in', breathe: false, zen: false } }, focusNow: null,
      texts: [], reflect: {},
      poems: { prog: {}, favs: [], custom: [] },
      cards: { prog: {}, decks: [] }, paths: {}, skills: [],
      music: { on: false, tracks: {}, embed: '' },
      games: { ms: { lv: 'leicht', best: {} }, sdk: { best: {}, cur: null, daily: null, lv: 'mittel', dailyDone: '' }, chess: { w: 0, l: 0, d: 0, cur: null, level: 2, color: 0 }, math: { best: 0 }, span: { best: 0, back: 0 } },
    };
  },
  fill(t, d) { for (const k in d) { if (t[k] === undefined) t[k] = d[k]; else if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) && t[k] && typeof t[k] === 'object') App.fill(t[k], d[k]); } return t; },

  async load() {
    let local = null, remote = null;
    try { local = JSON.parse(localStorage.getItem('funke') || 'null'); } catch (e) { /* leer */ }
    if (LOCAL) try { const r = await fetch('api/state', { cache: 'no-store' }); if (r.ok) { remote = await r.json(); App.server = true; } } catch (e) { App.server = false; }
    const s = remote && local ? ((remote.rev || 0) >= (local.rev || 0) ? remote : local) : (remote || local);
    App.S = App.migrate(App.fill(s || {}, App.defaults()));
    if (App.server && s && s === local && s !== remote) App.save();
  },
  /* ältere Stände anpassen, ohne etwas zu verlieren */
  migrate(S) {
    const sd = S.games.sdk;
    if (sd.cur && sd.cur.daily) { sd.daily = sd.cur; sd.cur = null; }
    return S;
  },
  save() {
    const S = App.S; S.rev = (S.rev || 0) + 1;
    const text = JSON.stringify(S);
    try { localStorage.setItem('funke', text); } catch (e) { if (!App.server && !App._full) { App._full = true; App.toast('Der Speicher ist voll. Exportiere deinen Stand in den Einstellungen.'); } }
    if (!App.server) return;
    clearTimeout(App._st);
    App._st = setTimeout(() => { fetch('api/state', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(App.S) }).catch(() => {}); }, 500);
  },

  day(k = dayKey()) { const D = App.S.days; if (!D[k]) D[k] = { focus: 0, done: {}, log: [], game: 0 }; return D[k]; },
  doneCount(k = dayKey()) { const d = App.S.days[k]; return d ? Object.keys(CATS).filter(c => d.done[c] > 0).length : 0; },
  counts(k) { const d = App.S.days[k]; return !!d && (Object.values(d.done || {}).some(v => v > 0) || (d.focus || 0) >= 10); },
  streak() {
    let n = 0, frozen = 0, k = dayKey(), gapAt = -99;
    if (!App.counts(k)) k = addDays(k, -1);
    for (let i = 0; i < 3650; i++) {
      if (App.counts(k)) n++;
      else if (i - gapAt >= 7 && App.counts(addDays(k, -1))) { gapAt = i; frozen++; }
      else break;
      k = addDays(k, -1);
    }
    return { n, frozen, today: App.counts(dayKey()) };
  },
  /* Tage seit dem letzten aktiven Tag vor heute, null = noch nie */
  gap() { const k = dayKey(), ks = Object.keys(App.S.days).filter(x => x < k && App.counts(x)).sort(); return ks.length ? dayIndex(k) - dayIndex(ks[ks.length - 1]) : null; },
  done(cat, label) {
    const d = App.day(), first = !d.done[cat];
    d.done[cat] = (d.done[cat] || 0) + 1;
    d.log.push({ t: Date.now(), cat, label });
    const st = App.streak(); if (st.n > App.S.best.streak) App.S.best.streak = st.n;
    App.save(); App.paintNav();
    if (first) {
      App.toast(`${CATS[cat].name} brennt.`, 'lit'); App.chime('ok');
      if (App.doneCount() === 3) setTimeout(() => App.toast('Drei brennen. Tagesziel erreicht.', 'lit'), 1600);
    }
  },

  /* Navigation */
  buildNav() {
    const nav = $('#nav'); nav.innerHTML = '';
    nav.append(h('a.brand', { href: '#/heute', title: 'Zum heutigen Tag' }, h('span.mk'), 'Funke'));
    NAV.forEach(([id, label, ic], i) => nav.append(h('a.nav-item' + (i > 3 ? '.rest' : ''), { href: '#/' + id, data: { id } }, icon(ic, 22), label)));
    nav.append(h('.nav-spacer'), h('button.nav-item.rest', { onclick: () => App.settings() }, icon('sliders', 22), 'Einstellen'),
      h('button.nav-item.more', { onclick: () => {
        const close = App.modal({ title: 'Mehr', body: h('.list', NAV.slice(4).map(([id, label, ic]) => h('a', { href: '#/' + id, onclick: () => close() }, icon(ic, 22), h('b', label))), h('a', { href: '#', onclick: e => { e.preventDefault(); close(); App.settings(); } }, icon('sliders', 22), h('b', 'Einstellungen'))) });
      } }, icon('dots', 22), 'Mehr'));
  },
  paintNav() {
    $$('#nav .nav-item[data-id]').forEach(a => { const on = a.dataset.id === App.curName; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const more = $('#nav .more'); if (more) more.classList.toggle('on', NAV.slice(4).some(n => n[0] === App.curName));
    const mk = $('#nav .mk'); if (mk) { mk.innerHTML = ''; mk.append(match('#FF5A48', App.counts(dayKey()))); }
  },
  route() {
    const raw = location.hash.replace(/^#\/?/, '') || 'heute';
    const [p, q] = raw.split('?');
    const parts = p.split('/').filter(Boolean);
    const query = Object.fromEntries(new URLSearchParams(q || ''));
    const name = App.views[parts[0]] ? parts[0] : 'heute';
    if (App.cur && App.cur.leave) { try { App.cur.leave(); } catch (e) { console.error(e); } }
    App.cur = App.views[name]; App.curName = name;
    const root = $('#view'); root.innerHTML = ''; root.className = 'view-' + name;
    document.body.classList.remove('idle-warn');
    /* auf dem iPhone gibt es kein echtes Vollbild, das sich von selbst beendet */
    if (!App.S.focusNow && name !== 'schreiben' && document.body.classList.contains('zen')) App.zen(false);
    try { App.cur.render(root, parts.slice(1), query); } catch (e) { console.error(e); root.append(h('.empty', 'Hier ist etwas schiefgelaufen: ' + e.message)); }
    App.paintNav(); App.routeDay = dayKey(); window.scrollTo(0, 0); Focus.tick();
  },
  go(hash) { if (location.hash === hash) App.route(); else location.hash = hash; },

  /* Oberfläche */
  modal({ title, body, actions = [], wide, sticky, onClose }) {
    const before = document.activeElement;
    const back = h('.modal-back', { onmousedown: e => { if (e.target === back && !sticky) close(); } });
    const keys = e => {
      if (back !== $('#modal-root').lastElementChild) return;
      if (e.key === 'Escape' && !sticky) return close();
      if (e.key !== 'Tab') return;
      const f = $$('button, a[href], input, select, textarea, summary', back).filter(x => !x.disabled && x.offsetParent); if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    function close() { if (!back.isConnected) return; back.remove(); document.removeEventListener('keydown', keys); if (before && before.isConnected) before.focus({ preventScroll: true }); if (onClose) onClose(); }
    back.append(h('.modal' + (wide ? '.wide' : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-label': title || 'Dialog', tabindex: -1 }, title && h('h2', title), body,
      actions.length ? h('.modal-actions', actions.map(a => h('button.btn' + (a.primary ? '.primary' : '') + (a.danger ? '.danger' : ''), { onclick: () => { if (a.onClick && a.onClick() === false) return; close(); } }, a.label))) : null));
    $('#modal-root').append(back); document.addEventListener('keydown', keys);
    setTimeout(() => (back.querySelector('input:not([type=checkbox]):not([hidden]), textarea') || back.querySelector('.btn.primary') || back.firstChild).focus(), 30);
    return close;
  },
  confirm(title, text, yes, fn) { App.modal({ title, body: h('p.muted', text), actions: [{ label: 'Abbrechen' }, { label: yes, primary: true, onClick: fn }] }); },
  toast(msg, kind, act) {
    const t = h('.toast', kind === 'lit' ? match('', true) : null, msg, act ? h('button', { onclick: () => { act.fn(); t.remove(); } }, act.label) : null);
    $('#toast-root').append(t); setTimeout(() => t.remove(), act ? 8000 : 3600);
  },
  /* Hinweisfeld für Diagramme: erst der Wert, dann die Beschriftung */
  tip(el, value, label) {
    const show = () => { let t = $('#tip'); if (!t) { t = h('#tip', { role: 'status' }); document.body.append(t); } t.innerHTML = ''; t.append(h('b', value), h('span', label)); t.hidden = false;
      const r = el.getBoundingClientRect(), w = t.offsetWidth, hh = t.offsetHeight; t.style.left = clamp(r.left + r.width / 2 - w / 2, 8, innerWidth - w - 8) + 'px'; t.style.top = (r.top - hh - 8 < 8 ? r.bottom + 8 : r.top - hh - 8) + 'px'; };
    const hide = () => { const t = $('#tip'); if (t) t.hidden = true; };
    el.addEventListener('pointerenter', show); el.addEventListener('pointerleave', hide); el.addEventListener('focus', show); el.addEventListener('blur', hide); return el;
  },
  chime(kind = 'ok') {
    if (!App.S.settings.sound) return;
    try {
      const ctx = App.ac || (App.ac = new (window.AudioContext || window.webkitAudioContext)());
      const notes = { ok: [660, 880], end: [523, 659, 784, 1047], block: [587, 784], soft: [440], no: [220] }[kind] || [660];
      notes.forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.17;
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 1);
      });
    } catch (e) { /* kein Ton */ }
  },
  noise(on) {
    try {
      if (!on) { if (App._noise) { App._noise.stop(); App._noise = null; } return; }
      if (App._noise) return;
      const ctx = App.ac || (App.ac = new (window.AudioContext || window.webkitAudioContext)());
      const len = ctx.sampleRate * 6, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
      for (let i = 0; i < 4000; i++) { const f = i / 4000; d[i] = d[i] * f + d[len - 4000 + i] * (1 - f); }
      const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buf; src.loop = true; src.loopEnd = (len - 4000) / ctx.sampleRate; g.gain.value = 0.22;
      src.connect(g); g.connect(ctx.destination); src.start(); App._noise = src;
    } catch (e) { /* kein Ton */ }
  },
  applyTheme() { const t = App.S.settings.theme; if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t; },
  zen(on) {
    document.body.classList.toggle('zen', on);
    try { if (on && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) { /* egal */ }
  },
  pageHead(title, sub, right) { return h('.page-head', h('div', h('h1', title), sub && h('p', sub)), right); },
  sec(title, right) { return h('.sec', h('h2', title), right); },
  tabs(base, items, cur) { return h('.tabs', items.map(([id, label]) => h('a.tab' + ((cur || '') === id ? '.on' : ''), { 'aria-current': (cur || '') === id ? 'page' : null, href: '#/' + base + (id ? '/' + id : '') }, label))); },

  welcome() {
    /* iOS trennt den Speicher von Safari und Home-Bildschirm-App: erst hinzufügen, dann anfangen */
    if (!LOCAL && Install.ios() && !Install.on() && !Install.skip) {
      return App.modal({ title: 'Leg Funke auf deinen Home-Bildschirm', sticky: true, body: h('.col', h('ol', { style: 'padding-left:22px;display:grid;gap:10px' }, Install.how().map(x => h('li', x))), h('p.muted', 'Öffne Funke danach über das neue Symbol. Mach das am besten zuerst: Was du hier in Safari einträgst, erscheint in der App nicht.')),
        actions: [{ label: 'Hier im Browser weitermachen', onClick: () => { Install.skip = true; App.welcome(); } }] });
    }
    const name = h('input.input', { placeholder: 'Dein Name (optional)', value: App.S.settings.name, 'aria-label': 'Dein Name' });
    App.modal({
      title: 'Willkommen bei Funke', sticky: true,
      body: h('.col',
        h('p', 'Fünf Hölzchen liegen jeden Tag bereit: Fokus, Denken, Schaffen, Lernen, Leben. Zünde eins an, und der Tag zählt.'),
        h('p.muted', 'Sag Funke, wie viel Zeit du hast. Du bekommst einen Vorschlag, keine Liste.'), name),
      actions: [{ label: 'Anfangen', primary: true, onClick: () => { App.S.settings.name = name.value.trim(); App.S.welcomed = true; App.save(); App.route(); } }],
    });
  },

  settings() {
    const s = App.S.settings;
    const name = h('input.input', { value: s.name });
    const theme = h('select.select', { value: s.theme }, h('option', { value: 'auto' }, 'Wie das System'), h('option', { value: 'light' }, 'Hell'), h('option', { value: 'dark' }, 'Dunkel'));
    const sound = h('input', { type: 'checkbox', checked: s.sound });
    const notify = h('input', { type: 'checkbox', checked: s.notify });
    const cap = h('input.input', { type: 'number', min: 5, max: 180, value: s.gameCap });
    const goal = h('input.input', { type: 'number', min: 50, max: 5000, step: 50, value: s.wordGoal });
    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
      try { const data = JSON.parse(await file.files[0].text()); if (!data || !data.days) throw new Error('kein Funke-Stand'); const n = Object.keys(data.days).length, t = (data.texts || []).length;
          App.confirm('Stand übernehmen?', `Die Datei enthält ${nDays(n)} und ${t === 1 ? 'einen Text' : t + ' Texte'}. Sie ersetzt alles, was gerade auf diesem Gerät liegt.`, 'Übernehmen', () => { data.rev = Math.max(data.rev || 0, App.S.rev || 0); App.S = App.migrate(App.fill(data, App.defaults())); App.S.focusNow = null; App.save(); setTimeout(() => location.reload(), 700); }); }
      catch (e) { App.toast('Import fehlgeschlagen: ' + e.message); }
    } });
    App.modal({
      title: 'Einstellungen',
      body: h('.col',
        h('label.field', 'Name', name),
        h('label.field', 'Erscheinungsbild', theme),
        h('label.check', sound, 'Töne (Gong am Ende einer Sitzung)'),
        h('label.check', notify, 'Mitteilung, wenn eine Sitzung endet und Funke im Hintergrund ist'),
        h('.grid2', h('label.field', 'Spielzeit-Leitplanke (Minuten/Tag)', cap), h('label.field', 'Wortziel beim Schreiben', goal)),
        h('hr.sep'),
        h('.row.wrap', h('button.btn.small', { onclick: () => download(`funke-${dayKey()}.json`, JSON.stringify(App.S, null, 1), 'application/json') }, icon('down', 16), 'Daten exportieren'),
          h('button.btn.small', { onclick: () => file.click() }, 'Importieren'), file,
          h('button.btn.small.danger', { onclick: () => App.confirm('Alles zurücksetzen?', 'Serie, Texte und Fortschritt werden gelöscht. Exportiere vorher, wenn du unsicher bist.', 'Alles löschen', () => { const rev = App.S.rev; App.S = App.defaults(); App.S.rev = rev; App.save(); setTimeout(() => location.reload(), 700); }) }, 'Zurücksetzen')),
        h('p.small.muted', App.server ? 'Dein Stand liegt in der Datei data/state.json im Funke-Ordner.' : 'Dein Stand liegt nur auf diesem Gerät. Mit Exportieren und Importieren nimmst du ihn auf ein anderes mit.'), Install.row()),
      actions: [{ label: 'Fertig', primary: true, onClick: () => {
        s.name = name.value.trim(); s.theme = theme.value; s.sound = sound.checked;
        s.gameCap = clamp(+cap.value || 25, 5, 180); s.wordGoal = clamp(+goal.value || 200, 50, 5000);
        if (notify.checked && 'Notification' in window && Notification.permission !== 'granted') Notification.requestPermission().then(p => { s.notify = p === 'granted'; App.save(); });
        else s.notify = notify.checked;
        App.applyTheme(); App.save(); App.route();
      } }],
    });
  },
};

/* ---------- Als App auf den Home-Bildschirm ---------- */
const Install = {
  ask: null, reg: null,
  on: () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
  ios: () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  how() {
    const ua = navigator.userAgent;
    if (Install.ios()) return ['Tippe in Safari auf «Teilen» (Quadrat mit Pfeil nach oben). Siehst du es nicht, öffne zuerst das Menü links in der Adresszeile.', 'Tippe auf «Zum Home-Bildschirm». Fehlt der Eintrag, tippe vorher auf «Mehr anzeigen».', 'Tippe oben rechts auf «Hinzufügen».'];
    if (/Android/.test(ua)) return ['Öffne das Menü deines Browsers (drei Punkte).', 'Tippe auf «App installieren» oder «Zum Startbildschirm hinzufügen».'];
    if (/Macintosh/.test(ua) && !/Chrome|Firefox/.test(ua)) return ['Öffne in Safari das Menü «Ablage».', 'Wähle «Zum Dock hinzufügen».'];
    return ['Klicke rechts in der Adresszeile auf das Symbol zum Installieren.', 'Bestätige mit «Installieren».'];
  },
  show() { App.modal({ title: 'Funke als App', body: h('.col', h('ol', { style: 'padding-left:22px;display:grid;gap:8px' }, Install.how().map(x => h('li', x))), h('p.muted', 'Danach startet Funke über sein eigenes Symbol, ohne Adresszeile und auch ohne Internet.')), actions: [{ label: 'Verstanden', primary: true }] }); },
  async go() { if (!Install.ask) return Install.show(); const e = Install.ask; Install.ask = null; e.prompt(); await e.userChoice; },
  row() { return Install.on() ? null : h('.row', h('button.btn.small', { onclick: Install.go }, icon('down', 16), 'Als App installieren')); },
  async boot() {
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); Install.ask = e; });
    if (!LOCAL && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
    const had = !!navigator.serviceWorker.controller;
    let fresh = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && fresh) location.reload(); });
    try {
      const reg = Install.reg = await navigator.serviceWorker.register('sw.js');
      const offer = w => { if (w && navigator.serviceWorker.controller) App.toast('Neue Version von Funke.', '', { label: 'Laden', fn: () => { fresh = true; w.postMessage('skip'); } }); };
      if (reg.waiting) offer(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); }); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    } catch (e) { /* ohne Offline-Speicher geht es auch */ }
  },
};

window.addEventListener('DOMContentLoaded', async () => {
  await App.load();
  App.applyTheme(); App.buildNav(); Install.boot();
  window.addEventListener('hashchange', App.route);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('zen'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('zen') && !$('.modal-back')) App.zen(false); });
  Focus.boot();
  App.route();
  if (!App.S.welcomed) App.welcome();
  /* Tageswechsel, während Funke offen ist: Heute neu zeichnen */
  const newDay = () => { if (!document.hidden && App.curName === 'heute' && App.routeDay !== dayKey() && !$('.modal-back')) App.route(); };
  document.addEventListener('visibilitychange', newDay); setInterval(newDay, 60000);
});
