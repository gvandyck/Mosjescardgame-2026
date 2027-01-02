/* Bench v2: a trade offer from a player shows a glass card at the bottom of every page (Gandalf, 1 Jan 2027: "when a new
   deal/offer has been made by a player, give the other player a notification (the glossy card at the bottom). i keep missing
   it"). An offer on what you have up, a counter offer, or a friend who has the card you asked for and says what they want.
   - It stays until you look (View), close it, or the offer is gone. Closed = not again for that offer, on this device.
   - Never in a battle: it waits. On a pack or a casino table it goes away by itself (SHORT) and is back on the next page.
   - On Trades nothing shows: that page has the offers, and marks them seen.
   Online it follows the live copy (js/market/fire-mirror.js) and only asks for the offers when something new is in it;
   on this device (?local) it looks on every page. What counts as waiting for you: MosjesSwapUI.waiting. Look: css/offer-alert.css. */
(function (global, Shell, Save) {
  'use strict';
  const doc = global.document, esc = Shell.esc;
  const F = () => global.MosjesFire;
  const SHORT = 12000, KEPT = 50, KEY = 'mosjes.offersClosed';
  const HIDE = ['game', 'login', 'starter', 'closed', 'market-swap'], BUSY = ['packs', 'casino'];
  const on = (names) => { const r = String(Shell.current() || ''); return names.some((n) => r === n || r.indexOf(n + '/') === 0 || r.indexOf(n + '-') === 0); };
  const online = () => Save.mode === 'cloud';
  const me = () => (online() ? Save.cloud.uid() : (Save.current() || {}).id) || null;

  let list = [], bar = null, drawn = '', who = null, last = null, rested = false, timer = null, turn = 0;
  function closed() { try { return JSON.parse(global.localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  let shut = closed();
  function close() {
    shut = list.map((q) => q.key).concat(shut).slice(0, KEPT);
    try { global.localStorage.setItem(KEY, JSON.stringify(shut)); } catch (e) { /* private mode: until the next load */ }
    draw();
  }

  /* ---------- drawing ---------- */
  function html(l) {
    const q = l[0], one = l.length === 1, names = Array.from(new Set(l.map((x) => x.who)));
    return '<span class="of-pic">' + global.MosjesSwapUI.slab(q.about, '40px') + '</span>' +
      '<span class="of-t"><b>' + (one ? q.title : l.length + ' offers for you') + '</b><small>' +
      (one ? esc(q.say) : 'From ' + esc(names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0])) + '</small></span>' +
      '<button type="button" class="btn small primary" data-of="see">View</button><button type="button" class="nv-x" data-of="close" aria-label="Close">×</button>';
  }
  /* On a pack or a casino table: away after a while, until the next page. Counted from the page or from a new offer. */
  function rest() {
    global.clearTimeout(timer);
    if (bar && on(BUSY)) timer = global.setTimeout(() => { rested = true; draw(); }, SHORT);
  }
  function draw() {
    const l = on(HIDE) || rested ? [] : list.filter((q) => shut.indexOf(q.key) < 0), sig = l.map((q) => q.key).join();
    if (sig === drawn) return;
    drawn = sig;
    if (!l.length) { if (bar) bar.remove(); bar = null; return; }
    if (!bar) {
      bar = doc.createElement('div');
      bar.className = 'of-bar';
      bar.setAttribute('role', 'status');
      doc.body.appendChild(bar);
    }
    bar.innerHTML = html(l);
    bar.onclick = (ev) => {
      const b = ev.target.closest('[data-of]');
      if (!b) return;
      if (b.dataset.of === 'close') return close();
      global.MosjesSwapUI.show(l[0].id);
    };
    rest();
  }

  /* ---------- what waits ---------- */
  /* Everything in the live copy that may be for you, and which of it you have seen: only a change here asks for the offers. */
  function signature() {
    const f = F(), W = global.MosjesSwap, K = global.MosjesSwapCounter, seen = (f.me && f.me.seen) || {};
    return f.swapIn.filter((o) => o.status === 'open' && o.turn !== 'from').map(W.seenKey)
      .concat(f.swapOut.filter((o) => o.status === 'open' && o.turn === 'from').map(K.askKey),
        f.swapPosts.filter((p) => p.status === 'open' && K.wishOf(p, f.uid)).map(global.MosjesAsks.seenKey)).filter((k) => !seen[k]).join();
  }
  async function look() {
    const id = me();
    if (id !== who) { who = id; last = null; list = []; draw(); }
    if (!id || !Save.current()) return;
    if (online()) {
      if (F().uid !== id || F().paused) return;
      const s = signature();
      if (s === last) return;
      last = s;
      if (!s) { list = []; draw(); return; }
    }
    const mine = ++turn;
    const d = await global.MarketService.getSwaps();
    if (mine !== turn || me() !== id) return;
    if (d.error) { last = null; return; }   // asked again at the next change
    list = global.MosjesSwapUI.waiting(d, null).list.filter((q) => q.isNew);
    draw();
  }
  const safe = () => look().catch((e) => { last = null; console.warn('[offers]', e); });

  /* A page opened straight away (not Home) has no live copy yet: start the small one. Not while the game is closed. */
  function listen() {
    if (!online() || !me() || !Save.current() || Save.cloud.shut() || F().uid === me()) return;
    F().light().then(safe, () => null);
  }
  function routed() { rested = false; draw(); rest(); listen(); if (!online()) safe(); }

  if (F()) F().onChange(safe);
  new global.MutationObserver(routed).observe(doc.body, { attributes: true, attributeFilter: ['data-route'] });
})(window, window.Shell, window.MosjesSave);
