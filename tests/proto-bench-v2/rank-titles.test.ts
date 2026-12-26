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
  collector: [[1, 'De Snuffelaar'], [3, 'De Spaarder'], [5, 'De Mapjesvuller'], [8, 'De Pakjesscheurder'], [10, 'De Kaartenjager'], [13, 'De Schatgraver'], [16, 'Super Verzamelaar'],
    [20, 'De Hoarder'], [25, 'De Kaartenjunk'], [30, 'De Zolder Is Vol'], [35, 'De Slabbaron'], [40, 'De Vitrinekoning'], [45, 'De Levende Vitrine'], [50, 'Huis Vol Karton']],
  duelist: [[1, 'De Uitdager'], [3, 'De Druktemaker'], [5, 'De Heethoofd'], [8, 'De Vechter'], [10, 'De Straatvechter'], [13, 'De Beuker'], [16, 'De Bottensloper'],
    [20, 'De Taksert'], [25, 'De Sloper'], [30, 'De Kampioen'], [35, 'De Onverslaanbare'], [40, 'De Eindbaas'], [45, 'De Levende Legende'], [50, 'De Obby God']],
  both: [[1, 'De Twijfelaar'], [5, 'De Allrounder'], [10, 'De Alleskunner'], [20, 'De Duizendpoot'], [30, 'De Grootmeester'], [50, 'Geen Leven Meer']]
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
      expect([51, 75, 200].map((l) => R.title(ROAD[set], l))).toEqual([last, last, last]);
    });
  }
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
    expect(U.titleOf({ duelist: 10, trader: 80, collector: 30 }, 12)).toBe('De Kaartenjager');
  });
  it('a level-up tells the new title only when you crossed a step', () => {
    const news = (from: number, to: number) => V.news(at(to, ROAD.duelist, from)).title;
    expect(news(4, 5)).toBe('De Heethoofd');
    expect(news(5, 6)).toBe(null);
    expect(news(2, 9)).toBe('De Vechter');
    expect(V.news(at(5, {}, 4)).title).toBe(null);
  });
});
