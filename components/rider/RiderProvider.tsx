'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { riderApi, riderError, riderToken, type Feed, type Me } from '@/lib/rider/api'
import { cacheJob, flushQueue, queued } from '@/lib/rider/offline'
import { enableRiderPush } from '@/lib/rider/push'
import { inAndroidApp, prepareBackground, startBackground, stopBackground } from '@/lib/rider/background'

type Pos = { lat: number; lng: number; speed: number | null; heading: number | null; accuracy: number | null }
type LocState = 'unknown' | 'granted' | 'denied' | 'unsupported'

interface RiderCtx {
  me: Me | null
  feed: Feed | null
  pos: Pos | null
  locState: LocState
  online: boolean
  netOk: boolean
  toast: string | null
  pending: number
  flush: () => Promise<void>
  android: boolean
  turnOnBackground: () => boolean
  setToast: (t: string | null) => void
  refreshMe: () => Promise<void>
  refreshFeed: () => Promise<void>
  goOnline: () => Promise<string | null>
  goOffline: () => Promise<void>
  signOut: () => void
}

const Ctx = createContext<RiderCtx | null>(null)
export const useRider = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error('useRider outside RiderProvider')
  return c
}

const getPosition = () =>
  new Promise<GeolocationPosition>((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('unsupported'))
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 })
  })

const toPos = (p: GeolocationPosition): Pos => ({
  lat: p.coords.latitude,
  lng: p.coords.longitude,
  speed: p.coords.speed != null ? Math.round(p.coords.speed * 3.6) : null,
  heading: p.coords.heading,
  accuracy: p.coords.accuracy,
})

