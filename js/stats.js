'use strict';
/* Fortschritt: Serie, aktive Tage, Aufmerksamkeitsspanne, Bereiche. Jede Grafik gibt es auch als Tabelle. */
const Stats = {
  /* Pfeiltasten wandern durch die Felder, nur eins liegt in der Tab-Reihenfolge */
  roving(box, els, step) {
    let cur = els.length - 1; if (cur < 0) return; els.forEach((e, i) => { e.tabIndex = i === cur ? 0 : -1; });
    box.addEventListener('keydown', e => {
      const d = { ArrowLeft: -step, ArrowRight: step, ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!d) return;
      e.preventDefault(); const n = cur + d; if (n < 0 || n >= els.length) return;
      els[cur].tabIndex = -1; cur = n; els[cur].tabIndex = 0; els[cur].focus();
    });
  },
  table: (label, head, rows) => h('details.mt', h('summary.small', label), h('.scroll', h('table', h('thead', h('tr', head.map((x, i) => h('th' + (i ? '.num' : ''), x)))), h('tbody', rows.map(r => h('tr', r.map((x, i) => h('td' + (i ? '.num' : ''), x)))))))),
  avg: a => (a.length ? a.reduce((x, y) => x + y.min, 0) / a.length : 0),
};

App.views.fortschritt = {
  render(root) {
    const S = App.S, st = App.streak(), k = dayKey(), hist = S.focus.history.filter(x => x.min >= 1), okay = hist.filter(x => x.ok);
    const total = hist.reduce((a, x) => a + x.min, 0), days = Object.keys(S.days).filter(App.counts).length, best = Math.max(S.best.streak, st.n);
    const de = n => n.toLocaleString('de-DE');

    root.append(h('section.band', h('h1', st.n > 1 ? `Seit ${st.n} Tagen dabei.` : days ? `An ${nDays(days).replace('Tage', 'Tagen')} hat hier etwas gebrannt.` : 'Hier wächst dein Verlauf.'),
      days ? null : [h('p.muted', { style: 'margin-top:10px' }, 'Sobald das erste Hölzchen brennt, siehst du hier deine Tage, deine Sitzungen und was dabei entstanden ist.'), h('.row', { style: 'margin-top:20px' }, h('a.btn.primary.big', { href: '#/heute' }, 'Eins anzünden'))],
      !days ? null : h('.figs', [[nDays(best), 'längste Serie'], [de(days), days === 1 ? 'aktiver Tag' : 'aktive Tage'], [hours(total) + ' h', 'im Fokus'], [okay.reduce((a, x) => Math.max(a, x.min), 0) + ' min', 'längste Sitzung']].map(([v, l]) => h('div', h('b', v), h('span', l))))));

    /* Bis zu 18 Wochen, je Tag ein Feld; eine Farbe, heller bis kräftiger */
    const W = clamp(Math.ceil((dayIndex(k) - dayIndex(S.created || k)) / 7) + 1, 9, 18), start = addDays(k, -((W - 1) * 7 + ((keyDate(k).getDay() + 6) % 7))), cells = [], weeks = [];
    const heat = h('.heat', { style: { '--w': W }, role: 'group', 'aria-label': `Aktive Bereiche je Tag, letzte ${W} Wochen` }, h('span'));
    let lastMon = -1;
    for (let w = 0; w < W; w++) {
      const m = keyDate(addDays(start, w * 7)), show = m.getMonth() !== lastMon && keyDate(addDays(start, w * 7 + 7)).getMonth() === m.getMonth(); if (show) lastMon = m.getMonth();
      heat.append(h('span.mon', show ? m.toLocaleDateString('de-DE', { month: 'short' }) : ''));
      let act = 0, foc = 0; for (let d = 0; d < 7; d++) { const dk = addDays(start, w * 7 + d); if (App.counts(dk)) act++; foc += (S.days[dk] || {}).focus || 0; }
      weeks.push([fmtDate(addDays(start, w * 7)), act, foc]);
    }
    ['Mo', '', 'Mi', '', 'Fr', '', 'So'].forEach((l, d) => {
      heat.append(h('span', l));
      for (let w = 0; w < W; w++) {
        const dk = addDays(start, w * 7 + d), c = App.doneCount(dk), fm = (S.days[dk] || {}).focus || 0, fut = dk > k;
        const lv = fut ? 0 : Math.min(4, c || (App.counts(dk) ? 1 : 0)), el = h('i' + (lv ? '.l' + lv : '') + (fut ? '.future' : ''));
        if (!fut) { const v = c === 1 ? 'Ein Bereich' : c ? c + ' Bereiche' : lv ? 'Nur Fokus' : 'Pause', t = keyDate(dk).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }) + (fm ? `, ${fm} min Fokus` : ''); el.setAttribute('role', 'img'); el.setAttribute('aria-label', `${t}: ${v}`); App.tip(el, v, t); cells[w * 7 + d] = el; }
        heat.append(el);
      }
    });
    Stats.roving(heat, cells.filter(Boolean), 7);
    const l28 = Array.from({ length: 28 }, (_, i) => addDays(k, -i)).filter(App.counts).length;
    if (days) root.append(App.sec(l28 ? `In den letzten vier Wochen warst du an ${nDays(l28).replace('Tage', 'Tagen')} aktiv` : `Deine letzten ${W} Wochen`, h('.scale', { 'aria-hidden': 'true' }, h('span', 'Pause'), [0, 1, 2, 3, 4].map(n => h('i', { style: { '--c': `var(--h${n})` } })), h('span', '4 oder mehr Bereiche'))),
      heat, Stats.table('Als Tabelle', ['Woche ab', 'Aktive Tage', 'Fokus-Minuten'], weeks.slice().reverse()));

    /* Fokus-Sitzungen */
    const last = hist.slice(-30);
    if (last.length) {
      const a = Stats.avg(okay.slice(-5)), b = Stats.avg(okay.slice(-10, -5)), diff = Math.round(a - b);
      const title = okay.length < 10 ? 'Deine Sitzungen in Minuten' : diff >= 2 ? `Deine Sitzungen dauern zuletzt ${diff} Minuten länger` : diff <= -2 ? `Deine Sitzungen dauern zuletzt ${-diff} Minuten kürzer` : 'Deine Sitzungen dauern gleich lang wie zuvor';
      const max = Math.max(...last.map(x => x.min)), step = [5, 10, 20, 30, 60].find(s => max / s <= 4) || 60, top = Math.max(step, Math.ceil(max / step) * step), ticks = []; for (let t = 0; t <= top; t += step) ticks.push(t);
      const bars = last.map(x => { const v = x.min + ' min', t = `${fmtDate(x.d)}, ${x.intent || x.recipe || 'Fokus'}${x.ok ? '' : ', abgebrochen'}`; return App.tip(h('div' + (x.ok ? '' : '.ab'), { role: 'img', 'aria-label': `${t}: ${v}` }, h('i', { style: { height: x.min / top * 100 + '%' } })), v, t); });
      const plot = h('.bars', { role: 'group', 'aria-label': 'Dauer der letzten Sitzungen' }, bars); Stats.roving(plot, bars, 1);
      root.append(App.sec(title, last.some(x => !x.ok) ? h('.legend', h('span', h('i', { style: { '--c': 'var(--h4)' } }), 'durchgehalten'), h('span', h('i', { style: { '--c': 'var(--h1)' } }), 'abgebrochen')) : null),
        h('.cols', ticks.map(t => h('.grid', { style: { bottom: `calc(26px + (100% - 38px) * ${t / top})` } }, h('span', t))), plot),
        h('p.small.muted', okay.length < 10 ? `${last.length === 1 ? 'Eine Sitzung' : last.length + ' Sitzungen'}, von alt nach neu.` : 'Durchschnitt der letzten fünf durchgehaltenen Sitzungen gegen die fünf davor. Balken von alt nach neu.'),
        Stats.table('Als Tabelle', ['Datum', 'Vorhaben', 'Minuten', 'Ergebnis'], last.slice().reverse().map(x => [fmtDate(x.d), x.intent || x.recipe || 'Fokus', x.min, x.ok ? 'durchgehalten' : 'abgebrochen'])));
    }

    /* Bereiche in 30 Tagen, nach Bereich gefärbt und direkt beschriftet */
    const sums = Object.keys(CATS).map(c => { let n = 0; for (let i = 0; i < 30; i++) { const d = S.days[addDays(k, -i)]; if (d && d.done[c] > 0) n++; } return [c, n]; }), mx = Math.max(1, ...sums.map(x => x[1])), topC = sums.slice().sort((a, b) => b[1] - a[1]);
    if (topC[0][1]) root.append(App.sec(topC[0][1] > topC[1][1] ? `${CATS[topC[0][0]].name} brennt bei dir am häufigsten` : 'Deine Bereiche', h('span.muted', 'letzte 30 Tage')),
      h('.hbars', sums.map(([c, n]) => h('div', h('span', CATS[c].name), h('span.t', h('i', { style: { '--c': CATS[c].color, width: `calc((100% - 72px) * ${n / mx})` } }), nDays(n))))));

    /* was dabei entstanden ist */
    const vals = o => Object.values(o), words = S.texts.reduce((a, t) => a + countWords(t.body), 0);
    const made = [[S.texts.length, S.texts.length === 1 ? 'Text' : 'Texte'], [words, words === 1 ? 'Wort geschrieben' : 'Wörter geschrieben'], [vals(S.poems.prog).filter(p => p.stage >= 6).length, 'Gedichte auswendig'], [vals(S.cards.prog).filter(p => p.box >= 3).length, 'Karten sicher'], [vals(S.music.tracks).filter(t => t.box >= 3).length, 'Liedtitel sicher'], [S.games.chess.w, 'Schachsiege']].filter(x => x[0]);
    if (made.length) root.append(App.sec('Was dabei entstanden ist'), h('.stats', made.map(([v, l]) => h('.stat', h('b', de(v)), h('span', l)))));

    const log = (S.days[k] || {}).log || [];
    if (log.length) root.append(App.sec('Heute'), h('.list', log.slice().reverse().map(l => h('div', h('span.muted', { style: 'flex:0 0 52px' }, new Date(l.t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })), h('b', { style: 'flex:0 0 82px' }, CATS[l.cat].name), h('span.grow', l.label || '')))));
  },
};
