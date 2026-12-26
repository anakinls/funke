'use strict';
/* Schach: Brett, Bedienung, Partieverlauf. Die Engine rechnet in einem Web Worker. */
/* eigene Figuren, gezeichnet auf 45 × 45 */
const PIECE = ['',
  '<circle class="a" cx="22.5" cy="13.500" r="5.500"/><path class="a" d="M14 34c0-7 6-8 6-15h5c0 7 6 8 6 15z"/><rect class="a" x="11" y="34" width="23" height="5" rx="1.500"/>',
  '<path class="a" d="M14 34c-1-8 6-10 6-15-3 2-6 3-9 2.500L10 18c3-3 4-7 8-9l1-4 4 3.500C31 9.500 34 19 32 34z"/><circle class="e" cx="18.500" cy="14" r="1.500"/><path class="d" d="M26 14c3 4 3.500 9 3 15"/><rect class="a" x="11" y="34" width="23" height="5" rx="1.500"/>',
  '<circle class="a" cx="22.5" cy="6.500" r="2.500"/><path class="a" d="M22.500 9c7 5.500 8 12 4.500 17h-9c-3.500-5-2.500-11.500 4.500-17z"/><path class="d" d="M22.500 14v7M19 17.500h7"/><path class="a" d="M17 26h11v3.500H17zM15 34l3-4.500h9l3 4.500z"/><rect class="a" x="11" y="34" width="23" height="5" rx="1.500"/>',
  '<path class="a" d="M12 8h4.500v3h3.700V8h4.600v3h3.700V8H33v9.500H12zM15.500 17.500h14L31 34H14z"/><path class="d" d="M15.500 21h14"/><rect class="a" x="10" y="34" width="25" height="5" rx="1.500"/>',
  '<path class="a" d="M9 13l6.500 16h14L36 13l-7 7-1.500-11-5 10-5-10L16 20z"/><circle class="a" cx="8.500" cy="11.500" r="2.200"/><circle class="a" cx="17" cy="7.500" r="2.200"/><circle class="a" cx="28" cy="7.500" r="2.200"/><circle class="a" cx="36.500" cy="11.500" r="2.200"/><path class="a" d="M14.500 29h16l1.500 5H13z"/><rect class="a" x="10" y="34" width="25" height="5" rx="1.500"/>',
  '<path class="a" d="M21 3h3v3h3v3h-3v4h-3V9h-3V6h3z"/><path class="a" d="M14 29C6 21 12 12 22.500 17 33 12 39 21 31 29z"/><path class="d" d="M22.500 18v8"/><path class="a" d="M14 29h17l1.500 5h-20z"/><rect class="a" x="10" y="34" width="25" height="5" rx="1.500"/>',
].map(s => s.replace(/(\.\d)00/g, '$1'));
const PNAME = ['', 'Bauer', 'Springer', 'Läufer', 'Turm', 'Dame', 'König'];
const pieceSvg = p => `<svg class="pc ${p >> 3 ? 'b' : 'w'}" viewBox="0 0 45 45" aria-hidden="true">${PIECE[p & 7]}</svg>`;

