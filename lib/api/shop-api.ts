import apiClient from '@/lib/api-client'

export type ShopRegion = 'US' | 'UK' | 'CN'

export interface ShopConfig {
  enabled: boolean
  rates?: { USD: number | null; GBP: number | null }
  search_enabled: boolean
  fee_pct: number
  min_fee_ngn: number
  us_tax_pct: number
  duty_pct: number
  regions: { code: ShopRegion; label: string; currency: string; time: string; stores: string[] }[]
  // Stores browsed by department, from the store's own catalogue (US).
  catalogs?: Record<string, string[]>
  browse_stores?: { name: string; url: string; region: ShopRegion }[]
  // Customers can paste a product link from any online store.
  link_enabled?: boolean
}

/** What we could read from a product link. Title, image and price are null when the store blocked reading. */
export interface LinkInfo {
  url: string
  store: string
  region: ShopRegion
  title: string | null
  image: string | null
  price: number | null
  currency: string
  page_currency: string | null
  read: boolean
}

export interface ShopProduct {
  product_id: string
  title: string
  store: string
  image: string | null
  price: number
  currency: string
  rating: number | null
  reviews: number | null
  delivery: string | null
}

export interface CartItem {
  id: string
  region: ShopRegion
  store: string
  product_id: string
  title: string
  image: string | null
  currency: string
  unit_price: number
  quantity: number
  note: string | null
  weight_kg: number
  source?: 'SEARCH' | 'APP'
}

export interface ShippingLine { region: ShopRegion; label: string; weight_kg: number; price_ngn: number }

export interface ShopQuote {
  items_ngn: number
  tax_ngn: number
  shipping_ngn: number
  duty_ngn: number
  fee_ngn: number
  total_ngn: number
  weight_kg: number
  shipping_lines: ShippingLine[]
  lines: { id: string; price_ngn: number; tax_ngn: number }[]
  rates: { fee_pct: number; min_fee_ngn: number; us_tax_pct: number; duty_pct: number }
}

export type ShopOrderStatus = 'PAID' | 'PURCHASING' | 'AT_HUB' | 'IN_TRANSIT' | 'CUSTOMS' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED'
export type ShopItemStatus = 'PENDING' | 'PURCHASED' | 'RECEIVED' | 'UNAVAILABLE' | 'REFUNDED'

export interface ShopOrderItem {
  id: string
  region: ShopRegion
  store: string
  title: string
  image: string | null
  currency: string
  unit_price: number
  quantity: number
  note: string | null
  price_ngn: number
  tax_ngn: number
  status: ShopItemStatus
  refund_ngn: number | null
  // Staff only
  source?: 'SEARCH' | 'APP'
  url?: string | null
  store_order_ref?: string | null
  actual_cost?: string | null
  weight_kg?: number
}

export interface ShopOrder {
  id: string
  reference: string
  status: ShopOrderStatus
  status_label?: string
  delivery_name: string
  delivery_phone: string
  delivery_address: string
  weight_kg: number
  items_ngn: number
  tax_ngn: number
  shipping_ngn: number
  duty_ngn: number
  fee_ngn: number
  total_ngn: number
  refunded_ngn: number
  shipping_lines: ShippingLine[]
  created_at: string
  updated_at: string
  items: ShopOrderItem[]
  events?: { status: string; label?: string; note: string | null; by?: string | null; created_at: string }[]
  staff_note?: string | null
  user?: { id?: string; email: string; first_name?: string | null; last_name?: string | null; phone_number?: string | null }
}

export const ORDER_STEPS: [ShopOrderStatus, string][] = [
  ['PAID', 'Paid'],
  ['PURCHASING', 'Buying your items'],
  ['AT_HUB', 'At our hub'],
  ['IN_TRANSIT', 'On the way to Nigeria'],
  ['CUSTOMS', 'Clearing customs'],
  ['OUT_FOR_DELIVERY', 'Out for delivery'],
  ['DELIVERED', 'Delivered'],
]

export const orderStatus = (s?: string): { label: string; tone: 'green' | 'blue' | 'orange' | 'red' | 'grey' } => {
  if (s === 'DELIVERED') return { label: 'Delivered', tone: 'green' }
  if (s === 'CANCELLED') return { label: 'Cancelled', tone: 'red' }
  if (s === 'PAID') return { label: 'Paid', tone: 'orange' }
  const step = ORDER_STEPS.find(([k]) => k === s)
  return { label: step ? step[1] : s || 'Unknown', tone: 'blue' }
}

