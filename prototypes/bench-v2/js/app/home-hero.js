/* Bench v2: the desktop Home hero (handoff 08, 22 Dec 2026): THE / OBBY / HOUSE with the RGB glitch, Play / Vs bot /
   Auto battle, and your deck's name with a rename (click the name or the pencil; Enter or Save stores it, Escape cancels).
   Every width: the phone uses the same hero, stacked (26 Dec). Looks: css/screens/lobby-wide.css.
   MosjesHomeHero.html(o) → html; MosjesHomeHero.bindRename(el) wires the rename box after the page is drawn. */
(function (global, Shell) {
  'use strict';
  const esc = Shell.esc;
  const PENCIL = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-5L16 3.5a2.1 2.1 0 0 1 3 0l1 1a2.1 2.1 0 0 1 0 3L9 19z"></path></svg>';

  /* o: { name, xp, record, deckName, deckSize, deckOk, cards }. The background pictures: js/app/home-art.js. */
  function html(o) {
    /* One line: deck name · 30 cards [edit] (Gandalf, 1 Jan 2027: "2 edit buttons, make this a one liner", no "Change deck" link).
       The name renames the deck; the one button opens the deck. */
    const count = '<span class="hm-count">' + (o.deckOk ? '' : '<span class="deck-bad">can’t play yet</span> ') + o.deckSize + ' cards</span>';
    return '<section class="hm-hero" data-home-hero>' +
      global.MosjesHomeArt.html() +
      '<div class="hm-shade" aria-hidden="true"></div>' +
      '<div class="hm-top"><div class="hm-who"><h2>Hi, ' + esc(o.name) + '</h2>' + o.xp +
        '<p class="hm-support" data-k="record">' + o.record + '</p></div></div>' +
      '<div class="hm-mid"><h1 class="hm-title" aria-label="The Obby House"><span>THE</span><span>OBBY</span><span>HOUSE</span></h1></div>' +
      '<div class="hm-bottom">' +
        '<div class="hm-btns"><button class="btn primary hm-play" data-do="play">Play</button>' +
        '<button class="btn hm-ghost" data-do="bot">Vs bot</button>' +
        '<button class="btn hm-ghost" data-do="auto">Auto battle</button></div>' +
        '<div class="hm-deck">' +
          '<p class="hm-soon" aria-hidden="true">Coming soon...</p>' +   // only while a teaser picture is up (home-art.js, Gandalf 1 Jan 2027)
          '<div class="hm-name-view"><button type="button" class="hm-name" data-rename-open aria-label="Rename deck">' + esc(o.deckName) + '</button>' +
          count + '<a class="hm-pencil" href="#deck" aria-label="Change deck">' + PENCIL + '</a></div>' +
          '<form class="hm-rename" data-rename-form hidden>' +
            '<input type="text" maxlength="' + global.MosjesDeckName.MAX + '" value="' + esc(o.deckName) + '" aria-label="Deck name" data-rename-input>' +
            '<button type="submit" class="btn primary" data-rename-save>Save</button></form>' +
        '</div>' +
      '</div>' +
      '<div class="deck-note" role="status"></div></section>';
  }

  /* Rename: open the box with the name selected; Enter or Save stores it; Escape cancels; empty keeps the old name. */
  function bindRename(el, onSaved) {
    const box = el.querySelector('[data-home-hero]');
    if (!box) return;
    const view = box.querySelector('.hm-name-view'), form = box.querySelector('[data-rename-form]'), input = box.querySelector('[data-rename-input]');
    if (!form || !input) return;
    const close = () => { form.hidden = true; view.hidden = false; };
    const open = () => {
      view.hidden = true; form.hidden = false;
      input.value = box.querySelector('.hm-name').textContent;
      input.focus(); input.select();
    };
    box.querySelectorAll('[data-rename-open]').forEach((b) => b.addEventListener('click', open));
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const saved = global.MosjesDeckName.save(input.value);
      if (saved) { if (onSaved) onSaved(saved); }
      close();
    });
  }

  global.MosjesHomeHero = { html, bindRename };
})(window, window.Shell);
