// The move to mosjes.nl (Gandalf, 21 Dec 2026): what a device takes along, the switches, and what the build makes.
// Plan: docs/proto-bench-v2/MOSJES-NL-PLAN.md. The hand-over in a real browser: mosjes-nl-move.spec.js.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url), HOSTING = '../../prototypes/bench-v2/tools/hosting/';
const domain = require(HOSTING + 'domain.cjs'), htaccess = require(HOSTING + 'htaccess.cjs');
require(HOSTING + 'domain/move-data.js');
const M = (globalThis as any).MosjesMove;

/* A stand-in for localStorage. */
const store = (o: Record<string, string> = {}) => {
  const m = new Map(Object.entries(o));
  return { get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => { m.set(k, String(v)); }, removeItem: (k: string) => { m.delete(k); }, all: () => Object.fromEntries(m) };
};

describe('what a device takes along', () => {
  const old = store({ 'mosjes.bench.theme': 'light', 'mosjes.bench.sound': 'off', 'mosjes.bench.cardNotes': JSON.stringify({ c1: 'redo the art ✓', c2: { t: 'x', refs: ['https://eightytwenty.nl/mcg-refs/img/a.png'] } }),
    'mosjes.bench.cardTicks': '["c1"]', 'mosjes.market.visit.u1': '123', 'mosjes.bench.refKey': 'secret', 'mosjes.bench.godmode': '1',
    'mosjes.benchv2.save': '{"local":1}', 'mosjes.benchv2.unsent.u1': '{"doc":{}}', 'other.site': 'x' });

  it('settings, notes and ticks go; the upload key, godmode, test saves and unsent changes stay', () => {
    const got = M.unpack(M.pack(old, '#collection'));
    expect(Object.keys(got.keys).sort()).toEqual(['mosjes.bench.cardNotes', 'mosjes.bench.cardTicks', 'mosjes.bench.sound', 'mosjes.bench.theme', 'mosjes.market.visit.u1']);
    expect(JSON.parse(got.keys['mosjes.bench.cardNotes']).c1).toBe('redo the art ✓');
    expect(got.hash).toBe('#collection');
    expect(M.pack(old, '')).toMatch(/^[A-Za-z0-9_-]+$/);   // safe in an address, nothing to escape
  });
  it('an empty device moves fine, and a broken or foreign #mv= is refused', () => {
    expect(M.unpack(M.pack(store(), ''))).toEqual({ keys: {}, hash: '' });
    expect(() => M.unpack('nonsense')).toThrow();
    const sneaky = Buffer.from(JSON.stringify({ v: 1, keys: { 'mosjes.bench.refKey': 'x', 'mosjes.bench.theme': 'light' }, hash: 'javascript:x' })).toString('base64url');
    expect(M.unpack(sneaky)).toEqual({ keys: { 'mosjes.bench.theme': 'light' }, hash: '' });
  });
  it('what mosjes.nl already has wins, and notes and ticks from both are kept', () => {
    const now = store({ 'mosjes.bench.theme': 'dark', 'mosjes.bench.cardNotes': JSON.stringify({ c1: 'newer', c3: 'only here' }), 'mosjes.bench.cardTicks': '["c3"]' });
    M.apply(now, M.unpack(M.pack(old, '')).keys);
    const a = now.all();
    expect(a['mosjes.bench.theme']).toBe('dark');
    expect(a['mosjes.bench.sound']).toBe('off');
    expect(Object.keys(JSON.parse(a['mosjes.bench.cardNotes'])).sort()).toEqual(['c1', 'c2', 'c3']);
    expect(JSON.parse(a['mosjes.bench.cardNotes']).c1).toBe('newer');
    expect(JSON.parse(a['mosjes.bench.cardTicks']).sort()).toEqual(['c1', 'c3']);
  });
  it('knows when a change still waits to be sent', () => {
    expect(M.waiting(old)).toBe(true);
    expect(M.waiting(store({ 'mosjes.bench.theme': 'x' }))).toBe(false);
  });
});

