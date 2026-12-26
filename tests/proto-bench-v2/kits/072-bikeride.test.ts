// Bench v2: Bikeride, Youri's own Special Energy (Gandalf, 26 Dec 2026: "Card name simply Bikeride"), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, attack, choose, handUid, log } from '../sets-load.mjs';

const YOURI = 'youri-speedrunner';
const start = (youri: any = mos(YOURI, ['D']), active: any = mos('jeffrey-strongman'), extra: any = {}) =>
  board({ active, bench: [youri, mos('dj-8020')], hand: ['bikeride'], ...extra }, { active: mos('jeffrey-strongman') });
const ride = (s: any, uid = s.players[0].bench[0].uid) => E.apply(s, { type: 'attach', uid: handUid(s, 0, 'bikeride'), target: uid });

describe('Bikeride', () => {
  it('the card: a Special Energy only for a Youri, #154', () => {
    expect(E.def('bikeride')).toMatchObject({ number: 154, kind: 'energy', energy: 'special', limit: 2, onlyFriend: ['Youri'],
      text: 'Attach only to a Youri. When you attach this to him on de Bank: you may switch him with your Active.' });
    const s = start();
    expect(E.playInfo(s, 0, s.players[0].hand[0]).targets).toEqual([s.players[0].bench[0].uid]);
  });
  it('from de Bank to Active: World Record Run gets its +30, and it is not a retreat', () => {
    const s0 = start(), [youri] = s0.players[0].bench, old = s0.players[0].active;
    let s = ride(s0);
    expect(s.queue[0]).toMatchObject({ type: 'choose', kind: 'bikeride', optional: true, options: [youri.uid] });
    s = choose(s, youri.uid);
    expect(s.players[0].active.uid).toBe(youri.uid);
    expect(s.players[0].bench[0].uid).toBe(old.uid);
    expect(s.players[0].retreated).toBeFalsy();
    expect([s.flow, s.queue.length]).toEqual([null, 0]);
    expect(attack(s, 0).players[1].active.damage).toBe(50);
    expect(log(s)).toMatch(/Bikeride: Youri/);
  });
  it('you may leave him on de Bank; the Energy stays on him', () => {
    const s0 = start(), old = s0.players[0].active.uid, s = choose(ride(s0), null);
    expect(s.players[0].active.uid).toBe(old);
    expect(s.players[0].bench[0].energy.map((e: any) => e.id)).toContain('bikeride');
    expect(s.flow).toBe(null);
  });
  it('on a Youri that is your Active already: no question', () => {
    const s0 = start(mos('dj-8020'), mos(YOURI, ['D'])), s = ride(s0, s0.players[0].active.uid);
    expect([s.flow, s.queue.length]).toEqual([null, 0]);
  });
  it('Youri’s Beta draws for it', () => {
    const s0 = start(mos(YOURI, ['D'], 0, ['youris-beta'])), n = s0.players[0].deck.length;
    expect(choose(ride(s0), s0.players[0].bench[0].uid).players[0].deck.length).toBe(n - 1);
  });
  it('the bot rides when Youri does more than its Active, and keeps a better Active', () => {
    const go = (s: any) => B.next(ride(s), 0);
    const weak = start();
    expect(go(weak)).toMatchObject({ type: 'choose', uid: weak.players[0].bench[0].uid });
    expect(go(start(mos(YOURI), mos('gandoe-destroyer', ['P', 'P', 'P'])))).toMatchObject({ type: 'choose', uid: null });
  });
});
