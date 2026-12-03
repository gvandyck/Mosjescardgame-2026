/* Bench v2 app shell: #autobattle, Auto battle (Gandalf, 3 Dec 2026: "bot vs bot with your deck VS theirs, and it earns you money too").
   Your deck, today's paid fights, and a list of opponents: friends' saved decks (with their record) and the two starter decks.
   Tap one (or Random opponent) and the bot plays both sides on the board; Skip finishes it at once. Rules: autobattle-rules.js. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc, R = global.MosjesAutoRules;
  const rec = (d) => (d.wins || d.losses ? d.wins + ' W · ' + d.losses + ' L' : 'No fights yet');
  let opponents = [];

  function opp(d, i) {
    const who = d.kind === 'friend' ? esc(d.name) + '’s deck' : esc(d.deckName);
    const sub = (d.kind === 'friend' ? esc(d.deckName) + ' · ' : 'Starter deck · ') + d.size + ' cards' + (d.kind === 'friend' ? ' · ' + rec(d) : '');
    return '<li><button class="glass ab-opp' + (d.kind === 'friend' ? ' friend' : '') + '" data-do="fight" data-i="' + i + '">' +
      '<span class="avatar">' + esc(Shell.initials(d.kind === 'friend' ? d.name : d.deckName)) + '</span>' +
      '<span class="ab-who"><b>' + who + '</b><small>' + sub + '</small></span><span class="btn primary ab-go">Fight</span></button></li>';
  }

  function page(me, k, mine, left, list) {
    const ok = k.ok;
    const friends = list.filter((d) => d.kind === 'friend').length;
    return '<div class="shell-page autob">' +
      '<header class="glass topbar ab-top"><a class="btn ghost" href="#dashboard">← Lobby</a><h2>Auto battle</h2>' +
      '<span class="coins" data-k="coins">' + me.coins + ' coins</span></header>' +
      '<section class="glass ab-hero"><p class="eyebrow">Your deck vs theirs</p>' +
      '<p class="ab-line">Your deck: <b>' + esc((me.starterDeck && me.starterDeck.name) || 'Own deck') + '</b> · ' + k.size + ' cards · ' + rec(mine) + '</p>' +
      '<p class="ab-line" data-k="left"><b>' + left + ' of ' + R.DAILY_PAID + '</b> paid fights left today · win ' + R.REWARD.win + ' coins · loss or draw ' + R.REWARD.loss + '</p>' +
      '<p class="dmuted">The bot plays both sides; you watch (or skip). After ' + R.TURN_LIMIT + ' turns each, more Knock Outs wins. Your cards can wear, like in Vs bot.</p>' +
      (ok ? '<button class="btn primary big" data-do="random">Random opponent</button>'
        : '<div class="deck-note"><p><b>Your deck can’t be played yet.</b> ' + k.reasons.map(esc).join(' ') + '</p><button class="btn primary" data-do="deck">Fix my deck</button></div>') +
      '</section>' +
      '<section class="glass ab-list"><h3>Opponents</h3>' +
      (friends ? '' : '<p class="dmuted">No friend has a deck online yet. Fight a starter deck in the meantime.</p>') +
      '<ul class="' + (ok ? '' : 'off') + '">' + list.map(opp).join('') + '</ul></section></div>';
  }

  function render(el) {
    const D = global.MosjesDeck, Pool = global.MosjesAutoPool;
    D.sync();
    const me = Save.me(), k = D.check(me), left = Math.max(0, R.paidLeft(me.daily.auto, R.day(new Date())));
    el.innerHTML = '<div class="shell-page autob"><p class="dmuted">Loading opponents…</p></div>';
    Pool.publish().then(() => Pool.list()).then((r) => {
      if (Shell.current() !== 'autobattle') return;
      opponents = r.opponents;
      el.innerHTML = page(me, k, r.mine, left, opponents);
    });
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-do]');
      if (!b) return;
      if (b.dataset.do === 'deck') global.MosjesCollection.editDeck();
      if (!k.ok || !opponents.length) return;
      if (b.dataset.do === 'fight') global.MosjesAutoPlay.fight(opponents[+b.dataset.i]);
      if (b.dataset.do === 'random') global.MosjesAutoPlay.fight(opponents[Math.floor(Math.random() * opponents.length)]);
    };
  }

  Shell.route('autobattle', { render, needsPlayer: true });
})(window, window.Shell, window.MosjesSave);
