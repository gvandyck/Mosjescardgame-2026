/* Bench v2 Slab Market: calendar helpers in Europe/Amsterdam (Weekly Deals start Monday 00:00 there).
   Pure: a time (ms) in, a key or a time out. The market's own clock (simulated time) is in js/market/local-service.js. */
(function (global) {
  'use strict';
  const HOUR = 3600 * 1000, DAY = 24 * HOUR;
  const fmt = {};
  function parts(ms, tz) {
    tz = tz || 'Europe/Amsterdam';
    const f = fmt[tz] || (fmt[tz] = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short' }));
    const o = {};
    f.formatToParts(new Date(ms)).forEach((p) => { o[p.type] = p.value; });
    return { y: +o.year, mo: +o.month, d: +o.day, h: +o.hour, mi: +o.minute, s: +o.second, wd: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(o.weekday) };
  }
  /* 'YYYY-MM-DD' of the Amsterdam day that holds ms. */
  function dayKey(ms, tz) { const p = parts(ms, tz); return p.y + '-' + String(p.mo).padStart(2, '0') + '-' + String(p.d).padStart(2, '0'); }
  /* The time of 00:00 (Amsterdam) on the day that holds ms. */
  function dayStart(ms, tz) {
    const p = parts(ms, tz);
    let t = ms - ((p.h * 60 + p.mi) * 60 + p.s) * 1000 - (ms % 1000);
    const q = parts(t, tz);   // a DST switch that day: step to the real midnight
    if (q.h !== 0) t += (q.h > 12 ? 24 - q.h : -q.h) * HOUR;
    return t;
  }
  /* Monday 00:00 (Amsterdam) of the week that holds ms. */
  function weekStart(ms, tz) {
    const p = parts(ms, tz);
    return dayStart(dayStart(ms, tz) - p.wd * DAY + 12 * HOUR, tz);
  }
  const nextMonday = (ms, tz) => weekStart(weekStart(ms, tz) + 8 * DAY, tz);
  const weekKey = (ms, tz) => dayKey(weekStart(ms, tz), tz);
  /* 00:00 (Amsterdam) of the day after the one that holds ms. */
  const nextDay = (ms, tz) => dayStart(dayStart(ms, tz) + DAY + 12 * HOUR, tz);
  /* The market's cycle (config.cycle, Gandalf 6 Dec 2026: "daily, faster gameplay"): 'day' or 'week'.
     Deals, Trade offers, the Trending plan and the free pack all turn over once per cycle. */
  const cycleStart = (ms, c, tz) => (c === 'week' ? weekStart(ms, tz) : dayStart(ms, tz));
  const cycleKey = (ms, c, tz) => dayKey(cycleStart(ms, c, tz), tz);
  const nextCycle = (ms, c, tz) => (c === 'week' ? nextMonday(ms, tz) : nextDay(ms, tz));

  /* The Amsterdam week as one number, new on Monday 00:00: firestore.rules can work it out too (coin sinks, 8 Dec). */
  function weekNo(ms, tz) { const p = parts(ms, tz); return Math.floor((Date.UTC(p.y, p.mo - 1, p.d) / DAY + 3) / 7); }

  global.MosjesMarketTime = { HOUR, DAY, parts, dayKey, dayStart, weekStart, nextMonday, weekKey, weekNo, nextDay, cycleStart, cycleKey, nextCycle };
})(typeof window !== 'undefined' ? window : globalThis);
