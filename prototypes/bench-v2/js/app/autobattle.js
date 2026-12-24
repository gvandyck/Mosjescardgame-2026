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
    const sub = (d.kind === 'friend' ? esc(d.deckName) : 'Starter deck') + (d.off ? '' : ' · ' + d.size + ' cards') + (d.kind === 'friend' ? ' · ' + rec(d) : '');
    return '<li><button class="glass ab-opp' + (d.kind === 'friend' ? ' friend' : '') + '" data-do="fight" data-i="' + i + '"' + (d.off ? ' disabled' : '') + '>' +
      (d.kind === 'friend' ? global.MosjesPics.friend(d.key, d.name, '', d) : global.MosjesPics.html({}, d.deckName)) +
      '<span class="ab-who"><b>' + who + '</b><small>' + sub + '</small></span><span class="btn ab-go' + (d.off ? ' off">' + esc(d.off) : '">Fight') + '</span></button></li>';
  }

  const head = (me) => global.MosjesHead.bar({ title: 'Auto battle', cls: 'ab-top', coins: me.coins });   // ‹ Play · title · coins

  function page(me, k, mine, left, list) {
    const ok = k.ok;
    const friends = list.filter((d) => d.kind === 'friend').length;
    return '<div class="shell-page autob">' +
      head(me) +
      '<section class="glass ab-hero"><p class="eyebrow">Your deck vs theirs</p>' +
      '<p class="ab-line">Your deck: <b>' + esc((me.starterDeck && me.starterDeck.name) || 'Own deck') + '</b> · ' + k.size + ' cards · ' + rec(mine) + '</p>' +
      '<p class="ab-line" data-k="left">' + (isFinite(R.DAILY_PAID) ? '<b>' + left + ' of ' + R.DAILY_PAID + '</b> paid fights left today' : '<b>No limit</b> on paid fights today') + ' · a win pays ' + global.MosjesRewards.COINS.win + ' coins</p>' +
      (ok ? '<button class="btn primary big" data-do="random">Random opponent</button>'
        : '<div class="deck-note"><p><b>Your deck can’t be played yet.</b> ' + k.reasons.map(esc).join(' ') + '</p><button class="btn primary" data-do="deck">Fix my deck</button></div>') +
      '</section>' +
      '<section class="glass ab-list"><h3>Opponents</h3>' +
      (friends ? '' : '<p class="dmuted">No friends online yet.</p>') +
      '<ul class="' + (ok ? '' : 'off') + '">' + list.map(opp).join('') + '</ul></section></div>';
  }

  function render(el) {
    const D = global.MosjesDeck, Pool = global.MosjesAutoPool;
    D.sync();
    const me = Save.me(), k = D.check(me), left = Math.max(0, R.paidLeft(me.daily.auto, R.day(new Date())));
    el.innerHTML = '<div class="shell-page autob">' + head(me) + '<p class="dmuted">Loading opponents…</p></div>';
    let busy = false;
    const load = () => Pool.publish().then(() => Pool.list()).then((r) => {
      if (Shell.current() !== 'autobattle') return;
      opponents = r.opponents;
      el.innerHTML = page(me, k, r.mine, left, opponents);
    });
    /* Against the deck they have now, not the one from when the list loaded. It can't be played any more: the list again. */
    async function fight(d) {
      if (busy || !d) return;
      busy = true;
      try {
        const now = await Pool.fresh(d);
        if (Shell.current() !== 'autobattle') return;
        if (now && !now.off) global.MosjesAutoPlay.fight(now); else await load();
      } finally { busy = false; }
    }
    load();
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-do]');
      if (!b) return;
      if (b.dataset.do === 'deck') global.MosjesCollection.editDeck();
      if (!k.ok || !opponents.length) return;
      if (b.dataset.do === 'fight') fight(opponents[+b.dataset.i]);
      if (b.dataset.do === 'random') { const can = opponents.filter((d) => !d.off); fight(can[Math.floor(Math.random() * can.length)]); }
    };
  }

  Shell.route('autobattle', { render, needsPlayer: true });
})(window, window.Shell, window.MosjesSave);
