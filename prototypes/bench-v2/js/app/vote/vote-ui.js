/* Bench v2 "Nice or Ice" (Gandalf, 28 Dec 2026): the glossy box where you swipe every card, and last week's results.
   Opens from your menu (js/app/me-menu.js) and from a bar on Home that goes away once you opened it that week.
   Keys: → nice, ← ice, Backspace = take the last one back, Esc = close. The chips are the Collection's kinds
   (js/app/coll-filter.js, several at once). The cards come in a new order each time, so the last numbers get votes too.
   MosjesVoteUI: open('vote'|'results'), close(), bar() = the bar for Home ('' = nothing to say), prime(el) = last week's results
   for that bar, click(ev) = a tap on it. Votes: js/app/vote/votes.js. Looks: css/vote.css. */
(function (global) {
  'use strict';
  const doc = global.document;
  const V = () => global.MosjesVotes;
  const KINDS = [['all', 'All'], ['mosje', 'Mosjes'], ['piecie', 'Piecies'], ['place', 'Places'], ['snelle', 'Snelle'], ['energy', 'Energy'], ['substance', 'Substance']];
  const icon = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  const ICE = icon('<path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5M3.4 10.4l3.4-.9-.9-3.4M20.6 13.6l-3.4.9.9 3.4M20.6 10.4l-3.4-.9.9-3.4M3.4 13.6l3.4.9-.9 3.4"/>');
  const NICE = icon('<path class="full" d="M12 21S3 15.2 3 8.9A4.9 4.9 0 0 1 12 6.2a4.9 4.9 0 0 1 9 2.7C21 15.2 12 21 12 21Z"/>');
  const UNDO = icon('<path d="M8 5 3.5 9.5 8 14M4 9.5h10.5a5.5 5.5 0 0 1 0 11H9"/>');

  let c = null;   // the open box: { el, view, picked, pile, past, back }
  const when = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(V().closesAt())).replace(',', '');
  const hasResults = () => { const t = V().known(); return !!t && t.voters > 0; };
  function chosen() {
    const all = V().cards(), kinds = c.picked.filter((k) => k !== 'substance');
    return global.MosjesCollFilter.pick(all, kinds, [], c.picked.includes('substance')).map((x) => x.id);
  }
  const done = () => { const v = V().mine(); return new Set(v.nice.concat(v.ice)); };
  function shuffled(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  const chips = () => KINDS.map(([k, t]) => { const on = k === 'all' ? !c.picked.length : c.picked.includes(k); return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-kind="' + k + '" aria-pressed="' + on + '">' + t + '</button>'; }).join('');
  const round = (side, label, svg) => '<button type="button" class="vote-btn ' + side + '" data-vote="' + side + '" aria-label="' + label + '">' + svg + '</button>';
  function draw() {
    const res = c.view === 'results', other = res ? '<button type="button" class="btn small" data-vote-view="vote">Vote</button>' : hasResults() ? '<button type="button" class="btn small" data-vote-view="results">Results</button>' : '';
    c.el.querySelector('.vote-head').innerHTML = '<h2 id="vote-title">' + (res ? 'Last week' : 'Nice or Ice') + '</h2>' + (res ? '' : '<span class="vote-n" role="status"></span>') + other +
      '<button type="button" class="x-close vote-x" data-vote-close aria-label="Close">✕</button>';
    c.el.querySelector('.vote-chips').innerHTML = chips();
    c.el.querySelector('.vote-body').innerHTML = res ? global.MosjesVoteResults.html(V().known(), chosen())
      : '<div class="vote-table"><div class="vote-stage"></div>' + round('ice', 'Ice: ugly', ICE) + round('undo', 'Take the last one back', UNDO) + round('nice', 'Nice: beautiful', NICE) + '</div>';
    V().see(c.view);
    if (res) return;
    const had = done();
    c.pile = global.MosjesVoteSwipe.mount(c.el.querySelector('.vote-stage'), { ids: shuffled(chosen().filter((id) => !had.has(id))), vote(id, side) { V().put(id, side); c.past.push([id, side]); tell(); } });
    tell();
  }
  /* The count, the buttons, and the message when this pile is empty. */
  function tell() {
    const list = chosen(), had = done(), n = list.filter((id) => had.has(id)).length, empty = !c.pile.top(), stage = c.el.querySelector('.vote-stage'), all = had.size >= V().cards().length;
    c.el.querySelector('.vote-n').textContent = n + ' / ' + list.length;
    c.el.querySelectorAll('[data-vote=nice], [data-vote=ice]').forEach((b) => { b.disabled = empty; });
    c.el.querySelector('[data-vote=undo]').disabled = !c.past.length;
    const msg = stage.querySelector('.vote-done');
    if (msg) msg.remove();
    if (empty) stage.insertAdjacentHTML('beforeend', '<div class="vote-done"><h3>' + (all ? 'That was every card' : 'That was all of these') + '</h3><p>The most beautiful and the ugliest card come out on ' + when() + '.</p>' +
      (all ? '' : '<button type="button" class="btn" data-kind="all">Show the other cards</button>') + '</div>');
  }
  function undo() {
    const last = c.past.pop();
    if (!last) return;
    V().put(last[0], null);
    if (!chosen().includes(last[0])) { c.picked = []; c.el.querySelector('.vote-chips').innerHTML = chips(); c.pile.set(shuffled(chosen().filter((id) => id !== last[0] && !done().has(id)))); }
    c.pile.back(last[0], last[1]);
    tell();
  }
  function pick(k) {
    c.picked = k === 'all' ? [] : global.MosjesCollFilter.toggle(c.picked, k);
    draw();
    const b = c.el.querySelector('.vote-chips [data-kind=' + k + ']');
    b.focus({ preventScroll: true });
    b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function tap(ev) {
    const b = ev.target.closest('button');
    if (ev.target === c.el || (b && b.hasAttribute('data-vote-close'))) { close(); return; }
    if (!b || b.disabled) return;
    if (b.dataset.kind) pick(b.dataset.kind);
    else if (b.dataset.voteView) { c.view = b.dataset.voteView; draw(); c.el.firstChild.focus({ preventScroll: true }); }
    else if (b.dataset.vote === 'undo') undo();
    else if (b.dataset.vote) c.pile.go(b.dataset.vote);
  }
  function key(ev) {
    const stop = () => { ev.preventDefault(); ev.stopPropagation(); };
    if (ev.key === 'Escape') { stop(); close(); return; }
    if (ev.key === 'Tab') {   // the keyboard stays in the box
      const all = [...c.el.querySelectorAll('button:not(:disabled), [tabindex="0"]')], i = all.indexOf(doc.activeElement);
      if (i < 0 || (ev.shiftKey ? i === 0 : i === all.length - 1)) { stop(); all[ev.shiftKey ? all.length - 1 : 0].focus(); }
      return;
    }
    if (c.view !== 'vote' || ev.repeat || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ev.key === 'ArrowRight') { stop(); c.pile.go('nice'); }
    if (ev.key === 'ArrowLeft') { stop(); c.pile.go('ice'); }
    if (ev.key === 'Backspace') { stop(); undo(); }
  }

  async function open(view) {
    close();
    const el = doc.createElement('div'), me = c = { el, view: 'vote', picked: [], pile: null, past: [], back: doc.activeElement };
    el.className = 'vote-pop';
    el.innerHTML = '<section class="vote-panel" role="dialog" aria-modal="true" aria-labelledby="vote-title" tabindex="-1"><header class="vote-head"></header>' +
      '<div class="vote-chips" role="group" aria-label="Show"></div><div class="vote-body"></div></section>';
    el.addEventListener('click', tap);
    global.addEventListener('keydown', key, true);
    if (view === 'results' && hasResults()) c.view = 'results';
    doc.body.appendChild(el);
    draw();
    el.firstChild.focus({ preventScroll: true });
    doc.querySelectorAll('#screen [data-vote-open]').forEach((b) => b.remove());
    /* What you voted on another device, and last week's results: drawn in when they come and you have not started yet. */
    const before = done().size, had = hasResults();
    await Promise.all([V().pull(), V().results()]);
    if (c === me && !c.past.length && (done().size !== before || hasResults() !== had)) draw();
  }
  function close() {
    if (!c) return;
    const was = c; c = null;
    global.removeEventListener('keydown', key, true);
    was.el.remove();
    V().send();
    if (was.back && was.back.isConnected) was.back.focus({ preventScroll: true });
  }

  function bar() {
    if (!global.MosjesSave.current()) return '';
    const say = (view, title, sub) => global.MosjesMarketUI.bar('vote', 'button', 'data-vote-open="' + view + '"', title, sub);
    if (hasResults() && !V().seen('results')) return say('results', 'The results are in', 'The most beautiful and the ugliest card');
    return V().seen('vote') || done().size >= V().cards().length ? '' : say('vote', 'Nice or Ice?', 'Vote for the most beautiful and the ugliest card');
  }
  function prime(el) {
    if (V().known()) return;
    V().results().then(() => {
      const box = hasResults() && !V().seen('results') && global.Shell.current() === 'dashboard' && el.querySelector('[data-market-banners]');
      if (!box) return;
      box.querySelectorAll('[data-vote-open]').forEach((b) => b.remove());
      box.insertAdjacentHTML('beforeend', bar());
    });
  }
  function click(ev) {
    const b = ev.target.closest('[data-vote-open]');
    if (b) open(b.dataset.voteOpen);
    return !!b;
  }

  global.addEventListener('hashchange', close);
  global.MosjesVoteUI = { open, close, bar, prime, click };
})(window);
