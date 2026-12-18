// Bench v2: every heal card heals 3× what it used to (Gandalf, 18 Dec 2026: "players are saying those cards don't feel
// as if they make a difference, esp. when having to sacrifice an energy for it! boost them about 200%").
// Costs, Energy discards and card limits stay as they were. Each card is played on a hurt Mosje through the real engine,
// and its card text must name the same number.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, mos, board, play, attack, respond, withDice, handUid } from './sets-load.mjs';

const JEFF = () => mos('jeffrey-strongman');                 // Physical, 120 HP
const dmg = (s: any, p = 0) => s.players[p].active.damage;
const on = (s: any) => s.players[0].active.uid;
const attach = (s: any, id: string, target = on(s)) => E.apply(s, { type: 'attach', uid: handUid(s, 0, id), target });
const text = (id: string) => E.def(id).text;

describe('Heal cards heal 3× (18 Dec 2026)', () => {
  it('Kannetje Melk: attach, remove 30', () => {
    const s = attach(board({ active: mos('alyssa-bulldozer', [], 50), hand: ['kannetje-melk'] }, { active: JEFF() }), 'kannetje-melk');
    expect([dmg(s), text('kannetje-melk')]).toEqual([20, 'When you attach this: remove 30 damage from that Mosje.']);
  });
  it('Ronald Kip: attach, remove 60', () => {
    const s = attach(board({ active: mos('jeffrey-strongman', [], 80), hand: ['ronald-kip'] }, { active: JEFF() }), 'ronald-kip');
    expect(dmg(s)).toBe(20);
    expect(text('ronald-kip')).toContain('remove 60 damage');
  });
  it('Dikke Jonko: attach to a Gandoe, remove 60', () => {
    const s = attach(board({ active: mos('gandoe-destroyer', [], 80), hand: ['dikke-jonko'] }, { active: JEFF() }), 'dikke-jonko');
    expect(dmg(s)).toBe(20);
    expect(text('dikke-jonko')).toContain('remove 60 damage');
  });
  it('Varkenspootjes: attach to a Binti, remove 90', () => {
    const s = attach(board({ active: mos('binti-sharp-tongue', [], 90), hand: ['varkenspootjes'] }, { active: JEFF() }), 'varkenspootjes');
    expect(dmg(s)).toBe(0);
    expect(text('varkenspootjes')).toContain('remove 90 damage');
  });
  it("Ronnie's Kitchen: a healing Special Energy removes 30 more", () => {
    let s = board({ active: mos('alyssa-bulldozer', [], 80), hand: ['kannetje-melk'] }, { active: JEFF() }, { place: { uid: 'k', id: 'ronnies-kitchen', owner: 0 } });
    s = attach(s, 'kannetje-melk');
    expect(dmg(s)).toBe(20);                                  // 30 + 30
    expect(text('ronnies-kitchen')).toContain('removes 30 more');
  });

  it('Protein Shake: remove 90 from a Physical Mosje', () => {
    const s = board({ active: mos('jeffrey-strongman', [], 100), hand: ['protein-shake'] }, { active: JEFF() });
    expect(dmg(play(s, 'protein-shake', { target: on(s) }))).toBe(10);
    expect(text('protein-shake')).toContain('Remove 90 damage');
  });
  it('Texas Pizza: remove 60, a Coert 120', () => {
    const a = board({ active: mos('alyssa-bulldozer', [], 80), hand: ['texas-pizza'] }, { active: JEFF() });
    expect(dmg(play(a, 'texas-pizza', { target: on(a) }))).toBe(20);
    const c = board({ active: mos('jeffrey-maple', [], 0), hand: ['texas-pizza'] }, { active: JEFF() });
    c.players[0].active = mos('coert-tech-savant', [], 100);
    expect(dmg(play(c, 'texas-pizza', { target: on(c) }))).toBe(0);   // 100 of the 120
    expect(text('texas-pizza')).toBe('Remove 60 damage from one of your Mosjes. A Coert has 120 removed instead.');
  });
  it('Broodje Döner: remove 120 from a Mosje with 3 Energy', () => {
    const s = board({ active: mos('jeffrey-maple', ['D', 'D', 'D'], 120), hand: ['broodje-doner'] }, { active: JEFF() });
    expect(dmg(play(s, 'broodje-doner', { target: on(s) }))).toBe(0);  // old: 80
    expect(text('broodje-doner')).toContain('Remove 120 damage');
  });
  it('Chef’s Special: 30 without a Ronald; with one 30 per Piecie in their hand (at least 30, at most 150)', () => {
    const s = board({ active: mos('jeffrey-strongman', [], 100), hand: ['chefs-special'] }, { active: JEFF(), hand: ['mouse'] });
    expect(dmg(play(s, 'chefs-special', { target: on(s) }))).toBe(70);
    const run = (theirs: string[]) => {
      let r = board({ active: mos('jeffrey-strongman', [], 110), bench: [mos('ronald-master-chef')], hand: ['chefs-special'] }, { active: JEFF(), hand: theirs });
      r = play(r, 'chefs-special', { target: on(r) });
      if (theirs.length) r = E.apply(r, { type: 'choose', uid: null });
      return 110 - dmg(r);
    };
    expect(run(['mouse', 'energy-physical', 'tikker', 'koksmes'])).toBe(90);
    expect(run(['energy-physical'])).toBe(30);
    const heal = E.heal, asked: number[] = [];
    E.heal = (m: any, n: number) => { asked.push(n); return heal(m, n); };
    try { run(['mouse', 'mouse', 'mouse', 'mouse', 'mouse', 'mouse', 'mouse']); } finally { E.heal = heal; }
    expect(asked).toEqual([150]);                             // 7 × 30 = 210, capped at 150
    expect(text('chefs-special')).toBe("Remove 30 damage from one of your Mosjes. With a Ronald in play: look at your opponent's hand and remove 30 per Piecie there instead (at least 30, at most 150).");
  });

  it('Kan het?!: 5–6 removes 120 (1–4 still 10 damage)', () => {
    let s = board({ active: mos('jeffrey-maple', [], 120), hand: ['kan-het'] }, { active: JEFF() });
    s = withDice([6], () => play(s, 'kan-het', { target: on(s) }));
    expect(dmg(s)).toBe(0);                                   // old: 80
    let b = board({ active: mos('jeffrey-maple', [], 50), hand: ['kan-het'] }, { active: JEFF() });
    b = withDice([1], () => play(b, 'kan-het', { target: on(b) }));
    expect(dmg(b)).toBe(60);
    expect(text('kan-het')).toBe('Roll 1 die for one of your Mosjes. 1–4: it takes 10 damage. 5–6: remove 120 damage from it.');
  });
  it('Larry: 3–4 removes 60, 5–6 removes 120 and draws 2 (1–2 still 30 damage)', () => {
    let s = board({ active: mos('jeffrey-maple', [], 80), hand: ['larry-zegeltje'] }, { active: JEFF() });
    s = withDice([3], () => play(s, 'larry-zegeltje', { target: on(s) }));
    expect(dmg(s)).toBe(20);
    s = board({ active: mos('jeffrey-maple', [], 120), hand: ['larry-zegeltje'] }, { active: JEFF() });
    s = withDice([5], () => play(s, 'larry-zegeltje', { target: on(s) }));
    expect([dmg(s), s.players[0].hand.length]).toEqual([0, 2]);
    expect(text('larry-zegeltje')).toBe('Roll 1 die for one of your Mosjes. 1–2: put 30 damage on it and discard 1 card. 3–4: remove 60 damage from it. 5–6: remove 120 damage from it and draw 2.');
  });
  it('Tikker: remove 120', () => {
    const s = board({ active: mos('jeffrey-maple', [], 120), hand: ['tikker'] }, { active: JEFF() });
    expect(dmg(play(s, 'tikker', { target: on(s) }))).toBe(0);         // old: 80
    expect(text('tikker')).toContain('Remove 120 damage');
  });
  it('Grammetje Pieter: 4–6 removes 90 (1–3 still 20 damage)', () => {
    let s = board({ active: mos('jeffrey-strongman', [], 100), hand: ['grammetje-pieter'] }, { active: JEFF() });
    s = withDice([4], () => play(s, 'grammetje-pieter', { target: on(s) }));
    expect(dmg(s)).toBe(10);
    expect(text('grammetje-pieter')).toBe('Roll 1 die for one of your Mosjes. 1–3: put 20 damage on it. 4–6: remove 90 damage from it.');
  });

  it('Knijpkat: a Michelle heals 30 at the end of your turn', () => {
    const s = E.apply(board({ active: mos('michelle-iron-tuk', [], 60, ['knijpkat']) }, { active: JEFF() }), { type: 'endTurn' });
    expect(dmg(s)).toBe(30);
    expect(text('knijpkat')).toContain('remove 30 damage');
  });
  it('Perron: the Active heals 30 at the start of its player’s turn', () => {
    const s = E.apply(board({ active: JEFF() }, { active: mos('ming-natural', [], 60) }, { place: { uid: 'pl', id: 'perron', owner: 1 } }), { type: 'endTurn' });
    expect(dmg(s, 1)).toBe(30);
    expect(text('perron')).toContain('remove 30 damage');
  });
  it('Bank Chilling: every Mosje on de Bank heals 30 at the end of each turn', () => {
    const s = E.apply(board({ active: JEFF(), bench: [mos('ming-natural', [], 60)] }, { active: JEFF() }, { place: { uid: 'pl', id: 'bank-chilling', owner: 0 } }), { type: 'endTurn' });
    expect(s.players[0].bench[0].damage).toBe(30);
    expect(s.log.map((l: any) => l.text).join('\n')).toMatch(/Bank Chilling: .* heals 30\./);
    expect(text('bank-chilling')).toContain('remove 30 damage');
  });
  it('Thuiszorg: after a Michelle takes attack damage, remove 60 from her', () => {
    let s = attack(board({ active: mos('michelle-iron-tuk', ['P'], 60), hand: ['thuiszorg'] }, { active: mos('jeffrey-strongman', ['P']) }, { current: 1 }), 0);
    s = respond(s, 'thuiszorg');                              // 60 + 10 from the attack − 60
    expect(dmg(s)).toBe(10);
    expect(text('thuiszorg')).toContain('remove 60 damage');
  });
  it('Bijna Welloe: remove 60 from a Mosje left on 30 HP or less', () => {
    let s = attack(board({ active: mos('ming-natural', [], 50), hand: ['bijna-welloe'] }, { active: mos('jeffrey-strongman', ['P']) }, { current: 1 }), 0);
    s = respond(s, 'bijna-welloe');                           // 50 + 20 − 60
    expect(dmg(s)).toBe(10);
    expect(text('bijna-welloe')).toContain('remove 60 damage');
  });

  it('kept: costs and card limits', () => {
    expect(['knijpkat', 'thuiszorg', 'protein-shake', 'tikker'].map((id) => E.def(id).cost)).toEqual([1, 1, 0, 0]);
    expect(['kannetje-melk', 'ronald-kip', 'dikke-jonko', 'varkenspootjes'].map((id) => E.def(id).limit)).toEqual([4, 2, 2, 2]);
  });
});
