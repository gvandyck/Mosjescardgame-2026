// Bench v2: ONE button set (Gandalf, 19 Dec 2026: "they are ALL different... go with B").
// Button colours live only in css/mosjes-ui.css (the BUTTONS block + --btn-*/--seg-* tokens) and css/theme-light.css (their light values).
// Any other stylesheet may size and place a button, but never colour it: a rule on a button (.btn, <button>, .iconbtn, .x-close, .chip)
// that sets background / color / border-color / box-shadow to anything but a --btn-* / --seg-* token or "none"/"transparent" fails here.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const CSS = path.resolve(__dirname, '../../prototypes/bench-v2/css');
const OWNERS = new Set(['mosjes-ui.css', 'theme-light.css']);

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    if (p === path.join(CSS, 'casino')) return [];   // the ObbyCasino is a page of its own (casino.html) with its own glass buttons
    return d.isDirectory() ? walk(p) : d.name.endsWith('.css') ? [p] : [];
  });
}
const rel = (p: string) => path.relative(CSS, p).replace(/\\/g, '/');

/* Every plain rule (selector + body), @media blocks opened up. */
function rules(css: string): { sel: string; body: string }[] {
  const out: { sel: string; body: string }[] = [];
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const walkBlock = (s: string) => {
    let i = 0;
    while (i < s.length) {
      const open = s.indexOf('{', i);
      if (open < 0) break;
      const head = s.slice(i, open).trim();
      let depth = 1, j = open + 1;
      for (; j < s.length && depth; j++) { if (s[j] === '{') depth++; else if (s[j] === '}') depth--; }
      const body = s.slice(open + 1, j - 1);
      if (head.startsWith('@keyframes')) { /* skip */ } else if (head.startsWith('@')) walkBlock(body); else out.push({ sel: head, body });
      i = j;
    }
  };
  walkBlock(src);
  return out;
}

/* Buttons that carry their own class name instead of .btn (each is a <button> in js/). */
const NAMED = ['hero-ghost', 'sell-go', 'slab-add', 'sc-buy', 'dr-btn', 'dlogtab', 'trk-btn', 'rc-toggle', 'bulk-chip', 'wheel-go', 'ao-go', 'dend', 'qty-b'];
/* The element a selector styles is a button: its last compound names one (pseudo-elements are decoration, not the button). */
const BUTTON = new RegExp('(\\.btn(?![\\w-])|(^|[^\\w.#-])button(?![\\w-])|\\.iconbtn(?![\\w-])|\\.x-close(?![\\w-])|\\.chip(?![\\w-])|\\.(' + NAMED.join('|') + ')(?![\\w-]))');
/* Split on commas / combinators only outside (...) and [...]. */
function splitTop(s: string, at: RegExp): string[] {
  const out: string[] = []; let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth--;
    if (!depth && at.test(ch)) { out.push(cur); cur = ''; } else cur += ch;
  }
  return out.concat(cur);
}
const isButton = (sel: string) => splitTop(sel, /,/).some((one) => {
  const last = splitTop(one.trim(), /[\s>+~]/).filter(Boolean).pop() || '';
  return !/::?(before|after)/.test(last) && BUTTON.test(last);
});
/* Not a button colour but a meaning, on purpose (keep this list short, and say why). */
const ALLOW = [
  'screens/casino.css | .obby-talk button | background',                  // Daggoe Van Obby's white speech bubble: dark on white, not a page button
  'screens/casino.css | .obby-talk button | color',
  'screens/casino.css | .obby-talk .obby-yes | background',
  'screens/casino.css | .obby-talk .obby-yes | color',
  'screens/deck.css | .cond-copies .chip.in-deck | box-shadow',            // mint ring = this copy is in your deck (a marker, not the button)
  'screens/slabs.css | .seal-panel .chip.in-deck:not(.on) | background',
  'screens/deck.css | .cond-copies .chip.in-deck:not(.on) | background',   // the same mint fill on the deck screen, no outline (19 Dec)   // the same "in your deck" marker as a mint fill (Gandalf, 17 Dec)
];
const PROPS = /(?:^|;)\s*(background(?:-color)?|color|border(?:-color)?|box-shadow)\s*:\s*([^;]+)/g;
const OK = /^(none|transparent|inherit|initial|unset|currentColor|0)$|^var\(--(btn|seg)-[\w-]+\)$/i;
const okValue = (prop: string, v: string) => {
  v = v.replace(/!important/, '').trim();
  if (OK.test(v)) return true;
  // a shadow/fill built only from button tokens (e.g. "0 0 0 6px var(--seg-on-bg)") is fine: no raw colour, no other token
  const rest = v.replace(/var\(--(btn|seg)-[\w-]+\)/g, '');
  if (rest !== v && !/#|rgb|hsl|color-mix|var\(|\b(white|black|red)\b/i.test(rest)) return true;
  if (/^border/.test(prop)) return /^(0|none)$/.test(v) || /^\d+px solid transparent$/.test(v);
  return false;
};

describe('Bench v2 buttons: colours only from the button set', () => {
  it('no stylesheet but mosjes-ui.css / theme-light.css colours a button', () => {
    const bad: string[] = [];
    for (const f of walk(CSS)) {
      if (OWNERS.has(path.basename(f))) continue;
      for (const { sel, body } of rules(fs.readFileSync(f, 'utf8'))) {
        if (!isButton(sel)) continue;
        const where = rel(f) + ' | ' + sel.replace(/\s+/g, ' ').trim();
        for (const m of body.matchAll(PROPS)) if (!okValue(m[1], m[2]) && !ALLOW.includes(where + ' | ' + m[1])) bad.push(where.slice(0, 120) + ' | ' + m[1] + ': ' + m[2].trim());
      }
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });

  it('the button tokens exist, and the main button is white (not red, not mint)', () => {
    const ui = fs.readFileSync(path.join(CSS, 'mosjes-ui.css'), 'utf8');
    for (const t of ['--btn-1-bg', '--btn-1-text', '--btn-2-bg', '--btn-2-text', '--btn-3-text', '--btn-danger-bg', '--btn-off-bg', '--btn-off-text', '--seg-on-bg', '--seg-track']) expect(ui).toContain(t + ':');
    expect(ui).toMatch(/--btn-1-bg:\s*#f6f4fb/i);
    expect(ui).toMatch(/\.btn\.primary\s*\{[^}]*var\(--btn-1-bg\)/);
  });
});
