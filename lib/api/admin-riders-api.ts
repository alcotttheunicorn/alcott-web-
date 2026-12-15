import apiClient from '@/lib/api-client'

export type JobStatus = 'WAITING' | 'OFFERED' | 'ACCEPTED' | 'AT_PICKUP' | 'PICKED_UP' | 'AT_DROPOFF' | 'DELIVERED' | 'AT_HUB' | 'HANDED_OVER' | 'RETURNING' | 'RETURNED' | 'CANCELLED'
export type LatLng = { lat: number; lng: number }

export interface AdminRider {
  id: string
  name: string
  first_name: string | null
  last_name: string | null
  email: string
  phone_number: string | null
  photo: string | null
  status: 'INVITED' | 'PENDING' | 'REJECTED' | 'ACTIVE' | 'SUSPENDED'
  applied_at?: string | null
  reviewed_at?: string | null
  review_note?: string | null
  vehicle_type: 'MOTORBIKE' | 'CAR' | 'VAN' | 'BICYCLE'
  plate_number: string | null
  zone: string | null
  online: boolean
  online_since: string | null
  location: (LatLng & { speed: number | null; at: string }) | null
  created_at: string
  active_jobs?: number
  completed_jobs?: number
  total_earned?: number
  week_earned?: number
  acceptance_rate?: number | null
  rating?: number | null
  ratings?: number
  distance_km?: number | null
  bank_name?: string | null
  account_number?: string | null
  account_name?: string | null
  jobs?: { id: string; status: JobStatus; kind: 'LOCAL' | 'TO_HUB'; tracking_id: string | null; pickup: LatLng | null; dropoff: LatLng | null }[]
}

export interface QueueJob {
  id: string
  kind: 'LOCAL' | 'TO_HUB'
  status: JobStatus
  urgent: boolean
  fare: number
  rider_pay: number
  pickup_address: string
  pickup: LatLng | null
  dropoff_address: string
  dropoff: LatLng | null
  note: string | null
  problem: string | null
  created_at: string
  accepted_at: string | null
  picked_up_at: string | null
  completed_at: string | null
  waiting_minutes: number | null
  shipment: { id: string; tracking_id: string | null; sender_name: string; sender_phone_number: string; sender_city: string; receiver_name: string; receiver_phone_number: string; receiver_city: string; package_weight: number; package_category: string; pickup_window: string | null; pickup_date: string | null } | null
  rider: { id: string; name: string; phone_number: string | null; location: (LatLng & { at: string }) | null } | null
  offer: { rider_id: string; expires_at: string } | null
  offers_tried: number
  closest_riders?: { rider_id: string; name: string; phone: string | null; vehicle_type: string; zone: string | null; active_jobs: number; distance_km: number | null }[]
}

export interface DispatchSettings {
  offer_seconds: number
  offer_radius_km: number
  max_active_jobs: number
  local_rider_share: number
  hub_dropoff_pay: number
  urgent_bonus: number
  hub_name: string
  hub_address: string
  hub_lat: number | null
  hub_lng: number | null
}

export interface JobDetail extends QueueJob {
  pickup_code: string
  delivery_code: string
  pickup_photo_url: string | null
  proof_photo_url: string | null
  signature_url: string | null
  received_by: string | null
  code_matched: boolean | null
  actual_weight: number | null
  arrived_pickup_at: string | null
  arrived_dropoff_at: string | null
  delivered_at: string | null
  rating: { stars: number; tags: string[]; comment: string | null } | null
  offers: { rider: string; status: string; distance_km: number | null; created_at: string; decline_reason: string | null }[]
}

export interface RiderPayout { id: string; rider_id: string; rider_name: string; rider: { phone_number: string | null }; amount: number; fee: number; to_send: number; status: 'REQUESTED' | 'PAID' | 'REJECTED'; bank_name: string; account_number: string; account_name: string; reference: string | null; note: string | null; created_at: string; decided_at: string | null }

const d = <T,>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data)

