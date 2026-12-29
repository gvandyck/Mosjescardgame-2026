// Bench v2 friend matches: the sync logic (prototypes/bench-v2/js/app/live/live-rules.js) with the real engine.
// Two "phones" share one match document and must always hold the same board.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/deck.js', 'js/engine/core.js', 'js/engine/effects-lib.js', 'js/engine/setup.js', 'js/engine/costs.js', 'js/engine/damage.js',
  'js/engine/legal.js', 'js/engine/actions.js', 'js/engine/react.js', 'js/engine/attack.js', 'js/engine/attack-2.js', 'js/engine/piecies.js',
  'js/engine/piecies-2.js', 'js/engine/piecies-3.js', 'js/engine/piecies-4.js', 'js/engine/substance-ticks.js', 'js/engine/sets.js', 'js/engine/sets-snelle.js',
  'js/engine/sets-attacks.js', 'js/engine/sets-piecies.js', 'js/engine/sets-abilities.js', 'js/engine/mosje-abilities.js', 'js/engine/bank-abilities.js', 'js/engine/effects.js',
  'js/bot-value.js', 'js/bot-boosts.js', 'js/bot-bank.js', 'js/bot-tools.js', 'js/bot.js', 'js/bot-answers.js', 'js/bot-piecies.js', 'js/app/live/live-rules.js'];

function load() {
  const ctx: any = vm.createContext({ console, Date, Math, JSON });
  ctx.globalThis = ctx;
  FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  ctx.MosjesEngine.setDeck(ctx.MOSJES_DECK);
  return { E: ctx.MosjesEngine, B: ctx.MosjesBot, L: ctx.MosjesLiveRules, deck: ctx.MOSJES_DECK };
}
const { E, B, L, deck } = load();
const plain = (x: any) => JSON.parse(JSON.stringify(x));
const starters = deck.decks.filter((d: any) => d.starter);
const side = (name: string, i: number, extra = {}) => ({ name, cards: plain(starters[i].cards), finishes: {}, look: {}, ...extra });
const match = (extra = {}) => ({ id: 'abc', players: ['gan', 'san'], host: side('Gandalf', 0), guest: side('Sander', 1), joinedAt: 1765700000000,
  status: 'playing', moves: [] as any[], state: '', turnOf: -1, turn: 0, winner: null, end: '', ...extra });

/* The bot chooses for whoever's turn it is; the move goes into the document the way live-game.js writes it. */
function play(m: any, g: any, count: number, version = 'v1') {
  for (let i = 0; i < count && g.phase !== 'over'; i++) {
    const actor = E.actor(g);
    let action = B.next(g, actor) || { type: 'endTurn' };
    try { E.apply(g, action); } catch (e) { action = { type: 'endTurn' }; }
    g = E.apply(g, action);
    Object.assign(m, L.after(E, m, g, action, actor, version));
  }
  return g;
}
/* What a phone holds, without the clock stamps that don't matter. */
const board = (g: any) => JSON.stringify(plain(g));

describe('friend match: the same board on both phones', () => {
  it('both phones start the same game, whatever order the database hands the deck in', () => {
    const a = L.start(E, match()), shuffled = match();
    shuffled.guest.cards = Object.fromEntries(Object.entries(shuffled.guest.cards).reverse());
    expect(board(L.start(E, shuffled))).toBe(board(a));
    expect(a.players[0].name).toBe('Gandalf');
    expect(a.players[1].name).toBe('Sander');
    expect(a.startedAt).toBe(1765700000000);
  });
  it('another join time is another shuffle', () => {
    expect(board(L.start(E, match({ joinedAt: 1765700000001 })))).not.toBe(board(L.start(E, match())));
  });
  it('no board before the join, or with a deck that can’t be', () => {
    expect(L.start(E, match({ guest: null }))).toBeNull();
    expect(L.start(E, match({ joinedAt: null }))).toBeNull();
    expect(L.start(E, match({ host: side('x', 0, { cards: { 'no-such-card': 2 } }) }))).toBeNull();
    expect(L.start(E, match({ host: side('x', 0, { cards: { gym: 3 } }) }))).toBeNull();   // no Mosje
    expect(L.start(E, match({ host: side('x', 0, { cards: { gym: 1000000 } }) }))).toBeNull();
  });
  it('a whole game played move by move: the other phone follows every move to the same end', () => {
    const m = match();
    let g = L.start(E, m), other = L.start(E, m), seen = 0;
    while (g.phase !== 'over' && seen < 800) {
      g = play(m, g, 1);
      const r = L.read(E, other, m.moves[seen++]);
      expect(r).not.toBeNull();
      other = E.apply(other, r.action);
    }
    expect(g.phase).toBe('over');
    expect(board(other)).toBe(board(g));
    expect(m.status).toBe('done');
    expect(m.winner).toBe(g.winner);
    expect(['ko', 'nomosje']).toContain(m.end);
    // the document stays well under the database's limits
    expect(m.state.length).toBeLessThan(200000);
    expect(JSON.stringify(m.moves).length).toBeLessThan(100000);
    expect(Math.max(...m.moves.map((x: any) => x.a.length))).toBeLessThan(600);
  });
  it('coming back later replays the moves to the same board', () => {
    const m = match({ joinedAt: 1700000000001 });   // a shuffle whose game lasts past 25 moves
    const g = play(m, L.start(E, m), 25);
    const r = L.load(E, m, 'v1');
    expect(r.n).toBe(25);
    expect(board(r.g)).toBe(board(g));
  });
  it('after an update the game goes on from the stored board', () => {
    const m = match();
    const g = play(m, L.start(E, m), 25);
    const r = L.load(E, m, 'v2');
    expect(board(r.g)).toBe(board(g));
    const g2 = play(m, r.g, 5, 'v2');            // moves of two versions in one game
    expect(board(L.load(E, m, 'v2').g)).toBe(board(g2));
  });
});

