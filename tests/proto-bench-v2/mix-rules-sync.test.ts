// The database rules know the number of the current Daily Deals mix: it must be the one in the game's config.
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

describe('deals mix: rules and config agree', () => {
  it('mixFloor() in firestore.rules is config.deals.mix', () => {
    const rules = readFileSync('prototypes/bench-v2/firestore.rules', 'utf8');
    const config = readFileSync('prototypes/bench-v2/js/market/config.js', 'utf8');
    expect(rules.match(/function mixFloor\(\) \{ return (\d+); \}/)![1]).toBe(config.match(/^\s*mix: (\d+),/m)![1]);
  });
});
