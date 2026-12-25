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
  /* One Place at a time (24 Dec): Slecht Gezet is the only way to a better Place. */
  it('destroys its own Place only for a better one in its hand', () => {
    const own = (hand: string[]) => board({ active: mos('jeffrey-strongman', ['P']), hand }, { active: mos('coert-tech-savant') }, { place: { uid: 'z', id: 'arcade', owner: 0 } });
    expect(turn(own(['slecht-gezet'])).played).not.toContain('slecht-gezet');
    const t = turn(own(['slecht-gezet', 'gym']));
    expect(t.played).toEqual(['slecht-gezet', 'gym']);
    expect(t.s.place).toMatchObject({ id: 'gym', owner: 0 });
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

  it('keeps the Energy instead of paying for a tool, Kleine Taks or Jantje jantje jantje...', () => {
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

/* 24 Dec 2026, Gandalf: "figure out WHAT combos we can have in our decks, set the bot to target those combos". The first one:
   a boost (+damage for one turn) is kept for the turn it makes a Knock Out, and no more boosts go than that takes. */
describe('The bot keeps its boosts for a Knock Out', () => {
  const BOOSTS = ['te-hard-gaan', 'sleutelpuntje', 'a-mili', 'super-saiyan-mos'];   // +40, Sloepoe +60, Dobbeltje +60 on 3+, +60 for 1 Energy
  /* Jeffrey, The Strongman with 4 Energy: Deadlift 60, and 1 Energy to spare. Their Active is a Strongman too: 120 HP, 140 with Dumbbells. */
  const me = (hand: string[]) => ({ active: mos('jeffrey-strongman', ['P', 'P', 'P', 'P']), hand });
  const them = (damage = 0, tools: string[] = []) => ({ active: mos('jeffrey-strongman', [], damage, tools), bench: [mos('coert-tech-savant')] });

  it('keeps a boost that would not make the Knock Out', () => {
    BOOSTS.forEach((id) => {
      const t = turn(board(me([id]), them(0, ['dumbbells'])));   // 140 HP: Deadlift 60 + 60 is not enough
      expect(t.played, id).toEqual([]);
      expect(t.types[t.types.length - 1], id).toBe('attack');
    });
  });
  it('plays it in the turn it makes the Knock Out', () => {
    BOOSTS.forEach((id) => {
      const t = turn(board(me([id]), them(20)));   // 100 HP left: Deadlift 60 + 40 Knocks Out
      expect(t.played, id).toEqual([id]);
    });
    expect(turn(board(me(['te-hard-gaan']), them(20))).s.players[0].ko).toHaveLength(1);
  });
  it('stacks two boosts when it takes two, and plays one when one is enough', () => {
    const two = turn(board(me(['te-hard-gaan', 'sleutelpuntje']), them(0, ['dumbbells'])));   // 60 + 40 + 60 = 160 for 140 HP
    expect(two.played.sort()).toEqual(['sleutelpuntje', 'te-hard-gaan']);
    expect(two.s.players[0].ko).toHaveLength(1);
    const one = turn(board(me(['te-hard-gaan', 'sleutelpuntje']), them()));   // 60 + 60 = the 120 HP: Te Hard Gaan stays in hand
    expect(one.played).toEqual(['sleutelpuntje']);
    expect(one.s.players[0].ko).toHaveLength(1);
  });
  it('plays none when all of them together are not enough', () => {
    const t = turn(board({ active: mos('jeffrey-strongman', ['P']), hand: ['te-hard-gaan', 'sleutelpuntje'] }, them(0, ['dumbbells'])));   // Opdrukken 20 + 100 for 140 HP
    expect(t.played).toEqual([]);
  });
});

/* The second one: a lock. ¡Olé! stops their Active from attacking next turn, so it is worth the damage it saves. */
describe('The bot plays ¡Olé! as a lock and gets out of one', () => {
  const loaded = () => ({ active: mos('gandoe-destroyer', ['P', 'P', 'P']) });   // Lichten Uit: 90 next turn, and nobody to switch to
  it('brings Martin, Señor West up for ¡Olé! when their Active is about to hit hard', () => {
    const t = turn(board({ active: mos('ronald-dr-phill-osoof', ['C']), bench: [mos('martin-senor-west', ['P', 'P', 'P'])] }, loaded()));
    expect(t.types).toContain('retreat');
    expect(t.did[t.did.length - 1].name).toBe('¡Olé!');
  });
  it('leaves him on de Bank when there is nothing to stop', () => {
    const t = turn(board({ active: mos('ronald-dr-phill-osoof', ['C']), bench: [mos('martin-senor-west', ['P', 'P', 'P'])] }, { active: mos('gandoe-destroyer') }));
    expect(t.types).not.toContain('retreat');
  });
  it('swaps an Active that can’t attack this turn (¡Olé!, Tikker) for one that can', () => {
    ['oleOn', 'tiredOn'].forEach((why) => {
      const s = board({ active: mos('alyssa-bulldozer', ['P', 'P']), bench: [mos('jeffrey-strongman', ['P', 'P', 'P'])] }, target());
      s.players[0].active[why] = s.turn;
      const t = turn(s);
      expect(t.types, why).toContain('retreat');
      expect(t.types[t.types.length - 1], why).toBe('attack');
    });
  });
});

describe('The bot pays an Energy for a tool that earns it back', () => {
  const ids = (list: any[]) => list.map((c) => c.id);
  it('puts Boxing Gloves on Michelle, Iron Tuk with an Energy from de Bank: +60 on every attack', () => {
    const t = turn(board({ active: mos('michelle-iron-tuk', ['P', 'P']), bench: [mos('alyssa-bulldozer', ['P'])], hand: ['boxing-gloves'] }, target()));
    expect(ids(t.s.players[0].active.tools)).toEqual(['boxing-gloves']);
    expect(t.s.players[1].active.damage).toBe(110);   // Ironman 50 + 60, no Knock Out: the Gloves stay for the next hit
  });
  it('puts Jeffrey’s Plates on the Jeffrey on de Bank, who is not attacking this turn anyway, and leaves him his Energy', () => {
    const t = turn(board({ active: mos('alyssa-bulldozer', ['P', 'P']), bench: [mos('jeffrey-strongman', ['P', 'P']), mos('alyssa-bulldozer', ['P'])], hand: ['jeffreys-plates'] }, target()));
    expect(ids(t.s.players[0].bench[0].tools)).toEqual(['jeffreys-plates']);
    expect(t.s.players[0].bench[0].energy).toHaveLength(2);   // the other Alyssa pays
    expect(t.types[t.types.length - 1]).toBe('attack');
  });
  it('keeps a small tool when the Energy does more on its Mosje', () => {
    const t = turn(board({ active: mos('gandoe-destroyer', ['P', 'P', 'P']), bench: [mos('alyssa-bulldozer', ['P', 'P'])], hand: ['dumbbells'] }, target()));
    expect(t.played).toEqual([]);   // +20 HP against Alyssa's Charge! a turn later
  });
  it('MagicPrompt fetches the tool that fits its Mosjes', () => {
    const t = turn(board({ active: mos('gandoe-destroyer', ['P', 'P', 'P', 'P']), hand: ['magicprompt'], deck: ['dumbbells', 'koksmes', 'boxing-gloves', 'energy-physical'] }, target()));
    expect(ids(t.s.players[0].hand).concat(ids(t.s.players[0].active.tools))).toContain('boxing-gloves');
  });
  it('Aad’s Sleuteltje Bijmaken takes the tool that fits and puts it on the Mosje that hits with it', () => {
    const t = turn(board({ active: mos('aad-master-key', ['C']), bench: [mos('gandoe-destroyer', ['P', 'P', 'P'])], deck: ['dumbbells', 'boxing-gloves', 'energy-physical', 'energy-physical'] }, target()));
    expect(ids(t.s.players[0].bench[0].tools)).toEqual(['boxing-gloves']);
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
