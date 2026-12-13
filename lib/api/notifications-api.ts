import apiClient from '@/lib/api-client'

export interface AppNotification {
  id: string
  type: string
  title: string
  body: string
  link?: string | null
  read_at?: string | null
  created_at: string
}

export interface NotificationPreferences {
  marketing_opt_in: boolean
  push_enabled: boolean
  devices: number
  web_push_available: boolean
  vapid_public_key: string | null
}

export async function listNotifications() {
  const { data } = await apiClient.get('/notifications')
  return data.data as { items: AppNotification[]; unread: number }
}
export async function markNotificationsRead(id?: string) {
  await apiClient.post(id ? `/notifications/${id}/read` : '/notifications/read')
}
export async function getNotificationPreferences() {
  const { data } = await apiClient.get('/notifications/preferences')
  return data.data as NotificationPreferences
}
export async function updateNotificationPreferences(payload: Partial<Pick<NotificationPreferences, 'marketing_opt_in' | 'push_enabled'>>) {
  const { data } = await apiClient.patch('/notifications/preferences', payload)
  return data.data as Pick<NotificationPreferences, 'marketing_opt_in' | 'push_enabled'>
}
export async function registerWebPush(subscription: PushSubscriptionJSON) {
  await apiClient.post('/notifications/devices', { kind: 'WEB', subscription })
}
export async function removeWebPush(endpoint: string) {
  await apiClient.delete('/notifications/devices', { data: { endpoint } })
}
export async function validatePromo(code: string, price: number) {
  const { data } = await apiClient.post('/promo-codes/validate', { code, price })
  return data.data as { code: string; description?: string | null; discount: number }
}

// ---------- Browser push ----------

const toKey = (base64: string) => {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(padded)
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

export const browserPushSupported = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

/** Asks the browser for permission and registers this device. Returns false if the person says no. */
export async function enableBrowserPush(vapidPublicKey: string) {
  if (!browserPushSupported()) return false
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return false
  const registration = await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready
  const existing = await registration.pushManager.getSubscription()
  const subscription = existing ?? (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(vapidPublicKey) }))
  await registerWebPush(subscription.toJSON())
  return true
}

export async function disableBrowserPush() {
  if (!browserPushSupported()) return
  const registration = await navigator.serviceWorker.getRegistration('/sw.js')
  const subscription = await registration?.pushManager.getSubscription()
  if (subscription) {
    await removeWebPush(subscription.endpoint).catch(() => undefined)
    await subscription.unsubscribe()
  }
}

export async function browserPushActive() {
  if (!browserPushSupported() || Notification.permission !== 'granted') return false
  const registration = await navigator.serviceWorker.getRegistration('/sw.js')
  return Boolean(await registration?.pushManager.getSubscription())
}
