/* Bench v2: the timeline of your account worth on Home (Gandalf, 15 Dec 2026: "so we can see the account worth OVER
   time"). Days from left to right up to today, coins up, one dot per day you played; point at a day for its number.
   A short history keeps its place on a week-long timeline, so two days never look like one long slope.
   MosjesWorthChart.html(log) → html; log = [['YYYY-MM-DD', total]] oldest first (js/app/worth-log.js). Pure, no script
   on the page. Looks: css/screens/worth-chart.css. */
(function (global) {
  'use strict';
  const DAY = 86400000, WEEK = 6, LINES = 3;
  const num = (n) => String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const cut = (n) => String(+n.toFixed(2)).replace('.', ',');
  const short = (n) => (n >= 1e6 ? cut(n / 1e6) + ' mln' : n >= 1e3 ? cut(n / 1e3) + 'k' : String(n));
  const dateOf = (ms) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const pc = (n) => +n.toFixed(2);

  /* Round numbers around the lowest and highest day: { lo, hi, step }, at most LINES steps. */
  function scale(values) {
    let lo = Math.min(...values), hi = Math.max(...values);
    if (hi - lo < hi * .02) { lo -= hi * .05; hi += hi * .05; }   // hardly any change: a calm line, not a mountain
    lo = Math.max(0, lo); hi = Math.max(hi, lo + 3);
    const ten = Math.pow(10, Math.floor(Math.log10((hi - lo) / LINES)));
    for (const k of [1, 2, 2.5, 5, 10, 20, 25, 50]) {
      const step = Math.max(1, k * ten), a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step;
      if (Math.round((b - a) / step) <= LINES) return { lo: a, hi: b, step };
    }
    return { lo: 0, hi, step: hi };
  }

  function html(log) {
    const end = Date.parse(new Date().toLocaleDateString('en-CA'));
    const days = (log || []).filter((x) => Date.parse(x[0]) <= end).map((x) => ({ at: Date.parse(x[0]), v: +x[1] || 0 }));
    const span = Math.max(WEEK, days.length ? Math.round((end - days[0].at) / DAY) : 0);
    const x = (at) => pc(100 - (end - at) / DAY / span * 100);
    const every = Math.ceil(span / 6), dates = [];
    for (let ago = 0; ago <= span; ago += every) dates.push(end - ago * DAY);
    const axis = '<div class="wc-days">' + dates.map((at) => '<i style="left:' + x(at) + '%">' + (at === end ? 'Today' : dateOf(at)) + '</i>').join('') + '</div>';
    if (!days.length) return '<div class="wchart"><div class="wc-plot"></div>' + axis + '</div>';

    const s = scale(days.map((d) => d.v)), y = (v) => pc(100 - (v - s.lo) / (s.hi - s.lo) * 100);
    const rows = [];
    for (let v = s.lo; v <= s.hi + s.step / 2; v += s.step) rows.push('<i class="wc-row" style="top:' + y(v) + '%"><b>' + short(v) + '</b></i>');
    const at = days.map((d) => x(d.at) + ' ' + y(d.v));
    const line = days.length < 2 ? '' : '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="wc-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0"/><stop offset="1"/></linearGradient></defs>' +
      '<polygon fill="url(#wc-fill)" points="' + x(days[0].at) + ' 100 ' + at.join(' ') + ' ' + x(days[days.length - 1].at) + ' 100"/>' +
      '<path d="M' + at.join('L') + '"/></svg>';
    const dots = days.map((d, i) => {
      const left = x(d.at), was = i ? d.v - days[i - 1].v : 0;
      return '<span class="wc-day' + (i === days.length - 1 ? ' now' : '') + (left < 15 ? ' at-left' : left > 85 ? ' at-right' : '') +
        '" style="left:' + left + '%;width:' + pc(100 / span) + '%;--yn:' + pc(y(d.v) / 100) + '"><i></i><em><small>' + (d.at === end ? 'Today' : dateOf(d.at)) + '</small><b>' + num(d.v) + '</b>' +
        (was ? '<small>' + (was > 0 ? '▲ ' : '▼ ') + num(Math.abs(was)) + '</small>' : '') + '</em></span>';
    }).join('');
    return '<div class="wchart" role="img" aria-label="Account worth per day: ' + days.slice(-7).map((d) => dateOf(d.at) + ' ' + num(d.v)).join(', ') + '">' +
      '<div class="wc-plot">' + rows.join('') + line + dots + '</div>' + axis + '</div>';
  }

  global.MosjesWorthChart = { html, scale, short };
})(typeof window !== 'undefined' ? window : globalThis);
