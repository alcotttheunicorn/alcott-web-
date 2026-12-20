import apiClient from '@/lib/api-client'

export type AiKind = 'RFQ' | 'AGENT_REPLY' | 'SUPPORT' | 'FINANCE' | 'CLAIM' | 'OTHER' | 'SPAM'
export interface AiDraft { kind: 'RFQ_AGENTS' | 'REPLY'; to?: string[]; cc?: string[]; subject?: string; body?: string; agent_ids?: string[]; agent_names?: string[]; note?: string }
export interface AiItem {
  id: string
  message_id: string
  thread_id: string
  kind: AiKind
  status: 'OPEN' | 'DONE'
  title: string
  summary: string
  action: string | null
  draft: AiDraft | null
  freight_quote_id: string | null
  agent_rate_id: string | null
  claim_id: string | null
  error: string | null
  decided_by: string | null
  decided_at: string | null
  created_at: string
  rfq_ref: string | null
  email: { from_address: string; from_name: string | null; sent_at: string; subject: string } | null
}
export interface InboxStats {
  enabled: boolean
  has_key: boolean
  shared_mailbox: boolean
  read_today: number
  sorted_automatically: number
  rfqs_created: number
  rates_captured: number
  drafts_waiting: number
  open: number
  done_today: number
}
export interface Brief {
  id: string
  day: string
  content: { headline: string; sections: { key: string; title: string; items: string[] }[] }
  created_at: string
  emailed_at: string | null
}
export interface AiSettings {
  features: Record<string, boolean>
  monthly_cap_usd: number
  alert_at_80: boolean
  tone: string
  handover: string
  brief_hour: number
  brief_recipients: string[]
  has_key: boolean
  model: string
  spend: { total: number; calls: number; assistant_pct: number; inbox_pct: number; other_pct: number }
  options: { features: Record<string, { label: string }>; tones: Record<string, string>; handovers: Record<string, string> }
}

const d = <T>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data)

export const aiApi = {
  stats: () => d<InboxStats>(apiClient.get('/admin/ai/inbox/stats')),
  items: (tab: 'open' | 'done') => d<AiItem[]>(apiClient.get('/admin/ai/inbox', { params: { tab } })),
  run: () => d<{ processed?: number; skipped?: string }>(apiClient.post('/admin/ai/inbox/run')),
  approve: (id: string, edits: Partial<AiDraft>) => d<{ result: string }>(apiClient.post(`/admin/ai/inbox/${id}/approve`, edits)),
  dismiss: (id: string) => d<AiItem>(apiClient.post(`/admin/ai/inbox/${id}/dismiss`)),
  undo: (id: string) => d<AiItem>(apiClient.post(`/admin/ai/inbox/${id}/undo`)),
  brief: (day?: string) => d<{ brief: Brief | null; enabled: boolean; has_key: boolean; brief_hour: number; recipients: string[]; days: string[] }>(apiClient.get('/admin/ai/brief', { params: { day } })),
  writeBrief: () => d<Brief>(apiClient.post('/admin/ai/brief')),
  emailBrief: () => d<{ sent_to: string[] }>(apiClient.post('/admin/ai/brief/email')),
  ask: (question: string) => d<{ answer: string }>(apiClient.post('/admin/ai/brief/ask', { question })),
  settings: () => d<AiSettings>(apiClient.get('/admin/ai/settings')),
  saveSettings: (p: Partial<Omit<AiSettings, 'brief_recipients'>> & { brief_recipients?: string | string[] }) => d<AiSettings>(apiClient.patch('/admin/ai/settings', p)),
}

export const aiError = (e: unknown, fallback = 'Something went wrong. Please try again.') =>
  (e as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback
