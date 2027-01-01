// Bench v2, the FPS duo (30 Dec 2026): Headset, Airdrop, Perfect Shot, Tarkovia and Sniper, through the real engine and the bot.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, handUid, log } from '../sets-load.mjs';

const tank = () => mos('jeffrey-strongman');
const attach = (s: any, id: string, target: string) => E.apply(s, { type: 'attach', uid: handUid(s, 0, id), target });
const total = (s: any, att: any, def: any) => E.calcAttack(s, att, def, 0).total;

describe('Headset', () => {
  const field = (west: boolean) => {
    const s = board({ active: tank() }, { active: mos('fps-coert', [], 0, ['headset']), bench: west ? [mos('fps-west')] : [mos('ming-natural')] });
    return { s, att: s.players[0].active, coert: s.players[1].active, bench: s.players[1].bench[0] };
  };
  it('FPS Coert and FPS West both take 20 less while both are in play', () => {
    const a = field(true), bare = board({ active: tank() }, { active: mos('fps-coert'), bench: [mos('fps-west')] });
    expect(total(a.s, a.att, a.coert)).toBe(total(bare, bare.players[0].active, bare.players[1].active) - 20);
    expect(total(a.s, a.att, a.bench)).toBe(total(bare, bare.players[0].active, bare.players[1].bench[0]) - 20);
  });
  it('does nothing without FPS West', () => {
    const a = field(false), b = field(false); b.coert.tools = [];
    expect(total(a.s, a.att, a.coert)).toBe(total(b.s, b.att, b.coert));
  });
  it('goes on FPS Coert only, not on another Coert', () => {
    const s = board({ active: mos('flightsim-coert', ['D']), bench: [mos('fps-coert')], hand: ['headset'] }, { active: tank() });
    expect(E.playInfo(s, 0, s.players[0].hand[0]).targets).toEqual([s.players[0].bench[0].uid]);
    s.players[0].bench = [];
    expect(E.playInfo(s, 0, s.players[0].hand[0])).toMatchObject({ ok: false, reason: 'No FPS Coert has room for it' });
  });
});

describe("Airdrop (FPS Coert's own Energy since 1 Jan 2027)", () => {
  const field = (deck: string[], active = 'fps-west') => board({ active: mos(active), bench: [mos('fps-coert'), mos('flightsim-coert')], hand: ['airdrop'], deck }, { active: tank() });
  const ids = (s: any) => s.players[0].hand.map((c: any) => c.id).sort();
  it('goes on FPS Coert only and brings a tool of your choice from your deck', () => {
    let s = field(['energy-digital', 'glock-18c', 'dumbbells', 'perfect-shot']); const coert = s.players[0].bench[0];
    expect(E.playInfo(s, 0, s.players[0].hand[0]).targets).toEqual([coert.uid]);
    s = attach(s, 'airdrop', coert.uid);
    expect(s.queue[0]).toMatchObject({ kind: 'airdrop' }); expect(s.queue[0].options).toHaveLength(2);
    s = choose(s, s.players[0].deck.find((c: any) => c.id === 'glock-18c').uid);
    expect(ids(s)).toEqual(['glock-18c']);
    expect([s.flow, s.queue.length, s.players[0].deck.length, s.players[0].bench[0].energy.map((e: any) => e.id)]).toEqual([null, 0, 3, ['airdrop']]);
  });
  it('without a tool in the deck it is just an Energy, and the turn goes on', () => {
    let s = field(['energy-digital', 'perfect-shot']); s = attach(s, 'airdrop', s.players[0].bench[0].uid);
    expect([ids(s), s.flow, s.queue.length, s.players[0].bench[0].energy.length]).toEqual([[], null, 0, 1]);
  });
});

describe('Perfect Shot', () => {
  const field = (bench: any[]) => board({ active: mos('fps-west', ['D']), bench: [mos('parkour-west')], hand: ['perfect-shot'] }, { active: tank(), bench });
  it('goes on an FPS Mosje only and pays any part of a cost', () => {
    const s = field([]);
    expect(E.playInfo(s, 0, s.players[0].hand[0]).targets).toEqual([s.players[0].active.uid]);
    expect(E.canPayAttack(attach(s, 'perfect-shot', s.players[0].active.uid).players[0].active.energy, ['D', '*'])).toBe(true);
  });
  it('puts 30 on the Mosje you pick on de Bank', () => {
    let s = field([mos('ming-natural'), mos('youri-speedrunner')]);
    s = attach(s, 'perfect-shot', s.players[0].active.uid);
    expect(s.queue[0]).toMatchObject({ kind: 'perfect-shot', from: 'field' });
    s = choose(s, s.players[1].bench[1].uid);
    expect(s.players[1].bench.map((m: any) => m.damage)).toEqual([0, 30]);
    expect([s.flow, s.phase]).toEqual([null, 'main']);
  });
  it('one on de Bank: no question, and it can Knock Out', () => {
    let s = field([mos('ming-natural', [], E.def('ming-natural').hp - 30)]);
    s = attach(s, 'perfect-shot', s.players[0].active.uid);
    expect([s.queue.length, s.players[1].bench.length, s.players[0].ko.length]).toEqual([0, 0, 1]);
  });
  it('does nothing when de Bank is safe', () => {
    let s = field([mos('ming-natural')]); s.place = { uid: 'z', id: 'zo-is-natuur', owner: 1 };
    s = attach(s, 'perfect-shot', s.players[0].active.uid);
    expect([s.queue.length, s.players[1].bench[0].damage]).toEqual([0, 0]);
  });
});

describe('Tarkovia: Factory', () => {
  const field = (active: any, id = 'tarkovia') => board({ active, bench: [mos('fps-coert')] }, { active: tank() }, { place: { uid: 'pl', id, owner: 1 } });
  const round = (s: any) => { s = E.apply(s, { type: 'endTurn' }); return E.apply(s, { type: 'endTurn' }); };
  it('10 damage and +20 for your Active FPS Mosje at the end of your turn, whoever played the Place', () => {
    const s0 = field(mos('fps-west', ['D', 'D'])), before = total(s0, s0.players[0].active, s0.players[1].active), s = round(s0);
    expect(s.players[0].active.damage).toBe(10);
    expect(s.players[0].bench[0].damage).toBe(0);
    expect(total(s, s.players[0].active, s.players[1].active)).toBe(before + 20);
  });
  it('after 3 times: +60 for good, no damage left, and it stops', () => {
    let s = field(mos('fps-west', ['D', 'D'], 20)); const before = total(s, s.players[0].active, s.players[1].active);
    s = round(round(s)); expect(s.players[0].active.damage).toBe(40);
    s = round(s); expect(s.players[0].active.damage).toBe(0);
    s = round(s); expect(s.players[0].active.damage).toBe(0);
    s.place = null;
    expect(total(s, s.players[0].active, s.players[1].active)).toBe(before + 60);
  });
  it('can Knock Out, also the third time; another West gets nothing', () => {
    const last = mos('fps-west', [], E.def('fps-west').hp - 10); last.raids = 2;
    const s = E.apply(field(last), { type: 'endTurn' });
    expect(s.players[1].ko.map((m: any) => m.id)).toEqual(['fps-west']);
    expect(round(field(mos('parkour-west'))).players[0].active.damage).toBe(0);
  });
});

