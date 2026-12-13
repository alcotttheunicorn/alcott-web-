import apiClient from '@/lib/api-client'

// ---------- Customer messages ----------

export type BroadcastAudience = 'ALL_CUSTOMERS' | 'MARKETING' | 'RECENT_SHIPPERS' | 'EMAIL_LIST'
export type BroadcastStatus = 'DRAFT' | 'SENDING' | 'SENT' | 'FAILED'

export interface Broadcast {
  id: string
  subject: string
  body: string
  link_url?: string | null
  link_label?: string | null
  audience: BroadcastAudience
  send_email: boolean
  send_push: boolean
  status: BroadcastStatus
  recipients: number
  sent: number
  failed: number
  sent_at?: string | null
  created_at: string
}

export interface BroadcastInput {
  subject: string
  body: string
  audience: BroadcastAudience
  email_list?: string
  link_url?: string
  link_label?: string
  send_email: boolean
  send_push: boolean
}

export async function listBroadcasts() {
  const { data } = await apiClient.get('/admin/broadcasts')
  return data.data as Broadcast[]
}
export async function previewBroadcast(input: Pick<BroadcastInput, 'audience' | 'email_list'>) {
  const { data } = await apiClient.post('/admin/broadcasts/preview', input)
  return data.data as { recipients: number; capped: boolean }
}
export async function sendTestBroadcast(input: BroadcastInput) {
  const { data } = await apiClient.post('/admin/broadcasts/test', input)
  return data.message as string
}
export async function createBroadcast(input: BroadcastInput & { send_now: boolean }) {
  const { data } = await apiClient.post('/admin/broadcasts', input)
  return data.data as Broadcast
}

// ---------- Promo codes ----------

export interface PromoCode {
  id: string
  code: string
  description?: string | null
  type: 'PERCENT' | 'FIXED'
  value: number
  max_discount?: number | null
  min_order?: number | null
  starts_at?: string | null
  ends_at?: string | null
  max_uses?: number | null
  per_user_limit: number
  first_order_only: boolean
  is_active: boolean
  uses: number
  total_discount: number
  revenue: number
  created_at: string
}

export async function listPromoCodes() {
  const { data } = await apiClient.get('/admin/promo-codes')
  return data.data as PromoCode[]
}
export async function savePromoCode(id: string | null, payload: Record<string, unknown>) {
  const { data } = id ? await apiClient.patch(`/admin/promo-codes/${id}`, payload) : await apiClient.post('/admin/promo-codes', payload)
  return data.data as PromoCode
}

// ---------- Reports ----------

export interface ReportRow { key: string; count: number; revenue: number }
export interface AdminReport {
  range: { from: string; to: string; group_by: 'day' | 'week' | 'month' }
  totals: {
    shipments: number
    revenue: number
    average_order: number
    discounts: number
    insurance_fees: number
    gross_margin: number | null
    margin_coverage: number
    customers: number
    new_customers: number
    returning_customers: number
  }
  series: { period: string; count: number; revenue: number }[]
  top_routes: ReportRow[]
  categories: ReportRow[]
  payment_methods: ReportRow[]
  funnel: { paid: number; unpaid_drafts: number; cancelled: number; signups: number }
  freight: { requests: number; won: number; conversion: number; by_status: { status: string; count: number }[] }
  claims: { count: number; rate: number; by_status: { status: string; count: number; approved: number }[] }
  wallet_funding: { count: number; amount: number }
  truncated: boolean
}

export async function getReport(params: { from: string; to: string; group_by?: string }) {
  const { data } = await apiClient.get('/admin/reports', { params })
  return data.data as AdminReport
}

/** Downloads a CSV through the signed-in API client and saves it in the browser. */
export async function downloadReportCsv(type: 'shipments' | 'transactions' | 'freight', from: string, to: string) {
  const response = await apiClient.get('/admin/reports/export', { params: { type, from, to }, responseType: 'blob' })
  const url = URL.createObjectURL(response.data as Blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `alcott-${type}-${from}-to-${to}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
