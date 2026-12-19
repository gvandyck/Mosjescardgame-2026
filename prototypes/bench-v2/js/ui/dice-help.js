/* Bench v2: what a roll of dice is for, for the reroll pop-up (Gandalf, 19 Dec 2026: "now i have to remember or guess").
   UI.diceHelp(s) → { name, text, rows: [{ from, to, what, now }] | null, now: 'Now: …', perDie: [hint | ''] }.
   Attacks use the real damage maths (E.calcAttack with a number of hits); cards read their own "1–2: …" / "4+: …" rows. */
(function (UI, E) {
  'use strict';

  /* "1–2: put 10 damage on it." / "4+: +20, and …" → rows. */
  function rowsOf(text) {
    const rows = [], re = /(\d)(?:–(\d)|(\+))?: ([^.]+)\./g;
    let m;
    while ((m = re.exec(text || ''))) rows.push({ from: +m[1], to: m[2] ? +m[2] : m[3] ? 6 : +m[1], what: m[4] });
    return rows;
  }
  const plural = (n) => n + (n === 1 ? ' hit' : ' hits');

  function source(s, f) {
    if (f.kind === 'attack') {
      const pl = s.players[s.current], att = pl.active, atk = att && E.def(att).attacks[f.index];
      return atk ? { name: atk.name, text: atk.text || '', att, def: s.players[E.other(s.current)].active, atk, dice: E.diceOf(att, atk) } : null;
    }
    return f.card ? { name: E.nm(f.card), text: E.def(f.card).text || '' } : null;
  }

  /* An attack whose damage depends on the hits: the damage for n hits. */
  function damageFor(s, f, src, n) {
    if (!src.def || !src.dice || !(src.dice.per || src.dice.bonus || src.dice.atLeast)) return null;
    const c = E.calcAttack(s, src.att, src.def, f.index, { hits: n, minus: f.minus });
    return c.noDamage ? null : c.total + ' damage';
  }

  UI.diceHelp = function (s) {
    const f = s.flow, src = f && source(s, f);
    if (!src) return null;
    const hits = E.hits(f), one = f.dice.length === 1, hit = (d) => E.isHit(f, d);
    const out = { name: src.name, text: src.text, rows: null, now: '', perDie: f.dice.map(() => '') };
    const dmg = damageFor(s, f, src, hits);
    if (dmg !== null) {
      out.now = 'Now: ' + plural(hits) + ' → ' + dmg;
      out.perDie = f.dice.map((d, i) => {
        if (f.combo) return i === f.dice.length - 1 ? 'a ' + E.needRaw(f) + '+ adds one and the combo goes on' : '';
        const other = damageFor(s, f, src, hit(d) ? hits - 1 : hits + 1);
        if (hit(d)) return other === dmg ? 'safe: a miss here changes nothing' : 'rerolling could lose it (' + other + ')';
        return other === dmg ? 'a hit changes nothing' : 'a hit makes it ' + other;
      });
      return out;
    }
    /* A card or attack with result rows: show them, mark the one the die shows now. */
    const rows = rowsOf(src.text);
    const d = f.dice[0] + (f.plus || 0);
    if (one && rows.length) {
      const cur = rows.find((r) => d >= r.from && d <= r.to);
      if (rows.length > 1) {
        out.rows = rows.map((r) => Object.assign({ now: r === cur }, r));
        out.now = 'Now: ' + f.dice[0] + ' → ' + (cur ? cur.what : 'nothing');
        out.perDie = ['a new roll can land on any row'];
      } else {
        out.now = 'Now: ' + (cur ? 'a hit → ' + cur.what : 'no hit → nothing');
        out.perDie = [cur ? 'rerolling could lose it' : 'a ' + E.needRaw(f) + '+ gives: ' + rows[0].what];
      }
      return out;
    }
    out.now = 'Now: ' + plural(hits) + ' (a hit is ' + E.needRaw(f) + '+)';
    out.perDie = f.dice.map((x) => (hit(x) ? 'rerolling could lose this hit' : 'could become a hit'));
    return out;
  };
})(window.UI, window.MosjesEngine);
