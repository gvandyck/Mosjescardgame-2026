/* Bench v2: what you see of the resale wait and the undo (7 Dec 2026; rules in js/market/buy-hold.js):
   "Can sell in 42 min" on a waiting slab, "Undo · 1:45" for 2 minutes after a buy, and the toast right after buying.
   One ticker keeps every countdown on screen live; any [data-undo] button anywhere takes that buy back. */
(function (global, Shell) {
  'use strict';
  const B = () => global.MosjesBuyHold;
  const now = () => global.MarketService.now();
  const esc = Shell.esc;

  const waitText = (ms) => 'Can sell in ' + Math.max(1, Math.ceil(ms / 60000)) + ' min';
  const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /* A small label with the time left, gone by itself when the time is up. over: 'remove' (default) or 'redraw' the screen. */
  function wait(s, cls, over) {
    const left = B().waitLeft(s, now());
    return left ? '<span class="' + (cls || '') + '" data-wait="' + B().freeAt(s) + '" data-over="' + (over || 'remove') + '">' + waitText(left) + '</span>' : '';
  }
  /* A button that is off while the slab waits and becomes `label` when the time is up. */
  function button(s, attrs, label) {
    const left = B().waitLeft(s, now());
    return '<button ' + attrs + (left ? ' disabled data-wait="' + B().freeAt(s) + '" data-over="enable" data-label="' + esc(label) + '"' : '') + '>' + (left ? waitText(left) : esc(label)) + '</button>';
  }
  function undo(s, cls) {
    const left = B().undoLeft(s, now());
    return left ? '<button type="button" class="btn small bh-undo ' + (cls || '') + '" data-undo="' + esc(s.id) + '" data-until="' + s.undo.until + '">Undo · ' + clock(left) + '</button>' : '';
  }

  let timer = null;
  function closeToast() {
    clearTimeout(timer);
    const el = document.querySelector('.bh-toast');
    if (el) el.remove();
  }
  function toast(html, ms) {
    closeToast();
    const el = document.createElement('div');
    el.className = 'bh-toast glass';
    el.setAttribute('role', 'status');
    el.innerHTML = html + '<button type="button" class="bh-x" data-do="bh-close" aria-label="Close">×</button>';
    document.body.appendChild(el);
    timer = setTimeout(closeToast, ms);
  }
  /* Right after a buy: "Bought … Undo". The Undo stays on the slab for the rest of the 2 minutes. */
  function bought(slab) {
    const b = slab && undo(slab, '');
    if (b) toast('<span>Bought! Wrong one?</span>' + b, 12000);
  }

  async function run(btn) {
    btn.disabled = true;
    const r = await global.MarketService.undoBuy(btn.dataset.undo);
    if (global.MosjesMarketLook) global.MosjesMarketLook.close();
    Shell.showNow(Shell.current());
    toast('<span>' + (r.error ? esc(r.error) : 'Undone. You got ' + global.MosjesMarketUI.num(r.coins) + ' coins back.') + '</span>', 5000);
  }
  document.addEventListener('click', (ev) => {
    const u = ev.target.closest('[data-undo]');
    if (u) { ev.preventDefault(); ev.stopPropagation(); run(u); return; }
    if (ev.target.closest('[data-do=bh-close]')) { ev.stopPropagation(); closeToast(); }
  }, true);

  setInterval(() => {
    const waits = document.querySelectorAll('[data-wait]'), undos = document.querySelectorAll('[data-until]');
    if (!waits.length && !undos.length) return;
    const t = now();
    let redraw = false;
    waits.forEach((el) => {
      const left = +el.dataset.wait - t;
      if (left > 0) { const text = waitText(left); if (el.textContent !== text) el.textContent = text; return; }
      const over = el.dataset.over;
      el.removeAttribute('data-wait');
      if (over === 'redraw') redraw = true;
      else if (over === 'enable') { el.disabled = false; el.textContent = el.dataset.label; }
      else el.remove();
    });
    undos.forEach((el) => {
      const left = +el.dataset.until - t;
      if (left > 0) { el.textContent = 'Undo · ' + clock(left); return; }
      const box = el.closest('.bh-toast');
      if (box) closeToast(); else el.remove();
    });
    if (redraw) Shell.showNow(Shell.current());
  }, 500);

  global.MosjesBuyUI = { wait, button, undo, bought, closeToast };
})(window, window.Shell);
