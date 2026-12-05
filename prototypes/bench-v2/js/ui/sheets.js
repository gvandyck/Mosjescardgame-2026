/* Bench v2 game screen: sheets (inspect, pay, pick, promote, react, pass cover, log, menu). One sheet at a time in #layer. */
(function (UI, E, R) {
  'use strict';
  const esc = UI.esc;

  /* opts: { dismiss: true → tapping the scrim closes it, center: true, cls } */
  UI.openSheet = function (html, handlers, opts) {
    opts = opts || {};
    const layer = document.getElementById('layer');
    layer.innerHTML = '<div class="scrim' + (opts.center ? ' center' : '') + '"><section class="panel ' + (opts.cls || '') + '" role="dialog" aria-modal="true">' + html + '</section></div>';
    UI.st.sheetOpen = opts.kind || 'sheet';
    const h = Object.assign({ close: () => UI.closeSheet() }, handlers);
    UI.bind(layer, h);
    const scrim = layer.firstChild;
    scrim.addEventListener('click', (ev) => { if (ev.target === scrim && opts.dismiss !== false) UI.closeSheet(); });
  };
  UI.closeSheet = function () {
    document.getElementById('layer').innerHTML = '';
    UI.st.sheetOpen = null;
  };

  /* ---------- Inspect ---------- */
  function fact(left, right) {
    return '<div class="fact"><span>' + esc(left) + '</span>' + (right ? '<b>' + esc(right) + '</b>' : '') + '</div>';
  }

  function whatsActive(s, m, p) {
    const d = E.def(m), out = [];
    if (d.ability) {
      const on = d.id !== 'alyssa-bulldozer' || m.damage >= 50;
      out.push(fact(d.ability, d.id === 'alyssa-bulldozer' ? (on ? 'On' : 'Off') : 'Ability'));
    }
    m.tools.forEach((t) => {
      if (t.id === 'bowie-stormey') out.push(fact('Takes ' + (['Gandoe', 'Michelle'].indexOf(d.name) >= 0 ? 20 : 10) + ' less damage from attacks', 'Bowie & Stormey'));
      else out.push(fact(E.def(t).text, E.nm(t)));
    });
    const syms = m.energy.map(E.energySym);
    if (syms.length) {
      const basic = syms.filter((x) => x !== 'S'), sp = syms.length - basic.length;
      const pays = d.attacks.filter((a) => E.canPayAttack(m.energy, a.cost)).map((a) => a.name);
      out.push(fact('Energy: ' + basic.join(' ') + (sp ? (basic.length ? ' + ' : '') + sp + ' any' : '') + ' (' + (pays.length ? 'pays ' + pays.join(', ') : 'pays no attack yet') + ')', syms.length + ' attached'));
    } else out.push(fact('No Energy attached'));
    out.push(fact(m.damage ? m.damage + ' damage · ' + UI.hpLeft(m) + ' HP left' : 'No damage · ' + d.hp + ' HP'));
    if (m.boost) out.push(fact('Attacks do +' + m.boost + ' this turn', 'Te Hard Gaan'));
    if (m.cantRetreatOn >= s.turn) out.push(fact('Can’t retreat during this turn', 'Ongevraagd Advies'));
    if (m.movedUp && d.id === 'youri-speedrunner' && s.current === p) out.push(fact('Moved up this turn: World Record Run +30'));
    if (s.place) {
      const pl = s.players[p], onBench = pl.bench.indexOf(m) >= 0;
      if (s.place.id === 'gym' && d.type === 'Physical') out.push(fact('Attacks do +10', 'Gym'));
      if (s.place.id === 'bank-chilling' && onBench) out.push(fact('Heals 10 at the end of each turn', 'Bank Chilling'));
      if (s.place.id === 'arcade' && d.type === 'Digital') out.push(fact('Can retreat for free once per turn', 'Arcade'));
    }
    return out.join('');
  }

  UI.inspectMos = function (uid) {
    const s = UI.st.g, f = E.findMos(s, uid);
    if (!f) return;
    const m = f.mos, v = UI.st.viewer, mine = f.p === v;
    const attached = m.energy.concat(m.tools);
    let h = '<div class="cardwrap">' + UI.holoCard(m) + '</div>';
    if (attached.length) {
      h += '<p class="label">Attached to ' + esc(E.nm(m)) + ' · tap to read</p><div class="picks small">' +
        attached.map((c) => '<button class="pickbtn" data-do="readCard" data-id="' + c.id + '">' + UI.card(c, '72px') + '</button>').join('') + '</div>';
    }
    h += '<p class="label">What’s active</p><div class="facts">' + whatsActive(s, m, f.p) + '</div>';
    let btns = '', why = '';
    if (mine && E.inMain(s, v) && !UI.watching()) {
      if (f.where === 'active') {
        /* Your Active's attacks, so the card you're reading also offers them (same as the action panel). */
        E.attackInfo(s, v).forEach((x) => {
          const c = x.calc, dmg = c ? (c.total === null ? c.range[0] + '–' + c.range[1] : c.total) : '';
          btns += '<button class="btn primary act" data-do="attack" data-i="' + x.index + '"' + (x.ok ? '' : ' disabled') + '>' +
            '<span class="pips">' + UI.pips(x.atk.cost) + '</span><span>' + esc(x.atk.name) + '</span><b>' + dmg + '</b></button>';
          if (!x.ok) why += x.atk.name + ': ' + x.reason + '. ';
        });
        const ri = E.retreatInfo(s, v);
        if (ri.ok) btns += '<button class="btn" data-do="retreat">Retreat · ' + (ri.arcade ? 'free' : ri.cost) + '</button>';
        else why += ri.reason;
      }
      const ab = E.abilityInfo(s, v);
      if (ab && ab.uid === uid) {
        if (ab.ok) btns += '<button class="btn primary" data-do="ability">Use ability: draw 1</button>';
        else why += ab.reason;
      }
    }
    h += (why ? '<p class="why">' + esc(why) + '</p>' : '') + '<div class="row">' + btns + '<button class="btn ghost" data-do="close">Close</button></div>';
    UI.openSheet(h, {
      readCard: (el) => UI.readCard(el.dataset.id, () => UI.inspectMos(uid)),
      attack: (el) => { UI.closeSheet(); UI.flow.attack(+el.dataset.i); },
      retreat: () => { UI.closeSheet(); UI.flow.retreat(); },
      ability: () => { UI.closeSheet(); UI.flow.ability(); }
    });
  };

  /* Just a card, full size, with Back (or Close). */
  UI.readCard = function (id, back) {
    UI.openSheet('<div class="cardwrap">' + UI.holoCard(id) + '</div><div class="row"><button class="btn ghost" data-do="back">' + (back ? 'Back' : 'Close') + '</button></div>',
      { back: () => (back ? back() : UI.closeSheet()) });
  };

  const PLAY_LABEL = { bench: 'Put on Bench', attach: 'Attach to…', place: 'Play Place', piecie: 'Play' };
  UI.inspectHand = function (uid) {
    const s = UI.st.g, v = UI.st.viewer, c = E.handCard(s.players[v], uid);
    if (!c) return;
    const info = E.playInfo(s, v, c);
    let h = '<div class="cardwrap">' + UI.holoCard(c) + '</div>', btns = '';
    if (info.ok && !UI.watching()) {
      let label = PLAY_LABEL[info.kind];
      if (info.kind === 'piecie' && info.cost) label += ' · pay ' + info.cost + ' Energy';
      btns = '<button class="btn primary" data-do="play">' + esc(label) + '</button>';
    } else if (s.phase === 'main' && !UI.watching()) h += '<p class="why">' + esc(info.reason) + '</p>';
    h += '<div class="row">' + btns + '<button class="btn ghost" data-do="close">Close</button></div>';
    UI.openSheet(h, { play: () => { UI.closeSheet(); UI.flow.playHand(uid); } });
  };

  /* ---------- Paying (RULES.md §6) ---------- */
  /* Pick exactly n attached Energy. done(uids) or cancel(). */
  UI.paySheet = function (title, n, scope, done, cancel) {
    const s = UI.st.g, p = E.actor(s), opts = E.payOptions(s, p, scope);
    const on = new Set();
    const draw = () => {
      const groups = {};
      opts.forEach((o) => { (groups[o.mosUid] = groups[o.mosUid] || { name: o.mosName, list: [] }).list.push(o); });
      let h = '<h2>' + esc(title) + '</h2><p>Tap ' + n + ' Energy to discard.</p><div class="paylist">';
      Object.keys(groups).forEach((k) => {
        h += '<div class="payrow"><b>' + esc(groups[k].name) + '</b>' + groups[k].list.map((o) =>
          '<button class="paypip' + (on.has(o.uid) ? ' on' : '') + '" data-do="tog" data-uid="' + o.uid + '" aria-pressed="' + on.has(o.uid) + '">' + R.pip(o.sym) + '</button>').join('') + '</div>';
      });
      h += '</div><div class="row"><button class="btn primary" data-do="ok"' + (on.size === n ? '' : ' disabled') + '>Confirm · ' + on.size + '/' + n + '</button>' +
        '<button class="btn ghost" data-do="no">Cancel</button></div>';
      UI.openSheet(h, {
        tog: (el) => { const u = el.dataset.uid; if (on.has(u)) on.delete(u); else if (on.size < n) on.add(u); draw(); },
        ok: () => { UI.closeSheet(); done(Array.from(on)); },
        no: () => { UI.closeSheet(); if (cancel) cancel(); }
      }, { dismiss: false, kind: 'pay' });
    };
    draw();
  };

  /* Pick one card from a list of hand cards (Rebouleh's Basic Energy). */
  UI.pickCardSheet = function (title, uids, done) {
    const s = UI.st.g, pl = s.players[E.actor(s)];
    const h = '<h2>' + esc(title) + '</h2><div class="picks">' + uids.map((u) =>
      '<button class="pickbtn" data-do="pick" data-uid="' + u + '">' + UI.card(E.handCard(pl, u), '110px') + '</button>').join('') +
      '</div><div class="row"><button class="btn ghost" data-do="close">Cancel</button></div>';
    UI.openSheet(h, { pick: (el) => { UI.closeSheet(); done(el.dataset.uid); } });
  };

  /* ---------- Queue prompts: choose Active, promote, react ---------- */
  UI.chooseActiveSheet = function () {
    const s = UI.st.g, pl = s.players[UI.st.viewer];
    const ms = pl.hand.filter((c) => E.def(c).kind === 'mosje');
    const h = '<h2>Choose your Active</h2><p>' + esc(pl.name) + ': pick the Mosje that starts in front. You can Bench the others on your turn.</p>' +
      '<div class="picks">' + ms.map((c) => '<button class="pickbtn" data-do="pick" data-uid="' + c.uid + '">' + UI.card(c, '128px') + '</button>').join('') + '</div>';
    UI.openSheet(h, { pick: (el) => { UI.closeSheet(); UI.dispatch({ type: 'chooseActive', uid: el.dataset.uid }); } }, { dismiss: false, kind: 'queue' });
  };

  UI.promoteSheet = function () {
    const s = UI.st.g, pl = s.players[UI.st.viewer];
    const h = '<h2>Move a Mosje up</h2><p>Your Active was Knocked Out. Pick who moves up from your Bench.</p>' +
      '<div class="picks tiles">' + pl.bench.map((m) => UI.tile(s, m, { width: '104px' })).join('') + '</div>';
    UI.openSheet(h, { mos: (uid) => { UI.closeSheet(); UI.dispatch({ type: 'promote', uid }); } }, { dismiss: false, kind: 'queue' });
  };

  UI.reactSheet = function () {
    const s = UI.st.g, r = E.reactInfo(s), att = s.players[s.current], me = s.players[r.player];
    let what;
    if (r.kind === 'protector') {
      const pa = s.pendingAttack, atk = E.def(att.active).attacks[pa.index];
      const c = E.calcAttack(s, att.active, me.active, pa.index), cp = E.calcAttack(s, att.active, me.active, pa.index, { protector: true });
      const show = (x) => (x.total === null ? x.range[0] + '–' + x.range[1] : x.total);
      what = E.nm(att.active) + ' attacks with ' + atk.name + ' for ' + show(c) + ' to ' + E.nm(me.active) + (c.ko ? ', KO' : c.canKo ? ', maybe KO' : '') +
        '. With The Protector: ' + show(cp) + (cp.ko ? ' (still KO)' : '') + '.';
    } else what = 'Your Active was Knocked Out. Ff Haaltje Nemen lets you draw 2.';
    const h = '<h2>Respond?</h2><p>' + esc(what) + '</p><div class="cardwrap">' + UI.holoCard(r.card) + '</div>' +
      '<div class="row"><button class="btn primary" data-do="use">Play it' + (r.cost ? ' · pay ' + r.cost : '') + '</button><button class="btn ghost" data-do="pass">Pass</button></div>';
    UI.openSheet(h, {
      use: () => { UI.closeSheet(); UI.flow.pay('Pay for ' + E.nm(r.card), r.cost, 'all', (pay) => UI.dispatch({ type: 'respond', use: true, pay }), () => UI.reactSheet()); },
      pass: () => { UI.closeSheet(); UI.dispatch({ type: 'respond', use: false }); }
    }, { dismiss: false, kind: 'queue' });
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
    const h = '<h2>Log</h2><div class="log">' + s.log.slice().reverse().map((l) =>
      '<div class="' + (l.p === v ? 'me' : 'them') + (l.big ? ' big' : '') + '">' + esc(l.text) + '</div>').join('') + '</div>' +
      '<div class="row"><button class="btn primary" data-do="copyDebug">Copy for Claude</button><button class="btn ghost" data-do="close">Close</button></div>';
    UI.openSheet(h, { copyDebug: () => UI.copyDebug() });
  };

  UI.menuSheet = function () {
    const s = UI.st.g;
    const h = '<h2>Menu</h2><p>Seed <b class="seed">' + esc(s.seed) + '</b> · ' + UI.modeName(UI.st.mode) + ' · turn ' + s.turn +
      (s.turnLimit ? ' of ' + s.turnLimit * 2 : '') + '</p>' +
      '<label class="fld">Pop-ups</label>' + UI.seg('popups', UI.POPUP_NAMES, UI.popWait()) +
      '<label class="fld">Animations</label>' + UI.seg('anim', UI.ANIM_NAMES, UI.animSetting()) +
      (UI.reducedMotion() ? '<p class="hint">Your device asks for reduced motion, so animations stay off.</p>' : '') +
      (UI.watching() ? '<label class="fld">Speed</label>' + UI.seg('speed', UI.SPEED_NAMES, UI.st.speed) : '') + '<div class="row col">' +
      '<button class="btn primary" data-do="copyDebug">Copy for Claude (board + log)</button>' +
      '<button class="btn" data-do="log">Log</button>' +
      '<button class="btn" data-do="restart">Restart same seed</button>' +
      '<button class="btn" data-do="newGame">New game</button>' +
      '<button class="btn primary" data-do="stop">Stop and rate</button>' +
      (window.Shell ? '<button class="btn" data-do="home">Leave to the dashboard</button>' : '') +
      '<button class="btn ghost" data-do="close">Close</button></div>';
    UI.openSheet(h, {
      log: () => UI.logSheet(),
      copyDebug: () => { UI.closeSheet(); UI.copyDebug(); },
      restart: () => { UI.closeSheet(); UI.startGame(s.seed); },
      newGame: () => { UI.closeSheet(); UI.showStart(); },
      stop: () => { UI.closeSheet(); UI.showEnd(true); },
      speed: (el) => { UI.st.speed = el.dataset.v; UI.menuSheet(); },
      popups: (el) => { UI.popWait(el.dataset.v); UI.menuSheet(); },
      anim: (el) => { UI.animSetting(el.dataset.v); UI.menuSheet(); },
      home: () => UI.toDashboard()
    });
  };
})(window.UI, window.MosjesEngine, window.MosjesCards);
