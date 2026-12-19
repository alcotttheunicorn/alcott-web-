'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { adminListFreightQuotes } from '@/lib/api/dashboard-api'
import { StatusPill, naira, quoteStatus, shortDate } from '@/components/dashboard/ui'

const FILTERS: [string, string][] = [['REQUESTED', 'To price'], ['QUOTED', 'Quoted'], ['ACCEPTED', 'Accepted'], ['PAID', 'Paid'], ['', 'All']]

export default function AdminFreightQuotesPage() {
  const [status, setStatus] = useState('REQUESTED')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin', 'freight-quotes', status, query],
    queryFn: () => adminListFreightQuotes({ status: status || undefined, search: query || undefined, limit: 50 }),
  })
  const quotes = data?.data ?? []

  return (
    <div className="p-4 lg:p-6">
      <AdminPageHeader title="FREIGHT QUOTES" backHref="/admin/orders" />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map(([value, label]) => (
          <button key={label} type="button" onClick={() => setStatus(value)} className={`rounded-full px-4 py-2 text-sm font-semibold ${status === value ? 'bg-[#4043FF] text-white' : 'border border-gray-300 bg-white text-[#5B6675]'}`}>
            {label}
          </button>
        ))}
        <form onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()) }} className="ml-auto flex gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Reference, address or email" className="h-10 w-64 rounded-lg border border-[#E6E8EE] px-3 text-sm" />
          <button type="submit" className="h-10 rounded-lg bg-gray-900 px-4 text-sm font-semibold text-white">Search</button>
        </form>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-[#E6E8EE] bg-white">
        {isLoading ? (
          <p className="p-6 text-sm text-[#5B6675]">Loading…</p>
        ) : error ? (
          <p className="p-6 text-sm text-red-600">Could not load freight quotes.</p>
        ) : quotes.length === 0 ? (
          <p className="p-6 text-sm text-[#5B6675]">No freight quotes here.</p>
        ) : (
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-[#F7F8FB] text-xs font-bold uppercase text-[#5B6675]">
              <tr><th className="px-4 py-3">Reference</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Route</th><th className="px-4 py-3">Cargo</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Price</th></tr>
            </thead>
            <tbody>
              {quotes.map((q) => {
                const s = quoteStatus(q.status)
                return (
                  <tr key={q.id} className="border-t border-[#EEF0F4] hover:bg-[#F7F8FB]">
                    <td className="px-4 py-3"><Link href={`/admin/freight-quotes/${q.id}`} className="font-bold text-[#4043FF] hover:underline">{q.reference}</Link><span className="block text-xs text-[#5B6675]">{shortDate(q.created_at)}</span></td>
                    <td className="px-4 py-3">{[q.user?.first_name, q.user?.last_name].filter(Boolean).join(' ') || '—'}<span className="block text-xs text-[#5B6675]">{q.user?.email}</span></td>
                    <td className="max-w-[260px] px-4 py-3 text-[#3A4654]"><span className="line-clamp-2">{q.origin_address} → {q.destination_address}</span></td>
                    <td className="px-4 py-3 text-[#3A4654]">{q.mode === 'AIR' ? 'Air' : `Sea · ${q.load_type}`}<span className="block text-xs text-[#5B6675]">{q.gross_weight_kg} kg{q.volume_cbm ? ` · ${q.volume_cbm} CBM` : ''}{q.containers ? ` · ${q.containers} cntr` : ''}</span></td>
                    <td className="px-4 py-3"><StatusPill tone={s.tone}>{s.label}</StatusPill></td>
                    <td className="px-4 py-3 font-semibold">{q.quoted_amount ? naira(q.quoted_amount) : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
