// Bench v2: every small number on a non-Mosje card is 3× (Gandalf, 18 Dec 2026: "any card adding 10 is so useless when
// attacks do 50"). Extra attack damage, less damage taken and direct damage from Tools, Special Energy, Places, Piecies,
// Substances and Snelle: +10 → +30, +20 → +60, 10 less → 30 less, 20 damage → 60. Self-damage, costs and limits stay.
// Tuned after the 1,000-game sim (Gandalf, 18 Dec): Te Hard Gaan, Super Saiyan Mos, Koksmes and Coert's Bong 2×,
// the Pets 2× (their friend 30 less), Brander unchanged (20) — all-3× made Sterke Jongens win 77% vs Obby Crew.
// Mosjes' own attacks and abilities are not touched. Each card runs on the real engine and its text names the same number.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, mos, board, play, attack, respond, withDice, handUid } from './sets-load.mjs';

const FOE = () => mos('jeffrey-maple');                      // Digital, 130 HP, weak to Physical
const text = (id: string) => E.def(id).text;
/* The number a labelled part adds (+) or takes off (−) in player 0's attack on player 1's Active. */
const part = (s: any, label: string, idx = 0) => {
  const c = E.calcAttack(s, s.players[0].active, s.players[1].active, idx, { hits: 0 });
  const hit = c.parts.find(([l]: any) => l.indexOf(label) === 0);
  return hit ? hit[1] : undefined;
};
/* Player 1's Active attacks player 0's (opponent's attack, for the "less damage" side). */
const hitBy = (s: any, label: string) => {
  const c = E.calcAttack(s, s.players[1].active, s.players[0].active, 0, { hits: 0 });
  const hit = c.parts.find(([l]: any) => l.indexOf(label) === 0);
  return hit ? hit[1] : undefined;
};
const place = (id: string) => ({ place: { uid: 'pl', id, owner: 0 } });
/* Play a Piecie and pay its cost with the Active's attached Energy (costs stay what they were). */
const paid = (s: any, id: string, extra = {}) => play(s, id, { pay: s.players[s.current].active.energy.slice(0, E.def(id).cost).map((e: any) => e.uid), ...extra });

