// Loads the real coin-sink modules (profile-flex) into a vm, with the real coin ledger. `log` notes every coin change the
// ledger made.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

export const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/market/config.js', 'js/deck.js', 'js/market/time.js', 'js/app/packs-opened.js', 'js/app/sinks-config.js',
  'js/app/ledger.js',
  'js/app/rent.js', 'js/app/flex-shop.js', 'js/app/trophy-count.js', 'js/app/trophy-rules.js', 'js/app/trophy-cabinet.js',
  'js/app/numbered.js', 'js/app/vitrine.js'];

export function load() {
  const ctx = vm.createContext({ console, Date, Math, JSON, Intl });
  ctx.window = ctx; ctx.globalThis = ctx;
  FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  const log = [], change = ctx.MosjesLedger.change;
  ctx.MosjesLedger.change = (p, delta, reason, extra) => {
    const ok = change(p, delta, reason, extra);
    if (ok && delta) log.push({ delta, reason, extra });
    return ok;
  };
  return { g: ctx, log };
}

export const player = (o = {}) => Object.assign({ coins: 0, collection: {}, copies: {}, slabs: [], stats: { games: 0, wins: 0, losses: 0 } }, o);
