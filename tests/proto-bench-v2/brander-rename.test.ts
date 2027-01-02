// @ts-nocheck
// Gandalf, 2 Jan 2027: the card Aansteker is called Brander. The id stays 'aansteker', so decks, collections and slabs keep the card.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../../prototypes/bench-v2');
const read = (f: string) => fs.readFileSync(path.join(root, f), 'utf8');

describe('Aansteker is called Brander', () => {
  it('on the card, with the same id, number and text', () => {
    const c = JSON.parse(read('data/deck.json')).cards.find((x: any) => x.id === 'aansteker');
    expect(c).toMatchObject({ name: 'Brander', number: 130, text: 'After your Active takes damage from an attack: put 20 damage on the attacking Mosje.' });
    expect(read('js/deck.js')).toContain('"name": "Brander"');
  });
  it('in the battle log and the pop-up that offers it', () => {
    for (const f of ['js/deck.js', 'js/engine/react.js', 'js/ui/prompts.js']) {
      expect(read(f).replace(/snelle-art\/Aansteker\.png/g, ''), f).not.toContain('Aansteker');
    }
    expect(read('js/engine/react.js')).toContain("'Brander: 20 damage on '");
    expect(read('js/ui/prompts.js')).toContain("' Brander puts 20 damage on '");
  });
});