describe('(a) extra attack damage is 3× (18 Dec 2026), a few 2×', () => {
  it('Te Hard Gaan: +40 this turn (2×), still 10 on itself', () => {
    const s = play(board({ active: mos('gandoe-destroyer'), hand: ['te-hard-gaan'] }, { active: FOE() }), 'te-hard-gaan');
    expect([part(s, 'Te Hard Gaan'), s.players[0].active.damage]).toEqual([40, 10]);
    expect(text('te-hard-gaan')).toBe("Your Active's attacks do +40 this turn. Put 10 damage on it.");
  });
  it('Super Saiyan Mos: +60 (2×)', () => {
    const s = paid(board({ active: mos('gandoe-destroyer', ['P', 'P', 'P']), hand: ['super-saiyan-mos'] }, { active: FOE() }), 'super-saiyan-mos');
    expect(part(s, 'Super Saiyan Mos')).toBe(60);
    expect(text('super-saiyan-mos')).toBe("Your Active's attacks do +60 this turn.");
  });
  it('Sloepoe: +60 (19 Dec), still 20 on itself at the end of the turn', () => {
    const s = play(board({ active: mos('gandoe-destroyer'), hand: ['sleutelpuntje'] }, { active: FOE() }), 'sleutelpuntje');
    expect([part(s, 'Sloepoe'), s.players[0].active.endDamage]).toEqual([60, 20]);
    expect(text('sleutelpuntje')).toBe("Your Active's attacks do +60 this turn. At the end of your turn, put 20 damage on it.");
  });
  it('Dobbeltje: 3–6 gives +60; 1–2 still 10 on itself', () => {
    const good = withDice([5], () => play(board({ active: mos('gandoe-destroyer'), hand: ['a-mili'] }, { active: FOE() }), 'a-mili'));
    expect(part(good, 'Dobbeltje')).toBe(60);
    const bad = withDice([1], () => play(board({ active: mos('gandoe-destroyer'), hand: ['a-mili'] }, { active: FOE() }), 'a-mili'));
    expect(bad.players[0].active.damage).toBe(10);
    expect(text('a-mili')).toBe('Roll 1 die for your Active. 1–2: put 10 damage on it. 3–6: its attacks do +60 this turn.');
  });
  it("Ronald's Fles Fireman: attach to a Ronald, +60 this turn", () => {
    let s = board({ active: mos('ronald-master-chef'), hand: ['fles-fireman'] }, { active: FOE() });
    s = E.apply(s, { type: 'attach', uid: handUid(s, 0, 'fles-fireman'), target: s.players[0].active.uid });
    expect(part(s, 'Fles Fireman', 0)).toBe(60);
    expect(text('fles-fireman')).toContain("that Mosje's attacks do +60 this turn");
  });
  it('Shadowboxen: a Gandoe hits 10 softer', () => {
    const s = board({ active: mos('gandoe-destroyer', ['shadowboxen']) }, { active: FOE() });
    expect(part(s, 'Shadowboxen')).toBe(-10);
    expect(text('shadowboxen')).toContain('his attacks cost 1 Energy less and do 10 less damage');
  });
  it('Koksmes: +20, a Ronald +40 (2×)', () => {
    expect(part(board({ active: mos('gandoe-destroyer', [], 0, ['koksmes']) }, { active: FOE() }), 'Koksmes')).toBe(20);
    expect(part(board({ active: mos('ronald-master-chef', [], 0, ['koksmes']) }, { active: FOE() }), 'Koksmes')).toBe(40);
    expect(text('koksmes')).toBe("Attach: this Mosje's attacks do +20. A Ronald's attacks do +40 instead.");
  });
  it('Yoke & Pedals: +40, a Coert +60 (2 Jan 2027)', () => {
    expect(part(board({ active: mos('cless-grinder', [], 0, ['yoke-pedals']) }, { active: FOE() }), 'Yoke')).toBe(40);
    expect(part(board({ active: mos('coert-tech-savant', [], 0, ['yoke-pedals']) }, { active: FOE() }), 'Yoke')).toBe(60);
    expect(text('yoke-pedals')).toContain('its attacks do +40. A Coert does +60 instead.');
  });
  it('Boxing Gloves: protection, no extra damage; De Box: +30 for a Gandoe or Michelle (31 Dec)', () => {
    expect(part(board({ active: mos('gandoe-destroyer', [], 0, ['boxing-gloves']) }, { active: FOE() }, place('de-box')), 'De Box')).toBe(30);
    expect(text('boxing-gloves')).toBe("Attach to a Physical Mosje. After it attacks, it takes 30 less damage during your opponent's next turn.");
    expect(text('de-box')).toBe("Attacks by your Gandoe or Michelle do +30. Your Gandoe's attacks also don't discard Energy.");
  });
  it('Malibu Cola (19 Dec): +30 during one of its 3 turns, once it has damage', () => {
    const on = (dmg: number) => { const m = mos('gandoe-destroyer', [], dmg, ['malibu-cola']); m.tools[0].onTurn = 3; return m; };
    expect(part(board({ active: on(10) }, { active: FOE() }), 'Malibu')).toBe(30);
    expect(part(board({ active: on(0) }, { active: FOE() }), 'Malibu')).toBe(undefined);
    expect(text('malibu-cola')).toContain('its attacks do +30');
  });
  it("Jeffrey's Plates +60, Racestuur +30", () => {
    expect(part(board({ active: mos('jeffrey-strongman', [], 0, ['jeffreys-plates']) }, { active: FOE() }), 'Jeffrey')).toBe(60);
    expect(part(board({ active: mos('parkour-west', [], 0, ['racestuur']) }, { active: FOE() }), 'Racestuur')).toBe(30);
    expect(text('jeffreys-plates')).toContain('His attacks do +60.');
    expect(text('racestuur')).toBe('Attach to a West. His attacks do +30.');
  });
  it('Gym, Woonkamer, Het Podium: their type +30', () => {
    expect(part(board({ active: mos('jeffrey-strongman') }, { active: FOE() }, place('gym')), 'Gym')).toBe(30);
    expect(part(board({ active: mos('cless-grinder') }, { active: FOE() }, place('woonkamer')), '#Woonkamer')).toBe(30);
    expect(part(board({ active: mos('binti-sharp-tongue') }, { active: FOE() }, place('het-podium')), 'Het Podium')).toBe(30);
    expect([text('gym'), text('woonkamer'), text('het-podium')]).toEqual(['Attacks by your Physical Mosjes do +30.', 'Attacks by your Digital Mosjes do +30.', 'Attacks by your Creative Mosjes do +30.']);
  });
  it('Eendjes Voeren +60; Silverstone, De Daken, Obby #1 +30', () => {
    const at = (who: string, pl: string) => part(board({ active: mos(who) }, { active: FOE() }, place(pl)), E.nm({ id: pl }));
    expect(at('michelle-iron-tuk', 'eendjes-voeren')).toBe(60);
    expect([at('cless-grinder', 'silverstone'), at('parkour-west', 'de-daken'), at('ronald-master-chef', 'obby-1')]).toEqual([30, 30, 30]);
    expect([text('eendjes-voeren'), text('silverstone'), text('de-daken'), text('obby-1')]).toEqual([
      'Attacks by your Michelle do +60. After each turn, this is 10 less, down to +20.', 'Attacks by your Chris, Cless, West, Gandoe or Ronald do +30.', 'Attacks by your West do +30.', 'Attacks by your West, Ronald or Gandoe do +30.']);
  });
  it("Youri's Woonkamer: a Youri that moved up +30", () => {
    const s = board({ active: mos('youri-speedrunner') }, { active: FOE() }, place('youris-woonkamer'));
    s.players[0].active.movedUp = true;
    expect(part(s, "Youri's Woonkamer")).toBe(30);
    expect(text('youris-woonkamer')).toContain('his attacks do +30');
  });
});

