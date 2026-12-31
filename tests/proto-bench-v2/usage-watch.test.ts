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
  /* 27 Dec 2026, live: the period was rounded to whole seconds, so half the time it was a bit shorter than the window. Google
     then added a second point for the time BEFORE it (last night), and the brake closed the game at 35% of the free writes. */
  it('never counts the time before the window: one whole-second period, and only the newest point', async () => {
    const day = Date.parse('2026-12-27T08:00:00.000Z');
    for (const ms of [200, 499, 500, 900]) {
      const to = Date.parse('2026-12-27T20:35:38.000Z') + ms;
      const count = await Monitoring.open({ project_id: 'p' }, async (u: string) => {
        const q = new URL(u).searchParams, start = Date.parse(q.get('interval.startTime')!), end = Date.parse(q.get('interval.endTime')!);
        const period = parseInt(q.get('aggregation.alignmentPeriod')!, 10) * 1000;
        expect(end - start).toBe(period);
        expect(start).toBeGreaterThanOrEqual(day);
        const point = (e: number, n: string) => ({ interval: { startTime: new Date(e - period).toISOString(), endTime: new Date(e).toISOString() }, value: { int64Value: n } });
        return { ok: true, json: async () => ({ timeSeries: [{ points: [point(end, '7077'), point(end - period, '13795')] }] }) };
      });
      expect(await count('writes', day, to)).toBe(7077);
    }
  });
  it('a refused call fails the run (so GitHub emails), with only a code', async () => {
    const count = await Monitoring.open({ project_id: 'p' }, async () => ({ ok: false, status: 403 }));
    await expect(count('reads', 0, 1)).rejects.toMatchObject({ code: 'monitoring-403' });
  });
});

describe('one run (every 15 minutes) and the brake', () => {
  const NOW = Date.parse('2026-12-21T17:30:00Z'), DAY = '2026-12-21';
  const fakeDb = (docs: Record<string, any>) => ({ docs,
    async get(p: string) { return docs[p] || null; },
    async set(p: string, d: any) { docs[p] = d; },
    async merge(p: string, d: any) { docs[p] = { ...(docs[p] || {}), ...d }; } });
  const go = (db: any, today: any, extra: any = {}) => run({ db, count: async (k: string, from: number) => (from === NOW - 12 * 3600000 ? 0 : today[k]),
    privateKey: '', now: NOW, log: () => {}, ...extra });
  const SUB = { endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys: { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' } };

  it('a calm day: the verdict for the banner, nothing closed, no email', async () => {
    const db = fakeDb({});
    const r = await go(db, { reads: 7000, writes: 900, deletes: 5 });
    expect(r.events).toEqual([]);
    expect(db.docs['site/usage']).toMatchObject({ at: NOW, day: DAY, alert: false, ask: null,
      today: { reads: 7000, writes: 900, deletes: 5 }, free: FREE });   // the counter in the admin's menu
    expect(db.docs['site/status']).toBeUndefined();
  });
  it('80% of the free day: a warning (email + phone) once a day, not every 15 minutes', async () => {
    const db = fakeDb({ 'pushState/usage': { to: ['u1'] }, 'benchPush/u1': { subs: { a: SUB } } }), log: string[] = [];
    const posts: any[] = [], post = async (...a: any[]) => { posts.push(a); return { status: 201 }; };
    const r = await go(db, { reads: 41000, writes: 10, deletes: 0 }, { privateKey: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', post, log: (t: string) => log.push(t) });
    expect(r.events).toEqual(['near']);
    expect(log).toContain('Phone messages: sent 1, failed 0.');
    expect(log.join('\n')).not.toContain('u1');   // public logs: counts only
    expect((await go(db, { reads: 42000, writes: 10, deletes: 0 })).events).toEqual([]);
    expect(db.docs['pushState/usage'].to).toEqual(['u1']);   // who to tell is kept
  });
  it('past the free day: the game closes for players until the next free day, and the admin is asked', async () => {
    const db = fakeDb({ 'site/status': { shut: false } });
    const r = await go(db, { reads: 50000, writes: 10, deletes: 0 });
    expect(r.events).toContain('brake');
    const st = db.docs['site/status'];
    expect(st).toMatchObject({ closed: true, brake: true, shut: false });
    expect(st.from).toEqual(new Date(NOW));
    expect(st.opens).toEqual(new Date('2026-12-22T08:00:00Z'));   // 09:00 in Amsterdam
    expect(db.docs['site/usage'].ask).toEqual({ day: DAY, level: 1, opens: Date.parse('2026-12-22T08:00:00Z') });
    expect((await go(db, { reads: 52000, writes: 10, deletes: 0 })).events).toEqual([]);   // already closed: no second email
  });
  it('his Yes opens it again at the next run; one more step later it closes and asks again', async () => {
    const db = fakeDb({});
    await go(db, { reads: 51000, writes: 0, deletes: 0 });
    db.docs['site/brake'] = { day: DAY, allow: true, level: 1, at: NOW };
    expect((await go(db, { reads: 52000, writes: 0, deletes: 0 })).events).toEqual([]);
    expect(db.docs['site/status']).toMatchObject({ closed: false, brake: false });
    expect(db.docs['site/usage'].ask).toBeNull();
    const r = await go(db, { reads: 350000, writes: 0, deletes: 0 });
    expect(r.events).toContain('brake');
    expect(db.docs['site/usage'].ask.level).toBe(2);
    expect(r.title).toBe('Reads passed the amount you allowed for today: the game is closed for players');
  });
  it('a Yes from yesterday does not count; a new free day opens the game again', async () => {
    const db = fakeDb({ 'site/brake': { day: '2026-12-20', allow: true, level: 3, at: 0 } });
    expect((await go(db, { reads: 60000, writes: 0, deletes: 0 })).events).toContain('brake');
    expect((await go(db, { reads: 10, writes: 0, deletes: 0 })).events).toEqual([]);   // the counts start again at 09:00
    expect(db.docs['site/status'].closed).toBe(false);
  });
  it('an old break whose time is over (closed: true left behind, as on the live site) does not stop the brake', async () => {
    const db = fakeDb({ 'site/status': { closed: true, from: Date.parse('2026-12-09T17:12:36Z'), opens: Date.parse('2026-12-09T17:30:00Z'), shut: false } });
    expect((await go(db, { reads: 60000, writes: 0, deletes: 0 })).events).toContain('brake');
    expect(db.docs['site/status']).toMatchObject({ closed: true, brake: true, shut: false, opens: new Date('2026-12-22T08:00:00Z') });
  });
  it('never touches a break Gandalf set by hand', async () => {
    for (const st of [{ shut: true }, { closed: true, opens: new Date(NOW + 3600000) }]) {
      const db = fakeDb({ 'site/status': { ...st } });
      await go(db, { reads: 90000, writes: 0, deletes: 0 });
      expect(db.docs['site/status']).toEqual(st);
      await go(db, { reads: 10, writes: 0, deletes: 0 });
      expect(db.docs['site/status']).toEqual(st);
    }
  });
});
