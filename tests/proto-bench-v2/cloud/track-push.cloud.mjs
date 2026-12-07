// Bench v2 "Track": the whole push sender against the Firestore emulator, with a stand-in for the phone's push service.
// Run: npm run test:bench-cloud
import { createRequire } from 'node:module';
import crypto from 'node:crypto';
import { describe, it, expect, beforeAll } from 'vitest';

const require = createRequire(import.meta.url);
const { open } = require('../../../prototypes/bench-v2/tools/push/firestore.cjs');
const { run } = require('../../../prototypes/bench-v2/tools/push/send.cjs');
const PROJECT = 'demo-mosjes-push';
const vapid = crypto.createECDH('prime256v1'); vapid.generateKeys();
const privateKey = vapid.getPrivateKey().toString('base64url');
const phone = crypto.createECDH('prime256v1'); phone.generateKeys();
const sub = (end) => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/' + end, keys: { p256dh: phone.getPublicKey().toString('base64url'), auth: crypto.randomBytes(16).toString('base64url') } });

let db;
const posts = [], logs = [];
const post = async (url) => { posts.push(url); return { status: url.endsWith('dead') ? 410 : 201 }; };
const go = (now) => run({ db, privateKey, post, now, log: (t) => logs.push(t) });

beforeAll(async () => {
  process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
  await fetch('http://127.0.0.1:8080/emulator/v1/projects/' + PROJECT + '/databases/(default)/documents', { method: 'DELETE' });
  db = await open({ project_id: PROJECT });
});

describe('the push sender', () => {
  it('tells a player once about a new copy of a tracked card, never about their own sale, and drops dead phones', async () => {
    const T = Date.now(), cards = { gym: { slabs: true, loose: true, off: [] } };
    await db.set('market/world', { offset: 0, dealIds: [] });
    await db.set('benchTracks/ann', { cards, mine: [] });
    await db.set('benchPush/ann', { subs: { a: sub('ann'), b: sub('dead'), c: { ...sub('x'), endpoint: 'https://evil.example/x' } } });
    await db.set('benchTracks/bob', { cards, mine: ['u-bob'] });
    await db.set('benchPush/bob', { subs: { a: sub('bob') } });
    await db.set('stock/old', { cardId: 'gym', grade: 9, finish: 'holo', inAt: T });
    await go(T);
    expect(posts).toEqual([]);   // the first run only takes note
    expect((await db.get('site/push')).key).toBeTruthy();

    // Bob sells one slab and one loose copy: Ann hears about it, Bob does not.
    await db.set('stock/n1', { cardId: 'gym', grade: 10, finish: 'normal', inAt: T + 1000 });
    await db.set('sales/Qn1', { seller: 'bob' });
    await db.set('loose/gym_normal', { cardId: 'gym', finish: 'normal', list: [{ uid: 'u-bob' }] });
    await go(T + 60000);
    expect(posts.map((u) => u.split('/').pop()).sort()).toEqual(['ann', 'dead']);
    expect(Object.keys((await db.get('benchPush/ann')).subs).sort()).toEqual(['a', 'c']);

    posts.length = 0;
    await go(T + 120000);
    expect(posts).toEqual([]);

    // A friend's listing: both hear about it.
    await db.set('listings/l1', { status: 'open', seller: 'cat', at: T + 130000, ends: T + 9999999, slab: { cardId: 'gym', grade: 8 } });
    await go(T + 180000);
    expect(posts.map((u) => u.split('/').pop()).sort()).toEqual(['ann', 'bob']);
    expect(logs.join(' ')).not.toMatch(/ann|bob|gym|fcm/);   // public logs: counts only
  });
});
