// One-time setup of the two secrets for the "Track" phone messages. GANDALF runs this, on his own computer.
//   git show origin/bench-live:prototypes/bench-v2/tools/setup-push.cjs | node -
// It takes the Firebase key file you just downloaded, puts it in GitHub as a secret, makes the push key and puts that
// there too, then deletes the downloaded file. Nothing secret is printed or kept. The public half of the push key needs
// no step: the sender writes it to the game itself (site/push).
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const REPO = 'gvandyck/Mosjescardgame-2026';

const stop = (text) => { console.log(text); process.exit(1); };
const gh = (args, input) => execFileSync('gh', args.concat('--repo', REPO), { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'] });

function keyFile() {
  if (process.argv[2] && process.argv[2] !== '-') return process.argv[2];
  const dir = path.join(os.homedir(), 'Downloads');
  const found = fs.readdirSync(dir).filter((f) => /^mosjes-bench-firebase-adminsdk-.*\.json$/.test(f))
    .map((f) => path.join(dir, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  return found[0] || stop('No key file in your Downloads folder yet. Do step 1 first.');
}

const file = keyFile(), text = fs.readFileSync(file, 'utf8');
let account = null;
try { account = JSON.parse(text); } catch (e) { stop('That file is not a Firebase key.'); }
if (account.project_id !== 'mosjes-bench' || !account.private_key) stop('That key is not for mosjes-bench.');

const have = gh(['secret', 'list']);
gh(['secret', 'set', 'FIREBASE_SERVICE_ACCOUNT'], text);
if (!/^VAPID_PRIVATE_KEY\b/m.test(have)) {   // a new push key would cut off every phone that already said yes
  const e = crypto.createECDH('prime256v1');
  e.generateKeys();
  const raw = e.getPrivateKey();
  gh(['secret', 'set', 'VAPID_PRIVATE_KEY'], Buffer.concat([Buffer.alloc(32 - raw.length), raw]).toString('base64url'));
}
fs.rmSync(file);
console.log('Done: both secrets are in GitHub and the downloaded key file is deleted.');
