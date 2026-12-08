/* Bench v2 Slab Market: small shared markup for the market screens (board, card, sell sheet, trades, lobby banner).
   Pure: data in, HTML out. */
(function (global, Shell) {
  'use strict';
  const esc = Shell.esc;
  const num = (n) => String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');   // Dutch thousands dot, like the dashboard
  const coinIcon = '<svg class="mk-coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="var(--ui-coin-fill, var(--ui-coin))"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#0d0b14" stroke-width="1.6" opacity=".35"/></svg>';
  const coins = (n) => '<span class="mk-price">' + coinIcon + '<b>' + num(n) + '</b></span>';
  /* ▲ 3.2% / ▼ 1.0% / ― 0.0% */
  function change(c) {
    const pc = (c || 0) * 100, dir = pc > 0.05 ? 'up' : pc < -0.05 ? 'down' : 'flat';
    return '<span class="mk-chg ' + dir + '" aria-label="' + (dir === 'flat' ? 'no change' : (dir === 'up' ? 'up ' : 'down ') + Math.abs(pc).toFixed(1) + '%') + ' today">' +
      (dir === 'up' ? '▲' : dir === 'down' ? '▼' : '―') + ' ' + Math.abs(pc).toFixed(1) + '%</span>';
  }
  /* The 7-day line: points [[t, price]] → a small svg. */
  function spark(points, w, h) {
    w = w || 120; h = h || 32;
    if (!points || points.length < 2) return '<svg class="mk-spark flat" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"><line x1="0" y1="' + h / 2 + '" x2="' + w + '" y2="' + h / 2 + '"/></svg>';
    const ys = points.map((p) => p[1]), lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys), span = hi - lo || 1;
    const t0 = points[0][0], t1 = points[points.length - 1][0] || t0 + 1;
    const d = points.map((p, i) => (i ? 'L' : 'M') + ((p[0] - t0) / (t1 - t0 || 1) * w).toFixed(1) + ' ' + (h - 3 - (p[1] - lo) / span * (h - 6)).toFixed(1)).join(' ');
    const dir = ys[ys.length - 1] > ys[0] ? 'up' : ys[ys.length - 1] < ys[0] ? 'down' : 'flat';
    return '<svg class="mk-spark ' + dir + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-label="Price over 7 days, from ' + num(ys[0]) + ' to ' + num(ys[ys.length - 1]) + '"><path d="' + d + '"/></svg>';
  }
  /* "2 d 4 h" / "5 h" / "12 min" */
  function left(ms) {
    if (ms <= 0) return 'ended';
    const h = Math.floor(ms / 3600e3), d = Math.floor(h / 24), m = Math.ceil((ms % 3600e3) / 60e3);
    return d ? d + ' d ' + (h % 24) + ' h' : h ? h + ' h' : m + ' min';
  }
  /* "just now" / "12 min ago" / "5 h ago" / "3 d ago" */
  function ago(ms) {
    if (ms < 60e3) return 'just now';
    const m = Math.floor(ms / 60e3), h = Math.floor(m / 60), d = Math.floor(h / 24);
    return (d ? d + ' d' : h ? h + ' h' : m + ' min') + ' ago';
  }
  const FIN = { normal: '', holo: '✦ Holo', confetti: '✦ Confetti', wavey: '✦ Wavey', dubbel: '✦ Dubbel zien' };
  const gradeText = (g, f) => 'Grade ' + g + (FIN[f] ? ' · ' + FIN[f] : '');
  const cardName = (id) => { const d = global.MosjesEngine.def(id); return d ? d.name + (d.epithet ? ' · ' + d.epithet : '') : id; };
  /* "High right now" / "Low right now", against the last 7 days (js/market/heat.js mark). quiet: nothing when normal. */
  const markTag = (m, quiet) => (m === 'high' ? '<i class="mk-mark high">High right now</i>' : m === 'low' ? '<i class="mk-mark low">Low right now</i>'
    : quiet ? '' : '<i class="mk-mark flat">Normal right now</i>');
  /* A slab object for MosjesSlabs.slab() from a deal / stock / trade "get". */
  const asSlab = (o, cert) => ({ id: o.id || 'x', cardId: o.cardId, grade: o.grade, finish: o.finish || 'normal', scores: o.scores, cert: o.cert || cert || 0, at: o.at || 0, topper: o.topper });

  /* A rival's clock on a slab on the shelf (js/market/rivals.js). '' = nobody is after it. */
  const eye = (o, now) => (o.rivalName && o.takeAt > now ? '👀 ' + esc(String(o.rivalName).replace(/^Trader /, '')) + ' · ' + left(o.takeAt - now) + ' left' : '');
  /* The one alert bar (css/alert-bar.css), on Home and on the Market: title left, details right. kind: hot | trend. */
  const bar = (kind, tag, attrs, title, sub) => '<' + tag + ' class="glass mk-banner ' + kind + '" ' + attrs + '><b>' + title + '</b><span>' + sub + '</span></' + tag + '>';
  const hotBar = (o, now, tag, attrs) => bar('hot', tag, attrs, '⚡ ' + esc(cardName(o.cardId)) + ' · ' + esc(gradeText(o.grade, o.finish || 'normal')) + ' is for sale',
    '<em>' + num(o.price) + ' coins</em>' + (eye(o, now) ? ' · ' + eye(o, now) : ''));
  /* When you last had the Market open on this device (for "new" and "while you were away"). */
  const visitKey = (id) => 'mosjes.market.visit.' + id;
  const lastVisit = (id) => { try { return +global.localStorage.getItem(visitKey(id)) || 0; } catch (e) { return 0; } };
  const visited = (id, t) => { try { global.localStorage.setItem(visitKey(id), String(t)); } catch (e) { /* private mode */ } };

  global.MosjesMarketUI = { num, coins, coinIcon, change, spark, left, ago, gradeText, cardName, markTag, asSlab: (o, cert) => { const s = asSlab(o, cert); return global.MosjesSlabExtras ? global.MosjesSlabExtras.copy(o, s) : s; }, eye, bar, hotBar, lastVisit, visited, FIN };
})(window, window.Shell);
