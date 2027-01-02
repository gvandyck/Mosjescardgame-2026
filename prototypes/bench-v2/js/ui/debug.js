/* Bench v2: "Copy for Claude" — one paste with everything needed to debug a game:
   the board right now, what is allowed and why not, errors, the full log, and a replay line
   (seed + every action) that window.__bench.replay() turns back into this exact game. */
(function (UI, E) {
  'use strict';

  /* Copy text. Works over plain http on the phone too (no secure context): falls back to a hidden
     textarea, and if even that fails, shows the text in a sheet to select by hand.
     onCopied: show the success yourself, instead of the toast. */
  UI.copyText = function (text, onCopied) {
    const viaTextarea = () => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      return ok;
    };
    const done = (ok) => {
      if (ok && onCopied) { onCopied(); return true; }
      if (ok) { UI.toast('Copied. Paste it into the chat.'); return true; }
      UI.openSheet('<h2>Select and copy</h2><textarea class="summary" rows="14" readonly>' + UI.esc(text) + '</textarea>' +
        '<div class="row"><button class="btn ghost" data-do="close">Close</button></div>', {});
      const ta = document.querySelector('#layer textarea'); if (ta) { ta.focus(); ta.select(); }
      return false;
    };
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(() => done(true), () => done(viaTextarea()));
    return Promise.resolve(done(viaTextarea()));
  };

  function mosLine(s, m) {
    const d = E.def(m);
    const en = m.energy.map((c) => E.def(c).name).join(', ') || '-';
    const tools = m.tools.map((c) => E.def(c).name).join(', ') || '-';
    const st = UI.status(s, m);
    return d.name + ' [' + m.id + ' ' + m.uid + '] ' + m.damage + ' dmg, ' + E.hpLeft(m) + '/' + E.maxHp(m) + ' HP · Energy: ' + en + ' · Tools: ' + tools + (st ? ' · ' + st : '');
  }

  function playerBlock(s, i) {
    const p = s.players[i];
    const out = ['P' + i + ' ' + p.name + (s.current === i ? ' (current)' : '') + ': KO ' + p.ko.length + '/3 · Hand ' + p.hand.length +
      ' · Deck ' + p.deck.length + ' · Discard ' + p.discard.length + ' · Energy this turn on ' + E.mosjesOf(p).filter((m) => m.energyAttached).length + ' Mosje(s) · retreated: ' + (p.retreated ? 'yes' : 'no')];
    out.push('  Active: ' + (p.active ? mosLine(s, p.active) : '-'));
    p.bench.forEach((m) => out.push('  de Bank: ' + mosLine(s, m)));
    out.push('  Hand: ' + (p.hand.map((c) => E.def(c).name + ' [' + c.uid + ']').join(', ') || '-'));
    out.push('  Discard: ' + (p.discard.map((c) => E.def(c).name).join(', ') || '-'));
    return out;
  }

  function allowed(s, v) {
    if (!E.inMain(s, v)) return ['  (not ' + s.players[v].name + '’s main phase)'];
    const out = E.attackInfo(s, v).map((x) => '  Attack ' + x.atk.name + ' [' + x.atk.cost.join('') + ']: ' + (x.ok ? 'OK' : 'NO - ' + x.reason) +
      (x.calc ? ' · ' + E.mathLine(x.calc) : ''));
    const r = E.retreatInfo(s, v); out.push('  Retreat: ' + (r.ok ? 'OK, cost ' + r.cost : 'NO - ' + r.reason));
    E.abilities(s, v).forEach((ab) => out.push('  ' + E.nm(ab) + ' ability: ' + (ab.ok ? 'OK' : 'NO - ' + ab.reason)));
    s.players[v].hand.forEach((c) => { const pi = E.playInfo(s, v, c); out.push('  Play ' + E.def(c).name + ': ' + (pi.ok ? 'OK (' + pi.kind + (pi.cost ? ', pay ' + pi.cost : '') + ')' : 'NO - ' + pi.reason)); });
    return out;
  }

  UI.debugReport = function (note) {
    const st = UI.st, s = st.g;
    if (!s) return 'No game running.';
    const v = st.viewer;
    const lines = ['Mosjes Card Game · debug report · ' + new Date().toISOString(),
      'Screen ' + window.innerWidth + 'x' + window.innerHeight + ' · ' + navigator.userAgent];
    if (note) lines.push('Note: ' + note);
    lines.push('Mode: ' + UI.modeName(st.mode) + ' · Seed: ' + s.seed + ' · Turn limit: ' + (s.turnLimit || 'off') +
      ' · Turn ' + s.turn + ' · Phase: ' + s.phase + ' · Current: P' + s.current + ' · Actor: P' + E.actor(s) + ' · Viewer: P' + v +
      (s.winner !== null && s.winner !== undefined ? ' · Winner: P' + s.winner + ' (' + s.reason + ')' : ''));
    lines.push('Places: ' + [0, 1].map((p) => 'P' + p + ' ' + (E.placeOf(s, p) ? E.def(E.placeOf(s, p)).name : '-')).join(', '));
    lines.push('Queue: ' + (s.queue.length ? JSON.stringify(s.queue) : '-'));
    lines.push('', '== Board ==');
    [0, 1].forEach((i) => lines.push.apply(lines, playerBlock(s, i)));
    lines.push('', '== What P' + v + ' may do now ==');
    lines.push.apply(lines, allowed(s, v));
    lines.push('', '== Errors ==');
    lines.push.apply(lines, st.errors.length ? st.errors.map((e) => '  ' + e) : ['  none']);
    lines.push('', '== Log (oldest first) ==');
    s.log.forEach((l) => lines.push((l.big ? '' : '  ') + '[t' + l.t + ' P' + l.p + '] ' + l.text));
    lines.push('', '== Replay (window.__bench.replay) ==');
    lines.push(JSON.stringify({ seed: s.seed, mode: st.mode, limit: s.turnLimit || 0, decks: st.decksUsed || s.players.map((pl) => pl.deckId), actions: st.actions }));
    return lines.join('\n');
  };

  UI.copyDebug = function () { return UI.copyText(UI.debugReport()); };

  /* Uncaught errors go into the report too. */
  window.addEventListener('error', (e) => { if (UI.st) UI.st.errors.push('JS error: ' + e.message + ' @ ' + (e.filename || '').split('/').pop() + ':' + e.lineno); });
})(window.UI, window.MosjesEngine);
