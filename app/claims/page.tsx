'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { UserAppLayout } from '@/components/layout/UserAppLayout'
import { CARD, EmptyRow, PageHeader, StatusPill, naira, shortDate } from '@/components/dashboard/ui'
import { CLAIM_TYPE_LABEL, listMyClaims } from '@/lib/api/admin-ops-api'
import { useAuth } from '@/hooks/use-auth'
import { CLAIM_STATUS } from '@/components/dashboard/claimStatus'


function ClaimsContent() {
  const { isAuthenticated } = useAuth()
  const { data = [], isLoading } = useQuery({ queryKey: ['claims'], queryFn: listMyClaims, enabled: isAuthenticated })
  return (
    <div className="mx-auto w-full max-w-[1000px] space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader
        title="Claims"
        subtitle="Report damage, loss, missing items or a late delivery."
        actions={<Link href="/claims/new" className="inline-flex h-11 items-center gap-2 self-start rounded-full bg-[#3D47F2] px-5 text-sm font-bold text-white hover:bg-[#2A33D6]"><Plus size={18} /> Report a problem</Link>}
      />
      <section className={`${CARD} overflow-hidden`}>
        {isLoading ? <EmptyRow>Loading…</EmptyRow> : data.length === 0 ? <EmptyRow>No claims. If something went wrong with a shipment, report it here.</EmptyRow> : (
          <ul className="divide-y divide-[#EEF0F5]">
            {data.map((c) => (
              <li key={c.id}>
                <Link href={`/claims/${c.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-[#F8F9FC]">
                  <span className="min-w-0">
                    <b className="block text-[#14202E]">{c.reference} · {CLAIM_TYPE_LABEL[c.type]}</b>
                    <span className="text-sm text-[#5B6675]">{c.shipment?.tracking_id || c.freight_quote?.reference || '—'} · {naira(c.amount_claimed)} · {shortDate(c.created_at)}</span>
                  </span>
                  <StatusPill tone={CLAIM_STATUS[c.status].tone}>{CLAIM_STATUS[c.status].label}</StatusPill>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export default function ClaimsPage() {
  return <UserAppLayout activeNav="claims" contentBgClass="bg-[#F6F7FB]"><ClaimsContent /></UserAppLayout>
}
