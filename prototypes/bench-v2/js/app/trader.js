/* Bench v2: the Weekend Trader's page, #trader (design-weekend-trader.md, 8 Dec): who he is and until when, what he asks
   this weekend with the slab you get, and "Your name on a slab". Away: when he is back. The trade is js/app/trader-pick.js,
   the autograph js/app/trader-sign.js; the way in is js/app/trader-banner.js.
   MosjesTrader: page(title, back, body), num(n), prizeSlab(cardId), preview(slab, ink, look) = your text (else your name) tried on a slab,
   noTag(slab) = "No. 1" for under a slab, signable(slab) → false when it can't be signed, arm(el, selector) = "Sure?" buttons wake late. */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const M = () => global.MarketService;
  const S = () => global.MosjesSlabs;
  const num = (n) => global.MosjesMarketUI.num(n);

  const page = (title, back, body) => '<div class="shell-page trader-page">' +
    global.MosjesHead.bar({ title, back, cls: 'slab-bar', coins: Save.me().coins }) +
    body + '</div>';
  /* His own page is a tab of the Market's hero (Gandalf, 30 Dec 2026); picking and signing keep their own page. */
  const scene = (el, body, white) => { el.innerHTML = global.MosjesMarketHero.page('trader', '<div class="trader-page mh-dag">' + body + '</div>', { primary: !white }); global.MosjesMarketScreens.ui.msg = ''; global.MosjesMarketHero.wire(el, 'trader'); };
  const who = (title, line) => '<div class="tr-who"><img class="tr-ava" src="img/pics/daggoe.webp" alt=""><div><b>' + title + '</b><i>“' + line + '”</i></div></div>';

  /* What you get, before you have it: the weekend's card as a Traded Slab. Its cert is not made yet ("New cert"); its No.
     is the next free one of its list, when `no` is known (9 Dec: the label reads like any slab's: cert and No.). */
  const prizeSlab = (cardId, no) => ({ id: 'prize', cardId, grade: 10, finish: 'wavey', holo: true, cert: 'New cert', topper: no ? { no, of: no } : undefined,
    scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 }, ruil: { week: 0, at: 0 }, signedBy: 'obby', sign: { x: .5, y: .5, r: 0, at: 0 } });
  const preview = (slab, ink, look) => Object.assign({}, slab, { signedBy: 'player', sign: Object.assign(look ? { x: look.x, y: look.y, at: 0, name: look.text, font: global.MosjesSlabExtras.packHand(look.font, look.size) }
    : { x: .5, y: .5, r: 0, at: 0, name: Save.me().name }, ink === 'gold' ? { ink } : {}) });
  /* Under a slab you can pick (Gandalf, 25 Dec: "cant read which cards are No1"): its No., readable; '' when it has none. */
  const noTag = (s) => { const t = global.MosjesToppers ? global.MosjesToppers.text(s) : ''; return t ? '<b class="tr-no">No. ' + esc(t) + '</b>' : ''; };
  const signable = (s) => !global.MosjesSigning.kept(s);
  /* The "Sure?" buttons wake up a moment later, so a double tap on the button before them can't pay, hand over or
     jump straight back. */
  function arm(el, selector) {
    const list = Array.from(el.querySelectorAll(selector)).filter((b) => !b.disabled);   // disabled already: busy
    list.forEach((b) => { b.disabled = true; });
    setTimeout(() => list.forEach((b) => { b.disabled = false; }), 600);
  }

  function ask(r, slot, p, nos) {
    const have = p.slabs.filter((s) => global.MosjesRuil.fits(s, r)).length;
    const enough = have >= (r.upTo ? 1 : r.count);
    return '<section class="glass tr-panel tr-ask" aria-label="His request"><span class="tr-kicker">This weekend he wants</span>' +
      '<h2>' + esc(r.label) + '</h2>' +
      '<div class="tr-mid"><span class="tr-kicker">You get</span><div class="tr-prize">' + S().slab(prizeSlab(r.prize, nos[r.prize]), { width: 'var(--tr-prize)', holo: true }) + '</div></div>' +
      '<button class="btn primary big" data-pick="' + slot + '"' + (enough ? '' : ' disabled') + '>' +
      (enough ? 'Pick your ' + (r.count === 1 && !r.upTo ? 'slab' : 'slabs') : r.upTo ? 'You have no slab to hand in' : 'You have ' + have + ' of ' + esc(r.count) + ' that fit') + '</button></section>';
  }

  function autograph(p, info) {
    const silver = info.prices.silver, free = p.slabs.filter(signable), bare = free.filter((s) => !s.signedBy);
    const shown = bare.find((s) => s.id === (p.slabVault || {}).featured) || bare[0] || free[0];
    const why = !info.left && !info.free ? 'No autographs left this weekend'
      : !free.length ? 'You have no slab to sign' : !info.free && p.coins < silver ? 'You need ' + num(silver - p.coins) + ' more' : '';
    return '<section class="glass tr-panel tr-auto" aria-label="Your name on a slab"><div class="tr-mine">' +
      (shown ? '<div class="tr-thumb" aria-hidden="true">' + S().slab(preview(shown), { width: 'var(--tr-thumb)' }) + '</div>' : '') +
      '<div><h3>Your name on a slab</h3><p>' + (info.free ? (info.free === 1 ? '1 free signature' : info.free + ' free signatures') + ',<br>silver or gold' : 'Silver ' + num(silver) + '<br>Gold ' + num(info.prices.gold)) + '</p>' +
      (info.free ? '' : '<p>' + info.left + ' of ' + info.perWeek + ' left this weekend, for all players.</p>') + '</div></div>' +
      '<button class="btn big" data-sign' + (why ? ' disabled' : '') + '>' + (why || 'Sign a slab') + '</button></section>';
  }

  const when = () => global.MosjesRuil.when(M().now ? M().now() : Date.now());
  const away = () => global.MosjesRuil.hours(M().now ? M().now() : Date.now()).late
    ? who('He is on his way', 'Even wachten.') + '<section class="glass tr-panel tr-mid"><div class="tr-big">He just called,<br>he’s running a bit late</div></section>'
    : who('He is not in town', 'Even weg.') +
    '<section class="glass tr-panel tr-mid"><span class="tr-kicker">Back</span><div class="tr-big">' + esc(when()).replace(' ', '<br>').replace(' ', '&nbsp;') + '<br>' + global.MosjesRuil.told(M().now ? M().now() : Date.now()) + '</div></section>';

  async function render(el) {
    global.MosjesMarketHero.loading(el, 'trader');
    el.onclick = null;
    const v = await M().ruilVisit();
    const info = v.open ? await M().signInfo(null) : null;
    if (Shell.current() !== 'trader') return;
    const failed = v.error || (info && info.error);
    if (failed) {
      scene(el, '<p class="mk-msg" role="status">' + esc(failed) + '</p><button class="btn big" data-retry>Try again</button>');
      el.onclick = (ev) => { if (ev.target.closest('[data-retry]')) render(el); };
      return;
    }
    if (!v.open) return scene(el, '<div class="tr-cols one"><div class="tr-col">' + away() + '</div></div>');
    const p = Save.me(), todo = v.requests.map((r, slot) => ({ r, slot })).filter((x) => v.done.indexOf(x.slot) < 0);
    const nos = {};   // the No. each prize would get now; a failed look just leaves it out
    if (!v.broken && M().nextNo) await Promise.all(todo.map(async (x) => { const n = await M().nextNo(prizeSlab(x.r.prize)).catch(() => ({})); if (n && n.no) nos[x.r.prize] = n.no; }));
    if (Shell.current() !== 'trader') return;
    /* v.broken: the stored request failed MosjesRuil.clean (js/market/ruil-fire.js); autographs still work. */
    const asks = v.broken ? '<section class="glass tr-panel tr-broken"><p class="tr-note">Something is wrong with what he asks this weekend. Gandalf can reset it.</p></section>'
      : todo.map((x) => ask(x.r, x.slot, p, nos)).join('');
    scene(el,
      (asks ? who('In town until Sunday 23:59', 'Mooie slabs heb je daar.') : who('Done for this weekend', 'Tot ziens.')) +
      '<div class="tr-cols' + (asks ? '' : ' one') + '">' + (asks ? '<div class="tr-col">' + asks + '</div>' : '') +
      '<div class="tr-col">' + autograph(p, info) + '</div></div>', !v.broken && todo.some((x) => p.slabs.some((s) => global.MosjesRuil.fits(s, x.r))));
    el.onclick = (ev) => {
      const pick = ev.target.closest('[data-pick]');
      if (pick) global.MosjesTraderPick.open(+pick.dataset.pick);
      else if (ev.target.closest('[data-sign]')) global.MosjesTraderSign.open();
    };
  }

  Shell.route('trader', { render, needsPlayer: true });
  global.MosjesTrader = { page, num, prizeSlab, preview, signable, noTag, arm };
})(window, window.Shell, window.MosjesSave);
