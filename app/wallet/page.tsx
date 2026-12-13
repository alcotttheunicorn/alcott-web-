'use client'

import Link from 'next/link'
import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { UserAppLayout } from '@/components/layout/UserAppLayout'
import { useTransactions, useWalletBalance } from '@/hooks/use-wallet'
import { useAddresses } from '@/hooks/use-dashboard'
import { AddressBook } from '@/components/dashboard/AddressBook'
import { DocumentsList } from '@/components/dashboard/DocumentsList'
import { CARD, EmptyRow, PageHeader, StatusPill, Tabs, naira, shortDate } from '@/components/dashboard/ui'
import type { Transaction } from '@/lib/api/types'

type Tab = 'wallet' | 'documents' | 'addresses'

const TX_LABEL: Record<string, string> = {
  FUNDING: 'Wallet top-up',
  SHIPMENT_PAYMENT: 'Payment',
  REFUND: 'Refund',
  WITHDRAWAL: 'Withdrawal',
}

function BalanceCard() {
  const { data: balance, isLoading } = useWalletBalance()
  return (
    <div className="relative overflow-hidden rounded-[20px] bg-[#3D47F2] p-6 text-white">
      <div aria-hidden="true" className="absolute -bottom-16 -right-10 h-44 w-44 rounded-full bg-[#E5332A]" />
      <p className="relative text-sm text-[#DDE0FF]">Wallet balance</p>
      <p className="relative mt-1 text-4xl font-extrabold">{isLoading ? '…' : naira(Number(balance) || 0)}</p>
      <Link href="/topup" className="relative mt-5 inline-flex h-11 items-center rounded-full bg-white px-6 font-bold text-[#3D47F2] hover:bg-[#EEF0FF]">Top up</Link>
      <p className="relative mt-3 text-xs text-[#DDE0FF]">Pay for shipments and freight quotes in one tap.</p>
    </div>
  )
}

function SavedAddressesPreview({ onManage }: { onManage: () => void }) {
  const { data = [] } = useAddresses()
  return (
    <div className={`${CARD} p-5`}>
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-[#14202E]">Saved addresses</h2>
        <button type="button" onClick={onManage} className="text-sm font-bold text-[#3D47F2] hover:underline">Manage</button>
      </div>
      {data.length === 0 ? (
        <p className="mt-3 text-sm text-[#5B6675]">No saved addresses yet.</p>
      ) : (
        <dl className="mt-3 divide-y divide-[#EEF0F5]">
          {data.slice(0, 4).map((a) => (
            <div key={a.id} className="grid grid-cols-[90px_1fr] gap-3 py-2.5 text-sm">
              <dt className="truncate font-bold text-[#14202E]">{a.label}</dt>
              <dd className="truncate text-[#3A4654]">{a.address}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

function TransactionsTable() {
  const { data = [], isLoading } = useTransactions(1, 20)
  const list = data as Transaction[]
  return (
    <section className={`${CARD} overflow-hidden`} aria-labelledby="tx-heading">
      <div className="flex items-center justify-between px-5 py-4">
        <h2 id="tx-heading" className="text-lg font-bold text-[#14202E]">Transactions</h2>
        <Link href="/transactions" className="text-sm font-bold text-[#3D47F2] hover:underline">See all</Link>
      </div>
      {isLoading ? (
        <EmptyRow>Loading…</EmptyRow>
      ) : list.length === 0 ? (
        <EmptyRow>No transactions yet.</EmptyRow>
      ) : (
        <ul className="divide-y divide-[#EEF0F5] border-t border-[#EEF0F5]">
          {list.map((t, i) => {
            const credit = t.type === 'FUNDING' || t.type === 'REFUND'
            const status = String(t.status || '')
            return (
              <li key={t.id ?? i} className="flex items-center justify-between gap-4 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#14202E]">{TX_LABEL[String(t.type)] ?? t.title ?? 'Transaction'}</p>
                  <p className="truncate text-xs text-[#5B6675]">{t.description || ''} {t.created_at ? `· ${shortDate(t.created_at)}` : ''}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={`font-bold ${credit ? 'text-[#1E7A43]' : 'text-[#14202E]'}`}>{credit ? '+' : '−'}{naira(Number(t.amount) || 0)}</p>
                  {status && status !== 'SUCCESSFUL' && (
                    <StatusPill tone={status === 'FAILED' ? 'red' : 'orange'}>{status.toLowerCase()}</StatusPill>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function WalletContent() {
  const router = useRouter()
  const params = useSearchParams()
  const initial = (params.get('tab') as Tab) || 'wallet'
  const [tab, setTab] = useState<Tab>(['wallet', 'documents', 'addresses'].includes(initial) ? initial : 'wallet')

  useEffect(() => {
    const t = params.get('tab') as Tab | null
    if (t && t !== tab && ['wallet', 'documents', 'addresses'].includes(t)) setTab(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  const changeTab = (t: Tab) => {
    setTab(t)
    router.replace(`/wallet?tab=${t}`, { scroll: false })
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader
        title="Wallet and documents"
        actions={
          <div className="flex items-center gap-3">
            <Tabs label="Sections" value={tab} onChange={changeTab} options={[['wallet', 'Wallet'], ['documents', 'Documents'], ['addresses', 'Address book']]} />
            <Link href="/settings" className="hidden text-sm font-semibold text-[#5B6675] hover:text-[#3D47F2] sm:inline">Settings</Link>
          </div>
        }
      />
      {tab === 'wallet' && (
        <div className="grid items-start gap-6 lg:grid-cols-[380px_1fr]">
          <div className="space-y-6">
            <BalanceCard />
            <SavedAddressesPreview onManage={() => changeTab('addresses')} />
          </div>
          <TransactionsTable />
        </div>
      )}
      {tab === 'documents' && (
        <div className="grid items-start gap-6 lg:grid-cols-[380px_1fr]">
          <BalanceCard />
          <DocumentsList />
        </div>
      )}
      {tab === 'addresses' && <AddressBook />}
    </div>
  )
}

export default function WalletPage() {
  return (
    <UserAppLayout activeNav="wallet" contentBgClass="bg-[#F6F7FB]">
      <Suspense fallback={null}>
        <WalletContent />
      </Suspense>
    </UserAppLayout>
  )
}
