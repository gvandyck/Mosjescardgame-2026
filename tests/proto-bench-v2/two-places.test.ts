// Bench v2: each player has a Place on their own side, and it works only for them (Gandalf, 2 Jan 2027: "each player can
// place a PLace card on their own side", then "maybe a place ONLY counts for YOUR side of thetable?" and "Own side only").
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, choose, handUid, log } from './sets-load.mjs';

const P = (id: string, owner: number, more: any = {}) => ({ uid: 'pl' + owner, id, owner, ...more });
const two = (a: string | null, b: string | null) => ({ places: [a && P(a, 0), b && P(b, 1)] });
const ids = (s: any) => [0, 1].map((p) => { const c = E.placeOf(s, p); return c ? c.id : null; });
const info = (s: any, id: string) => E.playInfo(s, 0, s.players[0].hand.find((c: any) => c.id === id));
const put = (s: any, id: string) => E.apply(s, { type: 'place', uid: handUid(s, 0, id) });
const JEFF = (damage = 0) => mos('jeffrey-strongman', ['P', 'P', 'P'], damage);

describe('a Place on each side', () => {
  const start = (mine: string | null, theirs: string | null, hand = ['gym', 'perron'], active = JEFF()) => board({ active, hand }, { active: JEFF() }, two(mine, theirs));
  it('a new game has two empty slots', () => expect(E.newGame({ seed: 'x' }).places).toEqual([null, null]));
  it('you play yours while theirs stays', () => {
    const s = put(start(null, 'arcade'), 'gym');
    expect(ids(s)).toEqual(['gym', 'arcade']);
    expect(s.players[1].discard).toHaveLength(0);
  });
  it('over your own it replaces only yours, which goes to your discard pile', () => {
    const b = start('arcade', 'perron');
    expect(info(b, 'gym').over).toBe('Arcade');
    const s = put(b, 'gym');
    expect(ids(s)).toEqual(['gym', 'perron']);
    expect(s.players[0].discard.map((c: any) => c.id)).toEqual(['arcade']);
  });
  it('1 Place a turn', () => expect(info(put(start(null, null), 'gym'), 'perron').reason).toBe('You already played a Place this turn'));
});

describe('a Place works only for its owner', () => {
  const hit = (a: string | null, b: string | null, att = JEFF(), def = JEFF()) => {
    const s = board({ active: att }, { active: def }, two(a, b));
    return E.calcAttack(s, s.players[0].active, s.players[1].active, 0).total;
  };
  const phil = () => mos('ronald-dr-phill-osoof');
  it('boosts: yours counts, theirs does not, so two Gyms give +30', () =>
    expect([hit('gym', null), hit(null, 'gym'), hit('gym', 'gym')].map((n) => n - hit(null, null))).toEqual([30, 0, 30]));
  it('your boost and their guard lower each other', () => {
    expect(hit('gym', 'obby-keuken', JEFF(), phil())).toBe(hit(null, null, JEFF(), phil()));
    expect(hit('obby-keuken', null, JEFF(), phil())).toBe(hit(null, null, JEFF(), phil()));   // your keuken does not guard their Ronald
  });
  it('each Eendjes Voeren drops on its own; only yours counts', () => {
    const s = board({ active: mos('tuk-healing-spirit') }, { active: JEFF() }, { places: [P('eendjes-voeren', 0, { since: 3 }), P('eendjes-voeren', 1, { since: 1 })] });
    const parts = E.calcAttack(s, s.players[0].active, s.players[1].active, 0, { hits: 0 }).parts.filter((x: any) => x[0] === 'Eendjes Voeren');
    expect(parts.map((x: any) => x[1])).toEqual([60]);
  });
  it('healing: Perron at the start of your turn, Bank Chilling on your de Bank', () => {
    const end = (a: string | null, b: string | null) => {
      const hurt = () => mos('ming-natural', [], 60);
      const s = E.apply(board({ active: JEFF(), bench: [hurt()] }, { active: hurt(), bench: [hurt()] }, two(a, b)), { type: 'endTurn' });
      return [s.players[0].bench[0].damage, s.players[1].active.damage, s.players[1].bench[0].damage];
    };
    expect(end('bank-chilling', 'perron')).toEqual([30, 30, 60]);
    expect(end('perron', 'bank-chilling')).toEqual([60, 60, 30]);
  });
  it("Ronnie's Kitchen and Pre-order Market: only when it is yours", () => {
    const heal = (a: string | null, b: string | null) => {
      const s = board({ active: mos('alyssa-bulldozer', [], 130), hand: ['kannetje-melk'] }, { active: JEFF() }, two(a, b));
      return 130 - E.apply(s, { type: 'attach', uid: handUid(s, 0, 'kannetje-melk'), target: s.players[0].active.uid }).players[0].active.damage;
    };
    expect([heal('ronnies-kitchen', null), heal(null, 'ronnies-kitchen')].map((n) => n - heal(null, null))).toEqual([30, 0]);
    const draws = (a: string | null, b: string | null) => {
      const s = board({ active: mos('coert-tech-savant', ['D']), hand: ['hawaiishirt'] }, { active: JEFF() }, two(a, b)), m = s.players[0].active;
      const cost = E.playInfo(s, 0, s.players[0].hand[0]).cost;
      return play(s, 'hawaiishirt', { target: m.uid, pay: m.energy.slice(0, cost).map((e: any) => e.uid) }).players[0].hand.length;
    };
    expect([draws('pre-order-market', null), draws(null, 'pre-order-market')]).toEqual([1, 0]);
  });
  it('buttons, free switches and free retreats: not from their Place', () => {
    const key = (a: string | null, b: string | null, k: string, who: string) => E.abilities(board({ active: mos(who), hand: ['gym'] }, { active: JEFF() }, two(a, b)), 0).some((x: any) => x.key === k);
    for (const [id, who] of [['punto-banco', 'jeffrey-strongman'], ['homeschool', 'cless-grinder']]) expect([key(id, null, id, who), key(null, id, id, who)]).toEqual([true, false]);
    const back = (a: string | null, b: string | null, who: string) => E.retreatInfo(board({ active: mos(who), bench: [mos('fps-west')] }, { active: JEFF() }, two(a, b)), 0);
    expect([back('circuit-zandvoort', null, 'jeffrey-strongman').ok, back(null, 'circuit-zandvoort', 'jeffrey-strongman').ok]).toEqual([true, false]);
    expect([back('arcade', null, 'coert-tech-savant').ok, back(null, 'arcade', 'coert-tech-savant').ok]).toEqual([true, false]);
  });
  it('Dooie Boel stops only the opponent’s Snelle', () => {
    const s = board({ active: JEFF() }, { active: JEFF() }, two('dooie-boel', null));
    expect([E.snelleAllowed(s, 0), E.snelleAllowed(s, 1)]).toEqual([true, false]);
  });
  it('Zo is Natuur: the opponent can’t put damage on your de Bank; your own cards can', () => {
    const s = board({ active: JEFF(), bench: [mos('fps-west')] }, { active: JEFF(), bench: [mos('fps-west')] }, two('zo-is-natuur', null));
    expect(E.bankSafe(s, s.players[0].bench[0], 1)).toBe('Zo is Natuur');
    expect(E.bankSafe(s, s.players[0].bench[0], 0)).toBe('');
    expect(E.bankSafe(s, s.players[1].bench[0], 0)).toBe('');
  });
  it('the card texts say "your", never "each player"', () => {
    for (const c of E.deck.cards.filter((x: any) => x.kind === 'place')) expect(c.text).toMatch(/\b([Yy]our|you)\b/);
  });
});

