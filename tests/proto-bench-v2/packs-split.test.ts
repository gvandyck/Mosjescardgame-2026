// Bench v2: three boosters (Gandalf, 9 Dec 2026, docs/proto-bench-v2/PACKS-SPLIT-9-dec-2026.md): every card is in exactly one
// of Eclipse / Frosty (but Basic Energy and The Protector), Duure holds every card, and Basic Energy is in every pack.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const P = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/packs.json'), 'utf8'));
const deck = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/deck.json'), 'utf8'));
const pack = (id: string) => P.packs.find((p: any) => p.id === id);
const BASIC = ['energy-physical', 'energy-digital', 'energy-creative'];

describe('Three boosters', () => {
  it('Eclipse, Frosty and Duure, the Alt Art Booster (29 Dec), plus the free daily pack', () => {
    expect(P.packs.map((p: any) => [p.id, p.name, p.price, p.look || null])).toEqual([
      ['obby-crew', 'Eclipse Booster', 300, 'eclipse'], ['frosty', 'Frosty Booster', 300, 'frost'], ['duure', 'Duure Booster', 500, 'gold'],
      ['alt-art', 'Alt Art Booster', 500, 'alt'],
      ['free-weekly', 'Free Daily Pack', 0, null]]);
    expect(pack('duure').bestOf).toBe(2);
    expect(P.booster.flavour).toBeUndefined();
  });
  it('every card is in exactly one of Eclipse / Frosty (but Basic Energy and The Protector); Basic Energy in both', () => {
    const e = pack('obby-crew').cards, f = pack('frosty').cards;
    deck.cards.forEach((c: any) => {
      const n = [e, f].filter((l: string[]) => l.includes(c.id)).length;
      if (BASIC.includes(c.id)) expect(n, c.id).toBe(2);
      else if (c.foilOnly) expect(n, c.id).toBe(0);
      else expect(n, c.id + ' must be in exactly one pack').toBe(1);
    });
    expect(Math.abs(e.length - f.length)).toBeLessThanOrEqual(5);
  });
  it('Eclipse and Frosty are even (Gandalf, 20 Dec 2026): same size (at most 1 apart), same number of Mosjes', () => {
    const e = pack('obby-crew').cards, f = pack('frosty').cards;
    expect(Math.abs(e.length - f.length)).toBeLessThanOrEqual(1);
    const mosjes = (l: string[]) => deck.cards.filter((c: any) => c.kind === 'mosje' && l.includes(c.id)).length;
    expect(mosjes(e)).toBe(mosjes(f));
    expect(e).toContain('ff-haaltje-nemen');   // moved from Frosty on 20 Dec: a Substance, so with the Substances in Eclipse
  });
  it('Duure holds all cards (no list); a Mosje set stays whole in one pack', () => {
    expect(pack('duure').cards).toBeUndefined();
    const e = pack('obby-crew').cards;
    const friends = (list: string[]) => new Set(deck.cards.filter((c: any) => c.kind === 'mosje' && list.includes(c.id)).map((c: any) => c.friend || c.name));
    const fe = friends(e), ff = friends(pack('frosty').cards);
    fe.forEach((x) => expect(ff.has(x), x).toBe(false));
    ['Physical', 'Digital', 'Creative'].forEach((t) => ['obby-crew', 'frosty'].forEach((id) =>
      expect(deck.cards.some((c: any) => c.kind === 'mosje' && c.type === t && pack(id).cards.includes(c.id)), id + ' ' + t).toBe(true)));
  });
});