Games.schach = {
  name: 'Schach', about: 'Gegen den Rechner, in vier Stärken. Vor jedem Zug: Was droht? Was hängt?', tint: '#14162A',
  pic() {
    const at = { 1: 12, 4: 14, 9: 9, 12: 9, 14: 11, 18: 1, 20: 2, 25: 1, 27: 5, 30: 1 }; let s = '';
    for (let i = 0; i < 32; i++) { const x = (i % 8) * 50, y = ((i / 8) | 0) * 50; s += `<rect x="${x}" y="${y}" width="50" height="50" fill="${((i % 8) + ((i / 8) | 0)) % 2 ? '#7289D0' : '#F2E6C9'}"/>`; if (at[i]) s += `<svg class="pc ${at[i] >> 3 ? 'b' : 'w'}" x="${x + 2.5}" y="${y + 2}" width="45" height="45" viewBox="0 0 45 45">${PIECE[at[i] & 7]}</svg>`; }
    return s;
  },
  stat() { const c = App.S.games.chess; return c.cur && c.cur.moves.length ? 'Deine Partie läuft noch' : c.w + c.d + c.l ? `${c.w} gewonnen, ${c.d} Remis, ${c.l} verloren` : 'Vier Stärken'; },
  render(box) {
    const st = App.S.games.chess, LVN = ['', 'Einsteiger', 'Leicht', 'Mittel', 'Stark'];
    let g, moves, sans, keys, sel = null, legalMoves = [], thinking = false, result = null, why = '', hint = null, human = 0, level = 2, view = null, cursor = 0x74, kb = false;
    let worker = null, msgId = 0, turnId = 0, alive = true; const pending = {};
    const board = h('.chess', { role: 'group', 'aria-label': 'Schachbrett' }), status = h('h2', { 'aria-live': 'polite' }), sub = h('p.muted'), movesEl = h('.moves'), capA = h('.captured'), capB = h('.captured'), lvBox = h('.row.wrap'), colBox = h('.row.wrap'), nav = h('.row');

    function ask(f, lv, seen, cb) {
      try {
        if (!worker) {
          worker = new Worker('js/chess-engine.js');
          worker.onmessage = e => { const fn = pending[e.data.id]; delete pending[e.data.id]; if (fn) fn(e.data.move); };
        }
        const id = ++msgId; pending[id] = cb; worker.postMessage({ id, fen: f, level: lv, seen });
      } catch (e) { setTimeout(() => cb(Chess.think(Chess.create(f), lv, seen)), 30); }
    }
    function apply(m, lm) {
      sans.push(Chess.san(g, m, lm)); Chess.make(g, m); moves.push({ from: m.from, to: m.to, promo: m.promo });
      const k = Chess.posKey(g); keys[k] = (keys[k] || 0) + 1;
    }
    function evalEnd(silent) {
      legalMoves = Chess.legal(g);
      const chk = Chess.inCheck(g, g.turn);
      if (!legalMoves.length) { result = chk ? (g.turn === human ? 'l' : 'w') : 'd'; why = chk ? 'Schachmatt' : 'Patt'; }
      else if (g.half >= 100) { result = 'd'; why = '50-Züge-Regel'; }
      else if (Chess.insufficient(g)) { result = 'd'; why = 'Zu wenig Material'; }
      else if (keys[Chess.posKey(g)] >= 3) { result = 'd'; why = 'Dreimal dieselbe Stellung'; }
      if (result && !silent) finish();
    }
    function finish() {
      st[result]++; st.cur = null; App.save();
      App.done('think', 'Schach: ' + { w: 'Sieg', l: 'Niederlage', d: 'Remis' }[result] + ' (' + LVN[level] + ')');
      if (result === 'w') App.chime('end');
    }
    function setup(saved) {
      turnId++; g = Chess.create(); moves = []; sans = []; keys = {}; sel = null; result = null; why = ''; hint = null; thinking = false; view = null;
      human = saved ? saved.color : st.color; level = saved ? saved.level : st.level; cursor = human ? 0x04 : 0x74;
      keys[Chess.posKey(g)] = 1;
      if (saved) for (const mv of saved.moves) { const lm = Chess.legal(g), m = lm.find(x => x.from === mv.from && x.to === mv.to && x.promo === mv.promo); if (!m) break; apply(m, lm); }
      evalEnd(true); draw();
      if (!result && g.turn !== human) engineMove();
    }
    function play(m) {
      apply(m, legalMoves); sel = null; hint = null; view = null;
      st.cur = { moves, color: human, level };
      evalEnd(false); App.save(); draw();
      if (!result && g.turn !== human) engineMove();
    }
    function engineMove() {
      thinking = true; draw();
      const id = ++turnId, t0 = Date.now();
      ask(Chess.fen(g), level, keys, mv => {
        setTimeout(() => {
          if (!alive || id !== turnId) return;
          thinking = false;
          const m = mv && legalMoves.find(x => x.from === mv.from && x.to === mv.to && x.promo === mv.promo);
          if (m) play(m); else draw();
        }, Math.max(0, 450 - (Date.now() - t0)));
      });
    }
    function promo(cands) {
      const close = App.modal({ title: 'Umwandeln in', body: h('.row', { style: 'justify-content:center;gap:12px' }, [5, 4, 3, 2].map(t =>
        h('button.btn', { style: 'width:84px;height:84px;background:var(--sq-dark)', 'aria-label': PNAME[t], html: pieceSvg(human * 8 + t), onclick: () => { close(); play(cands.find(m => m.promo === t)); } }))) });
    }
    function newGame() {
      const go = () => { st.cur = null; App.save(); setup(null); };
      if (moves.length > 3 && !result) App.confirm('Neue Partie?', 'Die laufende Partie wird verworfen und nicht gewertet.', 'Neu beginnen', go); else go();
    }
    /* Stellung nach n Halbzügen, zum Nachspielen */
    function at(n) { const p = Chess.create(); for (const mv of moves.slice(0, n)) Chess.make(p, Chess.legal(p).find(x => x.from === mv.from && x.to === mv.to && x.promo === mv.promo)); return p; }
    function show(n) { n = clamp(n, 0, moves.length); view = n === moves.length ? null : n; sel = null; draw(); }
    const live = () => view == null && !result && !thinking && g.turn === human;

    function draw() {
      const pos = view == null ? g : at(view), n = view == null ? moves.length : view;
      board.innerHTML = '';
      const flip = human === 1, last = moves[n - 1], targets = sel != null ? legalMoves.filter(m => m.from === sel) : [];
      const chkSq = Chess.inCheck(pos, pos.turn) ? pos.kings[pos.turn] : -1;
      for (let i = 0; i < 64; i++) {
        const r = flip ? 7 - (i >> 3) : i >> 3, f = flip ? 7 - (i & 7) : i & 7, sq = r * 16 + f, p = pos.b[sq], name = 'abcdefgh'[f] + (8 - r);
        const el = h('button.sq', { data: { sq }, tabindex: sq === cursor ? 0 : -1, html: p ? pieceSvg(p) : '' });
        if ((r + f) % 2) el.classList.add('dk');
        if (last && (last.from === sq || last.to === sq)) el.classList.add('last');
        if (sel === sq) el.classList.add('sel');
        if (view == null && hint && (hint.from === sq || hint.to === sq)) el.classList.add('hint');
        if (chkSq === sq) el.classList.add('chk');
        const t = targets.find(m => m.to === sq);
        if (t) el.append(h('i.mv' + (t.cap ? '.capt' : '')));
        el.setAttribute('aria-label', name + (p ? `, ${PNAME[p & 7]} ${p >> 3 ? 'schwarz' : 'weiß'}` : '') + (t ? ', möglicher Zug' : ''));
        if ((i & 7) === 0) el.append(h('span.co.r', 8 - r));
        if ((i >> 3) === 7) el.append(h('span.co.f', 'abcdefgh'[f]));
        board.append(el);
      }
      if (kb) { const c = $(`[data-sq="${cursor}"]`, board); if (c) c.focus({ preventScroll: true }); }
      status.textContent = view != null ? `Nach ${Math.ceil(n / 2)}${n % 2 ? '. Zug von Weiß' : n ? '. Zug von Schwarz' : ' Zügen'}` : result ? (result === 'w' ? 'Gewonnen.' : result === 'l' ? 'Verloren.' : 'Remis.') : thinking ? 'Funke denkt nach' : (chkSq >= 0 ? 'Schach! ' : '') + 'Du bist am Zug.';
      sub.textContent = view != null ? 'Du blätterst in der Partie. Mit dem Doppelpfeil kommst du zurück.' : result ? `${why}. ${result === 'l' ? 'Blättere durch die Züge: Wo ist es gekippt?' : result === 'w' ? 'Bereit für die nächste Stärke?' : ''}` : `Du spielst ${human ? 'Schwarz' : 'Weiß'} gegen «${LVN[level]}». Figur ziehen oder antippen.`;
      movesEl.innerHTML = '';
      for (let i = 0; i < sans.length; i += 2) movesEl.append(h('span', i / 2 + 1 + '.'), [i, i + 1].map(j => (sans[j] ? h('button' + (j === n - 1 ? '.on' : ''), { onclick: () => show(j + 1) }, sans[j]) : h('span'))));
      movesEl.hidden = !sans.length;
      const on = $('.on', movesEl); if (on) movesEl.scrollTop = on.offsetTop - movesEl.offsetTop - 60;
      nav.innerHTML = ''; if (moves.length) nav.append(h('button.btn.small', { disabled: n === 0, 'aria-label': 'Ein Zug zurückblättern', onclick: () => show(n - 1) }, '‹'), h('button.btn.small', { disabled: view == null, 'aria-label': 'Ein Zug vorblättern', onclick: () => show(n + 1) }, '›'), h('button.btn.small', { disabled: view == null, 'aria-label': 'Zur aktuellen Stellung', onclick: () => show(moves.length) }, '»'));
      const cnt = [new Array(7).fill(0), new Array(7).fill(0)], init = [0, 8, 2, 2, 2, 1, 0];
      for (let sq = 0; sq < 120; sq++) { if (sq & 0x88) { sq += 7; continue; } const p = pos.b[sq]; if (p) cnt[p >> 3][p & 7]++; }
      const lost = c => [5, 4, 3, 2, 1].map(t => pieceSvg(c * 8 + t).repeat(Math.max(0, init[t] - cnt[c][t]))).join('');
      const V = [0, 1, 3, 3, 5, 9, 0], mat = c => cnt[c].reduce((a, x, t) => a + x * V[t], 0), diff = mat(human) - mat(human ^ 1);
      capA.innerHTML = lost(human ^ 1) + (diff > 0 ? `<b>+${diff}</b>` : ''); capB.innerHTML = lost(human) + (diff < 0 ? `<b>+${-diff}</b>` : '');
      lvBox.innerHTML = ''; [1, 2, 3, 4].forEach(x => lvBox.append(h('button.chip' + (x === level ? '.on' : ''), { 'aria-pressed': x === level, onclick: () => { level = st.level = x; if (st.cur) st.cur.level = x; App.save(); draw(); } }, LVN[x])));
      colBox.innerHTML = ''; [[0, 'Weiß'], [1, 'Schwarz']].forEach(([c, l]) => colBox.append(h('button.chip' + (c === st.color ? '.on' : ''), { 'aria-pressed': c === st.color, onclick: () => { if (st.color === c) return; st.color = c; App.save(); draw(); newGame(); } }, l)));
    }

    /* ziehen, antippen oder Tastatur */
    const own = sq => { const p = g.b[sq]; return p && (p >> 3) === human; };
    function tryMove(to) { const c = legalMoves.filter(m => m.from === sel && m.to === to); if (c.length > 1) { promo(c); return true; } if (c.length) { play(c[0]); return true; } return false; }
    function pick(sq) { if (sel != null && tryMove(sq)) return; sel = own(sq) && sel !== sq ? sq : null; draw(); }
    const sqAt = e => { const t = document.elementFromPoint(e.clientX, e.clientY), el = t && t.closest('.sq'); return el && board.contains(el) ? +el.dataset.sq : -1; };
    let drag = null;
    board.addEventListener('pointerdown', e => {
      if (e.button || !live()) return; const sq = sqAt(e); if (sq < 0) return; kb = false; cursor = sq;
      drag = { sq, was: sel === sq, x: e.clientX, y: e.clientY, el: null };
      /* das Brett hält den Finger fest, denn draw() ersetzt das berührte Feld */
      try { board.setPointerCapture(e.pointerId); } catch (x) { /* geht auch ohne */ }
      if (own(sq)) { sel = sq; draw(); }
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', drop);
    });
    const move = e => {
      if (!drag || !own(drag.sq)) return;
      if (!drag.el) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return; const s = board.clientWidth / 8 * 1.12; drag.el = h('.ghost-pc', { style: { width: s + 'px', height: s + 'px' }, html: pieceSvg(g.b[drag.sq]) }); document.body.append(drag.el); const src = $(`[data-sq="${drag.sq}"]`, board); if (src) src.classList.add('drag'); }
      drag.el.style.left = e.clientX + 'px'; drag.el.style.top = e.clientY + 'px';
    };
    const drop = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', drop); if (drag && drag.el) drag.el.remove(); drag = null; };
    const up = e => {
      const d = drag, to = sqAt(e); drop(); if (!d || !live()) return;
      if (d.el) { if (to < 0 || to === d.sq || !tryMove(to)) draw(); return; }
      if (to !== d.sq) return;
      if (own(d.sq)) { if (d.was) { sel = null; draw(); } } else pick(d.sq);
    };
    board.addEventListener('click', e => { if (e.detail) return; const el = e.target.closest('.sq'); if (!el || !live()) return; kb = true; cursor = +el.dataset.sq; pick(cursor); });
    board.addEventListener('keydown', e => {
      const D = { ArrowUp: -16, ArrowDown: 16, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!D) return;
      e.preventDefault(); const t = cursor + (human ? -D : D); if (t & 0x88 || t < 0) return; kb = true;
      $(`[data-sq="${cursor}"]`, board).tabIndex = -1; cursor = t; const el = $(`[data-sq="${t}"]`, board); el.tabIndex = 0; el.focus();
    });

    this.off = () => { alive = false; drop(); if (worker) worker.terminate(); };
    box.append(App.pageHead('Schach', this.about), h('.game-wrap.fix',
      h('.col', { style: 'gap:6px' }, capB, board, capA),
      h('.game-side', h('div', status, sub),
        h('.row.wrap',
          h('button.btn', { onclick: () => {
            if (thinking || result || !moves.length) return;
            const keep = moves.slice(0, Math.max(0, moves.length - (g.turn === human ? 2 : 1)));
            st.cur = keep.length ? { moves: keep, color: human, level } : null; App.save(); setup({ moves: keep, color: human, level });
          } }, icon('undo', 17), 'Zurücknehmen'),
          h('button.btn', { onclick: () => {
            if (!live()) return;
            const id = turnId, len = moves.length; sub.textContent = 'Ich suche einen guten Zug …';
            ask(Chess.fen(g), 4, null, mv => { if (alive && id === turnId && len === moves.length && mv) { hint = mv; draw(); } });
          } }, icon('bulb', 17), 'Tipp'),
          h('button.btn', { onclick: newGame }, 'Neue Partie'),
          h('button.btn.ghost', { onclick: () => { if (result || moves.length < 2) return; App.confirm('Aufgeben?', 'Die Partie zählt als Niederlage.', 'Aufgeben', () => { turnId++; thinking = false; result = 'l'; why = 'Aufgegeben'; finish(); draw(); }); } }, 'Aufgeben')),
        nav, movesEl,
        h('div', h('.label', { style: 'margin-bottom:8px' }, 'Stärke'), lvBox),
        h('div', h('.label', { style: 'margin-bottom:8px' }, 'Deine Farbe in der nächsten Partie'), colBox))));
    setup(st.cur);
  },
  leave() { if (this.off) this.off(); },
};
