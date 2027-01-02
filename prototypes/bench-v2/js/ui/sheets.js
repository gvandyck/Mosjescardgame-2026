/* Bench v2 game screen: sheets (inspect, pay, pick, promote, react, pass cover, log, menu). One sheet at a time in #layer. */
(function (UI, E, R) {
  'use strict';
  const esc = UI.esc;

  /* opts: { dismiss: true → tapping the scrim closes it, center: true, cls,
             from: finds what was tapped (a card sheet: it grows from there and shrinks back), quiet: no growing again } */
  UI.openSheet = function (html, handlers, opts) {
    opts = opts || {};
    const layer = document.getElementById('layer'), Z = window.MosjesInspect;
    const start = opts.from && !opts.quiet ? Z.rectOf(opts.from()) : null;   // measured before this sheet replaces what was tapped
    layer.innerHTML = '<div class="scrim' + (opts.center ? ' center' : '') + '"><section class="panel ' + (opts.cls || '') + '" role="dialog" aria-modal="true">' + html + '</section></div>';
    UI.st.sheetOpen = opts.kind || 'sheet';
    const card = opts.from && layer.querySelector('.cardwrap .holo-host');
    const away = card ? () => Z.close({ card, from: opts.from, remove: UI.closeSheet, shade: true }) : () => UI.closeSheet();
    UI.leaveCard = card ? away : null;   // Esc
    const h = Object.assign({ close: away }, handlers);
    UI.bind(layer, h);
    const scrim = layer.firstChild;
    scrim.addEventListener('click', (ev) => { if (ev.target === scrim && opts.dismiss !== false) h.close(); });
    if (card && !opts.quiet) Z.open({ card, from: start, backdrop: scrim });
  };
  UI.closeSheet = function () {
    document.getElementById('layer').innerHTML = '';
    UI.st.sheetOpen = null;
    UI.leaveCard = null;
  };
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && UI.leaveCard) { ev.preventDefault(); UI.leaveCard(); } });

  /* ---------- Inspect ---------- */
  /* One "What's active" line: its group (Attacking, Moving, Taking damage, Other) and its two parts. */
  function fact(left, right) {
    return { g: UI.factGroup(left), left: left, right: right || '' };
  }

  const TYPE_PLACE = { gym: 'Physical', woonkamer: 'Digital', 'het-podium': 'Creative' };
  function whatsActive(s, m, p) {
    const d = E.def(m), out = [];
    /* The ability itself is on the card next to this list (Gandalf, 24 Dec). Here only a bonus that is on right now. */
    if (d.id === 'alyssa-bulldozer' && m.damage >= 50) out.push(fact('Attacks do +40', 'Ability'));
    m.tools.forEach((t) => {
      if (E.PETS[t.id]) out.push(fact('Takes ' + E.petReduction(t.id, m) + ' less damage from attacks', E.nm(t)));
      else if (t.id === 'koksmes') out.push(fact('Attacks do +' + (E.isFriend(m, ['Ronald']) ? 40 : 20), 'Koksmes'));
      else if (t.id === 'yoke-pedals') out.push(fact('Attacks do +' + (E.isFriend(m, ['Coert']) ? 60 : 40), 'Yoke & Pedals'));
      else if (t.id === 'firewall') out.push(fact('No Weakness: Physical attacks do not get +20', 'Firewall'));   // 19 Dec 2026
      else if (t.id === 'boxing-gloves') out.push(fact(m.guardOn >= s.turn ? 'Takes ' + E.GLOVES_N + ' less damage from attacks ' + (m.guardOn === s.turn ? 'this turn' : 'next turn') : 'After an attack: takes ' + E.GLOVES_N + ' less damage next turn', 'Boxing Gloves'));
      else if (t.id === 'headset') { if (!E.headsets(s, m)) out.push(fact('With FPS West in play: both take ' + E.HEADSET_N + ' less damage from attacks', 'Headset')); }
      else if (t.id === 'malibu-cola') out.push(fact((t.onTurn === s.turn ? (m.damage > 0 ? 'Attacks do +' + 30 * E.x2(t) + ' this turn' : 'Attacks do +' + 30 * E.x2(t) + ' this turn once it has damage') : 'Attacks do +' + 30 * E.x2(t) + ' on your next turns while damaged') + (t.left ? ' · ' + t.left + ' turn' + (t.left > 1 ? 's' : '') + ' left' : ''), 'Malibu Cola'));
      else if (t.id === 'hawaiishirt') out.push(fact('Retreat costs ' + E.retreatCost(m), 'Hawaiishirt'));
      else if (E.TOOL_HP[t.id]) out.push(fact('+' + E.TOOL_HP[t.id] + ' HP (' + E.maxHp(m) + ' HP)', E.nm(t)));
      else if (t.id === 'grip-schoenen' || t.id === 'gekke-vogels') out.push(fact('Retreat costs ' + E.retreatCost(m), E.nm(t)));
      else out.push(fact(E.def(t).text, E.nm(t)));
    });
    /* 19 Dec 2026: Substances working over 3 turns (substance-ticks.js). */
    (m.subs || []).forEach((c) => out.push(fact(E.def(c).text.replace(/^Put this on one of your Mosjes\. /, '') + ' · ' + c.left + ' turn' + (c.left > 1 ? 's' : '') + ' left' + (c.x2 ? ' · works twice each turn' : ''), E.nm(c))));
    if (E.bongCut(m)) out.push(fact('Takes ' + E.bongCut(m) + ' less damage from attacks', "Coert's Bong"));
    if (E.headsets(s, m)) out.push(fact('Takes ' + E.HEADSET_N * E.headsets(s, m) + ' less damage from attacks', 'Headset'));
    if (m.raids) out.push(fact('Attacks do +' + E.RAID.up * m.raids, 'Tarkovia: Factory'));
    if (m.woods) out.push(fact('Takes ' + E.RAID.less * m.woods + ' less damage from attacks', 'Tarkovia: Woods'));
    if (m.ice) out.push(fact('+' + E.RAID.hp * m.ice + ' HP (' + E.maxHp(m) + ' HP)', 'Tarkovia: Icebreaker'));
    if (m.energy.some((e) => e.id === 'hart-van-goud') && E.isFriend(m, ['Michelle'])) out.push(fact('Takes ' + E.HART_CUT + ' less damage from attacks', 'Hart van Goud'));
    if (m.energy.some((e) => e.id === 'shadowboxen') && E.isFriend(m, ['Gandoe'])) out.push(fact('Attacks cost 1 Energy less and do 10 less damage', 'Shadowboxen'));
    if (m.energy.some((e) => e.all)) out.push(fact('Can use any of its attacks this turn', '1337'));
    if (m.energy.some((e) => e.id === 'hospitality-awards') && E.isFriend(m, ['Ming'])) out.push(fact(E.placeOf(s, E.findMos(s, m.uid).p) ? 'Attacks do +30' : 'With a Place in play: attacks do +30', 'Hospitality Awards'));
    if (m.energy.some((e) => e.id === 'perfect-stepchart') && E.isFriend(m, ['Chris'])) out.push(fact('Attacks do +60 if every die is 4+', 'Perfect stepchart'));
    if (m.oleOn >= s.turn) out.push(fact('Can’t attack ' + (m.oleOn === s.turn ? 'this turn' : 'during its next turn'), m.oleFrom || '¡Olé!'));
    const at = E.findMos(s, m.uid), dark = at ? E.lightsLeft(s, at.p) : 0;
    if (dark) out.push(fact('Can’t attack, ' + dark + ' turn' + (dark > 1 ? 's' : '') + ' left', 'Lichten Aan!'));
    if (m.platesOn === s.turn) out.push(fact('Can’t attack this turn', 'Jeffrey’s Plates'));
    (m.boosts || []).forEach(([label, n]) => out.push(fact('Attacks do +' + n + ' this turn', label)));
    if (m.nextBoost && m.nextBoost.turn >= s.turn) out.push(fact('Attacks do +' + m.nextBoost.n + (m.nextBoost.turn === s.turn ? ' this turn' : ' next turn'), 'Scroll Gokken'));
    if (m.cantRetreatOn >= s.turn) out.push(fact('Can’t retreat during this turn', 'Ongevraagd Advies'));
    if (m.shieldOn >= s.turn) out.push(fact('No damage from attacks ' + (m.shieldOn === s.turn ? 'this turn' : 'during the next turn'), 'Over Alle Daken'));
    if (m.chillOn >= s.turn) out.push(fact('Takes ' + E.chillCut(m) + ' less damage from attacks ' + (m.chillOn === s.turn ? 'this turn' : 'next turn'), 'Laat me chillen!'));
    if (m.restOn > s.turn) out.push(fact('Can’t use Pakje Openen during your next turn'));
    if (m.hyperOn === s.turn && m.extraAttack) out.push(fact('May attack ' + E.hyperN(m) + ' this turn', 'Energy drink'));
    if (m.crashOn >= s.turn) out.push(fact('Can’t attack ' + (m.crashOn === s.turn ? 'this turn' : 'during its next turn'), 'Redbouleh sugar crash'));
    if (m.tiredOn >= s.turn) out.push(fact('Can’t attack ' + (m.tiredOn === s.turn ? 'this turn' : 'during its next turn'), 'Tikker'));
    if (m.pizzaOn === s.turn) out.push(fact('Can’t attack this turn', 'Texas Pizza'));
    if (m.endDamage) out.push(fact('Takes ' + m.endDamage + ' damage at the end of this turn', m.endFrom));
    const side = E.findMos(s, m.uid), mine = side && s.players[side.p];
    if (mine && E.handsOff(s, mine)) out.push(fact('Only attack damage can touch it', 'Afblijven!'));
    if (mine && mine.dose && mine.active === m) out.push(fact('The next Substance works twice and costs twice', 'Dubbele Dosis'));
    if (m.lock && m.lock.turn >= s.turn) out.push(fact('Can’t use ' + m.lock.name + (m.lock.turn === s.turn ? ' this turn' : ' during its next turn'), m.lock.from || m.lock.name));
    if (m.movedUp && d.id === 'youri-speedrunner' && s.current === p) out.push(fact('Moved up this turn: World Record Run +30'));
    const guard = side && E.bankSafe(s, m, E.other(side.p));
    if (guard) out.push(fact('No damage can be put on it by the other player', guard));
    const c = E.placeOf(s, p);   // its own player's Place
    if (c) {
      const pl = s.players[p], onBench = pl.bench.indexOf(m) >= 0;
      if (TYPE_PLACE[c.id] === d.type) out.push(fact('Attacks do +' + E.TYPE_PLACE_N, E.nm(c)));
      if (c.id === 'terras-aad' && E.isFriend(m, ['Aad'])) out.push(fact('Attacks do +' + 20 * m.tools.length + ' (20 for each tool)', E.nm(c)));
      const fp = E.FRIEND_PLACE[c.id], guard = E.GUARD_PLACE[c.id];
      if (fp && E.isFriend(m, fp.who)) out.push(fact('Attacks do +' + E.placeBoost(s, c), E.nm(c)));
      if (guard && E.isFriend(m, guard)) out.push(fact('Takes ' + E.GUARD_N + ' less damage from attacks', E.nm(c)));
      if (c.id === 'youris-woonkamer' && E.isFriend(m, ['Youri'])) out.push(fact(m.movedUp ? 'Moved up this turn: attacks do +30' : 'Attacks do +30 the turn he moves up', E.nm(c)));
      if (c.id === 'circuit-zandvoort' && E.isFriend(m, ['West'])) out.push(fact('Switches between Active and de Bank for free', 'Circuit Zandvoort'));
      if (c.id === 'perron' && !onBench) out.push(fact('Heals 30 at the start of its player’s turn', 'Perron'));
      if (c.id === 'bank-chilling' && onBench) out.push(fact('Heals 30 at the end of each turn', 'Bank Chilling'));
      if (c.id === 'arcade' && d.type === 'Digital') out.push(fact('Can retreat for free once per turn', 'Arcade'));
      if (!onBench && E.canRaid(m, c.id)) out.push(fact('Takes 10 damage at the end of its player’s turn, then ' + (c.id === 'tarkovia' ? 'its attacks do another +' + E.RAID.up : c.id === 'tarkovia-icebreaker' ? 'it has another +' + E.RAID.hp + ' HP' : c.id === 'tarkovia-labs' ? 'you draw 1 card' : 'it takes another ' + E.RAID.less + ' less from attacks'), E.nm(c)));
      if (E.dropsEnergy(m) && E.keepsEnergy(s, m) === 'De Box') out.push(fact('Attacks don’t discard Energy', 'De Box'));
    }
    return out;
  }

  UI.inspectMos = function (uid, quiet) {
    const s = UI.st.g, f = E.findMos(s, uid);
    if (!f) return;
    const m = f.mos, v = UI.st.viewer, mine = f.p === v;
    const attached = m.energy.concat(m.tools, m.subs || []);
    const facts = whatsActive(s, m, f.p);
    let btns = '';
    if (mine && E.inMain(s, v) && !UI.watching()) {
      if (f.where === 'active') {
        /* Your Active's attacks, so the card you're reading also offers them (same as the action panel). */
        const info = E.attackInfo(s, v), best = UI.bestAttack ? UI.bestAttack(info) : null;
        info.forEach((x) => {
          const c = x.calc, dmg = c ? (c.total === null ? c.range[0] + (c.either ? '/' : '–') + c.range[1] : c.total) : '';
          btns += '<button class="btn act' + (x === best ? ' primary' : '') + '" data-do="attack" data-i="' + x.index + '"' + (x.ok ? '' : ' disabled') + '>' +
            '<span class="pips">' + UI.pips(E.attackCost(m.energy, x.atk.cost)) + '</span><span>' + esc(x.atk.name) + UI.whyOff(x.reason, m.energy, x.atk.cost) + '</span><b>' + dmg + '</b></button>';
        });
        const ri = E.retreatInfo(s, v);
        btns += '<button class="btn" data-do="retreat"' + (ri.ok ? '' : ' disabled') + '><span>' + UI.retreatLabel(ri, m) + UI.whyOff(ri.reason) + '</span></button>';
      }
      E.abilities(s, v).filter((ab) => ab.uid === uid).forEach((ab) => {
        btns += '<button class="btn' + (ab.ok && btns.indexOf('primary') < 0 ? ' primary' : '') + '" data-do="ability"' + (ab.key ? ' data-key="' + ab.key + '"' : '') + (ab.ok ? '' : ' disabled') + '><span>' + esc(ab.label) + UI.whyOff(ab.reason) + '</span></button>';
      });
    }
    const tone = f.p === v ? 'you' : 'them';
    const few = facts.length <= 7;
    const h = UI.mosjeDetail({ m, attached, now: UI.mosjeNow(s, m), groups: UI.factGroups(facts, tone), count: facts.length, btns });
    UI.openSheet(h, {
      readCard: (el) => { const id = el.dataset.id; UI.readCard(id, () => UI.inspectMos(uid, true), () => document.querySelector('#layer .pickbtn[data-id="' + id + '"]')); },
      attack: (el) => { UI.closeSheet(); UI.flow.attack(+el.dataset.i); },
      retreat: () => { UI.closeSheet(); UI.flow.retreat(); },
      ability: (el) => { UI.closeSheet(); UI.flow.ability(uid, el.dataset.key); }
    }, { from: () => document.querySelector('#app [data-mos="' + uid + '"]'), quiet, center: true, cls: 'md tone-' + tone + (few ? ' few' : '') + (window.innerWidth < 1600 ? ' sm' : '') });
  };

  /* Just a card, full size, with Back (or Close). */
  UI.readCard = function (id, back, from) {
    const spot = from || (() => document.querySelector('#app [data-do=inspectPlace] img') || document.querySelector('#app [data-do=inspectPlace]'));
    UI.openSheet('<div class="cardwrap">' + UI.holoCard(id) + '</div><div class="row"><button class="btn ghost" data-do="back">' + (back ? 'Back' : 'Close') + '</button></div>',
      { back: () => window.MosjesInspect.close({ card: document.querySelector('#layer .cardwrap .holo-host'), from: spot, remove: back || UI.closeSheet, shade: !back }) }, { from: spot, cls: 'look' });
    if (back) UI.leaveCard = () => document.querySelector('#layer [data-do=back]').click();
  };

  const PLAY_LABEL = { bench: 'Put on de Bank', attach: 'Attach to…', place: 'Play Place', piecie: 'Play' };
  UI.inspectHand = function (uid) {
    const s = UI.st.g, v = UI.st.viewer, c = E.handCard(s.players[v], uid);
    if (!c) return;
    const info = E.playInfo(s, v, c);
    let h = '<div class="cardwrap">' + UI.holoCard(c) + '</div>', btns = '';
    if (info.ok && !UI.watching()) {
      let label = PLAY_LABEL[info.kind];
      if (info.kind === 'piecie' && info.cost) label += ' · pay ' + info.cost + ' Energy';
      if (info.discard) label += (info.cost ? ' + ' : ' · discard ') + info.discard + ' card' + (info.discard > 1 ? 's' : '');
      if (info.over) label = 'Replace ' + info.over;   // your own Place
      if (info.clears) label += ' · destroy ' + info.clears;   // theirs, with Ming, The Natural
      btns = '<button class="btn primary" data-do="play">' + esc(label) + '</button>';
    } else if (s.phase === 'main' && !UI.watching()) h += '<p class="why">' + esc(info.reason) + '</p>';
    h += '<div class="row">' + btns + '<button class="btn ghost" data-do="close">Close</button></div>';
    UI.openSheet(h, { play: () => { UI.closeSheet(); UI.flow.playHand(uid); } }, { from: () => document.querySelector('#app .handbtn[data-uid="' + uid + '"]'), cls: 'look' });
  };

  /* ---------- Paying (RULES.md §6) ---------- */
  /* Pick n attached Energy (a Turblow counts as 2: two pips in one button). done(uids) or cancel(). */
  UI.paySheet = function (title, n, scope, done, cancel) {
    const s = UI.st.g, p = E.actor(s), opts = E.payOptions(s, p, scope);
    const on = new Set(), chosen = () => opts.filter((o) => on.has(o.uid)), sum = () => chosen().reduce((k, o) => k + o.n, 0);
    /* One more card; what it makes needless comes off again. */
    const add = (u) => { on.add(u); chosen().forEach((o) => { if (o.uid !== u && sum() - o.n >= n) on.delete(o.uid); }); };
    const draw = () => {
      const groups = {};
      opts.forEach((o) => { (groups[o.mosUid] = groups[o.mosUid] || { name: o.mosName, list: [] }).list.push(o); });
      let h = '<h2>' + esc(title) + '</h2><p>Tap ' + n + ' Energy to discard.</p><div class="paylist">';
      Object.keys(groups).forEach((k) => {
        h += '<div class="payrow"><b>' + esc(groups[k].name) + '</b>' + groups[k].list.map((o) =>
          '<button class="paypip' + (on.has(o.uid) ? ' on' : '') + '" data-do="tog" data-uid="' + o.uid + '" aria-pressed="' + on.has(o.uid) + '">' + R.pip(o.sym).repeat(o.n) + '</button>').join('') + '</div>';
      });
      h += '</div><div class="row"><button class="btn primary" data-do="ok"' + (sum() >= n ? '' : ' disabled') + '>Confirm · ' + sum() + '/' + n + '</button>' +
        '<button class="btn ghost" data-do="no">Cancel</button></div>';
      UI.openSheet(h, {
        tog: (el) => { const u = el.dataset.uid; if (on.has(u)) on.delete(u); else if (sum() < n) add(u); draw(); },
        ok: () => { UI.closeSheet(); done(Array.from(on)); },
        no: () => { UI.closeSheet(); if (cancel) cancel(); }
      }, { dismiss: false, kind: 'pay' });
    };
    draw();
  };

  /* Pick one card from a list of card instances (Rebouleh's Basic Energy, a tool to destroy or move, a card to discard).
     cancel: where Cancel goes back to (a Snelle: the question stays open). */
  UI.pickCards = function (title, cards, done, cancel) {
    const h = '<h2>' + esc(title) + '</h2><div class="picks' + (cards.length > 6 ? ' many' : '') + '">' + cards.map((c) =>
      '<button class="pickbtn" data-do="pick" data-uid="' + c.uid + '">' + UI.card(c, '110px') + '</button>').join('') +
      '</div><div class="row"><button class="btn ghost" data-do="no">Cancel</button></div>';
    UI.openSheet(h, { pick: (el) => { UI.closeSheet(); done(el.dataset.uid); }, no: () => { UI.closeSheet(); if (cancel) cancel(); } }, cancel ? { dismiss: false, kind: 'queue' } : {});
  };

  /* ---------- Queue prompts: choose Active, promote, react ---------- */
  UI.chooseActiveSheet = function () {
    const s = UI.st.g, pl = s.players[UI.st.viewer];
    const ms = pl.hand.filter((c) => E.def(c).kind === 'mosje');
    const h = '<h2>Choose your Active</h2><p>' + esc(pl.name) + ': pick the Mosje that starts in front. You can put the others on de Bank on your turn.</p>' +
      '<div class="picks">' + ms.map((c) => '<button class="pickbtn" data-do="pick" data-uid="' + c.uid + '">' + UI.card(c, '128px') + '</button>').join('') + '</div>';
    UI.openSheet(h, { pick: (el) => { UI.closeSheet(); UI.dispatch({ type: 'chooseActive', uid: el.dataset.uid }); } }, { dismiss: false, kind: 'queue' });
  };

  UI.promoteSheet = function () {
    const s = UI.st.g, pl = s.players[UI.st.viewer];
    const h = '<h2>Move a Mosje up</h2><p>Your Active was Knocked Out. Pick who moves up from de Bank.</p>' +
      '<div class="picks tiles">' + pl.bench.map((m) => UI.tile(s, m, { width: '104px' })).join('') + '</div>';
    UI.openSheet(h, { mos: (uid) => { UI.closeSheet(); UI.dispatch({ type: 'promote', uid }); } }, { dismiss: false, kind: 'queue' });
  };

  /* ---------- Hot-seat pass cover ---------- */
  UI.coverSheet = function (p) {
    const name = UI.st.g.players[p].name;
    const h = '<p class="eyebrow">Hot-seat</p><div class="big">Pass the phone to ' + esc(name) + '</div><p>Hands stay hidden until ' + esc(name) + ' taps below.</p>' +
      '<button class="btn primary" data-do="flip">I’m ' + esc(name) + ' · show my side</button>';
    UI.openSheet(h, { flip: () => { UI.closeSheet(); UI.st.viewer = p; UI.render(); UI.tick(); } }, { dismiss: false, center: true, cls: 'cover', kind: 'cover' });
    document.getElementById('layer').firstChild.classList.add('opaque');
  };

  /* ---------- Log and menu ---------- */
  UI.logSheet = function () {
    const s = UI.st.g, v = UI.st.viewer;
    const h = '<div class="log-head"><h2>Log</h2>' + UI.logCopyBtn() + '</div><div class="log">' + s.log.slice().reverse().map((l) =>
      '<div class="' + (l.p === v ? 'me' : 'them') + (l.big ? ' big' : '') + '">' + esc(l.text) + '</div>').join('') + '</div>' +
      '<div class="row"><button class="btn ghost" data-do="close">Close</button></div>';
    UI.openSheet(h, { copyLog: UI.copyLog });
  };

  UI.rulesSheet = function () {
    const h = '<h2>How to play</h2><ul class="rules">' +
      '<li>Knock Out <b>3</b> of their Mosjes to win. Only the Actives fight; up to 3 wait on de Bank.</li>' +
      '<li>Each turn: draw 1, attach <b>1 Energy</b>, put Mosjes on de Bank, play Piecies and 1 Place, retreat once.</li>' +
      '<li>Attacks need the Energy pips shown (white = any). Nothing is spent. <b>Attacking ends your turn.</b></li>' +
      '<li>Piecies and Snelle cost Energy: discard that many attached Energy from your Mosjes.</li>' +
      '<li>Physical beats Digital beats Creative beats Physical: +20. Tap any card to read it.</li></ul>' +
      '<div class="row"><button class="btn primary" data-do="close">Close</button></div>';
    UI.openSheet(h, {});
  };

  /* What a running game adds to your menu (js/app/me-menu.js): Leave battle, and buttons under Settings › Battle, each
     [key, label, what it does]. A friend match has its own (js/app/live/live-game.js). */
  UI.battleLeave = () => UI.toDashboard();
  UI.openLog = () => (UI.isDesk() ? UI.deskLogOpen() : UI.logSheet());
  UI.battleActs = () => [['log', 'Battle log', UI.openLog], ['more', 'More', () => UI.menuSheet()]];

  /* Settings › Battle › More: starting over, and what the playtest needs. */
  UI.menuSheet = function () {
    const s = UI.st.g;
    const h = UI.menuPanel({
      line: UI.modeName(UI.st.mode) + ' · turn ' + s.turn + (s.turnLimit ? ' of ' + s.turnLimit * 2 : ''),
      acts: (UI.st.auto ? '' : '<button class="btn" data-do="newGame">New game</button>') +
        '<button class="btn" data-do="restart">Restart same seed</button><button class="btn" data-do="stop">Stop and rate</button>' +
        '<button class="btn" data-do="copyDebug">Copy for Claude</button><p>Seed <b class="seed">' + esc(s.seed) + '</b></p>'
    });
    UI.openSheet(h, {
      copyDebug: () => { UI.closeSheet(); UI.copyDebug(); },
      restart: () => { UI.closeSheet(); UI.startGame(s.seed); },
      newGame: () => { UI.closeSheet(); UI.startGame(''); },
      stop: () => { UI.closeSheet(); UI.showEnd(true); }
    }, { cls: 'menu-panel' });
  };
})(window.UI, window.MosjesEngine, window.MosjesCards);
