/* Bench v2: the "Sell bulk" popup (Gandalf, 9 Dec 2026). Logic: js/app/sell-bulk.js. Looks: css/screens/sell-bulk.css.
   It is the shared confirm dialog (js/app/confirm.js) with three filters on top: Grade (up to ...), Card type, Finish.
   Every change shows at once how many cards and how many coins, and the list of exactly the cards that will go.
   It starts on the safe choice (8.5 and lower, plain Common). Picking 9 or better asks one more yes.
   MosjesSellBulkUI.open() resolves to { uids } (what the list showed) or null on Cancel. */
(function (global) {
  'use strict';
  const B = () => global.MosjesSellBulk, C = () => global.MosjesCopies;
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KINDS = [['mosje', 'Mosje'], ['piecie', 'Piecie'], ['place', 'Place'], ['snelle', 'Snelle'], ['energy', 'Energy']];
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  const num = (n) => global.MosjesMarketUI.num(n);   // 150.616: the Dutch thousands dot, like everywhere
  const sellFor = (n) => 'Sell for ' + num(n) + ' coins';   // the main button says what you get (Gandalf, 20 Dec)
  const cap = (g) => (g === Infinity ? 'Any grade' : 'Up to ' + g);

  /* The player's choice while the popup is open: a grade cap and the finishes and card types that are ticked. */
  function fresh(all) {
    return { maxGrade: B().SAFE.maxGrade, finishes: B().SAFE.finishes.slice(), kinds: all.kinds.slice() };
  }
  const chip = (attr, val, label, on) => '<button type="button" class="bulk-chip' + (on ? ' on' : '') + '" ' + attr + '="' + esc(val) + '" aria-pressed="' + on + '">' + esc(label) + '</button>';
  const group = (title, chips) => '<div class="bulk-group"><p class="bulk-label">' + title + '</p><div class="bulk-chips">' + chips + '</div></div>';

  function open() {
    const Confirm = global.MosjesConfirm, p = global.MosjesSave.me(), spare = B().spare(p);
    /* Only the choices that exist in this collection (a finish or type you have no spare copy of would only be clutter). */
    const has = { kinds: KINDS.filter((k) => spare.some((x) => x.kind === k[0])), finishes: C().FINISHES.filter((f) => f === 'normal' || spare.some((x) => x.finish === f)) };
    const all = { kinds: has.kinds.map((k) => k[0]) };
    const st = fresh(all);
    /* Foils you own but have no spare copy of get no chip, so one line says why (Gandalf, 30 Dec), the rarest first. */
    const owned = global.MOSJES_DECK.cards.flatMap((c) => C().list(p, c.id));
    const stays = C().FINISHES.filter((f) => has.finishes.indexOf(f) < 0).map((f) => ({ name: C().NAMES[f], n: owned.filter((c) => c.finish === f).length })).filter((f) => f.n).reverse();
    const name = {}, number = {};
    global.MOSJES_DECK.cards.forEach((c) => { name[c.id] = global.MosjesMarketUI.cardName(c.id); number[c.id] = c.number || 0; });
    let cur = [];   // what the list shows right now: the only thing a yes can sell

    const filter = () => ({ maxGrade: st.maxGrade, finishes: st.finishes, kinds: st.kinds.length === all.kinds.length ? null : st.kinds });
    const chips = () =>
      group('Grade', B().GRADE_CAPS.map((g) => chip('data-grade', g, cap(g), st.maxGrade === g)).join('')) +
      (has.kinds.length > 1 ? group('Card type', has.kinds.map((k) => chip('data-kind', k[0], k[1], st.kinds.indexOf(k[0]) >= 0)).join('')) : '') +
      (has.finishes.length > 1 ? group('Finish', has.finishes.map((f) => chip('data-finish', f, C().NAMES[f], st.finishes.indexOf(f) >= 0)).join('')) : '');
    const stayLine = () => {
      if (!stays.length) return '';
      const names = stays.map((f) => f.name), last = names.pop(), one = stays.length === 1 && stays[0].n === 1;
      return '<p class="bulk-stay">Your ' + esc((names.length ? names.join(', ') + ' and ' : '') + last) + (one ? ' card stays: it' : ' cards stay: each') + ' is your best copy or in your deck.</p>';
    };
    const html = () => '<div class="bulk-body"><div class="bulk-filters">' + chips() + '</div>' + stayLine() +
      '<dl class="bulk-sum" aria-live="polite"><div><dt>Cards</dt><dd class="bulk-n"></dd></div><div class="get"><dt>You get</dt><dd class="bulk-coins"></dd></div></dl>' +
      '<p class="bulk-high" hidden></p><ul class="bulk-list" tabindex="0" aria-label="The cards that will be sold"></ul>' +
      '<p class="bulk-note">You always keep ' + esc(B().KEEP) + '.</p></div>';

    /* Redraw the numbers, the list and the buttons for the current choice. */
    function paint(el) {
      cur = B().picks(global.MosjesSave.me(), filter());
      const coins = cur.reduce((a, x) => a + x.coins, 0), high = cur.filter((x) => x.grade >= 9);
      const title = cur.length ? 'Sell ' + plural(cur.length, 'spare card', 'spare cards') + '?' : 'Nothing to sell yet';
      el.querySelector('h3').textContent = title;
      el.setAttribute('aria-label', title);
      el.querySelector('.bulk-n').textContent = cur.length;
      el.querySelector('.bulk-coins').textContent = num(coins);
      const warn = el.querySelector('.bulk-high');
      warn.hidden = !high.length;
      warn.textContent = high.length ? plural(high.length, 'card is', 'cards are') + ' 9 or better. You will be asked once more.' : '';
      const yes = el.querySelector('[data-c=yes]');
      yes.textContent = cur.length ? sellFor(coins) : 'Sell';
      yes.disabled = !cur.length;
      const rows = cur.slice().sort((a, b) => (number[a.id] - number[b.id]) || (C().FINISH_RANK[a.finish] - C().FINISH_RANK[b.finish]) || (a.grade - b.grade));
      el.querySelector('.bulk-list').innerHTML = rows.length ? rows.map((x) => '<li' + (x.grade >= 9 ? ' class="high"' : '') + '><span class="bl-name">' + esc(name[x.id] || x.id) +
        '</span><span class="bl-meta">' + esc(C().NAMES[x.finish] || x.finish) + ' · ' + x.grade + '</span><b class="bl-coins">' + x.coins + '</b></li>').join('')
        : '<li class="none">No card matches these choices.</li>';
    }
    function tap(el, ev) {
      const b = ev.target.closest('.bulk-chip');
      if (!b) return;
      const flip = (list, v) => { const i = list.indexOf(v); if (i >= 0) list.splice(i, 1); else list.push(v); };
      if (b.dataset.grade != null) st.maxGrade = +b.dataset.grade;
      else if (b.dataset.kind) flip(st.kinds, b.dataset.kind);
      else if (b.dataset.finish) flip(st.finishes, b.dataset.finish);
      el.querySelector('.bulk-filters').innerHTML = chips();   // redrawn with the new ticks; the tapped chip keeps the focus
      const f = el.querySelector('.bulk-chip' + (b.dataset.kind ? '[data-kind="' + b.dataset.kind + '"]' : b.dataset.finish ? '[data-finish="' + b.dataset.finish + '"]' : '[data-grade="' + b.dataset.grade + '"]'));
      if (f) f.focus({ preventScroll: true });
      paint(el);
    }

    async function run() {
      for (;;) {
        const yes = await Confirm.open({ title: 'Sell bulk', ok: 'Sell', html: html(),
          onOpen: (el) => { el.classList.add('bulk-pop'); el.addEventListener('click', (ev) => tap(el, ev)); paint(el); } });
        if (!yes) return null;
        const high = cur.filter((x) => x.grade >= 9);
        if (high.length) {
          const worth = high.reduce((a, x) => a + x.coins, 0), all = cur.reduce((a, x) => a + x.coins, 0);
          const sure = await Confirm.open({ title: 'Sell ' + plural(high.length, 'card', 'cards') + ' of 9 or better?', ok: sellFor(all),
            html: '<p class="bulk-sure">You sell <b>' + high.length + '</b> ' + (high.length === 1 ? 'card' : 'cards') + ' that ' + (high.length === 1 ? 'is' : 'are') +
              ' 9 or better, for <b class="bulk-sure-coins">' + num(worth) + '</b> coins.</p><p class="bulk-note">Good cards are worth slabbing. In total you sell ' +
              plural(cur.length, 'card', 'cards') + ' for <b>' + num(all) + '</b> coins.</p>' });
          if (!sure) continue;   // back to the popup with the same choices
        }
        return { uids: cur.map((x) => x.uid) };
      }
    }
    return run();
  }

  global.MosjesSellBulkUI = { open };
})(globalThis);
