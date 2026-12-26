'use strict';
/* Heute: fünf Hölzchen, ein Vorschlag passend zur Zeit, dazu Gedicht, Frage und Wort des Tages */
const LIFE_MIN = [10, 15, 10, 45, 5, 5, 3, 15, 5, 45, 10, 15, 15, 30, 5, 15, 15, 30, 60, 5, 10];
const TIMES = [5, 15, 30, 60];
const Today = {
  sel: '', selDay: '', time: 0,
  poem() { return POEMS[dayIndex() % POEMS.length]; },
  question(k = dayKey()) { return QUESTIONS[dayIndex(k) % QUESTIONS.length]; },
  allPoems() { return POEMS.concat(App.S.poems.custom); },
  memoPoem() {
    const prog = App.S.poems.prog, all = Today.allPoems(), k = dayKey();
    return all.find(p => prog[p.id] && prog[p.id].due && prog[p.id].due <= k)
      || all.find(p => prog[p.id] && prog[p.id].stage > 0 && prog[p.id].stage < 6)
      || POEMS.filter(p => !prog[p.id])[0] || POEMS[(dayIndex() * 5 + 2) % POEMS.length];
  },
  /* alle Vorschläge eines Bereichs; t = verfügbare Minuten */
  pool(cat, t) {
    const S = App.S, di = dayIndex();
    if (cat === 'focus') {
      const m = Math.min(LADDER[S.focus.level], Math.max(5, t));
      const a = [{ title: `${m} Minuten am Stück`, desc: m === LADDER[S.focus.level] ? 'Deine Stufe. Ein Vorhaben, ein Timer, nichts sonst.' : 'Ein Vorhaben, ein Timer, nichts sonst.', go: '#/fokus?min=' + m, min: m }];
      RECIPES.forEach(r => { if (recipeMin(r) <= t) a.push({ title: 'Lange Sitzung: ' + r.name, desc: r.about, start: () => Focus.startRecipe(r), min: recipeMin(r) }); });
      return a;
    }
    if (cat === 'think') return [
      { title: 'Sudoku des Tages', desc: 'Ein Rätsel mit genau einer Lösung. Kein Raten.', go: '#/denken/sudoku?daily=1', min: 15 },
      { title: 'Eine Partie Schach', desc: 'Langsam spielen. Vor jedem Zug: Was droht? Was hängt?', go: '#/denken/schach', min: 20 },
      { title: 'Minenfeld', desc: 'Erst folgern, dann klicken.', go: '#/denken/minen', min: 8 },
      { title: 'Kopfrechnen', desc: 'Zwei Minuten, so viele Aufgaben wie möglich.', go: '#/denken/rechnen', min: 3 },
      { title: 'Merkspanne', desc: 'Zahlenfolgen merken und wiedergeben.', go: '#/denken/spanne', min: 5 },
    ];
    if (cat === 'create') {
      const pi = di % PROMPTS.frei.length, ei = di % EXPERIMENTS.length, si = di % PROMPTS.geschichte.length, ti = di % PROMPTS.tagebuch.length, form = FORMS[di % 4];
      return [
        { title: 'Freies Schreiben', desc: PROMPTS.frei[pi], go: `#/schreiben?neu=frei&impuls=${pi}`, min: 10 },
        { title: `Ein ${form.name} schreiben`, desc: form.about, go: `#/poesie/werkstatt?form=${form.id}`, min: 10 },
        { title: 'Drei Sätze', desc: PROMPTS.frei[(pi + 7) % PROMPTS.frei.length] + ' Drei Sätze genügen.', go: `#/schreiben?neu=frei&impuls=${(pi + 7) % PROMPTS.frei.length}`, min: 4 },
        { title: 'Gedankenexperiment: ' + EXPERIMENTS[ei][0], desc: EXPERIMENTS[ei][1], go: `#/schreiben?neu=essay&impuls=${ei}`, min: 20 },
        { title: 'Eine kleine Geschichte', desc: PROMPTS.geschichte[si] + ' Erzähl es in etwa 150 Wörtern.', go: `#/schreiben?neu=geschichte&impuls=${si}`, min: 25 },
        { title: 'Tagebuch', desc: PROMPTS.tagebuch[ti], go: `#/schreiben?neu=tagebuch&impuls=${ti}`, min: 8 },
      ];
    }
    if (cat === 'learn') {
      const decks = [0, 1, 2].map(i => DECKS[(di + i) % DECKS.length]), poem = Today.memoPoem(), path = PATHS.find(p => (S.paths[p.id] || 0) < p.steps.length), due = Learn.dueAll();
      const a = [];
      if (due) a.push({ title: due === 1 ? 'Eine Karte ist fällig' : `${due} Karten sind fällig`, desc: 'Quer durch deine Stapel. Kurz wiederholt bleibt es hängen.', go: '#/lernen/karten?deck=alle', min: 5 });
      a.push(...decks.map(d => ({ title: 'Karteikarten: ' + d.name, desc: d.about, go: '#/lernen/karten?deck=' + d.id, min: 5 })),
        { title: 'Auswendig: ' + poem.t, desc: `${poem.a}. Zeile für Zeile, bis es sitzt.`, go: '#/poesie/auswendig?id=' + poem.id, min: 12 });
      if (path) a.push({ title: path.name, desc: `Schritt ${(S.paths[path.id] || 0) + 1}: ${path.steps[S.paths[path.id] || 0][0]}`, go: '#/lernen/pfad?id=' + path.id, min: 10 });
      if (S.music.on && App.server) a.push({ title: 'Titel-Quiz', desc: 'Musik an, Titel verdeckt. Erkennst du, was läuft?', go: '#/musik', min: 15 });
      S.skills.forEach(sk => a.push({ title: sk.name + ' üben', desc: 'Dein eigenes Vorhaben. Bewusst üben, nicht nur wiederholen.', go: `#/fokus?skill=${sk.id}&min=${Math.min(t, 30)}`, min: 20 }));
      return a;
    }
    return LIFE.map((x, i) => ({ title: 'Weg vom Bildschirm', desc: x, manual: true, min: LIFE_MIN[i] || 10 }));
  },
  pick(cat, t) {
    const all = Today.pool(cat, t), fit = all.filter(x => x.min <= t && x.min >= t * 0.3), under = all.filter(x => x.min <= t);
    const p = fit.length ? fit : under.length ? under : [all.slice().sort((a, b) => a.min - b.min)[0]];
    const sw = (App.S.swaps[dayKey()] || {})[cat] || 0;
    return { it: p[(dayIndex() + sw) % p.length], more: p.length > 1 };
  },
  swap(cat) { const k = dayKey(), cur = App.S.swaps[k] || {}; cur[cat] = (cur[cat] || 0) + 1; App.S.swaps = { [k]: cur }; App.save(); },
  /* das nächste offene Hölzchen, jeden Tag mit einem anderen Bereich beginnend */
  nextCat() { const c = Object.keys(CATS), o = dayIndex() % c.length, d = App.day(); const order = c.slice(o).concat(c.slice(0, o)); return order.find(x => !d.done[x]) || order[0]; },
};

