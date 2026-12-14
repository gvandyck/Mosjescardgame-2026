/* Bench v2: #battles, the owner's page with every recorded fight (battle tracking, Gandalf, 9 Dec 2026: "a simple owner-only
   page with win rates per deck and per card"). Same doors as the Card index: online the accounts on the allowlist, local with ?godmode.
   Online the database refuses everybody else too (firestore.rules benchBattles). Numbers: battle-stats.js. Looks: css/screens/battles.css. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const canSee = () => (Save.mode === 'cloud' ? Save.cloud.onAdminList() : !!(global.MosjesGodmode && global.MosjesGodmode.on()));
  const MODES = [['', 'All fights'], ['bot', 'Player vs Bot'], ['auto', 'Auto battle'], ['live', 'Friend match'], ['watch', 'Bot vs Bot']];
  const ENDS = { ko: '3 Knock Outs', nomosje: 'No Mosje left', limit: 'Turn limit', giveup: 'Gave up' };
  const MIN_DECK = 3, MIN_CARD = 5;
  let st = { mode: '', rows: null, error: '' };

  const starters = () => { const m = {}; (global.MOSJES_DECK.decks || []).forEach((d) => { m[d.id] = d.name; }); return m; };
  const cardName = (id) => { const c = global.MOSJES_DECK.cards.find((x) => x.id === id); return c ? c.name : id; };
  const pct = (n) => String(n).replace('.', ',') + '%';

  function table(head, rows) {
    return '<table><thead><tr>' + head.map((h, i) => '<th' + (i ? ' class="n"' : '') + '>' + h + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map((r) => '<tr>' + r.map((c, i) => '<td' + (i ? ' class="n"' : '') + '>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
  }

  function body() {
    if (st.error) return '<section class="glass bt-card"><p>' + esc(st.error) + '</p></section>';
    if (!st.rows) return '<section class="glass bt-card"><p>Loading the fights…</p></section>';
    const S = global.MosjesBattleStats.summarize(st.rows, { mode: st.mode, starters: starters() });
    if (!S.fights) return '<section class="glass bt-card"><p>No fights recorded yet' + (st.mode ? ' of this kind' : '') + '.</p></section>';
    const decks = S.decks.filter((d) => d.games >= MIN_DECK), cards = S.cards.filter((c) => c.games >= MIN_CARD);
    const ends = Object.keys(S.byEnd).map((k) => esc(ENDS[k] || k) + ': ' + S.byEnd[k]).join(' · ');
    return '<section class="glass bt-card"><p class="bt-sum"><b>' + S.fights + '</b> ' + (S.fights === 1 ? 'fight' : 'fights') + ' · ' + S.avgTurns + ' turns on average<br>How they ended: ' + ends + '<br>' +
      (S.decisive ? 'The player who goes first wins ' + pct(Math.round((S.firstWins / S.decisive) * 1000) / 10) + ' of the fights that have a winner.' : '') + '</p></section>' +
      '<section class="glass bt-card"><h3>Decks</h3><p class="bt-note">Decks with at least ' + MIN_DECK + ' fights. A fight counts for both decks.</p>' +
      (decks.length ? table(['Deck', 'Fights', 'Won', 'Win rate'], decks.map((d) => [esc(d.name), d.games, d.wins, '<b>' + pct(d.rate) + '</b>'])) : '<p>Not enough fights yet.</p>') + '</section>' +
      '<section class="glass bt-card"><h3>Cards</h3><p class="bt-note">Cards in at least ' + MIN_CARD + ' fights. “Win rate” = how often a deck with this card won. “Played” = times played per fight it was in.</p>' +
      (cards.length ? table(['Card', 'Fights', 'Win rate', 'Played'], cards.map((c) => [esc(cardName(c.id)), c.games, '<b>' + pct(c.rate) + '</b>', c.perGame])) : '<p>Not enough fights yet.</p>') + '</section>';
  }

  function draw(el) {
    el.querySelector('.bt-body').innerHTML = body();
    el.querySelectorAll('[data-mode]').forEach((b) => { b.classList.toggle('on', b.dataset.mode === st.mode); });
  }

  function download() {
    const blob = new global.Blob([JSON.stringify(st.rows || [], null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = global.URL.createObjectURL(blob); a.download = 'mosjes-battles-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    global.setTimeout(() => global.URL.revokeObjectURL(a.href), 1000);
  }

  function render(el) {
    if (!canSee()) { Shell.go('dashboard'); return; }
    st = { mode: st.mode, rows: null, error: '' };
    el.innerHTML = '<div class="shell-page bt-page">' + global.MosjesHead.bar({ title: 'Battles', cls: 'bt-bar', right: '' }) +
      '<div class="bt-tabs">' + MODES.map((m) => '<button class="btn small" data-mode="' + m[0] + '">' + m[1] + '</button>').join('') +
      '<button class="btn small ghost" data-do="download">Download all</button></div><div class="bt-body"></div></div>';
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-mode],[data-do]');
      if (!b) return;
      if (b.dataset.do === 'download') download();
      else { st.mode = b.dataset.mode; draw(el); }
    };
    draw(el);
    global.MosjesBattles.all().then((rows) => { st.rows = rows; draw(el); },
      () => { st.error = 'This account may not read the battles (or the new database rules are not live yet).'; draw(el); });
  }

  /* The one way in: a link in the top bar, beside the Card index (js/app/top-bar.js). */
  const link = (here) => (canSee() ? '<a class="btn ghost bt-link' + (here ? ' here" aria-current="page' : '') + '" href="#battles">Battles</a>' : '');

  global.MosjesBattlesPage = { canSee, link };
  Shell.route('battles', { render, needsPlayer: true });
})(window, window.Shell, window.MosjesSave);
