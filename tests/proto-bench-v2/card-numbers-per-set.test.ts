// Bench v2 card numbers go per set (Gandalf, 9 Dec 2026): #001 The Protector, then one set per Mosje: the Mosje
// followed by its key cards (e.g. Coert, The Hawaiian Tech Savant + Hawaiishirt). Gandoe's Mosjes first (#002 DJ 80/20),
// then Michelle's, then the other friends A-Z; then the loose cards. New cards go at the END of the list as a new set
// (a Mosje + its key cards), so no number moves. 9 Dec 2026 (sets plan): renumbered once, with the 7 new Mosje sets after
// Youri, then the loose cards (Energy, Piecies, Substances, Snelle, Places). Keep SETS the same as tools/renumber-sets.py.
// See docs/proto-bench-v2/CARD-NUMBERS.md.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const deck = JSON.parse(readFileSync(resolve(__dirname, '../../prototypes/bench-v2/data/deck.json'), 'utf8'));
/* Elites is #1337 on purpose (Gandalf, 31 Dec 2026), after every other card: the one gap there is. */
const cards = deck.cards.filter((c: any) => c.id !== 'elites').sort((a: any, b: any) => a.number - b.number);

const SETS: string[][] = [
  ['protector'],   // The Protector
  ['dj-8020', 'draaitafels'],   // DJ 80/20
  ['gandoe-cloude-wizard', 'keyboard', 'magicprompt'],   // Gandoe, The Cloude Wizard
  ['gandoe-destroyer', 'boxing-gloves', 'de-box', 'de-belt', 'shadowboxen'],   // Gandoe, The Destroyer
  ['michelle-iron-tuk', 'bowie-stormey', 'knijpkat'],   // Michelle, Iron Tuk
  ['tuk-healing-spirit', 'eendjes-voeren', 'thuiszorg'],   // Tuk
  ['aad-master-key', 'turblow', 'terras-aad'],   // Aad
  ['alyssa-bulldozer', 'katten-vogels', 'rugbybal', 'rugby-training'],   // Alyssa
  ['binti-sharp-tongue', 'varkenspootjes', 'tony', 'roast-boekje'],   // Binti
  ['chris-beatmaker', 'perfect-stepchart'],   // Chris, The Beatmaker
  ['chris-widestance', 'dancepad'],   // Chris, Widestance
  ['cless-grinder', 'late-night-clicks'],   // Cless
  ['coert-tech-savant', 'hawaiishirt', 'coerts-bong', 'texas-pizza'],   // Coert, Tech Savant
  ['fps-coert', 'mouse', 'night-vision'],   // FPS Coert
  ['flightsim-coert', 'yoke-pedals', 'de-cockpit'],   // Flightsim Coert
  ['jeffrey-strongman', 'dumbbells', 'gym', 'jeffreys-plates'],   // Jeffrey, The Strongman
  ['jeffrey-silent-gambler', 'lucky-coin', 'punto-banco'],   // Jeffrey, The Silent Gambler
  ['jeffrey-maple', 'autoclicker'],   // Jeffrey, The Maple
  ['ming-natural', 'mings-daggoe', 'zwoele-ming-power'],   // Ming
  ['ronald-dr-phill-osoof', 'fles-fireman', 'obby-keuken'],   // Ronald, Dr. Phil-osoof
  ['ronald-master-chef', 'koksmes', 'chefs-special', 'ronald-kip', 'ronnies-kitchen'],   // Ronald, The Master Chef
  ['parkour-west', 'grip-schoenen', 'de-daken'],   // Parkour West
  ['martin-precision-driver', 'racestuur', 'track-highscore', 'circuit-zandvoort'],   // Martin
  ['youri-speedrunner', 'blikje-monsteros', 'youris-beta', 'youris-woonkamer'],   // Youri
  ['alyssa-fissa-fissa'],   // Alyssa, Fissa Fissa!
  ['azn-cless-wild-card', 'viannapoes', 'chestpress'],   // AZN Cless
  ['cless-teacher', 'kanji-flashcards', 'homeschool'],   // Cless, The Teacher
  ['coert-kasteluck', 'tezloezoe', 'toploader', 'pre-order-market', 'boosterpackkie'],   // Coert, KasteLuck
  ['martin-senor-west', 'senor-wests-sombrero', 'those-eyelashes-tho'],   // Martin, Senor West
  ['fps-west', 'minimap', 'blaze-grenade'],   // FPS West
  ['jisca-maestro', 'het-podium', 'gekke-vogels'],   // Jisca
];
const inSets = SETS.flat();

describe('Bench card numbers per set', () => {
  it('numbers run #1 to the last card with no gaps or doubles', () => {
    // 20 Dec 2026: no empty numbers, ever (Gandalf: "i dont want empty numbers in the count"). The last number = how many cards.
    const all = Array.from({ length: cards.length }, (_: any, i: number) => i + 1);
    expect(cards.map((c: any) => c.number)).toEqual(all);
  });
  it('#001 The Protector, #002 DJ 80/20, then every Mosje with its key cards, in order', () => {
    expect(cards.slice(0, inSets.length).map((c: any) => c.id)).toEqual(inSets);
  });
  it('every Mosje has a set', () => {
    expect(cards.slice(inSets.length).filter((c: any) => c.kind === 'mosje').map((c: any) => c.id)).toEqual([]);
  });
  it('the loose cards follow: Energy, Piecies, Substances, Snelle, Places (9 Dec)', () => {
    // Dobbeltje (a-mili, #127) stopped being a Substance on 19 Dec but keeps its number among them (numbers are on slabs).
    const KEPT = ['a-mili'];
    const group = (c: any) => (c.kind === 'piecie' && (c.subtype === 'Substance' || KEPT.includes(c.id)) ? 'substance' : c.kind);
    const order = ['energy', 'piecie', 'substance', 'snelle', 'place'];
    const groups = cards.slice(inSets.length).filter((c: any) => c.number <= 148).map(   // #149+ = loose cards added later, at the end (CARD-NUMBERS.md)
      (c: any) => order.indexOf(group(c)));
    expect(groups).toEqual(groups.slice().sort((a: number, b: number) => a - b));
  });
});
