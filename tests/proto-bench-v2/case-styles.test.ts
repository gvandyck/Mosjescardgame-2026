// Bench v2: the display case in 12 looks, as level rewards (Gandalf, 26 Dec 2026: "make sure the cool ones (carbon), nature ones and
// museum are at the end of the 75 tiers", "deep space ... also at the end").
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore: plain .mjs helper
import { load, player, ROOT } from './flex-load.mjs';

const LEVELS: Record<string, number> = { 'case-table': 12, 'case-club': 28, 'case-jeweller': 42, 'case-champion': 54, 'case-museum': 62, 'case-carbon': 64,
  'case-grass': 66, 'case-land': 68, 'case-air': 70, 'case-water': 72, 'case-fire': 74, 'case-space': 75 };
const read = (f: string) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const run = (f: string, w: any) => new Function('window', 'globalThis', read(f))(w, w);
let g: any, S: any;
beforeEach(() => { ({ g } = load()); S = g.MosjesFlexShop; });

describe('the looks of the display case', () => {
  it('are 12 rewards, each on its level, and nothing that was on a level is gone', () => {
    const w: any = {}; run('js/app/level-track-config.js', w);
    const track = w.MosjesSinks.levelTrack, on: any = {};
    track.forEach((e: any) => { if (e.case) { on[e.case] = e.level; expect(e.caseName).toBe(S.item(e.case).name); expect(!!(e.coins || e.packs || e.mat)).toBe(true); } });
    expect(on).toEqual(LEVELS);
    S.items('case').forEach((x: any) => expect([x.id, x.minLevel, x.reward]).toEqual([x.id, LEVELS[x.id], true]));
  });
  it('each has a look, two pictures, and is known to the page that draws it', () => {
    const w: any = { document: {} }; run('js/app/case-styles.js', w);
    expect(Object.keys(w.MosjesCaseStyles.LOOKS).sort()).toEqual(Object.keys(LEVELS).sort());
    Object.keys(LEVELS).forEach((id) => ['', '-s'].forEach((e) => expect(fs.existsSync(path.join(ROOT, 'img/case', id + e + '.webp')), id + e).toBe(true)));
    expect(w.MosjesCaseStyles.known('case-gold"><script>')).toBe('');
    expect(w.MosjesCaseStyles.known('toString')).toBe('');
    expect(w.MosjesCaseStyles.dress('nothing')).toEqual({ cls: '', mat: '', bars: '' });
  });
  it('cannot be bought, only got; you put one on, and back to black', () => {
    const p = player({ coins: 1e6 });
    expect(S.get(p, 'case-table', { level: 99, now: 0 }).why).toBe('reward');
    expect(S.equip(p, 'case', 'case-table')).toBe(false);
    S.grant(p, 'case-table');
    expect(S.equip(p, 'case', 'mat-gym')).toBe(false);
    expect(S.equip(p, 'case', 'case-table')).toBe(true);
    expect(S.caseLook(p)).toBe('case-table');
    expect(S.state(p, 'case-table', { level: 12, now: 0 }).worn).toBe(true);
    expect(Object.keys((p.flex || {}).wear || {})).toEqual([]);   // firestore.rules refuse any new key in flex.wear
    expect(p.stats.case).toBe('case-table');
    expect(S.equip(p, 'case', '')).toBe(true);
    expect(S.caseLook(p)).toBe('');
    p.stats.case = 'case-space';                                   // one you don't have is never shown
    expect(S.caseLook(p)).toBe('');
  });
  it('Coert at level 38 gets the first two now, once, and keeps the rest to earn', () => {
    const src = ['js/app/level-rules.js', 'js/app/level-track-config.js', 'js/app/level-reward.js'];
    src.forEach((f) => run(f, g));
    g.MosjesPics = { matReady: () => true };
    g.MosjesLedger = { change: (q: any, n: number) => { q.coins += n; return true; } };
    const p = player({ coins: 0 });
    p.xp = { total: g.MosjesLevelRules.toReach(38), rewarded: 38, given: {} };
    expect(g.MosjesLevelReward.pay(p).cases).toEqual(['case-table', 'case-club']);
    expect(g.MosjesLevelReward.pay(p).cases).toBeUndefined();
    expect(S.owns(p, 'case-club')).toBe(true);
    expect(S.owns(p, 'case-jeweller')).toBe(false);
  });
});
