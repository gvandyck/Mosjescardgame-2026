/* League try-out: the table, and a Mosje's career when you tap his picture. */
(function (G) {
  'use strict';
  const L = G.League, U = L.ui;
  /* was = the order before last night, to show who went up or down. */
  U.table = (S, was) => `<section class="panel table"><h2>Table</h2><table><thead><tr><th></th><th class="l">Club</th><th>Played</th><th>Won</th><th>Points</th></tr></thead><tbody>` +
    L.table(S).map((c, n) => {
      const d = was ? was.indexOf(c.i) - n : 0;
      return `<tr class="${c.you ? 'you' : ''}"><td>${n + 1}</td><td class="l"><b>${U.esc(c.name)}</b>${L.belt(S).i === c.i ? `<span class="mini" title="Has the belt">${U.belt(L.belt(S).rubies)}</span>` : ''}${d ? `<i class="mv ${d > 0 ? 'up' : 'down'}" aria-label="${d > 0 ? 'up' : 'down'} ${Math.abs(d)}"></i>` : ''}${U.form(c)}</td><td>${c.w + c.d + c.l}</td><td>${c.w}</td><td><b>${c.pts}</b></td></tr>`;
    }).join('') + '</tbody></table></section>';

  /* Who has the belt now. */
  U.holder = (S) => { const b = L.belt(S), you = !b.i;
    return `<section class="panel holder">${U.belt(b.rubies)}<p><b>${you ? 'You are the champion' : U.esc(L.CLUBS[b.i].name) + (/ & |Jongens/.test(L.CLUBS[b.i].name) ? ' have' : ' has') + ' the belt'}</b><small>${U.rubies(b.rubies)}. ${you ? 'Win this season too for an extra one.' : 'Win the season to take it.'}</small></p></section>`; };

  /* The Mosjes with the most Knock Outs of all clubs. */
  U.top = (S, n) => S.clubs.flatMap((c, i) => Object.entries(c.career).map(([id, k]) => ({ id, i, k }))).sort((a, b) => b.k.ko - a.k.ko || b.k.dmg - a.k.dmg).slice(0, n);
  U.scorers = (S) => `<section class="panel scorers"><h2>Most Knock Outs</h2><ol>` + U.top(S, 5).map((x) =>
    `<li class="${x.i ? '' : 'you'}">${U.face(x.id, x.i, 'sm')}<span><b>${U.esc(U.full(L.def(x.id)))}</b><small>${U.esc(L.CLUBS[x.i].name)}</small></span><strong>${x.k.ko}</strong></li>`).join('') + '</ol></section>';

  U.zoom = (S, id, i) => {
    const d = L.def(id), k = S.clubs[i].career[id] || { m: 0, ko: 0, dmg: 0, hero: 0 }, b = U.bonus(S.clubs[i].boost, id);
    return `<div class="zoom">${U.art(id)}<div><h2>${U.esc(U.full(d))}</h2><p>${U.esc(L.CLUBS[i].name)} · ${d.type}${b ? ` · <b class="plus">${b} this season</b>` : ''}</p>
      <dl><div><dt>Matches</dt><dd>${k.m}</dd></div><div><dt>Knock Outs</dt><dd>${k.ko}</dd></div><div><dt>Damage</dt><dd>${k.dmg}</dd></div><div><dt>Best of his team</dt><dd>${k.hero}×</dd></div></dl>
      <button class="btn" data-do="close">Close</button></div></div>`;
  };
})(window);
