// Bench v2: "Doorroken" (Gandalf, 20 Dec 2026). One joint smoked down in three stages: Dikke Jonko → Affoe → Straffoe.
// Each stage heals less, costs less and fetches the next stage from your deck. Anyone can play them (no friend rule).
// Through the real engine, dice forced.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore: plain .mjs helper
import { E, mos, board, play, choose, withDice, log, ROOT } from './sets-load.mjs';

const MING = () => mos('ming-natural', ['C']);
const ids = (zone: any[]) => zone.map((c: any) => c.id);
const payAll = (s: any) => s.players[0].active.energy.map((e: any) => e.uid);

describe('Doorroken: the cards', () => {
  const c = (id: string) => E.def(id);
  it('three Substance Piecies, deck limit 2, costs 1 (and a card from your hand) / 1 / 0, no friend rule', () => {
    expect(['dikke-jonko', 'affoe', 'straffoe'].map((id) => [c(id).kind, c(id).subtype, c(id).cost, c(id).limit, c(id).substance]))
      .toEqual([['piecie', 'Substance', 1, 2, true], ['piecie', 'Substance', 1, 2, true], ['piecie', 'Substance', 0, 2, true]]);
    ['dikke-jonko', 'affoe', 'straffoe'].forEach((id) => { expect(c(id).fans).toBeUndefined(); expect(c(id).onlyFriend).toBeUndefined(); });
  });
  it('the texts', () => {
    expect(c('dikke-jonko').text).toBe('Discard 1 card from your hand to play this. Remove 60 damage from one of your Mosjes. Search your deck for an Affoe, show it and put it into your hand. Shuffle your deck.');
    expect(c('affoe').text).toBe('Remove 40 damage from one of your Mosjes. Search your deck for a Baffoe, show it and put it into your hand. Shuffle your deck.');
    expect(c('straffoe').text).toBe('Roll 1 die. 1–3: put 10 damage on your Active. 4–6: remove 40 damage from one of your Mosjes.');
  });
  it('numbers #150–152 at the end (no empty numbers since 20 Dec), next to each other; all Common; their first pictures (29 Dec: the drieluik is on their Alt Arts)', () => {
    expect(['dikke-jonko', 'affoe', 'straffoe'].map((id) => c(id).number)).toEqual([150, 151, 152]);
    const packs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/packs.json'), 'utf8'));
    expect(['dikke-jonko', 'affoe', 'straffoe'].map((id) => packs.rarity[id])).toEqual(['common', 'common', 'common']);
    expect(c('dikke-jonko').art).toBe('assets/piecie-art/Dikke Jonko.jpeg');
    expect(['dikke-jonko', 'affoe', 'straffoe'].map((id) => c(id + '-alt').art)).toEqual(['Dikke Jonko', 'Affoe', 'Straffoe'].map((n) => 'assets/piecie-art/' + n + ' Blunt.webp'));
  });
});

describe('Dikke Jonko: remove 60 from one of your Mosjes, fetch an Affoe', () => {
  it('heals the Mosje you pick (a non-fan on de Bank too), then you pick an Affoe from the deck', () => {
    const bank = mos('jeffrey-strongman'); bank.damage = 80;
    let s = board({ active: MING(), bench: [bank], hand: ['dikke-jonko', 'gym'], deck: ['energy-physical', 'affoe', 'straffoe', 'affoe'] }, { active: MING() });
    s = play(s, 'dikke-jonko', { target: bank.uid, pay: payAll(s) });
    expect(s.players[0].bench[0].damage).toBe(20);
    expect(s.queue[0]).toMatchObject({ type: 'choose', kind: 'dikke-jonko' });
    expect(s.queue[0].options).toHaveLength(2);   // only the Affoes
    s = choose(s, s.queue[0].options[0]);
    expect(ids(s.players[0].hand)).toEqual(['affoe']);
    expect(s.players[0].deck).toHaveLength(3);
    expect(ids(s.players[0].discard)).toContain('dikke-jonko');
    expect(log(s)).toMatch(/Dikke Jonko finds Affoe/);
  });
  it('no Affoe in the deck: it still heals, and the deck is shuffled', () => {
    const m = MING(); m.damage = 30;
    let s = board({ active: m, hand: ['dikke-jonko', 'gym'] }, { active: MING() });
    s = play(s, 'dikke-jonko', { target: m.uid, pay: payAll(s) });
    expect(s.players[0].active.damage).toBe(0);
    expect(s.queue.length).toBe(0);
    expect(log(s)).toMatch(/Dikke Jonko: no Affoe in the deck/);
  });
});

