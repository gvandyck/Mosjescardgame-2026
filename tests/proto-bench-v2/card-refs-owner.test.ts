// Who may add reference pictures (Gandalf, 25 Dec 2026: no upload key, his game login does it). Runs the real owner.php and
// upload.php with PHP; Google's answer is faked. Skipped on a computer without PHP.
import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const DIR = 'prototypes/bench-v2/tools/hosting/mcg-refs/';
const hasPhp = spawnSync('php', ['-v']).status === 0;
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (claims: object) => b64({ alg: 'RS256' }) + '.' + b64(claims) + '.c2ln';
const ME = { iss: 'https://securetoken.google.com/mosjes-bench', aud: 'mosjes-bench', sub: 'u1', email: 'Owner@Example.com', email_verified: true };

/* owner_check() with Google answering `status`; gives its answer and the address it asked. */
function check(tok: string, status: number) {
  const code = 'require $argv[1]; $asked = null; $r = owner_check($argv[2], function ($url, $t) use (&$asked, $argv) { $asked = [$url, $t]; return (int) $argv[3]; });' +
    'echo json_encode(["r" => $r, "asked" => $asked]);';
  const p = spawnSync('php', ['-r', code, '--', DIR + 'owner.php', tok, String(status)], { encoding: 'utf8' });
  if (p.status !== 0 || !p.stdout.startsWith('{')) throw new Error(p.stdout + p.stderr);
  return JSON.parse(p.stdout);
}

describe.skipIf(!hasPhp)('mcg-refs: only the owner\'s game login', () => {
  it('lets in an account on the admin list, asking Google with that login', () => {
    const t = token(ME), a = check(t, 200);
    expect(a.r).toBe(200);
    expect(a.asked).toEqual(['https://firestore.googleapis.com/v1/projects/mosjes-bench/databases/(default)/documents/allowlist/owner%40example.com', t]);
  });
  it('refuses a player who is not on the list, and a login Google does not accept', () => {
    for (const s of [404, 403, 401, 400]) expect(check(token(ME), s).r).toBe(403);
  });
  it('says so when Google can not be reached, and does not let anyone in', () => {
    for (const s of [0, 429, 500, 503]) expect(check(token(ME), s).r).toBe(503);
  });
  it('refuses without asking: no login, nonsense, another project, an email that is not verified', () => {
    const bad = ['', 'x', 'a.b.c', token({ ...ME, aud: 'other' }), token({ ...ME, iss: 'https://evil.example' }),
      token({ ...ME, email_verified: false }), token({ ...ME, email: '' }), token({ ...ME, email: ['a'] }), token(ME) + '\r\nX-Evil: 1'];
    for (const t of bad) expect(check(t, 200)).toEqual({ r: 403, asked: null });
  });
  it('an email can not point at another document', () => {
    expect(check(token({ ...ME, email: 'a/../../players/x?y#z' }), 404).asked[0]).toMatch(/\/allowlist\/a%2F\.\.%2F\.\.%2Fplayers%2Fx%3Fy%23z$/);
  });
  it('upload.php refuses a request without a login', () => {
    const p = spawnSync('php', ['-r', '$_SERVER["REQUEST_METHOD"] = "POST"; $_POST = ["key" => "x", "action" => "list"]; require $argv[1];', '--', DIR + 'upload.php'], { encoding: 'utf8' });
    expect(JSON.parse(p.stdout)).toEqual({ error: 'not allowed' });
  });
});

it('the deploy sends the login check along and needs no key', () => {
  const yml = readFileSync('.github/workflows/deploy-bench.yml', 'utf8');
  expect(yml).toContain('mcg-refs/owner.php');
  expect(yml).not.toContain('MCG_REF_KEY');
});
