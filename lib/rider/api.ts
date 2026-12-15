import axios from 'axios'

/**
 * The rider app keeps its own session (separate from a customer sign-in on the same phone).
 */
const TOKEN_KEY = 'alcottRiderToken'

export const riderToken = {
  get: () => (typeof window === 'undefined' ? '' : window.localStorage.getItem(TOKEN_KEY) || ''),
  set: (t: string) => window.localStorage.setItem(TOKEN_KEY, t),
  clear: () => {
    window.localStorage.removeItem(TOKEN_KEY)
    window.localStorage.removeItem('alcottRiderMe') // cached profile belongs to this session
  },
}

export const riderClient = axios.create({
  baseURL: process.env.NODE_ENV === 'development' ? '/api-proxy' : process.env.NEXT_PUBLIC_API_BASE_URL,
  timeout: 30000,
})

riderClient.interceptors.request.use((config) => {
  const t = riderToken.get()
  if (t) {
    config.headers = config.headers ?? {}
    config.headers.Authorization = `Bearer ${t}`
  }
  return config
})

riderClient.interceptors.response.use(
  (r) => r,
  (err) => {
    const status = err.response?.status
    const url: string = err.config?.url || ''
    if ((status === 401 || status === 403) && !url.startsWith('/rider/auth') && typeof window !== 'undefined') {
      riderToken.clear()
      if (!window.location.pathname.startsWith('/rider/sign-in')) window.location.href = '/rider/sign-in'
    }
    return Promise.reject(err)
  }
)

export const riderError = (e: unknown, fallback = 'Something went wrong. Try again.') => {
  const err = e as { response?: { data?: { message?: string } }; message?: string; code?: string }
  if (!err?.response && (err?.code === 'ERR_NETWORK' || err?.message === 'Network Error')) return 'No network. Check your data and try again.'
  return err?.response?.data?.message || fallback
}

// ---------- Types ----------

export type JobStatus = 'WAITING' | 'OFFERED' | 'ACCEPTED' | 'AT_PICKUP' | 'PICKED_UP' | 'AT_DROPOFF' | 'DELIVERED' | 'AT_HUB' | 'HANDED_OVER' | 'RETURNING' | 'RETURNED' | 'CANCELLED'

export interface Rider {
  id: string
  first_name: string | null
  last_name: string | null
  email: string
  phone_number: string | null
  profile_pic_link: string | null
  status: 'INVITED' | 'PENDING' | 'REJECTED' | 'ACTIVE' | 'SUSPENDED'
  vehicle_type: 'MOTORBIKE' | 'CAR' | 'VAN' | 'BICYCLE'
  plate_number: string | null
  zone: string | null
  applied_at: string | null
  reviewed_at: string | null
  review_note: string | null
  is_online: boolean
  online_since: string | null
  bank_name: string | null
  account_number: string | null
  account_name: string | null
}

export interface RiderJob {
  id: string
  kind: 'LOCAL' | 'TO_HUB'
  status: JobStatus
  urgent: boolean
  fare: number
  rider_pay: number
  commission: number
  pickup_address: string
  pickup_lat: number | null
  pickup_lng: number | null
  dropoff_address: string
  dropoff_lat: number | null
  dropoff_lng: number | null
  note: string | null
  problem: string | null
  accepted_at: string | null
  arrived_pickup_at: string | null
  picked_up_at: string | null
  arrived_dropoff_at: string | null
  delivered_at: string | null
  completed_at: string | null
  pickup_photo_url: string | null
  proof_photo_url: string | null
  received_by: string | null
  actual_weight: number | null
  created_at: string
  rating: { stars: number; tags: string[]; comment: string | null } | null
  shipment: {
    id: string
    tracking_id: string | null
    sender_name: string
    sender_phone_number: string
    sender_city: string
    receiver_name: string | null
    receiver_phone_number: string | null
    receiver_city: string
    package_category: string
    package_description: string | null
    package_weight: number
    pickup_instructions: string | null
    pickup_window: string | null
    pickup_date: string | null
  } | null
}

export interface Feed {
  is_online: boolean
  online_since: string | null
  offer: { id: string; expires_at: string; seconds: number; distance_km: number | null; job: RiderJob } | null
  active: RiderJob[]
  waiting_jobs: number
  server_time: string
}

export interface ApplicationItem { key: string; label: string; required: boolean; done: boolean; status: 'MISSING' | 'DONE' | 'PENDING' | 'VERIFIED' | 'REJECTED'; note?: string | null }

export interface Me {
  rider: Rider
  application: { items: ApplicationItem[]; ready: boolean } | null
  balance: { total_earned: number; withdrawn: number; available: number }
  stats: { acceptance_rate: number | null; completed_jobs: number; today_earned: number; today_jobs: number; rating: number | null; ratings: number }
  settings: { offer_seconds: number; max_active_jobs: number; hub_name: string; hub_address: string; hub_lat: number | null; hub_lng: number | null; local_rider_share: number; hub_dropoff_pay: number; urgent_bonus: number }
  support_phone: string
}

