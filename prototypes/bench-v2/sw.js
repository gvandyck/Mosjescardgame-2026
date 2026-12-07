/* Bench v2 service worker: only for the "Track" phone messages (js/app/push.js). It caches NOTHING and touches no page
   loads, so a new version of the game still arrives as before. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (ev) => ev.waitUntil(self.clients.claim()));

self.addEventListener('push', (ev) => {
  let d = {};
  try { d = ev.data.json(); } catch (e) { /* show the plain message */ }
  ev.waitUntil(self.registration.showNotification(d.title || 'Mosjes', { body: d.body || '', icon: 'img/icon/icon-192.png',
    tag: d.card || 'mosjes', renotify: true, data: { card: d.card || null } }));
});

/* A tap opens that card on the Market, in the game that is already open if there is one. */
self.addEventListener('notificationclick', (ev) => {
  ev.notification.close();
  const card = ev.notification.data && ev.notification.data.card;
  ev.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const game = list.find((c) => c.url.indexOf(self.registration.scope) === 0);
    if (!game) return self.clients.openWindow('./' + (card ? '?card=' + encodeURIComponent(card) : '') + '#market');
    if (card) game.postMessage({ card });
    return game.focus();
  }));
});
