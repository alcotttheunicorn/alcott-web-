'use client'

import { useEffect, useMemo, useState } from 'react'
import { Bike, Phone } from 'lucide-react'
import apiClient from '@/lib/api-client'
import PointsMapLazy, { type MapPoint } from '@/components/maps/PointsMapLazy'

interface Dispatch {
  kind: 'LOCAL' | 'TO_HUB'
  status: string
  status_label: string
  pickup_code: string | null
  delivery_code: string | null
  pickup: { address: string; lat: number | null; lng: number | null }
  dropoff: { address: string; lat: number | null; lng: number | null }
  picked_up_at: string | null
  delivered_at: string | null
  received_by: string | null
  proof_photo_url: string | null
  rider_name: string | null
  can_rate: boolean
  rating: { stars: number; tags: string[]; comment: string | null } | null
  rating_tags: string[]
  rider: { first_name: string | null; phone_number: string | null; photo: string | null; vehicle_type: string | null; plate_number: string | null; location: { lat: number; lng: number; at: string } | null } | null
}

const LIVE = ['ACCEPTED', 'AT_PICKUP', 'PICKED_UP', 'AT_DROPOFF', 'RETURNING']

/** Order page: who's collecting the parcel, the codes to give them, and where they are. */
export function RiderTrackingCard({ shipmentId }: { shipmentId: string }) {
  const [d, setD] = useState<Dispatch | null>(null)

  useEffect(() => {
    let stop = false
    const load = () => apiClient.get(`/dispatch/shipments/${shipmentId}`).then((r) => { if (!stop) setD(r.data.data) }).catch(() => undefined)
    load()
    const t = window.setInterval(() => document.visibilityState === 'visible' && load(), 15000)
    return () => { stop = true; window.clearInterval(t) }
  }, [shipmentId])

  const points = useMemo<MapPoint[]>(() => {
    if (!d) return []
    const p: MapPoint[] = []
    if (d.rider?.location) p.push({ id: 'rider', lat: d.rider.location.lat, lng: d.rider.location.lng, kind: 'rider', label: d.rider.first_name || 'Rider' })
    const before = !d.picked_up_at
    const target = before ? d.pickup : d.kind === 'LOCAL' ? d.dropoff : null
    if (target?.lat != null && target.lng != null) p.push({ id: 'target', lat: target.lat, lng: target.lng, kind: before ? 'pickup' : 'dropoff', label: before ? 'Pick-up' : 'Drop-off' })
    return p
  }, [d])

  if (!d || d.status === 'CANCELLED') return null
  const live = LIVE.includes(d.status) && d.rider

  return (
    <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EEF0FF] text-[#4043FF]"><Bike className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold text-gray-900">{d.status_label}</h2>
          <p className="text-xs text-gray-500">{d.kind === 'LOCAL' ? 'An Alcott rider collects and delivers within Lagos.' : 'An Alcott rider collects it and brings it to our hub.'}</p>
        </div>
      </div>
      {(d.pickup_code || d.delivery_code) && (
        <div className="grid grid-cols-2 gap-2">
          {d.pickup_code && <div className="rounded-lg bg-[#F6F7FB] p-3"><p className="text-xs text-gray-500">Pick-up code</p><p className="text-xl font-bold tracking-[4px] text-gray-900">{d.pickup_code}</p><p className="text-[11px] text-gray-500">Give it to the rider at pick-up</p></div>}
          {d.delivery_code && <div className="rounded-lg bg-[#F6F7FB] p-3"><p className="text-xs text-gray-500">Delivery code</p><p className="text-xl font-bold tracking-[4px] text-gray-900">{d.delivery_code}</p><p className="text-[11px] text-gray-500">The receiver gives it at delivery</p></div>}
        </div>
      )}
      {d.rider && (
        <div className="flex items-center gap-3 rounded-lg border border-gray-100 p-3 text-sm">
          <div className="min-w-0 flex-1"><p className="font-semibold text-gray-900">{d.rider.first_name || 'Your rider'}</p><p className="text-xs text-gray-500">{d.rider.vehicle_type ? d.rider.vehicle_type.charAt(0) + d.rider.vehicle_type.slice(1).toLowerCase() : ''}{d.rider.plate_number ? ` · ${d.rider.plate_number}` : ''}</p></div>
          {d.rider.phone_number && <a href={`tel:${d.rider.phone_number}`} className="inline-flex items-center gap-1.5 rounded-full border border-[#4043FF] px-3 py-1.5 text-xs font-semibold text-[#4043FF]"><Phone className="h-3.5 w-3.5" /> Call</a>}
        </div>
      )}
      {live && points.length > 0 && <div className="h-56 overflow-hidden rounded-lg"><PointsMapLazy points={points} /></div>}
      {d.delivered_at && d.received_by && <p className="text-sm text-gray-600">Received by <b className="text-gray-900">{d.received_by}</b>.</p>}
      {(d.can_rate || d.rating) && <RateRider shipmentId={shipmentId} d={d} onSaved={(rating) => setD({ ...d, rating })} />}
      <p className="text-[11px] text-gray-500">Your shipment is paid. Never pay the rider.</p>
    </div>
  )
}

