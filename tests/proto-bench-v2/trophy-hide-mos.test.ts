// Bench v2: the owner can hide De Gouden Mos (9 Dec 2026). Default shown; hidden = friends get no Mos; no new database field.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, it, expect, beforeEach } from 'vitest';
// @ts-ignore: plain .mjs helper
import { load, player, ROOT } from './flex-load.mjs';

let g: any, T: any, share: any;
beforeEach(() => {
  ({ g } = load()); T = g.MosjesTrophies;
  g.MosjesFlexShop = { worn: () => ({ pic: '', frame: '', sleeve: '', mat: '' }), banner: () => '', caseLook: () => '', item: () => null, slots: () => 3 };
  g.MosjesSave = { mode: 'local', cloud: null };
  g.Shell = {};
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/app/flex-share.js'), 'utf8'), g, { filename: 'flex-share.js' });
  share = g.MosjesFlexShare;
});
const owner = () => player({ flex: { mos: 7, trophies: { packs: 2 } } });

describe('hide De Gouden Mos', () => {
  it('default: shown, nothing stored', () => {
    const p = owner();
    expect(T.mosHidden(p)).toBe(false);
    expect(share.summary(p).mos).toBe(7);
  });
  it('hidden: friends get no Mos, and the private flag is never published', () => {
    const p = owner(); T.setMosHidden(p, true);
    expect(T.mosHidden(p)).toBe(true);
    const s = share.summary(p);
    expect(s.mos).toBe(0);
    expect(s.trophies).toEqual({ packs: 2 });
    expect(p.flex.mos).toBe(7);   // you keep it
  });
  it('can be shown again', () => {
    const p = owner(); T.setMosHidden(p, true); T.setMosHidden(p, false);
    expect(T.mosHidden(p)).toBe(false);
    expect(share.summary(p).mos).toBe(7);
    expect(p.flex.trophies).toEqual({ packs: 2 });
  });
  it('the flag does not count as a trophy', () => {
    const p = owner(); T.setMosHidden(p, true);
    expect(T.view(p).every((v: any) => v.id !== 'hideMos')).toBe(true);
  });
});
