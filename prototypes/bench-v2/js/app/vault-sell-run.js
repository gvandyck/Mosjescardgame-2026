/* Bench v2: selling or listing several slabs from the Slab Vault, one after the other (Gandalf, 19 Dec 2026).
   Each slab goes through the SAME one-slab move as before: MarketService.quickSell(id) or .listForPlayers(id, price),
   each one Firestore transaction (all of it or nothing), so a slab is never paid twice or lost. A panel shows how far it
   is (like the bulk card sale, js/app/sell-run.js) and the browser asks before the page closes. What still has to go is
   kept in this tab (sessionStorage): after a reload the rest goes by itself; a slab that already went is no longer in the
   vault (sold) or already has its listing, so it is skipped. The first move that fails stops the queue, with its plain
   message ("too busy right now" when the free daily limit is used up): the slabs not done yet stay in your vault.
   MosjesVaultSellRun.run(kind 'shop'|'market', items [{ id, price? }]) → { kind, done, total, coins, error? }; .text(r); .resume(). */
(function (global) {
  'use strict';
  const KEY = 'mosjes.vault-selling', FRESH = 15 * 60 * 1000, SLOW = 8000;
  const Save = () => global.MosjesSave, M = () => global.MarketService;
  const me = () => { const p = Save().current && Save().current(); return p ? p.id : null; };
  const num = (n) => (global.MosjesMarketUI ? global.MosjesMarketUI.num(n) : String(n));
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const slabs = (n) => '<b>' + n + '</b> ' + (n === 1 ? 'slab' : 'slabs');
  let running = null;

  const keep = (kind, items) => { try { global.sessionStorage.setItem(KEY, JSON.stringify({ who: me(), at: Date.now(), kind, items })); } catch (e) { /* private mode */ } };
  const drop = () => { try { global.sessionStorage.removeItem(KEY); } catch (e) { /* ignore */ } };
  const kept = () => { try { return JSON.parse(global.sessionStorage.getItem(KEY)); } catch (e) { return null; } };
  const hold = (ev) => { ev.preventDefault(); ev.returnValue = ''; };

  function panel(kind, total) {
    const el = document.createElement('div');
    el.className = 'st-sure mk-confirm sell-run vs-run';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', kind === 'shop' ? 'Selling your slabs' : 'Listing your slabs');
    el.innerHTML = '<section class="glass" tabindex="-1"><h3>' + (kind === 'shop' ? 'Selling your slabs…' : 'Listing your slabs…') + '</h3><div class="sr-bar"><i></i></div>' +
      '<p class="sr-n"></p><p class="bulk-note">Keep the game open.</p></section>';
    const note = el.querySelector('.bulk-note');
    let slow = null;
    const show = (r) => {
      note.textContent = 'Keep the game open.';
      clearTimeout(slow); slow = setTimeout(() => { note.textContent = 'Still waiting for the server… Keep the game open.'; }, SLOW);
      const of = r.total == null ? total : r.total;
      el.querySelector('i').style.transform = 'scaleX(' + (of ? r.done / of : 0) + ')';
      el.querySelector('.sr-n').innerHTML = '<b>' + r.done + '</b> of ' + of + ' slabs' + (kind === 'shop' ? ' · <b>' + num(r.coins) + '</b> coins' : '');
    };
    show({ done: 0, coins: 0 });
    return { el, show, stop: () => clearTimeout(slow) };
  }

  /* One slab: still to do? (after a reload it may already have gone) */
  function todo(kind, x) {
    const s = (Save().me().slabs || []).find((y) => y.id === x.id);
    return !!s && !(kind === 'market' && s.listing);
  }
  async function go(kind, items) {
    const r = { kind, done: 0, total: items.length, coins: 0 }, ui = panel(kind, items.length);
    const late = setTimeout(() => { document.body.appendChild(ui.el); ui.el.firstChild.focus({ preventScroll: true }); }, 250);
    keep(kind, items);
    global.addEventListener('beforeunload', hold);
    try {
      for (let i = 0; i < items.length; i++) {
        const x = items[i];
        if (todo(kind, x)) {
          const a = kind === 'shop' ? await M().quickSell(x.id) : await M().listForPlayers(x.id, x.price);
          if (a.error) { r.error = a.error; break; }
          r.coins += a.coins || 0;
          r.done++;
        } else r.total--;   // gone meanwhile (another tab): not counted as sold by this run
        keep(kind, items.slice(i + 1));   // a reload now only does the rest
        ui.show(r);
      }
      return r;
    } finally {
      drop();
      global.removeEventListener('beforeunload', hold);
      clearTimeout(late); ui.stop(); ui.el.remove();
    }
  }
  function run(kind, items) {
    if (running) return Promise.resolve({ kind, done: 0, total: items.length, coins: 0, error: 'Your last sale is still going. Wait a moment.' });
    running = go(kind, items).finally(() => { running = null; });
    return running;
  }

  /* The line after it (HTML: only numbers and our own words, the error escaped). */
  function text(r) {
    const head = !r.done ? '' : r.kind === 'shop' ? 'Sold ' + slabs(r.done) + ' for <b>' + num(r.coins) + ' coins</b>.' : 'Listed ' + slabs(r.done) + ' on the Market.';
    if (!r.error) return head;
    const left = r.total - r.done;
    return (head ? head + ' ' : '') + 'Stopped: ' + esc(r.error) + (left ? ' ' + (left === 1 ? 'The other slab is' : 'The other ' + left + ' slabs are') + ' still in your vault.' : '');
  }

  /* After a reload: do what had not gone yet. */
  async function resume() {
    const k = !running && me() ? kept() : null;
    if (!k) return null;
    if (k.who !== me() || !Array.isArray(k.items) || (k.kind !== 'shop' && k.kind !== 'market') || Date.now() - k.at > FRESH) { drop(); return null; }
    const items = k.items.filter((x) => todo(k.kind, x));
    if (!items.length) { drop(); return null; }
    const r = await run(k.kind, items);
    const t = document.getElementById('toast');
    if (t) { t.innerHTML = (r.error ? '' : 'Finished after the reload: ') + text(r); t.hidden = false; setTimeout(() => { t.hidden = true; }, 8000); }
    const S = global.Shell;
    if (S && ['slabs', 'dashboard'].indexOf(S.current()) >= 0) S.go(S.current());
    return r;
  }

  global.MosjesVaultSellRun = { run, text, resume, busy: () => !!running };
  if (Save().cloud && Save().cloud.onChange) Save().cloud.onChange(() => { if (!running && kept()) setTimeout(resume, 0); });
})(window);
