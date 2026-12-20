import apiClient from '@/lib/api-client'
import type { AdminRole } from './types'

// ---------- Freight agents ----------

export type AgentNetwork = 'DIRECT' | 'FIATA' | 'WCA' | 'JCTRANS' | 'OTHER'

export interface FreightAgent {
  id: string
  company: string
  contact_name?: string | null
  email: string
  cc_emails?: string | null
  phone?: string | null
  country: string
  city?: string | null
  network: AgentNetwork
  services: string[]
  lanes?: string | null
  payment_terms?: string | null
  notes?: string | null
  rating?: number | null
  is_active: boolean
  rfqs_90d?: number
  reply_rate?: number | null
  avg_reply_hours?: number | null
  last_used?: string | null
  waiting_on?: string[]
  last_rate?: AgentRate | null
}

export interface AgentRate {
  id: string
  freight_quote_id: string
  agent_id: string
  agent?: { id: string; company: string; country: string; city?: string | null }
  currency: string
  routing?: string | null
  rate_per_kg?: number | null
  extras?: number | null
  total: number
  transit_time?: string | null
  valid_until?: string | null
  notes?: string | null
  created_at: string
}

export async function listAgents(params?: { country?: string; network?: string; search?: string; active?: string }) {
  const { data } = await apiClient.get('/admin/agents', { params })
  return data.data as { agents: FreightAgent[]; countries: { country: string; count: number }[] }
}
export async function saveAgent(id: string | null, payload: Partial<FreightAgent>) {
  const { data } = id ? await apiClient.patch(`/admin/agents/${id}`, payload) : await apiClient.post('/admin/agents', payload)
  return data.data as FreightAgent
}
export async function importAgents(agents: Partial<FreightAgent>[]) {
  const { data } = await apiClient.post('/admin/agents/import', { agents })
  return data.data as { created: number; skipped: number; errors: { row: number; message: string }[] }
}
export async function listQuoteRates(quoteId: string) {
  const { data } = await apiClient.get(`/admin/freight-quotes/${quoteId}/rates`)
  return data.data as { rates: AgentRate[]; requests: { id: string; agent_id: string; sent_at: string; agent: { id: string; company: string; country: string } }[] }
}
export async function addQuoteRate(quoteId: string, payload: Record<string, unknown>) {
  const { data } = await apiClient.post(`/admin/freight-quotes/${quoteId}/rates`, payload)
  return data.data as AgentRate
}
export async function deleteQuoteRate(quoteId: string, rateId: string) {
  await apiClient.delete(`/admin/freight-quotes/${quoteId}/rates/${rateId}`)
}
export async function requestAgentRates(quoteId: string, agentIds: string[], message?: string) {
  const { data } = await apiClient.post(`/admin/freight-quotes/${quoteId}/request-rates`, { agent_ids: agentIds, message })
  return data.data as { sent: string[]; failed: { company: string; message: string }[] }
}

// ---------- Claims ----------

export type ClaimType = 'DAMAGE' | 'LOSS' | 'MISSING_ITEMS' | 'DELAY' | 'OTHER'
export type ClaimStatus = 'NEW' | 'INVESTIGATING' | 'MORE_INFO' | 'APPROVED' | 'REJECTED' | 'PAID' | 'CLOSED'

export const CLAIM_TYPE_LABEL: Record<ClaimType, string> = {
  DAMAGE: 'Damaged item',
  LOSS: 'Lost package',
  MISSING_ITEMS: 'Missing items',
  DELAY: 'Late delivery',
  OTHER: 'Other problem',
}

export interface Claim {
  id: string
  reference: string
  type: ClaimType
  description: string
  amount_claimed: number
  photos?: { url: string }[] | null
  reported_late: boolean
  status: ClaimStatus
  approved_amount?: number | null
  decision_note?: string | null
  internal_notes?: string | null
  decided_at?: string | null
  paid_at?: string | null
  created_at: string
  shipment_id?: string | null
  freight_quote_id?: string | null
  user?: { id: string; email: string; first_name?: string | null; last_name?: string | null; phone_number?: string | null }
  shipment?: { id: string; tracking_id?: string | null; sender_city?: string; receiver_city?: string; insured?: boolean; insurance_fee?: number | null; shipment_value?: number | null; shipment_value_currency?: string | null } | null
  freight_quote?: { id: string; reference: string } | null
}

export interface ClaimsSummary {
  open: number
  open_insured: number
  paid_this_year: number
  paid_count_this_year: number
  avg_days_to_decide: number | null
  per_100_orders: number | null
}

export async function adminListClaims(params?: { status?: string; open?: boolean }) {
  const { data } = await apiClient.get('/admin/claims', { params: { ...params, limit: 50 } })
  return { data: (data.data ?? []) as Claim[], summary: data.summary as ClaimsSummary }
}
export async function adminUpdateClaim(id: string, payload: { status?: string; approved_amount?: number; decision_note?: string; internal_notes?: string }) {
  const { data } = await apiClient.patch(`/admin/claims/${id}`, payload)
  return data.data as Claim
}
export async function adminPayClaim(id: string, method: 'WALLET' | 'BANK') {
  const { data } = await apiClient.post(`/admin/claims/${id}/pay`, { method })
  return data.data as Claim
}

// Customer
export async function listMyClaims() {
  const { data } = await apiClient.get('/claims')
  return (data.data ?? []) as Claim[]
}
export async function getMyClaim(id: string) {
  const { data } = await apiClient.get(`/claims/${id}`)
  return data.data as Claim
}
export async function createClaim(form: FormData) {
  const { data } = await apiClient.post('/claims', form)
  return data.data as Claim
}
export async function addClaimInfo(id: string, form: FormData) {
  const { data } = await apiClient.post(`/claims/${id}/info`, form)
  return data.data as Claim
}

