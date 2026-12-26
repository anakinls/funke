'use strict';
/* Denken: Übersicht, Minenfeld, Sudoku, Kopfrechnen, Merkspanne (Schach liegt in chess.js) */
const Games = {};

App.views.denken = {
  sub: null, iv: 0, guard: null,
  render(root, parts, q) {
    const g = Games[parts[0]];
    this.guard = h('div'); root.append(this.guard); this.paintGuard();
    if (!g) return this.hub(root);
    root.append(h('a.back', { href: '#/denken' }, icon('left', 17), 'Alle Denkspiele'));
    const box = h('div'); root.append(box);
    this.sub = g; g.render(box, q);
    this.iv = setInterval(() => {
      if (document.hidden) return;
      const d = App.day(); d.game = (d.game || 0) + 10;
      if (d.game % 60 === 0) App.save();
      this.paintGuard();
    }, 10000);
  },
  paintGuard() {
    const d = App.day(), el = this.guard; if (!el) return;
    const over = (d.game || 0) >= App.S.settings.gameCap * 60 + (d.snooze || 0) * 600;
    if (over && !el.firstChild) el.append(h('.guard',
      h('.grow', h('b', `Du spielst heute seit ${Math.round(d.game / 60)} Minuten. `), 'Lust auf etwas, das bleibt?'),
      h('a.btn.small.primary', { href: '#/schreiben' }, 'Schreiben'), h('a.btn.small', { href: '#/lernen' }, 'Lernen'),
      h('button.btn.small', { onclick: () => { d.snooze = (d.snooze || 0) + 1; App.save(); el.innerHTML = ''; } }, 'Noch 10 Minuten')));
    else if (!over && el.firstChild) el.innerHTML = '';
  },
  hub(root) {
    const d = App.day();
    root.append(App.pageHead('Denken', 'Langsam spielen ist erlaubt.', h('span.muted', `Heute gespielt: ${Math.round((d.game || 0) / 60)} von ${App.S.settings.gameCap} Minuten`)),
      h('.games', ['sudoku', 'schach', 'minen', 'rechnen', 'spanne'].map(id => {
        const g = Games[id];
        return h('a.gtile' + (g.light ? '.lt' : ''), { href: '#/denken/' + id, style: { '--t': g.tint } }, h('.pic', { html: `<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${g.pic()}</svg>` }), h('.txt', h('h2', g.name), h('span', g.stat())));
      })));
  },
  leave() { clearInterval(this.iv); if (this.sub && this.sub.leave) this.sub.leave(); this.sub = null; this.guard = null; },
};

/* ================= Minenfeld ================= */
/* Felder werden so lange neu gelegt, bis ein Löser sie ohne Raten schafft. */
const Mine = {
  near(w, hh) { const N = []; for (let i = 0; i < w * hh; i++) { const x = i % w, y = (i / w) | 0, r = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if ((dx || dy) && nx >= 0 && ny >= 0 && nx < w && ny < hh) r.push(ny * w + nx); } N.push(r); } return N; },
  lay(n, m, N, safe) {
    const mines = new Uint8Array(n), nums = new Uint8Array(n), ex = new Set([safe, ...N[safe]]), free = []; for (let i = 0; i < n; i++) if (!ex.has(i)) free.push(i);
    for (let k = 0; k < m; k++) { const j = k + ((Math.random() * (free.length - k)) | 0); [free[k], free[j]] = [free[j], free[k]]; mines[free[k]] = 1; }
    for (let i = 0; i < n; i++) for (const j of N[i]) nums[i] += mines[j];
    return { mines, nums };
  },
  /* Zustand: 0 verdeckt, 1 offen, 2 als Mine erkannt. Einzelregeln, dann Teilmengen, zuletzt die Gesamtzahl. */
  solve(n, m, N, L, start) {
    const st = new Uint8Array(n); let left = n - m, known = 0;
    const open = i => { const q = [i]; while (q.length) { const j = q.pop(); if (st[j]) continue; st[j] = 1; left--; if (!L.nums[j]) q.push(...N[j]); } };
    open(start);
    for (;;) {
      if (!left) return true; let moved = false; const cons = [];
      for (let i = 0; i < n; i++) {
        if (st[i] !== 1 || !L.nums[i]) continue; let r = L.nums[i]; const u = [];
        for (const j of N[i]) { if (st[j] === 2) r--; else if (!st[j]) u.push(j); }
        if (!u.length) continue;
        if (!r) { u.forEach(open); moved = true; } else if (r === u.length) { u.forEach(j => { st[j] = 2; known++; }); moved = true; } else cons.push({ i, u, r });
      }
      if (moved) continue;
      if (known === m) { for (let i = 0; i < n; i++) if (!st[i]) open(i); continue; }
      const by = new Map(); cons.forEach((c, k) => c.u.forEach(j => { if (!by.has(j)) by.set(j, []); by.get(j).push(k); }));
      outer: for (const A of cons) for (const k of by.get(A.u[0])) {
        const B = cons[k]; if (B === A || B.u.length <= A.u.length || !A.u.every(j => B.u.includes(j))) continue;
        const rest = B.u.filter(j => !A.u.includes(j)), r = B.r - A.r;
        if (!r) { rest.forEach(open); moved = true; break outer; }
        if (r === rest.length) { rest.forEach(j => { st[j] = 2; known++; }); moved = true; break outer; }
      }
      if (!moved) return false;
    }
  },
  make(w, hh, m, safe, budget) {
    const n = w * hh, N = Mine.near(w, hh), t0 = Date.now(); let L;
    do { L = Mine.lay(n, m, N, safe); if (Mine.solve(n, m, N, L, safe)) return { ...L, sure: true }; } while (Date.now() - t0 < budget);
    return { ...L, sure: false };
  },
};

