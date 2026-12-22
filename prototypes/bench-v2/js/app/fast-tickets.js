/* Bench v2: fast tickets for the 10-minute grader (Gandalf, 21 Dec 2026). 1 ticket = 1 card graded in 10 minutes, no coins.
   €1 = 25 tickets (js/market/config.js tickets), paid with Gandalf's free ING/Tikkie link: the game can't see that payment,
   so the player's tap files a request and Gandalf presses Paid on his own Slab Vault once the money is in his bank app.
   While tickets.url is empty nobody can buy (Fast then says so). Store: js/app/ticket-store.js. Looks: css/fast-tickets.css.
   MosjesTickets.left() (null = not read yet) · load() · use() · row() + mount(el) on the vault · buy(). */
(function (global, Shell, Save) {
  'use strict';
  const St = () => global.MosjesTicketStore, T = () => global.MosjesMarketConfig.tickets, esc = Shell.esc;
  let left = null;
  const Sp = () => global.MosjesSpliff;
  /* Off: no ticket button and no tickets row anywhere (21 Dec). On with T().on, or once a spliff can be bought (22 Dec). */
  const on = () => !!T().on || !!(Sp() && Sp().on());
  const url = () => (/^https:\/\//.test(String(T().url || '').trim()) ? T().url.trim() : '');
  const admin = () => (Save.mode === 'cloud' ? !!(Save.cloud && Save.cloud.isAdmin && Save.cloud.isAdmin())
    : !!((global.MosjesMarketDev && global.MosjesMarketDev.on()) || (global.MosjesGodmode && global.MosjesGodmode.on())));
  const word = (n) => n + ' fast ticket' + (n === 1 ? '' : 's');
  function show() { document.querySelectorAll('[data-tickets-left]').forEach((s) => { s.textContent = left == null ? '' : String(left); }); }
  async function load() {
    const t = await St().read();
    if (t) { left = Math.max(0, t.bought - t.used); show(); }
    return left;
  }
  async function use() {
    const r = await St().use();
    if (!r.error && left != null) left = Math.max(0, left - 1);
    show();
    return r;
  }
  /* "Buy tickets": Pay opens the bank link in a new tab and already sends the request; Done ("I paid", 21 Dec: it did nothing
     when the player paid in the bank app without Pay) sends it too, waits until it is saved and says so. Close: nothing. */
  async function buy() {
    if (Sp() && Sp().on()) { Sp().open(); return { spliff: true }; }   // 22 Dec: tickets come from a spliff
    const link = url(), t = T();
    if (!link) return { error: 'Fast tickets are not for sale yet.' };
    let filed = false;
    const yes = await global.MosjesConfirm.open({ title: word(t.per) + ' for €' + t.euros, ok: 'Done', cancel: 'Close',
      html: '<p class="ft-how">Pay €' + t.euros + ', then Gandalf adds your tickets.</p>' +
        '<a class="btn primary big ft-pay" href="' + esc(link) + '" target="_blank" rel="noopener" data-ft-pay>Pay €' + t.euros + '</a>',
      onOpen: (el) => el.querySelector('[data-ft-pay]').addEventListener('click', () => { filed = true; St().ask(Save.me().name, t.euros); }) });
    if (!yes) return filed ? { asked: true } : null;
    const r = await St().ask(Save.me().name, t.euros);
    return r && r.error ? r : { asked: true, done: true };
  }
  /* The vault's row, inside the "Slab a card" row (no card of its own: 21 Dec, it stretched on wide screens): your tickets + Buy; for Gandalf, the requests waiting for his Paid. */
  const row = () => '<div class="ft-row" data-ft><p class="ft-have"><span class="ft-num" data-tickets-left>' + (left == null ? '' : left) + '</span>' +
    '<span class="ft-label">instant</span></p>' + (Sp() && Sp().on() ? '<button class="btn small" data-ft-buy title="' + (global.MosjesMarketConfig.spliff || {}).tickets + ' Instant gradings for a spliff">🌿 +' + (global.MosjesMarketConfig.spliff || {}).tickets + '</button>' : url() ? '<button class="btn" data-ft-buy>Buy ' + T().per + ' for €' + T().euros + '</button>' : '') +
    '<ul class="ft-asks" data-ft-asks hidden></ul></div>';
  async function asks(el) {
    const box = el.querySelector('[data-ft-asks]');
    if (!box || !admin()) return;
    const list = await St().asks();
    if (!box.isConnected) return;
    box.innerHTML = list.map((a) => '<li><span>' + esc(a.name) + ' · €' + a.euros + '</span><button class="btn small primary" data-ft-paid="' + esc(a.uid) + '" data-euros="' + a.euros + '">Paid</button></li>').join('');
    box.hidden = !list.length;
  }
  function toast(text) {
    const t = document.getElementById('toast');
    if (t) { t.textContent = text; t.hidden = false; setTimeout(() => { t.hidden = true; }, 5000); }
  }
  function mount(el) {
    const sec = el.querySelector('[data-ft]');
    if (!sec) return;
    load(); asks(el);
    sec.onclick = async (ev) => {
      const b = ev.target.closest('[data-ft-buy],[data-ft-paid]');
      if (!b) return;
      if (b.dataset.ftBuy != null) {
        const r = await buy();
        if (r && (r.error || r.done)) toast(r.error || 'Sent. Gandalf adds your tickets once he sees your €' + T().euros + '.');
        if (r && r.asked) asks(el);
        return;
      }
      b.disabled = true;
      const r = await St().paid(b.dataset.ftPaid, +b.dataset.euros);
      if (r.error) b.disabled = false;
      load(); asks(el);
    };
  }
  global.MosjesTickets = { on, left: () => left, load, use, buy, row, mount, url, admin, word, reset: () => { left = null; } };
})(window, window.Shell, window.MosjesSave);
