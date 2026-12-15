/* Bench v2 friend match: collect what a finished match gives you, once: coins, pack, XP, the Daily challenge, your
   win/loss record, card wear, and the battle record. Each phone settles its own player, from the match's own moves
   (not from what the other phone says the result was). The amounts are in live-pay.js.
   MosjesLiveReward: claim(match) → what it gave, or null (not finished, or it can't be checked); html(reward, name). */
(function (global, Save, L, Pay, Store) {
  'use strict';
  const cache = new Map();   // match key → what it gave, so the result screen can show it again
  const E = () => global.MosjesEngine;
  const version = () => global.MosjesLiveGame.version();

  /* The finished board and who won, or null. A board the engine won't play counts for nothing. */
  function outcome(match) {
    const gaveUp = match.end === 'giveup', r = L.load(E(), match, version());
    if (r.error) return gaveUp ? { gaveUp, winner: match.winner, turn: match.turn, g: null } : null;
    if (!gaveUp && r.g.phase !== 'over') return null;
    return { gaveUp, winner: gaveUp ? match.winner : r.g.winner, turn: r.g.turn, g: r.g };
  }

  /* What you put on the table and played: from the moves; after an update only the last board can be read. */
  function played(match, seat, g) {
    const Wear = global.MosjesWear, Rec = global.MosjesBattleRecord, table = {}, hands = [{}, {}];
    if (match.moves.every((m) => m.v === version())) {
      let s = L.start(E(), match);
      for (const m of match.moves) {
        const a = JSON.parse(m.a), next = E().apply(s, a);
        Wear.note(table, seat, s, next, a, m.p);
        Rec.count(hands, s, a, m.p);
        s = next;
      }
    } else if (g) Wear.note(table, seat, null, g, null, -1);
    return { table, hands };
  }

  /* The host writes the battle record (one per match), for Gandalf's deck numbers. */
  function record(match, o, hands) {
    const s = o.g;
    if (!s || !global.MosjesBattles) return;
    const over = Object.assign({}, s, { phase: 'over', winner: o.winner, reason: o.gaveUp ? 'gave up' : s.reason, startedAt: match.joinedAt });
    const deck = (side) => ({ id: 'my-deck', cards: side.cards });
    global.MosjesBattles.save(global.MosjesBattleRecord.build(over, {
      mode: 'live', decks: [deck(match.host), deck(match.guest)], uid: Store.uid(), name: Save.me().name, played: hands
    }));
  }

  /* In a changeMe: put it all in your save → what the result screen shows. */
  function give(p, s, result, table) {
    const out = { kind: s.kind, left: s.left, result, paid: 0, packs: 0, challenge: false, xp: [], wear: null };
    if (s.kind === 'early') return out;
    p.stats.games += 1;
    if (result === 'win') p.stats.wins += 1;
    if (result === 'loss') p.stats.losses += 1;
    const rec = Object.assign({ wins: 0, losses: 0, draws: 0 }, p.stats.live);
    rec[result === 'win' ? 'wins' : result === 'loss' ? 'losses' : 'draws'] += 1;
    p.stats.live = rec;
    out.wear = global.MosjesWear.apply(p, null, true, table);
    if (s.kind !== 'paid') return out;
    const R = global.MosjesRewards, today = R.day(new Date());
    const before = R.wins(p.daily.challenge, today), wins = Math.min(R.CHALLENGE_WINS, before + (result === 'win' ? 1 : 0));
    out.paid = Pay.COINS[result];
    out.challenge = before < R.CHALLENGE_WINS && wins === R.CHALLENGE_WINS;
    out.packs = result === 'win' ? Pay.WIN_PACKS : 0;
    const packs = out.packs + (out.challenge ? R.CHALLENGE_PACKS : 0);
    out.xp = global.MosjesLevel.collect(() => {
      global.MosjesLedger.change(p, out.paid, 'live');
      if (packs) p.packs[R.PACK] = (p.packs[R.PACK] || 0) + packs;
      if (wins) p.daily.challenge = { day: today, wins };
      global.MosjesLedger.event(p, 'game', { mode: 'live', result });
    });
    return out;
  }

  function claim(match) {
    const me = Save.me(), seat = me ? L.seat(match, Store.uid()) : -1;
    if (seat < 0 || match.status !== 'done' || Pay.tooOld(match)) return null;
    const key = Pay.key(match);
    if (cache.has(key)) return cache.get(key);
    if (Pay.settled(me.daily.live, key)) return { kind: 'done' };
    let o, cards;
    try {
      o = outcome(match);
      cards = o && played(match, seat, o.g);
    } catch (e) { console.warn('[live] this match can’t be checked', e); o = null; }
    if (!o) { cache.set(key, null); return null; }   // don't replay it again every time
    const result = o.winner === 0 || o.winner === 1 ? (o.winner === seat ? 'win' : 'loss') : 'draw';
    let out = null;
    const after = Save.changeMe((p) => {
      const s = Pay.settle(p.daily.live, { key, friend: match.players[1 - seat], turn: o.turn, gaveUp: o.gaveUp }, global.MosjesRewards.day(new Date()));
      p.daily.live = s.live;
      out = give(p, s, result, cards.table);
    });
    if (!after || !out) return null;
    out.total = after.coins;
    out.level = global.MosjesLevel.info(after);
    out.fresh = true;
    cache.set(key, Object.assign({}, out, { fresh: false }));
    if (seat === 0 && out.kind !== 'early') record(match, o, cards.hands);
    return out;
  }

  const esc = (s) => global.UI.esc(s);
  const PACKS = (n) => '+' + n + (n === 1 ? ' pack' : ' packs');
  function wearLine(list) {
    if (!list) return '';
    if (!list.length) return '<p class="wear-note">Your cards came through this game without a scratch.</p>';
    return '<p class="wear-note"><b>Wear:</b> ' + list.map((x) => esc(global.MosjesMarketUI.cardName(x.id)) + ' (' + x.part + ' ' + x.from + ' → ' + x.to + ')').join(', ') + '</p>';
  }
  /* The lines under "You win!". */
  function html(w, name) {
    if (!w) return '';
    if (w.kind === 'done') return '<p class="reward none">This match is already in your record.</p>';
    if (w.kind === 'early') return '<p class="reward none">Given up before turn ' + Pay.EARLY_TURN + ': nothing counts.</p>';
    const xp = global.MosjesLevelUI && w.level ? global.MosjesLevelUI.earned(w.xp, w.level) : '';
    if (w.kind === 'limit') {
      return '<p class="reward none">No coins: you had your ' + Pay.PER_FRIEND + ' paid matches with ' + esc(name) + ' today.</p>' + xp + wearLine(w.wear);
    }
    const bits = ['<b>+' + w.paid + ' coins</b>'];
    if (w.packs) bits.push('<b>' + PACKS(w.packs) + '</b>');
    if (w.challenge) bits.push('<b>' + PACKS(global.MosjesRewards.CHALLENGE_PACKS) + '</b> Daily challenge');
    return '<p class="reward">' + bits.join(' · ') + ' · ' + w.total + ' coins now</p>' + xp + wearLine(w.wear);
  }

  global.MosjesLiveReward = { claim, html };
})(window, window.MosjesSave, window.MosjesLiveRules, window.MosjesLivePay, window.MosjesLiveStore);