describe('(b) less damage taken is 3× (Pets and Coert\'s Bong 2×)', () => {
  const pets: [string, string, string][] = [['bowie-stormey', 'jeffrey-strongman', 'gandoe-destroyer'], ['viannapoes', 'jeffrey-strongman', 'cless-grinder'],
    ['katten-vogels', 'jeffrey-strongman', 'alyssa-bulldozer'], ['mings-daggoe', 'jeffrey-strongman', 'ming-natural'], ['tony', 'jeffrey-strongman', 'binti-sharp-tongue']];
  pets.forEach(([pet, plain, fan]) => it(E.nm({ id: pet }) + ': 20 less, its friend 30 less', () => {
    expect(hitBy(board({ active: mos(plain, [], 0, [pet]) }, { active: mos('gandoe-destroyer') }), E.nm({ id: pet }))).toBe(-20);
    expect(hitBy(board({ active: mos(fan, [], 0, [pet]) }, { active: mos('gandoe-destroyer') }), E.nm({ id: pet }))).toBe(-30);
    expect(text(pet)).toMatch(/takes 20 less damage from attacks\. .* takes 30 less instead\./);
  }));
  it("Coert's Bong: a Coert takes 40 less (2×)", () => {
    expect(hitBy(board({ active: mos('coert-tech-savant', ['coerts-bong']) }, { active: mos('gandoe-destroyer') }), "Coert's Bong")).toBe(-40);
    expect(text('coerts-bong')).toContain('that Mosje takes 40 less damage from attacks');
  });
  it('Laat me chillen!: 60 less next turn (two copies: 120)', () => {
    let s = play(board({ active: mos('jeffrey-strongman'), hand: ['laat-me-chillen', 'laat-me-chillen'] }, { active: mos('gandoe-destroyer') }), 'laat-me-chillen');
    s.turn += 1;
    expect(hitBy(s, 'Laat me chillen')).toBe(-60);
    s.turn -= 1;
    s = play(s, 'laat-me-chillen'); s.turn += 1;
    expect(hitBy(s, 'Laat me chillen')).toBe(-120);
    expect(text('laat-me-chillen')).toContain('takes 60 less damage');
  });
  it("Señor West's Sombrero: a West takes 30 less", () => {
    expect(hitBy(board({ active: mos('parkour-west', [], 0, ['senor-wests-sombrero']) }, { active: mos('gandoe-destroyer') }), 'Señor')).toBe(-30);
    expect(text('senor-wests-sombrero')).toContain('He takes 30 less damage');
  });
  it('Rugby Training, De Cockpit, Obby Keuken, Obby #2: their friend takes 30 less', () => {
    const at = (who: string, pl: string) => hitBy(board({ active: mos(who) }, { active: mos('gandoe-destroyer') }, place(pl)), E.nm({ id: pl }));
    expect([at('alyssa-bulldozer', 'rugby-training'), at('coert-tech-savant', 'de-cockpit'), at('ronald-master-chef', 'obby-keuken'), at('chris-beatmaker', 'obby-2')]).toEqual([-30, -30, -30, -30]);
    ['rugby-training', 'de-cockpit', 'obby-keuken', 'obby-2'].forEach((id) => expect(text(id)).toContain('takes 30 less damage'));
  });
  it('Blaze Grenade: the attack on a Digital Mosje does 60 less', () => {
    const s0 = board({ active: mos('cless-grinder', ['D']), hand: ['blaze-grenade'] }, { active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { current: 1 });
    const full = E.calcAttack(s0, s0.players[1].active, s0.players[0].active, 1, { hits: 0 }).total;
    const s = respond(attack(s0, 1), 'blaze-grenade');
    expect(s.players[0].active.damage).toBe(full - 60);
    expect(text('blaze-grenade')).toContain('it takes 60 less damage from that attack');
  });
});

describe('(c) direct damage on the opponent is 3×', () => {
  it('Kleine Taks: free, 30 on a Mosje on their Bank (Gandalf, 2 Jan 2027; was 60 for 1 Energy)', () => {
    const s0 = board({ active: mos('jeffrey-strongman', ['P']), hand: ['kleine-taks'] }, { active: FOE(), bench: [mos('cless-grinder')] });
    const s = play(s0, 'kleine-taks', { target: s0.players[1].bench[0].uid });
    expect(s.players[1].bench[0].damage).toBe(30);
    expect(s.players[0].active.energy).toHaveLength(1);
    expect(text('kleine-taks')).toBe("Put 30 damage on one of your opponent's Mosjes.");
  });
  it('Dikke Taks: 50 on each of their Mosjes', () => {
    const s = paid(board({ active: mos('jeffrey-strongman', ['P', 'P']), hand: ['dikke-taks', 'gym'] }, { active: FOE(), bench: [mos('cless-grinder')] }), 'dikke-taks');
    expect([s.players[1].active.damage, s.players[1].bench[0].damage]).toEqual([50, 50]);
    expect(text('dikke-taks')).toContain("Put 50 damage on each of your opponent's Mosjes.");
  });
  it('Warm Kannetje Melk: 30 on their Active', () => {
    const s = paid(board({ active: mos('jeffrey-strongman', ['P', 'P']), hand: ['warm-kannetje-melk'] }, { active: FOE() }), 'warm-kannetje-melk');
    expect(s.players[1].active.damage).toBe(30);
    expect(text('warm-kannetje-melk')).toContain("Put 30 damage on your opponent's Active.");
  });
  // Straffoe changed on 20 Dec 2026 (Doorroken): doorroken.test.ts.
  it('Brander: still 20 on the attacking Mosje (kept, for balance)', () => {
    let s = attack(board({ active: mos('jeffrey-strongman'), hand: ['aansteker'] }, { active: mos('gandoe-destroyer', ['P']) }, { current: 1 }), 0);
    s = respond(s, 'aansteker');
    expect(s.players[1].active.damage).toBe(20);
    expect(text('aansteker')).toContain('put 20 damage on the attacking Mosje');
  });
  it('Rugbybal: an attacking Alyssa puts 30 on their Bank', () => {
    const s0 = board({ active: mos('alyssa-bulldozer', ['P', 'P'], 0, ['rugbybal']) }, { active: FOE(), bench: [mos('cless-grinder')] });
    const s = attack(s0, 0, { target: s0.players[1].bench[0].uid });
    expect(s.players[1].bench[0].damage).toBe(30);
    expect(text('rugbybal')).toContain("also put 30 damage on one of your opponent's");
  });
});

describe('kept as they were', () => {
  it('costs of the changed Piecies and Snelle', () => {
    const ids = ['te-hard-gaan', 'kleine-taks', 'super-saiyan-mos', 'laat-me-chillen', 'koksmes', 'sleutelpuntje', 'dikke-taks', 'warm-kannetje-melk', 'a-mili', 'straffoe', 'aansteker', 'blaze-grenade'];
    expect(ids.map((id) => E.def(id).cost)).toEqual([0, 0, 1, 0, 1, 0, 1, 2, 0, 0, 0, 0]);
  });
  it('self-damage, HP and Mosje abilities', () => {
    expect(text('dumbbells')).toBe('Attach: this Mosje gets +20 HP.');
        expect(hitBy(board({ active: mos('michelle-iron-tuk'), bench: [mos('gandoe-destroyer')] }, { active: mos('gandoe-destroyer') }), 'Iron Tuk')).toBe(-10);
  });
});
