import apiClient from '@/lib/api-client'

/** Admin pricing screens: one place for the calls and the shapes they come back in. */

export interface Slab { min_weight: number; max_weight: number; price: number }
export interface Zone {
  code: number
  base_country: string | null
  destinations: string[]
  import_slabs: Slab[]
  export_slabs: Slab[]
}
export interface Region { id: string; name: string; states: string[] }
export interface RegionPair { id: string; from_region_id: string; to_region_id: string; zone_code: number }
export interface RegionZoneCard { zone_code: number; slabs: Slab[] }
export interface Premise { base_range_cost: number; cost_per_km: number; cost_per_minute: number; cost_per_kg: number }
export interface Rate { ngn_per_usd: number; updated_at?: string; updated_by_name?: string | null }
export interface Category { id: string; code: string; name: string; description?: string | null; is_active: boolean; surcharge?: { id: string; cost_per_kg: number } | null; _count?: { shipments: number } }
export interface CategorySurcharge { id: string; category: string; cost_per_kg: number }
export interface ZoneSurcharge { id: string; from_zone: number; to_zone: number; cost_per_kg: number }
export interface QuoteResult {
  pricing_type?: string
  base_price?: number
  from_zone?: number | null
  to_zone?: number | null
  zone_code?: number | null
  zone_surcharge?: { cost_per_kg: number; amount: number } | null
  surcharge?: { cost_per_kg: number; amount: number } | null
  price?: { amount?: number; currency?: string; slab?: { min_weight: number; max_weight: number } | null; min_weight?: number; max_weight?: number }
  [k: string]: unknown
}

const d = <T>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data)
const list = <T>(v: unknown, ...keys: string[]): T[] => {
  if (Array.isArray(v)) return v as T[]
  for (const k of keys) { const x = (v as Record<string, unknown> | null)?.[k]; if (Array.isArray(x)) return x as T[] }
  return []
}
const slabs = (v: unknown): Slab[] => list<Slab>(v).map((s) => ({ min_weight: Number(s.min_weight), max_weight: Number(s.max_weight), price: Number(s.price) })).sort((a, b) => a.min_weight - b.min_weight)

type RawZone = { code: number; base_country?: { code: string } | null; destinations?: { country?: { code: string } }[]; rate_cards?: { mode: string; slabs: unknown }[] }
type RawRegion = { id: string; name: string; states?: ({ name: string } | string)[] }