Games.minen = {
  name: 'Minenfeld', about: 'Jede Zahl sagt, wie viele Minen angrenzen. Decke alles auf, was sicher ist.', tint: '#FFC52E', light: true,
  pic() {
    const m = ['1', '1', '2', 'F', '', '', '', '', '2', '', '1', '', 'F', '3', '', '', '1', '1', '1', '2', 'F', '', '', '1'], C = { 1: '#22339E', 2: '#0E7A59', 3: '#BE2C1F' };
    return m.map((v, i) => { const x = 48 + (i % 8) * 38, y = 43 + ((i / 8) | 0) * 38, open = /[123]/.test(v) || i === 9 || i === 11; return `<rect x="${x}" y="${y}" width="35" height="35" rx="5" fill="${open ? '#FFE08A' : '#14162A'}"/>` + (v === 'F' ? `<path d="M${x + 13} ${y + 28}V${y + 8}l12 5.5-12 5.5" fill="#FF5A48" stroke="#fff" stroke-width="2.2"/>` : v ? `<text x="${x + 17.5}" y="${y + 25}" text-anchor="middle" font-family="Avenir Next,sans-serif" font-weight="700" font-size="21" fill="${C[v]}">${v}</text>` : ''); }).join('');
  },
  stat() { const b = App.S.games.ms.best, ks = Object.keys(b); return ks.length ? 'Bestzeit ' + ks.map(k => `${k} ${fmtTime(b[k])}`).join(', ') : 'Neun mal neun Felder, zehn Minen'; },
  render(box) {
    const LV = { leicht: { w: 9, h: 9, m: 10 }, mittel: { w: 16, h: 16, m: 40 }, schwer: { w: 30, h: 16, m: 99 } };
    const st = App.S.games.ms;
    let g, cells = [], flagMode = false, lp = 0, lpFired = false, cursor = 0;
    const board = h('.ms-board'), timeEl = h('b', '0:00'), minesEl = h('b'), msg = h('p.small.muted'), lvBox = h('.row.wrap');
    const flagBtn = h('button.btn.small', { onclick: () => { flagMode = !flagMode; flagBtn.classList.toggle('on', flagMode); } }, 'Fahnen setzen');

    let near = []; const nb = i => near[i];
    function fresh() {
      const L = LV[st.lv] || LV.leicht;
      g = { w: L.w, h: L.h, m: L.m, c: Array.from({ length: L.w * L.h }, () => ({ mine: false, open: false, flag: false, n: 0 })), started: false, over: false, guess: false, won: false, t0: 0, sec: 0, opened: 0, flags: 0, boom: -1 };
      near = Mine.near(g.w, g.h); cursor = 0;
      board.style.gridTemplateColumns = `repeat(${g.w}, max-content)`; board.style.setProperty('--cs', g.w > 16 ? '28px' : g.w > 9 ? '32px' : '42px');
      board.innerHTML = ''; cells = g.c.map((_, i) => { const b = h('button.ms-cell', { data: { i }, tabindex: i ? -1 : 0 }); board.append(b); return b; });
      lvBox.innerHTML = ''; Object.keys(LV).forEach(k => lvBox.append(h('button.chip' + (k === st.lv ? '.on' : ''), { onclick: () => { st.lv = k; App.save(); fresh(); } }, `${k}, ${LV[k].w}×${LV[k].h}`)));
      timeEl.textContent = '0:00'; paint();
    }
    function place(safe) {
      const r = Mine.make(g.w, g.h, g.m, safe, g.m > 60 ? 900 : 400); g.guess = !r.sure;
      g.c.forEach((c, i) => { c.mine = !!r.mines[i]; c.n = r.nums[i]; });
    }
    function end(won, boom) {
      g.over = true; g.won = won; g.boom = boom == null ? -1 : boom; g.sec = Math.round((Date.now() - g.t0) / 1000);
      if (won) { const best = st.best[st.lv]; if (!best || g.sec < best) st.best[st.lv] = g.sec; App.save(); App.done('think', 'Minenfeld (' + st.lv + ')'); }
      else App.chime('no');
    }
    function open(i) {
      if (g.over) return; const c = g.c[i]; if (c.open || c.flag) return;
      if (!g.started) { place(i); g.started = true; g.t0 = Date.now(); }
      const stack = [i];
      while (stack.length) {
        const j = stack.pop(), d = g.c[j]; if (d.open || d.flag) continue;
        d.open = true; g.opened++;
        if (d.mine) return end(false, j);
        if (d.n === 0) stack.push(...nb(j));
      }
      if (g.opened === g.c.length - g.m) end(true);
    }
    function act(i, alt) {
      const c = g.c[i]; if (g.over) return;
      if (c.open) { const ns = nb(i); if (c.n && ns.filter(j => g.c[j].flag).length === c.n) ns.forEach(j => open(j)); }
      else if (alt || flagMode) { c.flag = !c.flag; g.flags += c.flag ? 1 : -1; }
      else open(i);
      paint();
    }
    function paint() {
      g.c.forEach((c, i) => {
        const b = cells[i]; let cls = 'ms-cell', txt = '';
        if (c.open) { cls += ' open'; if (c.mine) { cls += i === g.boom ? ' boom' : ' mine'; txt = '✹'; } else if (c.n) { cls += ' n' + c.n; txt = c.n; } }
        else if (g.over && c.mine && !c.flag) { cls += ' mine'; txt = g.won ? '⚑' : '✹'; }
        else if (c.flag) { cls += g.over && !c.mine ? ' wrong' : ' flag'; txt = g.over && !c.mine ? '✕' : '⚑'; }
        if (b.className !== cls) b.className = cls;
        if (b.textContent !== String(txt)) b.textContent = txt;
        b.setAttribute('aria-label', `Zeile ${((i / g.w) | 0) + 1}, Spalte ${i % g.w + 1}: ` + (c.open ? (c.mine ? 'Mine' : c.n || 'leer') : c.flag ? 'Fahne' : 'verdeckt'));
      });
      minesEl.textContent = g.m - g.flags;
      msg.textContent = g.over ? (g.won ? `Gelöst in ${fmtTime(g.sec)}.` : 'Mine erwischt. Die durchgestrichenen Fahnen waren falsch gesetzt.')
        : (FINE ? 'Klicken deckt auf, Rechtsklick setzt eine Fahne. Ein Klick auf eine Zahl deckt ihre sicheren Nachbarn auf.' : 'Antippen deckt auf, lange drücken setzt eine Fahne. Tippe auf eine Zahl, um ihre sicheren Nachbarn aufzudecken.') + (!g.started ? '' : g.guess ? ' Bei diesem Feld kann am Ende ein Rateschritt nötig sein.' : ' Dieses Feld ist ganz ohne Raten lösbar.');
    }
    const idx = e => { const b = e.target.closest('.ms-cell'); return b ? +b.dataset.i : -1; };
    board.addEventListener('contextmenu', e => { e.preventDefault(); const i = idx(e); if (i >= 0 && !lpFired) act(i, true); });
    board.addEventListener('pointerdown', e => { const i = idx(e); lpFired = false; clearTimeout(lp); if (i >= 0 && e.pointerType !== 'mouse') lp = setTimeout(() => { lpFired = true; act(i, true); }, 420); });
    board.addEventListener('pointerup', () => clearTimeout(lp));
    board.addEventListener('pointerleave', () => clearTimeout(lp));
    board.addEventListener('click', e => { const i = idx(e); if (i < 0) return; if (lpFired) { lpFired = false; return; } act(i, false); });
    board.addEventListener('keydown', e => {
      const i = idx(e); if (i < 0) return; const x = i % g.w, y = (i / g.w) | 0;
      if (e.key === 'f' || e.key === 'F') { e.preventDefault(); return act(i, true); }
      const t = { ArrowLeft: x ? i - 1 : i, ArrowRight: x < g.w - 1 ? i + 1 : i, ArrowUp: y ? i - g.w : i, ArrowDown: y < g.h - 1 ? i + g.w : i }[e.key]; if (t == null) return;
      e.preventDefault(); cells[cursor].tabIndex = -1; cursor = t; cells[t].tabIndex = 0; cells[t].focus();
    });
    const iv = setInterval(() => { if (g.started && !g.over) timeEl.textContent = fmtTime((Date.now() - g.t0) / 1000); else if (g.over) timeEl.textContent = fmtTime(g.sec); }, 500);
    this.off = () => { clearInterval(iv); clearTimeout(lp); };

    box.append(App.pageHead('Minenfeld', this.about), h('.game-wrap', h('.ms-scroll', board),
      h('.game-side', h('.stats', h('.stat', timeEl, h('span', 'Zeit')), h('.stat', minesEl, h('span', 'Minen übrig'))), h('.row.wrap', h('button.btn.primary', { onclick: fresh }, 'Neues Feld'), flagBtn), lvBox, msg)));
    fresh();
  },
  leave() { if (this.off) this.off(); },
};