function RateRider({ shipmentId, d, onSaved }: { shipmentId: string; d: Dispatch; onSaved: (r: NonNullable<Dispatch['rating']>) => void }) {
  const [stars, setStars] = useState(d.rating?.stars || 0)
  const [tags, setTags] = useState<string[]>(d.rating?.tags || [])
  const [comment, setComment] = useState(d.rating?.comment || '')
  const [editing, setEditing] = useState(!d.rating)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const good = ['Polite', 'On time', 'Careful with the parcel']
  const shown = d.rating_tags.filter((t) => (stars >= 4 ? good.includes(t) : stars > 0 ? true : false))

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      const r = await apiClient.post(`/dispatch/shipments/${shipmentId}/rating`, { stars, tags: tags.filter((t) => shown.includes(t)), comment })
      onSaved(r.data.data)
      setEditing(false)
    } catch (e) {
      setError((e as { response?: { data?: { message?: string } } })?.response?.data?.message || "Couldn't save your rating. Try again.")
    } finally {
      setBusy(false)
    }
  }

  if (!editing && d.rating) {
    return (
      <div className="flex items-center justify-between rounded-lg bg-[#F6F7FB] p-3 text-sm">
        <span>You rated {d.rider_name || 'your rider'} <span className="text-[#F5A623]">{'★'.repeat(d.rating.stars)}</span><span className="text-gray-300">{'★'.repeat(5 - d.rating.stars)}</span></span>
        {d.can_rate && <button type="button" className="text-xs font-semibold text-[#4043FF]" onClick={() => setEditing(true)}>Change</button>}
      </div>
    )
  }
  return (
    <div className="rounded-lg border border-gray-100 p-3">
      <p className="text-sm font-semibold text-gray-900">How was {d.rider_name || 'your rider'}?</p>
      <div className="mt-1 flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} type="button" role="radio" aria-checked={stars === i} aria-label={`${i} star${i === 1 ? '' : 's'}`} onClick={() => setStars(i)} className={`text-3xl leading-none ${i <= stars ? 'text-[#F5A623]' : 'text-gray-300'}`}>★</button>
        ))}
      </div>
      {stars > 0 && (
        <>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {shown.map((t) => (
              <button key={t} type="button" onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])} className={`rounded-full px-3 py-1 text-xs font-semibold ${tags.includes(t) ? 'bg-[#4043FF] text-white' : 'bg-gray-100 text-gray-600'}`}>{t}</button>
            ))}
          </div>
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} maxLength={500} placeholder="Anything else? (optional)" className="mt-2 w-full rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-[#4043FF]" />
          {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
          <button type="button" disabled={busy} onClick={save} className="mt-2 w-full rounded-lg bg-[#4043FF] py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Saving…' : 'Send rating'}</button>
        </>
      )}
    </div>
  )
}
