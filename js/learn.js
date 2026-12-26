'use strict';
/* Lernen: Karteikarten (Leitner-System), Lernpfade, eigene Vorhaben */
const Learn = {
  INT: [0, 1, 3, 7, 21],
  decks() { return DECKS.concat(App.S.cards.decks); },
  deck(id) { return Learn.decks().find(d => d.id === id); },
  cid: (d, i) => (d.custom ? d.cards[i][2] : d.id + ':' + i),
  prog: (d, i) => App.S.cards.prog[Learn.cid(d, i)],
  stats(d) {
    const today = dayKey(), boxes = [0, 0, 0, 0, 0]; let due = 0, fresh = 0;
    d.cards.forEach((c, i) => { const p = Learn.prog(d, i); if (!p) { fresh++; boxes[0]++; } else { boxes[p.box]++; if (p.due <= today) due++; } });
    return { due, fresh, boxes, n: d.cards.length, known: boxes[3] + boxes[4] };
  },
  dueAll() { return Learn.decks().reduce((a, d) => a + Learn.stats(d).due, 0); },
  newDeck(name, about) { const d = { id: 'd' + uid(), name, about: about || 'Eigener Stapel', custom: true, cards: [] }; App.S.cards.decks.push(d); App.save(); App.go('#/lernen/deck?id=' + d.id); },
};
const hours = min => (min / 60).toFixed(1).replace('.', ',');

