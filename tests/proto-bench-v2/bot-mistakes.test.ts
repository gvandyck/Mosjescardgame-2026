// Bench v2 bot (Gandalf, 24 Dec 2026: "fix the bot's obvious mistakes first"): one test per mistake.
// How much better the bot got: prototypes/bench-v2/tools/bot-lab/compare.cjs.
import { describe, it, expect } from 'vitest';
import { E, B, mos, board } from './sets-load.mjs';

/* The bot plays out player 0's turn; returns the actions it took, with the card id. */
function turn(s: any) {
  const did: any[] = [];
  for (let i = 0; i < 40 && s.current === 0 && s.phase === 'main'; i++) {
    const p = E.actor(s), a = B.next(s, p) || { type: 'endTurn' };
    const c = a.uid && s.players[p].hand.find((x: any) => x.uid === a.uid);
    if (p === 0) did.push({ ...a, id: c && c.id, name: a.type === 'attack' ? E.def(s.players[0].active).attacks[a.index].name : undefined });
    s = E.apply(s, a);
  }
  return { s, did, types: did.map((a) => a.type), played: did.map((a) => a.id).filter(Boolean) };
}
const target = () => ({ active: mos('jeffrey-strongman'), bench: [mos('coert-tech-savant')] });

describe('The bot finishes its turn before it attacks', () => {
  it('puts Mosjes on de Bank and attaches Energy before a Knock Out attack', () => {
    const t = turn(board({ active: mos('jeffrey-strongman', ['P']), hand: ['alyssa-bulldozer', 'energy-physical'] },
      { active: mos('jeffrey-strongman', [], 110), bench: [mos('coert-tech-savant')] }));
    expect(t.types).toEqual(expect.arrayContaining(['bench', 'attach']));
    expect(t.types[t.types.length - 1]).toBe('attack');
  });
  it('but attacks at once when that wins the game', () => {
    const s = board({ active: mos('jeffrey-strongman', ['P']), hand: ['alyssa-bulldozer', 'energy-physical'] }, { active: mos('jeffrey-strongman', [], 110) });
    expect(B.next(s, 0).type).toBe('attack');
  });
  it('uses Harde Didde on de Bank when its attack already Knocks Out the Active', () => {
    const t = turn(board({ active: mos('jeffrey-strongman', ['P', 'P']), hand: ['harde-didde'] },
      { active: mos('jeffrey-strongman', [], 110), bench: [mos('coert-tech-savant', [], 90), mos('youri-speedrunner')] }));
    expect(t.s.players[0].ko).toHaveLength(2);
  });
});

describe('The bot does not waste cards', () => {
  it('keeps a healing Energy when nothing is hurt and it is not needed for an attack', () => {
    const t = turn(board({ active: mos('alyssa-bulldozer', ['P', 'P']), hand: ['ronald-kip'] }, target()));
    expect(t.played).not.toContain('ronald-kip');
  });
  it('keeps Dikke Jonko and Protein Shake until there is something to heal', () => {
    const t = turn(board({ active: mos('gandoe-destroyer', ['P', 'P', 'P']), bench: [mos('alyssa-bulldozer', ['P', 'P', 'P'], 10)], hand: ['dikke-jonko', 'protein-shake'] }, target()));
    expect(t.played).toEqual([]);
    const hurt = turn(board({ active: mos('gandoe-destroyer', ['P', 'P', 'P'], 80), hand: ['protein-shake'] }, target()));
    expect(hurt.played).toContain('protein-shake');
  });
  it('keeps the Place that helps its own attack', () => {
    const s = board({ active: mos('jeffrey-strongman', ['P'], 20), hand: ['perron'] }, { active: mos('coert-tech-savant') }, { place: { uid: 'g', id: 'gym', owner: 0 } });
    expect(turn(s).played).not.toContain('perron');
  });
  it('does not put Jeffrey’s Plates on a Jeffrey that is ready to attack', () => {
    const t = turn(board({ active: mos('jeffrey-strongman', ['P', 'P', 'P', 'P']), hand: ['jeffreys-plates'] }, target()));
    expect(t.types[t.types.length - 1]).toBe('attack');
  });
  it('pays with Energy nobody needs', () => {
    const s = board({ active: mos('jeffrey-strongman', ['P', 'P', 'P', 'P']), bench: [mos('alyssa-bulldozer', ['P', 'P'])] }, target());
    expect(s.players[0].active.energy.map((e: any) => e.uid)).toContain(B.pickPayment(s, 0, 1, 'all')[0]);   // Deadlift needs 3 of the 4
  });
});

