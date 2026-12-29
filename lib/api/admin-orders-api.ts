import apiClient from '@/lib/api-client'

export interface OrderCustomer {
  id: string
  name: string
  email: string
  phone_number: string | null
  wallet_balance: number
  last_sender: { sender_name: string; sender_phone_number: string; sender_email: string; sender_city: string; sender_address: string } | null
}

export interface AdminOrderInput {
  user_id?: string
  sender_name: string
  sender_phone_number: string
  sender_email: string
  sender_city: string
  sender_address: string
  receiver_name: string
  receiver_phone_number: string
  receiver_email: string
  receiver_city: string
  receiver_address: string
  package_category: string
  package_description?: string | null
  package_weight: number
  package_length: number
  package_width: number
  package_height: number
  shipment_value?: number
  shipment_value_currency?: string
  insured?: boolean
  pickup_date?: string
  pickup_window?: string
  pickup_instructions?: string
  special_price?: { price?: number; discount_percent?: number; note: string }
  pay_from_wallet?: boolean
  /** The customer's unfinished booking this order finishes */
  draft_id?: string
}

export const adminOrdersApi = {
  findCustomers: async (q: string) => (await apiClient.get('/admin/shipments/customers', { params: { q } })).data.data as OrderCustomer[],
  quote: async (body: AdminOrderInput) => (await apiClient.post('/admin/shipments/quote', body)).data.data as { price_ngn: number; insurance_fee: number | null; total_ngn: number },
  create: async (body: AdminOrderInput) =>
    (await apiClient.post('/admin/shipments', body)).data.data as { shipment: { id: string; price: number; status: string; tracking_id: string | null }; paid: boolean; payment_error: string | null; normal_price: number },
  setPrice: async (id: string, body: { price?: number; discount_percent?: number; note?: string; reset?: boolean }) => (await apiClient.patch(`/admin/shipments/${id}/price`, body)).data.data,
}

export const PICKUP_WINDOWS = ['09:00-12:00', '12:00-15:00', '15:00-18:00']