describe('Tarkovia: Woods', () => {
  const field = (active: any, id = 'tarkovia-woods') => board({ active, bench: [mos('fps-west')] }, { active: mos('fps-west', ['D', 'D']) }, { place: { uid: 'pl', id, owner: 1 } });
  const round = (s: any) => { s = E.apply(s, { type: 'endTurn' }); return E.apply(s, { type: 'endTurn' }); };
  const taken = (s: any) => total(s, mos('gandoe-destroyer', ['P', 'P', 'P']), s.players[0].active);
  it('10 damage and 10 less from attacks for your Active FPS Mosje at the end of your turn', () => {
    for (const id of ['fps-coert', 'fps-west']) {
      const s0 = field(mos(id)), before = taken(s0), s = round(s0);
      expect(s.players[0].active.damage).toBe(10);
      expect(s.players[0].bench[0].damage).toBe(0);
      expect(taken(s)).toBe(before - 10);
    }
  });
  it('after 3 times: 30 less for good, no damage left, and it stops', () => {
    let s = field(mos('fps-west', [], 20)); const before = taken(s);
    s = round(round(s)); expect(s.players[0].active.damage).toBe(40);
    s = round(s); expect(s.players[0].active.damage).toBe(0);
    s = round(s); expect(s.players[0].active.damage).toBe(0);
    s.place = null;
    expect(taken(s)).toBe(before - 30);
  });
  it('each map counts on its own: after Factory a Mosje can still go into Woods, and keeps both', () => {
    let s = field(mos('fps-west', ['D', 'D']), 'tarkovia'); const hit = total(s, s.players[0].active, s.players[1].active), before = taken(s);
    s = round(round(round(s))); s.place = { uid: 'pl2', id: 'tarkovia-woods', owner: 0 }; s = round(s);
    expect(total(s, s.players[0].active, mos('ming-natural')) - total(s, mos('fps-west', ['D', 'D']), mos('ming-natural'))).toBeGreaterThanOrEqual(60);
    expect(taken(s)).toBe(before - 10); expect(hit).toBeGreaterThan(0);
  });
  it('Labs: 10 damage, then draw 1 card each time; after 3 times no damage left and it stops', () => {
    for (const id of ['fps-coert', 'fps-west']) {
      let s = field(mos(id, [], 20), 'tarkovia-labs'); const hand = s.players[0].hand.length, left = E.hpLeft(s.players[0].active);
      s = E.apply(s, { type: 'endTurn' });
      expect([s.players[0].hand.length, E.hpLeft(s.players[0].active), s.players[0].active.labs]).toEqual([hand + 1, left - 10, 1]);
      expect(log(s)).toMatch(/Tarkovia: Labs: FPS (Coert|West) takes 10 damage and .+ draws 1/);
      s = field(mos(id, [], 20), 'tarkovia-labs'); s.players[0].active.labs = 2;
      s = E.apply(s, { type: 'endTurn' }); expect([s.players[0].active.labs, s.players[0].active.damage]).toEqual([3, 0]);
      s = field(mos(id, [], 20), 'tarkovia-labs'); s.players[0].active.labs = 3;
      const h = s.players[0].hand.length; s = E.apply(s, { type: 'endTurn' });
      expect([s.players[0].hand.length, s.players[0].active.damage]).toEqual([h, 20]);
    }
    const last = mos('fps-west', [], E.def('fps-west').hp - 10), s = field(last, 'tarkovia-labs'), h = s.players[0].hand.length, a = E.apply(s, { type: 'endTurn' });
    expect(a.players[1].ko.map((m: any) => m.id)).toEqual(['fps-west']); expect(a.players[0].hand.length).toBe(h);   // he didn't survive: no card
    const gain = (id: string) => { const g = board({ active: mos(id), hand: ['tarkovia-labs'] }, { active: tank() }); return B.placeGain(g, 0, g.players[0].hand[0]); };
    expect(gain('fps-west')).toBeGreaterThan(0); expect(gain('parkour-west')).toBeLessThanOrEqual(0);
  });
  it('Icebreaker: 10 damage, then 20 more HP each time; after 3 times +60 for good and no damage left', () => {
    for (const id of ['fps-coert', 'fps-west']) {
      let s = field(mos(id, [], 20), 'tarkovia-icebreaker'); const hp = E.maxHp(s.players[0].active), left = E.hpLeft(s.players[0].active);
      s = round(s);
      expect([E.maxHp(s.players[0].active), E.hpLeft(s.players[0].active)]).toEqual([hp + 20, left + 10]);
      expect(log(s)).toMatch(/Tarkovia: Icebreaker: FPS (Coert|West) takes 10 damage and now has \+20 HP/);
      s = round(round(round(s))); s.place = null;
      expect([E.maxHp(s.players[0].active), s.players[0].active.damage]).toEqual([hp + 60, 0]);
    }
    const last = mos('fps-west', [], E.def('fps-west').hp - 10);
    expect(E.apply(field(last, 'tarkovia-icebreaker'), { type: 'endTurn' }).players[1].ko.map((m: any) => m.id)).toEqual(['fps-west']);
    const gain = (id: string) => { const s = board({ active: mos(id), hand: ['tarkovia-icebreaker'] }, { active: tank() }); return B.placeGain(s, 0, s.players[0].hand[0]); };
    expect(gain('fps-west')).toBeGreaterThan(0); expect(gain('parkour-west')).toBeLessThanOrEqual(0);
  });
  it('another West gets nothing; the log names the map; the bot plays it with an FPS Mosje as Active only', () => {
    expect(round(field(mos('parkour-west'))).players[0].active.damage).toBe(0);
    expect(log(E.apply(field(mos('fps-west')), { type: 'endTurn' }))).toMatch(/Tarkovia: Woods: FPS West takes 10 damage, and attacks do 10 less to him/);
    const gain = (id: string) => { const s = board({ active: mos(id), hand: ['tarkovia-woods'] }, { active: tank() }); return B.placeGain(s, 0, s.players[0].hand[0]); };
    expect(gain('fps-coert')).toBeGreaterThan(0);
    expect(gain('parkour-west')).toBeLessThanOrEqual(0);
  });
});

