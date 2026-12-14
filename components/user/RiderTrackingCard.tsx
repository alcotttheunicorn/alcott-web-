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
      <p className="text-[11px] text-gray-500">Your shipment is paid. Never pay the rider.</p>
    </div>
  )
}
