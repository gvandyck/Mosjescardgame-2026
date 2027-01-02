// Bench v2: Firewall (Gandalf, 19 Dec 2026: "Digital feels weak" → balance report option A).
// A Digital-only tool for 1 Energy: the Mosje it is on has no Weakness, so Physical attacks lose their +20 on it.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, deck, mos, board, inst } from './sets-load.mjs';

const hit = (s: any) => E.calcAttack(s, s.players[0].active, s.players[1].active, 0, { hits: 0 });
const weak = (c: any) => { const p = c.parts.find(([l]: any) => l === 'weak'); return p ? p[1] : undefined; };

describe('Firewall', () => {
  it('card data: Digital-only Tool · Gear, free (2 Jan 2027), the approved text', () => {
    const c = deck.cards.find((x: any) => x.id === 'firewall');
    expect([c.kind, c.subtype, c.cost, c.onlyType, c.text]).toEqual(['piecie', 'Tool · Gear', 0, 'Digital', 'Attach to a Digital Mosje: it has no Weakness.']);
  });
  it('a Physical attack on a Digital Mosje gets +20 without it', () => {
    expect(weak(hit(board({ active: mos('alyssa-bulldozer', ['P', 'P']) }, { active: mos('coert-tech-savant') })))).toBe(20);
  });
  it('no +20 on a Digital Mosje with Firewall', () => {
    const c = hit(board({ active: mos('alyssa-bulldozer', ['P', 'P']) }, { active: mos('coert-tech-savant', [], 0, ['firewall']) }));
    expect(weak(c)).toBe(undefined);
    expect(c.total).toBe(40);
  });
  it('only fits a Digital Mosje', () => {
    expect(E.toolFits(mos('coert-tech-savant'), inst('firewall'))).toBe(true);
    expect(E.toolFits(mos('alyssa-bulldozer'), inst('firewall'))).toBe(false);
  });
  it('Gamekamer plays 1 Firewall instead of Jantje Jantje; it is in the Frosty Booster', () => {
    const gk = deck.decks.find((d: any) => d.id === 'gamekamer').cards;
    expect([gk.firewall, gk['jantje-jantje']]).toEqual([1, undefined]);
    // @ts-ignore
    const packs = globalThis.MOSJES_PACKS;
    if (packs) expect(packs.packs.find((p: any) => p.id === 'frosty').cards).toContain('firewall');
  });
});
