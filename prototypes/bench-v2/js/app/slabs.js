/* Bench v2 app shell: screen 7, the Slab Vault. Three routes, all in this file:
   #slabs        the vault: your showcase slab, every slab, "Slab a card"
   #slabs-grade  pick a loose card → seal & grade (costs coins) → the grade rolls → result
   #slab         one slab's detail + grade report (which slab: MosjesSlabs.open(id), remembered in the save)
   Gandalf's rules (29 Nov; fee 6 Dec: by rarity, js/market/config.js) (you send the card off to be graded); the copy leaves your loose cards; grades 1–10
   with a rare 10; every copy has a SECRET grade from the moment it is yours (slabbing only reveals it);
   the grade is the lowest of four scores (centering, corners, surface, print); one showcase slab.
   Grading takes time (Gandalf, 6 Dec: "slabbing takes a day, like IRL", Coert ran through the Market): a sent copy waits at
   the grader for 12 hours (Express: 30 minutes, for 3× the fee; both halved 7 Dec), at most 3 at once; when it is back you reveal its grade
   (js/market/config.js gradingTime). The grade itself is fixed the moment you send it.
   The case is clear plastic: only the card is foil, with a glow around the case that grows with the grade.
   Cert (8 Dec): one counter for every slab in the game, claimed from the market when you send a card (MarketService.claimCert).
   Save: `slabs` [{ id, cardId, grade, at, scores, cert, finish, topper }] + `slabVault` { featured, open, grading }:
   grading [{ id, slab, sent, back, express, fee, copy }] = the cards at the grader (inside slabVault: the Firestore rules
   only allow the player keys they list, and slabVault is one of them). copy = the uid and "got" date, for a card you
   take back (js/app/grade-cancel.js).
   30 Nov: a copy's condition and finish live on the copy itself (js/app/copies.js), rolled when it became yours. */
