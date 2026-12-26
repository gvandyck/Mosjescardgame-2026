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
    g.MosjesSinks.flex.items['mat-rented'] = { kind: 'mat', name: 'Rented', rent: 4000 };
    expect(S.get(p, 'mat-rented', CTX).ok).toBe(true);
    S.equip(p, 'pic', 'pic-mat-rented');
    expect(S.worn(p).pic).toBe('pic-mat-rented');
    delete p.flex.rent['mat-rented'];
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

describe('playmats as the banner on your Profile', () => {
  it('follows the playmat you use until you choose one; the save stays inside what the database rules allow', () => {
    const p = player({ coins: 500 });
    expect(S.bannerMat(p)).toBe('');
    S.grant(p, 'mat-daken'); S.grant(p, 'mat-gym');
    S.equip(p, 'mat', 'mat-daken');
    expect(S.bannerMat(p)).toBe('mat-daken');
    expect(S.equip(p, 'banner', 'ban-mat-gym')).toBe(true);
    expect(S.bannerMat(p)).toBe('mat-gym');
    expect(p.stats.banner).toBe('mat-gym');
    expect(Object.keys(p.flex.wear)).toEqual(['mat']);   // firestore.rules refuse any new key in flex.wear
    expect(S.worn(p)).not.toHaveProperty('banner');       // decks and matches know no banner
    expect(S.equip(p, 'banner', '')).toBe(true);
    expect(S.bannerMat(p)).toBe('mat-daken');
  });
  it('only a playmat you have, for as long as you have it', () => {
    const p = player({ coins: 1e6 });
    expect(S.equip(p, 'banner', 'ban-mat-daken')).toBe(false);
    expect(S.equip(p, 'banner', 'mat-daken')).toBe(false);
    expect(S.get(p, 'ban-mat-daken', CTX).why).toBe('mat');
    g.MosjesSinks.flex.items['mat-rented'] = { kind: 'mat', name: 'Rented', rent: 4000 };
    S.get(p, 'mat-rented', CTX);
    S.equip(p, 'banner', 'ban-mat-rented');
    expect(S.bannerMat(p)).toBe('mat-rented');
    delete p.flex.rent['mat-rented'];
    expect(S.bannerMat(p)).toBe('');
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
  it('a banner the database does not know yet is left out; everything else goes', async () => {
    const old = share((d) => 'banner' in d);
    await old.put({}, { pic: 'pic-mat-daken', banner: 'mat-gym', slots: 3 });
    expect(old.sent).toEqual([{ pic: 'pic-mat-daken', slots: 3 }]);
  });
  it('any other refusal is still an error', async () => {
    const s = share(() => true);
    await expect(s.put({}, { pic: 'pic-snow' })).rejects.toThrow('refused');
  });
});
