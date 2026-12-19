'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { StatusPill, naira, shortDate } from '@/components/dashboard/ui'
import { useProfile } from '@/hooks/use-profile'
import { adminShopApi, errorText, orderStatus, type ShopSettings } from '@/lib/api/shop-api'

const FILTERS: [string, string][] = [
  ['PAID', 'To buy'],
  ['PURCHASING', 'Buying'],
  ['AT_HUB', 'At hub'],
  ['IN_TRANSIT', 'In transit'],
  ['CUSTOMS', 'Customs'],
  ['OUT_FOR_DELIVERY', 'Out for delivery'],
  ['DELIVERED', 'Delivered'],
  ['CANCELLED', 'Cancelled'],
  ['', 'All'],
]

function Settings() {
  const qc = useQueryClient()
  const { profile } = useProfile()
  const perms = profile?.admin_permissions
  const canEdit = !perms || perms.areas.pricing === 'EDIT'
  const { data } = useQuery({ queryKey: ['admin', 'shop', 'settings'], queryFn: adminShopApi.settings })
  const [form, setForm] = useState<Partial<ShopSettings>>({})
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (data) setForm(data) }, [data])
  if (!data) return <p className="p-6 text-sm text-[#5B6675]">Loading…</p>

  const num = (k: keyof ShopSettings) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value === '' ? null : Number(e.target.value) }))
  const txt = (k: keyof ShopSettings) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const save = async () => {
    setBusy(true)
    setMsg('')
    try {
      const { enabled, ngn_per_usd, ngn_per_gbp, us_tax_pct, fee_pct, min_fee_ngn, duty_pct, hub_us, hub_uk, hub_cn } = form
      await adminShopApi.saveSettings({ enabled, ngn_per_usd: ngn_per_usd || null, ...(ngn_per_gbp ? { ngn_per_gbp } : {}), us_tax_pct, fee_pct, min_fee_ngn, duty_pct, hub_us, hub_uk, hub_cn })
      qc.invalidateQueries({ queryKey: ['admin', 'shop', 'settings'] })
      setMsg('Saved')
    } catch (e) {
      setMsg(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  const field = 'mt-1 h-10 w-full rounded-lg border border-[#E6E8EE] px-3 text-sm disabled:bg-[#F7F8FB]'

  return (
    <div className="space-y-4 rounded-2xl border border-[#E6E8EE] bg-white p-5">
      {!data.search_enabled ? (
        <p className="rounded-lg bg-[#FFF1E6] px-3 py-2 text-sm text-[#B4470C]">Store search is off. Add SERPAPI_KEY in Render (alcott-backend › Environment) to switch it on.</p>
      ) : null}
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={Boolean(form.enabled)} disabled={!canEdit} onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))} />
        Customers can check out (untick to pause new orders)
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-sm font-semibold">₦ per $1 for Shop &amp; Ship
          <input className={field} type="number" min={1} value={form.ngn_per_usd ?? ''} onChange={num('ngn_per_usd')} disabled={!canEdit} placeholder={data.main_ngn_per_usd ? String(data.main_ngn_per_usd) : ''} />
          <span className="text-xs font-normal text-[#5B6675]">
            Shipping uses ₦{data.main_ngn_per_usd?.toLocaleString() ?? '—'}. Leave empty to use the same rate.
          </span>
        </label>
        <label className="text-sm font-semibold">₦ per £1<input className={field} type="number" min={1} value={form.ngn_per_gbp ?? ''} onChange={num('ngn_per_gbp')} disabled={!canEdit} /></label>
        <label className="text-sm font-semibold">US sales tax %<input className={field} type="number" step="0.1" value={form.us_tax_pct ?? ''} onChange={num('us_tax_pct')} disabled={!canEdit} /></label>
        <label className="text-sm font-semibold">Service fee %<input className={field} type="number" step="0.5" value={form.fee_pct ?? ''} onChange={num('fee_pct')} disabled={!canEdit} /></label>
        <label className="text-sm font-semibold">Minimum fee (₦)<input className={field} type="number" value={form.min_fee_ngn ?? ''} onChange={num('min_fee_ngn')} disabled={!canEdit} /></label>
        <label className="text-sm font-semibold">Duty estimate % of items<input className={field} type="number" step="0.5" value={form.duty_pct ?? ''} onChange={num('duty_pct')} disabled={!canEdit} /></label>
      </div>
      <div>
        <p className="text-sm font-semibold">Hubs (used only to price shipping, never shown to customers)</p>
        <div className="mt-1 grid gap-3 sm:grid-cols-3">
          <label className="text-xs text-[#5B6675]">US hub city<input className={field} value={form.hub_us ?? ''} onChange={txt('hub_us')} disabled={!canEdit} /></label>
          <label className="text-xs text-[#5B6675]">UK hub city<input className={field} value={form.hub_uk ?? ''} onChange={txt('hub_uk')} disabled={!canEdit} /></label>
          <label className="text-xs text-[#5B6675]">China hub city<input className={field} value={form.hub_cn ?? ''} onChange={txt('hub_cn')} disabled={!canEdit} /></label>
        </div>
      </div>
      {canEdit ? (
        <div className="flex items-center gap-3">
          <button type="button" onClick={save} disabled={busy} className="h-10 rounded-lg bg-[#4043FF] px-5 text-sm font-semibold text-white disabled:opacity-60">Save settings</button>
          {msg ? <span className="text-sm text-[#5B6675]" role="status">{msg}</span> : null}
        </div>
      ) : <p className="text-xs text-[#5B6675]">You can view these settings. Changing them needs pricing rights.</p>}
      {data.updated_by ? <p className="text-xs text-[#8A94A6]">Last changed by {data.updated_by}</p> : null}
    </div>
  )
}