(function (global, Shell, Save, E, R) {
  'use strict';
  const esc = Shell.esc;
  const Copies = global.MosjesCopies;
  /* Grading fee (6 Dec): by the card's rarity × the copy's finish; the numbers live in js/market/config.js. */
  const fee = (cardId, finish) => global.MosjesMarketPrices.gradingFee(cardId, finish || 'normal');
  function copyFee(p, cardId, copy) {
    const l = Copies.list(p, cardId);
    return fee(cardId, l.length ? l[Math.min(Math.max(0, copy | 0), l.length - 1)].finish : 'normal');
  }
  const cheapestFee = () => fee('', 'normal');   // a Common, Normal copy: "Slab a card · from 50"
  /* How long grading takes (js/market/config.js gradingTime; these are the fallbacks). */
  const GT = () => Object.assign({ hours: 12, expressHours: 0.5, expressFee: 3, fastMinutes: 10, slots: 3 }, global.MosjesMarketConfig && global.MosjesMarketConfig.gradingTime);
  const HOUR = 3600e3;
  /* When a sent card is back. The times were halved (Gandalf, 7 Dec), also for cards already waiting: counted from when
     they were sent, and never later than first said. */
  /* Instant grading for the owner only, for now (Gandalf, 22 Dec): his account, on the admin list (switched on or off; the
     same check as the Card index). Everyone else, and every local save, waits as usual. */
  const INSTANT_ON = false;   // switched off again (Gandalf, 22 Dec: "turn off instant grading for me"); true = on for the owner
  const instant = () => INSTANT_ON && Save.mode === 'cloud' && !!(Save.cloud && Save.cloud.onAdminList());
  const speedHours = (sp) => instant() ? 0 : (sp === 'fast' ? GT().fastMinutes / 60 : sp === 'express' ? GT().expressHours : GT().hours);
  const speedOf = (g) => (g.fast ? 'fast' : g.express ? 'express' : 'regular');
  const backAt = (g) => Math.min(g.back, g.sent + speedHours(speedOf(g)) * HOUR);
  /* A speed from a button or an old call: true = Express (the old { express } option), 'fast' = a fast ticket (21 Dec). */
  const speedFrom = (o) => (o === true || (o && o.express) ? 'express' : o === 'fast' || (o && o.fast) ? 'fast' : typeof o === 'string' ? o : 'regular');
  const Tk = () => (global.MosjesTickets && global.MosjesTickets.on() ? global.MosjesTickets : null);   // null while fast tickets are off
  const expressCost = (cost) => Math.round(cost * GT().expressFee);
  /* The ticket speed's name: "Instant" at 0 minutes (22 Dec), else "Fast · 10 minutes". */
  const fastName = () => (GT().fastMinutes > 0 ? 'Fast · ' + hoursText(GT().fastMinutes / 60) : 'Instant');
  const hoursText = (h) => (h < 1 ? Math.round(h * 60) + ' minutes' : h === 1 ? '1 hour' : h + ' hours');
  /* "5 h 12 min", "40 min" */
  function leftText(ms) {
    const mins = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(mins / 60), m = mins % 60;
    return h ? h + ' h' + (m ? ' ' + m + ' min' : '') : mins + ' min';
  }
  /* "tomorrow at 20:15 (in 24 h)" */
  function backText(at, now) {
    const day = (x) => new Date(x).toDateString(), d = new Date(at);
    const when = day(at) === day(now) ? 'today' : day(at) === day(now + 864e5) ? 'tomorrow' : d.toLocaleDateString('en-GB', { weekday: 'long' });
    return when + ' at ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' (in ' + leftText(at - now) + ')';
  }
  const ODDS = Copies.ODDS;   // grade odds live with the copies (js/app/copies.js)
  const LABEL = { 10: 'GEM MINT', 9: 'MINT', 8: 'NM-MT', 7: 'NEAR MINT', 6: 'EX-MT', 5: 'EXCELLENT', 4: 'VG-EX', 3: 'VERY GOOD', 2: 'GOOD', 1: 'POOR' };
  /* Half grades (Slab Market, 2 Dec): 8.5 is 'NM-MT+'. */
  const labelOf = (g) => (LABEL[g] || (LABEL[Math.floor(g)] ? LABEL[Math.floor(g)] + '+' : ''));
  const PARTS = [['centering', 'Centering', 'is the picture in the middle'], ['corners', 'Corners', 'sharp, no dings'],
    ['surface', 'Surface', 'no scratches or creases'], ['print', 'Print', 'no ink flaws']];

  /* ---------- the numbers: a copy's secret report (four scores, the lowest is the grade), in js/app/copies.js ---------- */
  const rollGrade = Copies.rollGrade, rollScores = Copies.rollScores, gradeOf = Copies.gradeOf;
  const tier = (g) => (g >= 10 ? 'g10' : g >= 9 ? 'g9' : g >= 7 ? 'g7' : 'glow');

  /* ---------- condition: your own guess before you send a copy off (Gandalf, 29 Nov; 2 Dec: no clue texts, only rough meters) ----------
     Every flaw costs 1 point (js/app/copies.js). Per part you see a meter that is only roughly right (a few % off, fixed per copy),
     so you look at the card itself to count the flaws. Plus a range of three grades that always holds the real grade. */
  const PART_NAMES = { centering: 'Centering', corners: 'Corners', surface: 'Surface', print: 'Print' };
  const meterBand = (fill) => (fill >= 92 ? 0 : fill >= 78 ? 1 : fill >= 58 ? 2 : 3);
  /* A range of three grades that holds the real one; where it sits is fixed per copy. */
  function guessRange(s) {
    const g = gradeOf(s), base = Math.floor(g), seed = Math.floor(s.centering * 7 + s.corners * 3 + s.surface * 5 + s.print) % 3;   // floor: part scores can end in ½ (20 steps)
    const off = g === base ? seed : seed % 2;   // a half grade (8.5) must sit inside the whole range: 7–9 or 8–10, never 6–8
    let lo = Math.max(3, base - off), hi = Math.min(10, lo + 2);
    if (hi - lo < 2) lo = Math.max(3, hi - 2);
    return [lo, hi];
  }
  function condition(s) {
    const [lo, hi] = guessRange(s), seed = Math.floor(s.centering * 7 + s.corners * 13 + s.surface * 29 + s.print * 31);
    return { lo, hi, parts: Copies.PARTS.map((k, i) => {
      const jitter = ((seed * (i + 3)) % 13) - 6;   // -6..+6, the same every time for this copy
      const fill = Math.max(10, Math.min(100, 100 - (10 - s[k]) * 11 + jitter - (s[k] >= 10 ? 3 : 0)));
      return { key: k, name: PART_NAMES[k], band: meterBand(fill), fill };
    }) };
  }

  /* ---------- save helpers ---------- */
  /* Fills in the fields in place. It used to hand back a fresh copy each call, so a second call (queue()) threw away what
     the holder of the first one wrote: that is how one player's slabs all got the same cert (6 to 8 Dec). */
  function vault(p) {
    const v = p.slabVault || (p.slabVault = {});
    if (v.featured === undefined) v.featured = null;
    if (v.open === undefined) v.open = null;
    delete v.hidden;   // before 30 Nov the reports were kept here; now on the copies
    return v;
  }
  /* Every loose copy has its report from the moment it is yours; this only fills in copies counted some other way (tests). */
  function syncHidden(rng) { return Save.changeMe((p) => { Copies.sync(p, rng); }); }
  const FIN_MARK = { holo: ' ✦', confetti: ' ✦✦', wavey: ' ✦✦✦', dubbel: ' ✦✦✦✦' };

  /* ---------- the grader (6 Dec): cards you sent, waiting until `back` ---------- */
  function queue(p) { const v = vault(p); if (!Array.isArray(v.grading)) v.grading = []; return v.grading; }   // inside Save.changeMe
  const queueOf = (p) => (p && p.slabVault && Array.isArray(p.slabVault.grading) ? p.slabVault.grading : []);   // read only
  const isBack = (g, now) => (now || Date.now()) >= backAt(g);
  /* No grading-slot limit for the owner only, for now (Gandalf, 22 Dec: "unlimited amount of grades for me now only"); the
     same check as instant grading above. Everyone else keeps `slots` (3) at the grader at once. */
  const slotCap = () => (instant() ? Infinity : GT().slots);
  /* A ticket card never takes a spot (22 Dec: Instant is back at once). */
  const slotsFull = (p) => queueOf(p).filter((g) => !g.fast).length >= slotCap();
  function fullText(p) {
    const next = Math.min.apply(null, queueOf(p).map(backAt));
    return 'All ' + GT().slots + ' grading slots are full. ' + (next <= Date.now() ? 'Reveal a card that is back first.' : 'The next card is back in ' + leftText(next - Date.now()) + '.');
  }
  const NO_COPY = 'You have no loose copy of that card.', NO_TICKET = 'You have no fast tickets.';
  /* No ticket left: with a pay link the Buy pop-up opens (js/app/fast-tickets.js); the button still says why. */
  function noTicket() { if (Tk().url() || (global.MosjesSpliff && global.MosjesSpliff.on())) Tk().buy(); return { error: NO_TICKET }; }
  /* Can this copy go to the grader now? { cost } or { error }. */
  function canSend(p, cardId, copy, speed) {
    if (!(p.collection[cardId] > 0) || !E.def(cardId)) return { error: NO_COPY };
    if (speed === 'fast') return { cost: 0 };   // never needs a spot (22 Dec)
    if (slotsFull(p)) return { error: fullText(p) };   // a fast ticket pays for it (checked when it is used)
    const base = copyFee(p, cardId, copy), cost = speed === 'express' ? expressCost(base) : base;
    return p.coins < cost ? { error: 'You need ' + cost + ' coins.' } : { cost };
  }
  /* Send one loose copy (copy = its place in your pile, 0 first) to the grader: claim its cert, pay (Express: × expressFee),
     take it out of the collection and your deck. Its slab (and grade) is made now and waits in the queue until `back`.
     Resolves to { sent } or { error }; when the market can't be reached nothing is paid and the card stays yours. */
  async function send(cardId, copy, opts) {
    const speed = speedFrom(opts && (opts.speed || opts)), express = speed === 'express', fast = speed === 'fast';
    syncHidden();
    const first = Save.me(), ok = canSend(first, cardId, copy, speed);
    if (ok.error) return ok;
    if (fast && !Tk()) return { error: 'Fast grading is not open.' };
    if (fast && Tk().left() === 0) return noTicket();
    const list = Copies.list(first, cardId), uid = (list[Math.min(Math.max(0, copy | 0), list.length - 1)] || {}).uid;
    const claim = await global.MarketService.claimCert();
    if (claim.error) return claim;
    if (fast) { const u = await Tk().use(); if (u.error) return u.error === NO_TICKET ? noTicket() : u; }
    let sent = null, why = null;
    Save.changeMe((p) => {
      const q = queue(p);
      Copies.sync(p);
      const at = uid ? Copies.list(p, cardId).findIndex((c) => c.uid === uid) : copy;   // the same copy, if your pile moved meanwhile
      const check = at < 0 ? { error: NO_COPY } : canSend(p, cardId, at, speed);
      if (check.error) { why = check.error; return; }
      const c = Copies.take(p, cardId, at);
      if (global.MosjesDeck && Array.isArray(p.deck)) global.MosjesDeck.ensure(p);   // a slabbed copy leaves your deck
      if (check.cost) global.MosjesLedger.change(p, -check.cost, express ? 'express' : 'grading');
      const now = Date.now();
      const made = { id: 's' + now.toString(36) + Math.random().toString(36).slice(2, 6), cardId,
        grade: gradeOf(c.scores), at: now, scores: c.scores, cert: claim.cert, finish: c.finish, holo: c.finish !== 'normal' };
      sent = { id: made.id, slab: made, sent: now, back: now + speedHours(speed) * HOUR, express, fee: check.cost, copy: { uid: c.uid, got: c.got } };
      if (fast) sent.fast = true;
      q.push(sent);
    });
    return sent ? { sent } : { error: why };
  }
  /* A card that is back: out of the queue, into your vault (dated the moment it came back). Not back yet: null. */
  function collect(id) {
    let made = null;
    Save.changeMe((p) => {
      const q = queue(p), i = q.findIndex((g) => g.id === id);
      if (i < 0 || !isBack(q[i])) return;
      made = Object.assign({}, q[i].slab, { at: backAt(q[i]), own: true });   // own: graded by you (it leaves with the slab)
      q.splice(i, 1);
      p.slabs.push(made);
      const v = vault(p);
      if (!v.featured) v.featured = made.id;
      global.MosjesLedger.event(p, 'grade', { grade: made.grade });
    });
    // the population report (js/market/pop.js): counted now that the grade is out, never when it was sent
    if (made && global.MarketService && global.MarketService.countPop) global.MarketService.countPop(made);
    return made;
  }
  /* Bring cards back from the grader now (tests and dev tools): one id, or all. */
  function rush(id) {
    const now = Date.now();
    Save.changeMe((p) => { queue(p).forEach((g) => { if (!id || g.id === id) g.back = Math.min(g.back, now); }); });
    refresh();
  }
  /* Grade at once: send, bring it back, into the vault. For tests and dev tools; the game's buttons use send(). */
  async function seal(cardId, copy) {
    const r = await send(cardId, copy);
    if (r.error) return r;
    const now = Date.now();
    Save.changeMe((p) => { const g = queue(p).find((x) => x.id === r.sent.id); if (g) g.back = now; });
    return { slab: collect(r.sent.id) };
  }
  const slabsNewestFirst = (p) => p.slabs.slice().sort((a, b) => b.at - a.at);
  function featuredSlab(p) {
    const v = p.slabVault || {};
    return p.slabs.find((s) => s.id === v.featured) || slabsNewestFirst(p)[0] || null;
  }

  /* ---------- markup ---------- */
  const card = (id) => E.def(id);
  const title = (d) => (d.epithet ? d.name + ' · ' + d.epithet : d.name);
  const dateText = (ms) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const certText = (n) => 'Cert ' + String(n || 0).padStart(5, '0');
  const coinIcon = global.MosjesCoin.icon();
  const coins = (p) => '<span class="chip coins" aria-label="' + p.coins + ' coins">' + coinIcon + '<b>' + p.coins + '</b></span>';

  /* The one header (js/app/app-head.js): ‹ back · title · coins. back: 'home' = Play, 'vault' = the Slab Vault. */
  function bar(p, heading, back) {
    return global.MosjesHead.bar({ title: heading, back: back === 'vault' ? 'slabs' : 'dashboard', cls: 'slab-bar', coins: p.coins });
  }
  /* The slab: clear case, white grade label, the card (foil) inside. grade null = still rolling ("?").
     opts.holo: the whole slab tilts toward the pointer as one object (js/holo.js; Gandalf 29 Nov): glare on the case,
     the card shows its copy's finish (Holo, Confetti).
     opts.comets: true = the Comets boost moves, false = it stands still; left out = it moves when the slab tilts (opts.holo). */
  function slab(s, opts) {
    opts = opts || {};
    const H = opts.holo && global.MosjesHolo;
    const d = card(s.cardId), g = s.grade;
    const num = g == null ? '?' : esc(g);
    const fin = s.finish || (s.holo ? 'holo' : 'normal');
    const CL = global.MosjesCometLook;   // the Comets boost, on top of the foil (js/app/comet-look.js)
    const face = R.renderCard(d, { art: global.UI.art(d), width: 'calc(var(--sw) - 2 * var(--slab-pad))', finish: fin, anim: !!opts.holo && fin !== 'normal',
      condition: s.scores || null });   // the card shows its own condition (SLABS-UPDATE 30 Nov)
    const cardHtml = CL ? CL.on(face, s, opts.comets != null ? !!opts.comets : !!opts.holo) : face;
    const L = global.MosjesSlabLook;   // which design and which words (7 Dec): js/app/slab-look.js
    const html = '<div class="mslab ' + (g == null ? 'rolling' : tier(g)) + ' ' + L.cls(fin, g) + L.caseCls(s) + (opts.cls ? ' ' + opts.cls : '') + '" style="--sw:' + (opts.width || '240px') + '">' +
      '<div class="mslab-label">' + L.mark(fin, g) +
      '<div class="sl-text"><b>' + L.kicker(fin) + '</b><span class="sl-name">' + L.name(d.name) + '</span>' +
      '<small>' + esc(typeof s.cert === 'string' ? s.cert : s.cert ? certText(s.cert) : 'Sealing…') + (g != null && noText(s) ? ' · <span class="sl-no">No. ' + esc(noText(s)) + '</span>' : '') + '</small></div>' +
      '<div class="sl-grade"><span class="num">' + num + '</span><small>' + (g == null ? '&nbsp;' : labelOf(g)) + '</small></div></div>' +
      '<div class="mslab-well"><div class="sfoil">' + (H ? H.layers(cardHtml, d.id, { glare: false }) : cardHtml) + '</div></div>' +
      (global.MosjesAutograph ? global.MosjesAutograph.html(s) : '') + (H ? H.caseGlare() : '') + '</div>';
    return H ? H.wrap(html, { cls: 'slab-hl' }) : html;
  }
  /* Select on (js/app/vault-pick.js, 19 Dec): the tile ticks instead of opening. */
  const Pk = () => global.MosjesVaultPick;
  const picking = () => !!(Pk() && Pk().on());
  function slabTile(s, featured) {
    const d = card(s.cardId), pick = picking();
    return '<button class="slab-tile' + (pick ? ' vs-pick' : '') + '"' + (pick ? Pk().tile(s) : ' data-open="' + esc(s.id) + '"') + ' aria-label="' + esc(title(d) + ', grade ' + s.grade + ' ' + labelOf(s.grade)) + '">' +
      slab(s, { width: 'var(--tile-w)' }) + (pick ? Pk().mark(s) : '') + (featured ? '<span class="pin">Showcase</span>' : '') + (s.listing ? '<span class="pin sale">For sale</span>' : '') +
      (global.MosjesBuyUI ? global.MosjesBuyUI.wait(s, 'pin wait') : '') + '</button>';
  }
  /* A just-bought slab: its tile with the Undo under it (7 Dec). */
  function slabCell(s, featured) {
    const undo = global.MosjesBuyUI ? global.MosjesBuyUI.undo(s) : '';
    return undo ? '<div class="slab-cell">' + slabTile(s, featured) + undo + '</div>' : slabTile(s, featured);
  }

  /* "At the grader": each card you sent, with the time left or "Back from grading!" + Reveal grade (6 Dec). */
  function graderShelf(p, now, canCancel) {
    const q = queueOf(p).slice().sort((a, b) => backAt(a) - backAt(b));
    if (!q.length) return '';
    const firstBack = (q.find((g) => isBack(g, now)) || {}).id;
    return '<section class="glass grader" aria-label="At the grader"><h2>At the grader <small>' + q.length + (instant() ? '' : ' of ' + GT().slots) + '</small></h2><ul class="gr-list">' +
      q.map((g) => {
        const d = card(g.slab.cardId), back = isBack(g, now), fin = g.slab.finish || 'normal';
        return '<li class="gr-item' + (back ? ' back' : '') + '"><div class="gr-card" aria-hidden="true">' +
          R.renderCard(d, { art: global.UI.art(d), width: '64px', finish: fin }) + '</div>' +
          '<div class="gr-text"><b>' + esc(title(d)) + (FIN_MARK[fin] || '') + '</b>' +
          (back ? '<span class="gr-back">Back from grading!</span>' : '<span data-left="' + backAt(g) + '">Back in ' + leftText(backAt(g) - now) + '</span>') +
          (g.fast ? '<small class="gr-express">' + (GT().fastMinutes > 0 ? 'Fast' : 'Instant') + '</small>' : g.express ? '<small class="gr-express">Express</small>' : '') + '</div>' +
          (back ? '<button class="btn' + (g.id === firstBack ? ' primary' : '') + '" data-reveal="' + esc(g.id) + '">Reveal grade</button>' : canCancel ? global.MosjesGradeCancel.button(g) : '') + '</li>';
      }).join('') + '</ul></section>';
  }
  /* The countdowns tick while you look; when a card comes back the page redraws with its Reveal button. */
  let ticker = null;
  function stopTick() { clearInterval(ticker); ticker = null; }
  function startTick() {
    stopTick();
    if (!queueOf(Save.me()).some((g) => !isBack(g))) return;
    ticker = setInterval(() => {
      const el = document.getElementById('screen'), now = Date.now();
      let flip = false;
      el.querySelectorAll('[data-left]').forEach((s) => { const ms = +s.dataset.left - now; if (ms <= 0) flip = true; else s.textContent = 'Back in ' + leftText(ms); });
      if (flip) refresh();
    }, 15000);
  }
  function refresh() {
    const el = document.getElementById('screen'), r = Shell.current();
    if (r === 'slabs') renderVault(el);
    else if (r === 'slabs-grade' && flow.step === 'sent') renderGrade(el);
    else stopTick();
  }

  /* Deck-builder (2 Dec): which copies are in your deck, and buttons to put the picked copy in. */
  const Dk = () => global.MosjesDeck;
  const inDeck = (p, copy) => !!(Dk() && copy.uid && Dk().inDeck(p, copy.uid));
  /* The swap buttons are in the Collection's viewer only (withSend): here they did nothing, and the panel has no room. */
  function deckBox(p, cardId, list, i, withSend) {
    if (!Dk() || !Array.isArray(p.deck)) return '';
    const c = list[i], mine = Dk().copiesOf(p, cardId);
    if (inDeck(p, c)) return '<p class="cond-deck in">This copy is in your deck.' + (withSend ? ' Grading it takes it out of your deck.' : '') + '</p>';
    if (!withSend) return '<p class="cond-deck">Not in your deck.</p>';
    /* No copy numbers (20 Dec): "Swap it into my deck" swaps out your plainest, worst looking deck copy; with room left, also "Add". */
    const add = Dk().blocked(p, cardId) ? '' : '<button class="btn small" data-deck-put="' + esc(c.uid) + '">Add this copy to my deck</button>';
    if (!mine.length) return add ? '<div class="cond-deck"><p>Not in your deck.</p>' + add + '</div>' : '<p class="cond-deck">Not in your deck.</p>';
    const L = looks(), score = (u) => { const s = list.find((x) => x.uid === u) || {}; const g = s.scores ? L(s) : { lo: 0, hi: 0 }; return (Copies.FINISH_RANK[s.finish] || 0) * 1000 + g.lo * 10 + g.hi; };
    const out = mine.slice().sort((a, b) => score(a) - score(b))[0], o = list.find((x) => x.uid === out) || {};
    return '<div class="cond-deck"><p>Not in your deck.</p><button class="btn small" data-swap="' + esc(out) + '" data-with="' + esc(c.uid) + '">Swap it into my deck</button>' + add +
      '<small class="cd-out">' + esc(articled(FIN_NAME[o.finish] || 'Plain')) + ' copy goes back to your collection.</small></div>';
  }
  const FIN_NAME = { holo: 'Holo', confetti: 'Confetti', wavey: 'Wavey', dubbel: 'Fuzzy', normal: 'Plain' };
  const articled = (w) => (/^[AEIOU]/.test(w) ? 'An ' : 'A ') + w;
  /* The "looks like 8–10" guess per copy, the same one the Look closer view shows; memoised per draw. */
  function looks() {
    const memo = new Map();
    return (s) => { if (!memo.has(s)) { const r = s.scores ? guessRange(s.scores) : [7, 9]; memo.set(s, { lo: r[0], hi: r[1] }); } return memo.get(s); };
  }
  /* Copy block (Gandalf, 6 Dec: no grade guess, no meters, no Market price check: just the card, its look, and what you can do).
     Copy tabs; on the Slab page (no big card there) the picked copy with its finish; the deck note; withSend adds
     "Send this copy to grading" + "Sell this copy" (Collection's card viewer, whose big card already shows the copy). */
  function condMarkup(p, cardId, copy, withSend) {
    const list = Copies.list(p, cardId);
    if (!list.length) return '';
    const i = Math.min(copy | 0, list.length - 1), d = card(cardId), full = withSend && slotsFull(p);   // no spot: Send is off (7 Dec)
    const CL = global.MosjesCopyList;   // the Collection's viewer: Which foil + a strip of copies, no numbers (20 Dec)
    const tabs = withSend && CL ? CL.markup(list, i, (s) => inDeck(p, s), looks(), (s) => R.renderCard(d, { art: global.UI.art(d), width: '52px', finish: s.finish, condition: s.scores })) : list.length > 1 ? '<div class="cond-copies" role="group" aria-label="Your copies">' + list.map((s, n) =>
      '<button class="chip' + (n === i ? ' on' : '') + (inDeck(p, s) ? ' in-deck' : '') + '" data-copy="' + n + '" aria-pressed="' + (n === i) + '">Copy ' + (n + 1) + (FIN_MARK[s.finish] || '') + (inDeck(p, s) ? ' · deck' : '') + '</button>').join('') + '</div>' : '';
    const look = withSend ? '' : '<div class="cond-look cond-look-solo" aria-hidden="true">' +
      R.renderCard(d, { art: global.UI.art(d), width: 'var(--look-w, 160px)', finish: list[i].finish, anim: list[i].finish !== 'normal', condition: list[i].scores }) + '</div>';
    return '<section class="cond cond-simple" data-cond="' + esc(cardId) + '">' + tabs + look +
      deckBox(p, cardId, list, i, withSend) +
      (withSend ? speedButtons(p, cardId, i) : '') +
      (withSend && global.MosjesSellRaw ? sellRow(p, cardId, list, i) : '') +
      (withSend ? worthLine(cardId, list[i].finish) : '') + '</section>';
  }
  /* Sell to the shop now, or to players at your own price (Gandalf, 21 Dec: js/app/raw-list.js), side by side. */
  function sellRow(p, cardId, list, i) {
    const shop = '<button class="btn big sell-raw" data-sell="' + i + '">Sell for ' + global.MosjesSellRaw.price(cardId, list[i]) + '</button>';
    if (!global.MosjesRawList || !global.MarketService || !global.MarketService.listCard) return shop;
    const deck = inDeck(p, list[i]);
    return '<div class="sell-two">' + shop + global.MosjesRawList.button(cardId, i, deck) + '</div>' +
      (deck ? '<p class="slab-hint">This copy is in your deck: take it out first to sell it to players.</p>' : '');
  }
  /* Collection's viewer (Gandalf, 19 Dec: "Send to grading [FAST/REGULAR] options direct there as buttons"): one button per
     speed, the cheapest one white. A tap sends this copy at once (sendNow); off with a short reason when you can't. */
  function speedButtons(p, cardId, i) {
    const o = offer(p, cardId, i), t = GT(), full = slotsFull(p);
    const b = (speed, cls, what, price, on) => '<button class="btn big' + cls + '" data-send="' + i + '" data-speed="' + speed + '"' + (on ? '' : ' disabled') + '>' +
      what + ' · ' + price + '</button>';
    const why = full ? fullText(p) : !o.can ? 'You need ' + o.cost + ' coins to grade it.' : !o.canFast ? 'Express needs ' + o.fast + ' coins.' : '';
    return '<div class="grade-speeds">' + b('regular', ' primary', 'Grade · ' + hoursText(t.hours), o.cost + ' coins', o.can) +
      b('express', '', 'Express · ' + hoursText(t.expressHours), o.fast + ' coins', o.canFast) +
      (Tk() ? b('fast', ' seal-ticket', fastName(), '1 ticket', o.canTicket) : '') + '</div>' +
      '<p class="slab-hint" data-send-why' + (why ? '' : ' hidden') + '>' + esc(why) + '</p>';
  }
  /* One tap in the viewer: send the copy at that speed, then "Sent to grading" (as from Slab a card). */
  async function sendNow(el, cardId, copy, speed) {
    if (sending) return;
    sending = true;
    el.querySelectorAll('[data-send]').forEach((x) => { x.disabled = true; });
    const r = await send(cardId, copy, { speed });
    sending = false;
    if (r.error) {
      if (!el.isConnected) return toast(r.error);
      mountCondition(el, cardId, copy);
      const w = el.querySelector('[data-send-why]');
      if (w) { w.textContent = r.error; w.hidden = false; }
      return;
    }
    /* Collection (Gandalf, 22 Dec: "don't send the player to another screen, just close the pop-up"): el._onSent closes
       the viewer and you stay on Collection; a short note says when it is back. */
    if (el._onSent) {
      el._onSent();
      return toast(instant() ? 'Graded! Reveal it at the grader in your Slab Vault.' : 'Sent to grading. It comes back ' + backText(backAt(r.sent), Date.now()) + '.');
    }
    flow = Object.assign(FLOW0(), { step: 'sent', sent: r.sent, from: { id: cardId, y: global.scrollY } });   // "Back to Collection" (19 Dec)
    Shell.go('slabs-grade');
  }
  /* Projected worth (Gandalf, 6 Dec): what this card sells for as a slab, from a 7 (the lowest a pulled copy can be) to a
     perfect 10, in this copy's finish (without today's swings). Its own grade stays a secret. */
  function worthLine(cardId, finish) {
    const P = global.MosjesMarketPrices, fin = finish || 'normal';
    if (!P || !P.sellFor) return '';
    const at = (g) => P.sellFor(P.live(cardId, g, fin, 1, false), g, fin);
    const num = global.MosjesMarketUI ? global.MosjesMarketUI.num : String;   // 1.000.000 reads, 1000000 doesn't
    return '<p class="proj-worth">As a slab it sells for <b>' + num(at(7)) + '–' + num(at(10)) + ' coins</b> <small>(grade 7 to 10)</small></p>';
  }
  /* Slab Market (2 Dec): "Grade check" next to the grading fee: what slabs in the guessed range and finish sell for on average. */
  function gradeCheck(root) {
    root.querySelectorAll('[data-gc]').forEach((el) => {
      const [id, lo, hi, fin] = el.dataset.gc.split('|');
      global.MarketService.gradeCheck(id, +lo, +hi, fin).then((r) => {
        if (r.error || !el.isConnected) return;
        const U = global.MosjesMarketUI, F = { holo: ' Holo', confetti: ' Confetti', wavey: ' Wavey', dubbel: ' Fuzzy' };
        el.innerHTML = '<b>Grade check</b> A ' + lo + '–' + hi + (F[fin] || '') + ' slab sells for about ' + U.coins(r.average) + ' on the Market. Grading costs ' + U.coins(r.fee) + '.';
        el.classList.toggle('good', r.average >= r.fee);
      });
    });
  }
  /* Collection's card viewer: MosjesSlabs.mountCondition(el, cardId, copy, onCopy) fills el and handles its own taps.
     onCopy(n, copyData) runs on every (re)draw, so the viewer's big card can show the picked copy (Gandalf, 2 Dec). */
  function mountCondition(el, cardId, copy, onCopy) {
    syncHidden();
    if (onCopy) el._onCopy = onCopy;
    const list = Copies.list(Save.me(), cardId), i = Math.min(copy | 0, Math.max(0, list.length - 1));
    const was = el.querySelector('.cc-strip'), left = was && list[i] && was.dataset.fin === (list[i].finish || 'normal') ? was.scrollLeft : null;
    el.innerHTML = condMarkup(Save.me(), cardId, i, true);
    if (global.MosjesCopyList) global.MosjesCopyList.mount(el.querySelector('.cc-strip'), left);
    gradeCheck(el);
    if (el._onCopy && list[i]) el._onCopy(i, list[i]);
    if (el._condTap) el.removeEventListener('click', el._condTap);
    el._condTap = (ev) => {
      const b = ev.target.closest('[data-copy],[data-foil],[data-send],[data-sell],[data-list-raw],[data-zoom],[data-swap],[data-deck-put]');
      if (!b || !el.contains(b)) return;
      ev.stopPropagation();
      if (b.dataset.foil) { const l = Copies.list(Save.me(), cardId); return mountCondition(el, cardId, global.MosjesCopyList.bestIndex(l, b.dataset.foil, (s) => inDeck(Save.me(), s), looks())); }
      if (b.dataset.swap || b.dataset.deckPut) {
        Save.changeMe((p) => { Dk().ensure(p); if (b.dataset.swap) Dk().swap(p, b.dataset.swap, b.dataset.with); else Dk().addCopy(p, b.dataset.deckPut); });
        mountCondition(el, cardId, copy);
        if (el._onDeck) el._onDeck();
        return;
      }
      if (b.dataset.sell != null) return sellCopy(el, cardId, +b.dataset.sell);
      if (b.dataset.listRaw != null) return listCopy(el, cardId, +b.dataset.listRaw);
      if (b.dataset.zoom != null) global.MosjesCondZoom.open(cardId, +b.dataset.zoom, (n) => mountCondition(el, cardId, n));
      else if (b.dataset.copy != null) mountCondition(el, cardId, +b.dataset.copy);
      else if (b.dataset.speed) sendNow(el, cardId, +b.dataset.send, b.dataset.speed);
      else gradeCopy(cardId, +b.dataset.send);
    };
    el.addEventListener('click', el._condTap);
    return el;
  }
  function toast(text) {
    const t = document.getElementById('toast');
    if (t) { t.textContent = text; t.hidden = false; setTimeout(() => { t.hidden = true; }, 5000); }
  }
  /* Sell a raw copy to the shop (js/app/sell-raw.js), after a yes. el._onSold (Collection) redraws the screen. */
  async function sellCopy(el, cardId, i) {
    const S = global.MosjesSellRaw, c = Copies.list(Save.me(), cardId)[i];
    if (!c) return;
    const n = S.price(cardId, c), deck = inDeck(Save.me(), c);
    const yes = await global.MosjesConfirm.open({ title: 'Sell Copy ' + (i + 1) + '?', ok: 'Sell for ' + num(n) + ' coins',
      html: '<p>The shop pays <b>' + num(n) + ' coins</b> right away.' + (deck ? ' It is in your deck, so your deck misses it.' : '') + '</p>' });
    if (!yes) return;
    const r = await S.sell(cardId, i);
    if (r.error) { toast(r.error); return; }
    if (global.MosjesSfx) global.MosjesSfx.cash();   // js/app/sfx.js
    if (el._onSold) el._onSold(r.coins);
    else mountCondition(el, cardId, 0);
  }
  /* Put a raw copy up for players at your own price (js/app/raw-list.js). It leaves the collection, like a sold one. */
  async function listCopy(el, cardId, i) {
    const r = await global.MosjesRawList.ask(cardId, i);
    if (!r) return;
    if (r.error) { toast(r.error); return; }
    toast('Listed for ' + num(r.price) + ' coins. Players see it on the Market; cancel it under Your listings.');
    if (el._onSold) el._onSold(0);
    else mountCondition(el, cardId, 0);
  }
  /* Open "Slab a card" with this card and copy already picked. */
  function gradeCopy(cardId, copy) {
    flow = { step: 'pick', pick: cardId, copy: copy | 0, made: null, timer: null };
    Shell.go('slabs-grade');
  }

  /* ---------- #slabs: the vault ---------- */
  /* How "Your slabs" is sorted (Gandalf, 8 Dec), remembered on this device. Only the grid's order: the showcase and the
     grader's list stay as they are. */
  const SORT_KEY = 'mosjes.bench.vault-sort';
  function vaultSort() {
    try {
      const [key, turned] = String(global.localStorage.getItem(SORT_KEY) || '').split(':');
      if (global.MosjesCollSort.VAULT_SORTS.some((x) => x[0] === key)) return { key, turned: turned === 'turned' };
    } catch (e) { /* private mode */ }
    return picked;
  }
  let picked = { key: 'new', turned: false };   // also the choice when the device keeps nothing
  function pickVaultSort(key) {
    const now = vaultSort();
    picked = { key, turned: global.MosjesCollSort.next(key, now.key, now.turned) };
    try { global.localStorage.setItem(SORT_KEY, key + (picked.turned ? ':turned' : '')); } catch (e) { /* private mode */ }
  }
  const VF = () => global.MosjesVaultFilter;
  const shown = (p) => (VF() ? VF().shown(p.slabs) : p.slabs);
  function shelf(p) {
    const v = p.slabVault || {}, now = vaultSort(), CS = global.MosjesCollSort;
    if (!p.slabs.length) return '';
    const list = shown(p);   // the Show row (js/app/vault-filter.js, 20 Dec)
    return '<section class="slab-shelf' + (picking() ? ' vs-mode' : '') + '">' + (Pk() ? Pk().head(p, list.length) : '<h2>Your slabs <small>' + p.slabs.length + '</small></h2>') +
      (p.slabs.length > 1 ? CS.bar(CS.VAULT_SORTS, now.key, now.turned) : '') + (VF() ? VF().bar(p.slabs) : '') +
      (list.length ? '<div class="slab-grid">' + CS.orderSlabs(list, now.key, now.turned).map((s) => slabCell(s, s.id === v.featured)).join('') + '</div>'
        : '<p class="slab-hint vf-none">No slabs match. Tap All to see them all.</p>') + (Pk() ? Pk().bar(p) : '') + '</section>';
  }
  function renderVault(el) {
    syncHidden();
    numberOld(Save.me());
    const p = Save.me(), top = featuredSlab(p), v = p.slabVault || {}, now = Date.now();
    const canPay = p.coins >= cheapestFee(), loose = Object.keys(p.collection).some((id) => p.collection[id] > 0);
    const full = slotsFull(p), anyBack = queueOf(p).some((g) => isBack(g, now));
    const cta = '<button class="btn' + (anyBack ? '' : ' primary') + ' big" data-do="grade"' + (full ? ' disabled' : '') + '>Slab a card · from ' + cheapestFee() + ' coins</button>' +
      (full ? '<p class="slab-hint">' + esc(fullText(p)) + '</p>'
        : !canPay ? '<p class="slab-hint">You have ' + p.coins + ' coins. Win games to save up.</p>' : !loose ? '<p class="slab-hint">No loose cards yet. Open a pack first.</p>' : '');
    const hero = top
      ? '<section class="glass slab-hero ' + tier(top.grade) + '"><div class="sh-text"><p class="eyebrow">' + (top.id === v.featured ? 'Your showcase' : 'Newest in your vault') + '</p>' +
        '<h2>' + esc(card(top.cardId).name) + (card(top.cardId).epithet ? ' <span>' + esc(card(top.cardId).epithet) + '</span>' : '') + '</h2>' +
        '<p class="sh-grade"><span class="num' + (top.grade === 10 ? ' slab-rainbow' : '') + '">' + esc(top.grade) + '</span>' + labelOf(top.grade) + '</p>' +
        '<div class="sh-actions"><button class="btn" data-open="' + esc(top.id) + '">View slab</button></div></div>' +
        '<button class="sh-slab" data-open="' + esc(top.id) + '" aria-label="View this slab">' + slab(top, { width: 'var(--hero-w)' }) + '</button></section>'
      : '<section class="glass slab-hero empty"><div class="sh-text"><h2>No slabs yet</h2>' +
        '<p class="sh-sub">' + (queueOf(p).length ? 'Your first card is at the grader.' : 'Send a card to grading to see its grade.') + '</p></div></section>';
    el.innerHTML = '<div class="shell-page slabs-page">' + bar(p, 'Slab Vault', 'home') + hero +
      graderShelf(p, now, true) +
      '<div class="slab-cta">' + cta + (Tk() ? Tk().row() : '') + (global.MosjesCometsUI ? global.MosjesCometsUI.row() : '') + '</div>' +
      (Pk() ? Pk().doneLine() : '') + shelf(p) + '<section class="slab-held" data-swap-held hidden></section></div>';
    if (global.MosjesSwapUI) global.MosjesSwapUI.fillVault(el);
    startTick();
    followPrices(el);
    if (Tk()) Tk().mount(el);
    if (global.MosjesCometsUI) global.MosjesCometsUI.mount(el);
    el.onclick = (ev) => {
      if (ev.target.closest('[data-held]')) return Shell.go('market-swap');
      const redrawShelf = () => { const sh = el.querySelector('.slab-shelf'); if (sh) sh.outerHTML = shelf(Save.me()); };
      if (global.MosjesVaultSellUI && global.MosjesVaultSellUI.handle(el, ev.target, () => renderVault(el), redrawShelf)) return;
      const f = ev.target.closest('.vault-show [data-fin], .vault-show [data-ten]');
      if (f && VF() && VF().tap(f)) {   // only the shelf again, the tapped chip keeps the focus
        el.querySelector('.slab-shelf').outerHTML = shelf(Save.me());
        const again = el.querySelector(f.dataset.fin != null ? '.vault-show [data-fin="' + f.dataset.fin + '"]' : '.vault-show [data-ten]');
        if (again) again.focus({ preventScroll: true });
        return;
      }
      const b = ev.target.closest('[data-do],[data-open],[data-reveal],[data-cancel],[data-sort]');
      if (!b) return;
      if (b.dataset.sort) {   // only the shelf is drawn again: the rest of the page stays put
        pickVaultSort(b.dataset.sort);
        el.querySelector('.slab-shelf').outerHTML = shelf(Save.me());
        el.querySelector('.slab-shelf [data-sort="' + b.dataset.sort + '"]').focus({ preventScroll: true });
        return;
      }
      if (b.dataset.reveal) return reveal(b.dataset.reveal);
      if (b.dataset.cancel) return cancelGrading(b.dataset.cancel);
      if (b.dataset.open) return open(b.dataset.open);
      if (b.dataset.do === 'home') Shell.go('dashboard');
      if (b.dataset.do === 'grade') Shell.go('slabs-grade');
    };
  }

  /* Online, today's prices (the Market's Heat) can come in after the vault is drawn, and they change while you look: the
     Value sort then goes by the new Sell prices (20 Dec). Only the shelf, and only when its order changed. No extra reads:
     the Market's own change callback. */
  let stopPrices = null;
  function followPrices(el) {
    if (stopPrices) stopPrices();
    const M = global.MarketService;
    stopPrices = M && M.watch ? M.watch(() => {
      const sh = el.querySelector('.slab-shelf');
      if (Shell.current() !== 'slabs' || !sh) return;
      const now = vaultSort(), want = global.MosjesCollSort.orderSlabs(shown(Save.me()), now.key, now.turned).map((s) => s.id).join();
      const has = Array.from(sh.querySelectorAll('.slab-tile')).map((t) => t.dataset.open || t.dataset.tick || '').join();
      if (want !== has) sh.outerHTML = shelf(Save.me());
    }) : null;
  }

  /* Take a card back from the grader, after a yes (js/app/grade-cancel.js). */
  async function cancelGrading(id) {
    const r = await global.MosjesGradeCancel.ask(id);
    if (!r) return;
    toast(r.error || r.text);
    refresh();
  }

  /* ---------- #slabs-grade: pick → sent (at the grader) … back → reveal: sealing → result ---------- */
  const FLOW0 = () => ({ step: 'pick', pick: null, copy: 0, made: null, sent: null, timer: null });
  let flow = FLOW0();
  function stopRoll() { if (global.MomentFx && MomentFx.kind === 'grade') MomentFx.cancel(); }   // only our own moment: 76-05's 'vault' moment runs across this leave()

  function renderGrade(el) {
    syncHidden();
    const p = Save.me();
    if (flow.step !== 'pick' || !flow.pick) global.MosjesBack.drop();   // no panel open: Back leaves the page again
    if (flow.step === 'pick') return pickView(el, p);
    if (flow.step === 'sent') return sentView(el, p);
    if (flow.step === 'reveal') return playReveal(el);
    resultView(el, p);
  }
  /* Sending a copy: the price (also Express), whether you can, and why not. cardId null = nothing picked yet. Shared by this
     page and the pop-up on the opened booster box (js/app/grade-pop.js). */
  function offer(p, cardId, copy) {
    const t = GT(), full = slotsFull(p), cost = cardId ? copyFee(p, cardId, copy) : cheapestFee(), fast = expressCost(cost);
    return { cost, fast, can: !!cardId && !full && p.coins >= cost, canFast: !!cardId && !full && p.coins >= fast, canTicket: !!cardId,
      why: full ? fullText(p) : !cardId ? 'Pick a card first.' : p.coins < cost ? 'You need ' + cost + ' coins; you have ' + p.coins + '.'
        : instant() ? 'Instant for you: it comes back right away. Grades are final.'
        : 'It comes back in ' + hoursText(t.hours) + ' with its grade. Grades are final.' };
  }
  /* What it does and its price: one line, or two on a phone's "Slab a card" (slabs.css .sb), where the buttons sit side by side. */
  const sendLabel = (what, coins, picked) => '<span class="sb"><span>' + what + '</span><i> · </i><span>' + (picked ? '' : 'from ') + coins + ' coins</span></span>';
  const sendButtons = (o, picked) => instant()   // the owner's instant grading: one button, no Express or ticket
    ? '<button class="btn primary big" data-do="seal"' + (o.can ? '' : ' disabled') + '>' + sendLabel('Grade now', o.cost, picked) + '</button>'
    : '<button class="btn primary big" data-do="seal"' + (o.can ? '' : ' disabled') + '>' + sendLabel('Send to grading', o.cost, picked) + '</button>' +
    '<button class="btn big seal-fast" data-do="express"' + (o.canFast ? '' : ' disabled') + '>' + sendLabel('Express · ' + hoursText(GT().expressHours), o.fast, picked) + '</button>' +
    (Tk() ? '<button class="btn big seal-ticket" data-do="fast"' + (o.canTicket ? '' : ' disabled') + '>' + ticketLabel(picked) + '</button>' : '');
  /* The 10-minute grader (21 Dec): paid with one fast ticket, no coins. */
  const ticketLabel = () => '<span class="sb"><span>' + fastName() + '</span><i> · </i><span>1 ticket</span></span>';
  const SPEED_OF_DO = { seal: 'regular', express: 'express', fast: 'fast' };
  const X_BTN = '<button type="button" class="x-close seal-x" data-do="unpick" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  function pickView(el, p) {
    /* Like the Collection (Gandalf, 8 Dec: he couldn't find his Wavey Martin): by card number, each tile your best copy
       with its foil tag, and a tap picks that copy. */
    const ids = Object.keys(E.defs).filter((id) => p.collection[id] > 0).sort((a, b) => (card(a).number || 0) - (card(b).number || 0));
    if (flow.pick && !(p.collection[flow.pick] > 0)) flow.pick = null;
    if (flow.pick && flow.copy >= p.collection[flow.pick]) flow.copy = 0;
    const o = offer(p, flow.pick, flow.copy);
    const grid = ids.length
      ? '<div class="pick-grid">' + ids.map((id) => {
        const d = card(id), on = id === flow.pick, best = Copies.bestCopy(p, id) || {};
        return '<button class="pick' + (on ? ' on' : '') + '" data-pick="' + esc(id) + '" aria-pressed="' + on + '" aria-label="Pick ' + esc(title(d)) + '">' +
          R.renderCard(d, { art: global.UI.art(d), width: 'var(--pick-w)', finish: best.finish || 'normal', condition: best.scores || null }) +
          global.MosjesCollection.finTag(best) + '<span class="pk-n">×' + p.collection[id] + ' loose</span></button>';
      }).join('') + '</div>'
      : '<section class="glass slab-empty"><h2>No loose cards</h2><p>Open a pack to get cards you can slab.</p></section>';
    const sel = flow.pick ? card(flow.pick) : null;
    const was = el.querySelector('.seal-panel .cond-copies'), wasTop = was && was.closest('[data-cond]').dataset.cond === flow.pick ? was.scrollTop : 0;
    el.innerHTML = '<div class="shell-page slabs-page grade-page">' + bar(p, 'Slab a card', 'vault') +
      '<div class="grade-cols"><div class="grade-pick">' + grid + '</div>' +
      '<aside class="glass seal-panel' + (sel ? ' picked' : '') + '">' + (sel ? X_BTN : '') + '<div class="seal-body"><p class="eyebrow">Seal &amp; grade</p>' +
      '<h2>' + (sel ? esc(title(sel)) : 'No card picked') + '</h2>' +
      (sel ? '<p class="seal-left">You have ' + p.collection[flow.pick] + ' loose cop' + (p.collection[flow.pick] === 1 ? 'y' : 'ies') + '. After this: ' + (p.collection[flow.pick] - 1) + '.</p>' : '') +
      (sel ? condMarkup(p, flow.pick, flow.copy, false) : '') +
      '</div><div class="seal-foot"><p class="slab-hint" data-why>' + esc(o.why) + '</p>' +
      sendButtons(o, !!sel) + '</div></aside></div></div>';
    showCopy(el, wasTop);
    gradeCheck(el);
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-do],[data-pick],[data-copy],[data-zoom]');
      if (!b) return;
      if (b.dataset.zoom != null) return global.MosjesCondZoom.open(flow.pick, +b.dataset.zoom, (n) => { flow.copy = n; renderGrade(el); });
      if (b.dataset.copy != null) { flow.copy = +b.dataset.copy; return renderGrade(el); }
      if (b.dataset.pick) {
        if (!flow.pick && global.matchMedia('(max-width: 1099px)').matches) global.MosjesBack.arm(() => unpick(el));   // Back closes the panel (phones)
        flow.pick = b.dataset.pick === flow.pick ? null : b.dataset.pick; flow.copy = flow.pick ? Math.max(0, Copies.bestIndex(Save.me(), flow.pick)) : 0;
        return renderGrade(el);
      }
      if (b.dataset.do === 'unpick') return unpick(el);
      if (b.dataset.do === 'vault') Shell.go('slabs');
      if (SPEED_OF_DO[b.dataset.do]) startSend(el, SPEED_OF_DO[b.dataset.do]);
    };
  }
  /* The × on the panel, or Back (Gandalf, 17 Dec: on a phone the picked card was behind it). */
  function unpick(el) {
    if (flow.step !== 'pick' || !flow.pick) return;
    const id = flow.pick;
    flow.pick = null; flow.copy = 0; renderGrade(el);
    const t = el.querySelector('[data-pick="' + id + '"]');
    if (t) t.focus({ preventScroll: true });
  }
  /* Many copies scroll in their own box: keep it where it was, and the picked copy in view (only this box moves, not the page). */
  function showCopy(el, top) {
    const box = el.querySelector('.seal-panel .cond-copies'), on = box && box.querySelector('.chip.on');
    if (!on) return;
    box.scrollTop = top;
    const b = box.getBoundingClientRect(), c = on.getBoundingClientRect();
    if (c.top < b.top) box.scrollTop -= b.top - c.top;
    else if (c.bottom > b.bottom) box.scrollTop += c.bottom - b.bottom;
  }
  /* Send the picked copy to the grader (paid now), then show when it comes back. One at a time: the cert takes a moment. */
  let sending = false;
  async function startSend(el, speed) {
    if (sending) return;
    sending = true;
    const mine = flow;
    el.querySelectorAll('[data-do="seal"], [data-do="express"], [data-do="fast"]').forEach((b) => { b.disabled = true; });
    const r = await send(flow.pick, flow.copy, { speed });
    sending = false;
    if (flow !== mine || Shell.current() !== 'slabs-grade') { if (!r.error) refresh(); return; }   // you went elsewhere
    if (r.error) { renderGrade(el); const w = el.querySelector('[data-why]'); if (w) w.textContent = r.error; return; }
    flow = Object.assign(FLOW0(), { step: 'sent', sent: r.sent });
    renderGrade(el);
  }
  function sentView(el, p) {
    const g = flow.sent, d = card(g.slab.cardId), now = Date.now(), fin = g.slab.finish || 'normal';
    const from = flow.from && global.MosjesCollection && global.MosjesCollection.backTo ? flow.from : null;   // sent from the Collection's pop-up
    const head = from ? global.MosjesHead.bar({ title: 'Sent to grading', back: 'collection', cls: 'slab-bar', coins: p.coins }) : bar(p, 'Sent to grading', 'vault');
    el.innerHTML = '<div class="shell-page slabs-page sent-page">' + head +
      '<section class="glass sent-box" role="status"><div class="sent-card" aria-hidden="true">' +
      R.renderCard(d, { art: global.UI.art(d), width: '108px', finish: fin, anim: fin !== 'normal' }) + '</div>' +
      '<div class="sent-text"><p class="eyebrow">' + (g.fast ? (GT().fastMinutes > 0 ? 'Fast grading' : 'Instant grading') : g.express ? 'Express grading' : 'Off to the grader') + '</p><h2>' + esc(title(d)) + '</h2>' +
      '<p>' + (isBack(g, now) ? 'It is back! Reveal its grade below.' : 'It comes back <b>' + esc(backText(backAt(g), now)) + '</b>.') + '</p></div></section>' +
      graderShelf(p, now) +
      '<div class="reveal-actions">' + (from ? '<button class="btn primary big" data-do="coll">Back to Collection</button>' : '') +
      '<button class="btn' + (from ? '' : ' primary') + ' big" data-do="vault">To the vault</button><button class="btn big" data-do="again">Slab another</button></div></div>';
    startTick();
    el.onclick = (ev) => {
      if (from && ev.target.closest('.app-back')) { ev.preventDefault(); return global.MosjesCollection.backTo(from.id, from.y); }   // the arrow too
      const b = ev.target.closest('[data-do],[data-reveal]');
      if (!b) return;
      if (b.dataset.do === 'coll') return global.MosjesCollection.backTo(from.id, from.y);
      if (b.dataset.reveal) return reveal(b.dataset.reveal);
      if (b.dataset.do === 'vault') return Shell.go('slabs');
      if (b.dataset.do === 'again') { flow = FLOW0(); renderGrade(el); }
    };
  }
  /* ---------- numbered 10s (7 Dec, every version since 8 Dec; js/market/toppers.js) ---------- */
  const Tp = () => global.MosjesToppers;
  const noText = (s) => (Tp() ? Tp().text(s) : '');
  const needsNumber = (s) => !!(Tp() && global.MarketService && Tp().numbered(s) && !s.topper);
  const claiming = new Set();
  /* A 10 gets its number when you reveal it. */
  async function numberThenReveal(g) {
    if (claiming.has(g.id)) return null;
    claiming.add(g.id);
    const r = await global.MarketService.claimTopper(g.slab);
    claiming.delete(g.id);
    if (r.error) { if (global.MosjesConfirm) global.MosjesConfirm.open({ title: 'Not revealed yet', ok: 'OK', html: '<p>' + esc(r.error) + '</p>' }); return null; }
    Save.changeMe((p) => {
      const x = queue(p).find((q) => q.id === g.id);
      if (!x) return;
      if (r.no) x.slab.topper = Tp().stamp(r.no);
    });
    return show(g.id);
  }
  /* 10s without a number (older ones, or bought from a trader) get one when you look at your vault: oldest first, one by
     one. A claim that fails says so, and the slab asks again next time. */
  const asked = new Set();
  async function numberOld(p) {
    const waiting = (p.slabs || []).filter((s) => needsNumber(s) && !asked.has(s.id)).sort((a, b) => (a.at || 0) - (b.at || 0));
    waiting.forEach((s) => asked.add(s.id));
    for (const s of waiting) {
      const r = await global.MarketService.claimTopper(s);
      if (r.error) { asked.delete(s.id); toast(r.error); continue; }
      if (!r.no) continue;
      Save.changeMe((q) => { const x = q.slabs.find((y) => y.id === s.id); if (x && x.grade >= 10) x.topper = Tp().stamp(r.no); });
      if (Shell.current() === 'slabs') refresh();
    }
  }
  /* A card back from the grader: into the vault, then the grade moment plays on #slabs-grade. */
  function reveal(id) {
    const g = queueOf(Save.me()).find((x) => x.id === id);
    if (g && isBack(g) && needsNumber(g.slab)) return numberThenReveal(g);   // a Promise: it asks the market first
    return show(id);
  }
  function show(id) {
    const made = collect(id);
    if (!made) return null;
    stopTick();
    flow = Object.assign(FLOW0(), { step: 'reveal', made });
    if (Shell.current() === 'slabs-grade') renderGrade(document.getElementById('screen'));
    else Shell.go('slabs-grade');
    return made;
  }
  /* Phase 76 (D-09 / D-10): the grade was fixed when the card was sent; the sealing moment
     (js/app/fx-seal.js on MomentFx) only plays it back. Tap to skip (D-08); Off / reduced motion shows the result at once (D-13). */
  function playReveal(el) {
    const made = flow.made;
    if (!global.MomentFx || !MomentFx.on()) { flow.step = 'result'; renderGrade(el); return; }
    flow.step = 'sealing';
    renderGrade(el);
    const toResult = () => { flow.step = 'result'; if (Shell.current() === 'slabs-grade') renderGrade(el); };
    const stage = el.querySelector('.reveal-stage');
    // 76-04 (D-05..D-08): bars, slot roll, landing and slam follow the sealing in the same moment.
    const steps = global.MosjesSealFx.steps(stage).concat(global.MosjesGradeFx.steps(stage, made, {
      tier: tier(made.grade), label: labelOf(made.grade),   // 8.5 → 'NM-MT+' (LABEL has whole grades only)
      finalSlabHtml: slab(made, { width: 'var(--reveal-w)', holo: true }) }));
    MomentFx.run('grade', steps, toResult, { tapSkip: true, passThrough: '[data-do=vault], .app-back' });
  }
  /* "2 flaws: off-centre, a crease." Every flaw costs 1 point (condition v2, 2 Dec). Words match look v4 (19 Dec):
     surface 9.5-9 is scratches, creases from 8.5; print is ink flaws. */
  const FLAW_WORD = { centering: ['off-centre', 'off-centre'], corners: ['a dinged corner', 'dinged corners'], print: ['an ink flaw', 'ink flaws'] };
  const creaseText = (n) => (n < 1.5 ? 'light scratches' : n < 2 ? 'a small crease' : n < 3 ? 'two small creases' : n < 5 ? 'two creases' : n < 5.5 ? 'two big creases' : 'a bad bend');
  function flawText(sc) {
    const LIGHT = { corners: 'a scuffed corner', print: 'a faint ink speck' };   // a half flaw (20 steps, 6 Dec)
    const bits = Copies.PARTS.map((k) => [k, 10 - Copies.half(sc[k])]).filter((x) => x[1] > 0)
      .map(([k, n]) => (k === 'centering' ? (n > 1 ? 'clearly ' : n < 1 ? 'a hair ' : 'a bit ') + 'off-centre'
        : k === 'surface' ? creaseText(n)   // the size of the creases, not their number (7 Dec)
        : n === 0.5 ? LIGHT[k] : n === 1 ? FLAW_WORD[k][0] : Math.ceil(n) + ' ' + FLAW_WORD[k][1]));
    const n = Copies.PARTS.reduce((a, k) => a + 10 - Copies.half(sc[k]), 0);
    return Copies.flawWord(n) + ': ' + bits.join(', ') + '.';
  }
  function resultView(el, p) {
    const s = flow.made, d = card(s.cardId), done = flow.step === 'result', g = s.grade;
    const left = p.collection[s.cardId] | 0;
    const head = g === 10 ? 'GEM MINT 10!' : g === 9.5 ? '9.5! One flaw from perfect.' : g >= 9 ? 'Mint ' + g + '. So close.' : g >= 7 ? 'Solid ' + g + '.' : 'Rough one: ' + g + '.';
    const sub = g === 10 ? (noText(s) ? 'No. ' + esc(noText(s)) + '. ' : '') + 'A perfect copy.'
      : flawText(s.scores) + ' ' + (left > 0 ? 'You have ' + left + ' more loose cop' + (left === 1 ? 'y' : 'ies') + ' of ' + esc(d.name) + ' to try.' : 'Pull another ' + esc(d.name) + ' to chase a 10.');
    el.innerHTML = '<div class="shell-page slabs-page reveal-page">' + bar(p, done ? 'Graded' : 'Sealing', 'vault') +
      '<div class="reveal-stage' + (done && g === 10 ? ' ten' : '') + '"><i class="burst" aria-hidden="true"></i>' +
      slab(done ? s : Object.assign({}, s, { grade: null }), { width: 'var(--reveal-w)', cls: done ? '' : 'sfx-open', holo: true }) +
      global.MosjesGradeFx.barsHtml(s, { final: done }) + '</div>' +   // D-16: the score strip under the slab
      (done && flow.sold ? '<div class="reveal-text" role="status"><h2>Sold for ' + num(flow.sold) + ' coins.</h2><p>You now have ' + num(p.coins) + ' coins.</p></div>' +
        '<div class="reveal-actions"><button class="btn primary big" data-do="again">Slab another</button><button class="btn big" data-do="vault">To the vault</button></div>'
      : done ? '<div class="reveal-text" role="status"><h2>' + head + '</h2><p>' + sub + '</p></div>' +
        '<div class="reveal-actions"><button class="btn primary big" data-do="view">Put in vault</button>' +
        (global.MarketService ? '<button class="btn big" data-do="sell" disabled>Sell</button>' : '') + '<button class="btn big" data-do="again">Slab another</button></div>'
        : '<div class="reveal-text" role="status"><h2>Grading…</h2><p>Checking centering, corners, surface and print.</p></div>') + '</div>';
    if (done && !flow.sold) priceSell(el);
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-do]');
      if (!b) return;
      if (b.dataset.do === 'vault') return Shell.go('slabs');
      if (flow.step !== 'result') return;
      if (b.dataset.do === 'sell') return sellMade(el, b);
      // Phase 76 (D-11): the slab flies to its tile in the vault (js/app/fx-travel.js). Off: plain Shell.go.
      if (b.dataset.do === 'view') global.MosjesTravelFx.vault(el.querySelector('.reveal-stage .holo-host') || el.querySelector('.reveal-stage .mslab'), flow.made.id,
        () => { history.pushState(null, '', '#slabs'); Shell.showNow('slabs'); }, () => Shell.go('slabs'));
      if (b.dataset.do === 'again') { flow = FLOW0(); renderGrade(el); }
    };
  }

  /* Sell the slab you just graded, right on the result (Gandalf, 19 Dec): the Slab Vault's own instant sale
     (MarketService.quote / quickSell, js/app/market-sell.js): same price, same yes, same daily limit. */
  const num = (n) => (global.MosjesMarketUI ? global.MosjesMarketUI.num(n) : String(n));
  async function priceSell(el) {
    const b = el.querySelector('.reveal-actions [data-do=sell]'), made = flow.made;
    if (!b) return;
    const q = await global.MarketService.quote(made.id);
    if (!b.isConnected || flow.made !== made || q.error) return;
    b.dataset.price = q.sell;
    b.textContent = 'Sell for ' + num(q.sell);
    b.disabled = q.quickLeft === 0;   // the daily limit (config.dailySellLimit, off by default)
  }
  async function sellMade(el, b) {
    const n = +b.dataset.price, made = flow.made;
    if (!n) return;
    const yes = await global.MosjesConfirm.open({ title: 'Sell this slab?', html: '<p>You get <b>' + num(n) + ' coins</b> right away. The slab does not go to your vault.</p>', ok: 'Sell for ' + num(n) + ' coins' });
    if (!yes || flow.made !== made) return;
    b.disabled = true;
    const r = await global.MarketService.quickSell(made.id);
    if (flow.made !== made) return;
    if (r.error) { toast(r.error); b.disabled = false; return; }
    flow.sold = r.coins != null ? r.coins : n;
    if (global.MosjesSfx) global.MosjesSfx.cash();
    renderGrade(el);
  }

  /* ---------- #slab: one slab ---------- */
  const Cm = () => global.MosjesCometsUI;   // the Comets boost as an extra of the slab (js/app/comets-ui.js)
  function renderDetail(el) {
    const p = Save.me(), v = p.slabVault || {}, s = p.slabs.find((x) => x.id === v.open);
    if (!s) { Shell.showNow('slabs'); return; }
    const d = card(s.cardId), on = v.featured === s.id;
    const scores = Copies.report(s.scores, s.grade);   // numbers only: a bought slab carries the seller's report
    const report = PARTS.map(([k, name, what]) => '<div class="part' + (scores[k] < 10 ? ' low' : '') + '"><b>' + scores[k] + '</b><span>' + name + '</span><small>' + (scores[k] < 10 ? Copies.flawWord(10 - scores[k]) + ' · ' : '') + what + '</small></div>').join('');
    el.innerHTML = '<div class="shell-page slabs-page detail-page">' + bar(p, 'Slab Vault', 'vault') +
      '<div class="detail-cols"><div class="detail-stage ' + tier(s.grade) + '">' + slab(s, { width: 'var(--detail-w)', holo: true }) + '</div>' +
      '<div class="detail-side"><div class="detail-head"><p class="eyebrow">' + esc(certText(s.cert) + (noText(s) ? ' · No. ' + noText(s) : '')) + '</p><h2>' + esc(d.name) + (d.epithet ? ' <span>' + esc(d.epithet) + '</span>' : '') + '</h2>' +
      '<p class="sh-grade"><span class="num' + (s.grade === 10 ? ' slab-rainbow' : '') + '">' + esc(s.grade) + '</span>' + labelOf(s.grade) + '</p>' + global.MosjesTopTier.tag(s.cardId) + '</div>' +
      '<section class="glass report"><div class="rp-head"><h3>Grade report</h3><small>set when it became yours, final</small></div>' +
      '<div class="parts">' + report + '</div>' +
      '<p class="rp-note">Slabbed ' + esc(dateText(s.at)) + '</p></section>' +
      (global.MosjesPopUI ? global.MosjesPopUI.box(s) : '') +   // how many exist, like PSA (js/app/pop-ui.js)
      (s.listing ? '<p class="slab-listed"><span class="pin sale">For sale</span> Listed for players: no showcase while it is listed.</p>' : '') +
      (s.ruil ? '<p class="slab-listed">A Traded Slab from Daggoe Van Obby. It can never be sold. You can only swap it.</p>' : '') +
      '<div class="detail-actions"><button class="btn ' + (on ? '' : 'primary') + ' big" data-do="feature" aria-pressed="' + on + '"' + (s.listing ? ' disabled' : '') + '>' + (on ? 'Your showcase slab' : 'Make it my showcase') + '</button>' +
      (global.MosjesMarketSell && !s.ruil ? global.MosjesBuyUI.button(s, 'class="btn big" data-do="sell"', s.listing ? 'Your listing' : 'Sell this slab') : '') +
      (global.MosjesMarketSell && !s.listing && !s.ruil ? global.MosjesBuyUI.button(s, 'class="btn big" data-do="put-up"', 'Put up for sale') : '') +
      (s.listing && global.MarketService ? '<button class="btn big" data-do="unlist">Cancel listing</button>' : '') +   // Gandalf, 18 Dec: cancel right here
      (global.MosjesSwapUI && !s.listing ? global.MosjesBuyUI.button(s, 'class="btn big" data-do="swap"', 'Put up for trade') : '') +
      global.MosjesBuyUI.undo(s, 'big') +
      (global.MosjesStudioUI ? global.MosjesStudioUI.button(s) : '') + (Cm() ? Cm().button(s) : '') + '<button class="btn big" data-do="how" aria-expanded="false">How grading works</button>' + zoomBtn() + '</div>' +
      '<section class="glass how" hidden><h3>How grading works</h3><ul>' +
      '<li>Every card you own has a secret grade from the moment it is yours. You can’t see it until you slab it.</li>' +
      '<li>Look at a card first: each flaw you can see (off-centre, a dinged corner, a scratch or crease, an ink flaw) takes 1 point off that part, a small one (a scuff, a faint crease) ½ point.</li>' +
      '<li>Sending a card to grading costs from ' + cheapestFee() + ' coins: more for rarer cards (Holo and Confetti cost the same). The copy goes into a clear case, so it leaves your loose cards.</li>' +
      '<li>Grading takes ' + hoursText(GT().hours) + '. Express takes ' + hoursText(GT().expressHours) + ' for ' + GT().expressFee + '× the fee.' + (Tk() ? (GT().fastMinutes > 0 ? ' Fast takes ' + hoursText(GT().fastMinutes / 60) : ' Instant is back at once') + ' for 1 fast ticket (no coins, no grading spot).' : '') + (instant() ? ' You can send as many cards to the grader as you like.' : ' At most ' + GT().slots + ' cards can be at the grader at once.') + '</li>' +
      '<li>The card is checked on four things: centering, corners, surface and print, each in steps of ½. The lowest score is the grade (9.5·10·10·10 is a 9.5).</li>' +
      '<li>Grades go up to 10 (Gem Mint) in steps of ½. A 10 needs four perfect parts; most copies are a 7 to 8.5.</li>' +
      '<li>Grades are final. Want a better one? Slab another copy.</li></ul></section></div></div></div>';
    sellPrice(el, s);
    if (global.MosjesPopUI) global.MosjesPopUI.fill(el);
    if (Cm()) Cm().watch(el, () => renderDetail(el));   // a Comets boost that waits: its button appears once the count is read
    el.onclick = (ev) => {
      if (Cm() && Cm().click(ev, s, () => renderDetail(el))) return;
      const b = ev.target.closest('[data-do]');
      if (!b) return;
      if (b.dataset.do === 'vault') Shell.go('slabs');
      if (b.dataset.do === 'feature' && !s.listing) { Save.changeMe((q) => { vault(q).featured = s.id; }); renderDetail(el); }
      if (b.dataset.do === 'sell') global.MosjesMarketSell.open(s.id);
      if (b.dataset.do === 'put-up') global.MosjesMarketSell.open(s.id, true);
      if (b.dataset.do === 'unlist') unlist(el, s, b);
      if (b.dataset.do === 'swap') global.MosjesSwapUI.putUp(s.id);
      if (b.dataset.do === 'zoom') zoom(s);
      if (b.dataset.do === 'how') {
        const box = el.querySelector('.how'); box.hidden = !box.hidden;
        b.setAttribute('aria-expanded', String(!box.hidden));
        if (!box.hidden) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    };
  }

  /* Cancel a listing right from the Vault page: the slab is yours to use again (Gandalf, 18 Dec 2026). */
  async function unlist(el, s, b) {
    const yes = await global.MosjesConfirm.open({ title: 'Cancel this listing?', html: '<p>The slab stays in your vault and is no longer for sale.</p>', ok: 'Cancel listing' });
    if (!yes) return;
    b.disabled = true;
    const r = await global.MarketService.cancelListing(s.listing);
    if (!el.isConnected) return;
    if (r.error) { b.disabled = false; const note = el.querySelector('.slab-listed'); if (note) note.textContent = r.error; return; }
    renderDetail(el);
  }
  /* "Sell this slab" becomes "Sell for X" once the Market answers (one number, Gandalf 7 Dec). */
  function sellPrice(el, s) {
    const b = el.querySelector('[data-do="sell"]');
    if (!b || s.listing || !global.MarketService) return;
    global.MarketService.quote(s.id).then((q) => {
      if (q.error || !b.isConnected || b.disabled) return;
      b.textContent = 'Sell for ' + global.MosjesMarketUI.num(q.sell);
    });
  }
  /* Super zoom on a whole slab (Gandalf, 6 Dec 2026: "i also wanna zoom into this card, its the slab!!"): js/app/card-zoom.js. */
  function zoom(s) {
    if (!global.MosjesCardZoom || !s) return;
    global.MosjesCardZoom.open(slab(s, { width: 'min(88vw, calc(80vh / 1.5))', holo: true }), 'Slab, zoomed in');
  }
  const zoomBtn = () => (global.MosjesCardZoom ? '<button class="btn big" data-do="zoom" aria-label="Zoom in on this slab">⤢ Zoom</button>' : '');
  /* A slab of yours as a pop-up over the page you are on (Gandalf, 6 Dec: from the Collection, so you can go back to it).
     The Market's look-closer pop-up (js/app/market-look.js), with a way through to the Slab Vault page. */
  function peek(id) {
    const p = Save.me(), s = p && p.slabs.find((x) => x.id === id);
    if (!s) return;
    if (!global.MosjesMarketLook) { open(id); return; }
    const BU = global.MosjesBuyUI;   // bought just now: the time left and the Undo (7 Dec)
    const W = global.MosjesWorth, worth = W && W.ready() ? W.slabNow(s) : 0;   // what the shop pays now, as "Sell for" (20 Dec)
    global.MosjesMarketLook.open(s, { title: 'Your Slab Vault', zoom: true, worth, note: BU ? BU.wait(s) + ' ' + BU.undo(s) : '', action: { label: 'Open in Slab Vault', run: () => open(id) } });
  }
  /* Open one slab's detail (Collection and Dashboard call this). */
  function open(id) {
    Save.changeMe((p) => { vault(p).open = id; });
    Shell.go('slab');
  }

  Shell.route('slabs', { render: renderVault, needsPlayer: true, leave() { stopTick(); if (stopPrices) stopPrices(); stopPrices = null; if (Pk()) Pk().off(); } });
  Shell.route('slabs-grade', {
    render(el) { if (flow.step !== 'pick' && !flow.made && !flow.sent) flow.step = 'pick'; renderGrade(el); },
    needsPlayer: true,
    leave() { stopRoll(); stopTick(); flow = FLOW0(); }
  });
  Shell.route('slab', { render: renderDetail, needsPlayer: true });

  global.MosjesSlabs = { backAt, SPEED_OF_DO, fee, copyFee, ODDS, LABEL, labelOf, tier, slab, open, peek, zoom, offer, sendButtons, leftText, send, collect, reveal, rush, seal, syncHidden, condition, guessRange, mountCondition, gradeCopy, rollGrade, rollScores, gradeOf,
    grading: () => queueOf(Save.me()).slice(), featured: () => { const p = Save.me(); return p ? featuredSlab(p) : null; } };
})(window, window.Shell, window.MosjesSave, window.MosjesEngine, window.MosjesCards);
