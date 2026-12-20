// Bench v2 prototype (Phase 75): static motion checks on prototypes/bench-v2/css.
// - every CSS file with @keyframes also has a prefers-reduced-motion: reduce block (SC-3)
// - the motion tokens exist in mosjes-ui.css :root (SC-1)
// - css/fx-*.css keyframes animate only transform/opacity, durations come from var(--dur-*), no hex colours (SC-2)
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const CSS = path.resolve(__dirname, '../../prototypes/bench-v2/css');

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p) : d.name.endsWith('.css') ? [p] : [];
  });
}
const rel = (p: string) => path.relative(CSS, p).replace(/\\/g, '/');
const read = (p: string) => fs.readFileSync(p, 'utf8');
const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');

/* The body (between the outer braces) of every @keyframes block, found with a brace-matching scan. */
function keyframeBodies(css: string): { name: string; body: string }[] {
  const out: { name: string; body: string }[] = [];
  const re = /@keyframes\s+([\w-]+)\s*\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(css))) {
    let depth = 1, i = re.lastIndex;
    for (; i < css.length && depth; i++) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}') depth--;
    }
    out.push({ name: m[1], body: css.slice(re.lastIndex, i - 1) });
    re.lastIndex = i;
  }
  return out;
}

const ALL = walk(CSS);
const FX = ALL.filter((p) => /^fx-.*\.css$/.test(path.basename(p)));

describe('bench-v2 motion CSS', () => {
  it('finds the CSS files', () => {
    expect(ALL.length).toBeGreaterThan(5);
    expect(FX.length).toBeGreaterThanOrEqual(8);
  });

  it('every file with @keyframes has a prefers-reduced-motion: reduce block', () => {
    const missing = ALL.filter((p) => {
      const s = stripComments(read(p));
      return s.includes('@keyframes') && !s.includes('prefers-reduced-motion: reduce');
    }).map(rel);
    expect(missing).toEqual([]);
  });

  it('mosjes-ui.css :root has the motion tokens', () => {
    const s = read(path.join(CSS, 'mosjes-ui.css'));
    const root = s.slice(s.indexOf(':root'), s.indexOf('}', s.indexOf(':root')));
    const tokens = ['--ease-out', '--ease-in', '--ease-land', '--dur-micro', '--dur-move', '--dur-shake', '--dur-card',
      '--dur-turn', '--dur-turn-block', '--dur-hit', '--dur-ko', '--dur-vs', '--dur-win', '--dur-screen', '--dur-wipe',
      '--dur-step', '--fx-k',
      // Phase 76 moments outside battle
      '--dur-tease', '--dur-tease-top', '--dur-flash', '--dur-seal', '--dur-bars', '--dur-roll', '--dur-hitstop',
      '--dur-slam', '--dur-grail', '--dur-vault', '--dur-buy', '--tease-gold', '--tease-holo'];
    for (const t of tokens) expect(root, t).toMatch(new RegExp('\\s' + t + '\\s*:'));
  });

  it('fx-*.css keyframes only animate transform and opacity', () => {
    const bad: string[] = [];
    for (const p of FX) {
      for (const k of keyframeBodies(stripComments(read(p)))) {
        const props = [...k.body.matchAll(/([\w-]+)\s*:/g)].map((x) => x[1].toLowerCase());
        props.filter((x) => x !== 'transform' && x !== 'opacity').forEach((x) => bad.push(rel(p) + ' @' + k.name + ': ' + x));
      }
    }
    expect(bad).toEqual([]);
  });

  it('fx-*.css durations use var(--dur-*) and there are no hex colours', () => {
    const bad: string[] = [];
    for (const p of FX) {
      const s = stripComments(read(p));
      for (const d of s.matchAll(/animation(?:-duration)?\s*:\s*([^;}]+)/g)) {
        const v = d[1].trim();
        if (/^(?:none|inherit|initial|unset)$/.test(v)) continue;
        // a literal time outside var(...) or no --dur- token at all → not driven by the motion tokens
        if (/\d(?:ms|s)\b/.test(v.replace(/var\([^)]*\)/g, '')) || !v.includes('var(--dur-')) bad.push(rel(p) + ': ' + d[0].trim());
      }
      // a mask's #000 only says "show this part" (alpha), it is not a colour
      for (const h of s.replace(/(?:-webkit-)?mask(?:-image)?\s*:[^;}]+/g, '').matchAll(/#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b/g)) bad.push(rel(p) + ': hex ' + h[0]);
    }
    expect(bad).toEqual([]);
  });
});
