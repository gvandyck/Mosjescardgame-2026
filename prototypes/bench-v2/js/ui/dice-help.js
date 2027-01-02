/* Bench v2: what a roll of dice is for, for the reroll pop-up (Gandalf, 19 Dec 2026: "now i have to remember or guess").
   UI.diceHelp(s) → { name, text, rows: [{ from, to, what, now }] | null, why: '1 hit', what: '10 damage', perDie: [hint | ''] }.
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
  /* Tuk, Kan het?!, Larry...: a card that does something for every number never rolls a "Miss" (Gandalf, 2 Jan 2027: "its a hit
     either way"). UI.diceSays(roll, i) → { word: 'Heals 10', bad, rule: '4+: heals 30' }, or null for dice that hit or miss.
     Read from the card's own "1–3: … 4+: …" text, so a changed number changes here too. bad = it hurts your own Mosje. */
  const SAYS = [[/^remove (\d+) damage/, 'Heals '], [/attacks do (\+\d+)/, ''], [/^put (\d+) damage/, '', ' damage']];
  function wordOf(what) {
    for (const [re, a, b] of SAYS) { const m = re.exec(what); if (m) return a + m[1] + (b || ''); }
    return '';
  }
  UI.diceSays = function (r, i) {
    const d = r.card && E.def(r.card), rows = d ? rowsOf(d.text || d.ability) : [];
    const at = (v) => rows.find((x) => v >= x.from && v <= x.to);
    if (![1, 2, 3, 4, 5, 6].every((v) => at(v) && wordOf(at(v).what))) return null;
    const now = at(E.dieAs(r.shady, r.dice[i])), good = wordOf(at(r.need).what);
    return { word: wordOf(now.what), bad: /^put /.test(now.what), rule: r.need + '+: ' + good[0].toLowerCase() + good.slice(1) };
  };
  const plural = (n) => n + (n === 1 ? ' hit' : ' hits');

  function source(s, f) {
    if (f.kind === 'attack') {
      const pl = s.players[s.current], att = pl.active, atk = att && E.def(att).attacks[f.index];
      return atk ? { name: atk.name, text: atk.text || '', att, def: s.players[E.other(s.current)].active, atk, dice: E.diceOf(att, atk) } : null;
    }
    return f.card ? { name: E.nm(f.card), text: E.def(f.card).text || E.def(f.card).ability || '' } : null;
  }

  /* An attack whose damage depends on the hits: the damage for n hits. */
  function damageFor(s, f, src, n) {
    if (!src.def || !src.dice || !(src.dice.per || src.dice.atLeast)) return null;
    const c = E.calcAttack(s, src.att, src.def, f.index, { hits: n, minus: f.minus });
    return c.noDamage ? null : c.total + ' damage';
  }

  UI.diceHelp = function (s) {
    const f = s.flow, src = f && source(s, f);
    if (!src) return null;
    const hits = E.hits(f), one = f.dice.length === 1, hit = (i) => E.dieHits(f, i);
    const out = { name: src.name, text: src.text, rows: null, why: '', what: '', perDie: f.dice.map(() => '') };
    const dmg = damageFor(s, f, src, hits);
    if (dmg !== null) {
      out.why = plural(hits); out.what = dmg;
      out.perDie = f.dice.map((d, i) => {
        if (f.combo) return i === f.dice.length - 1 ? 'a ' + f.need + '+ adds one and the combo goes on' : '';
        const other = damageFor(s, f, src, hit(i) ? hits - 1 : hits + 1);
        if (hit(i)) return other === dmg ? 'it can’t get worse' : 'a miss drops it to ' + other;
        return other === dmg ? 'a hit changes nothing' : 'a hit makes it ' + other;
      });
      return out;
    }
    /* A card or attack with result rows: show them, mark the one the die shows now. */
    const rows = rowsOf(src.text);
    const d = (f.sixes ? 6 : E.dieAs(f.shady, f.dice[0]));
    if (one && rows.length) {
      const cur = rows.find((r) => d >= r.from && d <= r.to);
      if (rows.length > 1) {
        out.rows = rows.map((r) => Object.assign({ now: r === cur }, r));
        out.why = 'rolled ' + f.dice[0]; out.what = cur ? cur.what : 'nothing';
        out.perDie = ['any row can come up'];
      } else {
        out.why = cur ? 'a hit' : 'no hit'; out.what = cur ? cur.what : 'nothing';
        out.perDie = [cur ? 'a miss loses it' : 'a ' + f.need + '+ means ' + rows[0].what];
      }
      return out;
    }
    out.why = 'a hit is ' + f.need + '+'; out.what = plural(hits);
    out.perDie = f.dice.map((x, i) => (hit(i) ? 'a miss loses this hit' : 'it could become a hit'));
    return out;
  };
})(window.UI, window.MosjesEngine);
