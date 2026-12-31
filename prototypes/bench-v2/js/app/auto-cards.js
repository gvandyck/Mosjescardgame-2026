/* Bench v2: "Chosen cards" on the admin's auto opener (Gandalf, 30 Dec 2026: "make the autopacker be able to only stop on selected
   cards+foils (alyssa fissa fissa wavey only)"). While on, ONLY these cards in these foils stop it, so The Protector does not either
   unless it is picked. A card starts with its highest foil. Kept on this device only, like js/app/auto-foils.js. Screen: auto-open.js.
   .on() / .use(yes) = chosen cards or any card. .stops(card) = does this pull stop it? .stuck(pack) = why it could never stop, or ''.
   .list(pack) = the chosen cards. .found(text) = the search hits. .add / .drop / .toggle change the choice. */
(function (G) {
  'use strict';
  const KEY = 'mosjes.bench.autoCards', MOST = 8;
  const S = G.MosjesStore, ALL = G.MosjesAutoFoils.LIST;
  const esc = (s) => G.Shell.esc(s);
  const plain = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const name = (id) => G.MosjesMarketUI.cardName(id);
  /* Only the foils this card can come in: Trippy and Grinna are for Alt Arts, Fuzzy for some Substance cards, and a foil-only card says its own. */
  const foilsOf = (id) => {
    const c = S.card(id);
    if (c.foils) return G.MosjesCopies.FINISHES.filter((f) => c.foils.includes(f));
    return ALL.filter((f) => (f === 'dubbel' ? S.dubbelCards().some((x) => x.id === id) : f === 'woozy' || f === 'grinna' ? !!c.altOf : true));
  };
  const st = read();   // { on, cards: { cardId: [foils] } }

  function read() {
    const out = { on: false, cards: {} };
    try {
      const saved = JSON.parse(G.localStorage.getItem(KEY)) || {};
      out.on = saved.on === true;
      Object.entries(saved.cards || {}).forEach(([id, l]) => { if (S.card(id) && Array.isArray(l)) out.cards[id] = foilsOf(id).filter((f) => l.includes(f)); });
    } catch (e) { /* nothing saved, or private mode */ }
    return out;
  }
  function keep() { try { G.localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* private mode: this visit only */ } }

  const has = (id, f) => (st.cards[id] || []).includes(f);
  const inPack = (pk, id) => S.cardsIn(pk).some((c) => c.id === id);
  function use(yes) { st.on = yes; keep(); }
  function add(id) { if (!st.cards[id]) st.cards[id] = foilsOf(id).slice(-1); keep(); }
  function drop(id) { delete st.cards[id]; keep(); }
  function toggle(id, f) { st.cards[id] = foilsOf(id).filter((x) => (x === f ? !has(id, x) : has(id, x))); keep(); }
  function stuck(pk) {
    if (!st.on) return '';
    const ready = Object.keys(st.cards).filter((id) => st.cards[id].length);
    if (!ready.length) return Object.keys(st.cards).length ? 'nofoil' : 'nocard';
    return ready.some((id) => inPack(pk, id)) ? '' : 'elsewhere';
  }

  function found(q) {
    const words = plain(q).split(/\s+/).filter(Boolean);
    if (!words.length) return '';
    const hits = G.MOSJES_DECK.cards.filter((c) => !st.cards[c.id] && words.every((w) => plain(name(c.id)).includes(w))).slice(0, MOST);
    return hits.map((c) => '<button type="button" class="chip" data-add="' + esc(c.id) + '">' + esc(name(c.id)) + '</button>').join('') || '<p>No card with that name.</p>';
  }
  const row = (pk) => (id) => '<li class="ao-want" data-want="' + esc(id) + '"><b>' + esc(name(id)) +
    (inPack(pk, id) ? '' : '<small>Not in ' + esc(pk.name.replace(' Booster', '')) + '</small>') + '</b>' +
    '<button type="button" class="ao-drop" data-drop aria-label="Remove ' + esc(name(id)) + '">✕</button>' +
    '<div class="pick" role="group" aria-label="Foils for ' + esc(name(id)) + '">' + foilsOf(id).map((f) =>
      '<button type="button" class="chip" data-want-foil="' + f + '" aria-pressed="' + has(id, f) + '">' + esc(G.MosjesCopies.NAMES[f]) + '</button>').join('') + '</div></li>';
  const list = (pk) => Object.keys(st.cards).map(row(pk)).join('');

  G.MosjesAutoCards = { on: () => st.on, use, has, add, drop, toggle, stops: (c) => has(c.id, c.finish), stuck, found, list };
})(window);
