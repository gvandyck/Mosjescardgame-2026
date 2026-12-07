// Web Push with Node's own crypto: no packages, so nothing else runs next to the keys.
// Encryption: RFC 8291 (aes128gcm). Who we are: VAPID, RFC 8292. Test: tests/proto-bench-v2/track-push.test.ts.
'use strict';
const crypto = require('node:crypto');

const b64 = (s) => Buffer.from(s, 'base64url');
const hmac = (key, data) => crypto.createHmac('sha256', key).update(data).digest();
const expand = (prk, info, n) => hmac(prk, Buffer.concat([info, Buffer.from([1])])).subarray(0, n);   // HKDF, one block
const label = (s) => Buffer.from(s + '\0');

/* The public half of a private key (both base64url). */
function publicKey(privateKey) {
  const e = crypto.createECDH('prime256v1');
  e.setPrivateKey(b64(privateKey));
  return e.getPublicKey().toString('base64url');
}

/* The message body for one subscription { keys: { p256dh, auth } }. fixed: { privateKey, salt } for the test only. */
function encrypt(sub, text, fixed) {
  const theirs = b64(sub.keys.p256dh), auth = b64(sub.keys.auth);
  const e = crypto.createECDH('prime256v1');
  if (fixed) e.setPrivateKey(b64(fixed.privateKey)); else e.generateKeys();
  const ours = e.getPublicKey(), salt = fixed ? b64(fixed.salt) : crypto.randomBytes(16);
  const ikm = expand(hmac(auth, e.computeSecret(theirs)), Buffer.concat([label('WebPush: info'), theirs, ours]), 32);
  const prk = hmac(salt, ikm);
  const cipher = crypto.createCipheriv('aes-128-gcm', expand(prk, label('Content-Encoding: aes128gcm'), 16), expand(prk, label('Content-Encoding: nonce'), 12));
  const body = Buffer.concat([cipher.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
  const head = Buffer.alloc(21);
  salt.copy(head, 0); head.writeUInt32BE(4096, 16); head[20] = ours.length;
  return Buffer.concat([head, ours, body]);
}

/* The Authorization header for this push service, signed with our private key. */
function vapid(endpoint, privateKey, subject, now) {
  const pub = publicKey(privateKey), raw = b64(pub);
  const key = crypto.createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', d: privateKey,
    x: raw.subarray(1, 33).toString('base64url'), y: raw.subarray(33).toString('base64url') } });
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const unsigned = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject });
  const sig = crypto.sign('sha256', Buffer.from(unsigned), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return 'vapid t=' + unsigned + '.' + sig + ', k=' + pub;
}

/* The push services of the browsers. A player writes their own address, so nothing else is ever called. */
function trusted(endpoint) {
  try {
    const u = new URL(endpoint), h = u.hostname;
    return u.protocol === 'https:' && (h === 'fcm.googleapis.com' || h.endsWith('.push.apple.com') || h.endsWith('.push.services.mozilla.com') || h.endsWith('.notify.windows.com'));
  } catch (e) { return false; }
}

/* → the push service's status code (404 or 410 = this phone is gone). */
async function send(sub, text, privateKey, subject, post) {
  const r = await (post || fetch)(sub.endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000), body: encrypt(sub, text),
    headers: { Authorization: vapid(sub.endpoint, privateKey, subject, Date.now()), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '21600', Urgency: 'normal' } });
  return r.status;
}

module.exports = { publicKey, encrypt, vapid, trusted, send };
