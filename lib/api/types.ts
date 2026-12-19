export interface ApiResponse<T> {
  status: string
  data: T
  message?: string
}

// For endpoints whose success payload is just { status, message } with no
// nested `data` key — e.g. POST /wallet/fund/verify, POST /shipments/verify-payment.
// Using ApiResponse<{ message: string }> here is wrong: it expects the message
// under `data.message`, but the backend returns it at the top level.
export interface MessageResponse {
  status: string
  message: string
}

export interface PaginatedResponse<T> {
  status: string
  totalItems: number
  totalPages: number
  currentPage: number
  limit: number
  data: T
}

export interface AuthUser {
  id: string
  email: string
  first_name?: string
  last_name?: string
  role?: string
  is_verified?: boolean
}

export interface AuthResponse {
  user: AuthUser
  token: string
}

export interface ProfileData {
  profile_pic_link?: string
  first_name: string
  last_name: string
  email: string
  phone_number?: string
  is_phone_verified?: boolean
  dob?: string
  address?: string
  gender?: string
  created_at?: string
  role?: 'USER' | 'ADMIN'
  admin_permissions?: AdminPermissions | null
}

export type AdminArea = 'orders' | 'dispatch' | 'users' | 'finance' | 'pricing' | 'settings' | 'mail'
export type AdminRole = 'SUPER_ADMIN' | 'OPERATIONS' | 'FINANCE' | 'SUPPORT' | 'DISPATCHER'
export interface AdminPermissions {
  role: AdminRole
  areas: Record<AdminArea, 'VIEW' | 'EDIT' | null>
}

export interface WalletBalance {
  balance: number
  currency: string
}

export interface WalletFundInit {
  authorization_url: string
  access_code: string
  reference: string
}

export interface Transaction {
  id?: string
  title?: string
  description?: string
  amount?: number
  type?: string
  status?: string
  created_at?: string
  [key: string]: unknown
}

export interface ShipmentData {
  id: string
  tracking_id: string
  status: string
  sender_name?: string
  sender_phone_number?: string
  sender_email?: string
  sender_city?: string
  sender_address?: string
  sender_zip_code?: string | null
  sender_address_details?: string | null
  receiver_name?: string
  receiver_phone_number?: string
  receiver_email?: string
  receiver_city?: string
  receiver_address?: string
  receiver_zip_code?: string | null
  receiver_address_details?: string | null
  package_category?: string
  package_description?: string | null
  package_weight?: number
  package_length?: number
  package_width?: number
  package_height?: number
  shipment_value?: number | null
  shipment_value_currency?: string | null
  payment_method?: string
  payment_status?: string
  price?: number
  cost?: number | null
  profit?: number | null
  currency?: string
  estimated_delivery_date?: string | null
  created_at?: string
  pickup_date?: string | null
  pickup_window?: string | null
  pickup_instructions?: string | null
  insured?: boolean
  promo_code?: string
  insurance_fee?: number | null
  [key: string]: unknown
}

export interface PricingBreakdown {
  base_range_cost: number
  distance_cost: number
  duration_cost: number
  weight_cost: number
  [key: string]: unknown
}

export interface PricingMoney {
  amount: number
  currency: string
}

export interface PricingSlabPrice extends PricingMoney {
  min_weight: number
  max_weight: number
}

export interface PricingSurcharge {
  category?: string | null
  cost_per_kg?: number
  amount?: number
}

// Directional per-kg surcharge applied when origin and destination zones
// differ (ZoneSurcharge). Itemised under `zone_surcharge` in pricing checks.
export interface PricingZoneSurcharge {
  from_zone?: number
  to_zone?: number
  cost_per_kg?: number
  amount?: number
}

export interface PricingResult {
  pricing_type: string
  weight: number
  // PREMISE (domestic) fields:
  price?: PricingMoney
  breakdown?: PricingBreakdown
  distance_km?: number
  duration_minutes?: number
  // INTERNATIONAL_ZONE (cross-border) fields:
  export_price?: PricingSlabPrice
  import_price?: PricingSlabPrice
  zone_code?: number
  // Category surcharge (present when a surcharged category is quoted):
  category?: string | null
  base_price?: number
  surcharge?: PricingSurcharge | null
  // Zone surcharge (present when origin/destination are in different zones
  // and a ZoneSurcharge is configured for that direction):
  from_zone?: number
  to_zone?: number
  zone_surcharge?: PricingZoneSurcharge | null
  [key: string]: unknown
}


export interface PricingOverview {
  zones: number
  regions: number
  premise: Record<string, unknown>
}

export interface ZoneCountry {
  code?: string
  name?: string
  [key: string]: unknown
}

export interface ZoneSlab {
  min_weight?: number
  max_weight?: number
  from_weight?: number
  to_weight?: number
  price?: number
  [key: string]: unknown
}

export interface ZonePricing {
  zone_code?: number
  base_country_code?: string
  destination_country_codes?: string[]
  import_slabs?: ZoneSlab[]
  export_slabs?: ZoneSlab[]
  [key: string]: unknown
}
export interface RegionPricing {
  id?: string
  name?: string
  states?: string[]
  [key: string]: unknown
}

export interface RegionZoneRateCard {
  id?: string
  zone_code?: number
  currency?: string
  slabs?: ZoneSlab[]
  [key: string]: unknown
}

export interface PremisePricing {
  base_range_cost: number
  cost_per_km: number
  cost_per_minute: number
  cost_per_kg: number
  [key: string]: unknown
}

export interface CategorySurchargeRow {
  id: string
  category: string
  cost_per_kg: number
  created_at?: string
  updated_at?: string
  [key: string]: unknown
}

// Admin-managed directional zone surcharge (/api/admin/zone-surcharges).
// from_zone !== to_zone is enforced server-side (same zone returns 400).
export interface ZoneSurchargeRow {
  id: string
  from_zone: number
  to_zone: number
  cost_per_kg: number
  created_at?: string
  updated_at?: string
  [key: string]: unknown
}

export interface ShipmentQuote {
  pricing_type?: string
  price_ngn?: number
  currency?: string
}

export interface ShipmentCreateResult {
  shipment: ShipmentData
  quote?: ShipmentQuote
}