export function RiderProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [me, setMe] = useState<Me | null>(null)
  const [feed, setFeed] = useState<Feed | null>(null)
  const [pos, setPos] = useState<Pos | null>(null)
  const [locState, setLocState] = useState<LocState>('unknown')
  const [netOk, setNetOk] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [pending, setPending] = useState(0)
  const lastOffer = useRef<string | null>(null)
  const acceptedOffer = useRef<string | null>(null)
  const lastPing = useRef(0)
  const posRef = useRef<Pos | null>(null)

  const online = Boolean(feed?.is_online ?? me?.rider.is_online)

  // Last known profile, so the app opens without network.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('alcottRiderMe')
      if (saved) setMe((cur) => cur || JSON.parse(saved))
    } catch { /* private mode */ }
  }, [])

  const refreshMe = useCallback(async () => {
    try {
      const fresh = await riderApi.me()
      setMe(fresh)
      try { window.localStorage.setItem('alcottRiderMe', JSON.stringify(fresh)) } catch { /* full or private */ }
      setNetOk(true)
      fails.current = 0
      retryAt.current = 0
    } catch (e) {
      if (riderError(e).startsWith('No network')) setNetOk(false)
      fails.current += 1
      retryAt.current = Date.now() + Math.min(120000, 15000 * 2 ** (fails.current - 1))
    }
  }, [])

  const fails = useRef(0)
  const retryAt = useRef(0)
  const refreshFeed = useCallback(async () => {
    // After failures, back off (15s, 30s, 60s … up to 2 min) instead of hammering the server.
    if (Date.now() < retryAt.current) return
    try {
      const f = await riderApi.feed()
      // An offer that vanished without this rider accepting it went to the next rider.
      if (lastOffer.current && f.offer?.id !== lastOffer.current && acceptedOffer.current !== lastOffer.current) {
        setToast('Request passed to the next closest rider')
      }
      lastOffer.current = f.offer?.id ?? null
      setFeed(f)
      f.active.forEach((j) => cacheJob(j))
      setNetOk(true)
    } catch (e) {
      if (riderError(e).startsWith('No network')) setNetOk(false)
    }
  }, [])

  // Session check.
  useEffect(() => {
    if (!riderToken.get()) {
      router.replace('/rider/sign-in')
      return
    }
    refreshMe()
    refreshFeed()
  }, [router, refreshMe, refreshFeed])

  // Poll: every 8s while online (offers expire in ~30s), every 30s otherwise.
  useEffect(() => {
    if (me && me.rider.status !== 'ACTIVE') return // not approved yet: no jobs to poll
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') refreshFeed()
    }, online ? 8000 : 30000)
    const onVisible = () => document.visibilityState === 'visible' && refreshFeed()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [online, refreshFeed, me?.rider.status]) // eslint-disable-line react-hooks/exhaustive-deps

  // Network banner.
  useEffect(() => {
    const up = () => { setNetOk(true); refreshFeed() }
    const down = () => setNetOk(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [refreshFeed])

  // Location permission state (where the browser tells us).
  useEffect(() => {
    if (!('geolocation' in navigator)) return setLocState('unsupported')
    navigator.permissions?.query({ name: 'geolocation' as PermissionName }).then((s) => {
      setLocState(s.state === 'granted' ? 'granted' : s.state === 'denied' ? 'denied' : 'unknown')
      s.onchange = () => setLocState(s.state === 'granted' ? 'granted' : s.state === 'denied' ? 'denied' : 'unknown')
    }).catch(() => undefined)
  }, [])

  // Live location while online and the app is open (browsers stop it when the app is closed).
  useEffect(() => {
    if (!online || !('geolocation' in navigator)) return
    const watch = navigator.geolocation.watchPosition(
      (p) => {
        const next = toPos(p)
        posRef.current = next
        setPos(next)
        setLocState('granted')
        if (Date.now() - lastPing.current > 15000) {
          lastPing.current = Date.now()
          riderApi.ping(next).catch(() => undefined)
        }
      },
      (err) => { if (err.code === err.PERMISSION_DENIED) setLocState('denied') },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 }
    )
    // Keep pinging even when standing still (watchPosition only fires on movement).
    const keepAlive = window.setInterval(() => {
      if (posRef.current && Date.now() - lastPing.current > 30000) {
        lastPing.current = Date.now()
        riderApi.ping(posRef.current).catch(() => undefined)
      }
    }, 10000)
    // Keep the screen awake while online, where supported.
    let lock: { release: () => Promise<void> } | null = null
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    nav.wakeLock?.request('screen').then((l) => { lock = l }).catch(() => undefined)
    return () => {
      navigator.geolocation.clearWatch(watch)
      window.clearInterval(keepAlive)
      lock?.release().catch(() => undefined)
    }
  }, [online])

  // Steps saved without network: count them, and send them when the network is back.
  const flush = useCallback(async () => {
    const res = await flushQueue()
    setPending((await queued()).length)
    if (res.failed.length) setToast(`${res.failed.length} saved step${res.failed.length === 1 ? '' : 's'} could not be sent: ${res.failed[0].message} (${res.failed[0].ref})`)
    else if (res.sent) setToast(`Sent ${res.sent} saved step${res.sent === 1 ? '' : 's'}`)
    if (res.sent || res.failed.length) refreshFeed()
  }, [refreshFeed])

  useEffect(() => {
    const count = () => queued().then((q) => setPending(q.length))
    count()
    window.addEventListener('rider:queue', count)
    window.addEventListener('online', flush)
    const t = window.setInterval(() => { if (navigator.onLine) queued().then((q) => q.length && flush()) }, 20000)
    flush()
    return () => {
      window.removeEventListener('rider:queue', count)
      window.removeEventListener('online', flush)
      window.clearInterval(t)
    }
  }, [flush])

  // Keep this phone registered for push (no prompt here: only refreshes an existing permission).
  useEffect(() => {
    if (me?.rider.id) enableRiderPush(false).catch(() => undefined)
  }, [me?.rider.id])

  // Android app: have the background-location token ready before the rider taps "Go online".
  const [android, setAndroid] = useState(false)
  useEffect(() => {
    setAndroid(inAndroidApp())
    if (me?.rider.status === 'ACTIVE') prepareBackground()
  }, [me?.rider.status])

  const goOnline = useCallback(async () => {
    // Must run first, while it still counts as the rider's tap (Android app only).
    startBackground()
    try {
      const p = toPos(await getPosition())
      posRef.current = p
      setPos(p)
      setLocState('granted')
      lastPing.current = Date.now()
      await riderApi.setOnline(true, p)
      await Promise.all([refreshFeed(), refreshMe()])
      // Ask for notifications so new requests reach the phone when the app is in the background.
      enableRiderPush(true).catch(() => undefined)
      return null
    } catch (e) {
      const geo = e as GeolocationPositionError
      if (geo?.code === 1) {
        setLocState('denied')
        return 'Location is blocked. Allow location for this site in your browser settings, then try again.'
      }
      if (geo?.code === 2 || geo?.code === 3) return "Couldn't get your location. Move to an open area and try again."
      if ((e as Error)?.message === 'unsupported') return "This phone's browser can't share location."
      return riderError(e)
    }
  }, [refreshFeed, refreshMe])

  const goOffline = useCallback(async () => {
    stopBackground()
    await riderApi.setOnline(false).catch(() => undefined)
    await Promise.all([refreshFeed(), refreshMe()])
  }, [refreshFeed, refreshMe])

  const signOut = useCallback(() => {
    stopBackground()
    riderApi.setOnline(false).catch(() => undefined).finally(() => {
      riderToken.clear()
      try { window.localStorage.removeItem('alcottRiderMe') } catch { /* ignore */ }
      window.location.href = '/rider/sign-in'
    })
  }, [])

  // Lets the offer sheet mark an offer as taken so it isn't reported as "passed on".
  useEffect(() => {
    const onAccept = (e: Event) => { acceptedOffer.current = (e as CustomEvent<string>).detail }
    window.addEventListener('rider:accepted', onAccept)
    return () => window.removeEventListener('rider:accepted', onAccept)
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 5000)
    return () => window.clearTimeout(t)
  }, [toast])

  return (
    <Ctx.Provider value={{ me, feed, pos, locState, online, netOk, toast, setToast, pending, flush, android, turnOnBackground: startBackground, refreshMe, refreshFeed, goOnline, goOffline, signOut }}>
      {children}
    </Ctx.Provider>
  )
}
