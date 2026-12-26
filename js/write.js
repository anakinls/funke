'use strict';
/* Schreiben: das Blatt liegt sofort bereit. Gespeichert wird ab dem ersten Zeichen, leere Texte entstehen nicht. */
const KINDS = {
  frei: { name: 'Freies Schreiben', prompts: () => PROMPTS.frei },
  tagebuch: { name: 'Tagebuch', prompts: () => PROMPTS.tagebuch },
  gedicht: { name: 'Gedicht', prompts: () => PROMPTS.gedicht },
  geschichte: { name: 'Geschichte', prompts: () => PROMPTS.geschichte },
  essay: { name: 'Gedankenexperiment', prompts: () => EXPERIMENTS.map(e => e[1]) },
  notiz: { name: 'Notiz', prompts: () => [] },
};
const kindName = k => (KINDS[k] ? KINDS[k].name : 'Text');
const Write = {
  blank(kind, o = {}) {
    const K = KINDS[kind] ? kind : 'frei', ps = KINDS[K].prompts(), now = Date.now();
    let title = o.title || '', prompt = o.prompt || '';
    if (!prompt && ps.length) {
      const i = o.impuls != null && o.impuls !== '' && !isNaN(+o.impuls) ? (+o.impuls) % ps.length : dayIndex() % ps.length;
      prompt = ps[i]; if (K === 'essay' && !title) title = EXPERIMENTS[i][0];
    }
    if (K === 'tagebuch' && !title) title = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
    return { id: uid(), kind: K, title, body: o.body || '', prompt, created: now, updated: now };
  },
  /* fertiger Text aus einer anderen Ansicht, etwa der Werkstatt */
  create(kind, o) { const t = Write.blank(kind, o); if (o.noPrompt) t.prompt = ''; App.S.texts.unshift(t); App.save(); return t; },
};

