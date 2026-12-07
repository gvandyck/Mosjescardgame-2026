// Bench v2 "Track": the phone messages. What one run sends (tools/push/plan.cjs) and the Web Push encryption against the
// example in RFC 8291. The whole sender on the emulator: cloud/track-push.cloud.mjs.
import { describe, it, expect } from 'vitest';
import crypto from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Push = require('../../prototypes/bench-v2/tools/push/webpush.cjs');
const { plan, CAP } = require('../../prototypes/bench-v2/tools/push/plan.cjs');
const ctx: any = vm.createContext({});
ctx.window = ctx;
vm.runInContext(fs.readFileSync('prototypes/bench-v2/js/market/track-match.js', 'utf8'), ctx);

const UA = 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4';
const AS = { privateKey: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', salt: 'DGv6ra1nlYgDCS1FRnbzlw' };

describe('Web Push', () => {
  it('encrypts exactly like the RFC 8291 example', () => {
    expect(Push.publicKey(AS.privateKey)).toBe('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8');
    const body = Push.encrypt({ keys: { p256dh: UA, auth: 'BTBZMqHH6r4Tts7J_aSIgg' } }, 'When I grow up, I want to be a watermelon', AS);
    expect(body.subarray(0, 48).toString('base64url')).toBe('DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27ml');
    expect(body.subarray(86).toString('base64url')).toBe('8pfeW0KbunFT06SuDKoJH9Ql87S1QUrdirN6GcG7sFz1y1sqLgVi1VhjVkHsUoEsbI_0LpXMuGvnzQ');
  });
  it('signs who we are with a signature the public key accepts, for that push service only', () => {
    const header = Push.vapid('https://fcm.googleapis.com/fcm/send/abc', AS.privateKey, 'https://example.org/', 0);
    const [, jwt, k] = header.match(/^vapid t=(.+), k=(.+)$/)!;
    const [h, p, sig] = jwt.split('.'), raw = Buffer.from(k, 'base64url');
    expect(JSON.parse(Buffer.from(p, 'base64url').toString()).aud).toBe('https://fcm.googleapis.com');
    const key = crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: raw.subarray(1, 33).toString('base64url'), y: raw.subarray(33).toString('base64url') } });
    expect(crypto.verify('sha256', Buffer.from(h + '.' + p), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(sig, 'base64url'))).toBe(true);
  });
  it('only ever calls a browser’s push service', () => {
    expect(Push.trusted('https://fcm.googleapis.com/fcm/send/x')).toBe(true);
    expect(Push.trusted('https://web.push.apple.com/x')).toBe(true);
    expect(Push.trusted('http://fcm.googleapis.com/x')).toBe(false);
    expect(Push.trusted('https://evil.example/fcm.googleapis.com')).toBe(false);
    expect(Push.trusted('https://fcm.googleapis.com.evil.example/x')).toBe(false);
  });
});

const slab = (key: string, cardId = 'gym', seller: string | null = null) => ({ key, kind: 'slab', cardId, finish: 'holo', grade: 9, seller });
const loose = (uid: string, cardId = 'gym') => ({ key: 'c:' + uid, kind: 'loose', cardId, finish: 'normal', copy: uid, seller: null });
const player = { uid: 'p', doc: { cards: { gym: { slabs: true, loose: true, off: [] } }, mine: [] } };
const run = (state: any, items: any[], o: any = {}) => plan({ state, items, players: [player], watched: ['gym'], now: 1000, day: '2026-12-07',
  match: ctx.MosjesTrackMatch, cardName: (id: string) => id, finishName: (f: string) => f, ...o });

describe('what one run sends', () => {
  it('the first run only takes note; after that each new copy once, one message per card', () => {
    const first = run(null, [slab('s:1'), loose('a')]);
    expect(first.messages).toEqual([]);
    const next = run(first.state, [slab('s:1'), loose('a'), slab('s:2'), loose('b')]);
    expect(next.messages).toEqual([{ uid: 'p', cardId: 'gym', title: 'gym is for sale', body: 'Slab 9 holo, Loose normal' }]);
    expect(run(next.state, [slab('s:1'), loose('a'), slab('s:2'), loose('b')]).messages).toEqual([]);
  });
  it('loose copies of a card nobody watched before are only noted; a copy sold again is news again', () => {
    const start = run(null, [], { watched: [] });
    const noted = run(start.state, [loose('a')]);
    expect(noted.messages).toEqual([]);
    const gone = run(noted.state, []);
    expect(run(gone.state, [loose('a')]).messages).toHaveLength(1);
  });
  it('a slab that was taken back and returns is not news', () => {
    const a = run(run(null, []).state, [slab('s:1')]);
    expect(run(run(a.state, []).state, [slab('s:1')]).messages).toEqual([]);
  });
  it('never your own sale, and at most ' + CAP + ' messages a day', () => {
    const empty = run(null, []).state;
    expect(run(empty, [slab('l:1', 'gym', 'p')]).messages).toEqual([]);
    const full = { ...empty, sent: { p: { day: '2026-12-07', n: CAP } } };
    expect(run(full, [slab('s:9')]).messages).toEqual([]);
    expect(run(full, [slab('s:9')], { day: '2026-12-08' }).messages).toHaveLength(1);
  });
});
