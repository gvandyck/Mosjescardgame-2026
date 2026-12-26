// Bench v2 coin sinks: firestore.rules lists the same ids and numbered prices as js/app/sinks-config.js.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore: plain .mjs helper
import { load, ROOT } from './flex-load.mjs';

const { g } = load();
const rules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
const S = g.MosjesSinks.flex;
const quoted = (text: string) => [...text.matchAll(/'([^']*)'/g)].map((m) => m[1]).filter(Boolean);
const lookList = (kind: string) => quoted(rules.match(new RegExp("d\\.get\\('" + kind + "', ''\\) in \\[([^\\]]*)\\]"))![1]).sort();

/* Out of the game, still allowed by the online rules: saves from before may name them. */
const GONE = ['mat-podium'];

describe('rules and config stay the same', () => {
  it.each(['sleeve', 'mat', 'pic', 'frame'])('%s ids', (kind) => {
    const want = g.MosjesFlexShop.items(kind).map((x: any) => x.id).concat(kind === 'pic' ? S.drops.map((d: any) => d.id).concat(g.MosjesFlexShop.items('mat').map((x: any) => 'pic-' + x.id)).concat(GONE.map((id) => 'pic-' + id)) : kind === 'mat' ? GONE : []);
    expect(lookList(kind)).toEqual(want.sort());
  });
  it('banner ids: every playmat', () => {
    expect(lookList('banner')).toEqual(g.MosjesFlexShop.items('mat').map((x: any) => x.id).concat(GONE).sort());
  });
  it('display case ids', () => {
    expect(lookList('case')).toEqual(g.MosjesFlexShop.items('case').map((x: any) => x.id).sort());
  });
  it('trophy ids', () => {
    const list = quoted(rules.match(/t\.keys\(\)\.hasOnly\(\[([^\]]*)\]\)/)![1]).sort();
    // + the old ids, still allowed for old saves (set-martin → set-west, 18 Dec)
    expect(list).toEqual(g.MosjesTrophyRules.ids().concat(Object.keys(g.MosjesTrophies.renamed)).sort());
  });
  it('numbered things: price, size and dates', () => {
    const table = rules.match(/function numberedDef\(key\) \{\s*return (\{.*\})\.get\(key, null\);/)![1];
    const inRules = JSON.parse(table.replace(/'/g, '"'));
    const want: any = { [S.mos.key]: { price: S.mos.price, max: S.mos.max, from: 0, until: 0 } };
    S.drops.forEach((d: any) => { want[d.id] = { price: d.price, max: d.max, from: d.from, until: d.until }; });
    expect(inRules).toEqual(want);
  });
});