describe('Sniper', () => {
  const field = (tools: string[]) => board({ active: mos('fps-west', ['D', 'D'], 0, tools) }, { active: tank(), bench: [mos('gandoe-destroyer'), mos('ming-natural')] });
  it('Flank puts 40 on de Bank instead of 30 (1 Jan 2027: was 60); the hit on the Active stays the same', () => {
    const hit = (tools: string[]) => { const s = field(tools), f = attack(s, 0, { target: s.players[1].bench[0].uid }); return [f.players[1].active.damage, f.players[1].bench[0].damage]; };
    expect(hit([])[1]).toBe(30);
    expect(hit(['sniper'])).toEqual([hit([])[0], 40]);
  });
  it('goes on FPS West only', () => {
    const s = board({ active: mos('parkour-west', ['D']), bench: [mos('fps-west')], hand: ['sniper'] }, { active: tank() });
    expect(E.playInfo(s, 0, s.players[0].hand[0]).targets).toEqual([s.players[0].bench[0].uid]);
    s.players[0].bench = [];
    expect(E.playInfo(s, 0, s.players[0].hand[0])).toMatchObject({ ok: false, reason: 'No FPS West has room for it' });
  });
  it('the bot: worth more with somebody on their Bank, and it plays it on FPS West', () => {
    const gain = (bench: any[]) => { const s = board({ active: mos('fps-west', ['D', 'D']), hand: ['sniper'] }, { active: tank(), bench }); return B.toolGain(s, 0, s.players[0].hand[0], s.players[0].active, null); };
    expect(gain([mos('ming-natural')])).toBeGreaterThan(gain([]));
    const s = board({ active: mos('fps-west', ['D', 'D', 'D', 'D']), hand: ['sniper'] }, { active: tank(), bench: [mos('ming-natural')] });
    expect(B.piecieMove(s, 0)).toMatchObject({ type: 'play', target: s.players[0].active.uid });
  });
});

describe('Glock 18C (1 Jan 2027, Gandalf: "gun needs to be tool")', () => {
  const field = (id: string, tools: string[]) => board({ active: mos(id, ['D', 'D', 'D'], 0, tools) }, { active: tank() });
  it('FPS Coert does 90 with Rush B instead of 60', () => {
    const hit = (tools: string[]) => { const s = field('fps-coert', tools); return total(s, s.players[0].active, s.players[1].active); };
    expect(hit(['glock-18c'])).toBe(hit([]) + 30);
  });
  it('goes on FPS Coert only', () => {
    const s = board({ active: mos('fps-west', ['D']), bench: [mos('fps-coert'), mos('flightsim-coert')], hand: ['glock-18c'] }, { active: tank() });
    expect(E.playInfo(s, 0, s.players[0].hand[0]).targets).toEqual([s.players[0].bench[0].uid]);
  });
  it('the bot plays it on him', () => {
    const s = board({ active: mos('fps-coert', ['D', 'D', 'D', 'D']), hand: ['glock-18c'] }, { active: tank() });
    expect(B.piecieMove(s, 0)).toMatchObject({ type: 'play', target: s.players[0].active.uid });
  });
});

describe('AS Val (1 Jan 2027): the silenced gun', () => {
  const field = (tools: string[], id = 'fps-coert') => board({ active: mos(id, ['D', 'D', 'D'], 0, tools) }, { active: mos('jeffrey-strongman', ['D', 'D']), hand: ['protector'] });
  it('his attacks do +20', () => {
    const hit = (tools: string[]) => { const s = field(tools); return total(s, s.players[0].active, s.players[1].active); };
    expect(hit(['as-val'])).toBe(hit([]) + 20);
  });
  it('they can’t play Snelle while he attacks; without it they can', () => {
    const asked = (tools: string[]) => E.apply(field(tools), { type: 'attack', index: 0 }).queue.some((q: any) => q.type === 'react');
    expect([asked([]), asked(['glock-18c']), asked(['as-val'])]).toEqual([true, true, false]);
  });
  it('their Snelle still work outside his attack', () => {
    let s = board({ active: mos('fps-coert', ['D', 'D', 'D'], 0, ['as-val']), hand: ['te-hard-gaan'] }, { active: mos('jeffrey-strongman', ['D', 'D']), hand: ['jensen'] });
    s = E.apply(s, { type: 'play', uid: handUid(s, 0, 'te-hard-gaan'), target: s.players[0].active.uid, pay: E.def('te-hard-gaan').cost ? [s.players[0].active.energy[0].uid] : [] });
    expect(s.queue.some((q: any) => q.type === 'react' && q.player === 1)).toBe(true);
  });
  it('goes on FPS Coert only, and the bot plays it on him', () => {
    const s = board({ active: mos('fps-west', ['D']), bench: [mos('fps-coert'), mos('flightsim-coert')], hand: ['as-val'] }, { active: tank() });
    expect(E.playInfo(s, 0, s.players[0].hand[0]).targets).toEqual([s.players[0].bench[0].uid]);
    const t = board({ active: mos('fps-coert', ['D', 'D', 'D', 'D']), hand: ['as-val'] }, { active: tank() });
    expect(B.piecieMove(t, 0)).toMatchObject({ type: 'play', target: t.players[0].active.uid });
  });
});

