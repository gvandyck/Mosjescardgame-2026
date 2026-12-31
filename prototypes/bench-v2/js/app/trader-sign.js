/* Bench v2: your autograph at the Weekend Trader, #trader-sign: write a text, pick a hand, drag it over the slab, silver or gold →
   "Sure?" → signed. A signed slab can be signed again for the same price, or its signature removed for free (step 'off'). The text, hands and dragging: js/app/sign-form.js; the slabs with their Sort and Show rows: js/app/sign-shelf.js.
   Rules: js/app/signing.js; the weekend's count is the Market's.
   MosjesTraderSign.open(slabId): that slab is picked already; without it, one is picked for you. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const M = () => global.MarketService;
  const S = () => global.MosjesSlabs;
  const T = () => global.MosjesTrader;
  const F = () => global.MosjesSignForm;
  const G = () => global.MosjesSigning;
  const FRESH = () => ({ look: null, step: 'try', id: null, ink: 'silver', info: null, made: null, msg: '', busy: false });
  let st = FRESH();

  const price = () => (st.info.free ? 0 : st.info.prices[st.ink]);
  const cost = () => (price() ? T().num(price()) : 'free');
  /* Why this slab can't be signed with this pen right now, in the button's words ('' = it can). */
  function why(p, s) {
    if (!st.info.open) return 'He is not in town';
    if (!st.info.left && !st.info.free) return 'No autographs left this weekend';
    if (!s) return 'Pick a slab';
    if (s.listing) return 'Cancel the listing first';
    if (F().ready(st.look)) return F().ready(st.look);
    if (p.coins < price()) return 'You need ' + T().num(price() - p.coins) + ' more';
    return '';
  }

  const pen = (ink, name) => '<button class="tr-pen ' + ink + (st.ink === ink ? ' on' : '') + '" data-ink="' + ink + '" aria-pressed="' + (st.ink === ink) + '"><i aria-hidden="true"></i><span><b>' +
    name + '</b>' + (st.info.free ? 'Free' : T().num(st.info.prices[ink])) + '</span></button>';

  const picked = (p) => p.slabs.find((x) => x.id === st.id);
  const tried = (s) => (T().signable(s) ? T().preview(s, st.ink, st.look) : s);
  const bigSlab = (s) => (s ? S().slab(tried(s), { width: 'var(--tr-big)', holo: true }) : '');
  const nextText = (p, s) => why(p, s) || (s.signedBy ? 'Sign again for ' : 'Sign for ') + cost();

  function tryView(p) {
    const s = picked(p), no = why(p, s);
    /* The pens and the button stick to the top while you scroll a long vault (css .tr-dock). */
    return (st.msg ? '<p class="mk-msg" role="status">' + esc(st.msg) + '</p>' : '') +
      '<div class="tr-sign"><div class="tr-stage"><div class="tr-try">' + bigSlab(s) + '</div><div class="tr-sizer">' + F().size(st.look) + '</div><p class="tr-note">Drag it where you want it</p></div>' +
      '<div class="tr-side"><div class="tr-write">' + F().field(st.look) + '<div class="tr-fonts" role="group" aria-label="Handwriting">' + F().hands(st.look) + '</div></div><div class="tr-dock"><div class="tr-pens">' + pen('silver', 'Silver') + pen('gold', 'Gold') + '</div>' +
      '<button class="btn primary big" data-next' + (no ? ' disabled' : '') + '>' + nextText(p, s) + '</button>' +
      (s && s.signedBy && T().signable(s) ? '<button class="btn" data-off>Remove signature · free</button>' : '') + '</div>' +
      global.MosjesSignShelf.html(p, st.id) + '</div></div>';
  }

  function sureView(p) {
    const s = picked(p), old = global.MosjesAutograph.who(s), v = global.MosjesLowNo.signed(T().preview(s, st.ink, st.look)), more = v && global.MosjesMarketUI.num(v);
    return '<div class="tr-mid">' + S().slab(T().preview(s, st.ink, st.look), { width: 'var(--tr-big)' }) +
      '<p class="tr-warn">' + (old ? 'This replaces “' + esc(old) + '” for good.' + (s.signedBy === 'obby' ? ' You can not write that one yourself.' : '') + ' The new one' : 'To change it later, you pay again. It') +
      ' stays when you sell the slab' + (more ? '. This is a No. 1: signed, it is worth ' + more + ' more.' : ', and the sell price stays the same.') + '</p>' +
      '<button class="btn primary big" data-write' + (st.busy ? ' disabled' : '') + '>' + (st.busy ? 'Writing…' : 'Write it in ' + st.ink + ' · ' + cost()) + '</button>' +
      '<button class="btn big" data-back' + (st.busy ? ' disabled' : '') + '>Not now</button></div>';
  }

  function offView(p) {
    const s = picked(p), dis = st.busy ? ' disabled' : '';
    return '<div class="tr-mid">' + S().slab(Object.assign({}, s, { signedBy: undefined, sign: undefined }), { width: 'var(--tr-big)' }) +
      '<p class="tr-warn">This removes “' + esc(global.MosjesAutograph.who(s)) + '” for good.' + (s.signedBy === 'obby' ? ' You can not write that one yourself.' : '') + '</p>' +
      '<button class="btn primary big" data-erase' + dis + '>' + (st.busy ? 'Removing…' : 'Remove · free') + '</button>' +
      '<button class="btn big" data-back' + dis + '>Not now</button></div>';
  }

  const doneView = () => '<div class="tr-mid"><div class="tr-won">' + S().slab(st.made, { width: 'var(--tr-big)', holo: true }) + '</div>' +
    '<p class="tr-note">' + st.info.left + ' of ' + st.info.perWeek + ' left this weekend.</p><button class="btn primary big" data-done>Done</button></div>';

  const TITLE = { try: 'Sign a slab', sure: 'Sure?', off: 'Sure?', done: 'Signed' };
  const draw = (el) => {
    const p = Save.me();
    el.innerHTML = T().page(TITLE[st.step], 'trader', st.step === 'sure' ? sureView(p) : st.step === 'off' ? offView(p) : st.step === 'done' ? doneView() : tryView(p));
    el.onclick = (ev) => click(el, ev);
    el.oninput = (ev) => { if (ev.target.matches('[data-text]')) typed(el, ev.target.value); else if (ev.target.matches('[data-size]')) sized(el, ev.target); };
    el.onkeydown = (ev) => { if (ev.key === 'Enter' && ev.target.matches('[data-text]')) ev.target.blur(); };   // closes a phone's keyboard
    if (st.step === 'try') hold(el);
    if (st.step === 'sure' || st.step === 'off') T().arm(el, '[data-write], [data-erase], [data-back]');
  };

  /* The autograph on the big slab can be dragged; only the autograph is drawn again, so the slab stays still under your hand. */
  function hold(el) {
    const s = picked(Save.me()), box = el.querySelector('.tr-try');
    if (!s || !T().signable(s)) return;
    F().grab(box, st.look, () => { const old = box.querySelector('.mk-box:not(.tr-grab-box)'); if (old) old.outerHTML = global.MosjesAutograph.html(tried(s)); });
  }
  /* You type: the field keeps its focus, everything that shows your text follows. */
  function typed(el, text) {
    const p = Save.me(), s = picked(p), next = el.querySelector('[data-next]');
    st.look.text = text;
    el.querySelector('.tr-try').innerHTML = bigSlab(s);
    el.querySelector('.tr-sizer').innerHTML = F().size(st.look);
    el.querySelector('.tr-fonts').innerHTML = F().hands(st.look);
    next.disabled = !!why(p, s);
    next.textContent = nextText(p, s);
    hold(el);
  }

  /* The slider: only the autograph is drawn again. */
  function sized(el, input) {
    const s = picked(Save.me()), box = el.querySelector('.tr-try'), old = box.querySelector('.mk-box:not(.tr-grab-box)'), handle = box.querySelector('.tr-grab-box');
    st.look.size = +input.value;
    input.style.setProperty('--at', (input.value - input.min) / (input.max - input.min));
    if (old) old.outerHTML = global.MosjesAutograph.html(tried(s));
    if (handle) handle.remove();
    hold(el);
  }

  async function render(el) {
    if (!st.info) {
      el.innerHTML = T().page(TITLE.try, 'trader', '<p class="mk-loading">Loading…</p>');
      const info = await M().signInfo(null);
      if (Shell.current() !== 'trader-sign') return;
      if (info.error || !info.open) return Shell.showNow('trader');   // replaces: Back never loops
      st.info = info;
      const p = Save.me(), can = p.slabs.filter(T().signable), bare = can.filter((s) => !s.signedBy), free = bare.length ? bare : can;
      st.look = F().fresh(p.name);
      const first = can.find((s) => s.id === st.id) || free.find((s) => s.id === (p.slabVault || {}).featured) || free[0] || p.slabs[0];
      st.id = first ? first.id : null;
    }
    draw(el);
  }

  async function click(el, ev) {
    const b = ev.target.closest('button');
    if (!b || b.disabled || st.busy) return;
    const chip = global.MosjesSignShelf.tap(b);
    if (chip) {   // only the slabs again; what you wrote and placed stays put
      el.querySelector('.tr-shelf').outerHTML = global.MosjesSignShelf.html(Save.me(), st.id);
      return el.querySelector('.tr-shelf ' + chip).focus({ preventScroll: true });
    }
    const keep = b.dataset.slab ? '[data-slab="' + b.dataset.slab + '"]' : b.dataset.ink ? '[data-ink="' + b.dataset.ink + '"]' : b.dataset.font ? '[data-font="' + b.dataset.font + '"]' : null;
    if (b.dataset.slab) st.id = b.dataset.slab;
    if (b.dataset.ink) st.ink = b.dataset.ink;
    if (b.dataset.font) st.look.font = b.dataset.font;
    if (keep) {
      st.msg = '';
      const scroll = global.scrollY;
      draw(el);
      global.scrollTo(0, scroll);
      return el.querySelector(keep).focus({ preventScroll: true });
    }
    /* "Sure?" opens at the top, whole; "Not now" goes back to where you were in your vault. */
    if (b.hasAttribute('data-next')) { st.msg = ''; st.step = 'sure'; st.at = global.scrollY; draw(el); return global.scrollTo(0, 0); }
    if (b.hasAttribute('data-off')) { st.msg = ''; st.step = 'off'; st.at = global.scrollY; draw(el); return global.scrollTo(0, 0); }
    if (b.hasAttribute('data-back')) { st.step = 'try'; draw(el); return global.scrollTo(0, st.at || 0); }
    if (b.hasAttribute('data-done')) return Shell.go('trader');
    if (b.hasAttribute('data-erase')) return erase(el);
    if (!b.hasAttribute('data-write')) return;
    st.busy = true;
    draw(el);
    const out = await M().signSlab(st.id, st.ink, Object.assign({ was: G().signedAt(picked(Save.me())) }, st.look));
    st.busy = false;
    if (out.error) {
      const info = await M().signInfo(null);   // someone else may have taken the last one
      if (!info.error) st.info = info;
      st.step = 'try';
      st.msg = out.error;
    } else {
      st.step = 'done';
      st.made = out.slab;
      st.info = Object.assign({}, st.info, { left: out.left, free: G().free(Save.me()) });
    }
    if (Shell.current() === 'trader-sign') { draw(el); global.scrollTo(0, 0); }
  }

  /* Off it goes, and you are back at the slabs, ready to sign it anew. */
  async function erase(el) {
    st.busy = true;
    draw(el);
    const out = await M().unsignSlab(st.id, G().signedAt(picked(Save.me())));
    st.busy = false;
    st.step = 'try';
    st.msg = out.error || '';
    if (!out.error) global.UI.toast('Signature removed.', 5000);
    if (Shell.current() === 'trader-sign') { draw(el); global.scrollTo(0, 0); }
  }

  Shell.route('trader-sign', { render, needsPlayer: true, leave() { if (!st.busy) st = FRESH(); } });
  global.MosjesTraderSign = {
    open(id) { st = FRESH(); st.id = id || null; Shell.go('trader-sign'); }
  };
})(window, window.Shell, window.MosjesSave);
