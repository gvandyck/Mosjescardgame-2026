// Has everybody stopped saving? Read only: prints counts and times, never a name, id or card (docs/proto-bench-v2/SHORT-URL-PLAN.md).
//   node tools/saves-quiet.cjs
// Run it twice, a few minutes apart, with nobody playing: the same times both runs = quiet. One of them may be Gandalf's own.
// "without a stamp": saves not opened since the 16 Dec fix, which an old tab can still replace.
'use strict';
const { connect } = require('./firestore-backup.cjs');
const ROOT = 'projects/mosjes-bench/databases/(default)/documents';

async function look(api) {
  const docs = [];
  let pageToken;
  do {
    const queryParams = { pageSize: 300, 'mask.fieldPaths': 'rev' };
    if (pageToken) queryParams.pageToken = pageToken;
    const r = await api.get(ROOT + '/players', { queryParams });
    docs.push(...(r.body.documents || []));
    pageToken = r.body.nextPageToken;
  } while (pageToken);
  return { players: docs.length, unstamped: docs.filter((d) => !(d.fields && d.fields.rev)).length, newest: docs.map((d) => d.updateTime).sort().reverse().slice(0, 5) };
}
module.exports = { look };

if (require.main === module) connect().then(look).then((r) => {
  const clock = (t) => new Date(t).toLocaleString('en-GB', { timeZone: 'Europe/Amsterdam' });
  console.log(r.players + ' players, ' + r.unstamped + ' without a stamp. Now ' + clock(Date.now()) + ' (Dutch time). Newest saves:\n  ' + r.newest.map(clock).join('\n  '));
}).catch((e) => { console.error(e.message || e); process.exitCode = 1; });