export default function AdminShopPage() {
  const [tab, setTab] = useState<'orders' | 'settings'>('orders')
  const [status, setStatus] = useState('PAID')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin', 'shop', 'orders', status, query],
    queryFn: () => adminShopApi.orders({ status: status || undefined, search: query || undefined }),
    enabled: tab === 'orders',
  })
  const orders = data?.orders ?? []

  return (
    <div className="p-4 lg:p-6">
      <AdminPageHeader title="SHOP & SHIP" backHref="/admin/orders" />
      <div className="mb-4 flex gap-2 border-b border-[#E6E8EE]">
        {(['orders', 'settings'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${tab === t ? 'border-[#4043FF] text-[#4043FF]' : 'border-transparent text-[#5B6675]'}`}>
            {t === 'orders' ? 'Orders' : 'Settings'}
          </button>
        ))}
      </div>

      {tab === 'settings' ? <Settings /> : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {FILTERS.map(([value, label]) => (
              <button key={label} type="button" onClick={() => setStatus(value)} className={`rounded-full px-4 py-2 text-sm font-semibold ${status === value ? 'bg-[#4043FF] text-white' : 'border border-gray-300 bg-white text-[#5B6675]'}`}>
                {label}{value && data?.counts?.[value] ? ` (${data.counts[value]})` : ''}
              </button>
            ))}
            <form onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()) }} className="ml-auto flex gap-2">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Reference, name or email" className="h-10 w-64 rounded-lg border border-[#E6E8EE] px-3 text-sm" />
              <button type="submit" className="h-10 rounded-lg bg-gray-900 px-4 text-sm font-semibold text-white">Search</button>
            </form>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-[#E6E8EE] bg-white">
            {isLoading ? (
              <p className="p-6 text-sm text-[#5B6675]">Loading…</p>
            ) : error ? (
              <p className="p-6 text-sm text-red-600">Could not load orders.</p>
            ) : orders.length === 0 ? (
              <p className="p-6 text-sm text-[#5B6675]">No orders here.</p>
            ) : (
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-[#F7F8FB] text-xs font-bold uppercase text-[#5B6675]">
                  <tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Items</th><th className="px-4 py-3">Bought</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Total</th></tr>
                </thead>
                <tbody>
                  {orders.map((o) => {
                    const s = orderStatus(o.status)
                    const live = o.items.filter((i) => i.status !== 'REFUNDED')
                    const bought = live.filter((i) => i.status === 'PURCHASED' || i.status === 'RECEIVED').length
                    return (
                      <tr key={o.id} className="border-t border-[#EEF0F4] hover:bg-[#F7F8FB]">
                        <td className="px-4 py-3"><Link href={`/admin/shop/${o.id}`} className="font-bold text-[#4043FF] hover:underline">{o.reference}</Link><span className="block text-xs text-[#5B6675]">{shortDate(o.created_at)}</span></td>
                        <td className="px-4 py-3">{[o.user?.first_name, o.user?.last_name].filter(Boolean).join(' ') || o.delivery_name}<span className="block text-xs text-[#5B6675]">{o.user?.email}</span></td>
                        <td className="px-4 py-3 text-[#3A4654]">{o.items.length} · {Array.from(new Set(o.items.map((i) => i.store))).join(', ')}</td>
                        <td className="px-4 py-3 text-[#3A4654]">{bought} of {live.length}</td>
                        <td className="px-4 py-3"><StatusPill tone={s.tone}>{s.label}</StatusPill></td>
                        <td className="px-4 py-3 font-semibold">{naira(o.total_ngn)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  )
}