/* 24 Dec 2026: 12 cards did worse than a blank card in the bot's hands, all of them cards that cost Energy (tools/bot-lab/styles.cjs). */
describe('The bot only pays Energy its Mosjes need for a card that Knocks Out', () => {
  /* Alyssa needs both Energy for Charge!, Gandoe is one short of Lichten Uit: no Energy to spare. */
  const mine = (hand: string[], more: string[] = []) => ({ active: mos('alyssa-bulldozer', ['P', 'P', ...more]), bench: [mos('gandoe-destroyer', ['P', 'P'])], hand });
  const energy = (t: any) => E.energyCount(t.s.players[0]);

  it('keeps the Energy instead of paying for a tool, Kleine Taks or Jantje Jantje...', () => {
    ['koksmes', 'kleine-taks', 'jantje-jantje'].forEach((id) => {
      const s = board(mine([id]), target());
      s.players[1].hand = [{ uid: 'h1', id: 'jensen' }, { uid: 'h2', id: 'gym' }];
      const t = turn(s);
      expect(t.played, id).toEqual([]);
      expect(energy(t), id).toBe(4);
    });
  });
  it('pays with Energy nobody needs', () => {
    const t = turn(board(mine(['koksmes'], ['P']), target()));
    expect(t.played).toEqual(['koksmes']);
    expect(t.s.players[0].active.energy).toHaveLength(2);
  });
  it('pays when the card Knocks Out: Kleine Taks on de Bank, or a tool that makes the attack enough', () => {
    const taks = turn(board(mine(['kleine-taks']), { active: mos('jeffrey-strongman'), bench: [mos('coert-tech-savant', [], 50)] }));
    expect(taks.played).toEqual(['kleine-taks']);
    expect(taks.s.players[0].ko).toHaveLength(1);
    const mes = turn(board(mine(['koksmes']), { active: mos('jeffrey-strongman', [], 60), bench: [mos('coert-tech-savant')] }));   // Charge! 40 + Koksmes 20 = the 60 HP left
    expect(mes.played).toEqual(['koksmes']);
    expect(mes.s.players[0].ko).toHaveLength(1);
  });
});

describe('The bot picks the right attack', () => {
  it('takes the attack that keeps its Energy when both Knock Out', () => {
    const t = turn(board({ active: mos('gandoe-destroyer', ['P', 'P', 'P']) }, { active: mos('jeffrey-strongman', [], 110), bench: [mos('coert-tech-savant')] }));
    expect(t.did.pop().name).toBe('Prikje');
  });
  it('does not Knock Out its own Alyssa with Charge!', () => {
    const s = board({ active: mos('alyssa-bulldozer', ['P', 'P'], 90), bench: [mos('jeffrey-strongman')] }, target());
    s.players[0].active.cantRetreatOn = s.turn;
    const t = turn(s);
    expect(t.s.players[1].ko).toHaveLength(0);
  });
});

describe('The bot uses de Bank', () => {
  it('swaps an Active that can’t attack for one that can', () => {
    const t = turn(board({ active: mos('gandoe-cloude-wizard', ['P']), bench: [mos('alyssa-bulldozer', ['P', 'P'])] }, target()));
    expect(t.types).toContain('retreat');
    expect(t.s.players[1].active.damage).toBeGreaterThan(0);
  });
  it('moves up the Mosje that can attack, not the one with the most HP', () => {
    const s = board({ bench: [mos('jeffrey-strongman'), mos('alyssa-bulldozer', ['P', 'P'])] }, target());
    s.queue = [{ type: 'promote', player: 0 }];
    expect(B.next(s, 0).uid).toBe(s.players[0].bench[1].uid);
  });
});

it('the bot never looks at hidden cards: its move is the same whatever the other hand and the deck order are', () => {
  for (let g = 0; g < 40; g++) {
    let s = E.newGame({ seed: 'hidden' + g, decks: g % 2 ? ['sterke-jongens', 'gamekamer'] : ['gamekamer', 'gamekamer'], turnLimit: 40 });
    for (let i = 0; i < 400 && s.phase !== 'over'; i++) {
      const p = E.actor(s), a = B.next(s, p) || { type: 'endTurn' };
      if (!s.queue.length) {
        const h = E.clone(s);
        h.players[1 - p].hand = h.players[1 - p].hand.map((_: any, k: number) => ({ uid: 'x' + k, id: 'energy-digital' }));
        h.players.forEach((pl: any) => pl.deck.reverse());
        expect(B.next(h, p) || { type: 'endTurn' }).toEqual(a);
      }
      s = E.apply(s, a);
    }
  }
});
