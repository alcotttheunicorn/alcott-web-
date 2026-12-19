import apiClient from '@/lib/api-client'

export type MailKind = 'SHARED' | 'PERSONAL'
export type MailProvider = 'ZOHO' | 'GMAIL' | 'OTHER'

export interface MailAccount {
  id: string
  address: string
  display_name: string
  kind: MailKind
  owner_id: string | null
  provider: MailProvider
  imap_host: string
  imap_port: number
  smtp_host: string
  smtp_port: number
  username: string
  sync_from: string
  last_synced_at: string | null
  last_error: string | null
  is_active: boolean
  unread?: number
}

export interface MailAccountsResponse {
  accounts: MailAccount[]
  providers: Record<string, { imap_host: string; imap_port: number; smtp_host: string; smtp_port: number }>
  can_add_shared: boolean
  key_set: boolean
}

export interface MailThread {
  id: string
  account_id: string
  account_address?: string
  subject: string
  snippet: string | null
  participants: string[]
  status: 'OPEN' | 'DONE'
  is_unread: boolean
  message_count: number
  last_message_at: string
  assigned_to_id: string | null
  assigned_to_name: string | null
  job_ref: string | null
  freight_quote: { id: string; reference: string | null } | null
  shop_order: { id: string; reference: string | null } | null
  shipment: { id: string; tracking_id: string | null } | null
  agent: { id: string; company: string | null } | null
}

export interface MailAttachment { index: number; filename: string; content_type: string; size: number }

export interface MailMessage {
  id: string
  direction: 'IN' | 'OUT'
  from_address: string
  from_name: string | null
  to: string[]
  cc: string[]
  subject: string
  text: string | null
  html: string | null
  attachments: MailAttachment[]
  sent_at: string
  sent_by_name: string | null
}

export interface ThreadFilters {
  account_id?: string
  status?: 'OPEN' | 'DONE'
  mine?: boolean
  unassigned?: boolean
  q?: string
  page?: number
  freight_quote_id?: string
  shop_order_id?: string
  shipment_id?: string
}

const clean = (f: ThreadFilters) => ({
  ...f,
  mine: f.mine ? '1' : undefined,
  unassigned: f.unassigned ? '1' : undefined,
})

const form = (fields: Record<string, string | undefined>, files: File[]) => {
  const fd = new FormData()
  for (const [k, v] of Object.entries(fields)) if (v !== undefined && v !== '') fd.append(k, v)
  for (const f of files) fd.append('files', f)
  return fd
}

export const mailApi = {
  accounts: async (): Promise<MailAccountsResponse> => (await apiClient.get('/admin/mail/accounts')).data.data,
  connect: async (p: Record<string, unknown>): Promise<MailAccount> => (await apiClient.post('/admin/mail/accounts', p)).data.data,
  updateAccount: async (id: string, p: Record<string, unknown>): Promise<MailAccount> => (await apiClient.patch(`/admin/mail/accounts/${id}`, p)).data.data,
  disconnect: async (id: string) => apiClient.delete(`/admin/mail/accounts/${id}`),
  sync: async (): Promise<{ done: boolean }> => (await apiClient.post('/admin/mail/sync', {}, { timeout: 60000 })).data.data,
  staff: async (): Promise<{ id: string; name: string; email: string }[]> => (await apiClient.get('/admin/mail/staff')).data.data,
  threads: async (f: ThreadFilters): Promise<{ threads: MailThread[]; total: number; page: number; pages: number }> =>
    (await apiClient.get('/admin/mail/threads', { params: clean(f) })).data.data,
  thread: async (id: string): Promise<{ thread: MailThread & { account: MailAccount }; messages: MailMessage[] }> => (await apiClient.get(`/admin/mail/threads/${id}`)).data.data,
  updateThread: async (id: string, p: Record<string, unknown>): Promise<MailThread> => (await apiClient.patch(`/admin/mail/threads/${id}`, p)).data.data,
  reply: async (id: string, p: { text: string; reply_all: boolean; cc?: string }, files: File[]) =>
    (await apiClient.post(`/admin/mail/threads/${id}/reply`, form({ text: p.text, reply_all: String(p.reply_all), cc: p.cc }, files), { timeout: 60000 })).data.data,
  compose: async (p: { account_id: string; to: string; cc?: string; bcc?: string; subject: string; text: string; freight_quote_id?: string; shop_order_id?: string }, files: File[]): Promise<{ thread_id: string | null }> =>
    (await apiClient.post('/admin/mail/send', form(p, files), { timeout: 60000 })).data.data,
  download: async (messageId: string, a: MailAttachment) => {
    const res = await apiClient.get(`/admin/mail/messages/${messageId}/attachments/${a.index}`, { responseType: 'blob', timeout: 60000 })
    const url = URL.createObjectURL(res.data as Blob)
    const link = document.createElement('a')
    link.href = url
    link.download = a.filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 10000)
  },
}

export const mailError = (e: unknown, fallback = 'Something went wrong. Please try again.') => {
  const err = e as { response?: { data?: { message?: string } }; message?: string }
  return err?.response?.data?.message || fallback
}

export const shortDate = (iso: string) => {
  const d = new Date(iso)
  const now = new Date()
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) })
}

export const fileSize = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)
