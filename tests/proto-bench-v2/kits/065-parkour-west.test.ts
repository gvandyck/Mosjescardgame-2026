// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Grip-schoenen: a West’s retreat costs 0', () => {
  it('0 on every West, nothing on anyone else', () => {
    ['parkour-west', 'martin-precision-driver', 'martin-senor-west', 'fps-west'].forEach((id) => expect(E.retreatCost(mos(id, [], 0, ['grip-schoenen'])), id).toBe(0));
    expect(E.retreatCost(mos('coert-kasteluck', [], 0, ['grip-schoenen']))).toBe(2);
    expect(E.def('grip-schoenen').text).toBe('Attach to a West. His retreat costs 0.');
  });
});