export const pricingAdmin = {
  overview: () => d<{ zones: number; regions: number; states: number }>(apiClient.get('/pricing/admin/overview')),
  rate: () => d<Rate>(apiClient.get('/pricing/admin/exchange-rate')),
  setRate: (ngn_per_usd: number) => d<Rate>(apiClient.put('/pricing/admin/exchange-rate', { ngn_per_usd })),
  premise: () => d<Premise | null>(apiClient.get('/pricing/admin/premise')),
  setPremise: (p: Premise) => d<Premise>(apiClient.put('/pricing/admin/premise', p)),
  quote: (p: { sender_address: string; receiver_address: string; weight: number; category?: string }) => d<QuoteResult>(apiClient.post('/pricing/admin/quote', p)),
  importDefaults: () => apiClient.post('/pricing/admin/import').then((r) => r.data as { message?: string }),

  zones: async (): Promise<Zone[]> => {
    const raw = list<RawZone>(await d<unknown>(apiClient.get('/pricing/admin/zones')), 'zones')
    return raw.map((z) => ({
      code: z.code,
      base_country: z.base_country?.code ?? null,
      destinations: (z.destinations ?? []).map((x) => x.country?.code).filter(Boolean) as string[],
      import_slabs: slabs(z.rate_cards?.find((c) => c.mode === 'IMPORT')?.slabs),
      export_slabs: slabs(z.rate_cards?.find((c) => c.mode === 'EXPORT')?.slabs),
    })).sort((a, b) => a.code - b.code)
  },
  freeCountries: async () => list<{ code: string; name?: string }>(await d<unknown>(apiClient.get('/pricing/admin/country-codes'))),
  createZone: (z: { zone_code: number; base_country_code: string; destination_country_codes: string[]; import_slabs: Slab[]; export_slabs: Slab[] }) => d<unknown>(apiClient.post('/pricing/admin/zones', z)),
  patchZone: (code: number, p: Partial<{ base_country_code: string; destination_country_codes: string[]; import_slabs: Slab[]; export_slabs: Slab[] }>) => d<unknown>(apiClient.patch(`/pricing/admin/zones/${code}`, p)),
  deleteZone: (code: number) => d<unknown>(apiClient.delete(`/pricing/admin/zones/${code}`)),

  regions: async () => {
    const raw = await d<{ regions?: RawRegion[]; region_pairs?: RegionPair[]; zone_rate_cards?: { zone_code: number; slabs: unknown }[] }>(apiClient.get('/pricing/admin/regions'))
    return {
      regions: (raw.regions ?? []).map((r) => ({ id: r.id, name: r.name, states: (r.states ?? []).map((s) => (typeof s === 'string' ? s : s.name)) })) as Region[],
      pairs: (raw.region_pairs ?? []).map((p) => ({ id: p.id, from_region_id: p.from_region_id, to_region_id: p.to_region_id, zone_code: p.zone_code })),
      cards: (raw.zone_rate_cards ?? []).map((c) => ({ zone_code: c.zone_code, slabs: slabs(c.slabs) })).sort((a, b) => a.zone_code - b.zone_code) as RegionZoneCard[],
    }
  },
  createRegion: (p: { name: string; states: string[] }) => d<unknown>(apiClient.post('/pricing/admin/regions', p)),
  patchRegion: (id: string, p: { name?: string; states?: string[] }) => d<unknown>(apiClient.patch(`/pricing/admin/regions/${id}`, p)),
  setPair: (p: { from_region_id: string; to_region_id: string; zone_code: number | null }) => d<unknown>(apiClient.put('/pricing/admin/region-pairs', p)),
  setRegionZone: (code: number, s: Slab[]) => d<unknown>(apiClient.put(`/pricing/admin/region-zones/${code}`, { slabs: s })),

  categories: async () => list<Category>(await d<unknown>(apiClient.get('/admin/categories')), 'categories'),
  createCategory: (p: { name: string; description?: string }) => d<Category>(apiClient.post('/admin/categories', p)),
  updateCategory: (id: string, p: { name?: string; description?: string; is_active?: boolean }) => d<Category>(apiClient.patch(`/admin/categories/${id}`, p)),
  deleteCategory: (id: string) => d<unknown>(apiClient.delete(`/admin/categories/${id}`)),

  surcharges: async () => list<CategorySurcharge>(await d<unknown>(apiClient.get('/admin/surcharges')), 'surcharges', 'data'),
  addSurcharge: (p: { category: string; cost_per_kg: number }) => d<CategorySurcharge>(apiClient.post('/admin/surcharges', p)),
  setSurcharge: (id: string, cost_per_kg: number) => d<CategorySurcharge>(apiClient.patch(`/admin/surcharges/${id}`, { cost_per_kg })),
  removeSurcharge: (id: string) => d<unknown>(apiClient.delete(`/admin/surcharges/${id}`)),

  zoneSurcharges: async () => list<ZoneSurcharge>(await d<unknown>(apiClient.get('/admin/zone-surcharges')), 'zone_surcharges', 'data'),
  addZoneSurcharge: (p: { from_zone: number; to_zone: number; cost_per_kg: number }) => d<ZoneSurcharge>(apiClient.post('/admin/zone-surcharges', p)),
  setZoneSurcharge: (id: string, cost_per_kg: number) => d<ZoneSurcharge>(apiClient.patch(`/admin/zone-surcharges/${id}`, { cost_per_kg })),
  removeZoneSurcharge: (id: string) => d<unknown>(apiClient.delete(`/admin/zone-surcharges/${id}`)),
}

export const naira = (n?: number | null) => (n === null || n === undefined || !Number.isFinite(n) ? '—' : `₦${Math.round(n).toLocaleString('en-NG')}`)
export const kgRange = (s: Slab) => `${s.min_weight} – ${s.max_weight} kg`
export const shortK = (n: number) => (n >= 1000 ? `${Math.round(n / 100) / 10}k`.replace('.0k', 'k') : String(n))
export const countryName = (code: string) => {
  try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code } catch { return code }
}
export const errText = (e: unknown, fallback = 'Something went wrong. Please try again.') =>
  (e as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback
