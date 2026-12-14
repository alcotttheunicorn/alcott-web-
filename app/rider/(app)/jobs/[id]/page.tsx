'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { AlertTriangle, Camera, Check, CheckCircle2, MessageSquare, Navigation, Phone, Scale, ScanLine, Truck, Warehouse } from 'lucide-react'
import PointsMapLazy, { type MapPoint } from '@/components/maps/PointsMapLazy'
import { useRider } from '@/components/rider/RiderProvider'
import { BTN, BTN_OUT, BTN_RED, CARD, CodeInput, Header, INPUT, Initials, JOB_STATUS, Pill, Row, Sheet, Stars, timeOf } from '@/components/rider/ui'
import { applyLocally, cacheJob, cachedJob, isNetworkError, queueStep, withPending } from '@/lib/rider/offline'
import { naira, navUrl, ref, riderApi, riderError, type RiderJob } from '@/lib/rider/api'

/** Shrinks a phone photo before upload (mobile data, 5 MB limit). */
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')?.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b || file), 'image/jpeg', 0.8))
  } catch {
    return file
  }
}

function PhotoPicker({ label, hint, value, onChange }: { label: string; hint?: string; value: Blob | null; onChange: (b: Blob | null) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const url = useMemo(() => (value ? URL.createObjectURL(value) : null), [value])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  return (
    <div>
      <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) onChange(await shrink(f)); e.target.value = '' }} />
      {url ? (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={label} className="h-20 w-20 rounded-xl object-cover" />
          <button type="button" className="text-sm font-semibold text-[#3D47F2]" onClick={() => input.current?.click()}>Retake</button>
        </div>
      ) : (
        <button type="button" onClick={() => input.current?.click()} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed border-[#B9BFF8] text-[15px] font-semibold text-[#3D47F2]">
          <Camera className="h-5 w-5" /> {label}
        </button>
      )}
      {hint && <p className="mt-1 text-[12px] text-[#7A8494]">{hint}</p>}
    </div>
  )
}

