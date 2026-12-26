'use strict';
/* Fokus: Timer, Aufmerksamkeits-Leiter, lange Sitzungen, Parken, Atmen */
const LADDER = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 90];
const RECIPES = [
  { id: 'aufwachen', name: 'Aufwachen', about: 'Sanfter Einstieg für Tage, an denen gar nichts geht.', blocks: [
    { label: 'Freies Schreiben', min: 8, go: '#/schreiben?neu=frei' }, { label: 'Denksport', min: 10, go: '#/denken' }, { label: 'Ein Gedicht lesen', min: 7, go: '#/poesie' }] },
  { id: 'tiefgang', name: 'Tiefgang', about: 'Drei Blöcke ohne Pause: schreiben, lernen, denken.', blocks: [
    { label: 'Schreiben', min: 20, go: '#/schreiben' }, { label: 'Lernen', min: 15, go: '#/lernen' }, { label: 'Schach oder Sudoku', min: 15, go: '#/denken' }] },
  { id: 'langstrecke', name: 'Langstrecke', about: 'Neunzig Minuten am Stück, wenn die Leiter dich so weit getragen hat.', blocks: [
    { label: 'Eigenes Vorhaben', min: 35, go: '#/fokus' }, { label: 'Schreiben', min: 25, go: '#/schreiben' }, { label: 'Auswendig lernen', min: 15, go: '#/poesie/auswendig' }, { label: 'Rückblick notieren', min: 15, go: '#/schreiben?neu=tagebuch' }] },
];
const recipeMin = r => r.blocks.reduce((a, b) => a + b.min, 0);