describe('Affoe: remove 40, fetch a Straffoe', () => {
  it('heals 40 and puts a Straffoe in your hand', () => {
    const m = mos('ming-natural', ['C']); m.damage = 70;
    let s = board({ active: m, hand: ['affoe'], deck: ['straffoe', 'affoe', 'energy-creative'] }, { active: MING() });
    s = play(s, 'affoe', { target: m.uid, pay: payAll(s) });
    expect(s.players[0].active.damage).toBe(30);
    expect(s.queue[0]).toMatchObject({ type: 'choose', kind: 'affoe' });
    expect(s.queue[0].options).toHaveLength(1);
    s = choose(s, s.queue[0].options[0]);
    expect(ids(s.players[0].hand)).toEqual(['straffoe']);
  });
});

describe('Straffoe: roll 1 die', () => {
  const start = () => {
    const bank = mos('jeffrey-strongman'); bank.damage = 40;
    return board({ active: MING(), bench: [bank], hand: ['straffoe'] }, { active: MING() });
  };
  it('4–6: remove 40 from the Mosje you picked', () => {
    let s = start();
    s = withDice([4], () => play(s, 'straffoe', { target: s.players[0].bench[0].uid }));
    expect(s.players[0].bench[0].damage).toBe(0);
    expect(s.players[0].active.damage).toBe(0);
    expect(s.players[1].active.damage).toBe(0);   // never touches the opponent any more
  });
  it('1–3: 10 damage on your Active', () => {
    let s = start();
    s = withDice([3], () => play(s, 'straffoe', { target: s.players[0].bench[0].uid }));
    expect(s.players[0].active.damage).toBe(10);
    expect(s.players[0].bench[0].damage).toBe(40);
  });
});

describe('the whole chain in one turn', () => {
  it('Dikke Jonko → Affoe → Straffoe: 60 + 40 + 40 removed', () => {
    const m = mos('ming-natural', ['C', 'C', 'C']); m.damage = 140;
    let s = board({ active: m, hand: ['dikke-jonko', 'gym'], deck: ['affoe', 'straffoe', 'energy-creative', 'energy-creative'] }, { active: MING() });
    const e = s.players[0].active.energy.map((x: any) => x.uid);
    s = play(s, 'dikke-jonko', { target: m.uid, pay: [e[0]] }); s = choose(s, s.queue[0].options[0]);
    s = play(s, 'affoe', { target: m.uid, pay: [e[1]] }); s = choose(s, s.queue[0].options[0]);
    s = withDice([6], () => play(s, 'straffoe', { target: m.uid }));
    expect(s.players[0].active.damage).toBe(0);
    expect(ids(s.players[0].discard).filter((id: string) => !id.startsWith('energy-')).sort()).toEqual(['affoe', 'dikke-jonko', 'gym', 'straffoe']);
  });
});

describe('the old Dikke Jonko Energy is gone', () => {
  it('no Energy code and no 3-turn tick left for it', () => {
    expect(E.TICKS['dikke-jonko']).toBeUndefined();
    expect(fs.readFileSync(path.join(ROOT, 'js/engine/costs.js'), 'utf8')).not.toMatch(/'dikke-jonko'/);
  });
});
