import apiClient from '@/lib/api-client'
import type { FreightQuote } from './dashboard-api'
import type { AgentRate } from './admin-ops-api'

export type RfqStage = 'NEW' | 'GETTING_RATES' | 'QUOTED' | 'WON' | 'LOST' | 'EXPIRED'

export interface RfqRow {
  id: string
  reference: string
  job_ref: string | null
  customer: string
  customer_email: string | null
  route: string
  origin_address: string
  destination_address: string
  mode: 'AIR' | 'SEA'
  cargo: string
  chargeable_weight_kg: number | null
  status: FreightQuote['status']
  stage: RfqStage
  stage_note: string
  late: boolean
  follow_up: boolean
  owner_id: string | null
  owner_name: string | null
  source: string
  order_id: string | null
  order_awb: string | null
  created_at: string
}

export interface RfqStats {
  open: number
  waiting_on_agents: number
  not_answered_24h: number
  not_answered_examples: string[]
  quoted_this_month: number
  quoted_value_ngn: number
  win_rate: number | null
  won_90d: number
  quoted_90d: number
  avg_minutes_to_quote: number | null
  stages: Record<RfqStage, number>
}

export interface RfqDetail extends FreightQuote {
  job_ref: string | null
  source: string
  owner_id: string | null
  owner_name: string | null
  incoterm: string | null
  ready_date: string | null
  dangerous_goods: boolean
  insurance_requested: boolean
  lost_reason: string | null
  won_at: string | null
  order_id: string | null
  customer_company: string | null
  stage: RfqStage
  customer: string
  customer_contact: { name: string | null; email: string | null; phone: string | null; company: string | null; has_account: boolean }
  agents: { agent: { id: string; company: string; country: string; city?: string | null; email?: string }; sent_at: string | null; replied_at: string | null; rates: AgentRate[] }[]
  threads: { id: string; subject: string; snippet: string | null; last_message_at: string; message_count: number; is_unread: boolean; agent: { id: string; company: string } | null }[]
  timeline: { at: string; kind: string; text: string; detail: string }[]
  order: { id: string; tracking_id: string | null; status: string } | null
}

const d = <T>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data)

export const rfqApi = {
  stats: () => d<RfqStats>(apiClient.get('/admin/rfqs/stats')),
  list: (params: { stage?: string; mode?: string; q?: string; mine?: string; page?: number }) => d<{ rows: RfqRow[]; page: number; pages: number; total: number }>(apiClient.get('/admin/rfqs', { params })),
  get: (id: string) => d<RfqDetail>(apiClient.get(`/admin/rfqs/${id}`)),
  create: (p: Record<string, unknown>) => d<FreightQuote & { job_ref: string }>(apiClient.post('/admin/rfqs', p)),
  update: (id: string, p: Record<string, unknown>) => d<FreightQuote>(apiClient.patch(`/admin/rfqs/${id}`, p)),
  toOrder: (id: string, p: Record<string, unknown> = {}) => d<{ order: { id: string; tracking_id: string } }>(apiClient.post(`/admin/rfqs/${id}/order`, p)),
  staff: () => d<{ id: string; name: string }[]>(apiClient.get('/admin/rfqs/staff')),
}

export const STAGE: Record<RfqStage, [string, 'b' | 'g' | 'o' | 'r' | 'n']> = {
  NEW: ['New', 'r'],
  GETTING_RATES: ['Getting rates', 'o'],
  QUOTED: ['Quoted', 'b'],
  WON: ['Won', 'g'],
  LOST: ['Lost', 'n'],
  EXPIRED: ['Expired', 'n'],
}

export const initials = (name?: string | null) =>
  (name || '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '—'

export const rfqRef = (q: { job_ref?: string | null; reference: string }) => q.job_ref || q.reference

/** "Shenzhen, CN" from "Bao'an, Shenzhen, CN": the last two parts of an address. */
export const place = (a: string) => a.split(',').map((s) => s.trim()).filter(Boolean).slice(-2).join(', ')
