/* Bench v2: the Weekend Trader (docs/coin-sinks/PLAN.md phase 4). A trader who visits every weekend, Friday 18:30 to Sunday
   23:59 (Amsterdam; until 20 Dec it was one random evening), takes slabs and gives a Traded Slab: one random card, the same for everyone, as a Wavey graded 10 with the
   ObbyHouse autograph, its own version; the Market never buys it, players may (Gandalf, 1 Jan 2027). Nothing is destroyed: he puts the slabs he took on the Market a
   week later (the market service holds them). Gandalf, 8 Dec: one request a visit (so one a weekend).
   Numbers: js/app/sinks-config.js `ruil`. Pure: clock, cards, prices and dice come in.
   MosjesRuil.hours(now) → { week, open, late (told time has passed, he is not there yet), opensAt, arrivesAt, closesAt } (opensAt = the time players are told, arrivesAt = when he really
   is there, 1 s to 15 min later; opensAt/closesAt: this visit, or the next one)
   MosjesRuil.dayOf(week) → the day he comes, 0 = Monday (always 4, Friday) · when(now) → 'today' | 'Thursday' | 'Sunday 20 Dec'
   MosjesRuil.visit(week) → { week, requests: [{ kind, label, count, minGrade, finishes, cards, minValue, prize }] }
   MosjesRuil.clean(requests) → a checked copy of a stored request list, or null (online: strangers can write it)
   MosjesRuil.fits(slab, request) · check(p, request, slabIds, sellOf) → { slabs, value } | { error } · done(p, week) → [slot]
   MosjesRuil.trade(p, { visit, slot, ids, sellOf, now, make, rng }) → { slab, given } | { error }   (in a change of the player)
   MosjesRuil.shelved(slab) → a slab as it goes on the shelf later (no owner, price stamp or undo).
   MosjesRuil.owned(p) → the card ids you hold as a Traded Slab. */
