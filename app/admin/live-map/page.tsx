'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { MessageSquare, Phone, Search } from 'lucide-react'
import PointsMapLazy, { type MapPoint } from '@/components/maps/PointsMapLazy'
import { ABTN, ABTN_OUTLINE, ACARD, AINPUT, Notice, Stat } from '@/components/admin/ui'
import { ago, usePoll } from '@/components/admin/riders/shared'
import { apiErrorMessage } from '@/lib/api/dashboard-api'
import { adminRidersApi, JOB_LABEL, VEHICLE, type AdminRider } from '@/lib/api/admin-riders-api'

const state = (r: AdminRider): ['job' | 'free' | 'off', string] => (r.online ? (r.jobs?.length ? ['job', 'On a job'] : ['free', 'Available']) : ['off', 'No signal'])
const DOT = { job: 'bg-[#E5332A]', free: 'bg-[#3D47F2]', off: 'bg-[#8A94A6]' }

export default function LiveMapPage() {
  const { data, error } = usePoll(() => adminRidersApi.live(), 7000)
  const { data: queue } = usePoll(() => adminRidersApi.queue(), 20000)
  const [sel, setSel] = useState<string | null>(null)
  const [q, setQ] = useState('')

  const riders = useMemo(() => {
    const all = data?.riders || []
    const term = q.trim().toLowerCase()
    const shown = term ? all.filter((r) => r.name.toLowerCase().includes(term) || r.jobs?.some((j) => (j.tracking_id || '').includes(term))) : all
    return shown.filter((r) => r.online || (r.location && Date.now() - new Date(r.location.at).getTime() < 6 * 3600000))
      .sort((a, b) => Number(b.online) - Number(a.online) || (b.jobs?.length || 0) - (a.jobs?.length || 0))
  }, [data, q])

  const selected = riders.find((r) => r.id === sel) || null
  const points = useMemo<MapPoint[]>(() => {
    const p: MapPoint[] = []
    if (data?.hub.lat != null && data.hub.lng != null) p.push({ id: 'hub', lat: data.hub.lat, lng: data.hub.lng, kind: 'hub', label: 'HUB' })
    for (const r of riders) if (r.location) p.push({ id: r.id, lat: r.location.lat, lng: r.location.lng, kind: state(r)[0] === 'job' ? 'rider' : state(r)[0] === 'free' ? 'idle' : 'offline', label: r.name, onClick: () => setSel(r.id) })
    const j = selected?.jobs?.[0]
    if (j?.dropoff) p.push({ id: 'sel-drop', ...j.dropoff, kind: 'dropoff', label: 'Drop-off' })
    if (j?.pickup && ['ACCEPTED', 'AT_PICKUP'].includes(j.status)) p.push({ id: 'sel-pick', ...j.pickup, kind: 'pickup', label: 'Pick-up' })
    return p
  }, [data, riders, selected])

  const route = useMemo<[number, number][] | null>(() => {
    const j = selected?.jobs?.[0]
    if (!selected?.location || !j) return null
    const to = ['ACCEPTED', 'AT_PICKUP'].includes(j.status) ? j.pickup : j.dropoff
    return to ? [[selected.location.lat, selected.location.lng], [to.lat, to.lng]] : null
  }, [selected])

  const waiting = queue?.counts.waiting ?? 0

  return (
    <div className="p-4 lg:p-8">
      <div className="mb-6 flex flex-wrap items-start gap-3">
        <div className="flex-1"><h1 className="text-2xl font-extrabold">Riders · live map</h1><p className="text-sm text-[#5B6675]">Locations update every few seconds while riders have the app open · Lagos</p></div>
        <div className="relative w-full max-w-[220px]"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A94A6]" /><input className={`${AINPUT} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a rider or order" aria-label="Find a rider or order" /></div>
        <Link href="/admin/dispatch" className={ABTN}>Dispatch queue{waiting ? ` · ${waiting}` : ''}</Link>
      </div>
      {error ? <Notice kind="error">{apiErrorMessage(error)}</Notice> : null}
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Online" value={data?.counts.online ?? '–'} />
        <Stat label="On a job" value={data?.counts.on_job ?? '–'} />
        <Stat label="Available" value={data?.counts.idle ?? '–'} tone="green" />
        <Stat label="Requests waiting" value={waiting} tone={waiting ? 'red' : undefined} />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className={`${ACARD} relative h-[560px] overflow-hidden`}>
          <div className="absolute left-3 top-3 z-[500] flex gap-2 text-xs font-semibold">
            {(['free', 'job', 'off'] as const).map((k) => <span key={k} className="flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 shadow"><span className={`h-2.5 w-2.5 rounded-full ${DOT[k]}`} />{k === 'free' ? 'Available' : k === 'job' ? 'On a job' : 'No signal'}</span>)}
          </div>
          {points.length ? <PointsMapLazy points={points} route={route} follow={sel || undefined} /> : <p className="flex h-full items-center justify-center text-sm text-[#5B6675]">No riders online right now.</p>}
          {selected && (
            <div className="absolute bottom-3 right-3 z-[500] w-[300px] rounded-2xl border border-[#E6E8EE] bg-white p-4 text-sm shadow-lg">
              <div className="flex items-center justify-between"><Link href={`/admin/riders/${selected.id}`} className="font-bold hover:text-[#3D47F2]">{selected.name}</Link><button type="button" className="text-xs text-[#5B6675]" onClick={() => setSel(null)}>Close</button></div>
              <p className="text-xs text-[#5B6675]">{VEHICLE[selected.vehicle_type]}{selected.plate_number ? ` · ${selected.plate_number}` : ''}</p>
              <dl className="mt-2 grid grid-cols-[70px_1fr] gap-y-1 text-xs">
                <dt className="text-[#5B6675]">Job</dt><dd>{selected.jobs?.length ? selected.jobs.map((j) => <Link key={j.id} href={`/admin/dispatch/${j.id}`} className="block font-semibold text-[#3D47F2]">{j.tracking_id || j.id.slice(0, 8)} · {JOB_LABEL[j.status].toLowerCase()}</Link>) : 'None'}</dd>
                <dt className="text-[#5B6675]">Speed</dt><dd>{selected.location?.speed != null ? `${selected.location.speed} km/h` : '–'}</dd>
                <dt className="text-[#5B6675]">Updated</dt><dd>{ago(selected.location?.at)}</dd>
              </dl>
              {selected.phone_number && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <a href={`sms:${selected.phone_number}`} className={`${ABTN_OUTLINE} h-9`}><MessageSquare size={14} /> Message</a>
                  <a href={`tel:${selected.phone_number}`} className={`${ABTN} h-9`}><Phone size={14} /> Call</a>
                </div>
              )}
            </div>
          )}
        </div>
        <div className={`${ACARD} p-4`}>
          <h2 className="mb-2 font-bold">Riders online</h2>
          <ul className="divide-y divide-[#F3F4F7]">
            {riders.map((r) => {
              const [k, label] = state(r)
              const j = r.jobs?.[0]
              return (
                <li key={r.id}>
                  <button type="button" onClick={() => setSel(r.id)} className={`flex w-full items-start gap-2.5 py-3 text-left ${sel === r.id ? 'bg-[#F3F5FF]' : ''}`}>
                    <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${DOT[k]}`} />
                    <span className="min-w-0 flex-1"><b className="block truncate text-sm">{r.name}</b><span className="block truncate text-xs text-[#5B6675]">{j ? `${j.tracking_id || j.id.slice(0, 8)} · ${JOB_LABEL[j.status].toLowerCase()}` : r.zone || '—'}</span></span>
                    <span className="shrink-0 text-right text-xs"><b className="block">{j ? (j.kind === 'TO_HUB' ? 'To hub' : JOB_LABEL[j.status]) : label}</b><span className="text-[#5B6675]">{ago(r.location?.at)}</span></span>
                  </button>
                </li>
              )
            })}
          </ul>
          {!riders.length && <p className="py-6 text-center text-sm text-[#5B6675]">Nobody online.</p>}
        </div>
      </div>
    </div>
  )
}
