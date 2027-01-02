/* Bench v2 bot: every move a player can make now, for the bot that thinks ahead (bot-think.js). MosjesBot.moves(state, p) → actions.
   Two copies of a card count once. What a card costs is paid with the Energy its Mosjes miss least (bot-value.js). */
(function (B, E) {
  'use strict';
  const once = (cards) => cards.filter((c, i) => cards.findIndex((x) => x.id === c.id) === i);

  function plays(s, p, c) {
    const info = E.playInfo(s, p, c), opp = s.players[E.other(p)];
    if (!info.ok) return [];
    if (info.kind !== 'piecie') return info.targets ? info.targets.map((t) => ({ type: 'attach', uid: c.uid, target: t })) : [{ type: info.kind, uid: c.uid }];
    if (!info.targets) return [Object.assign({ type: 'play', uid: c.uid, pay: B.pickPayment(s, p, info.cost, 'all') }, B.tossFor(s, p, c))];
    return info.targets.map((t) => {
      const a = Object.assign({ type: 'play', uid: c.uid, target: t, pay: B.pickPayment(s, p, info.costs ? info.costs[t] : info.cost, 'all', t) }, B.tossFor(s, p, c));
      if (c.id !== 'bong-hit-demolition') return a;
      return Object.assign(a, B.stripPick(s, p, [E.mosjesOf(opp).find((m) => m.uid === t)]));   // the Energy or tool they miss most
    });
  }
  const abilities = (s, p) => E.abilities(s, p).filter((ab) => ab.ok).reduce((out, ab) => {
    const a = Object.assign({ type: 'ability', uid: ab.uid }, ab.key ? { key: ab.key } : {}, ab.pay ? { pay: B.pickPayment(s, p, ab.pay.n, ab.pay.scope) } : {});
    return out.concat(ab.targets ? ab.targets.map((t) => Object.assign({ target: t }, a)) : [a]);
  }, []);
  function retreats(s, p) {
    const ri = E.retreatInfo(s, p);
    return !ri.ok ? [] : ri.targets.map((t) => ({ type: 'retreat', target: t, pay: ri.free.indexOf(t) >= 0 ? [] : B.pickPayment(s, p, ri.cost, 'active') }));
  }
  function attacks(s, p) {
    const pl = s.players[p], opp = s.players[E.other(p)], side = { oppBench: opp.bench, ownBench: pl.bench, ownAny: E.mosjesOf(pl) };
    return E.attackInfo(s, p).filter((x) => x.ok).reduce((out, x) => out.concat((side[x.needs] || []).length
      ? side[x.needs].map((m) => ({ type: 'attack', index: x.index, target: m.uid })) : [{ type: 'attack', index: x.index }]), []);
  }

  /* A question to player p: each answer. null = leave it to the bot's own rule (a look at their hand). */
  function answers(s, p, q) {
    const pl = s.players[p];
    if (q.type === 'chooseActive') return once(pl.hand.filter((c) => E.def(c).kind === 'mosje')).map((c) => ({ type: 'chooseActive', uid: c.uid }));
    if (q.type === 'promote') return pl.bench.map((m) => ({ type: 'promote', uid: m.uid }));
    if (q.type === 'double') return [{ type: 'double', roll: true }, { type: 'double', roll: false }];
    if (q.type === 'reroll') return [{ type: 'reroll', die: null }].concat(s.flow.combo ? [{ type: 'reroll', die: s.flow.dice.length - 1 }] : s.flow.dice.map((_, i) => ({ type: 'reroll', die: i })));
    if (q.type === 'react') {
      return E.reactInfo(s).options.reduce((out, o) => {
        const a = Object.assign({ type: 'respond', use: o.id, pay: B.pickPayment(s, p, o.cost, 'all') }, B.tossFor(s, p, o.card));
        return out.concat(o.id === 'bodyguard' ? pl.bench.map((m) => Object.assign({ target: m.uid }, a)) : [a]);
      }, [{ type: 'respond', use: false }]);
    }
    if (q.type !== 'choose' || q.from === 'oppHand' || !q.options.length) return null;
    const zone = pl.hand.concat(pl.deck, pl.discard), cards = q.options.map((u) => zone.find((c) => c.uid === u));
    return (cards.every(Boolean) ? once(cards).map((c) => c.uid) : q.options).map((uid) => ({ type: 'choose', uid })).concat(q.optional ? [{ type: 'choose', uid: null }] : []);
  }

  B.moves = function (s, p) {
    const q = s.queue[0], pl = s.players[p];
    if (q) return q.player === p ? answers(s, p, q) : null;
    if (!E.inMain(s, p)) return null;
    return once(pl.hand).reduce((out, c) => out.concat(plays(s, p, c)), []).concat(abilities(s, p), retreats(s, p), attacks(s, p), [{ type: 'endTurn' }]);
  };
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
