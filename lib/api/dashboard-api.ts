import apiClient from '@/lib/api-client'

// ---------- Address book ----------

export interface SavedAddress {
  id: string
  label: string
  contact_name: string
  phone_number: string
  email?: string | null
  address: string
  city: string
  address_details?: string | null
  zip_code?: string | null
  is_default: boolean
  created_at: string
  updated_at: string
}

export type SavedAddressInput = Omit<SavedAddress, 'id' | 'created_at' | 'updated_at' | 'is_default'> & { is_default?: boolean }

export async function listAddresses(): Promise<SavedAddress[]> {
  const { data } = await apiClient.get('/addresses')
  return data?.data ?? []
}

export async function createAddress(payload: SavedAddressInput): Promise<SavedAddress> {
  const { data } = await apiClient.post('/addresses', payload)
  return data.data
}

export async function updateAddress(id: string, payload: Partial<SavedAddressInput>): Promise<SavedAddress> {
  const { data } = await apiClient.patch(`/addresses/${id}`, payload)
  return data.data
}

export async function deleteAddress(id: string): Promise<void> {
  await apiClient.delete(`/addresses/${id}`)
}

// ---------- Freight quotes ----------

export type FreightQuoteStatus = 'REQUESTED' | 'QUOTED' | 'ACCEPTED' | 'PAID' | 'DECLINED' | 'CANCELLED' | 'EXPIRED'

export interface FreightQuote {
  id: string
  reference: string
  mode: 'AIR' | 'SEA'
  load_type?: string | null
  origin_address: string
  destination_address: string
  pieces: number
  containers?: number | null
  piece_length_cm?: number | null
  piece_width_cm?: number | null
  piece_height_cm?: number | null
  gross_weight_kg: number
  volume_cbm?: number | null
  chargeable_weight_kg?: number | null
  cargo_type: string
  description?: string | null
  include_customs: boolean
  contact_phone?: string | null
  status: FreightQuoteStatus
  quoted_amount?: number | null
  quote_notes?: string | null
  valid_until?: string | null
  transit_time?: string | null
  quoted_at?: string | null
  accepted_at?: string | null
  paid_at?: string | null
  admin_notes?: string | null
  quote_lines?: { label: string; amount: number }[] | null
  quote_currency?: 'NGN' | 'USD' | null
  quote_amount_foreign?: number | null
  exchange_rate_used?: number | null
  cost_amount?: number | null
  cost_currency?: string | null
  selected_rate_id?: string | null
  created_at: string
  updated_at: string
  user?: { id: string; email: string; first_name?: string | null; last_name?: string | null; phone_number?: string | null }
  documents?: CustomerDocumentFile[]
}

export interface FreightQuoteRequest {
  mode: 'AIR' | 'SEA'
  load_type?: string
  origin_address: string
  destination_address: string
  pieces?: number
  containers?: number
  length?: number
  width?: number
  height?: number
  dimension_unit: 'cm' | 'in'
  gross_weight: number
  weight_unit: 'kg' | 'lb'
  cargo_type: string
  description?: string
  include_customs?: boolean
  contact_phone?: string
}

export interface Paginated<T> {
  data: T[]
  totalItems: number
  totalPages: number
  currentPage: number
}

export async function listFreightQuotes(params?: { status?: string; page?: number; limit?: number }): Promise<Paginated<FreightQuote>> {
  const { data } = await apiClient.get('/freight-quotes', { params })
  return { data: data?.data ?? [], totalItems: data?.totalItems ?? 0, totalPages: data?.totalPages ?? 1, currentPage: data?.currentPage ?? 1 }
}

export async function getFreightQuote(id: string): Promise<FreightQuote> {
  const { data } = await apiClient.get(`/freight-quotes/${id}`)
  return data.data
}

export async function requestFreightQuote(payload: FreightQuoteRequest): Promise<FreightQuote> {
  const { data } = await apiClient.post('/freight-quotes', payload)
  return data.data
}

export async function respondToFreightQuote(id: string, action: 'accept' | 'decline' | 'cancel'): Promise<FreightQuote> {
  const { data } = await apiClient.post(`/freight-quotes/${id}/respond`, { action })
  return data.data
}

export async function payFreightQuote(id: string): Promise<FreightQuote> {
  const { data } = await apiClient.post(`/freight-quotes/${id}/pay`)
  return data.data
}

// ---------- Documents ----------

export type DocumentType =
  | 'INVOICE'
  | 'AIR_WAYBILL'
  | 'BILL_OF_LADING'
  | 'FORM_M'
  | 'PAAR'
  | 'PROOF_OF_DELIVERY'
  | 'CUSTOMS_RECEIPT'
  | 'OTHER'

