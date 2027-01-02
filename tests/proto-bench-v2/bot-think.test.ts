// Bench v2 bot that thinks ahead (Gandalf, 1 Jan 2027: "the Ai bot needs to be smart enough to actually be able to play combos/chains and
// think ahead, so we need to make a chain list, combos guide for the bots"). B.think = bot-think.js, the guide = bot-combos.js.
import { describe, it, expect } from 'vitest';
import { E, B, mos, board } from './sets-load.mjs';

/* Player 0's turn by one bot: the board after it, and the cards it played in order. */
function turn(s: any, bot: (s: any, p: number) => any) {
  const played: string[] = [], types: string[] = [];
  for (let i = 0; i < 40 && s.current === 0 && s.phase === 'main'; i++) {
    const p = E.actor(s), a = bot(s, p) || { type: 'endTurn' };
    const c = a.uid && s.players[p].hand.find((x: any) => x.uid === a.uid);
    if (p === 0) { types.push(a.type); if (c) played.push(c.id); }
    s = E.apply(s, a);
  }
  return { s, played, types };
}
const strong = (damage = 0, tools: string[] = []) => mos('jeffrey-strongman', ['P', 'P'], damage, tools);

/* The same board for both bots. The quick bot misses each of these. */
const BOARDS: Record<string, { s: () => any; good: (t: any) => boolean }> = {
  'attack twice: boost before the first hit': {
    s: () => board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']), hand: ['rebouleh', 'te-hard-gaan'] }, { active: strong(0, ['dumbbells', 'bowie-stormey']), bench: [mos('coert-tech-savant')] }),
    good: (t) => t.s.players[0].ko.length === 1   // (60 + 40 - 20) x 2 = 160 for 140 HP; boosting after the first hit gives 120
  },
  'Jisca’s Crescendo: every free Piecie in the turn she Knocks Out': {
    s: () => board({ active: mos('jisca-maestro', ['C', 'C', 'C']), bench: [mos('dj-8020', ['C'])], hand: ['shhh-popo', 'afblijven', 'hawaiishirt', 'laat-me-chillen'] }, { active: mos('ronald-dr-phill-osoof', ['C', 'C'], 10), bench: [mos('tuk-healing-spirit')] }),
    good: (t) => t.s.players[0].ko.length === 1   // 50 + 4 x 20 = 130
  },
  'spread and finish: Kleine Taks, then Harde Didde': {
    s: () => { const s = board({ active: mos('fps-west', ['D', 'D']), bench: [mos('cless-grinder', ['D'])], hand: ['harde-didde', 'kleine-taks'] }, { active: strong(0, ['dumbbells']), bench: [mos('alyssa-bulldozer', [], 40)] }); s.players[0].ko = [{ uid: 'k1', id: 'gym' }, { uid: 'k2', id: 'gym' }]; return s; },
    good: (t) => t.s.winner === 0   // Alyssa 80 - 60 = 20 left: the third Knock Out
  },
  'looks ahead: gets a Mosje out of the Knock Out that loses the game': {
    s: () => { const s = board({ active: mos('alyssa-bulldozer', ['P', 'P', 'P'], 60), bench: [mos('ronald-dr-phill-osoof')], hand: [] }, { active: strong(), bench: [mos('alyssa-bulldozer', ['P', 'P'])] }); s.players[1].ko = [{ uid: 'k1', id: 'gym' }, { uid: 'k2', id: 'gym' }]; s.players[1].active.energy.push({ uid: 'e9', id: 'energy-physical' }); return s; },
    good: (t) => t.s.players[0].active.id === 'ronald-dr-phill-osoof'
  }
};

describe('The bot that thinks ahead plays the combos the quick bot misses', () => {
  Object.entries(BOARDS).forEach(([name, b]) => it(name, () => {
    expect(b.good(turn(b.s(), B.next)), 'the quick bot').toBe(false);
    const t = turn(b.s(), B.think);
    expect(b.good(t), JSON.stringify([t.played, t.types])).toBe(true);
  }));
});

describe('The combo guide', () => {
  const step = (text: string) => { const [kind, rest] = text.replace(/\?$/, '').split(':'); return { kind, ids: rest ? rest.split('|') : [] }; };
  const abilities = Object.values(E.MOSJE_ABILITY).map((a: any) => a.key), attacks = Object.values(E.defs).flatMap((d: any) => (d.attacks || []).map((a: any) => a.name));
  it('names only cards, abilities and attacks that exist', () => {
    const wrong: string[] = [];
    B.COMBOS.forEach((c: any) => {
      c.cards.forEach((id: string) => { if (!E.defs[id]) wrong.push(c.id + ': ' + id); });
      c.lines.flat().map(step).forEach((st: any) => st.ids.forEach((id: string) => {
        const ok = st.kind === 'ability' ? abilities.includes(id) : st.kind === 'attack' ? attacks.includes(id) : id === 'any' || !!E.defs[id];
        if (!ok) wrong.push(c.id + ': ' + st.kind + ' ' + id);
      }));
    });
    expect(wrong).toEqual([]);
  });
  it('offers a combo only when its cards are there', () => {
    const with_ = (hand: string[]) => B.lines(board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']), hand }, { active: strong() }), 0).map((l: any) => l.combo);
    expect(with_(['rebouleh', 'te-hard-gaan'])).toContain('attack-twice');
    expect(with_(['te-hard-gaan'])).not.toContain('attack-twice');
  });
});

describe('Thinking ahead is fair and safe', () => {
  it('the move is the same whatever the other hand, their deck and the deck order are', () => {
    for (let g = 0; g < 6; g++) {
      let s = E.newGame({ seed: 'think' + g, decks: ['gamekamer', 'sterke-jongens'], turnLimit: 40 });
      for (let i = 0; i < 12 && s.phase !== 'over'; i++) {
        const p = E.actor(s), a = B.think(s, p);
        if (!s.queue.length) {
          const h = E.clone(s);
          h.players[1 - p].hand = h.players[1 - p].hand.map((_: any, k: number) => ({ uid: 'x' + k, id: 'energy-digital' }));
          h.players[1 - p].deck = h.players[1 - p].deck.map((_: any, k: number) => ({ uid: 'y' + k, id: 'gym' }));
          h.players[p].deck.reverse(); h.rng = 5;
          expect(B.think(h, p)).toEqual(a);
        }
        s = E.apply(s, a);
      }
    }
  }, 60000);
  it('plays whole fights with legal moves only, and leaves the board it thinks about alone', () => {
    const errors: string[] = []; B.onThinkError = (e: Error) => errors.push(e.message);
    for (let g = 0; g < 3; g++) {
      let s = E.newGame({ seed: 'whole' + g, decks: ['random', 'random'], turnLimit: 30 });
      for (let i = 0; i < 3000 && s.phase !== 'over'; i++) {
        const before = JSON.stringify(s), a = B.think(s, E.actor(s));
        expect(JSON.stringify(s)).toBe(before);
        s = E.apply(s, a);
      }
      expect(s.phase).toBe('over');
    }
    delete B.onThinkError;
    expect(errors).toEqual([]);
  }, 60000);
  it('can stop early: in small bites it ends with the same move, and with no time it plays the quick bot’s', () => {
    const s = BOARDS['attack twice: boost before the first hit'].s(), t = B.thinker(s, 0);
    while (!t.more(1)) { /* one bite at a time */ }
    expect(t.move()).toEqual(B.think(s, 0));
    expect(B.thinker(s, 0).move()).toEqual(B.next(s, 0));
  });
});
