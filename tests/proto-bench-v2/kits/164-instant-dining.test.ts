// Bench v2, Instant Dining (Gandalf, 31 Dec 2026): Ming's first own Place, shared with Ronald. Through the real engine and the bot.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board } from '../sets-load.mjs';

const tank = () => mos('jeffrey-strongman');
const damage = (id: string, place: string | null) => {
  const s = board({ active: mos(id, ['C', 'C', 'C', 'D', 'D']) }, { active: tank() }, place ? { place: { uid: 'pl', id: place, owner: 0 } } : {});
  return E.calcAttack(s, s.players[0].active, s.players[1].active, 0).total;
};

describe('Instant Dining', () => {
  it('a Ronald and a Ming do +30, for both players; nobody else', () => {
    for (const id of ['ming-natural', 'ronald-master-chef', 'ronald-dr-phill-osoof']) expect(damage(id, 'instant-dining') - damage(id, null)).toBe(30);
    expect(damage('cless-grinder', 'instant-dining')).toBe(damage('cless-grinder', null));
    expect(E.def({ id: 'instant-dining' }).text).toBe('Attacks by a Ronald or Ming do +30.');
  });
  it('the bot plays it for a Ming, not for the other side only', () => {
    const gain = (mine: string, theirs: string) => { const s = board({ active: mos(mine, ['C', 'C']), hand: ['instant-dining'] }, { active: mos(theirs, ['C', 'C']) }); return B.placeGain(s, 0, s.players[0].hand[0]); };
    expect(gain('ming-natural', 'jeffrey-strongman')).toBeGreaterThan(0);
    expect(gain('jeffrey-strongman', 'ming-natural')).toBeLessThanOrEqual(0);
  });
});