/* ================= Sudoku ================= */
const Sdk = {
  cand(g, i) {
    const r = (i / 9) | 0, c = i % 9, br = r - r % 3, bc = c - c % 3; let used = 0;
    for (let k = 0; k < 9; k++) { used |= 1 << g[r * 9 + k]; used |= 1 << g[k * 9 + c]; used |= 1 << g[(br + ((k / 3) | 0)) * 9 + bc + k % 3]; }
    return ~used & 0x3FE;
  },
  pop(m) { let n = 0; while (m) { m &= m - 1; n++; } return n; },
  pickCell(g) {
    let best = -1, bm = 0, bn = 10;
    for (let i = 0; i < 81; i++) if (!g[i]) { const m = Sdk.cand(g, i), n = Sdk.pop(m); if (n < bn) { best = i; bm = m; bn = n; if (n <= 1) break; } }
    return [best, bm, bn];
  },
  solveRand(g, r) {
    const [best, bm, bn] = Sdk.pickCell(g);
    if (best < 0) return true; if (!bn) return false;
    for (const d of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(x => bm & (1 << x)), r)) { g[best] = d; if (Sdk.solveRand(g, r)) return true; }
    g[best] = 0; return false;
  },
  count(g, limit) {
    const [best, bm, bn] = Sdk.pickCell(g);
    if (best < 0) return 1; if (!bn) return 0;
    let total = 0;
    for (let d = 1; d <= 9; d++) if (bm & (1 << d)) { g[best] = d; total += Sdk.count(g, limit - total); if (total >= limit) break; }
    g[best] = 0; return total;
  },
  make(lv, r) {
    const target = { leicht: 40, mittel: 32, schwer: 26 }[lv] || 32;
    const sol = new Array(81).fill(0); Sdk.solveRand(sol, r);
    const puz = sol.slice(); let clues = 81;
    for (const i of shuffle([...Array(81).keys()], r)) {
      if (clues <= target) break;
      const j = 80 - i; if (!puz[i]) continue;
      const a = puz[i], b = puz[j]; puz[i] = 0; puz[j] = 0;
      if (Sdk.count(puz.slice(), 2) !== 1) { puz[i] = a; puz[j] = b; } else clues -= i === j ? 1 : 2;
    }
    return { puz, sol };
  },
  peers: (() => { const P = []; for (let i = 0; i < 81; i++) { const r = (i / 9) | 0, c = i % 9, s = new Set(); for (let k = 0; k < 9; k++) { s.add(r * 9 + k); s.add(k * 9 + c); s.add((r - r % 3 + ((k / 3) | 0)) * 9 + c - c % 3 + k % 3); } s.delete(i); P.push([...s]); } return P; })(),
};

