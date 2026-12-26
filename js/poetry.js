'use strict';
/* Poesie: Lesen, Auswendiglernen in sechs Stufen, Werkstatt für Formen, Handwerk */
const Poetry = {
  find(id) { return Today.allPoems().find(p => p.id === id); },
  /* Silben schätzen: Vokalgruppen zählen, Doppellaute als eine */
  syl(s) {
    let n = 0;
    for (const w of s.toLowerCase().replace(/qu/g, 'q').split(/[^a-zäöüß]+/)) {
      if (!w) continue;
      const m = w.replace(/aa|ee|oo|ie|ei|ai|au|eu|äu|ui/g, 'a').match(/[aeiouäöüy]/g);
      n += m ? m.length : 0;
    }
    return n;
  },
  /* Reimklang schätzen: ab dem letzten betonten Vokal */
  rhyme(line) {
    const w = (line.toLowerCase().match(/[a-zäöüß]+/g) || []).pop(); if (!w) return '';
    const s = w.replace(/ß/g, 'ss').replace(/äu/g, 'eu').replace(/ä/g, 'e').replace(/ai/g, 'ei').replace(/ie/g, 'i').replace(/y/g, 'i')
      .replace(/([aeiouöü])h/g, '$1').replace(/ck/g, 'k').replace(/tz/g, 'z').replace(/(.)\1/g, '$1').replace(/dt$/, 't').replace(/d$/, 't').replace(/b$/, 'p').replace(/g$/, 'k');
    const groups = [...s.matchAll(/[aeiouöü]+/g)]; if (!groups.length) return s;
    let g = groups[groups.length - 1];
    if (groups.length > 1 && /^e[nrlmst]{0,2}$/.test(s.slice(g.index))) g = groups[groups.length - 2];
    return s.slice(g.index);
  },
  norm: s => s.toLowerCase().replace(/[^a-zäöüß0-9\s]/g, '').replace(/\s+/g, ' ').trim(),
  stanzas: p => p.x.split(/\n\s*\n/).map(st => st.split('\n')),
  REV: [1, 3, 7, 21, 60],
  /* Zeilen einander zuordnen, damit eine vergessene Zeile nicht alle folgenden falsch macht */
  align(want, got) {
    const sim = (a, b) => { a = Poetry.norm(a); b = Poetry.norm(b); return a.length ? 1 - lev(a, b) / Math.max(a.length, b.length, 1) : 1; };
    const n = want.length, m = got.length, D = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0)), M = want.map(w => got.map(g => sim(w, g)));
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.max(D[i - 1][j], D[i][j - 1], D[i - 1][j - 1] + M[i - 1][j - 1]);
    const out = want.map(() => ({ sim: 0, got: '' })); let i = n, j = m;
    while (i && j) { if (D[i][j] === D[i - 1][j - 1] + M[i - 1][j - 1]) { out[i - 1] = { sim: M[i - 1][j - 1], got: got[j - 1] }; i--; j--; } else if (D[i][j] === D[i - 1][j]) i--; else j--; }
    return out;
  },
  LEVELS: ['Lesen', 'Lücken', 'Mehr Lücken', 'Anfangsbuchstaben', 'Zeilenanfänge', 'Aus dem Kopf'],
};

