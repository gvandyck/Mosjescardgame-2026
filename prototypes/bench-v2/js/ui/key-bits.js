/* Bench v2: lifts the bits that matter out of a rule line ("Attacks do +30", "Takes 20 less damage"), like the card names in the
   battle caption (Gandalf, 24 Dec: "i love this cards design with the highlighting important bits").
   UI.keyBits(plain text) → safe html with <b class="key">. Colour: --key (css/mosje-detail.css). */
(function (UI) {
  'use strict';
  const KEY = /(\+\d+(?: HP)?|\b\d+ (?:less damage|damage|HP|tools?)\b|\bhalf damage\b|\bHeals \d+|\bcosts? \d+|Can[’']t (?:attack|retreat|use)|\bNo (?:damage|Weakness)\b|\bfor free\b|\btwice\b)/;

  UI.keyBits = function (text) {
    return String(text).split(KEY).map((part, i) => (i % 2 ? '<b class="key">' + UI.esc(part) + '</b>' : UI.esc(part))).join('');
  };
})(window.UI);
