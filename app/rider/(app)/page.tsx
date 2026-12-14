'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bell, ChevronRight, Locate, MapPin, Power, Zap } from 'lucide-react'
import PointsMapLazy, { type MapPoint } from '@/components/maps/PointsMapLazy'
import { useRider } from '@/components/rider/RiderProvider'
import { BottomNav, BTN, BTN_OUT, CARD, JOB_STATUS, Pill, Sheet, Stops } from '@/components/rider/ui'
import { naira, ref, riderApi, riderError, type Feed, type RiderJob } from '@/lib/rider/api'

const since = (iso?: string | null) => {
  if (!iso) return ''
  const m = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000))
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`
}

const DECLINE_REASONS = ['Too far from me', 'Package too big for my vehicle', 'Drop-off area is unsafe', "I'm about to go offline", 'Other reason']

export default function RiderHome() {
  const { me, feed, pos, online, locState, goOnline, goOffline, refreshFeed, refreshMe } = useRider()
  const [tab, setTab] = useState<'all' | 'LOCAL' | 'TO_HUB'>('all')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [explain, setExplain] = useState(false)
  const [, tick] = useState(0)

  useEffect(() => {
    const t = window.setInterval(() => tick((n) => n + 1), 30000)
    return () => window.clearInterval(t)
  }, [])

  const active = feed?.active || []
  const shown = active.filter((j) => tab === 'all' || j.kind === tab)

  const points = useMemo<MapPoint[]>(() => {
    const p: MapPoint[] = []
    if (pos) p.push({ id: 'me', lat: pos.lat, lng: pos.lng, kind: 'me' })
    for (const j of active) {
      if (j.pickup_lat != null && j.pickup_lng != null && !j.picked_up_at) p.push({ id: `p-${j.id}`, lat: j.pickup_lat, lng: j.pickup_lng, kind: 'pickup', label: 'Pick-up' })
      if (j.dropoff_lat != null && j.dropoff_lng != null) p.push({ id: `d-${j.id}`, lat: j.dropoff_lat, lng: j.dropoff_lng, kind: j.kind === 'TO_HUB' ? 'hub' : 'dropoff', label: j.kind === 'TO_HUB' ? 'Hub' : 'Drop-off' })
    }
    return p
  }, [pos, active])

  const toggle = async () => {
    setError('')
    if (!online && locState !== 'granted' && !explain) return setExplain(true)
    setBusy(true)
    if (online) {
      if (active.length) {
        setBusy(false)
        return setError('Finish your active jobs before going offline.')
      }
      await goOffline()
    } else {
      const msg = await goOnline()
      if (msg) setError(msg)
      setExplain(false)
    }
    setBusy(false)
  }

  return (
    <div className="flex min-h-[100dvh] flex-col pb-16">
      {/* Map */}
      <div className="relative h-[42dvh] min-h-[260px] bg-[#E4E5FF]">
        {points.length ? <PointsMapLazy points={points} follow={active.length ? undefined : 'me'} /> : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-[#5B6675]">
            <Locate className="h-8 w-8 text-[#3D47F2]" />
            <p className="text-sm">{online ? 'Finding your location…' : 'Go online to see your location'}</p>
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-3 top-[calc(12px+env(safe-area-inset-top))] z-[500] flex items-center justify-between">
          <span className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[13px] font-semibold shadow">
            <span className={`h-2.5 w-2.5 rounded-full ${online ? 'bg-[#14A44D]' : 'bg-[#A0A7B4]'}`} />
            {online ? `Online · ${since(feed?.online_since || me?.rider.online_since)}` : 'Offline'}
          </span>
          <div className="pointer-events-auto flex items-center gap-2">
            <Link href="/rider/notifications" aria-label="Notifications" className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow"><Bell className="h-4.5 w-4.5 text-[#14202E]" /></Link>
            <Link href="/rider/earnings" className="rounded-full bg-[#3D47F2] px-3.5 py-2 text-[13px] font-bold text-white shadow">{naira(me?.stats.today_earned)}</Link>
          </div>
        </div>
      </div>

      {/* Panel */}
      <div className="relative z-10 -mt-5 flex-1 rounded-t-3xl bg-white px-4 pt-4">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#D5D9E3]" />
        {error && <p className="mb-3 rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm text-[#C42820]">{error}</p>}

        {!online ? (
          <div>
            <h2 className="text-lg font-bold">You're offline</h2>
            <p className="mt-1 text-sm text-[#5B6675]">Go online to get delivery requests near you. Requests go to the closest rider first.</p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <MiniStat label="Today" value={naira(me?.stats.today_earned)} />
              <MiniStat label="Jobs today" value={String(me?.stats.today_jobs ?? 0)} />
              <MiniStat label="Acceptance" value={me?.stats.acceptance_rate != null ? `${me.stats.acceptance_rate}%` : '–'} />
            </div>
            <button type="button" onClick={toggle} disabled={busy || me?.rider.status === 'SUSPENDED'} className={`${BTN} mt-5`}><Power className="h-5 w-5" /> {busy ? 'Going online…' : 'Go online'}</button>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{active.length ? 'Your jobs' : 'Requests near you'}</h2>
              <span className="text-[13px] text-[#7A8494]">Closest first</span>
            </div>
            {active.length > 0 && (
              <div className="mt-3 flex gap-2">
                {([['all', `All · ${active.length}`], ['LOCAL', `Within Lagos · ${active.filter((j) => j.kind === 'LOCAL').length}`], ['TO_HUB', `To hub · ${active.filter((j) => j.kind === 'TO_HUB').length}`]] as const).map(([k, label]) => (
                  <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${tab === k ? 'bg-[#3D47F2] text-white' : 'bg-[#F1F3F7] text-[#5B6675]'}`}>{label}</button>
                ))}
              </div>
            )}
            <div className="mt-3 space-y-3">
              {shown.map((j) => <JobCard key={j.id} job={j} />)}
              {!active.length && (
                <div className="flex flex-col items-center py-8 text-center">
                  <span className="relative flex h-14 w-14 items-center justify-center">
                    <span className="absolute inset-0 animate-ping rounded-full bg-[#3D47F2]/20" />
                    <MapPin className="relative h-7 w-7 text-[#3D47F2]" />
                  </span>
                  <p className="mt-3 font-semibold">Waiting for requests</p>
                  <p className="mt-1 max-w-[260px] text-sm text-[#5B6675]">Keep this app open. When a request comes in, you'll have {me?.settings.offer_seconds ?? 30} seconds to accept it.</p>
                </div>
              )}
            </div>
            <button type="button" onClick={toggle} disabled={busy} className={`${BTN_OUT} mt-4`}>{busy ? '…' : 'Go offline'}</button>
            <p className="mt-2 pb-3 text-center text-[12px] text-[#7A8494]">Your location is shared only while you're online and this app is open.</p>
          </div>
        )}
      </div>

      {explain && !online && (
        <Sheet onClose={() => setExplain(false)}>
          <h3 className="text-xl font-bold">Allow location</h3>
          <p className="mt-2 text-sm text-[#5B6675]">We use your location while you're online to send you the closest requests and show customers where their package is. We stop tracking when you go offline.</p>
          <ul className="mt-4 space-y-2 text-sm">
            {['Closest jobs come to you first', 'Live tracking for customers and the hub', 'Help reaches you faster if you report a problem'].map((t) => (
              <li key={t} className="flex gap-2"><span className="text-[#14A44D]">✓</span>{t}</li>
            ))}
          </ul>
          {locState === 'denied' && <p className="mt-3 rounded-xl bg-[#FFF3E0] px-3 py-2.5 text-sm text-[#B25E00]">Location is blocked for this site. Open your browser's site settings, allow Location, then come back.</p>}
          <button type="button" onClick={toggle} disabled={busy} className={`${BTN} mt-5`}>{busy ? 'Getting location…' : 'Allow location and go online'}</button>
        </Sheet>
      )}

      {feed?.offer && <OfferSheet offer={feed.offer} onDone={() => { refreshFeed(); refreshMe() }} />}
      <BottomNav />
    </div>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#F6F7FB] px-2 py-3">
      <p className="text-[15px] font-bold">{value}</p>
      <p className="text-[11px] text-[#7A8494]">{label}</p>
    </div>
  )
}

