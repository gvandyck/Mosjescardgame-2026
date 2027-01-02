// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

const JEFF = () => mos('jeffrey-strongman');
const key = (s: any) => E.abilities(s, 0).find((a: any) => a.key === 'sleuteltje');
const press = (s: any) => E.apply(s, { type: 'ability', uid: key(s).uid, key: 'sleuteltje' });
describe('Sleuteltje Bijmaken is an ability', () => {
  const start = (deck = ['energy-physical', 'dumbbells', 'koksmes']) => board({ active: JEFF(), bench: [mos('aad-master-key')], deck }, { active: JEFF() });
  it('the card: an ability and one attack', () => {
    const d = E.def('aad-master-key');
    expect(d.ability).toBe('Sleuteltje Bijmaken. Once during your turn: search your deck for a tool and attach it to one of your Mosjes. Shuffle your deck.');
    expect(d.attacks.map((a: any) => a.name)).toEqual(['Op Slot']);
  });
  it('from de Bank: pick the tool, then the Mosje; it stays your turn; once per turn', () => {
    let s = press(start());
    expect(s.queue[0]).toMatchObject({ kind: 'sleuteltje', player: 0 });
    s = choose(s, s.players[0].deck.find((c: any) => c.id === 'dumbbells').uid);
    expect(s.queue[0]).toMatchObject({ kind: 'sleuteltje-mosje' });
    s = choose(s, s.players[0].bench[0].uid);
    expect(s.players[0].bench[0].tools.map((t: any) => t.id)).toEqual(['dumbbells']);
    expect(s.players[0].deck).toHaveLength(2);
    expect([s.current, s.flow]).toEqual([0, null]);
    expect(key(s)).toMatchObject({ ok: false, reason: 'Already used this turn' });
  });
  it('off when no tool in the deck fits', () => expect(key(start(['energy-physical']))).toMatchObject({ ok: false, reason: 'No tool in your deck fits' }));
});
describe('Turblow counts as 2 Energy', () => {
  const T = 'turblow', aad = (energy: string[]) => { const m = mos('aad-master-key'); m.energy = energy.map((id, i) => ({ uid: 'en' + i + id, id })); return m; };
  it('text; attaching asks nothing', () => {
    expect(E.def(T).text).toBe('Attach only to an Aad. This counts as 2 Energy.');
    let s = board({ active: aad([]), hand: [T], deck: ['koksmes'] }, { active: JEFF() });
    s = E.apply(s, { type: 'attach', uid: handUid(s, 0, T), target: s.players[0].active.uid });
    expect(s.queue).toHaveLength(0);
    expect(E.energyOn(s.players[0].active)).toBe(2);
  });
  it('pays both * of Op Slot, never the C', () => {
    const cost = E.def('aad-master-key').attacks[0].cost;
    expect(E.canPayAttack([{ id: T }, { id: 'energy-creative' }], cost)).toBe(true);
    expect(E.canPayAttack([{ id: T }, { id: T }], cost)).toBe(false);
  });
  it('pays a cost of 2 alone, and a retreat of 2', () => {
    let s = board({ active: aad([T]), bench: [JEFF()], hand: ['warm-kannetje-melk'] }, { active: JEFF() });
    expect(E.retreatInfo(s, 0)).toMatchObject({ ok: true, cost: 2 });
    s = play(s, 'warm-kannetje-melk', { pay: ['en0' + T] });
    expect(s.players[0].active.energy).toHaveLength(0);
    expect(log(s)).toMatch(/discards 2 Energy to pay/);
  });
  it('may pay a cost of 1 (the rest is lost), but nobody pays more cards than needed', () => {
    const s = board({ active: aad([T, 'energy-creative', 'energy-creative']), hand: ['super-saiyan-mos', 'warm-kannetje-melk'] }, { active: JEFF() });
    expect(play(s, 'super-saiyan-mos', { pay: ['en0' + T] }).players[0].active.energy).toHaveLength(2);
    expect(() => play(s, 'warm-kannetje-melk', { pay: ['en0' + T, 'en1energy-creative'] })).toThrow(/Pay exactly 2/);
    expect(() => play(s, 'warm-kannetje-melk', { pay: ['en1energy-creative'] })).toThrow(/Pay exactly 2/);
  });
  it('the bot pays 2 with it, and with no more than it needs', () => {
    const s = board({ active: aad([T, 'energy-creative']) }, { active: JEFF() });
    [1, 2, 3].forEach((n) => expect(E.paysExactly(E.payOptions(s, 0, 'all').filter((o: any) => B.pickPayment(s, 0, n, 'all').includes(o.uid)), n), 'cost ' + n).toBe(true));
  });
});
describe('Terras Aad: +20 for each tool on an Aad', () => {
  const terras = { place: { uid: 'pl', id: 'terras-aad', owner: 0 } };
  const dmg = (id: string, tools: string[], extra: any = terras) => { const s = board({ active: mos(id, ['C', 'C', 'C'], 0, tools) }, { active: mos('ming-natural') }, extra); return E.attackInfo(s, 0)[0].calc.total; };
  it('text and damage, 0 to 2 tools; only for an Aad', () => {
    expect(E.def('terras-aad').text).toBe('Attacks by your Aad do +20 for each tool attached to him.');
    expect([dmg('aad-master-key', []), dmg('aad-master-key', ['dumbbells']), dmg('aad-master-key', ['dumbbells', 'hawaiishirt'])]).toEqual([50, 70, 90]);
    expect(dmg('aad-master-key', ['dumbbells'], {})).toBe(50);
    expect(dmg('binti-sharp-tongue', ['dumbbells'])).toBe(40);
  });
  it('tools cost the full price again', () => {
    const s = board({ active: mos('aad-master-key'), hand: ['koksmes'] }, { active: JEFF() }, terras);
    expect(E.playInfo(s, 0, s.players[0].hand[0]).ok).toBe(false);
  });
});
