/**
 * Background location through the Alcott Riders Android app. A browser stops
 * location when the app is closed, so inside the Android app we hand a
 * location-only token to the app's native service, which keeps sharing location
 * while the rider is online. On iPhone or a normal browser this does nothing.
 */
import { riderClient } from './api'

const PKG = 'ng.com.alcott.riders'
const FLAG = 'alcottRiderAndroid'
let token: string | null = null

/** True when this page was opened by the Android app (the app sets the referrer on launch). */
export function inAndroidApp() {
  if (typeof window === 'undefined') return false
  try {
    if (document.referrer.startsWith(`android-app://${PKG}`)) window.sessionStorage.setItem(FLAG, '1')
    return window.sessionStorage.getItem(FLAG) === '1'
  } catch {
    return false
  }
}

/** Gets the location-only token ahead of time, so turning tracking on can happen right on the tap. */
export async function prepareBackground() {
  if (!inAndroidApp() || token) return
  try {
    const res = await riderClient.post('/rider/location-token')
    token = res.data.data.token
  } catch { /* not approved yet, or offline; try again later */ }
}

const open = (query: string) => {
  // Opens the Android app's tracking screen, which starts/stops its location service and closes.
  window.location.href = `intent://tracking?${query}#Intent;scheme=alcottriders;package=${PKG};end`
}

/** Call straight from the rider's tap (Android only allows this on a tap). Returns false if not available. */
export function startBackground() {
  if (!inAndroidApp() || !token) return false
  open(`action=start&token=${encodeURIComponent(token)}`)
  return true
}

export function stopBackground() {
  if (!inAndroidApp()) return
  open('action=stop')
}
