// Bench v2 play sleeves (Gandalf, 31 Dec 2026): a sleeved card takes no damage, a worn sleeve is replaced by itself.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
function load() {
  const g: any = vm.createContext({ console, Date, Math, JSON });
  g.window = g; g.globalThis = g;
  ['js/market/config.js', 'js/deck.js', 'js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/copies.js', 'js/app/deck.js', 'js/app/sleeves.js', 'js/app/wear.js']
    .forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), g, { filename: f }));
  return g;
}
const ten = () => ({ centering: 10, corners: 10, surface: 10, print: 10, v: 3 });
const copy = (uid: string, finish = 'normal') => ({ uid, finish, scores: ten() });
const player = (coins = 50000) => ({ coins, collection: {}, stats: { games: 0 }, deck: ['p1', 'm1', 'm2'], slabs: [],
  copies: { protector: [copy('p1', 'wavey')], 'fps-coert': [copy('m1'), copy('m2')] } }) as any;
const play = (g: any, p: any, cards: any = { a: 'protector', b: 'fps-coert' }) => g.MosjesWear.apply(p, () => 0, true, cards);   // the 1 in 10 always hits
const grade = (g: any, p: any, id: string, i = 0) => g.MosjesCopies.gradeOf(p.copies[id][i].scores);

describe('play sleeves', () => {
  it('without sleeves a card wears as before, and nothing is added to the save', () => {
    const g = load(), p = player();
    expect(play(g, p)).toHaveLength(2);
    expect(grade(g, p, 'protector')).toBe(9.5);
    expect(p.stats.sleeves).toBeUndefined();
  });

  it('100 sleeves cost 10.000 and go on the whole deck at once', () => {
    const g = load(), p = player();
    expect(g.MosjesSleeves.buy(p, 1)).toEqual({ ok: true, cost: 10000 });
    expect(p.coins).toBe(40000);
    expect(g.MosjesSleeves.state(p)).toMatchObject({ box: 97, want: 3, sleeved: true, short: 0 });
    expect(g.MosjesSleeves.buy(player(9999), 1).error).toBe('You need 1 more coins.');
  });

  it('The Protector stays a 10 through 400 battles; worn sleeves are replaced by themselves', () => {
    const g = load(), p = player();
    g.MosjesSleeves.buy(p, 1);
    let replaced = 0;
    for (let i = 0; i < 400; i++) { const r = play(g, p, { a: 'protector' }); expect(r).toHaveLength(0); replaced += r.sleeves.replaced; }
    expect(grade(g, p, 'protector')).toBe(10);
    expect(replaced).toBe(8);   // one per 50 battles
    expect(g.MosjesSleeves.state(p)).toMatchObject({ box: 89, sleeved: true });
  });

  it('the whole deck or nothing: with one sleeve too few no card wears one (Gandalf, 31 Dec 2026)', () => {
    const g = load(), p = player(), S = g.MosjesSleeves;
    S.buy(p, 1);
    Object.assign(p.stats.sleeves, { box: 0, part: [7], on: { m1: 3 } });   // 2 sleeves, 3 cards
    expect(S.state(p)).toMatchObject({ sleeved: false, short: 1, left: 2, on: {} });
    const r = play(g, p, { a: 'protector' });
    expect(r.sleeves).toMatchObject({ held: 0, bare: 1, short: 1 });
    expect(grade(g, p, 'protector')).toBe(9.5);
    S.buy(p, 1);
    expect(S.state(p)).toMatchObject({ sleeved: true, short: 0, left: 99 });
  });

  it('a deck that starts a battle in sleeves is safe until its end; only then it comes up short', () => {
    const g = load(), p = player();
    g.MosjesSleeves.buy(p, 1);
    Object.assign(p.stats.sleeves, { box: 0, part: [], on: { p1: 49, m1: 49, m2: 3 } });
    const r = play(g, p);
    expect(r).toHaveLength(0);
    expect(r.sleeves).toMatchObject({ held: 2, bare: 0, left: 1, short: 2 });
    expect(p.stats.sleeves).toMatchObject({ on: {}, part: [3] });
  });

  it('a new card in the deck gets a sleeve by itself; a played card that is not in the deck has none', () => {
    const g = load(), p = player(), S = g.MosjesSleeves;
    S.buy(p, 1);
    p.copies['fps-west'] = [copy('w1')];
    play(g, p, { a: 'fps-west' });
    expect(grade(g, p, 'fps-west')).toBe(9.5);
    p.deck.push('w1');
    expect(S.state(p)).toMatchObject({ want: 4, sleeved: true, left: 96 });
  });

  it('a friend gets the look as one short text; anything else is no sleeve', () => {
    const g = load();
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/app/sleeve-look.js'), 'utf8'), g);
    const L = g.MosjesSleeveLook, look = { front: 'matte', back: 'rays', colour: '#2dd4bf', ink: '#17161d' };
    expect(L.unpack(L.pack(look))).toEqual(look);
    const mine = { ...look, back: 'r-level', level: 41 };   // your opponent sees your number
    expect(L.unpack(L.pack(mine))).toEqual(mine);
    ['matte r-level #2dd4bf #17161d x', 'matte rays #2dd4bf #17161d 41', '', undefined, 'sleeve-obby', 'matte rays red #17161d', 'matte rays #2dd4bf #17161d"><b>'].forEach((x) => expect(L.unpack(x)).toBeNull());
  });

  it('buys a new pack by itself only when you switched that on and have the coins', () => {
    const g = load();
    [[true, 50000, 100], [true, 19999, 0], [false, 50000, 0]].forEach(([auto, coins, bought]: any) => {
      const p = player(coins);
      g.MosjesSleeves.buy(p, 1);
      g.MosjesSleeves.change(p, (s: any) => { s.auto = auto; });
      Object.assign(p.stats.sleeves, { box: 0, part: [], on: { p1: 49, m1: 0, m2: 0 } });
      expect(play(g, p, { a: 'protector' }).sleeves.bought).toBe(bought);
      expect(p.coins).toBe(coins - 10000 - (bought ? 10000 : 0));
    });
  });

  it('a card that leaves the deck gives its sleeve back with its wear, so taking it off and on is no trick', () => {
    const g = load(), p = player(), S = g.MosjesSleeves;
    S.buy(p, 1);
    for (let i = 0; i < 30; i++) play(g, p, { a: 'protector' });
    S.change(p, (s: any) => { s.all = false; });
    expect(p.stats.sleeves).toMatchObject({ on: {}, part: [30], box: 99 });
    S.change(p, (s: any) => { s.all = true; });
    expect(p.stats.sleeves).toMatchObject({ part: [], box: 97 });
    expect(Object.values(p.stats.sleeves.on).sort()).toEqual([0, 0, 30]);
    p.deck.length = 0; S.change(p, () => {});
    expect(p.stats.sleeves).toMatchObject({ on: {}, part: [30], box: 100 - 1 });
  });

  it('never makes or loses a sleeve in a long run of random changes', () => {
    const g = load(), p = player(1e6), S = g.MosjesSleeves;
    S.buy(p, 1);
    let worn = 0;
    for (let i = 0; i < 2000; i++) {
      const before = { ...p.stats.sleeves.on };
      if (i % 7 === 0) S.change(p, (s: any) => { s.all = !s.all; });
      else { play(g, p); Object.keys(before).forEach((u) => { if (before[u] === 49 && (p.stats.sleeves.on[u] ?? 0) !== 49) worn++; }); }
      const s = S.state(p), total = s.box + s.part.length + Object.keys(s.on).length;
      expect(total).toBeLessThanOrEqual(100);
      expect(s.part.every((n: number) => n > 0 && n < 50)).toBe(true);
    }
    expect(worn).toBeGreaterThan(0);
  });
});

