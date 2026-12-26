/* Bench v2 game screen: the big pop-ups (every play, attach, ability, attack, Snelle and Knock Out).
   Built from the log lines an action added. They queue, never stack.
   Gandalf, 29 Nov: by default a pop-up WAITS for a tap ("Tap to continue"), so there's time to read it.
   Menu setting "Pop-ups": Wait for a tap / Close by themselves (the old 2.5 s, 3.5 s for long ones). Saved per device. */
(function (UI, E) {
  'use strict';
  const esc = UI.esc;
  const SKIP = [/^Turn \d+:/, /ends the turn\.$/, /passes\.$/, /starts with .* as Active\.$/];
  const KO = / is Knocked Out!/;

  const KEY = 'mosjes.bench.popups';
  UI.popWait = function (v) {
    if (v === 'tap' || v === 'auto') { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } }
    let s = null; try { s = localStorage.getItem(KEY); } catch (e) { s = null; }
    return s === 'auto' ? 'auto' : 'tap';
  };
  UI.POPUP_NAMES = [['tap', 'Wait for a tap'], ['auto', 'Close by themselves']];

  UI.popQueue = [];
  UI.popOn = false;
  UI.popGen = 0;

  /* Which card to show for an action, read from the state before it. */
  function cardFor(prev, action, actor) {
    const pl = prev.players[actor];
    switch (action.type) {
      case 'attach': case 'bench': case 'place': case 'play': return E.handCard(pl, action.uid) || null;
      case 'ability': { const f = action.uid && E.findMos(prev, action.uid); return f ? f.mos : 'youri-speedrunner'; }
      case 'reroll': return (prev.queue[0] && prev.queue[0].src) || 'dj-8020';
      case 'choose': { const f = prev.flow; return f && f.card ? f.card : f && f.kind === 'attack' ? prev.players[prev.current].active : null; }
      case 'attack': case 'retreat': case 'double': return pl.active || null;
      case 'promote': return pl.bench.find((b) => b.uid === action.uid) || null;
      case 'respond': {
        if (action.use) { const r = E.reactInfo(prev); return r && (action.use === true ? r.card : action.use); }
        const att = prev.players[prev.current].active;
        return att || null;
      }
      default: return null;
    }
  }

  UI.queuePopups = function (prev, next, action, actor) {
    if (action.type === 'chooseActive' || action.type === 'endTurn') return;
    const added = next.log.slice(prev.log.length);
    const lines = added.map((l) => l.text).filter((t) => !SKIP.some((r) => r.test(t)));
    const main = lines.filter((t) => !KO.test(t) && !/ wins! /.test(t));
    const id = cardFor(prev, action, actor);
    if (id && main.length) UI.popQueue.push({ id, lines: main, who: actor, rolls: added.filter((l) => l.roll), hitBy: (added.find((l) => / damage to |, but Nog Niet Klaar/.test(l.text)) || {}).p });
    // Knock Outs: one pop-up each, with the Mosje that went down
    const newKo = [];
    next.players.forEach((pl, p) => pl.ko.slice(prev.players[p].ko.length).forEach((k) => newKo.push({ k, by: p })));
    lines.filter((t) => KO.test(t)).forEach((t) => {
      const hit = newKo.find((x) => t.indexOf(E.nm(x.k) + ' is Knocked Out') === 0) || newKo[0];
      if (hit) UI.popQueue.push({ id: hit.k, lines: [t], who: hit.by, ko: true });
    });
    const win = lines.find((t) => / wins! /.test(t));
    if (win) UI.popQueue.push({ id: null, lines: [win], who: next.winner, win: true });
  };

  /* Also busy while the turn switch still waits for them (turn-hold.js): the bot and a friend's next move wait too. */
  UI.popupsBusy = () => UI.popOn || UI.popQueue.length > 0 || !!(UI.st && UI.st.held);

  /* The card's name in a caption line gets its own emphasis (a span), so the eye finds the card first. */
  function emph(text, id) {
    const d = id && window.MosjesEngine && window.MosjesEngine.def ? window.MosjesEngine.def(id) : null;
    const safe = esc(text);
    if (!d || !d.name) return safe;
    const name = esc(d.name);
    return safe.split(name).join('<i class="pname">' + name + '</i>');
  }

  /* Who acted, as their own profile picture (the same picture as on the board and the friends list). */
  function actorPic(i) {
    const pl = UI.st.g && UI.st.g.players && UI.st.g.players[i];
    return window.MosjesPics && pl ? window.MosjesPics.seat(i, pl.name, 'av-pop') : '';
  }

  UI.showPopups = function () {
    if (UI.popOn) return;
    const p = UI.popQueue.shift();
    if (!p) return;
    UI.popOn = true;
    const auto = UI.popWait() === 'auto';
    const ms = (p.lines.length > 2 ? 3500 : 2500) * UI.pace(); // Bot vs Bot: the Speed setting, used only here
    const mine = p.who === UI.st.viewer;
    /* A damage sum is coloured for the attacker, also when the pop-up is about a Snelle against it. */
    const by = (p.hitBy === undefined ? p.who : p.hitBy) === UI.st.viewer ? 'you' : 'them';
    const words = (t) => UI.mathBits(t, by, (x) => emph(x, p.id));
    const line = (t) => { const l = (p.rolls || []).find((x) => x.text === t); return l ? UI.diceLine(t, l.roll, words) : words(t); };
    const el = document.getElementById('popup');
    /* Desktop: the happening shows in the zone right of the Actives, the board stays in view (19 Dec, Gandalf's sketch). */
    const side = !!(UI.isDesk && UI.isDesk());
    el.style.setProperty('--k', side ? UI.deskScale(window.innerWidth, window.innerHeight) : 1);
    /* The card sits inside the glass caption box, with its text under it (Gandalf, 23 Dec). */
    el.innerHTML = '<div class="popup ' + (mine ? 'you' : 'them') + (p.ko ? ' isko' : '') + (side ? ' side' : '') + (p.id ? '' : ' nocard') + '" data-do="skip" role="status" aria-live="assertive">' +
      '<div class="pcap">' +
      (p.id ? '<div class="pcard">' + UI.card(p.id, undefined, true) + (p.ko ? '<span class="kostamp">Knocked Out</span>' : '') + '</div>' : '') +
      '<div class="ptext"><div class="pline">' + actorPic(p.who) + '<b>' + line(p.lines[0]) + '</b></div>' + p.lines.slice(1).map((t) => '<span>' + line(t) + '</span>').join('') +
      '<small>' + (auto ? 'Tap to skip' : 'Tap to continue') + '</small></div></div></div>';
    let done = false;
    const gen = UI.popGen;
    const finish = () => {
      if (done || gen !== UI.popGen) return;
      done = true;
      clearTimeout(timer);
      el.innerHTML = '';
      UI.popOn = false;
      if (UI.popQueue.length) UI.showPopups(); else UI.tick();
    };
    const timer = auto ? setTimeout(finish, ms) : null;
    el.firstChild.addEventListener('click', finish);
  };

  /* Drop everything queued (new game / restart). */
  UI.clearPopups = function () {
    UI.popGen++;
    UI.popQueue = [];
    UI.popOn = false;
    document.getElementById('popup').innerHTML = '';
    UI.dropHeld();
  };
})(window.UI, window.MosjesEngine);
