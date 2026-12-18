'use client'

import Link from 'next/link'
import { Suspense } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Check, CircleCheck } from 'lucide-react'
import { UserAppLayout } from '@/components/layout/UserAppLayout'
import { CARD, PageHeader, StatusPill, longDate, naira } from '@/components/dashboard/ui'
import { ORDER_STEPS, money, orderStatus, shopApi } from '@/lib/api/shop-api'

const ITEM_LABEL: Record<string, string> = { PENDING: 'Waiting to buy', PURCHASED: 'Bought', RECEIVED: 'At our hub', UNAVAILABLE: 'Not available', REFUNDED: 'Refunded' }

function OrderContent() {
  const { id } = useParams<{ id: string }>()
  const fresh = useSearchParams().get('new') === '1'
  const { data: o, isLoading, isError } = useQuery({ queryKey: ['shop', 'order', id], queryFn: () => shopApi.order(id), refetchInterval: 60_000 })

  if (isLoading) return <div className="p-8 text-center text-sm text-[#5B6675]">Loading…</div>
  if (isError || !o) return <div className="p-8 text-center text-sm text-[#B42318]">We couldn&apos;t find this order.</div>

  const s = orderStatus(o.status)
  const at = ORDER_STEPS.findIndex(([k]) => k === o.status)

  return (
    <div className="mx-auto w-full max-w-[1000px] space-y-5 px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader title={`Order ${o.reference}`} subtitle={`Placed ${longDate(o.created_at)}`} actions={<StatusPill tone={s.tone}>{s.label}</StatusPill>} />

      {fresh ? (
        <div className="flex items-start gap-3 rounded-[20px] bg-[#E6F4EC] p-4 text-[#1E6B3C]" role="status">
          <CircleCheck size={22} className="flex-none" aria-hidden="true" />
          <p className="text-sm"><b>Payment received.</b> We&apos;ll buy your items and message you at every step.</p>
        </div>
      ) : null}

      {o.status !== 'CANCELLED' ? (
        <section className={`${CARD} p-5`}>
          <h2 className="mb-4 text-base font-bold">Progress</h2>
          <ol className="grid gap-3 sm:grid-cols-7">
            {ORDER_STEPS.map(([k, label], i) => {
              const done = i <= at
              return (
                <li key={k} className="flex items-center gap-2 sm:flex-col sm:items-start">
                  <span className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs font-bold ${done ? 'bg-[#3D47F2] text-white' : 'bg-[#F1F3F7] text-[#5B6675]'}`}>
                    {done ? <Check size={14} aria-hidden="true" /> : i + 1}
                  </span>
                  <span className={`text-xs font-semibold ${done ? 'text-[#14202E]' : 'text-[#5B6675]'}`}>{label}</span>
                </li>
              )
            })}
          </ol>
        </section>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className={`${CARD} overflow-hidden`}>
          <h2 className="border-b border-[#E6E8EE] px-5 py-3 text-base font-bold">Items</h2>
          <ul className="divide-y divide-[#E6E8EE]">
            {o.items.map((i) => (
              <li key={i.id} className="flex gap-3 px-5 py-4">
                <div className="flex h-16 w-16 flex-none items-center justify-center rounded-xl border border-[#E6E8EE] bg-[#F8F9FC] p-1">
                  {i.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={i.image} alt="" className="h-full w-full object-contain" />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#5B6675]">{i.store}</p>
                  <p className="line-clamp-2 text-sm font-semibold">{i.title}</p>
                  <p className="text-xs text-[#5B6675]">{i.quantity} × {money(i.unit_price, i.currency)}{i.note ? ` · ${i.note}` : ''}</p>
                  <p className="mt-1 text-xs font-bold text-[#3D47F2]">
                    {ITEM_LABEL[i.status]}{i.status === 'REFUNDED' && i.refund_ngn ? `: ${naira(i.refund_ngn)} to your wallet` : ''}
                  </p>
                </div>
                <p className="text-sm font-bold">{naira(i.price_ngn)}</p>
              </li>
            ))}
          </ul>
        </section>

        <aside className="space-y-5">
          <section className={`${CARD} p-5`}>
            <h2 className="mb-3 text-base font-bold">Payment</h2>
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between"><dt>Items</dt><dd>{naira(o.items_ngn)}</dd></div>
              {o.tax_ngn ? <div className="flex justify-between"><dt>US sales tax</dt><dd>{naira(o.tax_ngn)}</dd></div> : null}
              {o.shipping_lines.map((l) => <div key={l.region} className="flex justify-between"><dt>Shipping from {l.label}</dt><dd>{naira(l.price_ngn)}</dd></div>)}
              {o.duty_ngn ? <div className="flex justify-between"><dt>Customs duty</dt><dd>{naira(o.duty_ngn)}</dd></div> : null}
              <div className="flex justify-between"><dt>Service fee</dt><dd>{naira(o.fee_ngn)}</dd></div>
              <div className="flex justify-between border-t border-[#E6E8EE] pt-2 font-bold"><dt>Paid</dt><dd>{naira(o.total_ngn)}</dd></div>
              {o.refunded_ngn ? <div className="flex justify-between text-[#1E6B3C]"><dt>Refunded to wallet</dt><dd>{naira(o.refunded_ngn)}</dd></div> : null}
            </dl>
          </section>
          <section className={`${CARD} p-5 text-sm`}>
            <h2 className="mb-2 text-base font-bold">Delivery</h2>
            <p className="font-semibold">{o.delivery_name}</p>
            <p>{o.delivery_phone}</p>
            <p className="text-[#5B6675]">{o.delivery_address}</p>
          </section>
          {o.events?.length ? (
            <section className={`${CARD} p-5`}>
              <h2 className="mb-3 text-base font-bold">Updates</h2>
              <ol className="space-y-3">
                {o.events.slice().reverse().map((e, n) => (
                  <li key={n} className="text-sm">
                    <p className="font-semibold">{e.label ?? e.status}</p>
                    {e.note ? <p className="text-[#5B6675]">{e.note}</p> : null}
                    <p className="text-xs text-[#5B6675]">{longDate(e.created_at)}</p>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
          <p className="text-center text-xs text-[#5B6675]">Questions? <Link href="/inbox" className="font-semibold text-[#3D47F2] underline">Message us</Link> with your order number.</p>
        </aside>
      </div>
    </div>
  )
}

export default function ShopOrderPage() {
  return (
    <UserAppLayout activeNav="shop">
      <Suspense fallback={null}>
        <OrderContent />
      </Suspense>
    </UserAppLayout>
  )
}
