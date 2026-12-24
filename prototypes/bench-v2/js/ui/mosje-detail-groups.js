/* Bench v2 Mosje detail: "What's active" lines, grouped (design: artifact a9931ce4, project/Normal-1920.dc.html).
   facts: [{ g, left, right }] from whatsActive in sheets.js. tone: 'you' (your Mosje) or 'them' (theirs). */
(function (UI) {
  'use strict';
  const esc = UI.esc, ORDER = ['Attacking', 'Moving', 'Taking damage', 'Other'];

  function line(f, tone) {
    return '<div class="md-line"><p>' + UI.keyBits(f.left) + '</p>' +
      (f.right ? '<b class="src ' + tone + '">' + esc(f.right) + '</b>' : '') + '</div>';
  }

  UI.factGroups = function (facts, tone) {
    return ORDER.map((title) => ({
      title,
      items: facts.filter((f) => f.g === title).map((f) => line(f, tone))
    })).filter((g) => g.items.length);
  };
})(window.UI);
