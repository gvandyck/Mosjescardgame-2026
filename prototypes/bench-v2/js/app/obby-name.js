/* Bench v2: is this name (nearly) "Obby" / "Obby House"? The ObbyHouse autograph belongs to Daggoe's Traded Slab alone, so
   nobody can write it on their own slab with their own name (Gandalf, 9 Dec 2026). MosjesObbyName.is(name) → true | false.
   It sees through case, spaces, dots and dashes, accents, look-alike letters (0 for o, Cyrillic o, ...), full-width letters and
   stretched letters (Obbbby). It does not block Bobby, Robby or Toby: only a name that starts with Obby, has Obby as a word,
   or says Obby House / van Obby / the Obby. */
(function (global) {
  'use strict';
  const LOOK = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', '$': 's', '!': 'i', '|': 'i',
    'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'і': 'i', 'ѕ': 's', 'ј': 'j', 'ь': 'b', 'в': 'b',
    'α': 'a', 'ε': 'e', 'ο': 'o', 'β': 'b', 'ι': 'i', 'υ': 'u', 'ν': 'v' };
  const plain = (w) => w.replace(/./gu, (c) => LOOK[c] || c).replace(/[^a-z]/g, '').replace(/(.)\1{2,}/g, '$1$1');

  function is(name) {
    const raw = String(name || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const words = raw.split(/\s+/).map(plain).filter(Boolean), all = words.join('');
    return /^obby/.test(all) || /obby(house|hous|huis)/.test(all) || /(van|von|the|de|het|mr)obby/.test(all) || words.some((w) => /^obby/.test(w));
  }
  global.MosjesObbyName = { is };
})(typeof window !== 'undefined' ? window : globalThis);
