// Bench v2 (Gandalf, 21 Dec 2026): profile numbers every half hour, not live. The wait before a write, and the poll that
// asks once now, then once per interval, skips a hidden tab, asks again when you come back late, and stops when told.
import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const SRC = fs.readFileSync(path.resolve(__dirname, '../../prototypes/bench-v2/js/app/profile-poll.js'), 'utf8');
function load(doc: any) {
  const ctx: any = { setInterval, clearInterval, Date, Promise, document: doc };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  return ctx.MosjesProfilePoll;
}
function fakeDoc() {
  const fns: any[] = [];
  return { hidden: false, addEventListener: (_: string, f: any) => fns.push(f), removeEventListener: (_: string, f: any) => fns.splice(fns.indexOf(f), 1), fire: () => fns.forEach((f) => f()), fns };
}
const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };
afterEach(() => vi.useRealTimers());

describe('profile writes wait for the half hour', () => {
  const P = load(undefined), H = 30 * 60 * 1000;
  it('the interval is 30 minutes', () => expect(P.EVERY).toBe(H));
  it('first change ever: the short delay', () => expect(P.wait(0, Date.now(), H, 3000)).toBe(3000));
  it('a change 5 minutes after a write waits 25 minutes', () => expect(P.wait(1e6, 1e6 + 5 * 60e3, H, 3000)).toBe(25 * 60e3));
  it('a change long after the last write: the short delay', () => expect(P.wait(1e6, 1e6 + 2 * H, H, 3000)).toBe(3000));
});

describe('a screen asks every half hour, not live', () => {
  it('asks now, then once per interval, not while the tab is hidden, again when you come back late; stop ends it', async () => {
    vi.useFakeTimers();
    const doc = fakeDoc(), P = load(doc), seen: number[] = [];
    let n = 0;
    const stop = P.every(() => Promise.resolve(++n), (a: number) => seen.push(a), 1000);
    await flush();
    expect(seen).toEqual([1]);
    vi.advanceTimersByTime(999); await flush();
    expect(n).toBe(1);
    vi.advanceTimersByTime(1); await flush();
    expect(seen).toEqual([1, 2]);
    doc.hidden = true;
    vi.advanceTimersByTime(3000); await flush();
    expect(n).toBe(2);
    doc.hidden = false; doc.fire(); await flush();
    expect(seen).toEqual([1, 2, 3]);
    doc.fire(); await flush();          // back again at once: no extra ask
    expect(n).toBe(3);
    stop();
    expect(doc.fns.length).toBe(0);
    vi.advanceTimersByTime(5000); await flush();
    expect(n).toBe(3);
  });
});
