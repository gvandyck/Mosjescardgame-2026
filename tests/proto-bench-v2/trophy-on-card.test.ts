// Bench v2: which trophies are on your Profile card (Gandalf, 24 Dec 2026: "i wanna enable/disable trophies"). Until you choose, your 8
// highest tiers; you can show them all (26 Dec: "player wants to show ALL trophies"); friends see the same ones. Kept in p.stats, so the save rules need no change.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, it, expect, beforeEach } from 'vitest';
// @ts-ignore: plain .mjs helper
import { load, player, ROOT } from './flex-load.mjs';

let g: any, T: any;
beforeEach(() => {
  ({ g } = load()); T = g.MosjesTrophies;
  g.MosjesFlexShop = { worn: () => ({ pic: '', frame: '', sleeve: '', mat: '' }), banner: () => '', caseLook: () => '', item: () => null, slots: () => 3 };
  g.MosjesSave = { mode: 'local', cloud: null };
  g.Shell = {};
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/app/flex-share.js'), 'utf8'), g, { filename: 'flex-share.js' });
});
const NINE = { packs: 3, wins: 1, graded: 1, collection: 1, tycoon: 2, 'set-alyssa': 2, 'set-binti': 3, 'set-ming': 3, 'set-ronald': 3 };
const nine = () => player({ flex: { trophies: { ...NINE } } });
const friends = (p: any) => Object.keys(g.MosjesFlexShare.summary(p).trophies).sort();

describe('trophies on your card', () => {
  it('until you choose: the 8 highest, nothing stored, and friends see the same', () => {
    const p = nine();
    expect(T.shown(p)).toHaveLength(8);
    expect(T.shown(p)).not.toContain('collection');
    expect(friends(p)).toEqual([...T.shown(p)].sort());
    expect(p.stats.trophiesOn).toBeUndefined();
  });
  it('a ninth fits too, any trophy goes off, and friends see the same', () => {
    const p = nine();
    expect(T.setShown(p, 'collection', true)).toBe(true);
    expect(T.shown(p)).toHaveLength(9);
    expect(friends(p)).toEqual(Object.keys(NINE).sort());
    expect(T.setShown(p, 'wins', false)).toBe(true);
    expect(T.shown(p)).toContain('collection');
    expect(T.shown(p)).not.toContain('wins');
    expect(friends(p)).toEqual([...T.shown(p)].sort());
    expect(p.flex.trophies).toEqual(NINE);   // you keep them all
  });
  it('all off stays all off; a trophy you don’t have can’t be turned on', () => {
    const p = player({ flex: { trophies: { packs: 1 } } });
    T.setShown(p, 'packs', false);
    expect(T.shown(p)).toEqual([]);
    expect(T.setShown(p, 'wins', true)).toBe(false);
  });
  it('after you chose, a new trophy you pay for goes on the card, also as the ninth', () => {
    const p = player({ coins: 1e6, flex: { trophies: { graded: 1 } }, stats: { games: 0, wins: 5000, losses: 0 } });
    T.setShown(p, 'graded', false);
    expect(T.place(p, 'wins', 1).ok).toBe(true);
    expect(T.shown(p)).toEqual(['wins']);
    const q = player({ coins: 1e6, flex: { trophies: { ...NINE, toptier: 1, graded: 0 } }, stats: { games: 0, wins: 0, losses: 0, graded: 25 } });
    T.setAll(q, true);
    expect(T.shown(q)).toHaveLength(9);
    expect(T.place(q, 'graded', 1).ok).toBe(true);
    expect(T.shown(q)).toHaveLength(10);
  });
  it('show all: every trophy there is; off = your 8 highest again', () => {
    const p = player({ flex: { trophies: Object.fromEntries(g.MosjesTrophyRules.ids().map((id: string) => [id, 1])) } });
    expect(T.allShown(p)).toBe(false);
    T.setAll(p, true);
    expect(T.shown(p)).toEqual(g.MosjesTrophyRules.ids());
    expect(T.allShown(p)).toBe(true);
    expect(friends(p)).toEqual([...g.MosjesTrophyRules.ids()].sort());
    T.setAll(p, false);
    expect(T.shown(p)).toHaveLength(8);
    expect(p.stats.trophiesOn).toBeUndefined();
  });
});
