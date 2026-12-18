// Bench v2: the sets plan, batch 5 (Gandalf, 9 Dec 2026): Substances, the Frenssen!/Blensen!/Jensen! chain, Snelle on your own turn.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, respond, choose, withDice, pass, log } from './sets-load.mjs';

const JEFF = () => mos('jeffrey-strongman');
const at = (id: string) => ({ place: { uid: 'pl', id, owner: 1 } });
const dmg = (s: any) => E.calcAttack(s, s.players[0].active, s.players[1].active, 0).total;
const en = (n: number) => Array.from({ length: n }, () => 'P');

describe('Batch 5: Substances', () => {
  it('Dobbeltje: 1–2 puts 10 damage on your Active, 3–6 gives +60 this turn (18 Dec: was +20)', () => {
    const go = (d: number) => withDice([d], () => play(board({ active: JEFF(), hand: ['a-mili'] }, { active: JEFF() }), 'a-mili')).players[0].active;
    expect(go(2)).toMatchObject({ damage: 10, boosts: [] });
    expect(go(3)).toMatchObject({ damage: 0, boosts: [['Dobbeltje', 60]] });
  });
  it('Straffoe: 60 on their Active (18 Dec: was 20), 10 on yours', () => {
    const s = play(board({ active: JEFF(), hand: ['straffoe'] }, { active: JEFF() }), 'straffoe');
    expect([s.players[1].active.damage, s.players[0].active.damage]).toEqual([60, 10]);
  });
});

describe('Batch 5: the Jensen! chain', () => {
  /* Player 0 plays Super Saiyan Mos; player 1 answers with Jensen!. */
  const start = (mine: string[], theirs: string[]) => {
    const s = board({ active: mos('ming-natural', en(2)), hand: ['super-saiyan-mos', ...mine] }, { active: mos('ming-natural', en(1)), hand: ['jensen', ...theirs] });
    return respond(play(s, 'super-saiyan-mos', { pay: [s.players[0].active.energy[0].uid] }), 'jensen');
  };
  it('Frenssen! cancels their Jensen!: the Piecie works', () => {
    let s = start(['frenssen'], []);
    expect(s.queue[0]).toMatchObject({ kind: 'snelle', player: 0, options: ['frenssen'] });
    s = respond(s, 'frenssen');
    expect(s.players[0].active.boosts).toEqual([['Super Saiyan Mos', 60]]);
  });
  it('Blensen! cancels their Frenssen!, and costs 0 after a Jensen! this turn: the Jensen! works', () => {
    let s = start(['frenssen'], ['blensen']);
    s = respond(s, 'frenssen');
    expect(s.queue[0]).toMatchObject({ kind: 'snelle', player: 1, options: ['blensen'] });
    expect(E.reactInfo(s).cost).toBe(0);
    const energyBefore = E.energyCount(s.players[1]);
    s = respond(s, 'blensen');
    expect(E.energyCount(s.players[1])).toBe(energyBefore);
    expect(s.players[0].active.boosts).toEqual([]);
    expect(log(s)).toMatch(/Blensen!: Frenssen! is cancelled/);
  });
  it('Blensen! costs 1 when no Jensen! was played this turn', () => {
    const s = board({ active: JEFF() }, { active: JEFF() });
    expect(E.snelleCost(s, 'blensen')).toBe(1);
    s.jensenOn = s.turn;
    expect(E.snelleCost(s, 'blensen')).toBe(0);
  });
  it('Frenssen! only answers Jensen!; Blensen! only answers Frenssen!', () => {
    let s = board({ active: mos('ming-natural', en(2)), hand: ['koksmes'] }, { active: mos('ming-natural', en(1)), hand: ['jammertje-gepakt', 'blensen'] });
    s = play(s, 'koksmes', { target: s.players[0].active.uid, pay: [s.players[0].active.energy[0].uid] });
    s = respond(s, 'jammertje-gepakt');
    expect(s.queue).toHaveLength(0);
  });
});

