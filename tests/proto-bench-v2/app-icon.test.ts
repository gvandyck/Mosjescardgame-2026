// The app icon (Gandalf, 7 Dec 2026: a home-screen shortcut showed a plain "M"). Every icon link must resolve in the
// built site that deploy-bench.yml uploads, from the game's own address and from the root address that forwards to it.
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const DIST = path.resolve('prototypes/bench-v2/dist');
const GAME = path.join(DIST, 'prototypes/bench-v2');

/* <link rel href sizes> tags of a page, as objects. */
function links(html: string) {
  return [...html.matchAll(/<link\s[^>]*>/g)].map(([tag]) => Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]])));
}
/* Width, height and "has alpha" from a PNG's header. */
function png(file: string) {
  const b = readFileSync(file);
  expect(b.toString('ascii', 1, 4), file).toBe('PNG');
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), alpha: b[25] === 4 || b[25] === 6 };
}

beforeAll(() => { execFileSync('node', ['prototypes/bench-v2/tools/build-hosting.cjs']); }, 60000);

describe.each([['the game page', path.join(GAME, 'index.html')], ['the root page', path.join(DIST, 'index.html')]])('%s', (_name, page) => {
  const html = () => readFileSync(page, 'utf8');
  const find = (rel: string) => links(html()).filter((l) => l.rel === rel);
  const file = (href: string) => path.resolve(path.dirname(page), href);

  it('links a favicon, a 180px home-screen icon and the manifest, and all of them exist', () => {
    expect(find('icon').map((l) => l.type).sort()).toEqual(['image/png', 'image/svg+xml']);
    expect(find('apple-touch-icon')).toHaveLength(1);
    expect(find('manifest')).toHaveLength(1);
    for (const l of [...find('icon'), ...find('apple-touch-icon'), ...find('manifest')]) expect(existsSync(file(l.href)), l.href).toBe(true);
    expect(png(file(find('apple-touch-icon')[0].href))).toEqual({ w: 180, h: 180, alpha: false });   // iOS paints see-through black
  });
  it('names the home-screen shortcut Mosjes', () => {
    expect(html()).toContain('<meta name="apple-mobile-web-app-title" content="Mosjes">');
  });
});

describe('the web manifest', () => {
  const at = path.join(GAME, 'manifest.webmanifest');
  const read = () => JSON.parse(readFileSync(at, 'utf8'));

  it('is called Mosjes, opens the game and keeps the normal browser (Google sign-in uses a pop-up)', () => {
    const m = read();
    expect([m.name, m.short_name, m.display]).toEqual(['Mosjes Card Game', 'Mosjes', 'browser'])   // full name since 20 Dec (the game is called Mosjes Card Game); the home-screen label stays Mosjes;
    expect(path.resolve(path.dirname(at), m.start_url, 'index.html')).toBe(path.join(GAME, 'index.html'));
  });
  it('has 192 and 512 icons plus a maskable one, each the size it says', () => {
    const icons = read().icons;
    expect(icons.map((i: any) => i.sizes + ' ' + i.purpose).sort()).toEqual(['192x192 any', '512x512 any', '512x512 maskable']);
    for (const i of icons) {
      const { w, h } = png(path.resolve(path.dirname(at), i.src));
      expect(w + 'x' + h, i.src).toBe(i.sizes);
    }
  });
});
