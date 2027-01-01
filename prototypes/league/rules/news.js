/* League try-out: the morning paper. Every line comes from what really happened in the fights.
   news(S, night) → [{ big, text }]: the first one is about you, then the two best stories of the others. */
(function (G) {
  'use strict';
  const L = G.League;
  const nm = (i) => L.CLUBS[i].name, mos = (id) => L.def(id).name;
  const s = (i, one, many) => (L.CLUBS[i].you || / & |Jongens/.test(nm(i)) ? many : one);   // You win · Coert wins
  function story(S, g, before) {
    const f = g.f, pick = (words) => words[L.roll(S.seed + S.night + g.a, words.length)];
    if (f.winner === null) return { w: 1, text: `${nm(g.a)} and ${nm(g.b)} can’t be split: ${f.ko[0]}-${f.ko[1]} after 30 turns each.` };
    const ws = f.winner, w = ws ? g.b : g.a, l = ws ? g.a : g.b, h = mos(L.hero(f, ws)), score = f.ko[ws] + '-' + f.ko[1 - ws];
    const out = f.ko[ws] < 3 && /no Mosje left/.test(f.reason);
    const up = before.indexOf(w) - before.indexOf(l);
    if (f.low[ws] >= 2) return { w: 6, text: `What a comeback. ${nm(w)} ${s(w, 'was', 'were')} ${f.low[ws]} Knock Outs behind and still ${s(w, 'beats', 'beat')} ${nm(l)} ${score}.` };
    if (up >= 4 && S.night > 3) return { w: 5, text: `Nobody saw this coming: ${nm(w)} ${s(w, 'beats', 'beat')} ${nm(l)} ${score}.` };
    if (out) return { w: 2, text: `${nm(l)} ${s(l, 'runs', 'run')} out of Mosjes. ${nm(w)} ${s(w, 'wins', 'win')} with ${h} still standing.` };
    if (f.ko[ws] === 3 && !f.ko[1 - ws]) return { w: 4, text: `${h} takes ${nm(l)} apart. 3-0 to ${nm(w)}.` };
    if (f.ko[ws] - f.ko[1 - ws] === 1 && f.turns > 14) return { w: 3, text: `${nm(w)} ${s(w, 'needs', 'need')} ${f.turns} turns, but ${s(w, 'wins', 'win')} ${score} against ${nm(l)}.` };
    return { w: 2, text: pick([`${h} decides it: ${nm(w)} ${s(w, 'beats', 'beat')} ${nm(l)} ${score}.`, `${score} for ${nm(w)} against ${nm(l)}, with ${h} as the best Mosje.`]) };
  }
  function news(S, night) {
    const all = night.games.map((g) => Object.assign(story(S, g, night.before), { you: g.a === 0 }));
    all.forEach((x) => { x.text = x.text.replace(/([^.] )You\b/g, '$1you').replace(/([.:] )you\b/g, '$1You').replace(': You', ': you'); });
    const top = night.games.map((g) => g.f.top).sort((a, b) => b.n - a.n)[0];
    const rest = all.filter((x) => !x.you).sort((a, b) => b.w - a.w).slice(0, 2);
    return { lead: all.find((x) => x.you).text, rest: rest.map((x) => x.text).concat(`Hit of the evening: ${top.n} damage by ${mos(top.id)}.`) };
  }
  Object.assign(L, { news });
})(typeof window !== 'undefined' ? window : globalThis);
