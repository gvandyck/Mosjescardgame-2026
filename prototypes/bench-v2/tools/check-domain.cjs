// Looks at the real addresses during the move to mosjes.nl (docs/proto-bench-v2/MOSJES-NL-PLAN.md). Only opens pages.
//   node prototypes/bench-v2/tools/check-domain.cjs before     mosjes.nl answers over https (certificate + domain ready)
//   node prototypes/bench-v2/tools/check-domain.cjs release    after release A: mosjes.nl serves this build, www and http forward,
//                                                              eightytwenty.nl/MCG/ still plays without handing over
//   node prototypes/bench-v2/tools/check-domain.cjs moved      after release B: eightytwenty.nl/MCG/ hands over to mosjes.nl
// Run it after a build of the same commit (it compares version.json with dist-domain/site/version.json).
'use strict';
const fs = require('fs'), path = require('path');
const stage = process.argv[2], NEW = 'https://mosjes.nl', OLD = 'https://eightytwenty.nl';
if (!['before', 'release', 'moved'].includes(stage)) { console.error('Say before, release or moved.'); process.exit(2); }
let bad = 0;
const say = (ok, what, seen) => { if (!ok) bad += 1; console.log((ok ? 'ok    ' : 'WRONG ') + what + (ok || !seen ? '' : '  (seen: ' + seen + ')')); };
const open = (u, manual) => fetch(u, { cache: 'no-store', redirect: manual ? 'manual' : 'follow' });
const hop = async (from, to) => { const r = await open(from, true); say(r.status === 302 && r.headers.get('location') === to, from + ' → ' + to, r.status + ' ' + r.headers.get('location')); };

(async () => {
  try {
    const r = await open(NEW + '/');
    say(r.ok, 'https://mosjes.nl/ opens with a valid certificate', r.status);
  } catch (e) { say(false, 'https://mosjes.nl/ opens with a valid certificate', e.cause ? e.cause.code || e.cause.message : e.message); }
  if (stage !== 'before') {
    const here = JSON.parse(fs.readFileSync(path.join(__dirname, '../dist-domain/site/version.json'), 'utf8')).v;
    const there = await (await open(NEW + '/version.json')).text();
    say(there.includes(here), 'mosjes.nl serves this build (' + here + ')', there.slice(0, 80));
    const page = await (await open(NEW + '/')).text();
    say(page.includes('js/move/arrive.js') && !page.includes('js/move/move.js'), 'mosjes.nl takes players in and never hands over');
    await hop('https://www.mosjes.nl/?play=x', NEW + '/?play=x');
    await hop('http://mosjes.nl/?play=x', NEW + '/?play=x');
    await hop(NEW + '/index.html', '/');
    const fire = await open(NEW + '/js/app/cloud/config.js');
    say(fire.ok, 'the Firebase settings are there', fire.status);
    const mcg = await (await open(OLD + '/MCG/')).text();
    say(stage === 'moved' ? mcg.includes('js/move/move.js') && mcg.includes('data-to="https://mosjes.nl"') : !mcg.includes('js/move/'),
      stage === 'moved' ? 'eightytwenty.nl/MCG/ hands players over to mosjes.nl' : 'eightytwenty.nl/MCG/ still plays as before');
  }
  console.log(bad ? bad + ' thing(s) WRONG' : 'All good.');
  process.exit(bad ? 1 : 0);
})();