// ---------- Payments and finance ----------

export interface AdminTransaction {
  id: string
  amount: number
  type: string
  status: string
  payment_method: string
  reference?: string | null
  description?: string | null
  created_at: string
  user?: { id: string; email: string; first_name?: string | null; last_name?: string | null }
  shipment?: { id: string; tracking_id?: string | null } | null
  freight_quote?: { id: string; reference: string } | null
}

export interface PaymentsSummary {
  collected_this_month: number
  held_in_wallets: number
  wallets_with_balance: number
  adjustments_pending: number
  card_payments_unconfirmed: number
  approval_limit: number
}

export async function adminListPayments(params: { tab?: string; status?: string; search?: string; page?: number }) {
  const { data } = await apiClient.get('/admin/payments', { params })
  return { data: (data.data ?? []) as AdminTransaction[], summary: data.summary as PaymentsSummary, totalPages: data.totalPages as number, currentPage: data.currentPage as number }
}

export interface WalletAdjustment {
  id: string
  direction: 'CREDIT' | 'DEBIT'
  amount: number
  reason: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  requested_by: string
  requested_by_name?: string | null
  approved_by_name?: string | null
  created_at: string
  source?: 'MANUAL' | 'BANK_TRANSFER'
  bank_reference?: string | null
  bank_name?: string | null
  payer_name?: string | null
  paid_on?: string | null
  user?: { id: string; email: string; first_name?: string | null; last_name?: string | null }
}

export async function adminListAdjustments(status?: string) {
  const { data } = await apiClient.get('/admin/wallet-adjustments', { params: { status } })
  return { data: (data.data ?? []) as WalletAdjustment[], approval_limit: data.approval_limit as number }
}
export async function adminCreateAdjustment(payload: { user_id: string; direction?: 'CREDIT' | 'DEBIT'; amount: number; reason?: string; source?: 'MANUAL' | 'BANK_TRANSFER'; bank_reference?: string; bank_name?: string; payer_name?: string; paid_on?: string }) {
  const { data } = await apiClient.post('/admin/wallet-adjustments', payload)
  return { adjustment: data.data as WalletAdjustment, message: data.message as string }
}
export async function adminDecideAdjustment(id: string, approve: boolean) {
  const { data } = await apiClient.post(`/admin/wallet-adjustments/${id}/decide`, { approve })
  return data.data as WalletAdjustment
}
export async function adminListWallets(search?: string) {
  const { data } = await apiClient.get('/admin/wallets', { params: { search } })
  return (data.data ?? []) as { id: string; balance: number; user_id: string; user: { id: string; email: string; first_name?: string | null; last_name?: string | null } }[]
}

export interface MonthBucket { month: string; revenue: number; cost: number; uncosted_revenue: number; freight_revenue: number }
export async function adminFinanceMonthly(months = 6) {
  const { data } = await apiClient.get('/admin/finance/monthly', { params: { months } })
  return (data.data ?? []) as MonthBucket[]
}
export async function adminFinanceMovements(params?: { start_date?: string; end_date?: string }) {
  const { data } = await apiClient.get('/admin/finance/movements', { params })
  return data.data as Record<string, number>
}
export interface CostingRow { id: string; tracking_id?: string | null; sender_city: string; receiver_city: string; price: number; cost: number | null; profit: number | null; payment_method?: string | null; created_at: string }
export async function adminFinanceCosting(filter?: 'uncosted') {
  const { data } = await apiClient.get('/admin/finance/costing', { params: { filter } })
  return (data.data ?? []) as CostingRow[]
}
export async function adminSetShipmentCost(id: string, cost: number | null) {
  const { data } = await apiClient.patch(`/admin/finance/shipments/${id}/cost`, { cost })
  return data.data
}
export async function adminFinanceSummary(params?: { start_date?: string; end_date?: string }) {
  const { data } = await apiClient.get('/admin/finance/summary', { params })
  return data.data as {
    revenue: number; cost: number; profit: number | null
    uncosted: { shipments: number; revenue: number }
    cancelled_after_payment: { shipments: number; amount: number }
    shipments: { total: number; paid: number; unpaid: number; cancelled: number }
  }
}

// ---------- Team ----------

export interface TeamMember { id: string; email: string; first_name?: string | null; last_name?: string | null; admin_role: AdminRole; last_active_at?: string | null; created_at: string }
export interface TeamInvite { id: string; email: string; admin_role: AdminRole; expires_at: string; created_at: string }
export interface TeamRole { value: AdminRole; label: string; areas: Record<string, 'VIEW' | 'EDIT'> }

export async function adminGetTeam() {
  const { data } = await apiClient.get('/admin/team')
  return data.data as { members: TeamMember[]; invites: TeamInvite[]; roles: TeamRole[] }
}
export async function adminInvite(email: string, admin_role: AdminRole) {
  const { data } = await apiClient.post('/admin/team/invites', { email, admin_role })
  return data.data as { emailed: boolean; invite_link?: string }
}
export async function adminRevokeInvite(id: string) {
  await apiClient.delete(`/admin/team/invites/${id}`)
}
export async function adminChangeRole(id: string, admin_role: AdminRole) {
  await apiClient.patch(`/admin/team/${id}`, { admin_role })
}
export async function adminRemoveMember(id: string) {
  await apiClient.delete(`/admin/team/${id}`)
}
export async function acceptStaffInvite(token: string) {
  const { data } = await apiClient.post('/team/accept-invite', { token })
  return data.data as { admin_role: AdminRole }
}
