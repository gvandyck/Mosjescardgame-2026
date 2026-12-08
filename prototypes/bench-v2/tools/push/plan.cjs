// Which phone messages one run sends. Pure: the sender (send.cjs) reads and writes, this decides.
// - A copy is told about once: state.seen remembers what was already for sale.
// - Slabs: only things put up since the last run are read, so all of them are new unless seen.
// - Loose copies have no date: a card is first only noted (state.cards), news from the next run on.
// - One message per card per run, at most CAP messages per player per day.
// - The Weekend Trader's prize and a Trade offer are one copy each, so each is told about once, not every run.
'use strict';
const CAP = 12;
const KEEP = 24 * 3600000;   // a slab that left the shelf is remembered this long (a taken-back buy returns it)
const TITLES = { trader: ' is at Daggoe Van Obby', offer: ' is in your Trade offers', market: ' is for sale' };

function describe(items, finishName) {
  const names = Array.from(new Set(items.map((x) => (x.kind === 'loose' ? 'Loose ' + finishName(x.finish) : 'Slab ' + x.grade + ' ' + finishName(x.finish)))));
  return names.slice(0, 3).join(', ') + (names.length > 3 ? ' +' + (names.length - 3) : '');
}

/* in: { items (Match.items), state | null, players: [{ uid, doc }], watched: [card ids whose loose copies were read],
         now (ms), day ('2026-12-07'), match, cardName(id), finishName(f) }
   out: { messages: [{ uid, cardId, title, body }], state } */
function plan(o) {
  const was = o.state && o.state.seen, seen = {}, known = new Set((o.state && o.state.cards) || []);
  const fresh = was ? o.items.filter((x) => !was[x.key] && (x.kind !== 'loose' || known.has(x.cardId))) : [];
  Object.keys(was || {}).forEach((k) => { if (k[0] !== 'c' && o.now - was[k] < KEEP) seen[k] = was[k]; });
  o.items.forEach((x) => { seen[x.key] = o.now; });
  const sent = {}, messages = [];
  o.players.forEach((p) => {
    const old = o.state && o.state.sent && o.state.sent[p.uid];
    let n = old && old.day === o.day ? old.n : 0;
    const found = o.match.forPlayer(p.doc, fresh, p.uid);
    Object.keys(found).forEach((cardId) => {
      if (n >= CAP) return;
      n += 1;
      messages.push({ uid: p.uid, cardId, title: o.cardName(cardId) + TITLES[o.match.place(found[cardId])], body: describe(found[cardId], o.finishName) });
    });
    if (n) sent[p.uid] = { day: o.day, n };
  });
  return { messages, state: { seen, cards: o.watched, sent } };
}

module.exports = { plan, CAP };
