'use client'

import { useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Printer } from 'lucide-react'
import { UserAppLayout } from '@/components/layout/UserAppLayout'
import { getReceipt } from '@/lib/api/dashboard-api'
import { useAuth } from '@/hooks/use-auth'
import { CARD, longDate, naira } from '@/components/dashboard/ui'

const METHOD: Record<string, string> = { WALLET: 'Alcott wallet', CARD: 'Card (Paystack)', ADMIN_WALLET: 'Paid to Alcott' }
const TYPE: Record<string, string> = { FUNDING: 'Wallet top-up', SHIPMENT_PAYMENT: 'Payment', REFUND: 'Refund', WITHDRAWAL: 'Withdrawal' }

function ReceiptContent() {
  const { id } = useParams<{ id: string }>()
  const { isAuthenticated } = useAuth()
  const { data: r, isLoading, isError } = useQuery({ queryKey: ['receipt', id], queryFn: () => getReceipt(id), enabled: isAuthenticated && !!id })

  if (isLoading) return <p className="p-8 text-center text-[#5B6675]">Loading receipt…</p>
  if (isError || !r) return <p className="p-8 text-center text-[#5B6675]">Receipt not found.</p>

  const name = [r.customer.first_name, r.customer.last_name].filter(Boolean).join(' ') || r.customer.email
  const rows: [string, string][] = [
    ['Receipt number', r.receipt_number],
    ['Date', longDate(r.paid_at)],
    ['Type', TYPE[r.type] ?? r.type],
    ['Paid with', METHOD[r.payment_method] ?? r.payment_method],
  ]
  if (r.shipment) {
    if (r.shipment.tracking_id) rows.push(['Tracking number', r.shipment.tracking_id])
    rows.push(['Route', `${r.shipment.sender_city} → ${r.shipment.receiver_city}`])
    rows.push(['Weight', `${r.shipment.package_weight} kg`])
    if (r.shipment.insured && r.shipment.insurance_fee) rows.push(['Includes insurance', naira(r.shipment.insurance_fee)])
  }
  if (r.freight_quote) {
    rows.push(['Freight quote', `${r.freight_quote.reference} · ${r.freight_quote.mode === 'AIR' ? 'Air' : 'Sea'} freight`])
    rows.push(['Route', `${r.freight_quote.origin_address} → ${r.freight_quote.destination_address}`])
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 lg:py-8 print:p-0">
      <div className="mb-4 flex justify-end print:hidden">
        <button type="button" onClick={() => window.print()} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#3D47F2] px-5 text-sm font-bold text-white hover:bg-[#2A33D6]">
          <Printer size={16} aria-hidden="true" /> Print or save as PDF
        </button>
      </div>
      <article className={`${CARD} p-6 sm:p-8 print:border-0`}>
        <div className="flex items-start justify-between gap-4">
          <img src="/alcott-small.png" alt="Alcott" className="h-9 w-auto" />
          <div className="text-right text-xs text-[#5B6675]">
            <p className="font-bold text-[#14202E]">Alcott Courier &amp; Logistics Limited</p>
            <p>RC 1540786</p>
            <p>Suite 13, Departure Hall, Mobolaji Johnson Train Station, Yaba, Lagos</p>
            <p>info@alcott.com.ng · +234 906 000 7571</p>
          </div>
        </div>
        <h1 className="mt-8 text-2xl font-extrabold text-[#14202E]">Receipt</h1>
        <p className="mt-1 text-sm text-[#5B6675]">Issued to {name} · {r.customer.email}</p>
        <dl className="mt-6 divide-y divide-[#EEF0F5] border-y border-[#EEF0F5]">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-3 text-sm">
              <dt className="text-[#5B6675]">{k}</dt>
              <dd className="text-right font-semibold text-[#14202E]">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex items-center justify-between rounded-2xl bg-[#F3F5FF] px-5 py-4">
          <span className="font-semibold text-[#14202E]">{r.type === 'REFUND' ? 'Amount refunded' : 'Amount paid'}</span>
          <b className="text-2xl font-extrabold text-[#3D47F2]">{naira(r.amount)}</b>
        </div>
        {r.description && <p className="mt-4 text-xs text-[#5B6675]">{r.description}</p>}
      </article>
    </div>
  )
}

export default function ReceiptPage() {
  return (
    <UserAppLayout activeNav="wallet" contentBgClass="bg-[#F6F7FB]">
      <ReceiptContent />
    </UserAppLayout>
  )
}
