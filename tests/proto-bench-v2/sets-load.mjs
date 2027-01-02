// Bench v2: loads the real engine + bot in a vm (same as engine-cards.test.ts) and gives small board helpers for the
// sets tests of 9 Dec 2026 (sets-*.test.ts).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../prototypes/bench-v2');
const FILES = ['js/deck.js', 'js/engine/core.js', 'js/engine/effects-lib.js', 'js/engine/setup.js', 'js/engine/random-deck.js', 'js/engine/costs.js', 'js/engine/damage.js',
  'js/engine/legal.js', 'js/engine/actions.js', 'js/engine/react.js', 'js/engine/attack.js', 'js/engine/attack-2.js', 'js/engine/piecies.js',
  'js/engine/piecies-2.js', 'js/engine/piecies-3.js', 'js/engine/piecies-4.js', 'js/engine/substance-ticks.js', 'js/engine/sets.js', 'js/engine/sets-snelle.js',
  'js/engine/sets-attacks.js', 'js/engine/sets-piecies.js', 'js/engine/sets-abilities.js', 'js/engine/mosje-abilities.js', 'js/engine/bank-abilities.js', 'js/engine/effects.js',
  'js/bot-value.js', 'js/bot-boosts.js', 'js/bot-bank.js', 'js/bot-tools.js', 'js/bot.js', 'js/bot-answers.js', 'js/bot-piecies.js',
  'js/bot-moves.js', 'js/bot-combos.js', 'js/bot-lines.js', 'js/bot-score.js', 'js/bot-guess.js', 'js/bot-think.js'];
const ctx = vm.createContext({ console, Date, Math, JSON });
ctx.globalThis = ctx;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
export const E = ctx.MosjesEngine, B = ctx.MosjesBot, deck = ctx.MOSJES_DECK;
E.setDeck(deck);

let n = 0;
export const inst = (id) => ({ uid: 't' + n++, id });
const EN = { P: 'energy-physical', D: 'energy-digital', C: 'energy-creative' };
/* A Mosje in play: energy as letters (P/D/C) or card ids, tools as card ids. */
export const mos = (id, energy = [], damage = 0, tools = []) =>
  ({ ...E.toPlay(inst(id)), energy: energy.map((e) => inst(EN[e] || e)), damage, tools: tools.map(inst) });
/* A board in the main phase of turn 3, player 0 to act. p: { active, bench, hand, deck, discard } */
export function board(p0, p1, extra = {}) {
  const s = E.newGame({ seed: 'sets' });
  s.queue = []; s.phase = 'main'; s.turn = 3; s.current = 0;
  [p0, p1].forEach((b, p) => {
    const pl = s.players[p];
    pl.active = b.active || null; pl.bench = b.bench || []; pl.hand = (b.hand || []).map(inst); pl.ko = [];
    pl.deck = (b.deck || ['energy-physical', 'energy-physical', 'energy-physical', 'energy-physical']).map(inst);
    pl.discard = (b.discard || []).map(inst);
  });
  Object.assign(s, extra);
  return s;
}
export const handUid = (s, p, id) => s.players[p].hand.find((c) => c.id === id).uid;
export const play = (s, id, extra = {}) => E.apply(s, { type: 'play', uid: handUid(s, s.current, id), pay: [], ...extra });
export const attack = (s, index, extra = {}) => E.apply(s, { type: 'attack', index, ...extra });
export const pass = (s) => E.apply(s, { type: 'respond', use: false });
export const respond = (s, id, extra = {}) => E.apply(s, { type: 'respond', use: id, pay: [], ...extra });
export const choose = (s, uid) => E.apply(s, { type: 'choose', uid });
/* Force the dice: E.die returns these, in a loop. */
export function withDice(rolls, fn) {
  const die = E.die; let i = 0;
  E.die = () => rolls[i++ % rolls.length];
  try { return fn(); } finally { E.die = die; }
}
/* Every Mosje card whose friend is one of these. */
export const mosjesOf = (who) => deck.cards.filter((c) => c.kind === 'mosje' && who.indexOf(c.friend || c.name) >= 0).map((c) => c.id);
export const otherMosjes = (who) => deck.cards.filter((c) => c.kind === 'mosje' && who.indexOf(c.friend || c.name) < 0).map((c) => c.id);
export const log = (s) => s.log.map((l) => l.text).join('\n');
