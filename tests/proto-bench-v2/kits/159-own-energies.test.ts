// Bench v2, every Mosje its own Energy (Gandalf, 30 Dec 2026): Perfect Shot for FPS West only, Airdrop for FPS Coert (in 154-fps-duo.test.ts),
// Hart van Goud for a Michelle. Through the real engine and the bot.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, handUid, log } from '../sets-load.mjs';

const tank = (dmg = 0) => mos('jeffrey-strongman', [], dmg);
const attach = (s: any, id: string, target: string) => E.apply(s, { type: 'attach', uid: handUid(s, 0, id), target });
const targets = (s: any) => E.playInfo(s, 0, s.players[0].hand[0]).targets;

describe('Perfect Shot', () => {
  it('goes on FPS West only', () => {
    const s = board({ active: mos('fps-coert'), bench: [mos('fps-west')], hand: ['perfect-shot'] }, { active: tank() });
    expect(targets(s)).toEqual([s.players[0].bench[0].uid]);
  });
});

describe('Hart van Goud', () => {
  const field = (her = 50, place?: string) => { const s = board({ active: mos('michelle-iron-tuk', ['P'], her), bench: [mos('gandoe-destroyer', [], 60)], hand: ['hart-van-goud'] }, { active: tank() }); if (place) s.place = { uid: 'z', id: place, owner: 1 }; return s; };
  const dmg = (s: any) => [s.players[0].active, ...s.players[0].bench].map((m: any) => m.damage);
  it('goes on a Michelle only and heals 40 off her, not off a Gandoe (1 Jan 2027)', () => {
    let s = field(); expect(targets(s)).toEqual([s.players[0].active.uid]);
    s = attach(s, 'hart-van-goud', s.players[0].active.uid);
    expect([dmg(s), s.queue.length, s.flow]).toEqual([[10, 60], 0, null]);
    const k = field(90, 'ronnies-kitchen');
    expect(dmg(attach(k, 'hart-van-goud', k.players[0].active.uid))).toEqual([20, 60]);
  });
  it('while attached she takes 20 less damage from attacks, two of them still 20', () => {
    const hit = (energy: string[]) => { const s = board({ active: tank() }, { active: mos('michelle-iron-tuk', energy) }); return E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total; };
    expect(hit(['hart-van-goud'])).toBe(hit([]) - 20);
    expect(hit(['hart-van-goud', 'hart-van-goud'])).toBe(hit([]) - 20);
  });
  it('the bot would rather heal with it than waste it', () => {
    const plan = (her: number) => { const s = board({ active: mos('michelle-iron-tuk', ['P', 'P'], her), hand: ['hart-van-goud'] }, { active: tank() }); return B.next(s, 0); };
    expect(plan(60)).toMatchObject({ type: 'attach' });
    expect(plan(0)?.type).not.toBe('attach');
  });
});
