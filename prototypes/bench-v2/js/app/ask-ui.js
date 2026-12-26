/* Bench v2 "Ask for a card" on the screens (Gandalf, 26 Dec 2026; what an ask is: js/market/asks.js).
   MosjesAskUI.bars(most) = the banners "Gandoe is looking for …" for Home and Trades (the alert bar, css/alert-bar.css);
   own(asks) = your own asks on Trades, each with Take down; click(ev) = a tap on a banner opens the Swap picker with your copies of
   that card (js/app/swap-pick.js), true when it was one; open() = the box where you ask: a card, then grade, version and No. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const A = () => global.MosjesAsks;
  const U = () => global.MosjesMarketUI;
  const plain = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  /* Do you have exactly this, free to offer? */
  function have(a) {
    const p = Save.me(), W = global.MosjesSwap, now = global.MarketService.now();
    return (p.slabs || []).some((s) => A().fits(a, s) && !W.why(s, now)) ||
      global.MosjesCopies.list(p, a.cardId).some((copy) => A().fits(a, { cardId: a.cardId, copy }) && !W.whyCard(p, a.cardId, copy.uid));
  }
  const sub = (a, more) => [esc(A().text(a)), more].filter(Boolean).join(' · ');
  /* most: only so many (Home), the ones you have first. */
  function bars(most) {
    if (!A() || !Save.me()) return '';
    const all = A().others(), mine = most ? all.filter(have) : [];
    return (most ? mine.concat(all.filter((a) => mine.indexOf(a) < 0)).slice(0, most) : all).map((a) => U().bar('ask', 'button', 'data-ask="' + esc(a.id) + '"',
      esc(a.name) + ' is looking for ' + esc(U().cardName(a.cardId)), sub(a, have(a) ? '<em>You have it</em>' : ''))).join('');
  }
  const own = (asks) => asks.map((a) => '<section class="glass mk-banner ask" aria-label="Your ask"><b>You are looking for ' + esc(U().cardName(a.cardId)) + '</b><span>' + sub(a) +
    '<button class="btn small" data-ask-drop="' + esc(a.id) + '">Take down</button></span></section>').join('');
  const button = (asks) => '<button class="btn big" data-ask-new' + (asks.length < A().most() ? '>Ask for a card' : ' disabled>' + A().most() + ' asks up') + '</button>';
  function click(ev) {
    const b = ev.target.closest('[data-ask]');
    if (!b) return false;
    const a = A().others().find((x) => x.id === b.dataset.ask);
    if (a) global.MosjesSwapPick.give(a);
    return true;
  }

  /* ---------- the box ---------- */
  /* on: the chosen value, or a list of them. */
  const chips = (label, key, list, on) => '<div><p class="ask-k">' + label + '</p><div class="ask-chips" role="group" aria-label="' + label + '">' + list.map(([v, t]) =>
    '<button type="button" class="chip" data-ask-' + key + '="' + v + '" aria-pressed="' + [].concat(on).includes(v) + '">' + esc(t) + '</button>').join('') + '</div></div>';
  const face = (d, w) => global.MosjesCards.renderCard(d, { art: global.UI.art(d), width: w, finish: 'normal' });
  function cards(q) {
    const words = plain(q).split(/\s+/).filter(Boolean);
    const list = ((global.MOSJES_DECK && global.MOSJES_DECK.cards) || []).filter((c) => c.id !== 'the-protector' && words.every((w) => plain(U().cardName(c.id)).includes(w)));
    return list.length ? list.map((c) => '<button type="button" class="ask-pick" data-ask-card="' + esc(c.id) + '">' + face(c, 'var(--ask-w)') + '<span>' + esc(U().cardName(c.id)) + '</span></button>').join('')
      : '<p class="ask-none">No card with that name.</p>';
  }
  const LAST = 4, NUMS = [[0, 'Any'], [1, '1'], [2, '2'], [3, '3'], [LAST, String(LAST)]];
  async function open() {
    const o = { cardId: null, grade: 'any', finish: [], no: 0 };
    let q = '';
    const yes = await global.MosjesConfirm.open({ title: 'Ask for a card', ok: 'Ask', html: '<div class="ask-body"></div>', onOpen(el) {
      el.classList.add('ask-pop');
      const body = el.querySelector('.ask-body'), ok = el.querySelector('[data-c=yes]');
      function draw() {
        ok.disabled = !o.cardId;
        if (!o.cardId) {
          body.innerHTML = '<label class="mk-search"><span aria-hidden="true">⌕</span><input type="search" data-ask-q value="' + esc(q) + '" placeholder="Search cards" aria-label="Search cards" autocomplete="off"></label>' +
            '<div class="ask-cards">' + cards(q) + '</div>';
          return;
        }
        const d = global.MosjesEngine.def(o.cardId), names = global.MosjesCopies.NAMES;
        body.innerHTML = '<div class="ask-one">' + face(d, '96px') + '<p><b>' + esc(U().cardName(o.cardId)) + '</b><button type="button" class="btn small" data-ask-other>Other card</button></p></div>' +
          chips('Grade', 'grade', A().GRADES, o.grade) + chips('Version, one or more', 'finish', [['any', 'Any']].concat(A().FINISHES.map((f) => [f, names[f]])), o.finish.length ? o.finish : 'any') +
          '<div class="ask-no">' + chips('No. (only 10s have one)', 'num', NUMS, o.no) + '<input type="number" inputmode="numeric" min="1" max="' + A().MAX_NO + '" step="1" placeholder="Other" aria-label="Other No." value="' + (o.no > LAST ? o.no : '') + '" data-ask-no></div>';
      }
      /* Only a 10 has a No.: picking one makes the ask a 10, a lower grade drops it. */
      function number(n) { o.no = n; if (n) o.grade = '10'; }
      body.addEventListener('input', (ev) => {
        if (ev.target.matches('[data-ask-q]')) { q = ev.target.value; body.querySelector('.ask-cards').innerHTML = cards(q); }
        if (ev.target.matches('[data-ask-no]')) {   // no redraw: the cursor stays
          number(Math.min(A().MAX_NO, Math.max(0, Math.floor(+ev.target.value || 0))));
          body.querySelectorAll('[data-ask-num]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.askNum === o.no)));
          body.querySelectorAll('[data-ask-grade]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.askGrade === o.grade)));
        }
      });
      body.addEventListener('click', (ev) => {
        const b = ev.target.closest('button');
        if (!b) return;
        const x = b.dataset;
        if (x.askCard) o.cardId = x.askCard;
        else if (b.hasAttribute('data-ask-other')) o.cardId = null;
        else if (x.askNum) number(+x.askNum);
        else if (x.askGrade) { o.grade = x.askGrade; if (o.grade !== '10') o.no = 0; }
        else if (x.askFinish === 'any') o.finish = [];
        else if (x.askFinish) o.finish = o.finish.includes(x.askFinish) ? o.finish.filter((f) => f !== x.askFinish) : o.finish.concat(x.askFinish);
        draw();
        const again = x.askGrade ? '[data-ask-grade="' + x.askGrade + '"]' : x.askFinish ? '[data-ask-finish="' + x.askFinish + '"]' : x.askNum ? '[data-ask-num="' + x.askNum + '"]' : o.cardId ? '[data-ask-grade]' : '[data-ask-q]';
        body.querySelector(again).focus({ preventScroll: true });
      });
      draw();
    } });
    if (!yes || !o.cardId) return null;
    const r = await A().put(o);
    global.MosjesMarketScreens.say(r.error || 'Your friends see it on Home and on Trades.');
    return r;
  }

  global.MosjesAskUI = { bars, own, button, click, open };
})(window, window.Shell, window.MosjesSave);
