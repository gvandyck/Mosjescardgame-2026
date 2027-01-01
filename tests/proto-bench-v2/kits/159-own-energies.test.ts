// Bench v2, every Mosje its own Energy (Gandalf, 30 Dec 2026): Perfect Shot for FPS West only, Glock 18C for FPS Coert,
// Hart van Goud for a Michelle. Through the real engine and the bot.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, choose, handUid, log } from '../sets-load.mjs';

const tank = (dmg = 0) => mos('jeffrey-strongman', [], dmg);
const attach = (s: any, id: string, target: string) => E.apply(s, { type: 'attach', uid: handUid(s, 0, id), target });
const targets = (s: any) => E.playInfo(s, 0, s.players[0].hand[0]).targets;

describe('Perfect Shot', () => {
  it('goes on FPS West only', () => {
    const s = board({ active: mos('fps-coert'), bench: [mos('fps-west')], hand: ['perfect-shot'] }, { active: tank() });
    expect(targets(s)).toEqual([s.players[0].bench[0].uid]);
  });
});

describe('Glock 18C (was One Deag)', () => {
  const field = (dmg = 0) => board({ active: mos('fps-west', ['D']), bench: [mos('fps-coert'), mos('flightsim-coert')], hand: ['one-deag'] }, { active: tank(dmg), bench: [mos('ming-natural')] });
  it('goes on FPS Coert only and puts 30 on their Active, also from de Bank', () => {
    let s = field(); const coert = s.players[0].bench[0];
    expect(targets(s)).toEqual([coert.uid]);
    s = attach(s, 'one-deag', coert.uid);
    expect([s.players[1].active.damage, s.players[1].bench[0].damage]).toEqual([30, 0]);
    expect(s.players[0].bench[0].energy.map((e: any) => e.id)).toEqual(['one-deag']);
    expect(log(s)).toMatch(/Glock 18C: Jeffrey.* takes 30 damage/);
  });
  it('can Knock Out, and pays for his Headshot', () => {
    let s = field(E.def('jeffrey-strongman').hp - 30); s = attach(s, 'one-deag', s.players[0].bench[0].uid);
    expect(s.players[0].ko).toHaveLength(1);
    let t = field(); t = attach(t, 'one-deag', t.players[0].bench[0].uid);
    t = E.apply(t, { type: 'ability', uid: t.players[0].bench[0].uid, pay: [t.players[0].bench[0].energy[0].uid] });
    expect(t.players[1].active.damage).toBe(100);   // 30 + Headshot 70 with a West
  });
  it('the bot attaches it to FPS Coert to finish their Active', () => {
    const s = field(E.def('jeffrey-strongman').hp - 30);
    expect(B.next(s, 0)).toMatchObject({ type: 'attach', target: s.players[0].bench[0].uid });
  });
});

describe('Hart van Goud', () => {
  const field = (bench: any[], her = 50) => board({ active: mos('michelle-iron-tuk', ['P'], her), bench, hand: ['hart-van-goud'] }, { active: tank() });
  const dmg = (s: any) => [s.players[0].active, ...s.players[0].bench].map((m: any) => m.damage);
  it('goes on a Michelle only; 40 off her and 40 off the hurt Gandoe', () => {
    let s = field([mos('gandoe-destroyer', [], 60), mos('gandoe-cloude-wizard')]);
    expect(targets(s)).toEqual([s.players[0].active.uid]);
    s = attach(s, 'hart-van-goud', s.players[0].active.uid);
    expect([dmg(s), s.queue.length]).toEqual([[10, 20, 0], 0]);
  });
  it('two hurt Gandoes: you pick', () => {
    let s = field([mos('gandoe-destroyer', [], 60), mos('gandoe-cloude-wizard', [], 30)]);
    s = attach(s, 'hart-van-goud', s.players[0].active.uid);
    expect(s.queue[0]).toMatchObject({ kind: 'hart-van-goud', from: 'field' });
    expect(B.answer(s, 0)).toMatchObject({ uid: s.players[0].bench[0].uid });
    s = choose(s, s.players[0].bench[1].uid);
    expect([dmg(s), s.flow]).toEqual([[10, 60, 0], null]);
  });
  it('works without a Gandoe, and Ronnie’s Kitchen adds 30', () => {
    let s = field([mos('ming-natural', [], 40)], 90);
    expect(dmg(attach(s, 'hart-van-goud', s.players[0].active.uid))).toEqual([50, 40]);
    s.place = { uid: 'z', id: 'ronnies-kitchen', owner: 1 };
    expect(dmg(attach(s, 'hart-van-goud', s.players[0].active.uid))).toEqual([20, 40]);
  });
  it('the bot keeps it until somebody is hurt', () => {
    const plan = (her: number) => { const s = board({ active: mos('michelle-iron-tuk', ['P', 'P'], her), hand: ['hart-van-goud'] }, { active: tank() }); return B.next(s, 0); };
    expect(plan(60)).toMatchObject({ type: 'attach' });
    expect(plan(0)?.type).not.toBe('attach');
  });
});
