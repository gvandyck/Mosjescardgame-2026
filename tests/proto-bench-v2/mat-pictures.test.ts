// Bench v2: every playmat is a profile picture too (Gandalf, 24 Dec 2026). You can wear it for as long as you have the playmat.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore: plain .mjs helper
import { load, player, ROOT } from './flex-load.mjs';

const CTX = { level: 99, now: Date.UTC(2026, 11, 24, 12) };
let g: any, S: any;
beforeEach(() => { ({ g } = load()); g.MosjesPics = { matReady: (id: string) => id.startsWith('mat-') }; S = g.MosjesFlexShop; });

describe('playmats as profile pictures', () => {
  it('comes with the playmat, costs nothing and saves nothing extra', () => {
    const p = player({ coins: 500 });
    expect(S.matPics(p)).toEqual([]);
    expect(S.equip(p, 'pic', 'pic-mat-daken')).toBe(false);
    S.grant(p, 'mat-daken');
    expect(S.matPics(p).map((x: any) => x.id)).toEqual(['pic-mat-daken']);
    expect(S.equip(p, 'pic', 'pic-mat-daken')).toBe(true);
    expect(S.worn(p)).toMatchObject({ pic: 'pic-mat-daken', mat: '' });   // the board itself does not change
    expect(p.coins).toBe(500);
    expect(Object.keys(p.flex.own)).toEqual(['mat-daken']);
  });
  it('cannot be bought or worn as a playmat', () => {
    const p = player({ coins: 1e6 });
    expect(S.get(p, 'pic-mat-daken', CTX).why).toBe('mat');
    expect(p.coins).toBe(1e6);
    S.grant(p, 'mat-daken');
    expect(S.equip(p, 'mat', 'pic-mat-daken')).toBe(false);
    expect(S.item('pic-mat-nothing')).toBe(null);
  });
  it('goes when a rented playmat goes', () => {
    const p = player({ coins: 1e6 });
    expect(S.get(p, 'mat-podium', CTX).ok).toBe(true);
    S.equip(p, 'pic', 'pic-mat-podium');
    expect(S.worn(p).pic).toBe('pic-mat-podium');
    delete p.flex.rent['mat-podium'];
    expect(S.worn(p).pic).toBe('');
  });
  it('every playmat has its own small square picture', () => {
    S.items('mat').forEach((x: any) => {
      const f = path.join(ROOT, 'img/pics', x.id + '.webp');
      expect(fs.existsSync(f), f).toBe(true);
      expect(fs.statSync(f).size).toBeLessThan(120 * 1024);
    });
  });
});

describe('what friends get, while the online database may not know the picture yet', () => {
  const share = (refuse: (d: any) => boolean) => {
    const sent: any[] = [];
    const setDoc = async (_ref: any, d: any) => {
      if (refuse(d)) throw Object.assign(new Error('refused'), { code: 'permission-denied' });
      sent.push(d);
    };
    const w: any = { MosjesSave: { mode: 'cloud', cloud: { api: () => ({ fs: { setDoc } }), uid: () => 'me' } } };
    new Function('window', fs.readFileSync(path.join(ROOT, 'js/app/flex-share.js'), 'utf8'))(w);
    return { put: w.MosjesFlexShare.putLook, sent };
  };
  it('sends the playmat picture; when it is refused, the rest still goes, with your letter', async () => {
    const ok = share(() => false), old = share((d) => /^pic-mat-/.test(d.pic));
    await ok.put({}, { pic: 'pic-mat-daken', slots: 3 });
    expect(ok.sent).toEqual([{ pic: 'pic-mat-daken', slots: 3 }]);
    await old.put({}, { pic: 'pic-mat-daken', slots: 3 });
    expect(old.sent).toEqual([{ pic: '', slots: 3 }]);
  });
  it('any other refusal is still an error', async () => {
    const s = share(() => true);
    await expect(s.put({}, { pic: 'pic-snow' })).rejects.toThrow('refused');
  });
});
