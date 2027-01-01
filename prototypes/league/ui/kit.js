/* League try-out: small building blocks for every screen. */
(function (G) {
  'use strict';
  const L = G.League;
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const full = (d) => d.name + (d.epithet ? ', ' + d.epithet : '');
  const art = (id) => `<img src="img/${id}.webp" alt="" style="object-position:${esc(L.def(id).artPos || '50% 20%')}">`;
  /* A Mosje's picture as a button: a tap shows his career. */
  const face = (id, club, cls) => `<button class="face ${cls || ''}" data-do="zoom" data-id="${id}" data-club="${club}" aria-label="${esc(full(L.def(id)))}">${art(id)}</button>`;
  const WORD = { w: 'Won', d: 'Draw', l: 'Lost' };
  const form = (c) => `<span class="form">${c.form.slice(-5).map((r) => `<i class="${r}" title="${WORD[r]}"></i>`).join('')}</span>`;
  /* What a club's Mosje has as a bonus this season: "+20 HP, +10 damage". */
  const bonus = (b, id) => [b.hp[id] && `+${b.hp[id]} HP`, b.dmg[id] && `+${b.dmg[id]} damage`].filter(Boolean).join(', ');
  const th = (n) => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
  L.ui = { esc, full, art, face, form, bonus, th };
})(window);
