// Bench v2: Ming the good host and his own Place, Dog Training Class (Gandalf, 26 Dec 2026), through the real engine.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board } from '../sets-load.mjs';

const RONALD = 'ronald-dr-phill-osoof', MING = 'ming-natural', DOG = 'dog-training-class';
const place = (id: string) => ({ place: { uid: 'pl', id, owner: 1 } });
const end = (s: any) => E.apply(s, { type: 'endTurn' });

describe('Ming, The Natural: a good host for Ronald', () => {
  const side = (active: string, bench: string[]) => {
    const s = board({ active: mos(active), bench: bench.map((b) => mos(b)) }, { active: mos('gandoe-destroyer') });
    s.players[0].active.damage = 50;
    return s;
  };
  it('Ming on de Bank, a Ronald Active: 20 damage off that Ronald at the end of your turn', () => {
    expect(end(side(RONALD, [MING])).players[0].active.damage).toBe(30);
    expect(end(side('ronald-master-chef', [MING])).players[0].active.damage).toBe(30);
  });
  it('two Mings still heal 20, not 40', () => {
    expect(end(side(RONALD, [MING, MING])).players[0].active.damage).toBe(30);
  });
  it('nothing without Ming, for another Active, or for a Ronald on de Bank', () => {
    expect(end(side(RONALD, ['tuk-healing-spirit'])).players[0].active.damage).toBe(50);
    expect(end(side('gandoe-destroyer', [MING])).players[0].active.damage).toBe(50);
    const s = side(MING, [RONALD]);
    s.players[0].bench[0].damage = 50;
    const after = end(s);
    expect([after.players[0].active.damage, after.players[0].bench[0].damage]).toEqual([50, 50]);
  });
  it('only at the end of your own turn', () => {
    expect(end(end(side(RONALD, [MING]))).players[0].active.damage).toBe(30);
  });
  it('the card says so, and still lets him replace a Place', () => {
    const t = E.def(MING).ability;
    expect(t).toContain('you may play a Place while a Place is in play.');
    expect(t).toContain('While Ming is on de Bank and a Ronald is your Active: at the end of your turn, remove 20 damage from that Ronald.');
  });
});

describe('Dog Training Class: Ming’s own Place', () => {
  const calc = (att: string, def: string, tools: string[], pl: any) => {
    const s = board({ active: mos(att, ['C', 'C', 'C']) }, { active: mos(def) }, pl);
    s.players[1].active.tools = tools.map((id, i) => ({ uid: 't' + i, id }));
    return E.calcAttack(s, s.players[0].active, s.players[1].active, 0).total;
  };
  it('attacks by a Ming do +60, others get nothing', () => {
    expect(calc(MING, 'binti-sharp-tongue', [], place(DOG)) - calc(MING, 'binti-sharp-tongue', [], {})).toBe(60);
    expect(calc(RONALD, 'binti-sharp-tongue', [], place(DOG))).toBe(calc(RONALD, 'binti-sharp-tongue', [], {}));
  });
  it('Ming’s Daggoe takes 60 off for a Ming instead of 30; on another Mosje it stays 20', () => {
    const s = (id: string, pl: any) => { const b = board({ active: mos(id) }, { active: mos(RONALD) }, pl); return E.petReduction('mings-daggoe', b.players[0].active, b); };
    expect([s(MING, {}), s(MING, place(DOG)), s(RONALD, place(DOG))]).toEqual([30, 60, 20]);
    const hit = (pl: any) => {
      const b = board({ active: mos('gandoe-destroyer', ['P', 'P', 'P']) }, { active: mos(MING) }, pl);
      b.players[1].active.tools = [{ uid: 'd', id: 'mings-daggoe' }];
      return E.calcAttack(b, b.players[0].active, b.players[1].active, 1).total;
    };
    expect(hit({}) - hit(place(DOG))).toBe(30);
  });
  it('is a valid card: a Place, Uncommon, in a booster, with a value; no art yet', () => {
    const read = (f: string) => JSON.parse(readFileSync(resolve(__dirname, '../../../prototypes/bench-v2/data', f), 'utf8'));
    const c = read('deck.json').cards.find((x: any) => x.id === DOG), packs = read('packs.json');
    expect([c.kind, c.name, c.number, c.art]).toEqual(['place', 'Dog Training Class', 153, null]);
    expect(c.text).toBe("Attacks by a Ming do +60. A Ming with Ming's Daggoe takes 60 less damage from attacks instead of 30.");
    expect(packs.rarity[DOG]).toBe('uncommon');
    expect(JSON.stringify(packs.packs || packs)).toContain('"' + DOG + '"');
    expect(readFileSync(resolve(__dirname, '../../../prototypes/bench-v2/js/market/card-values.js'), 'utf8')).toContain('"' + DOG + '"');
  });
  it('the bot plays it with a Ming Active', () => {
    const s = board({ active: mos(MING), hand: [DOG] }, { active: mos('gandoe-destroyer') });
    expect(B.placeGain(s, 0, s.players[0].hand[0])).toBeGreaterThan(0);
  });
});
