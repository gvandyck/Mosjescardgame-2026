// More HP for the weaker Digital and Creative Mosjes (Gandalf, 2 Jan 2027: "gekke highkick andother attakc sare owning them hard").
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, mos, board, attack } from './sets-load.mjs';

const HP: Record<string, number> = { 'gandoe-cloude-wizard': 120, 'fps-coert': 120, 'fps-west': 120, 'martin-precision-driver': 120, 'flightsim-coert': 120,
  'jeffrey-silent-gambler': 110, 'ming-natural': 110, 'dj-8020': 110, 'jisca-maestro': 110, 'tuk-healing-spirit': 130 };
const kick = (id: string) => attack(board({ active: mos('gandoe-destroyer', ['P', 'P', 'P']) }, { active: mos(id), bench: [mos('jeffrey-strongman')] }), 1);

describe('More HP (2 Jan 2027)', () => {
  it.each(Object.entries(HP))('%s has %i HP and survives one Gekke highkick, Weakness included', (id, hp) => {
    expect(E.def(id).hp).toBe(hp);
    expect(kick(id).players[0].ko).toHaveLength(0);
  });
});
