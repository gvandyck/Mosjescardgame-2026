// Bench v2 card numbers go per set (Gandalf, 9 Dec 2026): #001 The Protector, then one set per Mosje: the Mosje
// followed by its key cards (e.g. Coert, The Hawaiian Tech Savant + Hawaiishirt). Gandoe's Mosjes first (#002 DJ 80/20),
// then Michelle's, then the other friends A-Z; then the loose cards. New cards go at the END of the list as a new set
// (a Mosje + its key cards), so no number moves. Loose cards may sit anywhere after #092.
// See docs/proto-bench-v2/CARD-NUMBERS.md.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const deck = JSON.parse(readFileSync(resolve(__dirname, '../../prototypes/bench-v2/data/deck.json'), 'utf8'));
const cards = deck.cards.slice().sort((a: any, b: any) => a.number - b.number);

const SETS: string[][] = [
  ['protector'],
  ['dj-8020'], ['gandoe-cloude-wizard', 'keyboard'], ['gandoe-destroyer', 'boxing-gloves', 'de-box'],
  ['michelle-iron-tuk', 'bowie-stormey'], ['tuk-healing-spirit', 'eendjes-voeren'],
  ['aad-master-key'],
  ['alyssa-bulldozer', 'katten-vogels'],
  ['binti-sharp-tongue', 'varkenspootjes', 'tony'],
  ['chris-beatmaker'], ['chris-widestance'],
  ['cless-grinder', 'viannapoes'],
  ['coert-tech-savant', 'hawaiishirt', 'coerts-bong', 'texas-pizza'], ['fps-coert', 'mouse'], ['flightsim-coert', 'yoke-pedals'],
  ['jeffrey-strongman', 'dumbbells', 'gym'], ['jeffrey-silent-gambler'], ['jeffrey-maple'],
  ['ming-natural', 'mings-daggoe'],
  ['ronald-dr-phill-osoof', 'fles-fireman'], ['ronald-master-chef', 'koksmes', 'chefs-special', 'ronald-kip', 'ronnies-kitchen'],
  ['parkour-west'], ['martin-precision-driver'],
  ['youri-speedrunner', 'blikje-monsteros'],
];
const inSets = SETS.flat();

describe('Bench card numbers per set', () => {
  it('numbers run #1 to the last card with no gaps or doubles', () => {
    expect(cards.map((c: any) => c.number)).toEqual(cards.map((_: any, i: number) => i + 1));
  });
  it('#001 The Protector, #002 DJ 80/20, then every Mosje with its key cards, in order', () => {
    expect(cards.slice(0, inSets.length).map((c: any) => c.id)).toEqual(inSets);
  });
  it('every Mosje of the first 92 cards has a set', () => {
    expect(cards.slice(inSets.length, 92).filter((c: any) => c.kind === 'mosje').map((c: any) => c.id)).toEqual([]);
  });
});
