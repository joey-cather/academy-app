/* global self */
self.addEventListener('push', (event) => {
  if (!event.data) return;
  const { title, body, path } = event.data.json();
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/push-icon-192.png',
      data: { path },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = event.notification.data?.path;
  const target =
    typeof path === 'string' && path.startsWith('/notices#notice-')
      ? path
      : '/notices';
  event.waitUntil(
    self.clients.openWindow(new URL(target, self.location.origin).href)
  );
});
