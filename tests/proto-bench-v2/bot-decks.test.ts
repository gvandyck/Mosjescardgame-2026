// The bot's own decks in Auto battle (Gandalf, 31 Dec 2026: "make sure the bot decks are updated and are all different from eachother").
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
/* The game's own script list, so a new engine or bot file is never forgotten here. */
const FILES = [...html.matchAll(/<script src="(js\/(?:deck|bot[^"/]*|engine\/[^"]+|app\/(?:bot-decks|autobattle-rules))\.js)"/g)].map((m) => m[1]);
const ctx: any = vm.createContext({ console, Date, Math, JSON });
ctx.globalThis = ctx;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const E = ctx.MosjesEngine, B = ctx.MosjesBot, R = ctx.MosjesAutoRules;
E.setDeck(ctx.MOSJES_DECK);
const starters = ctx.MOSJES_DECK.decks.filter((d: any) => d.starter);
const bots: any[] = ctx.MosjesBotDecks || starters;   // before 31 Dec the bot had only the two starter decks
const basic = (id: string) => E.def(id).energy === 'basic';

describe('the bot decks', () => {
  it('there are more than the two starter decks, each with its own name and id', () => {
    expect(bots.length).toBeGreaterThanOrEqual(8);
    expect(new Set(bots.map((d) => d.id)).size).toBe(bots.length);
    expect(new Set(bots.map((d) => d.name)).size).toBe(bots.length);
  });
  it('each is a legal deck of 30 cards that are in the game now', () => {
    bots.forEach((d) => {
      Object.keys(d.cards).forEach((id) => {
        expect(E.def(id), d.id + ': ' + id).toBeTruthy();
        if (!basic(id)) expect(d.cards[id], d.id + ': ' + id).toBeLessThanOrEqual(E.def(id).limit || 2);
      });
      expect(R.size(d.cards), d.id).toBe(30);
    });
  });
  it('no Mosje is in two bot decks', () => {
    const all = bots.flatMap((d) => Object.keys(d.cards).filter((id) => E.def(id).kind === 'mosje'));
    expect(all.filter((id, i) => all.indexOf(id) !== i)).toEqual([]);
  });
  it('two bot decks, or a bot deck and a starter deck, share at most a third of their cards (Basic Energy aside)', () => {
    const own = (d: any) => Object.keys(d.cards).filter((id) => !basic(id));
    bots.forEach((a, i) => bots.slice(i + 1).concat(starters).forEach((b) => {
      const same = own(a).reduce((n, id) => n + Math.min(a.cards[id], b.cards[id] || 0), 0);
      const size = own(a).reduce((n, id) => n + a.cards[id], 0);
      expect(same / size, a.id + ' and ' + b.id).toBeLessThanOrEqual(1 / 3);
    }));
  });
  it('a card that only works with one Mosje sits with that Mosje', () => {
    bots.forEach((d) => {
      const names = Object.keys(d.cards).map(E.def).filter((c: any) => c.kind === 'mosje').map((c: any) => c.name).join(' ');
      Object.keys(d.cards).map(E.def).forEach((c: any) => {
        const m = (c.playWith || []).concat((/Attach (?:only )?to an? (\w+)[.:]/.exec(c.text || '') || []).slice(1));
        m.forEach((who: string) => expect(names, d.id + ': ' + c.id).toContain(who));
      });
    });
  });
  it('the opponent list shows the bot decks, not the starter decks', () => {
    const list = R.pool([], bots, 'me');
    expect(list.map((d: any) => d.key)).toEqual(bots.map((d) => 'bot:' + d.id));
    expect(list[0]).toMatchObject({ kind: 'bot', size: 30 });
    expect(fs.readFileSync(path.join(ROOT, 'js/app/autobattle-pool.js'), 'utf8')).toContain('MosjesBotDecks');
  });
  it('the bot can play every one of them, both seats, to the end without an illegal move', () => {
    bots.forEach((d, i) => [0, 1].forEach((seat) => {
      const other = bots[(i + 1) % bots.length], decks = seat ? [other, d] : [d, other];
      let s = E.newGame({ seed: d.id + seat, decks: decks.map((x) => ({ id: x.id, cards: x.cards })), turnLimit: 30, tieBreak: 'ko' });
      for (let n = 0; n < 20000 && s.phase !== 'over'; n++) s = E.apply(s, B.next(s, E.actor(s)) || { type: 'endTurn' });
      expect(s.phase, d.id).toBe('over');
    }));
  });
});
