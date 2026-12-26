/* Bench v2: how your player level looks (design picked by Gandalf, 8 Dec: docs/coin-sinks/handoff/design-level.md).
   A ring that fills one fifth every 10 levels, a thin XP line, the line under your name on the Profile.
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

  /* On the Profile, under your name: your title, XP and the bar; a tap opens the level track. A friend shares no
     XP, only the level and the split: just the title then. v = MosjesLevel.info(p), or null for a friend. */
  function under(v, title) {
    const name = title ? '<b>' + esc(title) + '</b>' : '';
    if (!v) return name ? '<div class="pf-level">' + name + '</div>' : '';
    const xp = num(v.into) + ' / ' + num(v.need) + ' XP';
    return '<button type="button" class="pf-level" data-lvl-open aria-label="Level ' + v.level + (title ? ', ' + esc(title) : '') + ', ' + xp + '">' +
      name + '<small>' + xp + '</small>' + bar(v.into, v.need) + '</button>';
  }

  /* Duelist + Collector only, back to 100 together: a friend's older profile may still carry trader numbers. */
  const clean = (split) => {
    const raw = ROADS.reduce((o, [k]) => { o[k] = Math.max(0, Math.min(100, +(split || {})[k] || 0)); return o; }, {});
    return G.MosjesLevelRules.split(raw);
  };
  /* The title of a shared profile: the one they chose (MosjesLevel.shared), when their level reached it, else the one of their level. */
  const titleOf = (split, level) => {
    const s = split || {}, own = [0, 100].includes(+s.duelist + +s.collector) && G.MosjesLevelRules.reached(+s.trader, level);
    return own ? own.name : G.MosjesLevelRules.title(clean(split), level);
  };
  /* A friend's level, or 0 when they have not shared one yet. */
  const friendLevel = (f) => (f && Number.isInteger(f.level) && f.level > 0 && f.level < 1000 ? f.level : 0);

  G.MosjesLevelUI = { ring, line, under, titleOf, friendLevel, band, BANDS };
})(window);
