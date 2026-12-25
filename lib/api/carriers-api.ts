import apiClient from '@/lib/api-client'

// Carriers on a shipment (admin only). Customers see updates in Alcott wording.

export interface CarrierOption {
  code: string
  name: string
  kind: 'COURIER' | 'AIRLINE' | 'OTHER'
  awb: string | null
  automatic: boolean
}

export interface CarrierTemplate {
  key: string
  name: string
  problem: boolean
}

export interface CarrierOptions {
  carriers: CarrierOption[]
  templates: CarrierTemplate[]
  connections: Record<'DHL' | 'FEDEX' | 'UPS', boolean>
}

export type LegSyncStatus = 'MANUAL' | 'OK' | 'ERROR' | 'NOT_FOUND' | 'DELIVERED'

export interface CarrierLeg {
  id: string
  shipment_id: string
  position: number
  carrier: string
  carrier_name: string | null
  carrier_label: string
  tracking_number: string
  tracking_display: string
  note: string | null
  auto_sync: boolean
  automatic: boolean
  sync_status: LegSyncStatus
  carrier_status: string | null
  problem: string | null
  problem_at: string | null
  carrier_delivered_at: string | null
  last_synced_at: string | null
  last_event_at: string | null
  last_error: string | null
  site_url: string | null
  awb_check_ok: boolean | null
  created_at: string
}

export interface WatchRow extends CarrierLeg {
  reason: 'PROBLEM' | 'CARRIER_DELIVERED' | 'SYNC' | 'QUIET'
  quiet_hours: number
  shipment: { id: string; tracking_id: string | null; sender_city: string; receiver_city: string; receiver_name: string; status: string }
}

export interface LegInput {
  carrier?: string
  carrier_name?: string | null
  tracking_number?: string
  note?: string | null
  auto_sync?: boolean
  position?: number
  clear_problem?: boolean
}

export interface SyncResult { ok: boolean; added?: number; notFound?: boolean; manual?: boolean; error?: string }

const d = <T>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data)

export const carriersApi = {
  options: () => d<CarrierOptions>(apiClient.get('/admin/carriers')),
  detect: (number: string) => d<{ carrier: string | null; tracking_display: string; awb_check_ok: boolean | null }>(apiClient.get('/admin/carriers/detect', { params: { number } })),
  legs: (shipmentId: string) => d<CarrierLeg[]>(apiClient.get(`/admin/shipments/${shipmentId}/carriers`)),
  addLeg: (shipmentId: string, body: LegInput) =>
    apiClient.post(`/admin/shipments/${shipmentId}/carriers`, body).then((r) => r.data as { data: CarrierLeg; sync: SyncResult | null }),
  updateLeg: (shipmentId: string, legId: string, body: LegInput) => d<CarrierLeg>(apiClient.patch(`/admin/shipments/${shipmentId}/carriers/${legId}`, body)),
  deleteLeg: (shipmentId: string, legId: string) => apiClient.delete(`/admin/shipments/${shipmentId}/carriers/${legId}`),
  refreshLeg: (shipmentId: string, legId: string) =>
    apiClient.post(`/admin/shipments/${shipmentId}/carriers/${legId}/refresh`).then((r) => r.data as { data: CarrierLeg; sync: SyncResult }),
  quickEvent: (shipmentId: string, body: { template: string; location: string; timestamp?: string; leg_id?: string }) =>
    apiClient.post(`/admin/shipments/${shipmentId}/carrier-events`, body),
  watch: () => d<WatchRow[]>(apiClient.get('/admin/carrier-watch')),
}

export const apiMessage = (err: unknown, fallback = 'Something went wrong') => {
  const e = err as { response?: { data?: { message?: string } }; message?: string }
  return e?.response?.data?.message || e?.message || fallback
}
