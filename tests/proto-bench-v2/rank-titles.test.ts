// The player titles (Gandalf, 26 Dec 2026): your play style picks the set, your level picks the name in it.
// Rules: js/app/level-rules.js. The names: js/app/sinks-config.js. What friends see: js/app/level-ui.js.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const ctx: any = vm.createContext({ console, Date, Math, JSON });
ctx.window = ctx; ctx.globalThis = ctx;
['js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/level-rules.js', 'js/app/level-xp.js', 'js/app/level-track-config.js', 'js/app/level-reward.js', 'js/app/level.js', 'js/app/level-ui.js']
  .forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const { MosjesLevelRules: R, MosjesLevel: V, MosjesLevelUI: U } = ctx;

const SETS: Record<string, [number, string][]> = {
  collector: [[1, 'De Snuffelaar'], [5, 'De Spaarder'], [10, 'De Mapjesvuller'], [15, 'De Pakjesscheurder'], [20, 'De Kaartenjager'], [25, 'De Schatgraver'], [30, 'Super Verzamelaar'],
    [35, 'De Hoarder'], [40, 'De Kaartenjunk'], [45, 'De Zolder Is Vol'], [50, 'De Slabbaron'], [60, 'De Vitrinekoning'], [70, 'De Levende Vitrine'], [75, 'Huis Vol Karton']],
  duelist: [[1, 'De Uitdager'], [5, 'De Druktemaker'], [10, 'De Heethoofd'], [15, 'De Vechter'], [20, 'De Straatvechter'], [25, 'De Beuker'], [30, 'De Bottensloper'],
    [35, 'De Taksert'], [40, 'De Sloper'], [45, 'De Kampioen'], [50, 'De Onverslaanbare'], [60, 'De Eindbaas'], [70, 'De Levende Legende'], [75, 'De Obby God']],
  both: [[1, 'De Twijfelaar'], [15, 'De Allrounder'], [30, 'De Alleskunner'], [45, 'De Duizendpoot'], [60, 'De Grootmeester'], [75, 'Geen Leven Meer']]
};
const ROAD: any = { collector: { duelist: 10, collector: 90 }, duelist: { duelist: 90, collector: 10 }, both: { duelist: 50, collector: 50 } };
const at = (level: number, road: any, seen = level) => ({ xp: { total: R.toReach(level), road, seen, rewarded: level, firsts: {} } });

describe('player titles', () => {
  for (const set of Object.keys(SETS)) {
    it(set + ': every step starts at its own level, and the last one stays', () => {
      SETS[set].forEach(([from, name], i) => {
        expect(R.title(ROAD[set], from)).toBe(name);
        if (i) expect(R.title(ROAD[set], from - 1)).toBe(SETS[set][i - 1][1]);
      });
      const last = SETS[set][SETS[set].length - 1][1];
      expect([76, 100, 200].map((l) => R.title(ROAD[set], l))).toEqual([last, last, last]);
    });
  }
  it('the last title comes at the last level of the reward track', () => {
    const end = Math.max(...ctx.MosjesSinks.levelTrack.map((e: any) => e.level));
    Object.values(ctx.MosjesSinks.level.titles).forEach((set: any) => expect(set[set.length - 1][0]).toBe(end));
  });
  it('up to 60% is both, 61% is a side', () => {
    const t = (duelist: number) => R.title({ duelist, collector: 100 - duelist }, 1);
    expect([t(60), t(40), t(61), t(39)]).toEqual(['De Twijfelaar', 'De Twijfelaar', 'De Uitdager', 'De Snuffelaar']);
  });
  it('no play style yet: no title', () => {
    expect(R.title({}, 10)).toBe(null);
    expect(R.title(undefined, 10)).toBe(null);
    expect(R.title({ trader: 9 }, 10)).toBe(null);
  });
  it('a friend sees the title you see, also right around 60%', () => {
    for (let duelist = 5900; duelist <= 6200; duelist += 7) {
      const me = V.info(at(20, { duelist, trader: 400, collector: 10000 - duelist }));
      expect(U.titleOf(me.split, me.level)).toBe(me.title);
    }
  });
  it('an older friend profile with trader numbers still gets a title', () => {
    expect(U.titleOf({ duelist: 10, trader: 80, collector: 30 }, 12)).toBe('De Mapjesvuller');
  });
  it('a level-up tells the new title only when you crossed a step', () => {
    const news = (from: number, to: number) => V.news(at(to, ROAD.duelist, from)).title;
    expect(news(4, 5)).toBe('De Druktemaker');
    expect(news(5, 6)).toBe(null);
    expect(news(2, 16)).toBe('De Vechter');
    expect(V.news(at(5, {}, 4)).title).toBe(null);
  });
});
