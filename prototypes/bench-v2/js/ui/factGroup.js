/* Bench v2 Mosje detail: the group a "What's active" line sits under. Attacking, Moving, Taking damage, or Other. */
(function (UI) {
  'use strict';

  UI.factGroup = function (text) {
    const t = String(text);
    if (/^(Attacks do|Can.t attack|May attack)/i.test(t)) return 'Attacking';
    if (/retreat/i.test(t)) return 'Moving';
    if (/damage/i.test(t)) return 'Taking damage';
    return 'Other';
  };
})(window.UI);
