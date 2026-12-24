import apiClient from '@/lib/api-client'
import type { ShipmentContact, ShipmentPackage, ShipmentStepKey } from '@/lib/types/shipment-types'

// "Send a parcel" saved as the customer types, so they can continue later.

export interface ShipmentDraftData {
  sender: Partial<ShipmentContact>
  receiver: Partial<ShipmentContact>
  package: Partial<ShipmentPackage>
  extras: { pickupDate?: string; pickupWindow?: string; pickupInstructions?: string; insured?: boolean }
  payment_method: 'wallet' | 'card'
  promo_code?: string
}

export interface ShipmentDraftSummary {
  id: string
  step: ShipmentStepKey
  sender_city: string | null
  receiver_city: string | null
  receiver_name: string | null
  package_weight_kg: number | null
  created_at: string
  updated_at: string
}

export interface ShipmentDraft extends ShipmentDraftSummary {
  data: ShipmentDraftData
}

export interface ShipmentDraftInput {
  step: ShipmentStepKey
  data: ShipmentDraftData
}

export async function listShipmentDrafts(): Promise<ShipmentDraftSummary[]> {
  const { data } = await apiClient.get('/shipment-drafts')
  return data?.data ?? []
}

export async function getShipmentDraft(id: string): Promise<ShipmentDraft> {
  const { data } = await apiClient.get(`/shipment-drafts/${id}`)
  return data.data
}

export async function saveShipmentDraft(id: string | null, payload: ShipmentDraftInput): Promise<ShipmentDraft> {
  const { data } = id
    ? await apiClient.patch(`/shipment-drafts/${id}`, payload)
    : await apiClient.post('/shipment-drafts', payload)
  return data.data
}

export async function deleteShipmentDraft(id: string): Promise<void> {
  await apiClient.delete(`/shipment-drafts/${id}`)
}

// ---------- Admin: unfinished bookings ----------

export interface AdminDraftRow extends ShipmentDraftSummary {
  user_id: string
  completed_shipment_id: string | null
  completed_at: string | null
  user: { id: string; email: string; first_name: string | null; last_name: string | null; phone_number: string | null }
  sender_name: string | null
  sender_phone: string | null
  sender_email: string | null
}

export interface AdminDraftList {
  summary: { days: number; started: number; open: number; booked: number; booked_pct: number | null }
  totalItems: number
  totalPages: number
  currentPage: number
  data: AdminDraftRow[]
}

export type AdminDraftStatus = 'open' | 'booked' | 'all'

export async function adminListShipmentDrafts(params: { status: AdminDraftStatus; days: number; q?: string; page?: number }): Promise<AdminDraftList> {
  const { data } = await apiClient.get('/admin/shipment-drafts', { params })
  return data
}

export async function adminGetShipmentDraft(id: string): Promise<AdminDraftRow & { data: ShipmentDraftData }> {
  const { data } = await apiClient.get(`/admin/shipment-drafts/${id}`)
  return data.data
}
