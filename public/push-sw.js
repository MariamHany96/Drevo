/* Shows Drevo push messages while the site is closed. An open page gets the same news from the live stream. */
self.addEventListener('push', (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = {}; }
  const n = payload.notification || {};
  const d = payload.data || {};
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((open) => {
      if (open.some((c) => c.visibilityState === 'visible')) return undefined;
      return self.registration.showNotification(n.title || d.title || 'Drevo', {
        body: n.body || d.body || '', icon: '/pwa-192x192.png', badge: '/pwa-192x192.png', data: d,
      });
    })
  );
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((open) => (open[0] ? open[0].focus() : self.clients.openWindow('/')))
  );
});