describe('the switches', () => {
  it('are both on in the repo since the move (22 Dec 2026), and move needs release', () => {
    expect(domain(undefined, {})).toMatchObject({ release: true, move: true, to: 'https://mosjes.nl' });
    expect(() => domain({ release: false, move: true }, {})).toThrow(/release/);
    expect(() => domain({ release: 'yes', move: false }, {})).toThrow(/true or false/);
  });
  it('hand over from eightytwenty.nl and www.eightytwenty.nl only', () => {
    const from = new RegExp(domain(undefined, {}).from);
    for (const h of ['eightytwenty.nl', 'www.eightytwenty.nl']) expect(from.test(h), h).toBe(true);
    for (const h of ['mosjes.nl', 'localhost', 'noteightytwenty.nl.evil.com']) expect(from.test(h), h).toBe(false);
  });
  it('mosjes.nl serves one site: www and http:// go to https://mosjes.nl, never with a 301', () => {
    const t = htaccess.site();
    expect(t).toContain('RewriteCond %{HTTP_HOST} ^www\\. [NC]');
    expect(t).toContain('RewriteCond %{HTTPS} !=on');
    expect(t.match(/https:\/\/mosjes\.nl\/\$1 \[R=302,L\]/g)).toHaveLength(2);
    expect(t).not.toMatch(/R=301/);
  });
});

describe('the build', () => {
  const build = (env: Record<string, string> = {}) => {
    const out = mkdtempSync(path.join(tmpdir(), 'bench-domain-'));
    execFileSync('node', ['prototypes/bench-v2/tools/build-hosting.cjs'], { env: { ...process.env, BENCH_OUT: out, ...env } });
    return out;
  };
  let off: string, on: string;
  beforeAll(() => { off = build({ DOMAIN_MOVE: '0' }); on = build({ DOMAIN_MOVE: '1' }); }, 120000);
  afterAll(() => { for (const d of [off, on]) rmSync(d, { recursive: true, force: true }); });
  const page = (out: string, dir: string) => readFileSync(path.join(out, dir, 'index.html'), 'utf8');

  it('makes the mosjes.nl copy with arrive.js before any game script, and its own .htaccess', () => {
    const site = path.join(off, 'dist-domain/site'), html = page(off, 'dist-domain/site');
    for (const f of ['js/move/move-data.js', 'js/move/arrive.js', 'version.json', 'sw.js', 'assets/fonts/Sora-Variable.woff2']) expect(existsSync(path.join(site, f)), f).toBe(true);
    expect(html.indexOf('js/move/arrive.js')).toBeGreaterThan(0);
    expect(html.indexOf('js/move/arrive.js')).toBeLessThan(html.indexOf('js/app/theme.js'));
    expect(html).not.toContain('js/move/move.js');
    expect(readFileSync(path.join(site, '.htaccess'), 'utf8')).toBe(htaccess.site());
  });
  it('with the switch off, /MCG/ is what it was: no hand-over', () => {
    expect(page(off, 'dist-short/game')).not.toContain('js/move/');
    expect(existsSync(path.join(off, 'dist-short/game/js/move'))).toBe(false);
    expect(existsSync(path.join(off, 'dist-short/mcg'))).toBe(false);
  });
  it('with "move" on, /MCG/ gets only the small hand-over, straight on to mosjes.nl, and the deploy uploads that', () => {
    const dir = path.join(on, 'dist-short/mcg'), files: string[] = [];
    (function walk(d: string, rel: string) {
      for (const e of readdirSync(d, { withFileTypes: true })) e.isDirectory() ? walk(path.join(d, e.name), rel + e.name + '/') : files.push(rel + e.name);
    })(dir, '');
    expect(files.sort()).toEqual(['.htaccess', 'index.html', 'js/move/move-data.js', 'js/move/move.js', 'robots.txt', 'sw.js', 'version.json']);
    const html = page(on, 'dist-short/mcg');
    expect(html).toContain('data-to="https://mosjes.nl" data-base="/MCG/" data-wait="no"');
    expect(html.indexOf('move-data.js')).toBeLessThan(html.indexOf('move.js"'));
    const ht = readFileSync(path.join(dir, '.htaccess'), 'utf8');
    expect(ht).toContain('RewriteRule ^(.+)$ https://mosjes.nl/$1 [R=302,L]');
    expect(ht).not.toMatch(/R=301/);
    expect(readFileSync('.github/workflows/deploy-bench.yml', 'utf8')).toContain("steps.domain.outputs.move == 'true' && 'prototypes/bench-v2/dist-short/mcg/' || 'prototypes/bench-v2/dist-short/game/'");
  });
  it('with "move" on, /MCG/ hands over first thing, to mosjes.nl; mosjes.nl never hands over itself', () => {
    const html = page(on, 'dist-short/game');
    expect(html).toMatch(/<script src="js\/move\/move\.js\?v=\w+" data-from="\(\^\|\\\.\)eightytwenty\\\.nl\$" data-to="https:\/\/mosjes\.nl" data-base="\/MCG\/"><\/script>/);
    expect(html.indexOf('js/move/move.js')).toBeLessThan(html.indexOf('js/app/theme.js'));
    expect(page(on, 'dist-domain/site')).not.toContain('js/move/move.js');
  });
});