App.views.lernen = {
  key: null,
  render(root, parts, q) {
    if (parts[0] === 'karten') return this.review(root, q);
    if (parts[0] === 'deck') return this.manage(root, q);
    if (parts[0] === 'pfad') return this.path(root, q);
    this.hub(root);
  },
  leave() { if (this.key) { document.removeEventListener('keydown', this.key); this.key = null; } },

  hub(root) {
    const S = App.S, due = Learn.dueAll();
    root.append(App.pageHead('Lernen', 'Kleine Portionen, in wachsenden Abständen wiederholt.', due ? h('a.btn.primary', { href: '#/lernen/karten?deck=alle' }, due === 1 ? 'Eine fällige Karte' : `${due} fällige Karten`) : null));

    /* Karteikarten */
    root.append(h('.sec', { style: 'margin-top:12px' }, h('h2', 'Karteikarten'), h('button.btn.small', { onclick: () => {
      const name = h('input.input', { placeholder: 'z. B. «Spanisch A1» oder «Akkorde»', 'aria-label': 'Name des Stapels' });
      App.modal({ title: 'Eigener Stapel', body: h('.col', h('p.muted', 'Vokabeln, Formeln, Griffe, Jahreszahlen: Was willst du behalten?'), name), actions: [{ label: 'Abbrechen' }, { label: 'Anlegen', primary: true, onClick: () => { if (!name.value.trim()) return false; Learn.newDeck(name.value.trim()); } }] });
    } }, icon('plus', 16), 'Eigener Stapel')),
      h('.list', Learn.decks().map(d => {
        const s = Learn.stats(d);
        return h('div.wrap', { style: 'flex-wrap:wrap' }, h('div', { style: 'flex:1 1 220px' }, h('b', d.name), h('.small.muted', d.about)),
          s.due ? h('span.badge.due', s.due + ' fällig') : null,
          h('div', { style: 'flex:none' }, h('.boxes', { role: 'img', 'aria-label': `${s.known} von ${s.n} Karten sicher` }, s.n ? s.boxes.map((n, b) => (n ? h('i' + (b ? '.b' + b : ''), { style: { flex: n } }) : null)) : h('i')), h('.small.muted', { style: 'margin-top:4px' }, s.n ? `${s.known} von ${s.n} sicher` : 'Noch leer')),
          h('.row', { style: 'flex:0 0 172px;justify-content:flex-end' }, s.n ? h('a.btn.small', { href: '#/lernen/karten?deck=' + d.id }, 'Üben') : null, h('a.btn.small.ghost', { href: '#/lernen/deck?id=' + d.id }, d.custom ? 'Bearbeiten' : 'Ansehen')));
      })));

    /* Lernpfade */
    root.append(App.sec('Lernpfade', h('span.muted', 'Ein Schritt pro Tag reicht.')),
      h('.paths', PATHS.map(p => { const n = S.paths[p.id] || 0, all = p.steps.length; return h('a.card', { href: '#/lernen/pfad?id=' + p.id }, h('h3', p.name), h('p.small.muted', p.about), h('.bar', h('i', { style: { width: n / all * 100 + '%' } })), h('.small', n >= all ? 'Abgeschlossen' : `Schritt ${n + 1} von ${all}`)); })));

    /* Vorhaben */
    const name = h('input.input', { placeholder: 'z. B. Gitarre, Spanisch, Zeichnen', 'aria-label': 'Neues Vorhaben', style: 'max-width:380px' });
    const add = () => { if (!name.value.trim()) return; S.skills.push({ id: 's' + uid(), name: name.value.trim(), min: 0, last: '' }); App.save(); const y = scrollY; App.route(); scrollTo(0, y); };
    name.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
    root.append(App.sec('Deine Vorhaben'), h('p.muted.mb', { style: 'max-width:62ch' }, 'Was willst du wirklich können? Fokus-Sitzungen dafür werden hier zusammengezählt, und das Vorhaben taucht in deinen Tagesvorschlägen auf.'),
      S.skills.length ? h('.list.mb', S.skills.map(s => h('div', h('.grow', h('b', s.name), h('.small.muted', s.min ? `${hours(s.min)} Stunden geübt, zuletzt ${fmtDate(s.last)}` : 'Noch nicht geübt')),
        h('a.btn.small', { href: '#/fokus?skill=' + s.id }, 'Üben'),
        h('button.btn.small.ghost', { 'aria-label': s.name + ' entfernen', title: 'Entfernen', onclick: () => App.confirm('Vorhaben entfernen?', `«${s.name}» und die gezählte Übungszeit verschwinden. Deine Sitzungen bleiben im Verlauf.`, 'Entfernen', () => { S.skills = S.skills.filter(x => x !== s); App.save(); App.route(); }) }, icon('trash', 16))))) : null,
      h('.row.wrap', name, h('button.btn', { onclick: add }, 'Hinzufügen')));
  },

  /* ---------- Runde lernen: ein Stapel oder alles Fällige quer durch alle ---------- */
  review(root, q) {
    const prog = App.S.cards.prog, all = q.deck === 'alle', d = all ? null : Learn.deck(q.deck), today = dayKey();
    root.append(h('a.back', { href: '#/lernen' }, icon('left', 17), 'Lernen'));
    if (!all && (!d || !d.cards.length)) return root.append(h('.empty', 'Dieser Stapel hat noch keine Karten.'));
    const cards = (all ? Learn.decks() : [d]).flatMap(x => x.cards.map((c, i) => ({ d: x, i, c, id: Learn.cid(x, i) })));
    const due = shuffle(cards.filter(x => prog[x.id] && prog[x.id].due <= today));
    let queue = (all ? due : due.concat(cards.filter(x => !prog[x.id]).slice(0, 8))).slice(0, 20);
    if (!queue.length && !all) queue = shuffle(cards).slice(0, 12);
    if (!queue.length) return root.append(h('.empty', 'Heute ist nichts fällig. ', h('a', { href: '#/lernen' }, 'Neue Karten lernen')));
    const total = queue.length, again = new Set(); let rev = false, done = 0, right = 0, flipped = false, ended = false;
    const stage = h('div');
    root.append(h('.page-head', h('h1', { style: 'font-size:32px' }, all ? 'Fällige Karten' : d.name), h('button.chip', { 'aria-pressed': false, onclick: e => { rev = !rev; e.currentTarget.classList.toggle('on', rev); e.currentTarget.setAttribute('aria-pressed', rev); if (queue.length) paint(); } }, 'Umgekehrt abfragen')), stage);

    const rate = ok => {
      const x = queue.shift(), p = prog[x.id] || (prog[x.id] = { box: 0, due: today });
      if (ok) { if (!again.has(x.id)) { p.box = Math.min(4, p.box + 1); right++; } else p.box = Math.max(1, p.box); p.due = addDays(today, Learn.INT[p.box]); done++; }
      else { p.box = 1; p.due = today; again.add(x.id); queue.push(x); }
      App.save(); flipped = false; paint();
    };
    const finish = () => {
      if (!ended) { ended = true; if (done >= 5 || (all && done === total)) App.done('learn', 'Karteikarten: ' + (all ? 'Fällige' : d.name)); }
      const left = all ? Learn.dueAll() : 0, s = all ? null : Learn.stats(d);
      stage.append(h('.flash.col', h('h2', 'Runde geschafft.'), h('p', `${right} von ${total} auf Anhieb gewusst.` + (s ? ` ${s.known} von ${s.n} Karten sitzen sicher.` : left ? ` ${left} sind noch fällig.` : ' Für heute ist alles wiederholt.')),
        h('.row.wrap', all && !left ? null : h('button.btn.primary', { onclick: () => App.route() }, 'Noch eine Runde'), h('a.btn', { href: '#/lernen' }, 'Fertig'))));
    };
    const paint = () => {
      stage.innerHTML = '';
      if (!queue.length) return finish();
      const x = queue[0], [front, back] = rev ? [x.c[1], x.c[0]] : x.c, p = prog[x.id], mono = x.d.mono;
      stage.append(h('.flash', h('.row.mb', h('.bar.grow', h('i', { style: { width: done / total * 100 + '%' } })), h('span.small.muted', `${done} von ${total}`)),
        h('button.flash-card.band', { 'aria-live': 'polite', onclick: () => { if (!flipped) { flipped = true; paint(); } } },
          h('.small', (all ? x.d.name + ', ' : '') + (p ? `Fach ${p.box} von 4` : 'neu')),
          h('.q' + (mono && rev ? '.mono' : '') + (front.length > 60 ? '.long' : ''), front),
          flipped ? h('.a' + (mono && !rev ? '.big' : ''), back) : h('.small', 'Erst im Kopf antworten, dann aufdecken')),
        h('.row.mt', { style: 'justify-content:center' }, flipped ? [h('button.btn.big', { onclick: () => rate(false) }, 'Nochmal'), h('button.btn.big.primary', { onclick: () => rate(true) }, 'Gewusst')] : h('button.btn.big', { onclick: () => { flipped = true; paint(); } }, 'Aufdecken')),
        FINE ? h('p.small.muted.center.mt', 'Tastatur: ', h('span.kbd', 'Leertaste'), ' aufdecken, ', h('span.kbd', '1'), ' nochmal, ', h('span.kbd', '2'), ' gewusst') : null));
    };
    this.key = e => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $('.modal-back') || !queue.length || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Enter' && e.target.closest('button, a')) return;
      if (!flipped && (e.code === 'Space' || e.key === 'Enter')) { flipped = true; paint(); }
      else if (flipped && (e.key === '1' || e.key === 'ArrowLeft')) rate(false);
      else if (flipped && (e.key === '2' || e.key === 'ArrowRight' || e.code === 'Space')) rate(true);
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', this.key);
    paint();
  },

  /* ---------- Stapel ansehen und bearbeiten ---------- */
  manage(root, q) {
    const S = App.S, d = Learn.deck(q.id);
    root.append(h('a.back', { href: '#/lernen' }, icon('left', 17), 'Lernen'));
    if (!d) return root.append(h('.empty', 'Diesen Stapel gibt es nicht mehr.'));
    root.append(App.pageHead(d.name, d.about, h('.row', d.cards.length ? h('a.btn.primary', { href: '#/lernen/karten?deck=' + d.id }, 'Üben') : null,
      d.custom ? h('button.btn.danger', { onclick: () => App.confirm('Stapel löschen?', `«${d.name}» mit ${d.cards.length} Karten.`, 'Löschen', () => { d.cards.forEach(c => delete S.cards.prog[c[2]]); S.cards.decks = S.cards.decks.filter(x => x !== d); App.save(); App.go('#/lernen'); }) }, 'Löschen') : null)));
    if (d.custom) {
      const a = h('input.input', { placeholder: 'Frage', 'aria-label': 'Vorderseite' }), b = h('input.input', { placeholder: 'Antwort', 'aria-label': 'Rückseite' });
      const add = () => { if (!a.value.trim() || !b.value.trim()) return; d.cards.push([a.value.trim(), b.value.trim(), 'k' + uid()]); App.save(); App.route(); setTimeout(() => { const f = $('#view input'); if (f) f.focus(); }, 30); };
      b.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
      const bulk = h('textarea.textarea', { rows: 5, 'aria-label': 'Mehrere Karten', placeholder: 'la casa ; das Haus\nel perro ; der Hund' });
      root.append(h('.card.col.mb', h('.grid2', a, b), h('.row', h('button.btn.primary', { onclick: add }, 'Karte hinzufügen')),
        h('details', h('summary', 'Mehrere auf einmal einfügen'), h('.col.mt', h('p.small.muted', 'Eine Karte pro Zeile, Frage und Antwort mit Semikolon getrennt.'), bulk, h('.row', h('button.btn', { onclick: () => {
          let n = 0; bulk.value.split('\n').forEach(l => { const k = l.indexOf(';'); if (k < 1) return; const x = l.slice(0, k).trim(), y = l.slice(k + 1).trim(); if (x && y) { d.cards.push([x, y, 'k' + uid() + n]); n++; } });
          if (n) { App.save(); App.toast(n === 1 ? 'Eine Karte hinzugefügt.' : n + ' Karten hinzugefügt.'); App.route(); } else App.toast('Keine Zeile im Format «Frage ; Antwort» gefunden.');
        } }, 'Einfügen'))))));
    }
    root.append(d.cards.length ? h('.list', d.cards.map((c, i) => {
      const p = Learn.prog(d, i);
      return h('div', { style: 'align-items:flex-start' }, h('b', { style: 'flex:0 0 34%' }, c[0]), h('span.grow' + (d.mono ? '.mono' : ''), { style: 'white-space:pre-line' }, c[1]), h('span.small.muted', { style: 'flex:none' }, p ? 'Fach ' + p.box : 'neu'),
        d.custom ? h('button.btn.small.ghost', { 'aria-label': 'Karte löschen', title: 'Karte löschen', onclick: () => {
          const old = S.cards.prog[c[2]]; delete S.cards.prog[c[2]]; d.cards.splice(i, 1); App.save(); const y = scrollY; App.route(); scrollTo(0, y);
          App.toast('Karte gelöscht.', '', { label: 'Rückgängig', fn: () => { d.cards.splice(i, 0, c); if (old) S.cards.prog[c[2]] = old; App.save(); App.route(); } });
        } }, icon('x', 16)) : null);
    })) : h('.empty', 'Noch keine Karten. Füge oben die erste hinzu.'));
  },

  /* ---------- Lernpfad ---------- */
  path(root, q) {
    const S = App.S, p = PATHS.find(x => x.id === q.id);
    root.append(h('a.back', { href: '#/lernen' }, icon('left', 17), 'Lernen'));
    if (!p) return root.append(h('.empty', 'Diesen Pfad gibt es nicht.'));
    const n = S.paths[p.id] || 0, end = n >= p.steps.length;
    root.append(App.pageHead(p.name, p.about, end ? h('button.btn', { onclick: () => { S.paths[p.id] = 0; App.save(); App.route(); } }, 'Von vorn beginnen') : null),
      h('.steps', p.steps.map(([t, x], i) => h('.step-item' + (i < n ? '.done' : i === n ? '.cur' : '.locked'), h('.n', i < n ? icon('check', 18) : i + 1),
        h('.col', { style: 'gap:8px;padding-top:4px' }, h('h3', t), i <= n ? h('p' + (i < n ? '.muted' : ''), x) : null,
          i === n ? h('.row.wrap', h('button.btn.primary', { onclick: () => { S.paths[p.id] = n + 1; App.save(); App.done('learn', `${p.name}: ${t}`); App.route(); } }, 'Gemacht'),
            h('a.btn', { href: '#/fokus?intent=' + encodeURIComponent(p.name + ': ' + t) }, 'Mit Timer üben')) : null)))),
      end ? h('p.muted.mt', 'Pfad abgeschlossen. Behalten wirst du es nur, wenn du es benutzt.') : null);
  },
};
