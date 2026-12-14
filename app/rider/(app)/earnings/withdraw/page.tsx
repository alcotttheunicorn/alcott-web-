'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Landmark } from 'lucide-react'
import { BTN, CARD, Header, INPUT, Row } from '@/components/rider/ui'
import { useRider } from '@/components/rider/RiderProvider'
import { naira, riderApi, riderError, type Earnings } from '@/lib/rider/api'

export default function RiderWithdraw() {
  const router = useRouter()
  const { me, refreshMe, setToast } = useRider()
  const [data, setData] = useState<Earnings | null>(null)
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    riderApi.earnings().then((d) => { setData(d); setAmount(String(Math.floor(d.balance.available))) }).catch((e) => setError(riderError(e)))
  }, [])

  const value = Number(amount) || 0
  const fee = data?.next_withdrawal_fee ?? 0
  const available = data?.balance.available ?? 0
  const r = me?.rider
  const hasBank = Boolean(r?.bank_name && r?.account_number && r?.account_name)
  const pending = data?.payouts.some((p) => p.status === 'REQUESTED')

  const submit = async () => {
    setBusy(true)
    setError('')
    try {
      await riderApi.withdraw(value)
      await refreshMe()
      setToast(`Withdrawal of ${naira(value)} requested`)
      router.push('/rider/earnings')
    } catch (e) {
      setError(riderError(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-[100dvh] bg-[#F6F7FB]">
      <Header title="Withdraw" back="/rider/earnings" />
      <div className="space-y-3 p-4 pb-32">
        <div className={`${CARD} p-5 text-center`}><p className="text-sm text-[#7A8494]">Available</p><p className="text-[30px] font-extrabold">{naira(available)}</p></div>
        <label className="block text-sm font-semibold" htmlFor="amt">Amount to withdraw (₦)</label>
        <input id="amt" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" className={INPUT} />
        <div className="grid grid-cols-3 gap-2">
          {[10000, 20000].map((v) => <button key={v} type="button" onClick={() => setAmount(String(Math.min(v, Math.floor(available))))} className="h-10 rounded-xl border border-[#E6E8EE] bg-white text-sm font-semibold">{naira(v)}</button>)}
          <button type="button" onClick={() => setAmount(String(Math.floor(available)))} className="h-10 rounded-xl bg-[#EEF0FF] text-sm font-semibold text-[#3D47F2]">All</button>
        </div>
        <div className={`${CARD} flex items-center gap-3 p-4`}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF0FF]"><Landmark className="h-5 w-5 text-[#3D47F2]" /></span>
          <div className="min-w-0 flex-1">
            {hasBank ? <><p className="font-bold">{r?.bank_name} · ****{r?.account_number?.slice(-4)}</p><p className="text-[13px] text-[#5B6675]">{r?.account_name}</p></> : <p className="text-sm text-[#5B6675]">No payout account yet</p>}
          </div>
          <Link href="/rider/profile#bank" className="text-sm font-semibold text-[#3D47F2]">{hasBank ? 'Change' : 'Add'}</Link>
        </div>
        <div className={`${CARD} p-4`}>
          <Row label="Amount" value={naira(value)} />
          <Row label="Transfer fee" value={naira(fee)} />
          <Row label="You receive" value={naira(Math.max(0, value - fee))} strong />
          <Row label="Arrives" value="After Alcott sends it (usually same day)" />
        </div>
        <p className="text-[12px] text-[#7A8494]">Withdrawals are free once a week. Extra withdrawals cost {naira(100)}. Minimum {naira(data?.min_withdrawal ?? 1000)}.</p>
        {pending && <p className="rounded-xl bg-[#FFF3E0] px-3 py-2.5 text-sm text-[#B25E00]">You have a withdrawal waiting to be paid. You can request another once it's paid.</p>}
        {error && <p className="rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm text-[#C42820]">{error}</p>}
      </div>
      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-md border-t border-[#EEF0F4] bg-white p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <button type="button" className={BTN} disabled={busy || !hasBank || pending || value < (data?.min_withdrawal ?? 1000) || value > available} onClick={submit}>{busy ? 'Requesting…' : `Withdraw ${naira(value)}`}</button>
      </div>
    </div>
  )
}