(function (global) {
  'use strict';
  const C = () => global.MosjesSinks.ruil;
  const T = () => global.MosjesMarketTime;
  const P = () => global.MosjesMarketPrices;
  const FINISHES = ['normal', 'holo', 'woozy', 'grinna', 'confetti', 'wavey', 'dubbel', 'coderegen'];
  const NAMES = { holo: 'Holo', woozy: 'Trippy', grinna: 'Grinna', coderegen: 'Elite', confetti: 'Confetti', wavey: 'Wavey', dubbel: 'Fuzzy' };
  const TYPES = ['Physical', 'Digital', 'Creative'];
  const finishOf = (s) => s.finish || (s.holo ? 'holo' : 'normal');

  /* The day he comes, 0 = Monday: Friday, every week, and he stays until Sunday night (Gandalf, 20 Dec: "the entire
     weekend"). firestore.rules open from Friday 18:00 to Monday 00:00 (ruilOpenAt). */
  const dayOf = () => C().day;

  /* He says 18:00 but always comes a little later: 1 second to 15 minutes, a different time each week, the same for everyone
     (Gandalf, 9 Dec). Only the game keeps to it: the rules already allow an hour of slack around his opening time. */
  const LATE_MIN = 1000, LATE_SPAN = 899001;
  const lateBy = (week) => LATE_MIN + (((week * 7919) % 1000003) * 104729 + 13) % LATE_SPAN;

  function hours(now) {
    const c = C(), t = T(), week = t.weekNo(now);
    const inWeek = (n) => {   // the visit n weeks from this one
      const day = t.dayStart(t.weekStart(now) + (n * 7 + dayOf(week + n)) * t.DAY + 12 * t.HOUR);
      return { opensAt: day + c.openHour * t.HOUR, closesAt: t.nextMonday(day + 12 * t.HOUR) };   // Monday 00:00: Sunday until 23:59
    };
    let v = inWeek(0), n = 0;
    if (now >= v.closesAt) { v = inWeek(1); n = 1; }
    const arrivesAt = v.opensAt + lateBy(week + n);   // opensAt is what players are told; he is there from arrivesAt
    return { week, open: now >= arrivesAt && now < v.closesAt, late: now >= v.opensAt && now < arrivesAt, opensAt: v.opensAt, arrivesAt, closesAt: v.closesAt };
  }

  /* The day he comes next, as a player reads it. A week or more ahead gets the date too. */
  function when(now) {
    const t = T(), at = hours(now).opensAt, days = Math.round((t.dayStart(at) - t.dayStart(now)) / t.DAY);
    if (days === 0) return 'today';
    const say = (o) => new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: 'Europe/Amsterdam' }, o)).format(new Date(at));
    return say({ weekday: 'long' }) + (days >= 7 ? ' ' + say({ day: 'numeric', month: 'short' }) : '');
  }

  /* The time players are told he comes (not the random delay), in Amsterdam time: "18:30". */
  function told(now) {
    return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(hours(now).opensAt));
  }

  /* The same week always gives the same visit (mulberry32). */
  function dice(seed) {
    let a = (seed * 2654435761) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const one = (list, rng) => list[Math.floor(rng() * list.length)];

  function request(rule, rng) {
    const all = P().cards(), r = { kind: rule.kind, count: rule.count, minGrade: rule.minGrade || 1, minValue: rule.minValue || 0,
      finishes: rule.finish ? [rule.finish] : FINISHES.slice() };
    const slabs = r.count + (rule.finish ? ' ' + (NAMES[rule.finish] || 'Common') : '') + (r.count === 1 ? ' slab' : ' slabs');
    let of = '';
    if (rule.kind === 'friend') {
      const friend = one(Array.from(new Set(all.map((c) => P().friendOf(c.id)).filter(Boolean))), rng);
      r.cards = all.filter((c) => P().friendOf(c.id) === friend).map((c) => c.id);
      r.label = r.count + ' ' + friend + (rule.finish ? ' ' + NAMES[rule.finish] : '') + (r.count === 1 ? ' slab' : ' slabs');
    } else if (rule.kind === 'type') {
      const type = one(TYPES, rng);
      r.cards = all.filter((c) => c.kind === 'mosje' && c.type === type).map((c) => c.id);
      of = ' of ' + type + ' cards';
      r.label = slabs + of;
    } else if (rule.kind === 'value') {
      /* 9 Dec (Gandalf): the slabs you hand in must sell for this much TOGETHER: 1 to `count` slabs, any card. */
      r.cards = all.map((c) => c.id);
      r.upTo = true;
      r.label = 'Slabs worth ' + String(r.minValue).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' together';
    } else {
      r.cards = all.map((c) => c.id);
      r.label = slabs;
    }
    if (r.minGrade > 1) r.label += ', grade ' + r.minGrade + (r.minGrade < 10 ? ' or better' : '');
    return r;
  }

  function visit(week) {
    const rng = dice(week), rules = C().requests.slice(), requests = [];
    const prizes = C().prizes || P().cards().filter((c) => !c.altOf && !c.noPrize).map((c) => c.id);   // an Alt Art comes only out of its own booster (29 Dec 2026); noPrize: The Protector and 1337, only from boosters and boxes (Gandalf, 31 Dec)
    const n = Math.min(C().perVisit, rules.length, 3);
    for (let i = 0; i < n; i++) {
      const r = request(rules.splice(Math.floor(rng() * rules.length), 1)[0], rng);
      r.prize = one(prizes, rng);
      requests.push(r);
    }
    return { week, requests };
  }

  /* Online, what he asks is a database document that any signed-in player can write first (firestore.rules only count
     the entries), so no screen or trade uses it unchecked. Anything off: null. Extra fields are dropped. Cards and
     finishes are only compared with your slabs (fits), so ones newer than this tab are fine. */
  function clean(list) {
    if (!Array.isArray(list) || list.length < 1 || list.length > 3) return null;
    const known = new Set(P().cards().map((c) => c.id));
    const num = (n, min, max) => typeof n === 'number' && n >= min && n <= max;
    const words = (a) => Array.isArray(a) && a.length > 0 && a.every((x) => typeof x === 'string' && x.length > 0);
    const sound = (r) => !!r && typeof r.kind === 'string' && typeof r.label === 'string' && r.label.length <= 80
      && Number.isInteger(r.count) && num(r.count, 1, 5) && num(r.minGrade, 1, 10) && num(r.minValue, 0, 1e9)
      && (r.upTo === undefined || typeof r.upTo === 'boolean') && known.has(r.prize) && words(r.cards) && words(r.finishes);
    return list.every(sound) ? list.map((r) => Object.assign({ kind: r.kind, label: r.label, count: r.count, minGrade: r.minGrade,
      minValue: r.minValue, finishes: r.finishes.slice(), cards: r.cards.slice(), prize: r.prize }, r.upTo ? { upTo: true } : {})) : null;
  }

  const fits = (s, r) => !!s && !s.ruil && !s.listing && r.cards.indexOf(s.cardId) >= 0 && s.grade >= r.minGrade && r.finishes.indexOf(finishOf(s)) >= 0;

  function check(p, r, ids, sellOf) {
    const list = Array.from(new Set(ids || [])).map((id) => ((p && p.slabs) || []).find((s) => s.id === id));
    const wrong = r.upTo ? !list.length || list.length > r.count : list.length !== r.count;   // upTo: any number from 1 to count
    if (wrong || (ids || []).length !== list.length) return { error: 'He wants ' + r.label + '.' };
    if (list.some((s) => !s)) return { error: 'One of those slabs is not in your vault.' };
    if (list.some((s) => s.listing)) return { error: 'One of those slabs is listed for players. Cancel the listing first.' };
    if (list.some((s) => !fits(s, r))) return { error: 'One of those slabs is not what he asks: ' + r.label + '.' };
    const value = list.reduce((t, s) => t + sellOf(s), 0);
    if (value < r.minValue) return { error: 'Together they sell for ' + value + '. He wants at least ' + r.minValue + '.' };
    return { slabs: list, value };
  }

  /* Which requests of this week you already did (in slabVault: the save's allowed keys). */
  const done = (p, week) => { const d = p && p.slabVault && p.slabVault.ruil; return d && d.week === week ? d.done || [] : []; };

  /* make(spec) → the new slab with its id and cert (the market service hands those out). */
  function trade(p, o) {
    const r = o.visit.requests[o.slot];
    if (!r) return { error: 'He asks nothing like that.' };
    if (done(p, o.visit.week).indexOf(o.slot) >= 0) return { error: 'You already did this one.' };
    const ok = check(p, r, o.ids, o.sellOf);
    if (ok.error) return ok;
    const gone = new Set(o.ids);
    const made = o.make({ cardId: r.prize, grade: 10, finish: 'wavey', holo: true,
      scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 }, ruil: { week: o.visit.week, at: o.now },
      signedBy: global.MosjesSinks.sign.trader, sign: global.MosjesSigning.spot(o.rng || Math.random, o.now) });
    if (global.MosjesBuyHold) global.MosjesBuyHold.close(p);   // you traded: every open buy is final
    p.slabs = p.slabs.filter((s) => !gone.has(s.id));
    p.slabs.push(made);
    const v = (p.slabVault = Object.assign({ featured: null, open: null }, p.slabVault));
    if (gone.has(v.featured) || !v.featured) v.featured = made.id;
    if (gone.has(v.open)) v.open = null;
    v.ruil = { week: o.visit.week, done: done(p, o.visit.week).concat(o.slot) };
    /* XP: once per request (js/app ledger). */
    if (global.MosjesLedger && global.MosjesLedger.event) global.MosjesLedger.event(p, 'ruil-trade', { request: o.visit.week + '-' + o.slot });
    return { slab: made, given: ok.slabs };
  }

  const OWNERS = ['listing', 'isNew', 'inAt', 'heldUntil', 'undo', 'kind', 'price', 'owner', 'ownerName', 'markup', 'rival', 'rivalName', 'takeAt', 'pday', 'paid', 'own', 'swapped'];
  function shelved(s) {
    const c = JSON.parse(JSON.stringify(s));
    OWNERS.forEach((k) => delete c[k]);
    return c;
  }

  const owned = (p) => Array.from(new Set(((p && p.slabs) || []).filter((s) => s.ruil).map((s) => s.cardId)));

  global.MosjesRuil = { hours, dayOf, when, told, visit, clean, fits, check, done, trade, shelved, owned };
})(typeof window !== 'undefined' ? window : globalThis);