export const adminRidersApi = {
  list: (params: { q?: string; status?: string } = {}) => d<{ riders: AdminRider[]; counts: { total: number; online: number; on_job: number; invited: number; suspended: number; applications: number } }>(apiClient.get('/admin/riders', { params })),
  invite: (body: Record<string, string>) => d<{ rider: AdminRider; emailed: boolean; invite_link?: string }>(apiClient.post('/admin/riders', body)),
  resendInvite: (id: string) => d<{ emailed: boolean; invite_link?: string }>(apiClient.post(`/admin/riders/${id}/invite`)),
  get: (id: string) => d<{ rider: AdminRider; balance: { total_earned: number; withdrawn: number; available: number }; jobs: { id: string; kind: string; status: JobStatus; rider_pay: number; fare: number; pickup_address: string; dropoff_address: string; created_at: string; completed_at: string | null; tracking_id: string | null; route: string }[]; documents: { id: string; type: string; url: string; status: 'PENDING' | 'VERIFIED' | 'REJECTED'; expires_at: string | null; note: string | null; created_at: string }[]; payouts: RiderPayout[]; trail: { lat: number; lng: number; created_at: string }[]; ratings: { id: string; stars: number; tags: string[]; comment: string | null; created_at: string; job_id: string; tracking_id: string | null }[] }>(apiClient.get(`/admin/riders/${id}`)),
  update: (id: string, body: Record<string, unknown>) => d<AdminRider>(apiClient.patch(`/admin/riders/${id}`, body)),
  reviewDocument: (id: string, docId: string, status: string, note?: string) => apiClient.patch(`/admin/riders/${id}/documents/${docId}`, { status, note }),
  live: () => d<{ riders: AdminRider[]; hub: { name: string; address: string; lat: number | null; lng: number | null }; counts: { online: number; on_job: number; idle: number; offline: number } }>(apiClient.get('/admin/riders/live')),
  queue: () => d<{ jobs: QueueJob[]; done_today: QueueJob[]; paid_without_job: { id: string; tracking_id: string | null; sender_city: string; receiver_city: string; created_at: string }[]; counts: Record<'waiting' | 'to_pickup' | 'on_the_way' | 'at_hub' | 'done_today' | 'overdue', number>; settings: DispatchSettings }>(apiClient.get('/admin/dispatch/queue')),
  job: (id: string) => d<{ job: JobDetail; riders: AdminRider[]; settings: DispatchSettings }>(apiClient.get(`/admin/dispatch/jobs/${id}`)),
  assign: (id: string, rider_id: string, note?: string) => apiClient.post(`/admin/dispatch/jobs/${id}/assign`, { rider_id, note }),
  offer: (id: string, body: { reset?: boolean; urgent?: boolean } = {}) => d<{ offered: boolean }>(apiClient.post(`/admin/dispatch/jobs/${id}/offer`, body)),
  handover: (id: string) => apiClient.post(`/admin/dispatch/jobs/${id}/handover`),
  createJob: (shipmentId: string, urgent = false) => apiClient.post(`/admin/dispatch/shipments/${shipmentId}/job`, { urgent }),
  settings: () => d<DispatchSettings>(apiClient.get('/admin/dispatch/settings')),
  saveSettings: (body: Partial<DispatchSettings>) => d<DispatchSettings>(apiClient.patch('/admin/dispatch/settings', body)),
  payouts: (status?: string) => d<{ payouts: RiderPayout[]; requested_total: number; requested_count: number }>(apiClient.get('/admin/rider-payouts', { params: { status } })),
  decidePayout: (id: string, body: { status: 'PAID' | 'REJECTED'; reference?: string; note?: string }) => apiClient.patch(`/admin/rider-payouts/${id}`, body),
}

export const JOB_LABEL: Record<JobStatus, string> = {
  WAITING: 'No rider yet', OFFERED: 'Offered', ACCEPTED: 'To pick-up', AT_PICKUP: 'At pick-up', PICKED_UP: 'On the way', AT_DROPOFF: 'At drop-off',
  DELIVERED: 'Delivered', AT_HUB: 'At hub (confirm)', HANDED_OVER: 'Received at hub', RETURNING: 'Returning', RETURNED: 'Returned', CANCELLED: 'Cancelled',
}
export const VEHICLE: Record<string, string> = { MOTORBIKE: 'Motorbike', CAR: 'Car', VAN: 'Van', BICYCLE: 'Bicycle' }
