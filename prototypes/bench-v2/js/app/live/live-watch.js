/* Bench v2 friend match: what happens while you're somewhere else in the game. Once you're signed in it
   - says you're online (every minute while the game is on your screen; js/app/live/live-friends.js shows it),
   - pops up an invite from a friend, or "they joined yours", on any screen except during a game or an opening,
   - tells you when a friend you invited said no.
   MosjesLiveWatch: games() → your matches as last seen (null before that); listen(changed) → stop(), on every change of them. */
(function (global, Shell, Save, L, Store, Side, Actions, Game) {
  'use strict';
  const doc = global.document;
  const BEAT = 60000, LOOK = 1500, FRESH = 10 * 60000;
  const SEEN_KEY = 'mosjes.benchv2.live.seen';
  const QUIET = ['login', 'starter', 'closed', 'packs', 'auto-open'];
  let who = null, stop = null, games = null, timers = [], pop = null;
  const waiting = new Set(), asked = new Map();   // your invites seen open; the ones to a friend → their name
  const listeners = new Set();

  const readSeen = () => { try { return JSON.parse(global.localStorage.getItem(SEEN_KEY)) || []; } catch (e) { return []; } };
  const seen = (key) => readSeen().indexOf(key) >= 0;
  function markSeen(key) {
    if (seen(key)) return;
    try { global.localStorage.setItem(SEEN_KEY, JSON.stringify(readSeen().concat(key).slice(-60))); } catch (e) { /* private mode */ }
  }

  function beat() {
    if (!who || doc.visibilityState !== 'visible' || !Store.ready() || !Save.me()) return;
    const look = Side.look();
    Store.beat({ pic: look.pic, frame: look.frame }).catch((e) => console.warn('[live] beat', e && e.code));
  }

  /* Is the screen free for a pop-up? A finished friend match counts: that's where a rematch is asked. */
  function free() {
    const route = doc.body.dataset.route;
    if (!route || QUIET.indexOf(route) >= 0 || doc.visibilityState !== 'visible') return false;
    if (global.MosjesConfirm.isOpen()) return false;
    if (route === 'game') return global.UI.st.mode === 'live' && !!global.UI.st.ended;
    return !Array.from(doc.querySelectorAll('[role="dialog"]')).some((el) => el.getClientRects().length);
  }

  /* The one thing to tell you now → { key, match, title, ok, act } or null. */
  function next() {
    for (const m of games || []) {
      if (m.status === 'open' && m.players[1] === who && !seen(m.id)) {
        const name = L.clean(m.host.name);
        return { key: m.id, match: m, title: name + (L.isRematch(m.id) ? ' wants a rematch' : ' wants to play you'), ok: 'Play', act: () => Actions.join(m) };
      }
      const key = m.id + ':' + m.joinedAt;
      if (m.status !== 'playing' || m.players[0] !== who || !m.joinedAt || seen(key) || m.moves.some((x) => x.p === 0)) continue;
      const open = Game.current();
      if (open && open.id === m.id) { markSeen(key); continue; }
      /* You're on the friend screen waiting for them: straight to the board. */
      if (waiting.has(m.id) && Shell.current() === 'play') { waiting.delete(m.id); markSeen(key); Game.open(m); return null; }
      if (!waiting.has(m.id) && Date.now() - m.joinedAt > FRESH) continue;
      return { key, match: m, title: L.clean(m.guest.name) + ' joined your game', ok: 'Play', act: () => Game.open(m) };
    }
    return null;
  }

  /* A match that ended while you weren't on its board (they gave up, or made the last move): collect it now. */
  function collect() {
    const open = Game.current();
    (games || []).forEach((m) => {
      if (m.status !== 'done' || m.pending || (open && open.id === m.id) || doc.body.dataset.route === 'closed') return;
      const w = global.MosjesLiveReward.claim(m);
      if (!w || !w.fresh || w.kind !== 'paid') return;
      const other = L.clean((L.seat(m, who) === 0 ? m.guest : m.host).name);
      const how = w.result === 'win' ? 'You beat ' + other : w.result === 'loss' ? other + ' won' : 'A draw with ' + other;
      global.UI.toast(how + ': +' + w.paid + ' coins' + (w.packs ? ' and a pack' : ''));
    });
  }

  async function check() {
    if (!who || !games) return;
    collect();
    if (pop) {   // the invite was taken back while you were looking at it
      if (!games.some((m) => m.id === pop.match.id && m.status === pop.match.status)) global.MosjesConfirm.close();
      return;
    }
    if (!free()) return;
    const item = next();
    if (!item) return;
    const at = global.location.hash;
    pop = item;
    const yes = await global.MosjesConfirm.open({ title: item.title, ok: item.ok, cancel: 'Not now' });
    pop = null;
    if (!yes && global.location.hash !== at) return;   // you left the screen: ask again on the next one
    markSeen(item.key);
    if (yes) item.act();
  }

  function arrived(list) {
    games = list;
    const open = new Set();
    list.forEach((m) => {
      if (m.status !== 'open' || m.players[0] !== who) return;
      waiting.add(m.id); open.add(m.id);
      if (m.players[1]) asked.set(m.id, m.toName);
    });
    asked.forEach((name, id) => {
      if (open.has(id)) return;
      asked.delete(id);
      if (!list.some((m) => m.id === id) && !Store.cancelled(id)) global.UI.toast(L.clean(name) + ' can’t play now.');
    });
    listeners.forEach((changed) => changed());
    check();
  }

  function end() {
    if (stop) stop();
    timers.forEach((t) => global.clearInterval(t));
    timers = []; stop = null; games = null; who = null; waiting.clear(); asked.clear();
    if (pop) global.MosjesConfirm.close();
  }
  function start(uid) {
    end();
    who = uid;
    stop = Store.mine(arrived, () => {});
    timers = [global.setInterval(beat, BEAT), global.setInterval(check, LOOK)];
    beat();
  }
  function screenChanged() {
    const uid = Store.ready() && Save.me() && doc.body.dataset.route !== 'closed' ? Store.uid() : null;
    if (uid === who) { check(); return; }
    if (uid) start(uid); else end();
  }

  new global.MutationObserver(screenChanged).observe(doc.body, { attributes: true, attributeFilter: ['data-route'] });
  doc.addEventListener('visibilitychange', () => { beat(); check(); });

  global.MosjesLiveWatch = { games: () => games, listen: (changed) => { listeners.add(changed); return () => listeners.delete(changed); } };
})(window, window.Shell, window.MosjesSave, window.MosjesLiveRules, window.MosjesLiveStore, window.MosjesLiveSide, window.MosjesLiveActions, window.MosjesLiveGame);