function JobCard({ job }: { job: RiderJob }) {
  const [label, tone] = JOB_STATUS[job.status] || [job.status, 'grey']
  return (
    <Link href={`/rider/jobs/${job.id}`} className={`${CARD} block p-4 active:bg-[#F6F7FB]`}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold">{ref(job)}</span>
        <div className="flex gap-1.5">
          {job.urgent && <Pill tone="red">Urgent</Pill>}
          <Pill tone={job.kind === 'LOCAL' ? 'blue' : 'orange'}>{job.kind === 'LOCAL' ? 'Within Lagos' : 'To hub'}</Pill>
          <Pill tone={tone}>{label}</Pill>
        </div>
      </div>
      <Stops pickup={job.pickup_address} dropoff={job.dropoff_address} />
      <div className="mt-2 flex items-center justify-between text-sm">
        <span className="text-[#7A8494]">{job.shipment?.package_category?.toLowerCase().replace(/_/g, ' ')} · {job.shipment?.package_weight} kg</span>
        <span className="flex items-center gap-1 font-bold">{naira(job.rider_pay)} <ChevronRight className="h-4 w-4 text-[#A0A7B4]" /></span>
      </div>
    </Link>
  )
}

function OfferSheet({ offer, onDone }: { offer: NonNullable<Feed['offer']>; onDone: () => void }) {
  const router = useRouter()
  const { me, setToast } = useRider()
  const [left, setLeft] = useState(() => Math.max(0, Math.round((new Date(offer.expires_at).getTime() - Date.now()) / 1000)))
  const [busy, setBusy] = useState(false)
  const [declining, setDeclining] = useState(false)
  const [reason, setReason] = useState(DECLINE_REASONS[0])
  const [error, setError] = useState('')
  const job = offer.job

  useEffect(() => {
    try { navigator.vibrate?.([300, 150, 300]) } catch { /* not supported */ }
    const t = window.setInterval(() => setLeft(Math.max(0, Math.round((new Date(offer.expires_at).getTime() - Date.now()) / 1000))), 250)
    return () => window.clearInterval(t)
  }, [offer.id, offer.expires_at])

  const accept = async () => {
    setBusy(true)
    setError('')
    try {
      window.dispatchEvent(new CustomEvent('rider:accepted', { detail: offer.id }))
      const res = await riderApi.accept(offer.id)
      router.push(`/rider/jobs/${res.job_id}`)
      onDone()
    } catch (e) {
      setError(riderError(e))
      onDone()
    } finally {
      setBusy(false)
    }
  }

  const decline = async () => {
    setBusy(true)
    try {
      window.dispatchEvent(new CustomEvent('rider:accepted', { detail: offer.id }))
      await riderApi.decline(offer.id, reason)
      setToast('Request passed to the next closest rider')
    } catch { /* it will expire anyway */ }
    setBusy(false)
    onDone()
  }

  const total = offer.seconds || 30
  const pct = Math.max(0, Math.min(1, left / total))
  const share = me ? Math.round(me.settings.local_rider_share * 100) : 85

  if (declining) {
    return (
      <Sheet>
        <h3 className="text-xl font-bold">Why are you declining?</h3>
        <p className="mt-1 text-sm text-[#5B6675]">This helps us send you better requests. Declining often lowers your acceptance rate.</p>
        <div className="mt-4 space-y-2">
          {DECLINE_REASONS.map((r) => (
            <label key={r} className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-[15px] ${reason === r ? 'border-[#3D47F2] bg-[#EEF0FF]' : 'border-[#E6E8EE]'}`}>
              <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="h-4 w-4 accent-[#3D47F2]" />
              {r}
            </label>
          ))}
        </div>
        <div className="mt-5 grid grid-cols-[1fr_2fr] gap-3">
          <button type="button" className={BTN_OUT} onClick={() => setDeclining(false)}>Back</button>
          <button type="button" className={BTN} disabled={busy} onClick={decline}>Decline request</button>
        </div>
      </Sheet>
    )
  }

  return (
    <Sheet>
      {job.urgent && (
        <p className="-mt-1 mb-3 flex items-center gap-2 rounded-xl bg-[#E5332A] px-3 py-2.5 text-[13px] font-semibold text-white"><Zap className="h-4 w-4" /> Urgent request · pays {Math.round((me?.settings.urgent_bonus ?? 0.25) * 100)}% more</p>
      )}
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-[#5B6675]">New request</p>
          <p className="text-[26px] font-extrabold leading-tight">{offer.distance_km != null ? `${offer.distance_km} km away` : job.shipment?.sender_city}</p>
          <div className="mt-2"><Pill tone={job.kind === 'LOCAL' ? 'blue' : 'orange'}>{job.kind === 'LOCAL' ? 'Within Lagos · Deliver now' : 'Interstate · To hub'}</Pill></div>
        </div>
        <div className="relative h-16 w-16 shrink-0">
          <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
            <circle cx="18" cy="18" r="16" fill="none" stroke="#FDECEC" strokeWidth="3" />
            <circle cx="18" cy="18" r="16" fill="none" stroke="#E5332A" strokeWidth="3" strokeDasharray={`${pct * 100.5} 100.5`} strokeLinecap="round" />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[15px] font-bold">0:{String(left).padStart(2, '0')}</span>
        </div>
      </div>
      <div className="mt-4 space-y-3">
        <div className="flex gap-3"><span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#3D47F2]" /><div><p className="font-semibold">Pick-up</p><p className="text-sm text-[#5B6675]">{job.pickup_address}</p></div></div>
        <div className="flex gap-3"><span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-sm bg-[#E5332A]" /><div><p className="font-semibold">{job.kind === 'LOCAL' ? 'Drop-off' : 'Drop at the hub'}</p><p className="text-sm text-[#5B6675]">{job.dropoff_address}</p></div></div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-[#F6F7FB] py-2.5"><p className="text-[11px] text-[#7A8494]">Package</p><p className="text-sm font-bold capitalize">{job.shipment?.package_category?.toLowerCase().replace(/_/g, ' ') || '–'}</p></div>
        <div className="rounded-xl bg-[#F6F7FB] py-2.5"><p className="text-[11px] text-[#7A8494]">Weight</p><p className="text-sm font-bold">{job.shipment?.package_weight ?? '–'} kg</p></div>
        <div className="rounded-xl bg-[#EEF0FF] py-2.5"><p className="text-[11px] text-[#3D47F2]">You earn</p><p className="text-sm font-bold text-[#3D47F2]">{naira(job.rider_pay)}</p></div>
      </div>
      <p className="mt-3 rounded-xl bg-[#F6F7FB] px-3 py-2.5 text-[12px] text-[#5B6675]">
        {job.kind === 'LOCAL' ? `Fare ${naira(job.fare)} · you keep ${share}%.` : `Hub drop-off pays a flat ${naira(me?.settings.hub_dropoff_pay)}.`} You can carry up to {me?.settings.max_active_jobs ?? 3} orders at a time. Sent to you first because you're the closest available rider; if you don't respond it goes to the next closest.
      </p>
      {error && <p className="mt-3 rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm text-[#C42820]">{error}</p>}
      <div className="mt-4 grid grid-cols-[1fr_2fr] gap-3">
        <button type="button" className={BTN_OUT} disabled={busy} onClick={() => setDeclining(true)}>Decline</button>
        <button type="button" className={BTN} disabled={busy || left === 0} onClick={accept}>{busy ? 'Accepting…' : 'Accept request'}</button>
      </div>
    </Sheet>
  )
}
