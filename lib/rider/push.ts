/** Phone notifications for riders (new requests even when the app is in the background). */
import { riderApi } from './api'

const toKey = (base64: string) => {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))
}

export const pushSupported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

/** iPhones only allow push for apps added to the home screen. */
export const needsInstallForPush = () =>
  typeof window !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent) && !window.matchMedia('(display-mode: standalone)').matches

export async function pushState(): Promise<'on' | 'off' | 'blocked' | 'unsupported'> {
  if (!pushSupported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'blocked'
  if (Notification.permission !== 'granted') return 'off'
  const reg = await navigator.serviceWorker.getRegistration('/sw.js')
  return (await reg?.pushManager.getSubscription()) ? 'on' : 'off'
}

/** Asks permission (if needed) and registers this phone. Safe to call again: it re-sends the same subscription. */
export async function enableRiderPush(ask = true): Promise<boolean> {
  if (!pushSupported()) return false
  if (Notification.permission !== 'granted') {
    if (!ask || Notification.permission === 'denied') return false
    if ((await Notification.requestPermission()) !== 'granted') return false
  }
  const cfg = await riderApi.pushConfig()
  if (!cfg.vapid_public_key) return false
  const reg = await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready
  let sub = await reg.pushManager.getSubscription()
  // Keys changed on the server: subscribe again with the new one.
  const current = sub?.options?.applicationServerKey
  if (sub && current) {
    const want = toKey(cfg.vapid_public_key)
    const have = new Uint8Array(current)
    if (have.length !== want.length || have.some((b, i) => b !== want[i])) {
      await sub.unsubscribe()
      sub = null
    }
  }
  sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(cfg.vapid_public_key) })
  await riderApi.registerPush(sub.toJSON())
  return true
}