export interface Payout { id: string; amount: number; fee: number; status: 'REQUESTED' | 'PAID' | 'REJECTED'; bank_name: string; account_number: string; account_name: string; reference: string | null; note: string | null; created_at: string; decided_at: string | null }

export interface Earnings {
  balance: Me['balance']
  this_week: number
  days: { date: string; amount: number; jobs: number }[]
  weeks: { start: string; amount: number }[]
  recent: { id: string; amount: number; description: string; created_at: string; job_id: string | null }[]
  payouts: Payout[]
  next_withdrawal_fee: number
  min_withdrawal: number
}

export interface RiderDoc { id: string; type: string; url: string; status: 'PENDING' | 'VERIFIED' | 'REJECTED'; expires_at: string | null; note: string | null; created_at: string }

// ---------- Calls ----------

const d = <T,>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data)

export const riderApi = {
  login: (login: string, password: string) => d<{ token: string; rider: Rider }>(riderClient.post('/rider/auth/login', { login, password })),
  apply: (body: { first_name: string; last_name: string; email: string; phone_number: string; password: string; vehicle_type: string; plate_number?: string; zone?: string }) => d<{ token: string; rider: Rider }>(riderClient.post('/rider/auth/apply', body)),
  uploadPhoto: (file: Blob) => {
    const form = new FormData()
    form.append('file', file, 'photo.jpg')
    return d<{ profile_pic_link: string }>(riderClient.post('/rider/photo', form, { timeout: 60000 }))
  },
  submitApplication: () => d<Rider>(riderClient.post('/rider/application/submit')),
  checkInvite: (token: string) => d<{ first_name: string; email: string }>(riderClient.get('/rider/auth/invite', { params: { token } })),
  acceptInvite: (token: string, password: string) => d<{ token: string; rider: Rider }>(riderClient.post('/rider/auth/accept-invite', { token, password })),
  me: () => d<Me>(riderClient.get('/rider/me')),
  updateMe: (body: Partial<Pick<Rider, 'bank_name' | 'account_number' | 'account_name' | 'zone'>>) => d<Rider>(riderClient.patch('/rider/me', body)),
  setOnline: (online: boolean, pos?: { lat: number; lng: number; speed?: number | null }) => d<Rider>(riderClient.post('/rider/online', { online, ...(pos || {}) })),
  ping: (pos: { lat: number; lng: number; speed?: number | null; heading?: number | null; accuracy?: number | null }) => riderClient.post('/rider/location', pos),
  feed: () => d<Feed>(riderClient.get('/rider/feed')),
  accept: (offerId: string) => d<{ job_id: string }>(riderClient.post(`/rider/offers/${offerId}/accept`)),
  decline: (offerId: string, reason: string) => riderClient.post(`/rider/offers/${offerId}/decline`, { reason }),
  jobs: (status?: 'done', page = 1) => d<{ jobs: RiderJob[]; total: number; page: number }>(riderClient.get('/rider/jobs', { params: { status, page } })),
  job: (id: string) => d<RiderJob>(riderClient.get(`/rider/jobs/${id}`)),
  step: (id: string, action: string, fields: Record<string, string | Blob | null | undefined> = {}) => {
    const form = new FormData()
    for (const [k, v] of Object.entries(fields)) if (v != null && v !== '') form.append(k, v)
    return d<RiderJob>(riderClient.post(`/rider/jobs/${id}/steps/${action}`, form, { timeout: 60000 }))
  },
  problem: (id: string, problem: string) => riderClient.post(`/rider/jobs/${id}/problem`, { problem }),
  earnings: () => d<Earnings>(riderClient.get('/rider/earnings')),
  withdraw: (amount: number) => d<Payout>(riderClient.post('/rider/payouts', { amount })),
  documents: () => d<RiderDoc[]>(riderClient.get('/rider/documents')),
  uploadDocument: (type: string, file: Blob) => {
    const form = new FormData()
    form.append('type', type)
    form.append('file', file, 'document.jpg')
    return d<RiderDoc>(riderClient.post('/rider/documents', form, { timeout: 60000 }))
  },
  pushConfig: () => d<{ web_push_available: boolean; vapid_public_key: string | null; push_enabled: boolean }>(riderClient.get('/notifications/preferences')),
  registerPush: (subscription: PushSubscriptionJSON) => riderClient.post('/notifications/devices', { kind: 'WEB', subscription }),
  notifications: () => d<{ id: string; title: string; body: string; link: string | null; created_at: string; read_at: string | null }[]>(riderClient.get('/rider/notifications')),
}

export const naira = (n?: number | null) => `₦${Math.round(n || 0).toLocaleString('en-NG')}`
export const VEHICLE: Record<Rider['vehicle_type'], string> = { MOTORBIKE: 'Motorbike', CAR: 'Car', VAN: 'Van', BICYCLE: 'Bicycle' }
export const ref = (j: RiderJob) => j.shipment?.tracking_id || j.id.slice(0, 8).toUpperCase()
export const navUrl = (address: string, lat?: number | null, lng?: number | null) =>
  `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${lat != null && lng != null ? `${lat},${lng}` : encodeURIComponent(address)}`