describe('Batch 5: Snelle', () => {
  it('Bijna Welloe: an attack leaves your Mosje with 30 HP or less: remove 60 damage (18 Dec)', () => {
    const go = (damage: number) => attack(board({ active: mos('ming-natural', [], damage), hand: ['bijna-welloe'] }, { active: mos('jeffrey-strongman', ['P']) }, { current: 1 }), 0);
    let s = go(50);   // 90 HP, 50 + 20 = 70: 20 left
    expect(s.queue[0]).toMatchObject({ kind: 'damaged', options: ['bijna-welloe'] });
    s = respond(s, 'bijna-welloe');
    expect(s.players[0].active.damage).toBe(10);
    expect(go(10).queue).toHaveLength(0);   // 60 HP left: not offered
  });
  it('Bijna Welloe can’t save a Mosje the attack Knocked Out', () => {
    const s = attack(board({ active: mos('ming-natural', [], 80), bench: [JEFF()], hand: ['bijna-welloe'] }, { active: mos('jeffrey-strongman', ['P']) }, { current: 1 }), 0);
    expect(s.queue.some((q: any) => q.kind === 'damaged')).toBe(false);
  });
  it('Dubbele Temmings: your Piecie (not a tool) works twice', () => {
    let s = board({ active: mos('ming-natural', en(3)), hand: ['pot-of-weed', 'dubbele-temminks'], deck: en(6).map(() => 'energy-creative') }, { active: JEFF() });
    s = play(s, 'pot-of-weed', { pay: [s.players[0].active.energy[0].uid] });
    expect(s.queue[0]).toMatchObject({ kind: 'ownPiecie', player: 0, options: ['dubbele-temminks'] });
    s = respond(s, 'dubbele-temminks');
    expect(s.players[0].hand).toHaveLength(4);
    expect(log(s)).toMatch(/Dubbele Temmings: Pot of Weed works again/);
  });
  it('Dubbele Temmings: not offered for a tool; a Piecie that can’t work again does nothing the second time', () => {
    let t = board({ active: mos('ming-natural', en(3)), hand: ['koksmes', 'dubbele-temminks'] }, { active: JEFF() });
    t = play(t, 'koksmes', { target: t.players[0].active.uid, pay: [t.players[0].active.energy[0].uid] });
    expect(t.queue).toHaveLength(0);
    let s = board({ active: mos('ming-natural', en(2)), hand: ['rebouleh', 'dubbele-temminks'] }, { active: JEFF() });
    s = play(s, 'rebouleh');
    s = respond(s, 'dubbele-temminks');
    expect(s.players[0].active.hyperOn).toBe(s.turn);
    expect(log(s)).toMatch(/can’t work a second time/);
  });
  it('Gevalletje Klakkeloos: their Piecie made them draw 2: you draw 2', () => {
    let s = board({ active: mos('ming-natural', ['C']), hand: ['pot-of-weed'] }, { active: mos('ming-natural', ['C']), hand: ['gevalletje-klakkeloos'] });
    s = play(s, 'pot-of-weed');
    expect(s.queue[0]).toMatchObject({ kind: 'drew', player: 1 });
    s = respond(s, 'gevalletje-klakkeloos');
    expect(s.players[1].hand).toHaveLength(2);
    let n = board({ active: mos('ming-natural', ['C']), hand: ['super-saiyan-mos'] }, { active: mos('ming-natural', ['C']), hand: ['gevalletje-klakkeloos'] });
    n = play(n, 'super-saiyan-mos');
    expect(n.queue).toHaveLength(0);
  });
  it('Blaze Grenade: an attack on a West or a Coert does 60 less (18 Dec: was 20); not on others', () => {
    let s = attack(board({ active: mos('parkour-west', ['P']), hand: ['blaze-grenade'] }, { active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { current: 1 }), 1);
    expect(s.queue[0]).toMatchObject({ kind: 'attack', options: ['blaze-grenade'] });
    s = respond(s, 'blaze-grenade');
    expect(s.players[0].active.damage).toBe(0);   // Deadlift 60 − 60
    const n = attack(board({ active: mos('ming-natural', ['C']), hand: ['blaze-grenade'] }, { active: mos('jeffrey-strongman', ['P']) }, { current: 1 }), 0);
    expect(n.queue).toHaveLength(0);
  });
});

describe('Batch 5: Places and Minimap', () => {
  it('Obby #1: a West, Ronald or Gandoe does +30 (18 Dec: was +10)', () => {
    expect(dmg(board({ active: mos('ronald-master-chef', ['P', 'P', 'P']) }, { active: JEFF() }, at('obby-1')))).toBe(0);
    expect(E.calcAttack(board({ active: mos('ronald-master-chef', ['P', 'P', 'P']) }, { active: JEFF() }, at('obby-1')), mos('ronald-master-chef'), JEFF(), 1).total).toBe(90);
    const dj = board({ active: mos('dj-8020', ['C', 'C', 'C']) }, { active: mos('ming-natural') }, at('obby-1'));   // Drop de Beat 10/90 (19 Dec)
    expect(E.calcAttack(dj, dj.players[0].active, dj.players[1].active, 0).range).toEqual([40, 120]);
    expect(dmg(board({ active: mos('jeffrey-strongman', ['P']) }, { active: JEFF() }, at('obby-1')))).toBe(20);
  });
  it('Obby #2: a Chris or Gandoe takes 30 less (18 Dec: was 10)', () => {
    const big = (s: any) => E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total;   // Deadlift 60
    expect(big(board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { active: mos('chris-widestance') }, at('obby-2')))).toBe(30);
    expect(big(board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { active: mos('gandoe-destroyer') }, at('obby-2')))).toBe(30);
    expect(big(board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { active: mos('alyssa-bulldozer') }, at('obby-2')))).toBe(60);
  });
  it('Minimap: with a West and a Coert, put the top 3 back in any order', () => {
    let s = board({ active: mos('fps-west'), bench: [mos('fps-coert')], hand: ['minimap'], deck: ['gym', 'koksmes', 'jensen', 'energy-physical'] }, { active: JEFF() });
    s = play(s, 'minimap');
    const id = (u: string) => s.players[0].deck.find((c: any) => c.uid === u).id;
    const pick = (want: string) => s.queue[0].options.find((u: string) => id(u) === want);
    s = choose(s, pick('jensen'));
    expect(s.queue[0].kind).toBe('minimap2');
    s = choose(s, pick('gym'));
    expect(s.players[0].deck.map((c: any) => c.id)).toEqual(['jensen', 'gym', 'koksmes', 'energy-physical']);
    const one = board({ active: mos('fps-west'), hand: ['minimap'] }, { active: JEFF() });
    expect(E.playInfo(one, 0, one.players[0].hand[0]).reason).toBe('Play only with a West and a Coert in play');
  });
});