describe('cards that take a Place away', () => {
  const sg = (a: string | null, b: string | null) => board({ active: JEFF(), hand: ['slecht-gezet'] }, { active: JEFF() }, two(a, b));
  it('Slecht Gezet destroys your opponent’s Place, never your own', () => {
    const s = play(sg('gym', 'perron'), 'slecht-gezet');
    expect(ids(s)).toEqual(['gym', null]);
    expect(s.players[1].discard.map((c: any) => c.id)).toEqual(['perron']);
    expect(info(sg('gym', null), 'slecht-gezet').reason).toBe('Your opponent has no Place in play');
  });
  it('Ming, The Natural as your Active: your new Place also destroys theirs', () => {
    const b = board({ active: mos('ming-natural', ['C']), hand: ['gym'] }, { active: JEFF() }, two('arcade', 'perron'));
    expect(info(b, 'gym')).toMatchObject({ over: 'Arcade', clears: 'Perron' });
    const s = put(b, 'gym');
    expect(ids(s)).toEqual(['gym', null]);
    expect(log(s)).toMatch(/Perron is destroyed/);
  });
});

describe('a friend match that was already running', () => {
  it('a board of the old version (one Place, s.place) keeps its Place on its owner’s side', () => {
    const b = board({ active: JEFF(), hand: ['gym'] }, { active: JEFF() }, { place: P('perron', 1) });
    delete b.places;
    expect(ids(b)).toEqual([null, 'perron']);
    const s = put(b, 'gym');
    expect(ids(s)).toEqual(['gym', 'perron']);
    expect(s.place).toBeUndefined();
  });
  it('a Place that a friend on the old version put over their new one sends that one to their pile', () => {
    const b = board({ active: JEFF(), hand: ['gym'] }, { active: JEFF() }, { ...two(null, 'perron'), place: { uid: 'new', id: 'arcade', owner: 1 } });
    const s = put(b, 'gym');
    expect(ids(s)).toEqual(['gym', 'arcade']);
    expect(s.players[1].discard.map((c: any) => c.id)).toEqual(['perron']);
  });
});

describe('the bot', () => {
  const next = (mine: string | null, theirs: string | null, hand: string[], foe = mos('coert-tech-savant')) =>
    B.next(board({ active: mos('jeffrey-strongman', ['P']), hand }, { active: foe }, two(mine, theirs)), 0);
  it('plays its Place next to theirs, also when they are Physical too', () => expect(next(null, 'gym', ['gym'], JEFF()).type).toBe('place'));
  it('keeps a better Place of its own', () => expect(next('gym', null, ['arcade']).type).not.toBe('place'));
  it('destroys a Place that helps them, and keeps Slecht Gezet when theirs does nothing', () => {
    expect(next(null, 'woonkamer', ['slecht-gezet']).type).toBe('play');
    expect(next(null, 'gym', ['slecht-gezet']).type).not.toBe('play');   // no Physical Mosje on their side
  });
});
