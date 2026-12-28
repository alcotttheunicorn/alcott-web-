import apiClient from '@/lib/api-client'

export type GuestQuoteService = 'air' | 'sea' | 'road' | 'express' | 'unsure'

export interface GuestQuoteRequest {
  service: GuestQuoteService
  name: string
  company?: string
  email: string
  phone: string
  origin_address: string
  destination_address: string
  description: string
  gross_weight: number
  pieces?: number
  length?: number
  width?: number
  height?: number
  load_type?: string
  containers?: number
  ready_date?: string
  include_customs?: boolean
  website?: string // honeypot, always empty
}

/** Sends a freight quote request from the public website (no account needed). */
export async function requestGuestQuote(body: GuestQuoteRequest): Promise<{ reference: string | null }> {
  const { data } = await apiClient.post('/public/quote-requests', body)
  return data.data
}