export const DOCUMENT_TYPE_LABELS: Record<DocumentType | 'RECEIPT', string> = {
  INVOICE: 'Invoice',
  AIR_WAYBILL: 'Air waybill',
  BILL_OF_LADING: 'Bill of lading',
  FORM_M: 'Form M',
  PAAR: 'PAAR',
  PROOF_OF_DELIVERY: 'Proof of delivery',
  CUSTOMS_RECEIPT: 'Customs receipt',
  OTHER: 'Document',
  RECEIPT: 'Receipt',
}

export interface CustomerDocumentFile {
  id: string
  type: DocumentType
  title: string
  reference?: string | null
  file_url: string
  created_at: string
  shipment_id?: string | null
  freight_quote_id?: string | null
}

export interface DocumentListItem {
  id: string
  kind: 'FILE' | 'RECEIPT'
  type: DocumentType | 'RECEIPT'
  title: string
  reference?: string | null
  for?: string | null
  file_url?: string
  amount?: number
  currency?: string
  shipment_id?: string | null
  freight_quote_id?: string | null
  created_at: string
}

export interface Receipt {
  id: string
  receipt_number: string
  type: 'FUNDING' | 'SHIPMENT_PAYMENT' | 'REFUND' | 'WITHDRAWAL'
  amount: number
  currency: 'NGN'
  payment_method: string
  description?: string | null
  paid_at: string
  customer: { first_name?: string | null; last_name?: string | null; email: string; phone_number?: string | null }
  shipment?: { tracking_id?: string | null; sender_city: string; receiver_city: string; package_weight: number; insured?: boolean; insurance_fee?: number | null } | null
  freight_quote?: { reference: string; mode: 'AIR' | 'SEA'; origin_address: string; destination_address: string } | null
}

export async function listDocuments(): Promise<DocumentListItem[]> {
  const { data } = await apiClient.get('/documents')
  return data?.data ?? []
}

export async function getReceipt(id: string): Promise<Receipt> {
  const { data } = await apiClient.get(`/documents/receipts/${id}`)
  return data.data
}

// ---------- Booking options ----------

export interface BookingOptions {
  pickup: { windows: string[]; today: string; max_days_ahead: number }
  insurance: { is_enabled: boolean; rate_percent: number; min_fee: number; max_declared_value?: number | null }
}

export async function getBookingOptions(): Promise<BookingOptions> {
  const { data } = await apiClient.get('/shipments/booking-options')
  return data.data
}

// ---------- Admin ----------

export async function adminListFreightQuotes(params?: { status?: string; mode?: string; search?: string; page?: number; limit?: number }): Promise<Paginated<FreightQuote>> {
  const { data } = await apiClient.get('/admin/freight-quotes', { params })
  return { data: data?.data ?? [], totalItems: data?.totalItems ?? 0, totalPages: data?.totalPages ?? 1, currentPage: data?.currentPage ?? 1 }
}

export async function adminGetFreightQuote(id: string): Promise<FreightQuote> {
  const { data } = await apiClient.get(`/admin/freight-quotes/${id}`)
  return data.data
}

export async function adminPriceFreightQuote(
  id: string,
  payload: {
    quoted_amount?: number
    valid_until: string
    quote_notes?: string
    transit_time?: string
    notify?: boolean
    quote_lines?: { label: string; amount: number }[]
    quote_currency?: 'NGN' | 'USD'
    exchange_rate?: number
    selected_rate_id?: string
    cost_amount?: number
    cost_currency?: string
    email?: { to: string; cc?: string; subject?: string; body?: string }
  },
): Promise<FreightQuote> {
  const { data } = await apiClient.post(`/admin/freight-quotes/${id}/price`, payload)
  return data.data
}

export async function adminUpdateFreightQuote(id: string, payload: { admin_notes?: string | null; status?: 'CANCELLED' | 'PAID' }): Promise<FreightQuote> {
  const { data } = await apiClient.patch(`/admin/freight-quotes/${id}`, payload)
  return data.data
}

export async function adminUploadDocument(form: FormData): Promise<CustomerDocumentFile> {
  const { data } = await apiClient.post('/admin/documents', form)
  return data.data
}

export async function adminListDocuments(params: { shipment_id?: string; freight_quote_id?: string; user_id?: string }): Promise<CustomerDocumentFile[]> {
  const { data } = await apiClient.get('/admin/documents', { params })
  return data?.data ?? []
}

export async function adminDeleteDocument(id: string): Promise<void> {
  await apiClient.delete(`/admin/documents/${id}`)
}

export interface InsuranceConfig {
  is_enabled: boolean
  rate_percent: number
  min_fee: number
  max_declared_value?: number | null
}

export async function adminGetInsuranceConfig(): Promise<InsuranceConfig> {
  const { data } = await apiClient.get('/admin/insurance-config')
  return data.data
}

export async function adminUpdateInsuranceConfig(payload: Partial<InsuranceConfig>): Promise<InsuranceConfig> {
  const { data } = await apiClient.patch('/admin/insurance-config', payload)
  return data.data
}

/** Pulls the backend's error message out of an axios error. */
export function apiErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.') {
  const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message
  return typeof message === 'string' && message ? message : fallback
}