App.views.schreiben = {
  iv: 0,
  render(root, parts, q) {
    const tab = parts[0] || '';
    const tabs = App.tabs('schreiben', [['', 'Blatt'], ['texte', `Deine Texte (${App.S.texts.length})`], ['antworten', 'Fragen des Tages']], tab);
    if (tab === 'texte') { root.append(App.pageHead('Schreiben'), tabs); return this.texts(root); }
    if (tab === 'antworten') { root.append(App.pageHead('Schreiben'), tabs); return this.answers(root); }
    tabs.classList.add('zen-hide'); root.append(tabs);
    this.sheet(root, q);
  },

  texts(root) {
    const S = App.S, list = h('.list'), total = S.texts.reduce((a, t) => a + countWords(t.body), 0);
    const search = h('input.input', { type: 'search', placeholder: 'In allen Texten suchen', 'aria-label': 'Suchen', style: 'max-width:380px', oninput: () => paint() });
    const paint = () => {
      list.innerHTML = ''; const f = search.value.trim().toLowerCase();
      const items = S.texts.filter(t => !f || (t.title + ' ' + t.body).toLowerCase().includes(f)).sort((a, b) => b.updated - a.updated);
      items.forEach(t => { const first = t.body.trim().split('\n').slice(0, 2).join(' / '); list.append(h('a', { href: '#/schreiben?id=' + t.id }, h('.grow', h('b', t.title || first.slice(0, 50) || 'Ohne Titel'), h('.small.muted', first.length > 110 ? first.slice(0, 108) + '…' : first || 'Noch leer')), h('.small.muted', { style: 'text-align:right;flex:none' }, kindName(t.kind), h('br'), fmtDate(dayKey(new Date(t.updated)))))); });
      if (!items.length) list.append(h('.muted', f ? 'Nichts gefunden.' : 'Noch keine Texte.'));
    };
    paint();
    root.append(S.texts.length ? h('.row.between.wrap.mb', search, h('.row', h('span.muted', `${total.toLocaleString('de-DE')} Wörter`), h('button.btn.small', { onclick: () => download(`funke-texte-${dayKey()}.md`, S.texts.map(t => `# ${t.title || 'Ohne Titel'}\n_${kindName(t.kind)}, ${fmtDate(dayKey(new Date(t.created)))}_\n\n${t.body}\n`).join('\n---\n\n'), 'text/markdown') }, icon('down', 16), 'Alle sichern'))) : null, list);
  },
  answers(root) {
    const R = App.S.reflect, ks = Object.keys(R).filter(k => R[k].trim()).sort().reverse();
    root.append(ks.length ? h('div', ks.map(k => h('.answer', h('.muted', keyDate(k).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })), h('div', h('h3', Today.question(k)), h('p', R[k])))))
      : h('.empty', 'Hier sammeln sich deine Antworten auf die Frage des Tages. ', h('a', { href: '#/heute' }, 'Zur Frage von heute')));
  },

  sheet(root, q) {
    const S = App.S, saved = S.texts.find(t => t.id === q.id), cur = saved || Write.blank(q.neu, { ...q, title: q.titel, prompt: q.frage });
    let isNew = !saved, lastKey = Date.now(), flow = null, pick = false;
    const d = App.day(), base = countWords(cur.body);
    const keep = () => {
      cur.updated = Date.now();
      if (isNew) { isNew = false; S.texts.unshift(cur); history.replaceState(null, '', '#/schreiben?id=' + cur.id); acts.hidden = false; }
      App.save();
    };
    const title = h('input.title', { placeholder: 'Titel, wenn du magst', value: cur.title, 'aria-label': 'Titel', oninput: () => { cur.title = title.value; keep(); }, onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); body.focus(); } } });
    const body = h('textarea.body', { placeholder: 'Schreib los. Niemand liest mit.', spellcheck: true, value: cur.body, 'aria-label': 'Text' });
    const count = h('span'), goalBar = h('i'), flowEl = h('span.flowmsg'), flowBtns = h('span.row.wrap'), promptBox = h('div'), kinds = h('.row.wrap.zen-hide.kinds');
    const grow = () => { const y = window.scrollY; body.style.height = 'auto'; body.style.height = body.scrollHeight + 4 + 'px'; window.scrollTo(0, y); };
    const paintMeta = () => {
      const w = countWords(body.value), goal = cur.kind === 'gedicht' ? 0 : S.settings.wordGoal;
      count.innerHTML = ''; count.append(w === 1 ? '1 Wort' : w + ' Wörter', goal ? h('span.goal', ` von ${goal}`) : null); goalBar.style.width = goal ? clamp(w / goal * 100, 0, 100) + '%' : 0; goalBar.parentNode.hidden = !goal;
    };
    const paintKinds = () => { kinds.innerHTML = ''; Object.keys(KINDS).forEach(k => kinds.append(h('button.chip' + (k === cur.kind ? '.on' : ''), { 'aria-pressed': k === cur.kind, onclick: () => {
      if (isNew) { const n = Write.blank(k); cur.kind = k; cur.title = title.value = n.title; cur.prompt = n.prompt; } else { cur.kind = k; keep(); }
      paintKinds(); paintPrompt(); paintMeta();
    } }, KINDS[k].name))); };
    const paintPrompt = () => {
      promptBox.innerHTML = ''; if (!cur.prompt) return;
      const ps = KINDS[cur.kind] ? KINDS[cur.kind].prompts() : [];
      promptBox.append(h('p.prompt', cur.prompt), h('.prompt-acts.zen-hide',
        ps.length > 1 ? h('button.text-btn', { onclick: () => { const i = (ps.indexOf(cur.prompt) + 1 + Math.floor(Math.random() * (ps.length - 1))) % ps.length; if (cur.kind === 'essay' && (isNew || !cur.title)) cur.title = title.value = EXPERIMENTS[i][0]; cur.prompt = ps[i]; if (!isNew) App.save(); paintPrompt(); } }, 'Anderer Impuls') : null,
        h('button.text-btn', { onclick: () => { cur.prompt = ''; if (!isNew) App.save(); paintPrompt(); } }, 'Ohne Impuls')));
    };
    const stopFlow = () => { flow = null; document.body.classList.remove('idle-warn'); flowEl.textContent = ''; paintFlow(); };
    const paintFlow = () => {
      flowBtns.innerHTML = '';
      if (flow) flowBtns.append(h('button.btn.small', { onclick: stopFlow }, 'Abbrechen'));
      else if (!pick) flowBtns.append(h('button.btn.small', { title: 'Schreiben, ohne anzuhalten. Nach sechs Sekunden Pause verblasst der Text.', onclick: () => { pick = true; paintFlow(); } }, 'Ohne Pause'));
      else flowBtns.append([5, 10, 15].map(m => h('button.btn.small', { onclick: () => { flow = { end: Date.now() + m * 6e4, w0: countWords(body.value), min: m }; lastKey = Date.now(); pick = false; body.focus(); paintFlow(); } }, m + ' min')));
    };
    const reward = label => { d.wrote = d.wrote || {}; if (!d.wrote[cur.id]) { d.wrote[cur.id] = 1; App.done('create', label); } };
    body.addEventListener('input', () => {
      cur.body = body.value; lastKey = Date.now(); keep(); grow(); paintMeta();
      if (countWords(body.value) - base >= (cur.kind === 'gedicht' ? 12 : 40)) reward(kindName(cur.kind) + (cur.title ? ': ' + cur.title : ''));
    });
    this.iv = setInterval(() => {
      if (!flow) return;
      const left = flow.end - Date.now();
      if (left <= 0) {
        const w = Math.max(0, countWords(body.value) - flow.w0), m = flow.min; stopFlow();
        App.chime('end'); App.toast(`${m} Minuten durchgeschrieben: ${w} Wörter.`); if (w >= 30) reward('Ohne Pause geschrieben');
        return;
      }
      const idle = Date.now() - lastKey > 6000;
      document.body.classList.toggle('idle-warn', idle);
      flowEl.textContent = fmtTime(left / 1000) + (idle ? ' Weiterschreiben, egal was.' : '');
    }, 400);

    const acts = h('.row.zen-hide', { hidden: isNew },
      h('button.btn.small', { title: 'Als Textdatei sichern', 'aria-label': 'Als Textdatei sichern', onclick: () => download((cur.title || 'text').replace(/[\\/:*?"<>|]/g, '-') + '.txt', (cur.title ? cur.title + '\n\n' : '') + cur.body) }, icon('down', 16)),
      h('button.btn.small.danger', { title: 'Löschen', 'aria-label': 'Text löschen', onclick: () => {
        const i = S.texts.indexOf(cur); if (i < 0) return; S.texts.splice(i, 1); App.save(); App.go('#/schreiben/texte');
        App.toast('Text gelöscht.', '', { label: 'Rückgängig', fn: () => { S.texts.splice(i, 0, cur); App.save(); App.go('#/schreiben?id=' + cur.id); } });
      } }, icon('trash', 16)));
    root.append(kinds, h('.sheet', title, promptBox, body,
      h('.wbar', h('span', { style: 'white-space:nowrap' }, count), h('.bar', { style: 'width:80px' }, goalBar), flowEl, h('.grow'), flowBtns,
        h('button.btn.small', { title: 'Nur der Text', 'aria-label': 'Vollbild', onclick: () => App.zen(!document.body.classList.contains('zen')) }, icon('expand', 16)), acts)));
    paintKinds(); paintPrompt(); paintFlow(); paintMeta();
    setTimeout(() => { grow(); if (FINE) body.focus({ preventScroll: true }); }, 0);
  },
  leave() { clearInterval(this.iv); document.body.classList.remove('idle-warn'); },
};
