// @ts-nocheck
// Gandalf, 2 Jan 2027: Gandoe (The Destroyer)'s attacks are called Jab (was Prikje) and Gekke highkick (was Lichten Uit). Only the names change.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../../prototypes/bench-v2');
const read = (f: string) => fs.readFileSync(path.join(root, f), 'utf8');
const files = (d: string): string[] => fs.readdirSync(path.join(root, d), { withFileTypes: true })
  .flatMap((e) => e.isDirectory() ? files(d + '/' + e.name) : e.name.endsWith('.js') ? [d + '/' + e.name] : []);

describe('Gandoe, The Destroyer: Jab and Gekke highkick', () => {
  it('on the card, with the same costs, damage and text', () => {
    const c = JSON.parse(read('data/deck.json')).cards.find((x: any) => x.id === 'gandoe-destroyer');
    expect(c.attacks).toEqual([
      { name: 'Jab', cost: ['P'], damage: 20 },
      { name: 'Gekke highkick', cost: ['P', 'P', '*'], damage: 90, text: 'Discard 1 Energy from this Mosje.' },
    ]);
  });
  it('the old names are gone from the game, so the engine and the bot know the new ones', () => {
    for (const f of files('js')) expect(read(f), f).not.toMatch(/Prikje|Lichten Uit/);
    expect(read('js/engine/attack.js')).toContain("case 'Gekke highkick'");
    expect(read('js/bot-value.js')).toContain("'Gekke highkick'");
  });
});