describe('Red Rebel (1 Jan 2027, Gandalf: self-defence, damage back)', () => {
  const field = (tools: string[], id = 'fps-west', dmg = 0) => board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { active: mos(id, [], dmg, tools), bench: [mos('ming-natural')] });
  const back = (s: any) => attack(s, 0).players[0].active.damage;
  it('an attack that damages FPS West puts 30 on the attacker; without it nothing', () => {
    expect([back(field([])), back(field(['red-rebel']))]).toEqual([0, 30]);
  });
  it('also when the attack Knocks him Out', () => { expect(back(field(['red-rebel'], 'fps-west', 100))).toBe(30); });
  it('his retreat costs what it always costs', () => { expect(E.retreatCost(mos('fps-west', [], 0, ['red-rebel']))).toBe(1); });
  it('goes on FPS West only, and the bot sees what it brings', () => {
    const s = board({ active: mos('parkour-west', ['D']), bench: [mos('fps-west'), mos('fps-coert')], hand: ['red-rebel'] }, { active: tank() });
    expect(E.playInfo(s, 0, s.players[0].hand[0]).targets).toEqual([s.players[0].bench[0].uid]);
    expect(B.toolGain(s, 0, s.players[0].hand[0], s.players[0].bench[0], null)).toBeGreaterThan(0);
  });
});

describe('The bot and the FPS duo', () => {
  it('plays the Headset on FPS Coert', () => {
    const s = board({ active: mos('fps-coert', ['D', 'D', 'D', 'D']), bench: [mos('fps-west')], hand: ['headset'] }, { active: tank() });
    expect(B.piecieMove(s, 0)).toMatchObject({ type: 'play', target: s.players[0].active.uid });
  });
  it('Airdrop: picks the tool that does most for its Mosjes', () => {
    let s = board({ active: mos('fps-coert', ['D', 'D']), hand: ['airdrop'], deck: ['red-rebel', 'glock-18c', 'energy-digital'] }, { active: tank() });
    s = attach(s, 'airdrop', s.players[0].active.uid); s = E.apply(s, B.answer(s, 0));
    expect(s.players[0].hand.map((c: any) => c.id)).toEqual(['glock-18c']);
  });
  it('Perfect Shot: finishes the Mosje it can Knock Out', () => {
    let s = board({ active: mos('fps-west', ['D']), hand: ['perfect-shot'] }, { active: tank(), bench: [mos('ming-natural'), mos('youri-speedrunner', [], E.def('youri-speedrunner').hp - 20)] });
    s = attach(s, 'perfect-shot', s.players[0].active.uid);
    expect(B.answer(s, 0)).toMatchObject({ uid: s.players[1].bench[1].uid });
  });
  it('Tarkovia: plays it with an FPS Mosje as Active, not without', () => {
    const gain = (id: string) => { const s = board({ active: mos(id), hand: ['tarkovia'] }, { active: tank() }); return B.placeGain(s, 0, s.players[0].hand[0]); };
    expect(gain('fps-west')).toBeGreaterThan(0);
    expect(gain('parkour-west')).toBeLessThanOrEqual(0);
  });
  it('the log names what happened', () => {
    const s = E.apply(board({ active: mos('fps-west') }, { active: tank() }, { place: { uid: 'pl', id: 'tarkovia', owner: 0 } }), { type: 'endTurn' });
    expect(log(s)).toMatch(/Tarkovia: Factory: FPS West takes 10 damage and his attacks do \+20/);
  });
});
