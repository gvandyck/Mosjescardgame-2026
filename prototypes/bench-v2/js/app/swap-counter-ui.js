/* Bench v2: a counter offer in the trade pop-up (js/app/trade-pop.js; Gandalf, 21 Dec 2026: "his Gandoe 8020 for 3 slabs of
   mine + money", "pick from my collection AND theirs"). The slab that is up is always on the owner's side.
   MosjesSwapCounterUI.owner(post, offer): you put it up; nothing moves until they say yes.
   MosjesSwapCounterUI.from(offer, mine): you made the offer; change it, both sides (mine: your open posts, they can go in too).
   Raw cards in the offer stay in, or leave as one. The rules: js/market/swap-counter.js. */
(function (global, Shell, Save) {
  'use strict';
  const M = () => global.MarketService;
  const W = () => global.MosjesSwap;
  const K = () => global.MosjesSwapCounter;
  const P = () => global.MosjesTradePop;

  function open(role, post, offer, mine) {
    const owner = role === 'owner', now = M().now(), up = W().thing(post), them = owner ? offer.fromName : offer.ownerName;
    const own = (Save.me().slabs || []).map((s) => ({ id: s.id, s, no: W().why(s, now) }));
    const held = (offer.slabs || []).map((s) => ({ id: s.id, s, no: null, tag: 'In the offer' })).concat(W().postSlabs(offer).map((s) => ({ id: s.id, s, no: null, tag: 'Up for trade' })));
    const more = (list) => held.concat(list.filter((x) => !held.some((h) => h.id === x.id)));
    const plain = (list) => list.filter((s) => global.MosjesClean.slab(s)).map((s) => ({ id: s.id, s, no: null, tag: s.up ? 'Up for trade' : '' }));
    /* The offerer's things, and the owner's on top of the post. */
    const theirs = more(owner ? plain(offer.vault || []) : (mine || []).filter((x) => x.slab).map((x) => ({ id: x.slab.id, s: x.slab, no: null, tag: 'Up for trade' })).concat(own));
    const extra = (owner ? own : plain(K().ownerVault(offer, post))).filter((x) => x.id !== (up && up.id));
    const net = W().coinsOf(offer) - K().topUpOf(offer);
    const F = { picks: held.map((x) => x.id), coins: Math.max(0, net), list: () => theirs, kept: (offer.cards || []).length ? { cards: offer.cards, on: true } : null };
    const O = { lock: [up], lockCoins: W().coinsOf(post), picks: K().moreOf(offer).filter((id) => extra.some((x) => x.id === id)), coins: Math.max(0, -net), list: () => extra, none: 'No other slabs.' };
    P().open({ title: 'Counter ' + them + '’s offer', sub: global.MosjesSwapUI.named(up) + ' is always in', sides: owner ? { give: O, get: F } : { give: F, get: O }, side: owner ? 'get' : 'give', then: () => Shell.go('market-swap'),
      acts() {
        const f = owner ? 'get' : 'give', pays = P().coins('give'), any = P().count(f) || P().coins(f), short = pays - (owner ? 0 : W().coinsOf(offer)) > (Save.me().coins || 0);
        return [{ label: short ? 'Not enough coins' : any ? 'Send counter: ' + P().count('give') + ' for ' + P().count('get') : 'Pick a slab', off: short || !any, async run() {
          const cards = !!(F.kept && F.kept.on);
          const r = owner ? await M().swapCounter(offer.id, { slabs: F.picks.slice(), cards, coins: F.coins, topUp: O.coins, more: O.picks.slice() })
            : await M().swapReoffer(offer.id, F.picks.slice(), F.coins, O.coins, cards, false, O.picks.slice());
          if (r.error) return r.error;
          global.MosjesSwapUI.sent();
          global.MosjesMarketScreens.say('Counter sent to ' + them + '.');
        } }];
      } });
  }
  Shell.route('swap-counter', { render: () => Shell.showNow('market-swap'), needsPlayer: true });
  global.MosjesSwapCounterUI = { owner: (post, offer) => open('owner', post, offer), from: (offer, mine) => offer.target && open('from', offer.target, offer, mine) };
})(window, window.Shell, window.MosjesSave);
