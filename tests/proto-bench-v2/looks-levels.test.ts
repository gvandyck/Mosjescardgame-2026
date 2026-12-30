// Bench v2: the level Looks shows for a reward (sinks-config.js) is the level the reward track gives it at (level-track-config.js).
import { it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { load, ROOT } from './flex-load.mjs';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

it('every reward says the level it really comes at', () => {
  const { g } = load();
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/app/level-track-config.js'), 'utf8'), g, { filename: 'level-track-config.js' });
  const track: Record<string, number> = {};
  g.MosjesSinks.levelTrack.forEach((e: any) => { if (e.mat) track[e.mat] = e.level; if (e.case) track[e.case] = e.level; if (e.frame) track[e.frame] = e.level; });
  const items = g.MosjesSinks.flex.items;
  const rewards = Object.keys(items).filter((id) => items[id].reward);
  expect(rewards.length).toBeGreaterThan(30);
  expect(Object.fromEntries(rewards.map((id) => [id, items[id].minLevel]))).toEqual(Object.fromEntries(rewards.map((id) => [id, track[id]])));
});
