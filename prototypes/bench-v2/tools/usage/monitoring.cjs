// The real Firestore counts, from Google Cloud Monitoring (the numbers the bill is made from). No packages.
// The service account needs the role "Monitoring Viewer" (docs/proto-bench-v2/USAGE-WATCH.md).
'use strict';
const crypto = require('node:crypto');

const METRIC = { reads: 'document/read_count', writes: 'document/write_count', deletes: 'document/delete_count' };

async function token(account) {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1000);
  const unsigned = part({ alg: 'RS256', typ: 'JWT' }) + '.' + part({ iss: account.client_email, scope: 'https://www.googleapis.com/auth/monitoring.read',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const jwt = unsigned + '.' + crypto.sign('sha256', Buffer.from(unsigned), account.private_key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
  if (!r.ok) throw Object.assign(new Error('sign-in refused'), { code: 'sign-in-' + r.status });
  return (await r.json()).access_token;
}

/* Midnight Pacific time (when the free amounts start again) before `now`, in ms. */
function pacificMidnight(now) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const p = Object.fromEntries(f.formatToParts(new Date(now)).map((x) => [x.type, x.value]));
  const sinceMidnight = ((+p.hour * 60 + +p.minute) * 60 + +p.second) * 1000 + (now % 1000);
  return now - sinceMidnight;
}

/* The sum of every point in a Monitoring answer (one series after REDUCE_SUM, but add up whatever comes). */
function total(answer) {
  return ((answer && answer.timeSeries) || []).reduce((s, ts) => s + (ts.points || []).reduce((a, p) => a + Number(p.value.int64Value || p.value.doubleValue || 0), 0), 0);
}

/* Only the newest period of an answer: an older point is time before the window we asked for. */
function newest(answer) {
  const end = (p) => Date.parse((p.interval && p.interval.endTime) || 0) || 0;
  const series = (answer && answer.timeSeries) || [], last = Math.max(0, ...series.flatMap((ts) => (ts.points || []).map(end)));
  return { timeSeries: series.map((ts) => ({ points: (ts.points || []).filter((p) => end(p) === last) })) };
}

/* → async count(kind, from, to): how many reads/writes/deletes between two moments (ms). fetchFn for tests. */
async function open(account, fetchFn) {
  const get = fetchFn || fetch, auth = 'Bearer ' + (fetchFn ? 'test' : await token(account));
  return async function count(kind, from, to) {
    /* Whole seconds, and the window is exactly one period: a period even 1 ms shorter makes Google add the time before it too
       (27 Dec 2026: last night counted as today, and the brake closed the game for nothing). */
    const secs = Math.max(60, Math.floor((to - from) / 1000)), start = to - secs * 1000;
    const q = new URLSearchParams({
      filter: 'metric.type="firestore.googleapis.com/' + METRIC[kind] + '"',
      'interval.startTime': new Date(start).toISOString(), 'interval.endTime': new Date(to).toISOString(),
      'aggregation.alignmentPeriod': secs + 's', 'aggregation.perSeriesAligner': 'ALIGN_SUM', 'aggregation.crossSeriesReducer': 'REDUCE_SUM'
    });
    const r = await get('https://monitoring.googleapis.com/v3/projects/' + account.project_id + '/timeSeries?' + q, { headers: { Authorization: auth }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) {   // Google's short reason (e.g. PERMISSION_DENIED / SERVICE_DISABLED), never its message
      const e = r.json ? await r.json().catch(() => null) : null, why = e && e.error ? [e.error.status].concat((e.error.details || []).map((d) => d.reason)).filter((x) => /^[A-Z_]{3,40}$/.test(x || '')) : [];
      throw Object.assign(new Error('monitoring call failed'), { code: 'monitoring-' + r.status + (why.length ? ' ' + why.join(' ') : '') });
    }
    return total(newest(await r.json()));
  };
}

module.exports = { open, total, pacificMidnight, METRIC };