describe('Bot vs bot with every set card', () => {
  it('plays 40 games of set decks without a crash', () => {
    const pool = E.deck.cards.filter((c: any) => c.kind !== 'mosje' && c.energy !== 'basic' && !c.foilOnly).map((c: any) => c.id);
    const mosjes = E.deck.cards.filter((c: any) => c.kind === 'mosje').map((c: any) => c.id);
    for (let g = 0; g < 40; g++) {
      const pick = (list: string[], n: number, off: number) => list.filter((_: string, i: number) => (i + off) % Math.ceil(list.length / n) === 0).slice(0, n);
      const deckOf = (off: number) => {
        const cards: any = { 'energy-physical': 5, 'energy-digital': 4, 'energy-creative': 4 };
        pick(mosjes, 7, g + off).forEach((id) => { cards[id] = 1; });
        pick(pool, 14, g * 3 + off).forEach((id) => { cards[id] = 1; });
        return { id: 'set-' + off, cards };
      };
      let s = E.newGame({ seed: 'sets-' + g, decks: [deckOf(0), deckOf(1)], turnLimit: 30 });
      for (let i = 0; i < 2000 && s.phase !== 'over'; i++) {
        const p = E.actor(s), a = B.next(s, p);
        expect(a, 'game ' + g + ' step ' + i).toBeTruthy();
        s = E.apply(s, a);
      }
      expect(s.phase).toBe('over');
    }
  });
});