Games.sudoku = {
  name: 'Sudoku', about: 'Jede Zeile, jede Spalte und jeder Block enthält 1 bis 9 genau einmal.', tint: '#2F43B8',
  pic() {
    let s = '<rect x="86" y="-14" width="228" height="228" rx="6" fill="#fff"/><rect x="162" y="62" width="25.3" height="25.3" fill="#FFC52E"/>';
    for (let i = 0; i < 81; i++) { const x = 86 + (i % 9) * 25.33, y = -14 + ((i / 9) | 0) * 25.33, v = '53007000060019500009800006080006000340080300170002000606000028000041900500008007'[i]; if (v && v !== '0') s += `<text x="${x + 12.6}" y="${y + 18.5}" text-anchor="middle" font-family="Avenir Next,sans-serif" font-weight="600" font-size="16" fill="#14162A">${v}</text>`; }
    for (let k = 1; k < 9; k++) { const t = k % 3 ? 'stroke="#B9BAC7" stroke-width="1"' : 'stroke="#14162A" stroke-width="2.5"', p = k * 25.33; s += `<path d="M${86 + p} -14v228M86 ${p - 14}h228" ${t}/>`; }
    return s;
  },
  stat() { const s = App.S.games.sdk, ks = Object.keys(s.best); return (s.dailyDone === dayKey() ? 'Tagesrätsel gelöst' : 'Tagesrätsel wartet') + (s.cur && !s.cur.won && s.cur.t > 0 ? ', ein Rätsel läuft noch' : ks.length ? ', Bestzeit ' + ks.map(k => `${k} ${fmtTime(s.best[k])}`).join(', ') : ''); },
  render(box, q) {
    const st = App.S.games.sdk, today = dayKey();
    /* Tagesrätsel und freies Rätsel haben getrennte Plätze, keins überschreibt das andere */
    let cur = q.daily ? st.daily : st.cur, sel = -1, notesMode = false, wrong = new Set(); const undo = [];
    function start(lv, daily) {
      const { puz, sol } = Sdk.make(lv, daily ? rng(dayIndex() * 31 + 7) : Math.random);
      st[daily ? 'daily' : 'cur'] = cur = { puz, sol, vals: puz.slice(), notes: new Array(81).fill(0), lv, t: 0, hints: 0, daily: daily ? today : '', won: false };
      if (!daily) st.lv = lv; sel = -1; undo.length = 0; App.save();
    }
    if (q.daily) { if (!(cur && cur.daily === today)) start('mittel', true); }
    else if (!cur) start(st.lv, false);

    const grid = h('.sdk'), cellEls = [], timeEl = h('b'), info = h('p.small.muted'), padBox = h('.pad'), lvBox = h('.row.wrap');
    for (let i = 0; i < 81; i++) {
      const r = (i / 9) | 0, c = i % 9;
      const b = h('button.sdk-cell', { tabindex: i === 40 ? 0 : -1, onclick: () => { sel = i; paint(); } });
      b.dataset.base = 'sdk-cell' + (c === 8 ? ' c9' : c % 3 === 2 ? ' c3' : '') + (r === 8 ? ' r9' : r % 3 === 2 ? ' r3' : '');
      cellEls.push(b); grid.append(b);
    }
    const notesBtn = h('button.btn.small', { onclick: () => { notesMode = !notesMode; notesBtn.classList.toggle('on', notesMode); } }, icon('pen', 15), 'Notizen');
    const padBtns = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => h('button', { onclick: () => put(d) }, d, h('small')));
    padBox.append(...padBtns, h('button', { onclick: () => put(0), title: 'Löschen' }, '⌫'));

    function paint() {
      const v = cur.vals, sv = sel >= 0 ? v[sel] : 0, counts = new Array(10).fill(0);
      v.forEach(d => counts[d]++);
      for (let i = 0; i < 81; i++) {
        const b = cellEls[i]; let cls = b.dataset.base;
        if (cur.puz[i]) cls += ' given';
        if (i === sel) cls += ' sel'; else if (sv && v[i] === sv) cls += ' same'; else if (sel >= 0 && Sdk.peers[sel].includes(i)) cls += ' peer';
        if (wrong.has(i) || (v[i] && !cur.puz[i] && Sdk.peers[i].some(j => v[j] === v[i]))) cls += ' bad';
        b.className = cls; b.innerHTML = ''; b.tabIndex = i === (sel < 0 ? 40 : sel) ? 0 : -1;
        b.setAttribute('aria-label', `Zeile ${((i / 9) | 0) + 1}, Spalte ${i % 9 + 1}: ${v[i] || 'leer'}`);
        if (v[i]) b.textContent = v[i];
        else if (cur.notes[i]) b.append(h('.sdk-notes', [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => h('span', cur.notes[i] & (1 << d) ? d : ''))));
      }
      padBtns.forEach((b, i) => { b.classList.toggle('dim', counts[i + 1] >= 9); b.lastChild.textContent = 9 - counts[i + 1]; });
      timeEl.textContent = fmtTime(cur.t);
      lvBox.innerHTML = '';
      lvBox.append(h('a.chip' + (cur.daily ? '.on' : ''), { href: '#/denken/sudoku?daily=1' }, 'Tagesrätsel'));
      if (cur.daily && st.cur && !st.cur.won) lvBox.append(h('a.chip', { href: '#/denken/sudoku' }, 'Angefangenes Rätsel, ' + st.cur.lv));
      ['leicht', 'mittel', 'schwer'].forEach(k => lvBox.append(h('button.chip', { onclick: () => {
        const go = () => { start(k, false); if (q.daily) App.go('#/denken/sudoku'); else paint(); };
        if (st.cur && !st.cur.won && st.cur.t > 30) App.confirm('Neues Rätsel?', `Dein angefangenes Rätsel (${st.cur.lv}, ${fmtTime(st.cur.t)}) wird dabei verworfen.`, 'Neu beginnen', go); else go();
      } }, 'Neu, ' + k)));
      info.textContent = cur.won ? `Gelöst in ${fmtTime(cur.t)}${cur.hints ? ` mit ${cur.hints} Tipp${cur.hints > 1 ? 's' : ''}` : ''}.`
        : `${cur.daily ? 'Tagesrätsel' : 'Stufe ' + cur.lv}. ${FINE ? 'Mit Tastatur: Pfeile, Ziffern, N für Notizen.' : 'Erst ein Feld antippen, dann eine Ziffer.'}`;
    }
    function won() {
      cur.won = true;
      if (!cur.hints) { const b = st.best[cur.lv]; if (!b || cur.t < b) st.best[cur.lv] = cur.t; }
      if (cur.daily) st.dailyDone = today;
      App.save(); App.done('think', cur.daily ? 'Sudoku des Tages' : 'Sudoku (' + cur.lv + ')');
    }
    function put(d) {
      if (sel < 0 || cur.puz[sel] || cur.won) return;
      undo.push([cur.vals.slice(), cur.notes.slice()]); if (undo.length > 300) undo.shift();
      wrong.delete(sel);
      if (d === 0) { cur.vals[sel] = 0; cur.notes[sel] = 0; }
      else if (notesMode) { if (!cur.vals[sel]) cur.notes[sel] ^= 1 << d; }
      else { cur.vals[sel] = cur.vals[sel] === d ? 0 : d; cur.notes[sel] = 0; if (cur.vals[sel]) Sdk.peers[sel].forEach(j => { cur.notes[j] &= ~(1 << d); }); }
      if (cur.vals.every((x, i) => x === cur.sol[i])) won();
      App.save(); paint();
    }
    const key = e => {
      if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $('.modal-back')) return;
      if (/^[1-9]$/.test(e.key)) put(+e.key);
      else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') put(0);
      else if (e.key === 'n' || e.key === 'N') notesBtn.click();
      else if (e.key.startsWith('Arrow')) {
        if (sel < 0) sel = 40;
        else { const r = (sel / 9) | 0, c = sel % 9; sel = e.key === 'ArrowUp' ? (r + 8) % 9 * 9 + c : e.key === 'ArrowDown' ? (r + 1) % 9 * 9 + c : e.key === 'ArrowLeft' ? r * 9 + (c + 8) % 9 : r * 9 + (c + 1) % 9; }
        paint(); if (grid.contains(document.activeElement)) cellEls[sel].focus();
      } else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', key);
    const iv = setInterval(() => { if (cur.won || document.hidden) return; cur.t++; timeEl.textContent = fmtTime(cur.t); if (cur.t % 15 === 0) App.save(); }, 1000);
    this.off = () => { clearInterval(iv); document.removeEventListener('keydown', key); App.save(); };

    box.append(App.pageHead('Sudoku', this.about), h('.game-wrap.fix', grid,
      h('.game-side', h('.stats', h('.stat', timeEl, h('span', 'Zeit'))), padBox,
        h('.row.wrap', notesBtn,
          h('button.btn.small', { onclick: () => { const u = undo.pop(); if (u && !cur.won) { cur.vals = u[0]; cur.notes = u[1]; App.save(); paint(); } } }, icon('undo', 15), 'Zurück'),
          h('button.btn.small', { onclick: () => {
            if (cur.won) return;
            let i = sel >= 0 && cur.vals[sel] !== cur.sol[sel] ? sel : -1;
            if (i < 0) { const open = cur.vals.map((x, j) => (x !== cur.sol[j] ? j : -1)).filter(j => j >= 0); i = open[(Math.random() * open.length) | 0]; }
            if (i == null || i < 0) return;
            sel = i; cur.vals[i] = cur.sol[i]; cur.notes[i] = 0; cur.hints++; Sdk.peers[i].forEach(j => { cur.notes[j] &= ~(1 << cur.sol[i]); });
            if (cur.vals.every((x, j) => x === cur.sol[j])) won(); App.save(); paint();
          } }, icon('bulb', 15), 'Tipp'),
          h('button.btn.small', { onclick: () => {
            wrong = new Set(cur.vals.map((x, j) => (x && x !== cur.sol[j] ? j : -1)).filter(j => j >= 0));
            App.toast(wrong.size ? `${wrong.size} Feld${wrong.size > 1 ? 'er stimmen' : ' stimmt'} nicht.` : 'Bis hierher stimmt alles.'); paint();
            setTimeout(() => { wrong = new Set(); if (cellEls[0].isConnected) paint(); }, 2500);
          } }, icon('check', 15), 'Prüfen')),
        lvBox, info)));
    paint();
  },
  leave() { if (this.off) this.off(); },
};