App.views.heute = {
  render(root) {
    const S = App.S, k = dayKey(), d = App.day(k), gap = App.gap(), hour = new Date().getHours();
    const greet = hour < 5 ? 'Noch wach' : hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Guten Tag' : 'Guten Abend';
    if (Today.selDay !== k) { Today.selDay = k; Today.sel = ''; Today.time = gap == null || gap >= 4 ? 5 : S.settings.time; }
    if (!Today.sel || d.done[Today.sel]) Today.sel = Today.nextCat();

    const status = h('p'), times = h('.row.wrap.times'), box = h('.box'), offer = h('.offer', { 'aria-live': 'polite' });
    const paint = () => {
      const n = App.doneCount(k), st = App.streak(), t = Today.time;
      status.textContent = (n === 0 ? (gap == null ? 'Fünf Hölzchen liegen bereit. Nimm das kleinste, das heute geht.' : gap >= 4 ? `Schön, dass du wieder da bist. ${gap} Tage Pause sind kein Problem: Ein Hölzchen genügt.` : 'Heute brennt noch keins. Eins genügt.')
        : n < 3 ? `${n === 1 ? 'Eins brennt' : 'Zwei brennen'}, der Tag zählt. Drei sind das Tagesziel.` : n < 5 ? 'Tagesziel erreicht. Alles Weitere ist Zugabe.' : 'Alle fünf brennen. Mehr braucht dieser Tag nicht.')
        + (st.n > 1 ? ` Du bist ${st.n} Tage in Folge dabei.` : '');
      times.innerHTML = '';
      TIMES.forEach(m => times.append(h('button.chip' + (m === t ? '.on' : ''), { 'aria-pressed': m === t, onclick: () => { Today.time = S.settings.time = m; App.save(); paint(); } }, m === 60 ? '1 Std.' : m + ' min')));
      box.innerHTML = '';
      Object.keys(CATS).forEach(c => box.append(h('button' + (c === Today.sel ? '.on' : ''), { data: { c }, 'aria-pressed': c === Today.sel, 'aria-label': `${CATS[c].name}${d.done[c] ? ', heute erledigt' : ''}`, onclick: () => { Today.sel = c; paint(); const b = $(`[data-c=${c}]`, box); if (b) b.focus({ preventScroll: true }); } }, match(HEADS[c], !!d.done[c]), h('span', CATS[c].name))));
      const c = Today.sel, { it, more } = Today.pick(c, t), done = !!d.done[c];
      offer.innerHTML = '';
      offer.append(h('.why', `${CATS[c].name}, etwa ${it.min} Minuten${done ? '. Heute schon erledigt.' : ''}`), h('h2', it.manual ? it.desc : it.title), it.manual ? h('p.muted', 'Leg das Gerät weg und komm danach wieder.') : h('p', it.desc),
        h('.row.wrap', { style: 'margin-top:6px' },
          it.manual ? h('button.btn.primary.big', { onclick: () => { App.done('life', it.desc); Today.swap('life'); Today.sel = Today.nextCat(); paint(); } }, 'Habe ich gemacht')
            : it.start ? h('button.btn.primary.big', { onclick: it.start }, 'Anfangen') : h('a.btn.primary.big', { href: it.go }, 'Anfangen'),
          more ? h('button.btn.big', { onclick: () => { Today.swap(c); paint(); } }, 'Anderer Vorschlag') : null),
        S.focusNow ? null : h('.strike', 'Selbst das ist zu viel?', h('button.text-btn', { onclick: Focus.quick }, 'Nur zwei Minuten anfangen')));
    };
    paint();
    root.append(h('section.band', h('.today-top', h('div', h('.label', new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })), h('h1', greet + (S.settings.name ? ', ' + S.settings.name : '') + '.'), status),
      h('div', h('.label', { style: 'margin-bottom:8px' }, 'Wie viel Zeit hast du?'), times)), h('.today', box, offer)));

    /* Gedicht und Frage */
    const poem = Today.poem(), all = poem.x.split('\n').filter(Boolean), lines = poem.x.trim().split(/\n\s*\n/)[0].split('\n').slice(0, 6);
    const words = n => `${n} ${n === 1 ? 'Wort' : 'Wörter'}`, wc = h('span.small.muted');
    const paintWc = () => { const n = countWords(ta.value); wc.textContent = n >= 25 || d.reflected ? `${words(n)}. Zählt als Schaffen.` : `${words(n)}, ab 25 zählt es als Schaffen.`; };
    const ta = h('textarea.textarea', { placeholder: 'Ein paar Sätze, nur für dich.', rows: 6, value: S.reflect[k] || '', 'aria-label': 'Deine Antwort', oninput: () => {
      if (ta.value.trim()) S.reflect[k] = ta.value; else delete S.reflect[k];
      if (countWords(ta.value) >= 25 && !d.reflected) { d.reflected = true; App.done('create', 'Frage des Tages'); paint(); } else App.save();
      paintWc();
    } });
    paintWc();
    root.append(h('.split', { style: 'margin-top:52px' },
      h('.col', h('h2', poem.t), h('.muted', poem.a), h('.poem-teaser', lines.map(l => h('span', l)), all.length > lines.length ? h('span', '…') : null), h('.row.wrap', { style: 'margin-top:6px' }, h('a.btn', { href: '#/poesie?id=' + poem.id }, 'Ganz lesen'), h('a.btn.ghost', { href: '#/poesie/auswendig?id=' + poem.id }, 'Auswendig lernen'))),
      h('.col', h('h2', Today.question(k)), ta, h('.row.between.wrap', wc, Object.keys(S.reflect).some(x => x !== k) ? h('a.small', { href: '#/schreiben/antworten' }, 'Frühere Antworten') : null))));

    /* Wort und Woche */
    const w = WORDS[dayIndex() % WORDS.length], week = h('.week');
    for (let i = 6; i >= 0; i--) {
      const dk = addDays(k, -i), on = App.counts(dk), c = App.doneCount(dk);
      week.append(h('div' + (on ? '' : '.off') + (i ? '' : '.today-d'), { title: on ? `${c} von 5 Bereichen` : 'Pause' }, match('var(--line2)', on), keyDate(dk).toLocaleDateString('de-DE', { weekday: 'short' })));
    }
    root.append(h('.split', { style: 'margin-top:56px;padding-top:40px;border-top:1px solid var(--line)' },
      h('.col', h('.label', 'Wort des Tages'), h('h2', { style: 'font-size:34px' }, w[0]), h('p', w[1]), h('p.muted', 'Benutze es heute einmal, im Gespräch oder in einem Text.')),
      h('.col', h('.label', 'Deine letzten sieben Tage'), week, h('p.small.muted', 'Ein Pausentag pro Woche unterbricht deine Serie nicht.'), LOCAL ? null : Install.row())));
  },
};
