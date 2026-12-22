/* Bench v2 Mosje detail: the inner layout of the battle inspect pop-up (design: artifact a9931ce4, project/Main.dc.html).
   Generic: o = { m, attached, now, groups, count, btns, why }. sheets.js puts it in a .panel.md sheet.
   Buttons carry the same data-do hooks as before (readCard, close, attack, retreat, ability). */
(function (UI, E) {
  'use strict';
  const esc = UI.esc;

  function attachedLabel(m) {
    const parts = [];
    const en = m.energy.length, tl = m.tools.length, sb = (m.subs || []).length;
    if (en) parts.push(en + ' Energy');
    if (tl) parts.push(tl + ' Tool' + (tl > 1 ? 's' : ''));
    if (sb) parts.push(sb + ' Substance' + (sb > 1 ? 's' : ''));
    return parts.join(' · ');
  }

  function attachedRow(o) {
    const picks = o.attached.map((c) =>
      '<button class="pickbtn md-pick" data-do="readCard" data-id="' + c.id + '" aria-label="Read ' + esc(E.nm(c)) + '">' +
      UI.card(c) + '<span>' + esc(E.nm(c)) + '</span></button>').join('');
    return '<section class="md-att"><h2 class="md-lab">Attached to ' + esc(E.nm(o.m)) + ' · tap to read<span>' + esc(attachedLabel(o.m)) + '</span></h2>' +
      '<div class="md-row"><div class="md-track">' + picks + '</div></div></section>';
  }

  function groupsHtml(o) {
    if (!o.groups.length) return '<p class="md-none">Nothing changes this Mosje right now.</p>';
    return '<div class="md-cols">' + o.groups.map((g) =>
      '<section class="md-grp"><h3>' + esc(g.title) + '</h3>' + g.items.join('') + '</section>').join('') + '</div>';
  }

  UI.mosjeDetail = function (o) {
    const left = '<div class="md-left"><div class="cardwrap">' + UI.holoCard(o.m) + '</div>' + o.now + '</div>';
    const right = '<div class="md-right">' + (o.attached.length ? attachedRow(o) : '') +
      '<section class="md-act"><h2 class="md-lab">What’s active<span>' + o.count + ' effects</span></h2>' +
      '<div class="md-list">' + groupsHtml(o) + '</div></section></div>';
    const why = o.why ? '<p class="md-why why"><b>Why not</b><span>' + esc(o.why) + '</span></p>' : '';
    return '<div class="md-main">' + left + right + '</div>' +
      '<footer class="md-foot">' + why + '<div class="md-btns">' + o.btns +
      '<button class="btn ghost" data-do="close">Close</button></div></footer>';
  };
})(window.UI, window.MosjesEngine);
