/* Alcott web push. Shows notifications sent by the Alcott server and opens the right page on click. */
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch (e) {
    data = { title: 'Alcott', body: event.data ? event.data.text() : '' }
  }
  const title = data.title || 'Alcott'
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || '',
      icon: data.path && data.path.indexOf('/rider') === 0 ? '/rider/icon-192.png' : '/alcott-logo.png',
      badge: '/alcott-logo.png',
      data: { link: data.link || '/home' },
      tag: data.tag || undefined,
      // New delivery requests for riders: stay on screen, buzz, and alert again.
      requireInteraction: Boolean(data.urgent),
      renotify: Boolean(data.urgent && data.tag),
      vibrate: data.urgent ? [400, 150, 400, 150, 400] : undefined,
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const link = (event.notification.data && event.notification.data.link) || '/home'
  const url = new URL(link, self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      for (const w of windows) {
        if (w.url.startsWith(self.location.origin) && 'focus' in w) {
          w.navigate(url)
          return w.focus()
        }
      }
      return self.clients.openWindow(url)
    })
  )
})
