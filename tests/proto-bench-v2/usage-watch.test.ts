// Bench v2: our own Firebase usage check, every 12 hours (Gandalf, 21 Dec 2026). What counts as wrong (near the free limit),
// how the Monitoring answer is added up, the Pacific day, and one whole run with a made-up database and counts.
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { verdict, headline, FREE } = require('../../prototypes/bench-v2/tools/usage/limits.cjs');
const Monitoring = require('../../prototypes/bench-v2/tools/usage/monitoring.cjs');
const { run } = require('../../prototypes/bench-v2/tools/usage/watch.cjs');

const calm = { reads: 4000, writes: 900, deletes: 10 };

describe('verdict: near the free limit', () => {
  it('a normal day is fine', () => {
    const v = verdict(calm, { reads: 7000, writes: 1500, deletes: 20 });
    expect(v.alert).toBe(false);
    expect(headline(v)).toBe('Firebase use is normal');
    expect(v.lines[0]).toBe('Reads: 4.000 in 12 h (8% of a free day), 7.000 today (14%)');
  });
  it('60% of a free day in 12 hours is a warning', () => {
    expect(verdict({ ...calm, reads: 0.6 * FREE.reads - 1 }, calm).alert).toBe(false);
    const v = verdict({ ...calm, reads: 0.6 * FREE.reads }, calm);
    expect(v.alert).toBe(true);
    expect(v.worst).toBe('reads');
    expect(headline(v)).toBe('Reads are near the free Firebase limit');
    expect(v.lines[0].startsWith('⚠ Reads: 30.000 in 12 h (60%')).toBe(true);
  });
  it('80% of the free day so far is a warning, also for writes and deletes', () => {
    expect(verdict(calm, { ...calm, writes: 16000 }).worst).toBe('writes');
    expect(verdict(calm, { ...calm, deletes: 16000 }).worst).toBe('deletes');
    expect(verdict(calm, { ...calm, writes: 15999 }).alert).toBe(false);
  });
});

describe('Monitoring', () => {
  it('adds up every point of the answer', () => {
    expect(Monitoring.total({ timeSeries: [{ points: [{ value: { int64Value: '1200' } }, { value: { int64Value: '30' } }] }, { points: [{ value: { int64Value: '5' } }] }] })).toBe(1235);
    expect(Monitoring.total({})).toBe(0);   // no use at all: Google sends no series
  });
  it('the free day starts at midnight Pacific time (winter: 09:00 in Amsterdam)', () => {
    const now = Date.parse('2026-12-21T17:30:00Z');
    expect(new Date(Monitoring.pacificMidnight(now)).toISOString()).toBe('2026-12-21T08:00:00.000Z');
    expect(new Date(Monitoring.pacificMidnight(Date.parse('2026-12-21T07:59:00Z'))).toISOString()).toBe('2026-12-20T08:00:00.000Z');
  });
  it('asks for the right metric, period and sum', async () => {
    const urls: string[] = [];
    const count = await Monitoring.open({ project_id: 'p' }, async (u: string) => { urls.push(u); return { ok: true, json: async () => ({ timeSeries: [{ points: [{ value: { int64Value: '7' } }] }] }) }; });
    expect(await count('writes', 0, 12 * 3600000)).toBe(7);
    const q = new URL(urls[0]).searchParams;
    expect(q.get('filter')).toBe('metric.type="firestore.googleapis.com/document/write_count"');
    expect(q.get('aggregation.alignmentPeriod')).toBe('43200s');
    expect(q.get('aggregation.crossSeriesReducer')).toBe('REDUCE_SUM');
  });
  it('a refused call fails the run (so GitHub emails), with only a code', async () => {
    const count = await Monitoring.open({ project_id: 'p' }, async () => ({ ok: false, status: 403 }));
    await expect(count('reads', 0, 1)).rejects.toMatchObject({ code: 'monitoring-403' });
  });
});

describe('one run', () => {
  const fakeDb = (docs: Record<string, any>) => ({ written: {} as Record<string, any>,
    async get(p: string) { return docs[p] || null; }, async set(p: string, d: any) { (this as any).written[p] = d; } });
  it('writes the verdict for the banner; a calm day sends nothing', async () => {
    const db = fakeDb({}), log: string[] = [];
    const v = await run({ db, count: async (k: string) => (calm as any)[k], privateKey: '', now: 1e12, log: (t: string) => log.push(t) });
    expect(v.alert).toBe(false);
    expect(db.written['site/usage']).toMatchObject({ at: 1e12, alert: false, title: 'Firebase use is normal' });
    expect(log.join('\n')).not.toMatch(/Phone/);
  });
  it('a warning goes to the admin\'s phone when it is set up, and only counts are logged', async () => {
    const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys: { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' } };
    const db = fakeDb({ 'pushState/usage': { to: ['u1'] }, 'benchPush/u1': { subs: { a: sub } } }), log: string[] = [], posts: any[] = [];
    const v = await run({ db, count: async (k: string) => (k === 'reads' ? 45000 : 10), privateKey: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
      now: 1e12, log: (t: string) => log.push(t), post: async (...a: any[]) => { posts.push(a); return { status: 201 }; } });
    expect(v.alert).toBe(true);
    expect(db.written['site/usage'].alert).toBe(true);
    expect(log).toContain('Phone messages: sent 1, failed 0.');
    expect(log.join('\n')).not.toContain('u1');
  });
});
