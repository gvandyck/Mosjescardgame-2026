// Bench v2: five new playmats (Gandalf, 26 Dec 2026: "also add the Water and fire, space ones to playmat options, they rock").
// They come with your level near the end of the reward track; the coins that were on those levels stay.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore: plain .mjs helper
import { load, ROOT } from './flex-load.mjs';

const MATS: [string, string, number, number][] = [
  ['mat-nebula', 'Nebula', 56, 2500], ['mat-milky-way', 'Milky Way', 63, 3000], ['mat-galaxy', 'Galaxy', 71, 3500],
  ['mat-water', 'Water', 72, 3500], ['mat-fire', 'Fire', 74, 3500]];
const read = (f: string) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let g: any;
beforeEach(() => { ({ g } = load()); });

describe('the Water, Fire and space playmats', () => {
  it.each(MATS)('%s (%s) is a reward at level %i and that level keeps its coins', (id, name, level, coins) => {
    expect(g.MosjesFlexShop.item(id)).toMatchObject({ kind: 'mat', name, minLevel: level, reward: true });
    const track = new Function('window', read('js/app/level-track-config.js') + ';return window.MosjesSinks.levelTrack;')({});
    expect(track.filter((e: any) => e.mat === id)).toMatchObject([{ level, mat: id, name, coins }]);
  });
  it.each(MATS)('%s has its picture, its square and a place in the rules (playmat, profile picture and banner)', (id) => {
    expect(fs.existsSync(path.join(ROOT, '../../assets/mat-art', id + '.webp'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'img/pics', id + '.webp'))).toBe(true);
    expect(read('js/app/pics.js')).toContain("'assets/mat-art/" + id + ".webp'");
    const rules = read('firestore.rules');
    expect(rules.split("'" + id + "'").length - 1).toBe(2);
    expect(rules).toContain("'pic-" + id + "'");
  });
});
