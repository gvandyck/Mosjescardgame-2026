// Bench v2: profile pictures of Bowie, Vianna poes, Daggoe and the cockatoos (Gandalf, 26 Dec 2026), beside Stormey in Looks.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore: plain .mjs helper
import { load, ROOT } from './flex-load.mjs';

const { g } = load();
const IDS = ['pic-bowie-scar', 'pic-bowie-torn-ear', 'pic-bowie-meow', 'pic-bowie-high-five', 'pic-bowie-sofa', 'pic-vianna', 'pic-vianna-close',
  'pic-daggoe', 'pic-daggoe-wind', 'pic-kaketoe', 'pic-kaketoes', 'pic-daggoe-happy', 'pic-daggoe-tongue', 'pic-kaketoe-loud', 'pic-kaketoes-loud'];

describe('cat pictures', () => {
  it.each(IDS)('%s is for sale at the price of Stormey and has a small picture', (id) => {
    const item = g.MosjesFlexShop.item(id);
    expect(item).toMatchObject({ kind: 'pic', price: g.MosjesFlexShop.item('pic-stormey').price });
    const file = path.join(ROOT, 'img/pics', id.slice(4) + '.webp');
    expect(fs.existsSync(file)).toBe(true);
    expect(fs.statSync(file).size).toBeLessThan(60000);
  });

  const share = (refuse: (d: any) => boolean) => {
    const sent: any[] = [];
    const setDoc = async (_r: any, d: any) => {
      if (refuse(d)) throw Object.assign(new Error('refused'), { code: 'permission-denied' });
      sent.push(d);
    };
    const w: any = { MosjesSave: { mode: 'cloud', cloud: { api: () => ({ fs: { setDoc } }), uid: () => 'me' } } };
    new Function('window', fs.readFileSync(path.join(ROOT, 'js/app/flex-share.js'), 'utf8'))(w);
    return { put: w.MosjesFlexShare.putLook, sent };
  };
  it('a database that does not know the cat yet: friends see your letter, and keep your frame, banner and case', async () => {
    const old = share((d) => /^pic-(bowie|vianna)/.test(d.pic));
    await old.put({}, { pic: 'pic-bowie-scar', frame: 'frame-orbit', banner: 'mat-gym', case: 'case-fire', slots: 3 });
    expect(old.sent).toEqual([{ pic: '', frame: 'frame-orbit', banner: 'mat-gym', case: 'case-fire', slots: 3 }]);
  });
  it.each(['pic-daggoe-wind', 'pic-kaketoes'])('%s: the same', async (pic) => {
    const old = share((d) => d.pic === pic);
    await old.put({}, { pic, frame: 'frame-orbit' });
    expect(old.sent).toEqual([{ pic: '', frame: 'frame-orbit' }]);
  });
});
