// Bench v2: Ming the good host and his own Place, Dog Training Class (Gandalf, 26 Dec 2026), through the real engine.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board } from '../sets-load.mjs';

const RONALD = 'ronald-dr-phill-osoof', MING = 'ming-natural', DOG = 'dog-training-class';
const place = (id: string) => ({ place: { uid: 'pl', id, owner: 1 } });
const end = (s: any) => E.apply(s, { type: 'endTurn' });

describe('Ming’s Daggoe: Ming on de Bank is a good host for Ronald', () => {
  const ming = (n: number, id = MING) => { const m = mos(id); m.tools = Array.from({ length: n }, (_, i) => ({ uid: id + n + 'd' + i, id: 'mings-daggoe' })); return m; };
  const side = (active: any, bench: any[]) => {
    const s = board({ active, bench }, { active: mos('gandoe-destroyer') });
    s.players[0].active.damage = 50;
    return s;
  };
  const left = (active: any, bench: any[]) => end(side(active, bench)).players[0].active.damage;
  it('on a Ming on de Bank: 20 damage off your Active Ronald at the end of your turn', () => {
    expect(left(mos(RONALD), [ming(1)])).toBe(30);
    expect(left(mos('ronald-master-chef'), [ming(1)])).toBe(30);
  });
  it('nothing without the Daggoe, on another Mosje, or for another Active', () => {
    expect(left(mos(RONALD), [ming(0)])).toBe(50);
    expect(left(mos(RONALD), [ming(1, 'tuk-healing-spirit')])).toBe(50);
    expect(left(mos('gandoe-destroyer'), [ming(1)])).toBe(50);
  });
  it('nothing while that Ming is the Active', () => {
    const s = side(ming(1), [mos(RONALD)]);
    s.players[0].bench[0].damage = 50;
    const after = end(s);
    expect([after.players[0].active.damage, after.players[0].bench[0].damage]).toEqual([50, 50]);
  });
  it('only at the end of your own turn', () => {
    expect(end(end(side(mos(RONALD), [ming(1)]))).players[0].active.damage).toBe(30);
  });
  it('the texts: short on Ming, the heal on the Daggoe', () => {
    expect(E.def(MING).ability).toBe('While Ming is your Active: you may play a Place while a Place is in play. Destroy that Place first.');
    expect(E.def('mings-daggoe').text).toBe('Attach: this Mosje takes 20 less damage from attacks. A Ming takes 30 less instead. While that Ming is on de Bank: at the end of your turn, remove 20 damage from your Active Ronald.');
  });
  it('the bot likes the Daggoe more on a Ming on de Bank behind a Ronald', () => {
    const gain = (a: string) => { const s = side(mos(a), [ming(0)]); return B.toolGain(s, 0, { uid: 'x', id: 'mings-daggoe' }, s.players[0].bench[0], null); };
    expect(gain(RONALD)).toBeGreaterThan(gain('gandoe-destroyer'));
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
    expect([c.kind, c.name, c.number, c.art]).toEqual(['place', 'Dog Training Class', 153, 'assets/place-art/Dog Training Class.webp']);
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
