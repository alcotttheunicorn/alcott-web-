'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { UserAppLayout } from '@/components/layout/UserAppLayout'
import { CARD, EmptyRow, PageHeader, StatusPill, naira, shortDate } from '@/components/dashboard/ui'
import { orderStatus, shopApi } from '@/lib/api/shop-api'

function OrdersContent() {
  const { data, isLoading } = useQuery({ queryKey: ['shop', 'orders'], queryFn: shopApi.orders })
  const orders = data ?? []
  return (
    <div className="mx-auto w-full max-w-[1000px] space-y-5 px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader
        title="Shop & Ship orders"
        subtitle="Items we're buying and bringing to you."
        actions={<Link href="/shop" className="inline-flex h-11 items-center self-start rounded-full bg-[#3D47F2] px-5 text-sm font-bold text-white hover:bg-[#2A33D6]">Shop now</Link>}
      />
      <section className={`${CARD} overflow-hidden`}>
        {isLoading ? (
          <EmptyRow>Loading…</EmptyRow>
        ) : orders.length === 0 ? (
          <EmptyRow>No orders yet. Search a store, add items to your cart and pay in naira.</EmptyRow>
        ) : (
          <ul className="divide-y divide-[#E6E8EE]">
            {orders.map((o) => {
              const s = orderStatus(o.status)
              return (
                <li key={o.id}>
                  <Link href={`/shop/orders/${o.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-[#F8F9FC]">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-[#14202E]">{o.reference}</p>
                      <p className="truncate text-sm text-[#5B6675]">
                        {o.items.length} item{o.items.length === 1 ? '' : 's'} · {Array.from(new Set(o.items.map((i) => i.store))).join(', ')} · {shortDate(o.created_at)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{naira(o.total_ngn)}</p>
                      <StatusPill tone={s.tone}>{s.label}</StatusPill>
                    </div>
                    <ChevronRight size={18} className="text-[#5B6675]" aria-hidden="true" />
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}

export default function ShopOrdersPage() {
  return (
    <UserAppLayout activeNav="shop">
      <OrdersContent />
    </UserAppLayout>
  )
}