describe('friend match: what gets refused', () => {
  it('a move out of turn, an impossible move and broken text', () => {
    const m = match();
    const g = L.start(E, m), actor = E.actor(g);
    expect(L.read(E, g, { p: 1 - actor, a: '{"type":"endTurn"}' })).toBeNull();
    expect(L.read(E, g, { p: actor, a: '{"type":"endTurn"}' })).toBeNull();                 // setup: choose a Mosje first
    expect(L.read(E, g, { p: actor, a: '{"type":"chooseActive","uid":"p9-9"}' })).toBeNull();
    expect(L.read(E, g, { p: actor, a: 'not json' })).toBeNull();
    expect(L.load(E, match({ moves: [{ p: actor, a: '{"type":"endTurn"}', v: 'v1' }] }), 'v1').error).toBe('move');
  });
  it('a friend’s stored board and name can’t put a tag on your page', () => {
    const m = match({ host: side('<img src=x>', 0) });
    expect(L.start(E, m).players[0].name).toBe('‹img src=x›');
    const bad = { players: [{ hand: [{ uid: '"><img src=x onerror=alert(1)>', id: 'gym' }] }, {}], queue: [], log: [] };
    const r = L.load(E, match({ moves: [{ p: 0, a: '{}', v: 'old' }], state: JSON.stringify(bad) }), 'v1');
    expect(JSON.stringify(r.g)).not.toContain('<img');
    expect(r.g.players[0].hand[0].uid).not.toContain('"');
    expect(L.load(E, match({ moves: [{ p: 0, a: '{}', v: 'old' }], state: 'x' }), 'v1').error).toBe('state');
  });
});

describe('friend match: your games list', () => {
  const rows = [
    match({ id: 'done', status: 'done', winner: 0, updatedAt: 9 }),
    match({ id: 'invite', status: 'open', guest: null, players: ['gan'], updatedAt: 8 }),
    match({ id: 'theirs', moves: [{}], turnOf: 1, updatedAt: 7 }),
    match({ id: 'ready', updatedAt: 6 }),
    match({ id: 'yours', moves: [{}], turnOf: 0, updatedAt: 5 })
  ];
  it('names what each game is for you and puts your turn first', () => {
    expect(L.sort(rows, 'gan').map((m: any) => m.id)).toEqual(['yours', 'ready', 'theirs', 'invite', 'done']);
    expect(L.row(rows[0], 'gan')).toEqual({ seat: 0, them: 'Sander', kind: 'won' });
    expect(L.row(rows[0], 'san')).toEqual({ seat: 1, them: 'Gandalf', kind: 'lost' });
    expect(L.row(rows[4], 'san').kind).toBe('theirs');
  });
});

describe('friend match: the friend list and invites by name', () => {
  it('an invite by name is "asked" for the friend and on top; for the asker it carries their name', () => {
    const m = match({ id: 'n', status: 'open', guest: null, toName: 'Sander', updatedAt: 1 });
    expect(L.row(m, 'gan')).toEqual({ seat: 0, them: 'Sander', kind: 'invite' });
    expect(L.row(m, 'san')).toEqual({ seat: 1, them: 'Gandalf', kind: 'asked' });
    expect(L.sort([match({ id: 'yours', moves: [{}], turnOf: 1, updatedAt: 9 }), m], 'san').map((x: any) => x.id)).toEqual(['n', 'yours']);
  });
  it('a rematch has one fixed id', () => {
    expect(L.rematchId('abc')).toBe('abc-r');
    expect([L.isRematch('abc-r'), L.isRematch('abc')]).toEqual([true, false]);
  });
  it('online first, then by name; quiet for two and a half minutes is offline', () => {
    const now = 1_000_000;
    const list = L.friends([{ key: 'z', name: 'Zed' }, { key: 'a', name: 'Anna' }, { key: 'b', name: 'Bo' }],
      { z: { at: now - 30_000, pic: 'p1' }, b: { at: now - 151_000 } }, now);
    expect(plain(list.map((f: any) => [f.uid, f.online]))).toEqual([['z', true], ['a', false], ['b', false]]);
    expect(list[0].look.pic).toBe('p1');
  });
});
