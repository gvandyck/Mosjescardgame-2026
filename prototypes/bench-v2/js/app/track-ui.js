/* Bench v2: "Track" on the screens (Gandalf, 7 Dec 2026: "in 'all cards' make a 'track' button").
   MosjesTrackUI: button(cardId) → the Track button (All cards, a card's Market page); strip() → the "Tracked" row on the
   board; elsewhere(cardId) → the way to the Weekend Trader or your Trade offers when the card is there (a card's page);
   paint() → the counts, also on the Market item of the main menu. One tap listener for all of it.
   Store: js/app/track.js. Looks: css/track.css. */
(function (global, Shell, Save, Track) {
  'use strict';
  const esc = Shell.esc;
  const U = () => global.MosjesMarketUI;
  const bell = '<svg class="trk-bell" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6c0 5-2 6-2 7h16c0-1-2-2-2-7a6 6 0 0 0-6-6Zm-2.2 15a2.3 2.3 0 0 0 4.4 0Z"/></svg>';
  /* The versions a card exists in: a foil-only card has no plain one, and only a substance card with art can be a Dubbel zien. */
  const finishes = (id) => {
    const d = global.MosjesEngine.def(id) || {};
    return global.MosjesCopies.FINISHES.filter((f) => (f !== 'normal' || !d.foilOnly) && (f !== 'dubbel' || !!(d.substance && d.art)));
  };
  const finishName = (f) => global.MosjesCopies.NAMES[f] || f;

  const inner = (on) => bell + '<span>' + (on ? 'Tracking' : 'Track') + '</span>';
  function button(cardId) {
    const on = !!Track.get(cardId);
    return '<button type="button" class="btn small trk-btn' + (on ? ' on' : '') + '" data-track="' + esc(cardId) + '" aria-pressed="' + on + '" aria-label="' +
      esc((on ? 'Tracking ' : 'Track ') + U().cardName(cardId)) + '">' + inner(on) + '</button>';
  }

  /* Not on the card's own page: the Weekend Trader and your Trade offers get a button there. */
  const AT = [['trader', '#trader', 'At Daggoe Van Obby'], ['offer', '#market-trades', 'In your Trade offers']];
  function links(cardId) {
    const found = Track.rows(cardId);
    return AT.filter((a) => found.some((x) => x.at === a[0])).map((a) => '<a class="btn small trk-at" href="' + a[1] + '">' + bell + '<span>' + a[2] + '</span></a>').join('');
  }
  const elsewhere = (cardId) => '<div class="trk-where" data-trk-where="' + esc(cardId) + '">' + links(cardId) + '</div>';
  /* On a tile (All cards): the two places the board's own counts leave out. */
  const tags = (cardId) => AT.filter((a) => Track.rows(cardId).some((x) => x.at === a[0])).map((a) => '<i class="loose" data-trk-at="' + a[0] + '">' + a[2] + '</i>').join('');
  const where = (id) => {
    const n = Track.count(id), at = global.MosjesTrackMatch.place(Track.rows(id));
    if (!n) return 'none for sale';
    return at === 'trader' ? 'at Daggoe Van Obby' : at === 'offer' ? 'in your Trade offers' : n + ' for sale';
  };

  /* The tracked cards, the ones for sale first. A tap opens the card's page (market.js, data-card); × stops. */
  function rows() {
    const ids = Track.list().filter((id) => global.MosjesEngine.def(id));
    if (!ids.length) return '';
    ids.sort((a, b) => Track.count(b) - Track.count(a) || U().cardName(a).localeCompare(U().cardName(b)));
    return '<div class="mk-hd"><h2>Tracked</h2></div><ul>' + ids.map((id) => {
      const n = Track.count(id);
      return '<li class="glass' + (n ? ' hit' : '') + '"><button type="button" class="trk-go" data-card="' + esc(id) + '">' + bell + '<span><b>' + esc(U().cardName(id)) + '</b><small>' +
        where(id) + '</small></span></button>' +
        '<button type="button" class="trk-x" data-untrack="' + esc(id) + '" aria-label="' + esc('Stop tracking ' + U().cardName(id)) + '">×</button></li>';
    }).join('') + '</ul>';
  }
  const strip = () => '<section class="mk-tracked" aria-label="Tracked cards" data-trk-strip>' + rows() + '</section>';

  /* Everything on screen that shows what you track. */
  function paint() {
    const doc = global.document, n = Save.current() ? Track.hits() : 0;
    doc.querySelectorAll('.dnav a[href="#market"]').forEach((a) => {
      let dot = a.querySelector('.trk-dot');
      if (!n) { if (dot) dot.remove(); a.classList.remove('has-trk'); return; }
      if (!dot) { dot = doc.createElement('i'); dot.className = 'trk-dot'; a.appendChild(dot); a.classList.add('has-trk'); }
      dot.innerHTML = bell + n;
      dot.setAttribute('aria-label', n + (n === 1 ? ' tracked card is' : ' tracked cards are') + ' for sale');
    });
    doc.querySelectorAll('[data-trk-strip]').forEach((el) => { const html = rows(); if (el.innerHTML !== html) el.innerHTML = html; });
    doc.querySelectorAll('[data-trk-where]').forEach((el) => { const html = links(el.dataset.trkWhere); if (el.innerHTML !== html) el.innerHTML = html; });
    doc.querySelectorAll('.trk-btn').forEach((b) => {
      const on = !!Track.get(b.dataset.track);
      if (b.classList.contains('on') === on) return;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.innerHTML = inner(on);
      b.setAttribute('aria-label', (on ? 'Tracking ' : 'Track ') + U().cardName(b.dataset.track));
    });
  }

  /* ---------- the choices ---------- */
  /* On = a tick, off = a plus (Gandalf, 7 Dec: "make it easier to see which is on/off"). CSS shows the right one. */
  const icon = (cls, d) => '<svg class="' + cls + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  const marks = icon('trk-yes', 'M4.5 12.5l5 5L19.5 7') + icon('trk-no', 'M12 5.5v13M5.5 12h13');
  const chip = (name, value, label, on) => '<label class="trk-chip"><input type="checkbox" name="' + name + '" value="' + esc(value) + '"' + (on ? ' checked' : '') + '><span>' + marks + esc(label) + '</span></label>';
  const picked = (box, name) => Array.from(box.querySelectorAll('input[name=' + name + ']:checked')).map((i) => i.value);

  async function open(cardId) {
    const was = Track.get(cardId), now = was || { slabs: true, loose: true, off: [] }, P = global.MosjesPush;
    let box = null, stop = false;
    const push = P ? await P.status() : null;
    const yes = await global.MosjesConfirm.open({
      title: U().cardName(cardId), ok: was ? 'Save' : 'Track',
      html: '<div class="trk-sheet"><div class="trk-row" role="group" aria-label="Slabs or loose">' + chip('kind', 'slabs', 'Slabs', now.slabs) + chip('kind', 'loose', 'Loose cards', now.loose) + '</div>' +
        '<div class="trk-row" role="group" aria-label="Version">' + finishes(cardId).map((f) => chip('finish', f, finishName(f), now.off.indexOf(f) < 0)).join('') + '</div>' +
        (push ? P.row(push) : '') +
        (was ? '<button type="button" class="btn ghost trk-stop" data-stop>Stop tracking</button>' : '') + '</div>',
      onOpen(el) {
        box = el;
        const ok = el.querySelector('[data-c=yes]');
        el.addEventListener('change', () => { ok.disabled = !picked(el, 'kind').length || !picked(el, 'finish').length; });
        /* The browser's permission question only comes from a tap, so it is asked right here. */
        ok.addEventListener('click', () => { if (push) P.choose(!!el.querySelector('input[name=push]:checked')); });
        const s = el.querySelector('[data-stop]');
        if (s) s.addEventListener('click', () => { stop = true; global.MosjesConfirm.close(true); });
      }
    });
    if (!yes) return;
    if (stop) await Track.set(cardId, null);
    else {
      const kinds = picked(box, 'kind'), on = picked(box, 'finish');
      const done = await Track.set(cardId, { slabs: kinds.indexOf('slabs') >= 0, loose: kinds.indexOf('loose') >= 0, off: finishes(cardId).filter((f) => on.indexOf(f) < 0) });
      if (!done) await global.MosjesConfirm.open({ title: 'You track ' + Track.MAX + ' cards already', ok: 'OK' });
    }
    paint();
  }

  global.document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('[data-track],[data-untrack]');
    if (!b || !Save.current()) return;
    if (b.dataset.untrack) Track.set(b.dataset.untrack, null).then(paint);
    else Track.load().then(() => open(b.dataset.track));
  });
  Track.onChange(paint);

  global.MosjesTrackUI = { button, tags, strip, elsewhere, paint, open, bell, marks };
})(window, window.Shell, window.MosjesSave, window.MosjesTrack);
