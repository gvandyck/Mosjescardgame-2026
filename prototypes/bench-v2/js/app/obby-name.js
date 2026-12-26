/* Bench v2: is this name (nearly) "Obby" / "Obby House"? The ObbyHouse autograph belongs to Daggoe's Traded Slab alone, so
   nobody can write it on their own slab with their own name (Gandalf, 9 Dec 2026). MosjesObbyName.is(name) → true | false.
   It sees through case, spaces, dots and dashes, accents, look-alike letters (0 for o, Cyrillic o, ...), full-width letters and
   stretched letters (Obbbby). It does not block Bobby, Robby or Toby: only a name that starts with Obby, has Obby as a word,
   or says Obby House / van Obby / the Obby. A word may be cut up (Big Ob by), glued with a dash (Big-Obby) or a capital (BigObby). */
(function (global) {
  'use strict';
  const LOOK = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', '$': 's', '!': 'i', '|': 'i',
    'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'і': 'i', 'ѕ': 's', 'ј': 'j', 'ь': 'b', 'в': 'b',
    'α': 'a', 'ε': 'e', 'ο': 'o', 'β': 'b', 'ι': 'i', 'υ': 'u', 'ν': 'v' };
  const plain = (w, look) => w.replace(/./gu, (c) => look[c] || c).replace(/[^a-z]/g, '').replace(/(.)\1{2,}/g, '$1$1');

  function says(raw, look) {
    const words = raw.split(/[\s_.\-]+/).map((w) => plain(w, look)).filter(Boolean), all = words.join('');
    return /obby(house|hous|huis)/.test(all) || /(van|von|the|de|het|mr)obby/.test(all) || words.some((w, i) => /^obby/.test(words.slice(i).join('')));
  }
  /* Once with look-alikes read as letters (0bby), once with signs and numbers left out (!Obby!). */
  function is(name) {
    const raw = String(name || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
    return says(raw, LOOK) || says(raw, {});
  }
  global.MosjesObbyName = { is };
})(typeof window !== 'undefined' ? window : globalThis);
