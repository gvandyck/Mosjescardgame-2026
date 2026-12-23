/* Bench v2: how your player level looks (design picked by Gandalf, 8 Dec: docs/coin-sinks/handoff/design-level.md).
   A ring that fills one fifth every 10 levels, a thin XP line, the Profile's level card and play style.
   Draws only; the numbers come from js/app/level.js. A friend's numbers are outside data: they are checked here.
   Looks: css/screens/level.css. */
(function (G) {
  'use strict';
  const esc = (s) => G.Shell.esc(s);
  const num = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const ROADS = [['duelist', 'Duelist'], ['collector', 'Collector']];   // Gandalf, 18 Dec: no Trader in the play style
  const BANDS = [null, 'bronze', 'silver', 'gold', 'colours', 'ice'];
  const band = (level) => Math.min(5, G.MosjesLevelRules.badge(level));

  /* Part i (0–4) of the ring: its colour, or the empty one. */
  function part(i, b) {
    if (i >= b) return 'var(--lvl-empty)';
    if (b === 4) return 'var(--lvl-c' + (i + 1) + ')';
    if (b === 5) return i % 2 ? 'var(--lvl-ice-2)' : 'var(--lvl-ice)';
    return 'var(--lvl-' + BANDS[b] + ')';
  }

  function ring(level, size) {
    const b = band(level), stroke = size < 40 ? 13 : 11;
    let parts = '';
    for (let i = 0; i < 5; i++) {
      parts += '<circle cx="50" cy="50" r="43" style="stroke:' + part(i, b) + '" stroke-width="' + stroke + '" transform="rotate(' + (-88 + i * 72) + ' 50 50)"/>';
    }
    return '<svg class="lvl-ring" data-band="' + b + '" viewBox="0 0 100 100" style="width:' + size + 'px;height:' + size + 'px" role="img" aria-label="Level ' + level + '">' +
      parts + '<text x="50" y="52">' + level + '</text></svg>';
  }

  const bar = (into, need) => '<span class="lvl-bar"><i style="width:' + Math.min(100, Math.round((into / need) * 100)) + '%"></i></span>';

  /* The thin line: ring, bar, XP in this level. href makes it a link. v = MosjesLevel.info(p). */
  function line(v, href) {
    const tag = href ? 'a' : 'div', next = v.next ? '<em class="lvl-next">' + esc(v.next.text) + '</em>' : '';
    return '<' + tag + ' class="lvl-line" data-lvl-line data-lvl-open' + (href ? ' href="' + href + '" aria-label="Level ' + v.level + ', ' + num(v.into) + ' of ' + num(v.need) + ' XP"' : '') + '>' +
      ring(v.level, 28) + '<span class="lvl-mid">' + bar(v.into, v.need) + next + '</span><small>' + num(v.into) + ' XP</small></' + tag + '>';
  }

  /* The Profile card. A friend shares no XP, only the level: no bar then. */
  function card(level, v, bare) {   // bare: no panel of its own (inside the Profile's stats panel)
    return '<section class="' + (bare ? '' : 'glass ') + 'lvl-card"' + (v ? ' data-lvl-open' : '') + ' aria-label="Level">' + ring(level, 64) + '<div>' + (bare ? '<span class="lvl-kicker">Level</span>' : '') + '<b>Level ' + level + '</b>' +
      (v ? bar(v.into, v.need) + '<small>' + num(v.into) + ' of ' + num(v.need) + ' XP</small>' : '') + '</div></section>';
  }

  /* The play style: your title big, one three-colour bar. Nothing without road XP. */
  function style(split, bare) {
    const s = clean(split), title = titleOf(split);
    if (!title) return '';
    return '<section class="' + (bare ? '' : 'glass ') + 'lvl-style" aria-label="Play style"><small>Play style</small><b>' + esc(title) + '</b>' +
      '<span class="lvl-split">' + ROADS.filter(([k]) => s[k]).map(([k]) => '<i class="r-' + k + '" style="width:' + s[k] + '%"></i>').join('') + '</span>' +
      '<span class="lvl-legend">' + ROADS.map(([k, name]) => '<span><i class="r-' + k + '"></i>' + name + ' ' + s[k] + '%</span>').join('') + '</span></section>';
  }

  /* Duelist + Collector only, back to 100 together: a friend's older profile may still carry trader numbers. */
  const clean = (split) => {
    const raw = ROADS.reduce((o, [k]) => { o[k] = Math.max(0, Math.min(100, +(split || {})[k] || 0)); return o; }, {});
    return G.MosjesLevelRules.split(raw);
  };
  const titleOf = (split) => G.MosjesLevelRules.title(clean(split));
  /* A friend's level, or 0 when they have not shared one yet. */
  const friendLevel = (f) => (f && Number.isInteger(f.level) && f.level > 0 && f.level < 1000 ? f.level : 0);

  G.MosjesLevelUI = { ring, line, card, style, titleOf, friendLevel, band, BANDS };
})(window);
