/* MOSJES card renderer — Bench v2 prototype · 28 Nov 2026
   Plain JS, no build step. Turns a card from deck.json into card HTML that
   matches mosjes-ui.css exactly. Port it to your framework if you like,
   but keep the markup and class names the same. */
(function (global) {
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };
  var TYPE_LETTER = { Physical: 'P', Digital: 'D', Creative: 'C' };

  function pip(sym) {
    if (sym === '*') return '<span class="pip any" title="Any Energy" aria-label="any Energy"></span>';
    if (sym === 'S') return '<span class="pip special" title="Special Energy" aria-label="Special Energy"><b>S</b></span>';
    var name = { P: 'Physical', D: 'Digital', C: 'Creative' }[sym];
    return '<span class="pip ' + sym + '" title="' + name + ' Energy" aria-label="' + name + ' Energy"><b>' + sym + '</b></span>';
  }

  function artLayer(card, artUrl) {
    var img = artUrl ? '<img src="' + esc(artUrl) + '" alt="" style="object-position:' + esc(card.artPos || '50% 30%') + '">' : '<div class="waves"></div>';
    return '<div class="art">' + img + '<div class="fade-top"></div><div class="fade-bottom"></div></div>';
  }

  function nameBlock(card) {
    var long = card.name.length > 13 ? ' long' : '';
    return '<div class="names"><div class="n1' + long + '">' + esc(card.name) + '</div>' +
      (card.epithet ? '<div class="n2">' + esc(card.epithet) + '</div>' : '') + '</div>';
  }

  function costBlock(cost) {
    if (!cost) return '';
    return '<div class="cost"><b>' + cost + '</b><i>COST</i></div><div class="sep"></div>';
  }

  function mosje(card, artUrl) {
    var attacks = (card.attacks || []).map(function (a) {
      return '<div class="atk"><span class="pips">' + a.cost.map(pip).join('') + '</span>' +
        '<span class="an">' + esc(a.name) + '</span><span class="dmg">' + esc(a.damage) + '</span>' +
        (a.text ? '<p class="at">' + esc(a.text) + '</p>' : '') + '</div>';
    }).join('');
    var ability = card.ability ? '<div class="ability"><span class="lab">Ability</span><p>' + esc(card.ability) + '</p></div>' : '';
    var retreat = card.retreat > 0 ? new Array(card.retreat + 1).join(pip('*')) : '<span class="none">Free</span>';
    return artLayer(card, artUrl) +
      '<div class="hd">' + nameBlock(card) + '<div class="hp"><b>' + card.hp + '</b><i>HP</i></div></div>' +
      '<div class="mbody">' + ability + attacks +
      '<div class="mft"><span>Weak ' + pip(TYPE_LETTER[card.weakness]) + ' +20</span><span>Retreat ' + retreat + '</span></div></div>' +
      '<div class="side">' + esc(card.type) + ' mosje</div>';
  }

  function basicEnergy(card) {
    return artLayer(card, null) +
      '<div class="hd">' + nameBlock({ name: card.type, epithet: 'Energy' }) + '</div>' +
      '<div class="bigpip">' + pip(TYPE_LETTER[card.type]) + '</div>' +
      '<div class="body"><p class="rule">Basic Energy. Attach 1 Energy per turn. Pays the ' + esc(card.type) + ' part or the any part of a cost.</p></div>' +
      '<div class="pill">Basic Energy</div>' +
      '<div class="side">basic energy</div>';
  }

  function specialEnergy(card, artUrl) {
    return artLayer(card, artUrl) +
      '<div class="hd">' + nameBlock(card) + '</div>' +
      '<div class="body"><p class="fans">Favourite of: ' + esc(card.fans) + '</p>' +
      '<p>' + esc(card.text) + '</p>' +
      '<p class="rule">Counts as 1 Energy, but only pays the any part of a cost.</p></div>' +
      '<div class="pill">Special Energy · max ' + card.limit + '</div>' +
      '<div class="side">special energy</div>';
  }

  function support(card, artUrl) {
    var pill = card.kind === 'piecie' ? 'Piecie · ' + card.subtype
      : card.kind === 'snelle' ? 'Snelle' + (card.limit ? ' · max ' + card.limit : ' · reaction')
      : 'Place · shared';
    var side = card.kind === 'piecie' ? 'piecie' : card.kind === 'snelle' ? 'snelle · reaction' : 'place';
    return artLayer(card, artUrl) +
      '<div class="hd">' + costBlock(card.cost) + nameBlock(card) + '</div>' +
      '<div class="body"><p>' + esc(card.text) + '</p>' + (card.flavour ? '<p class="flav">' + esc(card.flavour) + '</p>' : '') + '</div>' +
      '<div class="pill">' + esc(pill) + '</div>' +
      '<div class="side">' + side + '</div>';
  }

  /* renderCard(card, { art: url-or-null, width: '220px', draft: bool }) */
  function renderCard(card, opts) {
    opts = opts || {};
    var artUrl = opts.art !== undefined ? opts.art : card.art;
    var kind = card.kind, cls = 'mc k-' + kind;
    var inner;
    if (kind === 'mosje') { inner = mosje(card, artUrl); cls += ' t-' + card.type; }
    else if (kind === 'energy' && card.energy === 'basic') { inner = basicEnergy(card); cls = 'mc k-basic t-' + card.type; }
    else if (kind === 'energy') { inner = specialEnergy(card, artUrl); cls = 'mc k-special'; }
    else inner = support(card, artUrl);
    if (opts.draft) cls += ' draft';
    var style = opts.width ? ' style="--cw:' + esc(opts.width) + '"' : '';
    var label = card.kind === 'mosje' ? card.name + ', ' + card.epithet : card.name;
    return '<article class="' + cls + '"' + style + ' aria-label="' + esc(label) + '">' + inner + '</article>';
  }

  var ECOL = { P: 'var(--t-physical)', D: 'var(--t-digital)', C: 'var(--t-creative)', S: 'var(--t-special)' };
  function energyBar(syms) {
    if (!syms || !syms.length) return '<span class="ebar none">No Energy</span>';
    return '<span class="ebar" aria-label="' + syms.length + ' Energy attached"><span class="seg">' +
      syms.map(function (s) { return '<i style="background:' + ECOL[s] + '"></i>'; }).join('') + '</span><b>' + syms.length + '</b></span>';
  }

  /* renderTile(card, state) — a Mosje on the board.
     state: { damage, energy: ['P','D','C','S'], tools: number, active, them, target, status, art, width, uid }
     The type is a short line under the name in the type colour. Energy is a segmented bar (one pill per Energy, in its colour) with the total; tools are a green badge with the count.
     The tile is full art (5:7 like the cards); name, HP and Energy sit over a dark fade at the bottom.
     Tapping the tile opens the inspect sheet with everything attached (the board stays clean). */
  function renderTile(card, state) {
    state = state || {};
    var hpLeft = card.hp - (state.damage || 0);
    var pct = Math.max(0, Math.round(hpLeft / card.hp * 100));
    var cls = 'tile' + (state.active ? ' active' : '') + (state.them ? ' them' : '') + (state.target ? ' target' : '') + (state.dim ? ' dim' : '');
    var style = state.width ? ' style="--tw:' + esc(state.width) + '"' : '';
    var artUrl = state.art !== undefined ? state.art : card.art;
    var tools = state.tools || 0;
    var label = card.name + ', ' + card.epithet + ' (' + card.type + '), ' + hpLeft + ' of ' + card.hp + ' HP, ' + (state.energy || []).length + ' Energy' + (tools ? ', ' + tools + ' tool' + (tools > 1 ? 's' : '') : '');
    return '<button class="' + cls + '"' + style + (state.uid ? ' data-mos="' + esc(state.uid) + '"' : '') + ' aria-label="' + esc(label) + '">' +
      (state.damage ? '<span class="dmgc">' + state.damage + '</span>' : '') +
      (tools ? '<span class="toolbadge" title="Tools attached">' + TOOL_ICON + tools + '</span>' : '') +
      (state.status ? '<span class="status">' + esc(state.status) + '</span>' : '') +
      '<span class="tart"><img src="' + esc(artUrl) + '" alt="" style="object-position:' + esc(card.artPos || '50% 25%') + '"></span>' +
      '<span class="tbar"><span class="tname" style="--tc:var(--t-' + card.type.toLowerCase() + ')">' + esc(card.name) + '</span><span class="hpline"><span>' + hpLeft + '</span><i>/ ' + card.hp + ' HP</i></span>' +
      '<span class="hpbar' + (pct <= 30 ? ' low' : '') + '"><span style="width:' + pct + '%"></span></span>' +
      energyBar(state.energy) + '</span>' +
      '</button>';
  }
  var TOOL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" aria-hidden="true"><path d="M21 12l-9 9-7-7 9-9h7z"/><circle cx="16" cy="8" r="1.6" fill="#fff"/></svg>';

  global.MosjesCards = { renderCard: renderCard, renderTile: renderTile, pip: pip };
})(window);