const Focus = {
  b: null, dlg: false, noiseOn: false, onTick: null,
  now() { return App.S.focusNow; },
  elapsed() { const f = App.S.focusNow; return f ? (f.pausedAt || Date.now()) - f.start - f.paused : 0; },

  start(o) {
    App.S.focusNow = {
      start: Date.now(), paused: 0, pausedAt: 0, dur: o.min * 6e4, plan: o.min, intent: (o.intent || '').trim(), skill: o.skill || '',
      blocks: o.blocks || null, bi: 0, recipe: o.recipe || '', tiny: !!o.tiny, wasTiny: !!o.tiny, track: o.track !== false,
      away: 0, awaySec: 0, awayAt: 0, notes: [], pauses: 0, done: false,
    };
    App.save(); Focus.tick();
    if (o.zen) App.zen(true);
    App.go(o.blocks ? o.blocks[0].go : (o.go || '#/fokus'));
  },
  startRecipe(r) { Focus.start({ min: recipeMin(r), blocks: r.blocks, recipe: r.name, intent: r.name }); },
  pause() { const f = Focus.now(); if (!f || f.pausedAt) return; f.pausedAt = Date.now(); f.pauses++; App.save(); Focus.tick(); },
  resume() { const f = Focus.now(); if (!f || !f.pausedAt || f.done) return; f.paused += Date.now() - f.pausedAt; f.pausedAt = 0; App.save(); Focus.tick(); },

  /* Solange eine Sitzung läuft, bleibt der Bildschirm an: Ein gesperrtes Handy würde sonst als Abschweifen zählen */
  lock: null, locking: false,
  async awake(on) {
    if (!('wakeLock' in navigator) || Focus.locking || on === !!Focus.lock || document.hidden) return;
    Focus.locking = true;
    try { if (on) { Focus.lock = await navigator.wakeLock.request('screen'); Focus.lock.addEventListener('release', () => { Focus.lock = null; }); } else { const l = Focus.lock; Focus.lock = null; await l.release(); } } catch (e) { Focus.nolock = true; }
    Focus.locking = false;
  },
  tick() {
    const f = Focus.now(), bar = $('#focusbar');
    if (!Focus.nolock) Focus.awake(!!f && !f.pausedAt && !f.done && f.track);
    if (!f) { if (!bar.hidden || Focus.b) { bar.hidden = true; bar.innerHTML = ''; Focus.b = null; document.title = 'Funke'; } return; }
    const el = Focus.elapsed(), left = Math.max(0, f.dur - el);
    let label = f.intent || 'Fokus';
    if (f.blocks) {
      let acc = 0, bi = f.blocks.length - 1;
      for (let i = 0; i < f.blocks.length; i++) { acc += f.blocks[i].min * 6e4; if (el < acc) { bi = i; break; } }
      if (bi !== f.bi && !f.done) { f.bi = bi; App.save(); App.chime('block'); App.toast('Weiter mit: ' + f.blocks[bi].label); App.go(f.blocks[bi].go); }
      label = `${f.recipe}: ${f.blocks[f.bi].label}`;
    }
    Focus.paintBar(f, left, label, el);
    document.title = fmtTime(left / 1000) + ' · Funke';
    if (Focus.onTick) Focus.onTick(f, left, el);
    if (left <= 0 && !f.done) {
      f.done = true; f.pausedAt = f.start + f.paused + f.dur; App.save(); App.chime('end');
      try { if (document.hidden && App.S.settings.notify && Notification.permission === 'granted') { const o = { body: 'Deine Fokus-Sitzung ist geschafft.', icon: 'icons/icon-192.png' }; if (Install.reg) Install.reg.showNotification('Funke', o); else new Notification('Funke', o); } } catch (e) { /* egal */ }
      Focus.finishDialog();
    }
  },
  /* dieselben Bedienknöpfe für die Leiste oben und die große Ansicht */
  controls(small) {
    const s = small ? '.small' : '';
    const c = {
      pause: h('button.btn' + s, { onclick: () => (Focus.now().pausedAt ? Focus.resume() : Focus.pause()) }),
      park: h('button.btn' + s, { onclick: Focus.park, title: 'Ablenkung notieren und weitermachen' }, small ? 'Parken' : 'Ablenkung parken'),
      noise: h('button.btn' + s, { onclick: () => { Focus.noiseOn = !Focus.noiseOn; App.noise(Focus.noiseOn); Focus.tick(); }, title: 'Gleichmäßiges Rauschen', 'aria-label': 'Rauschen' }, icon('wave', 17), small ? null : 'Rauschen'),
      zen: h('button.btn' + s, { onclick: () => App.zen(!document.body.classList.contains('zen')), title: 'Alles andere ausblenden', 'aria-label': 'Vollbild' }, icon('expand', 17), small ? null : 'Vollbild'),
      stop: h('button.btn.ghost' + s, { onclick: Focus.askStop }, 'Beenden'),
    };
    c.paint = f => { const t = f.pausedAt && !f.done ? 'Weiter' : 'Pause'; if (c.pause.textContent !== t) c.pause.textContent = t; c.noise.classList.toggle('on', Focus.noiseOn); };
    c.all = [c.pause, c.park, c.noise, c.zen, c.stop];
    return c;
  },
  paintBar(f, left, label, el) {
    const bar = $('#focusbar');
    if (!Focus.b) {
      bar.innerHTML = '';
      const b = Focus.b = { time: h('a.time', { href: '#/fokus', title: 'Zur Sitzung' }), intent: h('span.intent'), prog: h('i.prog'), c: Focus.controls(true) };
      bar.append(b.time, b.intent, b.c.all, b.prog);
    }
    bar.hidden = App.curName === 'fokus';
    const b = Focus.b;
    b.time.textContent = fmtTime(left / 1000); b.intent.textContent = label; b.c.paint(f);
    b.prog.style.width = clamp(el / f.dur * 100, 0, 100) + '%';
  },

  park() {
    const inp = h('input.input', { placeholder: 'z. B. «Mail an Tom» oder «Wie hieß der Film?»', 'aria-label': 'Ablenkung' });
    const add = () => { const v = inp.value.trim(), f = Focus.now(); if (v && f) { f.notes.push(v); App.save(); App.toast('Geparkt. Zurück zur Sache.'); if (App.curName === 'fokus') App.route(); } };
    const close = App.modal({ title: 'Ablenkung parken', body: h('.col', h('p.muted', 'Schreib auf, was dich wegziehen will. Nach der Sitzung bekommst du die Liste zurück.'), inp), actions: [{ label: 'Abbrechen' }, { label: 'Parken', primary: true, onClick: add }] });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { add(); close(); } });
  },
  askStop() {
    const f = Focus.now(); if (!f) return;
    if (f.done) return Focus.finishDialog();
    const min = Math.floor(Focus.elapsed() / 6e4);
    App.modal({ title: 'Sitzung beenden?', body: h('p.muted', `Du bist bei ${min} von ${Math.round(f.dur / 6e4)} Minuten. Der Drang aufzuhören geht oft nach einer Minute vorbei.`), actions: [{ label: 'Trotzdem beenden', onClick: () => Focus.record(false) }, { label: 'Weitermachen', primary: true }] });
  },
  finishDialog() {
    const f = Focus.now(); if (!f || Focus.dlg) return;
    Focus.dlg = true; let rating = 0;
    const min = Math.round(Focus.elapsed() / 6e4);
    const stars = h('.stars', [1, 2, 3, 4, 5].map(n => h('button', { 'aria-label': `Fokus ${n} von 5`, onclick: () => { rating = n; $$('button', stars).forEach((b, i) => b.classList.toggle('on', i < n)); } }, n)));
    const note = h('textarea.textarea', { placeholder: 'Was hast du geschafft? (optional)', rows: 2, 'aria-label': 'Notiz zur Sitzung' });
    App.modal({
      title: f.tiny ? 'Du hast angefangen.' : `${min} Minuten geschafft.`, sticky: true, onClose: () => { Focus.dlg = false; },
      body: h('.col',
        f.tiny ? h('p.muted', 'Das war der schwerste Teil, und er zählt für heute. Wenn du schon dabei bist: Häng zehn Minuten dran.')
          : h('p.muted', !f.track ? 'Durchgehalten bis zum Gong.' : f.away ? `Du warst ${f.away}× kurz weg (${fmtTime(f.awaySec)}). Zurückkommen ist die eigentliche Übung.` : 'Ohne Abschweifen durchgehalten.'),
        f.notes.length ? h('.card', h('.label', 'Geparkt. Jetzt ist Zeit dafür:'), h('ul', { style: 'margin-top:6px;padding-left:20px' }, f.notes.map(n => h('li', n)))) : null,
        f.tiny ? null : h('div', h('.label', { style: 'margin-bottom:8px' }, 'Wie konzentriert warst du?'), stars),
        f.tiny ? null : note),
      actions: [
        { label: 'Zehn Minuten dranhängen', primary: f.tiny, onClick: () => { f.done = false; f.dur += 10 * 6e4; f.paused += Date.now() - f.pausedAt; f.pausedAt = 0; f.tiny = false; App.save(); Focus.tick(); } },
        { label: 'Abschließen', primary: !f.tiny, onClick: () => Focus.record(true, rating, note.value.trim()) },
      ],
    });
  },
  /* Eine fertige Sitzung zählt für den Tag, an dem sie endete, auch wenn sie erst später bestätigt wird */
  record(completed, rating, note) {
    const S = App.S, f = S.focusNow; if (!f) return;
    /* wer verlängert und dann aufhört, hat das ursprüngliche Ziel trotzdem geschafft */
    if (Focus.elapsed() >= f.plan * 6e4) completed = true;
    const when = f.done ? f.start + f.paused + f.dur : Date.now();
    const min = Math.round(Focus.elapsed() / 6e4), k = dayKey(new Date(when)), today = k === dayKey(), day = App.day(k);
    let up = false;
    if (completed || min >= 1) {
      S.focus.history.push({ d: k, t: when, min, plan: f.plan, ok: !!completed, rating: rating || 0, away: f.away, intent: f.intent, skill: f.skill, recipe: f.recipe, note: note || '' });
      if (S.focus.history.length > 600) S.focus.history.splice(0, S.focus.history.length - 600);
      day.focus += min;
      if (f.skill) { const sk = S.skills.find(s => s.id === f.skill); if (sk) { sk.min += min; sk.last = k; } }
      if (completed && !f.recipe && f.plan >= LADDER[S.focus.level] && (!rating || rating >= 3)) {
        S.focus.wins++;
        if (S.focus.wins >= 2 && S.focus.level < LADDER.length - 1) { S.focus.level++; S.focus.wins = 0; up = true; }
      }
    }
    S.focusNow = null; Focus.noiseOn = false; App.noise(false); if (document.body.classList.contains('zen')) App.zen(false);
    App.save(); Focus.tick();
    const counts = (completed && (min >= 5 || f.wasTiny)) || day.focus >= 15;
    if (counts && today) App.done('focus', f.intent || 'Fokus-Sitzung');
    else if (counts) { day.done.focus = (day.done.focus || 0) + 1; App.save(); }
    if (up) setTimeout(() => App.toast(`Neue Stufe: ${LADDER[S.focus.level]} Minuten am Stück.`, 'lit'), 1800);
    if (App.curName === 'fokus' || App.curName === 'heute') App.route();
  },
  /* Sitzung, die endete, während Funke geschlossen war */
  stale(f) {
    const end = f.start + f.paused + f.dur;
    f.pausedAt = end; f.done = true; App.save(); Focus.dlg = true;
    const day = dayKey(new Date(end)) === dayKey() ? 'heute' : 'am ' + fmtDate(dayKey(new Date(end)));
    App.modal({ title: 'Da ist noch eine Sitzung offen', sticky: true, onClose: () => { Focus.dlg = false; },
      body: h('p.muted', `«${f.intent || 'Fokus'}», ${f.plan} Minuten, ${day}. Hast du sie zu Ende gebracht?`),
      actions: [{ label: 'Verwerfen', onClick: () => { App.S.focusNow = null; App.save(); Focus.tick(); App.route(); } }, { label: 'Ja, zählen', primary: true, onClick: () => Focus.record(true) }] });
  },

  breathe(sec, then) {
    const lbl = h('.lbl', 'Einatmen'), orb = h('.orb'), left = h('.small', fmtTime(sec));
    let done = false, timer = 0, pi = -1;
    const t0 = Date.now(), phases = [['Einatmen', 4000, 1], ['Halten', 2000, 1], ['Ausatmen', 6000, 0.45]];
    const finish = () => { if (done) return; done = true; clearTimeout(timer); clearInterval(iv); ov.remove(); if (then) then(); };
    const skip = h('button.btn.ghost', { onclick: finish }, 'Überspringen');
    const ov = h('.breathe', orb, lbl, h('.col', { style: 'align-items:center' }, left, skip));
    document.body.append(ov); skip.focus();
    const iv = setInterval(() => { left.textContent = fmtTime(Math.max(0, sec - (Date.now() - t0) / 1000)); }, 500);
    const next = () => {
      if (done) return;
      pi = (pi + 1) % 3;
      if (pi === 0 && Date.now() - t0 >= sec * 1000 - 500) return finish();
      const [name, ms, scale] = phases[pi];
      lbl.textContent = name; orb.style.transitionDuration = ms + 'ms'; orb.style.transform = `scale(${scale})`;
      timer = setTimeout(next, ms);
    };
    setTimeout(next, 60);
  },
  quick() {
    const inp = h('input.input', { placeholder: 'Was schiebst du gerade auf?', 'aria-label': 'Was schiebst du gerade auf?' });
    const go = () => Focus.start({ min: 2, intent: inp.value.trim() || 'Nur anfangen', tiny: true, track: false });
    const close = App.modal({ title: 'Nur zwei Minuten', body: h('.col', h('p.muted', 'Du musst nichts fertig machen. Fang zwei Minuten lang an, danach darfst du aufhören.'), inp), actions: [{ label: 'Abbrechen' }, { label: 'Zwei Minuten starten', primary: true, onClick: go }] });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { close(); go(); } });
  },

  boot() {
    setInterval(Focus.tick, 500);
    document.addEventListener('visibilitychange', () => {
      const f = Focus.now(); if (!f || f.done || f.pausedAt || !f.track) return;
      if (document.hidden) f.awayAt = Date.now();
      else if (f.awayAt) {
        const dt = (Date.now() - f.awayAt) / 1000; f.awayAt = 0;
        if (dt > 8) { f.away++; f.awaySec += dt; App.save(); App.toast(`Du warst ${fmtTime(dt)} weg. Zurück zu: ${f.intent || 'deiner Sache'}`); }
      }
    });
    const f = Focus.now();
    if (f && (f.done || !f.pausedAt) && Date.now() > f.start + f.paused + f.dur + 18e5) Focus.stale(f);
    else { Focus.tick(); if (f && f.done) Focus.finishDialog(); }
  },
};