describe('sleeve colours', () => {
  it('have the game’s own colour for every card type (Gandalf, 31 Dec 2026)', async () => {
    const fs = await import('node:fs'), root = 'prototypes/bench-v2/';
    const look = fs.readFileSync(root + 'js/app/sleeve-look.js', 'utf8'), css = fs.readFileSync(root + 'css/mosjes-ui.css', 'utf8');
    for (const [name, token] of [['Physical', 'physical'], ['Digital', 'digital'], ['Creative', 'creative'], ['Special Energy', 'special'], ['Snelle', 'snelle'], ['Place', 'place'], ['Piecie', 'piecie']]) {
      const hex = new RegExp('--t-' + token + ': (#\\w{6})').exec(css)![1].toLowerCase();
      expect(look).toContain(`['${name}', '${hex}']`);
    }
  });
});

describe('rank backs (Gandalf, 2 Jan 2027)', () => {
  const look = (level: number, back: string) => {
    const g = load(); g.MosjesLevel = { of: () => level };
    ['js/app/sleeve-number.js', 'js/app/sleeve-look.js', 'js/app/level-track-config.js', 'js/app/level-rules.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), g));
    return { g, L: g.MosjesSleeveLook, mine: g.MosjesSleeveLook.mine({ stats: { sleeves: { look: { back } } } }) };
  };
  it('open at the level of their title; patterns and logos are free', () => {
    expect(look(59, 'r-eindbaas').mine.back).toBe('obby');
    expect(look(60, 'r-eindbaas').mine.back).toBe('r-eindbaas');
    expect(look(1, 'stars').mine.back).toBe('stars');
    expect(look(1, 'crest').mine.back).toBe('crest');
  });
  it('carry the real titles and their levels', () => {
    const { g, L } = look(1, 'obby'), titles = g.MosjesLevelRules.titleList();
    L.SETS[3][2].slice(1).forEach(([, name, level]: any) => expect(titles.find((t: any) => t.name === name), name).toMatchObject({ level }));
  });
  it('"Your level" has your own number, and every picture exists', () => {
    const { g, L, mine } = look(63, 'r-level');
    expect(mine.level).toBe(63);
    expect(L.back(mine).style).toContain(g.MosjesSleeveNumber(63));
    expect(g.MosjesSleeveNumber(63)).not.toMatch(/['"() ]/);
    L.SETS.slice(1).forEach((s: any) => s[2].forEach(([id]: any) => expect(fs.existsSync(path.join(ROOT, 'img/card/sleeves', id + '.svg')), id).toBe(true)));
  });
});