function Step({ n, done, title, sub, children }: { n: number; done?: boolean; title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className={`${CARD} p-4`}>
      <div className="flex gap-3">
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${done ? 'bg-[#14A44D] text-white' : 'bg-[#EEF0FF] text-[#3D47F2]'}`}>{done ? <Check className="h-4 w-4" /> : n}</span>
        <div className="min-w-0 flex-1">
          <p className="font-bold">{title}</p>
          {sub && <p className="text-[13px] text-[#5B6675]">{sub}</p>}
          {children && <div className="mt-3">{children}</div>}
        </div>
      </div>
    </div>
  )
}

function Contact({ name, role, phone }: { name: string; role: string; phone?: string | null }) {
  const tel = phone?.replace(/\s/g, '')
  return (
    <div className="flex items-center gap-3">
      <Initials name={name} />
      <div className="min-w-0 flex-1"><p className="truncate font-bold">{name}</p><p className="text-[13px] text-[#7A8494]">{role}</p></div>
      {tel && <a href={`sms:${tel}`} aria-label={`Message ${name}`} className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6E8EE]"><MessageSquare className="h-4.5 w-4.5 text-[#3D47F2]" /></a>}
      {tel && <a href={`tel:${tel}`} aria-label={`Call ${name}`} className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6E8EE]"><Phone className="h-4.5 w-4.5 text-[#3D47F2]" /></a>}
    </div>
  )
}

export default function RiderJobPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { pos, me, goOffline, refreshFeed, refreshMe, netOk, pending, setToast } = useRider()
  const [job, setJob] = useState<RiderJob | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [problemOpen, setProblemOpen] = useState(false)
  const [notHome, setNotHome] = useState(false)

  const load = useCallback(async () => {
    try {
      const fresh = await riderApi.job(id)
      cacheJob(fresh)
      // Steps still waiting to send are shown as done on this phone.
      setJob(await withPending(fresh))
      setError('')
    } catch (e) {
      const saved = isNetworkError(e) ? await cachedJob(id) : undefined
      if (saved) setJob(await withPending(saved))
      else setError(riderError(e))
    }
  }, [id])

  useEffect(() => {
    load()
    const t = window.setInterval(() => document.visibilityState === 'visible' && load(), 10000)
    return () => window.clearInterval(t)
  }, [load])

  const step = async (action: string, fields: Record<string, string | Blob | null | undefined> = {}) => {
    setBusy(true)
    setError('')
    try {
      // Earlier steps are still waiting to send: keep the order by saving this one too.
      if (pending > 0 || !navigator.onLine) throw Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' })
      const next = await riderApi.step(id, action, fields)
      cacheJob(next)
      setJob(next)
      setNotHome(false)
      refreshFeed()
      if (['DELIVERED', 'HANDED_OVER', 'RETURNED', 'AT_HUB'].includes(next.status)) refreshMe()
      window.scrollTo({ top: 0 })
      return true
    } catch (e) {
      if (isNetworkError(e) && job) {
        await queueStep(job, action, fields)
        const local = applyLocally(job, action, fields)
        setJob(local)
        setNotHome(false)
        setToast(['pick_up', 'deliver'].includes(action) ? "Saved on your phone. The code is checked when you're back online." : "Saved on your phone. It sends when you're back online.")
        window.scrollTo({ top: 0 })
        return true
      }
      setError(riderError(e))
      return false
    } finally {
      setBusy(false)
    }
  }

  if (!job) {
    return (
      <div className="min-h-[100dvh] bg-white">
        <Header title="Job" back="/rider" />
        <p className="p-6 text-sm text-[#5B6675]">{error || 'Loading…'}</p>
      </div>
    )
  }

  const s = job.shipment
  const [statusLabel, tone] = JOB_STATUS[job.status] || [job.status, 'grey']
  const toPickup = ['ACCEPTED'].includes(job.status)
  const toDrop = job.status === 'PICKED_UP' || job.status === 'RETURNING'
  const goingToHub = job.kind === 'TO_HUB' || job.status === 'RETURNING'
  const hubAddress = me ? `${me.settings.hub_name}, ${me.settings.hub_address}` : job.dropoff_address
  const target = toPickup
    ? { address: job.pickup_address, lat: job.pickup_lat, lng: job.pickup_lng }
    : job.status === 'RETURNING'
      ? { address: hubAddress, lat: me?.settings.hub_lat ?? null, lng: me?.settings.hub_lng ?? null }
      : { address: job.dropoff_address, lat: job.dropoff_lat, lng: job.dropoff_lng }

  const mapPoints: MapPoint[] = []
  if (pos) mapPoints.push({ id: 'me', lat: pos.lat, lng: pos.lng, kind: 'me' })
  if (target.lat != null && target.lng != null) mapPoints.push({ id: 'target', lat: target.lat, lng: target.lng, kind: toPickup ? 'pickup' : goingToHub ? 'hub' : 'dropoff', label: toPickup ? 'Pick-up' : goingToHub ? 'Hub' : 'Drop-off' })
  const route: [number, number][] | null = pos && target.lat != null && target.lng != null ? [[pos.lat, pos.lng], [target.lat, target.lng]] : null

  const errorBox = error && <p className="rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm text-[#C42820]">{error}</p>

  // ---------- Moving: to pick-up, to receiver, to hub ----------
  if (toPickup || toDrop) {
    const title = toPickup ? 'Heading to pick-up' : goingToHub ? 'Heading to the hub' : 'Delivering now'
    return (
      <div className="flex min-h-[100dvh] flex-col bg-white">
        <Header title={ref(job)} back="/rider" right={<Pill tone={tone}>{statusLabel}</Pill>} />
        <div className="relative h-[38dvh] min-h-[220px] bg-[#E4E5FF]">
          {mapPoints.length ? <PointsMapLazy points={mapPoints} route={route} /> : <div className="flex h-full items-center justify-center text-sm text-[#5B6675]">Map shows once your location is on</div>}
          <a href={navUrl(target.address, target.lat, target.lng)} target="_blank" rel="noreferrer" className="absolute inset-x-3 top-3 z-[500] flex items-center gap-3 rounded-2xl bg-[#3D47F2] px-4 py-3 text-white shadow-lg">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20"><Navigation className="h-5 w-5" /></span>
            <span className="flex-1"><b className="block text-[15px]">Start navigation</b><span className="text-[12px] text-white/80">Opens Google Maps</span></span>
          </a>
        </div>
        <div className="flex-1 space-y-4 p-4">
          <div>
            <h2 className="text-lg font-bold">{title}</h2>
            <p className="mt-1 text-sm text-[#5B6675]">{target.address}{s?.tracking_id ? ` · Order ${s.tracking_id}` : ''}</p>
          </div>
          {toPickup && s && <Contact name={s.sender_name} role="Sender" phone={s.sender_phone_number} />}
          {!toPickup && !goingToHub && s?.receiver_name && <Contact name={s.receiver_name} role="Receiver" phone={s.receiver_phone_number} />}
          {toPickup && (s?.pickup_instructions || s?.pickup_window) && (
            <div className="rounded-xl bg-[#F6F7FB] p-3 text-sm">
              {s?.pickup_window && <p><b>Pick-up window:</b> {s.pickup_window}</p>}
              {s?.pickup_instructions && <p className="mt-1"><b>Instructions:</b> {s.pickup_instructions}</p>}
            </div>
          )}
          {job.note && <p className="rounded-xl bg-[#EEF0FF] p-3 text-sm text-[#2A33D6]"><b>From dispatch:</b> {job.note}</p>}
          {!netOk && <SavedOnPhone pending={pending} />}
          {job.status === 'RETURNING' && <p className="rounded-xl bg-[#FFF3E0] p-3 text-sm text-[#B25E00]">Take the parcel back to the hub. Staff will confirm it when you arrive.</p>}
          {errorBox}
        </div>
        <div className="sticky bottom-0 grid grid-cols-[1fr_2fr] gap-3 border-t border-[#EEF0F4] bg-white p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
          <button type="button" className={BTN_OUT} onClick={() => setProblemOpen(true)}>Problem</button>
          {toPickup && <button type="button" className={BTN} disabled={busy} onClick={() => step('arrive_pickup')}>I've arrived at pick-up</button>}
          {toDrop && goingToHub && <button type="button" className={BTN} disabled={busy} onClick={() => step('at_hub')}>I'm at the hub</button>}
          {toDrop && !goingToHub && <button type="button" className={BTN} disabled={busy} onClick={() => step('arrive_dropoff')}>I've arrived</button>}
        </div>
        {problemOpen && <ProblemSheet jobId={job.id} onClose={() => setProblemOpen(false)} />}
      </div>
    )
  }

  // ---------- At pick-up ----------
  if (job.status === 'AT_PICKUP') return <ConfirmPickup job={job} busy={busy} error={errorBox} onSubmit={(f) => step('pick_up', f)} onProblem={() => setProblemOpen(true)} problemOpen={problemOpen} closeProblem={() => setProblemOpen(false)} />

  // ---------- At the receiver ----------
  if (job.status === 'AT_DROPOFF') {
    if (notHome) return <ReceiverNotAvailable job={job} busy={busy} error={errorBox} onBack={() => setNotHome(false)} onReturn={(reason) => step('return_to_hub', { reason })} />
    return <ProofOfDelivery job={job} busy={busy} error={errorBox} onSubmit={(f) => step('deliver', f)} onNotHome={() => setNotHome(true)} />
  }

  // ---------- At hub, waiting for staff ----------
  if (job.status === 'AT_HUB') {
    return (
      <div className="min-h-[100dvh] bg-white">
        <Header title={ref(job)} back="/rider" right={<Pill tone="orange">At hub</Pill>} />
        <div className="flex flex-col items-center p-8 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF3E0]"><Warehouse className="h-8 w-8 text-[#B25E00]" /></span>
          <h2 className="mt-4 text-xl font-bold">Hand the parcel to hub staff</h2>
          <p className="mt-2 text-sm text-[#5B6675]">Once they check it in, this job closes and {naira(job.rider_pay)} goes to your balance.</p>
          <button type="button" className={`${BTN_OUT} mt-6`} onClick={() => router.push('/rider')}>Back to requests</button>
        </div>
      </div>
    )
  }

  // ---------- Done / cancelled ----------
  return <JobSummary job={job} earnedToday={me?.stats.today_earned} onNext={() => router.push('/rider')} onOffline={async () => { await goOffline(); router.push('/rider') }} />
}

function SavedOnPhone({ pending }: { pending: number }) {
  return (
    <div className="rounded-xl border border-[#E6E8EE] bg-white p-3 text-sm">
      <p className="font-bold">Saved on your phone</p>
      <ul className="mt-1 space-y-0.5 text-[13px] text-[#5B6675]">
        <li>✓ Names, phone numbers and addresses</li>
        <li>✓ Your steps, photos and codes (sent when you're back online)</li>
        <li>✓ Calls still work without data</li>
      </ul>
      {pending > 0 && <p className="mt-2 text-[13px] font-semibold text-[#B25E00]">Waiting to send: {pending} step{pending === 1 ? '' : 's'}</p>}
    </div>
  )
}

function ConfirmPickup({ job, busy, error, onSubmit, onProblem, problemOpen, closeProblem }: { job: RiderJob; busy: boolean; error: React.ReactNode; onSubmit: (f: Record<string, string | Blob | null>) => void; onProblem: () => void; problemOpen: boolean; closeProblem: () => void }) {
  const [checked, setChecked] = useState(false)
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [weight, setWeight] = useState(String(job.shipment?.package_weight ?? ''))
  const [code, setCode] = useState('')
  return (
    <div className="min-h-[100dvh] bg-[#F6F7FB]">
      <Header title="Confirm pick-up" back="/rider" right={<Pill tone={job.kind === 'LOCAL' ? 'blue' : 'orange'}>{job.kind === 'LOCAL' ? 'Within Lagos' : 'To hub'}</Pill>} />
      <div className="space-y-3 p-4 pb-32">
        <Step n={1} done={checked} title="Check the waybill" sub={`Order ${ref(job)} · ${job.shipment?.sender_name}`}>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="h-4 w-4 accent-[#3D47F2]" /> <ScanLine className="h-4 w-4 text-[#3D47F2]" /> The label matches this order</label>
        </Step>
        <Step n={2} done={Boolean(photo)} title="Photograph the package" sub="Show the package and its label">
          <PhotoPicker label="Take photo" value={photo} onChange={setPhoto} />
        </Step>
        <Step n={3} done={Boolean(weight)} title="Check weight and size" sub={`Declared ${job.shipment?.package_weight ?? '–'} kg · ${job.shipment?.package_category?.toLowerCase().replace(/_/g, ' ') || ''}`}>
          <label className="flex items-center gap-3 text-sm"><Scale className="h-4 w-4 text-[#7A8494]" /> Actual weight
            <input value={weight} onChange={(e) => setWeight(e.target.value.replace(/[^\d.]/g, ''))} inputMode="decimal" className={`${INPUT} h-10 w-24`} /> kg</label>
        </Step>
        <Step n={4} done={code.length === 4} title="Enter the sender's pick-up code" sub={`${job.shipment?.sender_name || 'The sender'} got it by email and in the Alcott app`}>
          <CodeInput value={code} onChange={setCode} />
        </Step>
        <p className="flex items-start gap-2 rounded-xl bg-[#EEF0FF] p-3 text-[13px] text-[#2A33D6]">
          <Truck className="mt-0.5 h-4 w-4 shrink-0" />
          {job.kind === 'LOCAL' ? 'Next: deliver straight to the receiver. This is a Within Lagos job.' : 'Next: take it to the Alcott hub. Staff will check it in.'}
        </p>
        {error}
      </div>
      <div className="fixed inset-x-0 bottom-0 mx-auto grid max-w-md grid-cols-[1fr_2fr] gap-3 border-t border-[#EEF0F4] bg-white p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <button type="button" className={BTN_OUT} onClick={onProblem}>Problem</button>
        <button type="button" className={BTN} disabled={busy || code.length !== 4} onClick={() => onSubmit({ code, photo, actual_weight: weight })}>{busy ? 'Saving…' : 'Confirm pick-up'}</button>
      </div>
      {problemOpen && <ProblemSheet jobId={job.id} onClose={closeProblem} />}
    </div>
  )
}

function ProofOfDelivery({ job, busy, error, onSubmit, onNotHome }: { job: RiderJob; busy: boolean; error: React.ReactNode; onSubmit: (f: Record<string, string | Blob | null>) => void; onNotHome: () => void }) {
  const [code, setCode] = useState('')
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [who, setWho] = useState(job.shipment?.receiver_name || '')
  const [noCode, setNoCode] = useState(false)
  const ready = code.length === 4 || (noCode && photo && who.trim())
  return (
    <div className="min-h-[100dvh] bg-[#F6F7FB]">
      <Header title="Proof of delivery" back="/rider" />
      <div className="space-y-3 p-4 pb-40">
        <div className={`${CARD} flex items-center gap-3 p-4`}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#3D47F2]"><Truck className="h-5 w-5" /></span>
          <div><p className="font-bold">{ref(job)} · {job.shipment?.package_category?.toLowerCase().replace(/_/g, ' ')}</p><p className="text-[13px] text-[#5B6675]">To {job.shipment?.receiver_name}, {job.shipment?.receiver_city}</p></div>
        </div>
        <Step n={1} done={code.length === 4} title="Enter the receiver's delivery code" sub={`${job.shipment?.receiver_name || 'The receiver'} has the code in their email`}>
          <CodeInput value={code} onChange={setCode} />
          <button type="button" className="mt-2 text-[13px] font-semibold text-[#3D47F2]" onClick={() => setNoCode(!noCode)}>{noCode ? 'They have the code after all' : "They can't find the code"}</button>
          {noCode && <p className="mt-1 text-[12px] text-[#7A8494]">Then a photo with the receiver and their name are required.</p>}
        </Step>
        <Step n={2} done={Boolean(photo)} title="Photo at the door" sub="Show the package with the receiver or at the door">
          <PhotoPicker label="Take photo" value={photo} onChange={setPhoto} />
        </Step>
        <Step n={3} done={Boolean(who.trim())} title="Who received it?" sub="Name of the person who took the package">
          <input value={who} onChange={(e) => setWho(e.target.value)} className={INPUT} />
        </Step>
        <p className="rounded-xl bg-[#E7F7EE] p-3 text-[13px] text-[#12803F]"><b>Already paid.</b> Every order is paid in full before a rider is assigned. Never collect money from the receiver.</p>
        {error}
      </div>
      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-md space-y-2 border-t border-[#EEF0F4] bg-white p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <button type="button" className={BTN} disabled={busy || !ready} onClick={() => onSubmit({ code: noCode ? '' : code, photo, received_by: who })}>{busy ? 'Saving…' : 'Complete delivery'}</button>
        <button type="button" className="w-full py-1.5 text-sm font-semibold text-[#E5332A]" onClick={onNotHome}>Receiver not available</button>
      </div>
    </div>
  )
}

const WAIT_MIN = 10

function ReceiverNotAvailable({ job, busy, error, onBack, onReturn }: { job: RiderJob; busy: boolean; error: React.ReactNode; onBack: () => void; onReturn: (reason: string) => void }) {
  const startedAt = useMemo(() => new Date(job.arrived_dropoff_at || Date.now()).getTime(), [job.arrived_dropoff_at])
  const [now, setNow] = useState(Date.now())
  const [attempts, setAttempts] = useState<{ what: string; at: number }[]>(() => {
    try { return JSON.parse(window.sessionStorage.getItem(`attempts-${job.id}`) || '[]') } catch { return [] }
  })
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [])
  const log = (what: string) => {
    const next = [...attempts, { what, at: Date.now() }]
    setAttempts(next)
    try { window.sessionStorage.setItem(`attempts-${job.id}`, JSON.stringify(next)) } catch { /* private mode */ }
  }
  const left = Math.max(0, WAIT_MIN * 60 - Math.floor((now - startedAt) / 1000))
  const tel = job.shipment?.receiver_phone_number?.replace(/\s/g, '')
  const pct = 1 - left / (WAIT_MIN * 60)
  return (
    <div className="min-h-[100dvh] bg-[#F6F7FB]">
      <Header title="Receiver not available" back={true} right={<button type="button" onClick={onBack} className="text-sm font-semibold text-[#3D47F2]">They're here</button>} />
      <div className="space-y-3 p-4 pb-32">
        <div className="flex items-center gap-4 rounded-2xl bg-[#3D47F2] p-4 text-white">
          <div className="relative h-16 w-16 shrink-0">
            <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90"><circle cx="18" cy="18" r="16" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="3" /><circle cx="18" cy="18" r="16" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray={`${pct * 100.5} 100.5`} strokeLinecap="round" /></svg>
            <span className="absolute inset-0 flex items-center justify-center text-[14px] font-bold">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
          </div>
          <div><p className="font-bold">Wait up to {WAIT_MIN} minutes</p><p className="text-[13px] text-white/85">After {WAIT_MIN} minutes you can take the package back to the hub.</p></div>
        </div>
        <div className={`${CARD} p-4`}>
          <p className="font-bold">Contact attempts</p>
          {attempts.length ? attempts.map((a, i) => <Row key={i} label={`${a.what} · ${timeOf(new Date(a.at).toISOString())}`} value={a.what.startsWith('Call') ? 'No answer' : 'Sent'} />) : <p className="mt-1 text-sm text-[#7A8494]">None yet.</p>}
          <div className="mt-3 grid grid-cols-2 gap-2">
            {tel && <a href={`tel:${tel}`} onClick={() => log(`Call ${attempts.filter((a) => a.what.startsWith('Call')).length + 1}`)} className={`${BTN_OUT} h-11 text-sm`}><Phone className="h-4 w-4" /> Call again</a>}
            {tel && <a href={`sms:${tel}?body=${encodeURIComponent(`Hello, this is your Alcott rider with a parcel from ${job.shipment?.sender_name}. I'm at the delivery address.`)}`} onClick={() => log('SMS sent')} className={`${BTN_OUT} h-11 text-sm`}><MessageSquare className="h-4 w-4" /> Send SMS</a>}
          </div>
        </div>
        <div className={`${CARD} p-4 text-sm text-[#5B6675]`}>
          <p className="font-bold text-[#14202E]">If they still don't come</p>
          <p className="mt-1">Take the package back to the Alcott hub. We'll arrange a new delivery with the customer. Never leave it with a neighbour or security unless the customer asks in the app.</p>
        </div>
        {error}
      </div>
      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-md border-t border-[#EEF0F4] bg-white p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <button type="button" className={BTN_RED} disabled={busy || left > 0} onClick={() => onReturn(`Receiver not available after ${WAIT_MIN} min (${attempts.length} contact attempt${attempts.length === 1 ? '' : 's'})`)}>
          {left > 0 ? `Return to hub in ${Math.ceil(left / 60)} min` : busy ? 'Saving…' : 'Return package to hub'}
        </button>
      </div>
    </div>
  )
}

function JobSummary({ job, earnedToday, onNext, onOffline }: { job: RiderJob; earnedToday?: number; onNext: () => void; onOffline: () => void }) {
  const title = { DELIVERED: 'Delivered', HANDED_OVER: 'Handed over at the hub', RETURNED: 'Returned to the hub', CANCELLED: 'Job cancelled' }[job.status as string] || 'Job'
  const ok = job.status !== 'CANCELLED'
  const timeline: [string, string | null, string][] = [
    ['Accepted', job.accepted_at, ''],
    ['Picked up', job.picked_up_at, job.pickup_address],
    [job.kind === 'LOCAL' ? 'Delivered' : 'At the hub', job.delivered_at || job.completed_at, job.kind === 'LOCAL' ? `${job.dropoff_address}${job.received_by ? ` · ${job.received_by}` : ''}` : job.dropoff_address],
  ]
  return (
    <div className="min-h-[100dvh] bg-[#F6F7FB]">
      <Header title={ref(job)} back="/rider/jobs" right={<Pill tone={ok ? 'green' : 'grey'}>{(JOB_STATUS[job.status] || [job.status])[0]}</Pill>} />
      <div className="space-y-3 p-4 pb-40">
        <div className="flex flex-col items-center py-4 text-center">
          <span className={`flex h-16 w-16 items-center justify-center rounded-full ${ok ? 'bg-[#E7F7EE]' : 'bg-[#F1F3F7]'}`}>{ok ? <CheckCircle2 className="h-9 w-9 text-[#14A44D]" /> : <AlertTriangle className="h-8 w-8 text-[#7A8494]" />}</span>
          <h2 className="mt-3 text-2xl font-extrabold">{title}</h2>
          {job.status === 'DELIVERED' && <p className="mt-1 text-sm text-[#5B6675]">{ref(job)} was received{job.received_by ? ` by ${job.received_by}` : ''} at {timeOf(job.delivered_at)}.</p>}
          {job.status === 'CANCELLED' && <p className="mt-1 text-sm text-[#5B6675]">Don't collect or deliver this parcel. Call dispatch if you already have it.</p>}
        </div>
        {ok && (
          <div className={`${CARD} p-4`}>
            {job.kind === 'LOCAL' && <Row label="Delivery fare (paid by customer)" value={naira(job.fare)} />}
            {job.kind === 'LOCAL' && <Row label="Alcott commission" value={`–${naira(job.commission)}`} />}
            {job.kind === 'TO_HUB' && <Row label="Hub drop-off" value="Flat fee" />}
            <div className="my-1 border-t border-[#EEF0F4]" />
            <Row label="You earn" value={naira(job.rider_pay)} strong />
            {earnedToday != null && <Row label="Earned today" value={naira(earnedToday)} />}
          </div>
        )}
        <div className={`${CARD} p-4`}>
          {timeline.map(([label, at, where]) => (
            <div key={label} className="flex gap-3 pb-3 last:pb-0">
              <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${at ? 'bg-[#3D47F2]' : 'bg-[#D5D9E3]'}`} />
              <div><p className="text-sm font-bold">{label}</p><p className="text-[13px] text-[#5B6675]">{at ? timeOf(at) : '–'}{where ? ` · ${where}` : ''}</p></div>
            </div>
          ))}
        </div>
        {job.rating && (
          <div className={`${CARD} p-4`}>
            <div className="flex items-center justify-between"><p className="font-bold">Customer rating</p><Stars value={job.rating.stars} size={18} /></div>
            {job.rating.tags.length > 0 && <p className="mt-1 text-[13px] text-[#5B6675]">{job.rating.tags.join(' · ')}</p>}
            {job.rating.comment && <p className="mt-1 text-sm">“{job.rating.comment}”</p>}
          </div>
        )}
        {(job.pickup_photo_url || job.proof_photo_url) && (
          <div className={`${CARD} p-4`}>
            <p className="font-bold">Proof</p>
            <div className="mt-2 flex gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {job.pickup_photo_url && <img src={job.pickup_photo_url} alt="At pick-up" className="h-20 w-20 rounded-xl object-cover" />}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {job.proof_photo_url && <img src={job.proof_photo_url} alt="At delivery" className="h-20 w-20 rounded-xl object-cover" />}
            </div>
          </div>
        )}
      </div>
      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-md space-y-2 border-t border-[#EEF0F4] bg-white p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <button type="button" className={BTN} onClick={onNext}>Find next request</button>
        <button type="button" className={BTN_OUT} onClick={onOffline}>Go offline</button>
      </div>
    </div>
  )
}

function ProblemSheet({ jobId, onClose }: { jobId: string; onClose: () => void }) {
  const { me, setToast } = useRider()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const options = ["Can't reach the sender", 'Address is wrong', 'Package is not ready', 'Package is damaged', 'Vehicle problem', 'I feel unsafe']
  const send = async () => {
    setBusy(true)
    try {
      await riderApi.problem(jobId, text)
      setToast('Dispatch has been told. They may call you.')
      onClose()
    } catch (e) {
      setError(riderError(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Sheet onClose={onClose}>
      <h3 className="text-xl font-bold">Report a problem</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((o) => <button key={o} type="button" onClick={() => setText(o)} className={`rounded-full px-3 py-1.5 text-[13px] font-semibold ${text === o ? 'bg-[#3D47F2] text-white' : 'bg-[#F1F3F7] text-[#5B6675]'}`}>{o}</button>)}
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="What happened?" className="mt-3 w-full rounded-xl border border-[#D5D9E3] p-3 text-[15px] outline-none focus:border-[#3D47F2]" />
      {error && <p className="mt-2 text-sm text-[#C42820]">{error}</p>}
      <button type="button" className={`${BTN} mt-3`} disabled={busy || !text.trim()} onClick={send}>{busy ? 'Sending…' : 'Send to dispatch'}</button>
      {me?.support_phone && <a href={`tel:${me.support_phone.replace(/\s/g, '')}`} className={`${BTN_OUT} mt-2`}><Phone className="h-4 w-4" /> Call dispatch</a>}
    </Sheet>
  )
}