App.views.fokus = {
  render(root, parts, q) {
    const S = App.S, f = S.focusNow, o = S.focus.opts;
    if (f) return this.running(root, f);
    const lvl = S.focus.level, mine = LADDER[lvl];

    /* Einrichten: ein Satz, eine Dauer, los. Alles andere ist eingeklappt und wird gemerkt. */
    let min = +q.min > 0 ? clamp(Math.round(+q.min), 1, 240) : mine, where = q.skill ? 'out' : o.where;
    const opts = [...new Set([2, LADDER[Math.max(0, lvl - 1)], mine, LADDER[Math.min(LADDER.length - 1, lvl + 1)]])].sort((a, b) => a - b);
    const intent = h('input.input.big-in', { placeholder: 'Woran arbeitest du jetzt?', value: q.intent || '', 'aria-label': 'Woran arbeitest du jetzt?' });
    const custom = h('input.input.own', { type: 'number', min: 1, max: 240, placeholder: 'eigene', 'aria-label': 'Eigene Dauer in Minuten', value: opts.includes(min) ? '' : min, oninput: () => { if (+custom.value > 0) { min = clamp(Math.round(+custom.value), 1, 240); paint(); } } });
    const chips = h('.row.wrap'), whereBox = h('.row.wrap'), head = h('h1');
    const skill = S.skills.length ? h('select.select', { value: q.skill || '' }, h('option', { value: '' }, 'Keinem'), S.skills.map(s => h('option', { value: s.id }, s.name))) : null;
    const breathe = h('input', { type: 'checkbox', checked: o.breathe }), zen = h('input', { type: 'checkbox', checked: o.zen });
    const paint = () => {
      head.textContent = min === 2 ? 'Zwei Minuten anfangen.' : `Eine Sache, ${min} ${min === 1 ? 'Minute' : 'Minuten'}.`;
      chips.innerHTML = '';
      opts.forEach(m => chips.append(h('button.chip' + (m === min ? '.on' : ''), { 'aria-pressed': m === min, onclick: () => { min = m; custom.value = ''; paint(); } }, `${m} min` + (m === mine ? ', deine Stufe' : m === 2 ? ', nur anfangen' : ''))));
      whereBox.innerHTML = '';
      [['in', 'Hier in Funke'], ['out', 'Woanders: Buch, Instrument, Programm']].forEach(([id, l]) => whereBox.append(h('button.chip' + (where === id ? '.on' : ''), { 'aria-pressed': where === id, onclick: () => { where = id; paint(); } }, l)));
    };
    paint();
    const begin = () => {
      Object.assign(o, { where: q.skill ? o.where : where, breathe: breathe.checked, zen: zen.checked });
      const tiny = min === 2, sk = skill && S.skills.find(s => s.id === skill.value);
      const go = { min, tiny, intent: intent.value.trim() || (sk ? sk.name : ''), skill: sk ? sk.id : '', track: where === 'in' && !tiny, zen: zen.checked };
      if (breathe.checked && !tiny) Focus.breathe(60, () => Focus.start(go)); else Focus.start(go);
    };
    intent.addEventListener('keydown', e => { if (e.key === 'Enter') begin(); });
    root.append(h('section.band', h('.setup', head, intent, h('.row.wrap', chips, custom),
      h('.row', h('button.btn.primary.big', { onclick: begin }, 'Sitzung starten')),
      h('details', { open: !!q.skill || o.breathe || o.zen }, h('summary', 'Mehr einstellen'), h('.col',
        h('div', h('.label', { style: 'margin-bottom:8px' }, 'Wo arbeitest du?'), whereBox, h('p.small.muted', { style: 'margin-top:8px' }, 'Hier in Funke zählt mit, wie oft du das Fenster verlässt.')),
        skill && h('label.field', 'Welchem Vorhaben zurechnen?', skill),
        h('label.check', breathe, 'Vorher eine Minute atmen'), h('label.check', zen, 'Vollbild, Menü ausblenden'))))));

    /* Leiter */
    const next = LADDER[Math.min(lvl + 1, LADDER.length - 1)];
    root.append(App.sec('Deine Stufe: ' + mine + ' Minuten', h('span.muted', lvl === LADDER.length - 1 ? 'Höchste Stufe' : S.focus.wins ? `Noch einmal schaffen, dann ${next} Minuten` : `Zweimal schaffen, dann ${next} Minuten`)),
      h('.ladder', { role: 'img', 'aria-label': `Leiter von 5 bis 90 Minuten, du bist bei ${mine}` }, LADDER.map((m, i) => h('div' + (i < lvl ? '.done' : i === lvl ? '.cur' : ''), h('i', { style: { height: 20 + 62 * i / (LADDER.length - 1) + '%' } }), m))));

    /* lange Sitzungen */
    root.append(App.sec('Lange Sitzungen'), h('.recipes', RECIPES.map(r => h('.card', h('.row.between', h('h3', r.name), h('b', recipeMin(r) + ' min')), h('.seg', r.blocks.map(b => h('i', { style: { flex: b.min } }))), h('p.small.muted', r.about),
      h('ol', r.blocks.map(b => h('li', b.label, h('span.muted', b.min + ' min')))), h('button.btn', { onclick: () => Focus.startRecipe(r) }, 'Starten')))));

    const hist = S.focus.history.slice(-6).reverse();
    if (hist.length) root.append(App.sec('Zuletzt', h('a', { href: '#/fortschritt' }, 'Ganzer Verlauf')), h('.list', hist.map(x => h('div', h('span.muted', { style: 'width:64px;flex:none' }, fmtDate(x.d)), h('.grow', h('b', x.intent || x.recipe || 'Fokus'), x.note ? h('.small.muted', x.note) : null), x.ok ? null : h('span.badge', 'abgebrochen'), h('b', x.min + ' min')))));
  },

  running(root, f) {
    root.classList.add('running');
    const clock = h('.clock', { role: 'timer' }), sub = h('p.muted'), c = Focus.controls(false);
    const coal = h('.coal'), fl = flame(), burn = h('.burn', h('.stick'), coal, fl);
    const blocks = f.blocks ? h('.row.wrap') : null;
    Focus.onTick = (ff, left, el) => {
      const p = clamp(el / ff.dur * 100, 0, 100);
      clock.textContent = fmtTime(left / 1000); c.paint(ff);
      sub.textContent = ff.pausedAt && !ff.done ? 'Pausiert' : `von ${Math.round(ff.dur / 6e4)} Minuten`;
      coal.style.width = p + '%'; fl.style.left = p + '%'; fl.style.opacity = ff.pausedAt ? .35 : 1;
      if (blocks && blocks.dataset.bi !== String(ff.bi)) { blocks.dataset.bi = ff.bi; blocks.innerHTML = ''; ff.blocks.forEach((b, i) => blocks.append(h('a.chip' + (i === ff.bi ? '.on' : ''), { href: b.go }, `${b.label}, ${b.min} min`))); }
    };
    root.append(h('section.band.run', h('h1', f.intent || 'Eine Sache. Nur die.'), h('div', clock, sub), burn, blocks, h('.row.wrap', c.all),
      f.notes.length ? h('div', h('.label', 'Geparkt'), h('ul', { style: 'margin-top:4px;padding-left:20px' }, f.notes.map(n => h('li', n)))) : null));
  },
  leave() { Focus.onTick = null; },
};
