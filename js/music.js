'use strict';
/* Musik: liest den laufenden Titel aus der Spotify-App (über den lokalen Server) und macht daraus einen Titel-Trainer */
const Music = {
  norm(s) {
    return String(s).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/\s[-–—]\s.*$/, ' ').replace(/\b(feat|ft)\.?\s.*$/, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  },
  match(guess, title) {
    const a = Music.norm(guess), b = Music.norm(title) || String(title).toLowerCase().trim();
    if (!a) return false; if (a === b) return true;
    return lev(a, b) <= Math.max(1, Math.floor(b.length * 0.2));
  },
  async cmd(cmd, value) {
    try { const r = await fetch('api/spotify/cmd', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cmd, value }) }); return await r.json(); }
    catch (e) { return { ok: false }; }
  },
  embedUrl(link) { const m = /open\.spotify\.com\/(?:intl-[a-z]+\/)?(playlist|album|track|artist|show|episode)\/([A-Za-z0-9]+)/.exec(link || ''); return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : ''; },
};

App.views.musik = {
  iv: 0, alive: false,
  render(root) {
    const S = App.S, M = S.music; this.alive = true;
    const stage = h('.stage'), below = h('div');
    const say = (title, text, ...acts) => h('section.band', h('h1', title), h('p.muted', { style: 'margin-top:12px;max-width:62ch' }, text), acts.length ? h('.row.wrap', { style: 'margin-top:20px' }, acts) : null);

    const embed = () => {
      const inp = h('input.input', { placeholder: 'https://open.spotify.com/…', value: M.embed || '', 'aria-label': 'Spotify-Link', style: 'max-width:520px' });
      const frame = h('div'); const show = () => { frame.innerHTML = ''; const u = Music.embedUrl(M.embed); if (u) frame.append(h('iframe', { src: u, title: 'Spotify-Player', style: 'width:100%;height:352px;border:0;border-radius:12px;margin-top:8px', allow: 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture', loading: 'lazy' })); };
      show();
      return h('.col', { style: 'margin-top:36px' }, h('h2', 'Player einbetten'), h('p.muted', 'In Spotify auf «Teilen», dann «Link kopieren», und hier einfügen.'),
        h('.row.wrap', inp, h('button.btn', { onclick: () => { if (inp.value && !Music.embedUrl(inp.value)) return App.toast('Das sieht nicht nach einem Spotify-Link aus.'); M.embed = inp.value.trim(); App.save(); show(); } }, 'Anzeigen')), frame);
    };

    if (!App.server) {
      root.append(say('Hören und Titel lernen.', 'Hier spielst du deine Musik über den eingebetteten Player. Automatisch mitlesen und abfragen, was gerade läuft, kann Funke nur auf dem Mac, wo es mit der Spotify-App spricht.'), embed(),
        h('.col', { style: 'margin-top:44px' }, h('h2', 'Titel als Karten lernen'), h('p.muted', { style: 'max-width:62ch' }, 'Vorn eine Zeile, die dir im Ohr bleibt, oder der Interpret, hinten der Titel. Funke fragt sie in wachsenden Abständen ab.'), h('.row', h('button.btn', { onclick: () => { const d = S.cards.decks.find(x => x.name === 'Liedtitel'); if (d) App.go('#/lernen/deck?id=' + d.id); else Learn.newDeck('Liedtitel', 'Zeile oder Interpret vorn, Titel hinten'); } }, 'Stapel «Liedtitel» öffnen'))));
      return;
    }
    if (!M.on) {
      root.append(say('Lern, wie deine Lieder heißen.', 'Funke liest mit, was in deiner Spotify-App läuft. Erst hörst du und prägst dir den Titel ein, dann rätst du ihn verdeckt. Beim ersten Mal fragt macOS, ob dieses Programm Spotify steuern darf.',
        h('button.btn.primary.big', { onclick: () => { M.on = true; App.save(); App.route(); } }, 'Mit Spotify verbinden')), h('p.muted.mt', { style: 'max-width:62ch' }, 'Kein Login, nichts verlässt deinen Mac. Funke liest den aktuellen Titel und kann Play, Pause und Weiter drücken.'), embed());
      return;
    }
    root.append(stage, below);

    let now = null, lastKey = '', curUri = '', mode = 'lernen', quiz = { answered: false, ok: false, guess: '', hint: false }, progEl = null, posEl = null;
    const d = App.day(), today = dayKey();

    const onNewTrack = t => {
      quiz = { answered: false, ok: false, guess: '', hint: false };
      if (!/^spotify:track:/.test(t.uri)) return;
      const tr = M.tracks[t.uri] || (M.tracks[t.uri] = { n: '', a: '', al: '', art: '', seen: 0, ok: 0, no: 0, box: 0, last: '' });
      tr.n = t.name; tr.a = t.artist; tr.al = t.album; tr.art = t.art;
      // nur zählen, wenn wirklich ein anderer Titel läuft als beim letzten Mal – sonst zählt jedes Öffnen der Seite mit
      if (mode === 'lernen' && M.cur !== t.uri) { tr.seen++; tr.last = today; }
      M.cur = t.uri;
      App.save();
    };
    const answer = guess => {
      const t = now.track, tr = M.tracks[t.uri]; if (quiz.answered) return;
      quiz.answered = true; quiz.guess = guess; quiz.ok = Music.match(guess, t.name);
      if (tr) { if (quiz.ok) { tr.ok++; tr.box = Math.min(4, tr.box + 1); } else { tr.no++; tr.box = Math.max(0, tr.box - 1); } tr.last = today; }
      d.titles = (d.titles || 0) + 1; App.save(); App.chime(quiz.ok ? 'ok' : 'no');
      if (d.titles === 5) App.done('learn', 'Titel-Trainer');
      paint();
    };
    const upd = () => { if (!now || !now.track || !progEl) return; progEl.style.width = clamp(now.track.pos * 1000 / (now.track.dur || 1) * 100, 0, 100) + '%'; posEl.textContent = `${fmtTime(now.track.pos)} / ${fmtTime(now.track.dur / 1000)}`; };

    const paint = () => {
      stage.innerHTML = ''; progEl = null;
      const st = now ? now.status : 'laden';
      if (st === 'laden') return stage.append(say('Verbinde mit Spotify …', 'Einen Moment.'));
      if (st === 'notinstalled') return stage.append(say('Spotify-App nicht gefunden.', 'Der Titel-Trainer braucht die Spotify-App für den Mac.'));
      if (st === 'denied') return stage.append(say('macOS hat den Zugriff abgelehnt.', 'Öffne Systemeinstellungen, Datenschutz & Sicherheit, Automation, und erlaube dem Programm, mit dem du Funke gestartet hast (meist Terminal), den Zugriff auf Spotify. Lade danach diese Seite neu.'));
      if (st === 'notrunning') return stage.append(say('Spotify ist nicht geöffnet.', 'Starte eine Playlist, deren Titel du schon lange kennen willst.', h('button.btn.primary.big', { onclick: () => Music.cmd('open') }, 'Spotify öffnen')));
      if (st === 'error') return stage.append(say('Keine Antwort von Spotify.', 'Ich versuche es weiter. Falls macOS gerade fragt, ob dieses Programm Spotify steuern darf: Erlaube es, dann geht es von selbst weiter.'));
      if (!now.track) return stage.append(say('Gerade läuft nichts.', 'Starte in Spotify ein Lied oder eine Playlist.', h('button.btn.primary.big', { onclick: () => Music.cmd('play') }, icon('play', 18), 'Abspielen')));

      const t = now.track, tr = M.tracks[t.uri], hidden = mode === 'quiz' && !quiz.answered, isTrack = /^spotify:track:/.test(t.uri);
      const art = h('.art' + (hidden || !t.art ? '.cover' : ''), t.art && !hidden ? { style: { backgroundImage: `url("${t.art.replace(/["\\)]/g, '')}")` } } : null, t.art && !hidden ? null : icon('music', 64));
      const right = h('div');
      right.append(h('.row.wrap', { style: 'margin-bottom:16px' }, [['lernen', 'Einprägen'], ['quiz', 'Quiz']].map(([id, l]) => h('button.chip' + (mode === id ? '.on' : ''), { 'aria-pressed': mode === id, onclick: () => { mode = id; quiz = { answered: false, ok: false, guess: '', hint: false }; paint(); } }, l))));
      if (!isTrack) right.append(h('h2', t.name || 'Werbung oder Podcast'), h('.artist', 'Kein Lied, wird nicht gezählt.'));
      else if (mode === 'lernen') {
        right.append(h('h2', t.name), h('.artist', t.artist + (t.album ? ', ' + t.album : '')),
          h('p', { style: 'margin-top:14px' }, 'Sprich den Titel einmal laut aus und verbinde ihn mit einer Zeile aus dem Lied.' + (tr && tr.ok + tr.no ? ` Bisher ${tr.ok} von ${tr.ok + tr.no} Mal erkannt.` : '')));
      } else if (!quiz.answered) {
        const inp = h('input.input', { placeholder: 'Titel eingeben', autocomplete: 'off', 'aria-label': 'Titel', onkeydown: e => { if (e.key === 'Enter' && inp.value.trim()) answer(inp.value); } });
        right.append(h('h2', 'Wie heißt dieses Lied?'), quiz.hint ? h('.artist', 'von ' + t.artist) : null,
          h('.col', { style: 'margin-top:14px;max-width:420px' }, inp, h('.row.wrap', h('button.btn.primary', { onclick: () => { if (inp.value.trim()) answer(inp.value); } }, 'Prüfen'),
            quiz.hint ? null : h('button.btn', { onclick: () => { quiz.hint = true; paint(); } }, 'Interpret zeigen'), h('button.btn.ghost', { onclick: () => answer('') }, 'Keine Ahnung'))));
        setTimeout(() => inp.focus(), 30);
      } else {
        right.append(h('b', quiz.ok ? 'Richtig.' : quiz.guess ? `Nicht ganz. Du hattest «${quiz.guess}».` : 'Das war:'), h('h2', t.name), h('.artist', t.artist + (t.album ? ', ' + t.album : '')),
          h('.row.wrap', { style: 'margin-top:14px' }, h('button.btn.primary', { onclick: () => Music.cmd('next').then(poll) }, 'Nächster Titel', icon('arrow', 16)), weakBtn()));
      }
      progEl = h('i', { style: 'transition:width 2s linear' }); posEl = h('span.small.muted', { style: 'font-variant-numeric:tabular-nums' });
      right.append(h('.ctrl',
        h('button.btn', { title: 'Vorheriger Titel', 'aria-label': 'Vorheriger Titel', onclick: () => Music.cmd('prev').then(poll) }, icon('prev', 18)),
        h('button.btn.primary', { title: 'Abspielen oder pausieren', 'aria-label': 'Abspielen oder pausieren', onclick: () => Music.cmd('playpause').then(poll) }, icon(st === 'playing' ? 'pause' : 'play', 18)),
        h('button.btn', { title: 'Nächster Titel', 'aria-label': 'Nächster Titel', onclick: () => Music.cmd('next').then(poll) }, icon('next', 18)),
        h('.grow', { style: 'margin-left:10px' }, h('.bar', progEl)), posEl));
      stage.append(h('section.band', h('.np', art, right)));
      upd(); paintLib();
    };
    const weak = () => Object.entries(M.tracks).filter(([u, x]) => x.box < 3 && u !== curUri);
    const weakBtn = () => (weak().length ? h('button.btn', { onclick: playWeak, title: 'Spielt einen Titel, den du noch nicht sicher kennst' }, 'Unsicheren Titel üben') : null);
    const playWeak = async () => {
      const w = weak().sort((a, b) => a[1].box - b[1].box).slice(0, 12); if (!w.length) return;
      const [uri] = w[Math.floor(Math.random() * w.length)];
      mode = 'quiz'; await Music.cmd('playuri', uri);
      if (M.mid) setTimeout(() => Music.cmd('seek', 20 + Math.random() * 60), 900);
      setTimeout(poll, 700);
    };
    const paintLib = () => {
      below.innerHTML = '';
      const all = Object.entries(M.tracks), sure = all.filter(([, x]) => x.box >= 3).length;
      if (!all.length) return below.append(h('p.muted.mt', 'Deine Titel sammeln sich hier, sobald Musik läuft.'));
      below.append(App.sec(sure ? `${sure} von ${all.length} Titeln sitzen` : all.length === 1 ? 'Ein Titel gehört' : `${all.length} Titel gehört`, h('.row.wrap', h('label.check', h('input', { type: 'checkbox', checked: !!M.mid, onchange: e => { M.mid = e.target.checked; App.save(); } }), 'Mitten im Lied starten'), weakBtn())));
      if (mode === 'quiz') return below.append(h('p.muted', 'Während des Quiz bleibt die Liste zu.'));
      const rows = all.sort((a, b) => a[1].box - b[1].box || b[1].no - a[1].no).slice(0, 150);
      below.append(h('table.tracks', h('thead', h('tr', h('th', 'Titel'), h('th', 'Interpret'), h('th', 'Erkannt'), h('th'))),
        h('tbody', rows.map(([uri, x]) => h('tr', h('td', h('b', x.n)), h('td.muted', x.a), h('td.muted', x.box >= 3 ? 'sitzt' : x.ok + x.no ? `${x.ok} von ${x.ok + x.no}` : 'noch nicht geraten'),
          h('td', { style: 'text-align:right;white-space:nowrap' }, h('button.btn.small.ghost', { title: 'Abspielen', 'aria-label': x.n + ' abspielen', onclick: () => Music.cmd('playuri', uri).then(() => setTimeout(poll, 600)) }, icon('play', 16)),
            h('button.btn.small.ghost', { title: 'Aus der Liste entfernen', 'aria-label': x.n + ' entfernen', onclick: () => { delete M.tracks[uri]; App.save(); paintLib(); App.toast('Titel entfernt.', '', { label: 'Rückgängig', fn: () => { M.tracks[uri] = x; App.save(); if (this.alive) paintLib(); } }); } }, icon('x', 16))))))));
    };
    const poll = async () => {
      if (!this.alive) return;
      let r; try { r = await (await fetch('api/spotify/now', { cache: 'no-store' })).json(); } catch (e) { r = { status: 'error' }; }
      if (!this.alive) return;
      now = r; const key = r.status + '|' + (r.track ? r.track.uri : '');
      if (key !== lastKey) { lastKey = key; if (r.track && r.track.uri !== curUri) { curUri = r.track.uri; onNewTrack(r.track); } paint(); }
      else upd();
    };
    paint(); poll();
    this.iv = setInterval(() => { if (!document.hidden) poll(); }, 2000);
    root.append(h('p.mt2', h('button.btn.small', { onclick: () => { M.on = false; App.save(); App.route(); } }, 'Verbindung trennen')));
  },
  leave() { this.alive = false; clearInterval(this.iv); },
};