/* ================= Kopfrechnen ================= */
Games.rechnen = {
  name: 'Kopfrechnen', about: 'Zwei Minuten. Drei richtige Antworten in Folge heben die Stufe, ein Fehler senkt sie.', tint: '#C23325',
  pic: () => '<g fill="#fff" font-family="Futura,Avenir Next,sans-serif" font-weight="500" text-anchor="middle"><text x="200" y="134" font-size="104">7 × 8</text></g>',
  stat() { const b = App.S.games.math.best; return b ? `Rekord ${b} Punkte` : 'Zwei Minuten'; },
  render(box) {
    const st = App.S.games.math; let run = null, iv = 0, to = 0;
    const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    function task(lv) {
      const t = R(1, lv >= 4 ? 5 : lv === 3 ? 4 : lv === 2 ? 3 : 2);
      if (lv <= 1) { if (t === 1) { const a = R(11, 89), b = R(11, 89); return [`${a} + ${b}`, a + b]; } const a = R(30, 99), b = R(11, a - 5); return [`${a} − ${b}`, a - b]; }
      if (lv === 2) {
        if (t === 1) { const a = R(3, 12), b = R(3, 12); return [`${a} × ${b}`, a * b]; }
        if (t === 2) { const a = R(120, 890), b = R(15, 99); return [`${a} + ${b}`, a + b]; }
        const b = R(3, 12), q = R(3, 12); return [`${b * q} : ${b}`, q];
      }
      if (lv === 3) {
        if (t === 1) { const a = R(13, 49), b = R(3, 9); return [`${a} × ${b}`, a * b]; }
        if (t === 2) { const a = R(200, 950), b = R(110, a - 20); return [`${a} − ${b}`, a - b]; }
        if (t === 3) { const a = R(11, 25); return [`${a}²`, a * a]; }
        const p = [10, 20, 25, 50, 75][R(0, 4)], b = R(2, 30) * 20; return [`${p} % von ${b}`, p * b / 100];
      }
      if (t === 1) { const a = R(12, 29), b = R(12, 19); return [`${a} × ${b}`, a * b]; }
      if (t === 2) { const a = R(3, 9) * 10 + 5; return [`${a}²`, a * a]; }
      if (t === 3) { const a = R(12, 99); return [`11 × ${a}`, 11 * a]; }
      if (t === 4) { const p = [5, 15, 30, 40, 60][R(0, 4)], b = R(2, 20) * 20; return [`${p} % von ${b}`, p * b / 100]; }
      const b = R(6, 19), q = R(11, 29); return [`${b * q} : ${b}`, q];
    }
    const qEl = h('.quiz-q', 'Bereit?'), inp = h('input.quiz-in', { inputmode: 'decimal', autocomplete: 'off', disabled: true, 'aria-label': 'Antwort' });
    const timeEl = h('b', '2:00'), scoreEl = h('b', '0'), lvEl = h('b', '1'), msg = h('p.muted.center', { style: 'min-height:24px' });
    const startBtn = h('button.btn.primary.big', { onclick: start }, 'Starten');
    function next() { const [q, a] = task(run.lv); run.q = q; run.a = a; qEl.textContent = q; inp.value = ''; inp.className = 'quiz-in'; inp.focus(); }
    function start() {
      run = { end: Date.now() + 120000, lv: 1, row: 0, score: 0, ok: 0, no: 0, lock: false };
      inp.disabled = false; startBtn.hidden = true; msg.textContent = ''; scoreEl.textContent = '0'; lvEl.textContent = '1'; next();
      clearInterval(iv); iv = setInterval(() => { const left = (run.end - Date.now()) / 1000; timeEl.textContent = fmtTime(left); if (left <= 0) finish(); }, 250);
    }
    function finish() {
      clearInterval(iv); clearTimeout(to); inp.disabled = true; startBtn.hidden = false; startBtn.textContent = 'Noch einmal';
      const rec = run.score > st.best; if (rec) st.best = run.score;
      qEl.textContent = run.score + ' Punkte';
      msg.textContent = `${run.ok} richtig, ${run.no} falsch.${rec ? ' Neuer Rekord!' : ` Rekord: ${st.best}.`}`;
      App.save(); App.chime('end'); if (run.ok >= 8) App.done('think', 'Kopfrechnen: ' + run.score + ' Punkte'); run = null;
    }
    /* richtige Antworten zählen sofort, Enter braucht es nur zum Aufgeben einer falschen */
    inp.addEventListener('input', () => { if (run && !run.lock && inp.value.trim() !== '' && Number(inp.value.replace(',', '.')) === run.a) check(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
    function check() {
      if (!run || run.lock || inp.value.trim() === '') return;
      const v = Number(inp.value.replace(',', '.'));
      if (v === run.a) { run.ok++; run.score += run.lv; run.row++; if (run.row >= 3 && run.lv < 4) { run.lv++; run.row = 0; } inp.classList.add('ok'); msg.textContent = ''; scoreEl.textContent = run.score; lvEl.textContent = run.lv; next(); }
      else { run.no++; run.row = 0; if (run.lv > 1) run.lv--; inp.classList.add('no'); msg.textContent = `${run.q} = ${run.a}`; lvEl.textContent = run.lv; run.lock = true; to = setTimeout(() => { if (run) { run.lock = false; next(); } }, 1300); }
    }
    this.off = () => { clearInterval(iv); clearTimeout(to); };
    box.append(App.pageHead('Kopfrechnen', this.about), h('.drill.band', { style: { background: this.tint } }, h('.stats', h('.stat', timeEl, h('span', 'Zeit')), h('.stat', scoreEl, h('span', 'Punkte')), h('.stat', lvEl, h('span', 'Stufe'))), qEl, inp, msg, h('.center', startBtn)),
      h('p.muted.mt', 'Richtige Antworten zählen sofort. ', h('a', { href: '#/lernen/pfad?id=rechnen' }, 'Tricks zum Schnellerwerden')));
  },
  leave() { if (this.off) this.off(); },
};

/* ================= Merkspanne ================= */
Games.spanne = {
  name: 'Merkspanne', about: 'Ziffern erscheinen nacheinander. Gib sie danach wieder. Die meisten Menschen schaffen etwa sieben.', tint: '#6B3FA0',
  pic: () => '<g fill="#fff" font-family="Futura,Avenir Next,sans-serif" font-weight="500" font-size="104" text-anchor="middle"><text x="80" y="134" opacity=".22">3</text><text x="160" y="134" opacity=".4">8</text><text x="240" y="134" opacity=".65">1</text><text x="320" y="134">5</text></g>',
  stat() { const s = App.S.games.span; return s.best || s.back ? 'Rekord ' + [s.best && `${s.best} vorwärts`, s.back && `${s.back} rückwärts`].filter(Boolean).join(', ') : 'Fünf Minuten'; },
  render(box) {
    const st = App.S.games.span; let len = 4, fails = 0, seq = '', back = false, timers = [], maxOk = 0, active = false;
    const qEl = h('.quiz-q', '·'), inp = h('input.quiz-in', { inputmode: 'numeric', autocomplete: 'off', disabled: true, style: 'letter-spacing:.15em', 'aria-label': 'Gemerkte Ziffern' });
    const rec = () => (back ? 'back' : 'best');
    const lenEl = h('b', '4'), bestEl = h('b', st.best || '–'), msg = h('p.muted.center', { style: 'min-height:24px' });
    const startBtn = h('button.btn.primary.big', { onclick: () => { len = 4; fails = 0; maxOk = 0; active = true; startBtn.hidden = true; modeBox.hidden = true; round(); } }, 'Starten');
    const modeBox = h('.row', { style: 'justify-content:center' });
    const paintMode = () => { modeBox.innerHTML = ''; [[false, 'vorwärts'], [true, 'rückwärts']].forEach(([b, l]) => modeBox.append(h('button.chip' + (back === b ? '.on' : ''), { 'aria-pressed': back === b, onclick: () => { back = b; bestEl.textContent = st[rec()] || '–'; paintMode(); } }, l))); };
    paintMode();
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    function round() {
      seq = ''; for (let i = 0; i < len; i++) { let d; do { d = String(Math.floor(Math.random() * 10)); } while (d === seq[i - 1]); seq += d; }
      inp.disabled = true; inp.value = ''; inp.className = 'quiz-in'; lenEl.textContent = len; msg.textContent = 'Merken …';
      [...seq].forEach((d, i) => { later(() => { qEl.textContent = d; }, 600 + i * 1000); later(() => { qEl.textContent = ''; }, 600 + i * 1000 + 780); });
      later(() => { qEl.textContent = '?'; msg.textContent = back ? 'Jetzt rückwärts eingeben, dann Enter.' : 'Jetzt eingeben, dann Enter.'; inp.disabled = false; inp.focus(); }, 600 + len * 1000);
    }
    function finish() {
      active = false; const neu = maxOk > (st[rec()] || 0); if (neu) st[rec()] = maxOk; bestEl.textContent = st[rec()] || '–';
      qEl.textContent = maxOk ? maxOk + ' Ziffern' : '·'; msg.textContent = neu ? 'Neuer Rekord.' : 'Zweimal daneben, Runde vorbei.';
      inp.disabled = true; startBtn.hidden = false; startBtn.textContent = 'Noch einmal'; modeBox.hidden = false;
      App.save(); if (maxOk >= 5) App.done('think', `Merkspanne: ${maxOk} Ziffern`);
    }
    inp.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || !active || inp.disabled || !inp.value.trim()) return;
      const want = back ? [...seq].reverse().join('') : seq, got = inp.value.replace(/\D/g, '');
      inp.disabled = true;
      if (got === want) { maxOk = Math.max(maxOk, len); len++; fails = 0; inp.classList.add('ok'); msg.textContent = 'Richtig.'; later(round, 900); }
      else { fails++; inp.classList.add('no'); msg.textContent = `Es war ${want}.`; if (fails >= 2) later(finish, 1600); else later(round, 1800); }
    });
    this.off = () => timers.forEach(clearTimeout);
    box.append(App.pageHead('Merkspanne', this.about), h('.drill.band', { style: { background: this.tint } }, h('.stats', h('.stat', lenEl, h('span', 'Länge')), h('.stat', bestEl, h('span', 'Rekord'))), qEl, inp, msg, modeBox, h('.center.mt', startBtn)),
      h('p.muted.mt', 'Bilde Gruppen, etwa 382, 915, 47. ', h('a', { href: '#/lernen/pfad?id=loci' }, 'Merken mit dem Gedächtnispalast')));
  },
  leave() { if (this.off) this.off(); },
};
