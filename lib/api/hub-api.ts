import apiClient from '@/lib/api-client'

export type HubParcelStatus = 'RECEIVED' | 'WAITING_COMBINE' | 'READY_REPACK' | 'REPACKED' | 'HELD' | 'BOOKED' | 'AWAITING_TRUCK' | 'RELEASED'

export interface HubParcel {
  id: string
  ref: string
  shipment_id: string | null
  shop_order_id: string | null
  freight_quote_id: string | null
  customer_name: string
  description: string | null
  pieces: number
  weight_kg: number | null
  zone: string
  shelf: string
  status: HubParcelStatus
  hold_reason: string | null
  free_days: number
  received_at: string
  released_at: string | null
  repack_box: string | null
  weight_before_kg: number | null
  repack_photo_url: string | null
  notes: string | null
  days_in_hub: number
  free_days_left: number
  storage_fee_today: number
  storage_due: number
}

export interface HubZone { code: string; name: string; capacity: number; shelves_used: number; parcels: number }
export interface HubSummary {
  in_hub: number
  zones_used: number
  waiting_combine: number
  repack_queue: number
  storage_fees_today: number
  past_free_days: number
  held: number
  fee_per_day: number
  zones: HubZone[]
}

export type ManifestMode = 'AIR' | 'SEA' | 'ROAD'
export type ManifestStatus = 'OPEN' | 'CLOSED' | 'DEPARTED' | 'ARRIVED' | 'CLEARED'
export interface ManifestItem {
  id: string
  hawb: string
  shipment_id: string | null
  hub_parcel_id: string | null
  receiver: string
  destination: string | null
  pieces: number
  weight_kg: number
  contents: string | null
  dangerous: boolean
  scanned_at: string | null
}
export interface Manifest {
  id: string
  ref: string
  mode: ManifestMode
  origin: string
  destination: string
  carrier: string
  voyage: string | null
  master_doc: string | null
  equipment: string | null
  departs_at: string | null
  closes_at: string | null
  eta: string | null
  status: ManifestStatus
  notes: string | null
  hawb_count?: number
  weight_kg?: number
  scanned?: number
  items?: ManifestItem[]
  bookings?: CarrierBooking[]
  checklist?: { total: number; scanned: number; all_scanned: boolean; dangerous: number; gross_kg: number; chargeable_kg: number | null; pieces: number }
}

export type BookingStatus = 'REQUESTED' | 'CONFIRMED' | 'CANCELLED' | 'DONE'
export interface CarrierBooking {
  id: string
  ref: string
  carrier: string
  voyage: string | null
  route: string
  departs_at: string | null
  space: string
  status: BookingStatus
  manifest_id: string | null
  manifest?: { id: string; ref: string } | null
  freight_quote_id: string | null
  job_ref: string | null
  notes: string | null
}

export interface PromiseRow {
  id: string
  tracking_id: string
  route: string
  status: string
  estimated_delivery_date: string
  late_reason: string | null
  receiver_name: string | null
  package_category: string | null
  state: 'LATE' | 'AT_RISK'
  days_late: number
}
export interface PromisesData {
  on_time_pct: number | null
  delivered_30d: number
  late_now: number
  at_risk: number
  average_delay_days: number | null
  shipments: PromiseRow[]
  by_route: { route: string; kept: number; total: number; pct: number }[]
  reasons: { reason: string; count: number }[]
}

const d = <T>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data)

export const hubApi = {
  summary: () => d<HubSummary>(apiClient.get('/admin/hub/summary')),
  parcels: (params: { view?: string; zone?: string; q?: string }) => d<HubParcel[]>(apiClient.get('/admin/hub/parcels', { params })),
  receive: (p: Record<string, unknown>) => d<HubParcel>(apiClient.post('/admin/hub/parcels', p)),
  updateParcel: (id: string, p: Record<string, unknown>) => d<HubParcel>(apiClient.patch(`/admin/hub/parcels/${id}`, p)),
  updateZone: (code: string, p: Record<string, unknown>) => d<HubZone>(apiClient.patch(`/admin/hub/zones/${code}`, p)),

  manifests: (params: { mode?: string; status?: string }) => d<Manifest[]>(apiClient.get('/admin/manifests', { params })),
  manifest: (id: string) => d<Manifest>(apiClient.get(`/admin/manifests/${id}`)),
  createManifest: (p: Record<string, unknown>) => d<Manifest>(apiClient.post('/admin/manifests', p)),
  updateManifest: (id: string, p: Record<string, unknown>) => d<Manifest>(apiClient.patch(`/admin/manifests/${id}`, p)),
  addItem: (id: string, p: Record<string, unknown>) => d<ManifestItem>(apiClient.post(`/admin/manifests/${id}/items`, p)),
  scan: (id: string, code: string) => d<ManifestItem>(apiClient.post(`/admin/manifests/${id}/scan`, { code })),
  updateItem: (id: string, itemId: string, p: Record<string, unknown>) => d<ManifestItem>(apiClient.patch(`/admin/manifests/${id}/items/${itemId}`, p)),
  exportCsv: async (m: Manifest) => {
    const res = await apiClient.get(`/admin/manifests/${m.id}/export`, { responseType: 'blob' })
    const url = URL.createObjectURL(res.data as Blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${m.ref}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 10000)
  },

  bookings: (tab: string) => d<CarrierBooking[]>(apiClient.get('/admin/bookings', { params: { tab } })),
  createBooking: (p: Record<string, unknown>) => d<CarrierBooking>(apiClient.post('/admin/bookings', p)),
  updateBooking: (id: string, p: Record<string, unknown>) => d<CarrierBooking>(apiClient.patch(`/admin/bookings/${id}`, p)),

  promises: () => d<PromisesData>(apiClient.get('/admin/promises')),
  setLate: (id: string, p: Record<string, unknown>) => apiClient.patch(`/admin/promises/${id}`, p),
}

export const apiError = (e: unknown, fallback = 'Something went wrong. Please try again.') =>
  (e as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback

export const shortDateTime = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'

export const uploadParcelPhoto = (id: string, file: File) => {
  const form = new FormData()
  form.append('photo', file)
  return d<HubParcel>(apiClient.post(`/admin/hub/parcels/${id}/photo`, form))
}
