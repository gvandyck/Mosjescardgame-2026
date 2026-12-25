/* Bench v2: your autograph at the Weekend Trader, #trader-sign: try your name on a slab with a silver or gold pen →
   "Sure?" (it stays for good) → signed. Rules: js/app/signing.js; the weekend's count is the Market's.
   MosjesTraderSign.open(). */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const M = () => global.MarketService;
  const S = () => global.MosjesSlabs;
  const T = () => global.MosjesTrader;
  const FRESH = () => ({ step: 'try', id: null, ink: 'silver', info: null, made: null, msg: '', busy: false });
  let st = FRESH();

  const price = () => st.info.prices[st.ink];
  /* Why this slab can't be signed with this pen right now, in the button's words ('' = it can). */
  function why(p, s) {
    if (!st.info.open) return 'He is not in town';
    if (!st.info.left) return 'No autographs left this weekend';
    if (!s) return 'Pick a slab';
    if (s.signedBy) return 'This slab is already signed';
    if (s.listing) return 'Cancel the listing first';
    if (global.MosjesObbyName && global.MosjesObbyName.is(p.name)) return 'That name can not be signed';
    if (!T().nameDraws(p.name) || !T().signable(p, s)) return 'You need a name to sign';
    if (p.coins < price()) return 'You need ' + T().num(price() - p.coins) + ' more';
    return '';
  }

  const pen = (ink, name) => '<button class="tr-pen ' + ink + (st.ink === ink ? ' on' : '') + '" data-ink="' + ink + '" aria-pressed="' + (st.ink === ink) + '"><i aria-hidden="true"></i><span><b>' +
    name + '</b>' + T().num(st.info.prices[ink]) + '</span></button>';

  function tryView(p) {
    const s = p.slabs.find((x) => x.id === st.id), no = why(p, s);
    /* The pens and the button stick to the top while you scroll a long vault (css .tr-dock). */
    return (st.msg ? '<p class="mk-msg" role="status">' + esc(st.msg) + '</p>' : '') +
      '<div class="tr-sign"><div class="tr-try">' + (s ? S().slab(T().signable(p, s) ? T().preview(s, st.ink) : s, { width: 'var(--tr-big)', holo: true }) : '') + '</div>' +
      '<div class="tr-side"><div class="tr-dock"><div class="tr-pens">' + pen('silver', 'Silver') + pen('gold', 'Gold') + '</div>' +
      '<button class="btn primary big" data-next' + (no ? ' disabled' : '') + '>' + (no || 'Sign for ' + T().num(price())) + '</button></div>' +
      '<section class="glass tr-panel"><div class="tr-vault">' + p.slabs.slice().sort((a, b) => b.at - a.at).map((x) => {
        const not = x.signedBy ? 'Signed' : x.listing ? 'For sale' : '';
        return '<button class="tr-pk' + (x.id === st.id ? ' on' : '') + (T().signable(p, x) ? '' : ' dim') + '" data-slab="' + esc(x.id) + '" aria-pressed="' + (x.id === st.id) + '" aria-label="' +
          esc(global.MosjesMarketUI.cardName(x.cardId) + ', grade ' + x.grade + (x.signedBy ? ', already signed' : x.listing ? ', listed for players' : '')) + '">' +
          S().slab(x, { width: 'var(--tr-pk)' }) + T().noTag(x) + (not ? '<span>' + not + '</span>' : '') + '</button>';
      }).join('') + '</div></section></div></div>';
  }

  function sureView(p) {
    const s = p.slabs.find((x) => x.id === st.id);
    return '<div class="tr-mid">' + S().slab(T().preview(s, st.ink), { width: 'var(--tr-big)' }) +
      '<p class="tr-warn">Your name goes on this slab for good. It stays when you sell it, and the sell price stays the same.</p>' +
      '<button class="btn primary big" data-write' + (st.busy ? ' disabled' : '') + '>' + (st.busy ? 'Writing…' : 'Write it in ' + st.ink + ' · ' + T().num(price())) + '</button>' +
      '<button class="btn big" data-back' + (st.busy ? ' disabled' : '') + '>Not now</button></div>';
  }

  const doneView = () => '<div class="tr-mid"><div class="tr-won">' + S().slab(st.made, { width: 'var(--tr-big)', holo: true }) + '</div>' +
    '<p class="tr-note">' + st.info.left + ' of ' + st.info.perWeek + ' left this weekend.</p><button class="btn primary big" data-done>Done</button></div>';

  const TITLE = { try: 'Sign a slab', sure: 'Sure?', done: 'Signed' };
  const draw = (el) => {
    const p = Save.me();
    el.innerHTML = T().page(TITLE[st.step], 'trader', st.step === 'sure' ? sureView(p) : st.step === 'done' ? doneView() : tryView(p));
    el.onclick = (ev) => click(el, ev);
    if (st.step === 'sure') T().arm(el, '[data-write], [data-back]');
  };

  async function render(el) {
    if (!st.info) {
      el.innerHTML = T().page(TITLE.try, 'trader', '<p class="mk-loading">Loading…</p>');
      const info = await M().signInfo(null);
      if (Shell.current() !== 'trader-sign') return;
      if (info.error || !info.open) return Shell.showNow('trader');   // replaces: Back never loops
      st.info = info;
      const p = Save.me(), free = p.slabs.filter((s) => T().signable(p, s));
      const first = free.find((s) => s.id === (p.slabVault || {}).featured) || free[0] || p.slabs[0];
      st.id = first ? first.id : null;
    }
    draw(el);
  }

  async function click(el, ev) {
    const b = ev.target.closest('button');
    if (!b || b.disabled || st.busy) return;
    const keep = b.dataset.slab ? '[data-slab="' + b.dataset.slab + '"]' : b.dataset.ink ? '[data-ink="' + b.dataset.ink + '"]' : null;
    if (b.dataset.slab) st.id = b.dataset.slab;
    if (b.dataset.ink) st.ink = b.dataset.ink;
    if (keep) {
      st.msg = '';
      const scroll = global.scrollY;
      draw(el);
      global.scrollTo(0, scroll);
      return el.querySelector(keep).focus({ preventScroll: true });
    }
    /* "Sure?" opens at the top, whole; "Not now" goes back to where you were in your vault. */
    if (b.hasAttribute('data-next')) { st.step = 'sure'; st.at = global.scrollY; draw(el); return global.scrollTo(0, 0); }
    if (b.hasAttribute('data-back')) { st.step = 'try'; draw(el); return global.scrollTo(0, st.at || 0); }
    if (b.hasAttribute('data-done')) return Shell.go('trader');
    if (!b.hasAttribute('data-write')) return;
    st.busy = true;
    draw(el);
    const out = await M().signSlab(st.id, st.ink);
    st.busy = false;
    if (out.error) {
      const info = await M().signInfo(null);   // someone else may have taken the last one
      if (!info.error) st.info = info;
      st.step = 'try';
      st.msg = out.error;
    } else {
      st.step = 'done';
      st.made = out.slab;
      st.info = Object.assign({}, st.info, { left: out.left });
    }
    if (Shell.current() === 'trader-sign') { draw(el); global.scrollTo(0, 0); }
  }

  Shell.route('trader-sign', { render, needsPlayer: true, leave() { if (!st.busy) st = FRESH(); } });
  global.MosjesTraderSign = {
    open() { st = FRESH(); Shell.go('trader-sign'); }
  };
})(window, window.Shell, window.MosjesSave);
