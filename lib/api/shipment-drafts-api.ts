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