App.views.poesie = {
  key: null,
  render(root, parts, q) {
    const tab = parts[0] || '';
    root.append(App.pageHead('Poesie'), App.tabs('poesie', [['', 'Lesen'], ['auswendig', 'Auswendig'], ['werkstatt', 'Werkstatt'], ['handwerk', 'Stilmittel']], tab));
    if (tab === 'auswendig') return this.memo(root, q);
    if (tab === 'werkstatt') return this.workshop(root, q);
    if (tab === 'handwerk') return this.craft(root);
    this.read(root, q);
  },
  leave() { if (this.key) { document.removeEventListener('keydown', this.key); this.key = null; } },

  /* ---------- Lesen ---------- */
  read(root, q) {
    const S = App.S, p = Poetry.find(q.id) || Today.poem(), isToday = p === Today.poem();
    const text = h('.text'), lines = [];
    Poetry.stanzas(p).forEach(st => text.append(h('.stanza', st.map(l => { const el = h('span.ln', l || ' '); lines.push(el); return el; }))));
    let slow = false, shown = 0;
    const slowBtn = h('button.btn', { onclick: () => { slow = !slow; shown = 0; slowBtn.classList.toggle('on', slow); lines.forEach(l => l.classList.toggle('veil', slow)); hintEl.hidden = !slow; if (slow) next(); } }, 'Zeile für Zeile');
    const hintEl = h('p.muted', { hidden: true, style: 'margin-bottom:20px' }, 'Leertaste oder Antippen zeigt die nächste Zeile.');
    const next = () => {
      if (!slow || shown >= lines.length) return;
      lines[shown++].classList.remove('veil');
      if (shown === lines.length) { hintEl.textContent = 'Zu Ende gelesen.'; const d = App.day(); d.read = d.read || {}; if (!d.read[p.id]) { d.read[p.id] = 1; App.done('learn', 'Langsam gelesen: ' + p.t); } }
    };
    text.addEventListener('click', next);
    this.key = e => { if (e.code === 'Space' && slow && !/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName)) { e.preventDefault(); next(); } };
    document.addEventListener('keydown', this.key);
    const fav = S.poems.favs.includes(p.id);
    root.append(h('section.band', { style: 'margin-top:-28px' }, h('.poem', h('.label', isToday ? 'Gedicht des Tages' : 'Aus der Sammlung'), h('h2', { style: 'margin-top:6px' }, p.t), h('.by.muted', p.a + (p.y ? ', ' + p.y : '')), text, hintEl,
      p.ask ? h('.ask', p.ask) : null,
      h('.row.wrap', { style: 'margin-top:26px' }, slowBtn,
        h('a.btn', { href: '#/poesie/auswendig?id=' + p.id }, 'Auswendig lernen'),
        h('a.btn', { href: `#/schreiben?neu=notiz&titel=${encodeURIComponent('Zu: ' + p.t)}&frage=${encodeURIComponent(p.ask || 'Was löst dieses Gedicht in dir aus?')}` }, 'Gedanken aufschreiben'),
        h('button.btn' + (fav ? '.on' : ''), { 'aria-pressed': fav, onclick: () => { S.poems.favs = fav ? S.poems.favs.filter(x => x !== p.id) : S.poems.favs.concat(p.id); App.save(); const y = scrollY; App.route(); scrollTo(0, y); } }, icon('heart', 17), fav ? 'Gemerkt' : 'Merken'),
        p.custom ? h('button.btn.ghost', { onclick: () => App.confirm('Eigenen Text entfernen?', p.t, 'Entfernen', () => { S.poems.custom = S.poems.custom.filter(x => x.id !== p.id); delete S.poems.prog[p.id]; App.save(); App.go('#/poesie'); }) }, 'Entfernen') : null))));

    const all = Today.allPoems(), favs = all.filter(x => S.poems.favs.includes(x.id));
    const lib = arr => h('.lib', arr.map(x => h('a', { href: '#/poesie?id=' + x.id }, h('b', x.t), h('small', x.a))));
    root.append(App.sec('Sammlung', h('button.btn.small', { onclick: () => this.addOwn() }, icon('plus', 16), 'Eigenen Text hinzufügen')));
    if (favs.length) root.append(h('.label', { style: 'margin-bottom:6px' }, 'Gemerkt'), lib(favs), h('.label', { style: 'margin:28px 0 6px' }, 'Alle'));
    root.append(lib(all), h('p.small.muted.mt2', { style: 'max-width:70ch' }, 'Die Gedichte sind gemeinfrei, die Schreibweise ist behutsam modernisiert. Eigene Texte, etwa Liedzeilen, Reden oder Zitate, kannst du hinzufügen und genauso auswendig lernen.'));
  },
  addOwn() {
    const t = h('input.input', { placeholder: 'Titel' }), a = h('input.input', { placeholder: 'Von wem?' }), x = h('textarea.textarea', { placeholder: 'Text. Zwischen Strophen eine Leerzeile.', rows: 9 });
    App.modal({ title: 'Eigenen Text hinzufügen', wide: true, body: h('.col', t, a, x), actions: [{ label: 'Abbrechen' }, { label: 'Hinzufügen', primary: true, onClick: () => {
      if (!t.value.trim() || !x.value.trim()) { App.toast('Titel und Text fehlen noch.'); return false; }
      const p = { id: 'c' + uid(), t: t.value.trim(), a: a.value.trim() || 'Unbekannt', x: x.value.replace(/\r/g, '').trim(), custom: true };
      App.S.poems.custom.push(p); App.save(); App.go('#/poesie?id=' + p.id);
    } }] });
  },

  /* ---------- Auswendig ---------- */
  memo(root, q) {
    const S = App.S, prog = S.poems.prog, today = dayKey(), p = Poetry.find(q.id);
    if (!p) {
      const all = Today.allPoems().slice().sort((a, b) => {
        const pa = prog[a.id], pb = prog[b.id], ra = pa ? (pa.due && pa.due <= today ? 0 : pa.stage < 6 ? 1 : 3) : 2, rb = pb ? (pb.due && pb.due <= today ? 0 : pb.stage < 6 ? 1 : 3) : 2;
        return ra - rb;
      });
      root.append(h('p.muted.mb', { style: 'max-width:64ch' }, 'Sechs Stufen vom Lesen bis zum freien Aufsagen. Was sitzt, kommt in wachsenden Abständen zur Wiederholung zurück.'),
        h('.list', all.map(x => {
          const pr = prog[x.id], due = pr && pr.due && pr.due <= today;
          return h('a', { href: '#/poesie/auswendig?id=' + x.id }, h('.grow', h('b.serif', { style: 'font-size:18px' }, x.t), h('.small.muted', `${x.a}, ${x.x.split('\n').filter(Boolean).length} Zeilen`)),
            due ? h('span.badge.due', 'Wiederholen') : pr && pr.stage >= 6 ? h('span.badge.good', 'Sitzt') : null,
            h('.dots', { title: `Stufe ${pr ? pr.stage : 0} von 6` }, [1, 2, 3, 4, 5, 6].map(n => h('i' + (pr && pr.stage >= n ? '.on' : '')))));
        })));
      return;
    }
    const pr = prog[p.id] || { stage: 0, rev: 0, due: '', last: '' };
    const due = pr.stage >= 6 && pr.due && pr.due <= today;
    let level = q.stufe ? clamp(+q.stufe, 1, 6) : Math.min(pr.stage + 1, 6), seed = dayIndex() + (+q.mix || 0);
    const stanzas = Poetry.stanzas(p);
    const stage = h('div');
    const levelUp = n => {
      prog[p.id] = pr; pr.stage = Math.max(pr.stage, n); pr.last = today; App.save();
      App.done('learn', `Auswendig: ${p.t} (Stufe ${n})`);
      App.go(`#/poesie/auswendig?id=${p.id}&stufe=${Math.min(n + 1, 6)}`);
    };
    const paint = () => {
      stage.innerHTML = '';
      const text = h('.text'), r = rng(seed * 97 + level * 13 + p.x.length), gaps = [];
      const gap = (word, first) => { const g = h('button.gap' + (first ? '.first' : ''), { 'aria-label': 'Lücke aufdecken', onclick: () => { g.textContent = word; g.classList.add('shown'); g.removeAttribute('aria-label'); } }, first ? word[0] + ' '.repeat(Math.min(word.length - 1, 12)) : ' '.repeat(clamp(word.length, 2, 14))); gaps.push(g); return g; };
      if (level === 6) {
        const ta = h('textarea.textarea.serif', { rows: Math.min(22, p.x.split('\n').length + 2), placeholder: 'Schreib das Gedicht aus dem Kopf, Zeile für Zeile.', style: 'font-size:18px;line-height:1.7', spellcheck: false });
        const out = h('div');
        stage.append(h('p.muted.mb', 'Kein Blick auf den Text. Wenn es hakt: Augen zu und den Anfang der Zeile innerlich sprechen.'), ta,
          h('.row.mt', h('button.btn.primary', { onclick: () => {
            const want = p.x.split('\n').filter(l => l.trim()), got = ta.value.split('\n').filter(l => l.trim());
            const res = Poetry.align(want, got), score = Math.round(res.reduce((a, x) => a + x.sim, 0) / want.length * 100); out.innerHTML = ''; out.className = 'diff';
            out.append(h('h2', { style: 'margin:26px 0 12px' }, score >= 90 ? `${score} Prozent. Das sitzt.` : `${score} Prozent. Die markierten Zeilen noch einmal ansehen.`));
            want.forEach((l, i) => { const r = res[i], ok = r.sim >= 0.85; out.append(h('div', h('span.' + (ok ? 'ok' : 'no'), ok ? '✓ ' : '✗ '), l, !ok && r.got ? h('span.small.muted', '  Du: ' + r.got) : null)); });
            if (score >= 90) {
              prog[p.id] = pr; pr.stage = 6; pr.rev = Math.min(pr.rev + 1, Poetry.REV.length); pr.due = addDays(today, Poetry.REV[pr.rev - 1]); pr.last = today; App.save();
              App.chime('end'); App.done('learn', 'Auswendig gekonnt: ' + p.t);
              out.append(h('p.muted.mt', `Nächste Wiederholung am ${fmtDate(pr.due)}. Sag es heute Abend noch einmal laut auf.`));
            }
          } }, 'Prüfen'), h('a.btn.ghost', { href: `#/poesie/auswendig?id=${p.id}&stufe=5` }, 'Noch einmal Stufe 5')), out);
        return;
      }
      stanzas.forEach(st => text.append(h('.stanza', st.map(line => {
        const el = h('span.ln'), toks = line.split(' ');
        if (level === 5) { el.append(toks[0] + ' '); if (toks.length > 1) el.append(gap(toks.slice(1).join(' '), false)); return el; }
        toks.forEach((tok, i) => {
          const m = /^([^A-Za-zÄÖÜäöüß]*)([A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß'’\-]*)(.*)$/.exec(tok);
          const hide = m && (level === 4 || (level === 2 && r() < 0.3) || (level === 3 && r() < 0.6));
          if (hide && (level === 4 ? m[2].length > 1 : true)) el.append(m[1], gap(m[2], level === 4), m[3]); else el.append(tok);
          if (i < toks.length - 1) el.append(' ');
        });
        return el;
      }))));
      const tips = ['Lies es zweimal laut. Achte auf Rhythmus und Bilder, nicht auf einzelne Wörter.', 'Sprich die Zeilen laut und fülle die Lücken im Kopf. Klick auf eine Lücke deckt sie auf.', 'Mehr Lücken. Decke nur auf, wenn du wirklich festhängst.', 'Nur noch die Anfangsbuchstaben. Sprich das Gedicht laut durch.', 'Nur das erste Wort jeder Zeile. Der Rest kommt von dir.'];
      stage.append(h('p.muted.mb', tips[level - 1]), h('.poem', { style: 'margin:0' }, text),
        h('.row.wrap.mt2',
          level === 1 ? h('button.btn.primary', { onclick: () => levelUp(1) }, 'Zweimal laut gelesen') : [
            h('button.btn.primary', { onclick: () => levelUp(level) }, 'Ging gut, nächste Stufe'),
            h('button.btn', { onclick: () => { seed++; paint(); } }, icon('swap', 15), level < 4 ? 'Andere Lücken' : 'Noch einmal'),
            h('button.btn.ghost', { onclick: () => gaps.forEach(g => g.click()) }, icon('eye', 15), 'Alles aufdecken')]));
    };
    root.append(h('a.back', { href: '#/poesie/auswendig' }, icon('left', 17), 'Alle Gedichte'),
      h('.row.between.wrap', h('div', h('h2', p.t), h('.muted', p.a)), due ? h('span.badge.due', 'Wiederholung fällig') : null),
      h('.row.wrap', { style: 'margin:16px 0 22px' }, Poetry.LEVELS.map((n, i) => h('a.chip' + (i + 1 === level ? '.on' : ''), { href: `#/poesie/auswendig?id=${p.id}&stufe=${i + 1}` }, n, pr.stage > i ? icon('check', 15) : null))),
      stage);
    paint();
  },

  /* ---------- Werkstatt ---------- */
  workshop(root, q) {
    const form = FORMS.find(f => f.id === q.form) || FORMS[0];
    const cons = PROMPTS.gedicht; let ci = (dayIndex() + (+q.c || 0)) % cons.length;
    const acro = h('input.input', { value: (App.S.settings.name || 'Funke').toUpperCase().replace(/[^A-ZÄÖÜ]/g, '').slice(0, 12) || 'FUNKE', style: 'width:200px;text-transform:uppercase;letter-spacing:.2em', oninput: () => check() });
    const ta = h('textarea', { wrap: 'off', spellcheck: false, placeholder: 'Schreib hier …', 'aria-label': form.name });
    const side = h('.linecheck'), verdict = h('p.small');
    let valid = false;
    const check = () => {
      const lines = ta.value.split('\n'); side.innerHTML = ''; valid = false;
      const filled = lines.filter(l => l.trim());
      const row = (ok, txt) => side.append(h('div.' + (ok ? 'ok' : 'no'), ok ? '✓' : '·', ' ', txt));
      let allOk = filled.length > 0;
      if (form.syl) { lines.forEach((l, i) => { const n = Poetry.syl(l), want = form.syl[i]; if (!l.trim() && i >= form.lines) return side.append(h('div')); const ok = n === want; if (!ok) allOk = false; row(ok, want ? `${n} von ${want} Silben` : `Zeile zu viel`); }); allOk = allOk && filled.length === form.lines; }
      else if (form.wc) { lines.forEach((l, i) => { const n = countWords(l), want = form.wc[i]; if (!l.trim() && i >= form.lines) return side.append(h('div')); const ok = n === want; if (!ok) allOk = false; row(ok, want ? `${n} von ${want} ${want === 1 ? 'Wort' : 'Wörter'}` : `Zeile zu viel`); }); allOk = allOk && filled.length === form.lines; }
      else if (form.acro) { const word = acro.value.toUpperCase().replace(/[^A-ZÄÖÜ]/g, ''); lines.forEach((l, i) => { const want = word[i]; if (!l.trim() && !want) return side.append(h('div')); const ok = !!want && l.trim().toUpperCase().startsWith(want); if (!ok) allOk = false; row(ok, want ? `beginnt mit ${want}` : 'Zeile zu viel'); }); allOk = allOk && filled.length === word.length && word.length > 1; }
      else if (form.rhyme) {
        const keys = lines.map(l => Poetry.rhyme(l)), letters = {}; let nl = 0;
        const lab = keys.map(k => (k ? (letters[k] || (letters[k] = 'abcdefgh'[nl++] || '?')) : ''));
        lines.forEach((l, i) => { if (!l.trim()) return side.append(h('div')); const pair = lab.filter(x => x === lab[i]).length > 1; row(pair, `Reim ${lab[i]}, etwa ${Poetry.syl(l)} Silben`); });
        const scheme = lab.filter(Boolean).join(''); allOk = filled.length === 4 && ['abab', 'aabb', 'abba'].includes(scheme);
      } else {
        lines.forEach((l, i) => { if (!l.trim()) return side.append(h('div')); row(true, `etwa ${Poetry.syl(l)} Silben`); });
        allOk = form.lines ? filled.length === form.lines : filled.length >= 4;
        if (form.free && /ohne den Buchstaben E/.test(cons[ci]) && /e/i.test(ta.value)) allOk = false;
      }
      valid = allOk;
      verdict.textContent = allOk ? 'Die Form stimmt. Lies es einmal laut, dann speichern.' : form.lines ? `${filled.length} von ${form.lines} Zeilen.` : `${filled.length} Zeilen.`;
      verdict.style.color = allOk ? 'var(--good)' : 'var(--muted)';
    };
    ta.addEventListener('input', check);
    root.append(h('.row.wrap.mb', FORMS.map(f => h('a.chip' + (f === form ? '.on' : ''), { href: '#/poesie/werkstatt?form=' + f.id }, f.name))),
      h('.card.mb', h('h2', form.name), h('p', { style: 'margin-top:6px' }, form.about),
        form.ex ? h('p.serif', { style: 'white-space:pre-line;margin-top:12px;font-style:italic;font-size:16px;line-height:1.6' }, form.ex) : null,
        form.acro ? h('.row.mt', h('span.small.muted', 'Dein Wort:'), acro) : null,
        form.free ? h('.row.wrap', { style: 'margin-top:12px' }, h('b', cons[ci]), h('a.btn.small', { href: `#/poesie/werkstatt?form=frei&c=${(+q.c || 0) + 1}` }, 'Andere Einschränkung')) : null),
      h('.workshop', ta, h('div', side)),
      h('.row.wrap.mt', h('button.btn.primary', { onclick: () => {
        const txt = ta.value.trim(); if (countWords(txt) < 3) return App.toast('Da fehlt noch etwas.');
        const t = Write.create('gedicht', { title: form.name, body: txt, noPrompt: true });
        App.done('create', form.name + (valid ? '' : ' (freie Fassung)')); App.go('#/schreiben?id=' + t.id);
      } }, 'Speichern'), verdict),
      h('p.small.muted.mt', 'Silben und Reime sind geschätzt. Im Zweifel hat dein Ohr recht.'));
    check();
  },

  /* ---------- Handwerk ---------- */
  craft(root) {
    const deck = DECKS.find(d => d.id === 'stilmittel');
    root.append(h('.row.between.wrap.mb', h('p.muted', { style: 'max-width:60ch' }, 'Such beim Lesen eines Gedichts nach zweien davon und benutze eins im nächsten eigenen Text.'),
      h('a.btn', { href: '#/lernen/karten?deck=stilmittel' }, 'Als Karteikarten üben')),
      h('div', deck.cards.map(([n, t]) => { const [def, ex] = t.split('\n'); return h('.answer', h('h3', n), h('div', def, ex ? h('p.muted', { style: 'font-style:italic' }, '«' + ex.replace(/^Beispiel:\s*/, '') + '»') : null)); })));
  },
};