export const REGION_FLAG: Record<ShopRegion, string> = { US: 'US', UK: 'UK', CN: 'CN' }

export const money = (amount: number, currency: string) =>
  new Intl.NumberFormat(currency === 'GBP' ? 'en-GB' : 'en-US', { style: 'currency', currency }).format(amount)

export const errorText = (e: unknown, fallback = 'Something went wrong. Please try again.') => {
  const err = e as { response?: { data?: { message?: string } }; message?: string }
  return err?.response?.data?.message || fallback
}

// ---------- Customer ----------

export const shopApi = {
  config: async (): Promise<ShopConfig> => (await apiClient.get('/shop/config')).data.data,
  search: async (p: { q: string; region: ShopRegion; store?: string; page?: number }): Promise<{ region: ShopRegion; store: string | null; store_matched?: boolean; catalog?: boolean; page: number; items: ShopProduct[] }> =>
    (await apiClient.get('/shop/search', { params: p })).data.data,
  cart: async (): Promise<CartItem[]> => (await apiClient.get('/shop/cart')).data.data,
  add: async (p: { region: ShopRegion; product_id: string; quantity: number; note?: string }): Promise<CartItem> => (await apiClient.post('/shop/cart', p)).data.data,
  readLink: async (url: string): Promise<LinkInfo> => (await apiClient.post('/shop/link', { url })).data.data,
  addLink: async (p: { url: string; region: ShopRegion; store: string; title: string; price: number; image?: string | null; quantity: number; note?: string }): Promise<CartItem> =>
    (await apiClient.post('/shop/cart/link', p)).data.data,
  update: async (id: string, p: { quantity?: number; note?: string | null }): Promise<CartItem> => (await apiClient.patch(`/shop/cart/${id}`, p)).data.data,
  remove: async (id: string) => apiClient.delete(`/shop/cart/${id}`),
  quote: async (delivery_address: string): Promise<ShopQuote> => (await apiClient.post('/shop/quote', { delivery_address })).data.data,
  checkout: async (p: { delivery_name: string; delivery_phone: string; delivery_address: string; expected_total: number }): Promise<ShopOrder> =>
    (await apiClient.post('/shop/checkout', p)).data.data,
  orders: async (): Promise<ShopOrder[]> => (await apiClient.get('/shop/orders')).data.data,
  order: async (id: string): Promise<ShopOrder> => (await apiClient.get(`/shop/orders/${id}`)).data.data,
}

// ---------- Admin ----------

export interface ShopSettings {
  enabled: boolean
  ngn_per_usd: number | null
  main_ngn_per_usd?: number | null
  ngn_per_gbp: number | null
  us_tax_pct: number
  fee_pct: number
  min_fee_ngn: number
  duty_pct: number
  hub_us: string
  hub_uk: string
  hub_cn: string
  search_enabled: boolean
  updated_by?: string | null
  updated_at?: string
}

export const adminShopApi = {
  orders: async (p: { status?: string; search?: string; page?: number }): Promise<{ orders: ShopOrder[]; counts: Record<string, number>; pagination: { page: number; totalPages: number; total: number } }> =>
    (await apiClient.get('/admin/shop/orders', { params: p })).data.data,
  order: async (id: string): Promise<ShopOrder> => (await apiClient.get(`/admin/shop/orders/${id}`)).data.data,
  setStatus: async (id: string, status: ShopOrderStatus, note?: string): Promise<ShopOrder> => (await apiClient.patch(`/admin/shop/orders/${id}/status`, { status, note })).data.data,
  saveNote: async (id: string, staff_note: string): Promise<ShopOrder> => (await apiClient.patch(`/admin/shop/orders/${id}/note`, { staff_note })).data.data,
  updateItem: async (id: string, itemId: string, p: { status?: ShopItemStatus; store_order_ref?: string; actual_cost?: string }): Promise<ShopOrder> =>
    (await apiClient.patch(`/admin/shop/orders/${id}/items/${itemId}`, p)).data.data,
  refundItem: async (id: string, itemId: string, reason: string): Promise<ShopOrder> => (await apiClient.post(`/admin/shop/orders/${id}/items/${itemId}/refund`, { reason })).data.data,
  cancel: async (id: string, reason: string): Promise<ShopOrder> => (await apiClient.post(`/admin/shop/orders/${id}/cancel`, { reason })).data.data,
  settings: async (): Promise<ShopSettings> => (await apiClient.get('/admin/shop/settings')).data.data,
  saveSettings: async (p: Partial<ShopSettings>): Promise<ShopSettings> => (await apiClient.patch('/admin/shop/settings', p)).data.data,
}
