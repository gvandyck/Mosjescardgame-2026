// Bench v2: the Fire set (Gandalf, 30 Dec 2026: "send it live (the border, bg, embers, profile)"): the frame comes at level 74, with the case.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore: plain .mjs helper
import { load, player, ROOT } from './flex-load.mjs';

const run = (f: string, w: any) => new Function('window', 'globalThis', fs.readFileSync(path.join(ROOT, f), 'utf8'))(w, w);
let g: any, S: any;
beforeEach(() => { ({ g } = load()); S = g.MosjesFlexShop; });

const at = (level: number) => {
  ['js/app/level-rules.js', 'js/app/level-track-config.js', 'js/app/level-reward.js'].forEach((f) => run(f, g));
  g.MosjesPics = { matReady: () => true };
  g.MosjesLedger = { change: (q: any, n: number) => { q.coins += n; return true; } };
  const p = player({ coins: 1e6 });
  p.xp = { total: g.MosjesLevelRules.toReach(level), rewarded: level, given: {} };
  return p;
};

describe('the Fire frame', () => {
  it('is a reward: never for sale or rent', () => {
    const p = player({ coins: 1e6 });
    expect(S.item('frame-fire')).toMatchObject({ kind: 'frame', name: 'Fire frame', look: 'fire', minLevel: 74, reward: true });
    expect(S.get(p, 'frame-fire', { level: 75, now: 0 }).why).toBe('reward');
    expect(S.equip(p, 'frame', 'frame-fire')).toBe(false);
    expect(p.coins).toBe(1e6);
  });
  it('is given once at level 74, also to who was there already, and can be worn', () => {
    const low = at(73);
    expect(g.MosjesLevelReward.pay(low).frames).toBeUndefined();
    expect(S.owns(low, 'frame-fire')).toBe(false);
    const p = at(74);
    expect(g.MosjesLevelReward.due(p).frames).toEqual([{ level: 74, frame: 'frame-fire' }]);
    expect(g.MosjesLevelReward.pay(p).frames).toEqual(['frame-fire']);
    expect(g.MosjesLevelReward.pay(p).frames).toBeUndefined();
    expect(S.equip(p, 'frame', 'frame-fire')).toBe(true);
    expect(S.worn(p).frame).toBe('frame-fire');
  });
  it('is named on the reward track, next to what level 74 gave before', () => {
    at(74);
    const line = g.MosjesSinks.levelTrack.find((e: any) => e.level === 74);
    expect(g.MosjesLevelReward.label(line)).toBe('Fire playmat + Fire display case + Fire frame + 3.500 coins');
  });
});
