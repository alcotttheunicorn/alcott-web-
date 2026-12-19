'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Minus, Plus, Trash2 } from 'lucide-react'
import { UserAppLayout } from '@/components/layout/UserAppLayout'
import { CARD, PageHeader, naira } from '@/components/dashboard/ui'
import { PasteLink } from '@/components/shop/paste-link'
import { LocationAutocompleteInput } from '@/components/ui/location-autocomplete-input'
import { useWalletBalance } from '@/hooks/use-wallet'
import { useProfile } from '@/hooks/use-profile'
import { listAddresses } from '@/lib/api/dashboard-api'
import { errorText, money, shopApi, type CartItem, type ShopQuote } from '@/lib/api/shop-api'

const REGION_NAME: Record<string, string> = { US: 'United States', UK: 'United Kingdom', CN: 'China' }

function CartLine({ item, onChange }: { item: CartItem; onChange: () => void }) {
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(item.note ?? '')
  const save = async (p: { quantity?: number; note?: string | null }) => {
    setBusy(true)
    try {
      await shopApi.update(item.id, p)
      onChange()
    } finally {
      setBusy(false)
    }
  }
  const remove = async () => {
    setBusy(true)
    try {
      await shopApi.remove(item.id)
      onChange()
    } finally {
      setBusy(false)
    }
  }
  return (
    <li className="flex gap-3 px-4 py-4 sm:px-5">
      <div className="flex h-20 w-20 flex-none items-center justify-center rounded-xl border border-[#E6E8EE] bg-[#F8F9FC] p-1.5">
        {item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image} alt="" className="h-full w-full object-contain" />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-wide text-[#5B6675]">{item.store}</p>
        <p className="line-clamp-2 text-sm font-semibold text-[#14202E]">{item.title}</p>
        <p className="mt-0.5 text-sm text-[#14202E]">{money(item.unit_price, item.currency)} each · about {item.weight_kg} kg</p>
        {item.source === 'LINK_TYPED' ? <p className="mt-0.5 text-xs text-[#8A5300]">Price you typed. We check it on {item.store}&apos;s website before buying.</p> : null}
        <label className="sr-only" htmlFor={`note-${item.id}`}>Size, colour or model</label>
        <input
          id={`note-${item.id}`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => note !== (item.note ?? '') && save({ note: note.trim() || null })}
          maxLength={300}
          placeholder="Size, colour or model"
          className="mt-2 h-9 w-full max-w-sm rounded-lg border border-[#E6E8EE] px-2.5 text-sm outline-none focus:border-[#3D47F2]"
        />
        <div className="mt-2 flex items-center gap-2">
          <button type="button" aria-label="One less" disabled={busy || item.quantity <= 1} onClick={() => save({ quantity: item.quantity - 1 })} className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E6E8EE] disabled:opacity-40"><Minus size={14} /></button>
          <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
          <button type="button" aria-label="One more" disabled={busy || item.quantity >= 20} onClick={() => save({ quantity: item.quantity + 1 })} className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E6E8EE] disabled:opacity-40"><Plus size={14} /></button>
          <button type="button" onClick={remove} disabled={busy} className="ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold text-[#B42318] hover:bg-[#FDECEA]"><Trash2 size={14} aria-hidden="true" /> Remove</button>
        </div>
      </div>
    </li>
  )
}

function CartContent() {
  const router = useRouter()
  const qc = useQueryClient()
  const cart = useQuery({ queryKey: ['shop', 'cart'], queryFn: shopApi.cart })
  const addresses = useQuery({ queryKey: ['addresses'], queryFn: listAddresses })
  const wallet = useWalletBalance()
  const { profile } = useProfile()

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [quote, setQuote] = useState<ShopQuote | null>(null)
  const [busy, setBusy] = useState<'' | 'quote' | 'pay'>('')
  const [error, setError] = useState('')

  // Prefill from the default saved address, else the profile.
  useEffect(() => {
    if (address || !addresses.data) return
    const d = addresses.data.find((a) => a.is_default) ?? addresses.data[0]
    if (d) {
      setName(d.contact_name)
      setPhone(d.phone_number)
      setAddress(d.address)
    } else if (profile) {
      setName([profile.first_name, profile.last_name].filter(Boolean).join(' '))
      setPhone(profile.phone_number ?? '')
    }
  }, [addresses.data, profile]) // eslint-disable-line react-hooks/exhaustive-deps

  const items = cart.data ?? []
  const groups = useMemo(() => {
    const g: Record<string, CartItem[]> = {}
    for (const i of items) (g[i.region] ||= []).push(i)
    return Object.entries(g)
  }, [items])

  // Any change to the cart or address means the total must be worked out again.
  const cartKey = items.map((i) => `${i.id}:${i.quantity}`).join('|')
  useEffect(() => setQuote(null), [cartKey, address])

  const refresh = () => qc.invalidateQueries({ queryKey: ['shop', 'cart'] })

  const getTotal = async () => {
    setBusy('quote')
    setError('')
    try {
      setQuote(await shopApi.quote(address.trim()))
    } catch (e) {
      setError(errorText(e, "We couldn't work out the total. Please try again."))
    } finally {
      setBusy('')
    }
  }

  const pay = async () => {
    if (!quote) return
    setBusy('pay')
    setError('')
    try {
      const order = await shopApi.checkout({ delivery_name: name.trim(), delivery_phone: phone.trim(), delivery_address: address.trim(), expected_total: quote.total_ngn })
      qc.invalidateQueries({ queryKey: ['shop'] })
      qc.invalidateQueries({ queryKey: ['wallet'] })
      router.push(`/shop/orders/${order.id}?new=1`)
    } catch (e) {
      const err = e as { response?: { status?: number } }
      if (err.response?.status === 409) {
        setError('Prices or rates changed. Here is the new total.')
        try { setQuote(await shopApi.quote(address.trim())) } catch { setQuote(null) }
      } else {
        setError(errorText(e, "Payment didn't go through. Please try again."))
      }
    } finally {
      setBusy('')
    }
  }

  const balance = typeof wallet.data === 'number' ? wallet.data : Number(wallet.data ?? 0)
  const short = quote ? Math.max(0, quote.total_ngn - balance) : 0
  const canQuote = items.length > 0 && address.trim().length >= 8
  const canPay = quote && !short && name.trim().length >= 2 && phone.replace(/\D/g, '').length >= 10

  return (
    <div className="mx-auto w-full max-w-[1100px] space-y-5 px-4 py-6 sm:px-6 lg:py-8">
      <PageHeader title="Your cart" subtitle="Check sizes and colours, then pay once in naira." actions={<Link href="/shop" className="inline-flex h-11 items-center self-start rounded-full border border-[#E6E8EE] bg-white px-4 text-sm font-bold hover:bg-[#F1F3F7]">Keep shopping</Link>} />

      <section className={`${CARD} p-4 sm:p-5`} aria-label="Add from any store">
        <p className="mb-2 text-sm font-semibold text-[#14202E]">Add an item from any online store</p>
        <PasteLink onAdded={() => refresh()} />
      </section>

      {cart.isLoading ? (
        <div className={`${CARD} p-8 text-center text-sm text-[#5B6675]`}>Loading…</div>
      ) : items.length === 0 ? (
        <div className={`${CARD} p-8 text-center`}>
          <p className="font-bold text-[#14202E]">Your cart is empty</p>
          <Link href="/shop" className="mt-3 inline-flex h-11 items-center rounded-full bg-[#3D47F2] px-5 text-sm font-bold text-white">Start shopping</Link>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-4">
            {groups.map(([region, list]) => (
              <section key={region} className={`${CARD} overflow-hidden`}>
                <h2 className="border-b border-[#E6E8EE] bg-[#F8F9FC] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#5B6675]">From {REGION_NAME[region]}</h2>
                <ul className="divide-y divide-[#E6E8EE]">
                  {list.map((i) => <CartLine key={i.id} item={i} onChange={refresh} />)}
                </ul>
              </section>
            ))}
          </div>

          <aside className="space-y-4">
            <section className={`${CARD} space-y-3 p-5`}>
              <h2 className="text-base font-bold text-[#14202E]">Deliver to</h2>
              {addresses.data && addresses.data.length > 1 ? (
                <select
                  aria-label="Saved addresses"
                  className="h-11 w-full rounded-xl border border-[#E6E8EE] bg-white px-3 text-sm"
                  onChange={(e) => {
                    const a = addresses.data?.find((x) => x.id === e.target.value)
                    if (a) { setName(a.contact_name); setPhone(a.phone_number); setAddress(a.address) }
                  }}
                  defaultValue=""
                >
                  <option value="" disabled>Choose a saved address</option>
                  {addresses.data.map((a) => <option key={a.id} value={a.id}>{a.label} · {a.address}</option>)}
                </select>
              ) : null}
              <label className="block text-sm font-semibold" htmlFor="d-name">Receiver&apos;s name</label>
              <input id="d-name" value={name} onChange={(e) => setName(e.target.value)} className="h-11 w-full rounded-xl border border-[#E6E8EE] px-3 text-sm outline-none focus:border-[#3D47F2]" />
              <label className="block text-sm font-semibold" htmlFor="d-phone">Phone number</label>
              <input id="d-phone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" className="h-11 w-full rounded-xl border border-[#E6E8EE] px-3 text-sm outline-none focus:border-[#3D47F2]" />
              <span className="block text-sm font-semibold">Address in Nigeria</span>
              <LocationAutocompleteInput value={address} onChange={setAddress} country="ng" placeholder="Street, area, city" className="h-11 w-full rounded-xl border border-[#E6E8EE] px-3 text-sm outline-none focus:border-[#3D47F2]" />
            </section>

            <section className={`${CARD} space-y-3 p-5`}>
              <h2 className="text-base font-bold text-[#14202E]">Total</h2>
              {!quote ? (
                <button type="button" onClick={getTotal} disabled={!canQuote || busy !== ''} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#14202E] font-bold text-white disabled:opacity-50">
                  {busy === 'quote' ? <Loader2 size={18} className="animate-spin" /> : null} Work out my total
                </button>
              ) : (
                <>
                  <dl className="space-y-1.5 text-sm">
                    <div className="flex justify-between"><dt>Items</dt><dd>{naira(quote.items_ngn)}</dd></div>
                    {quote.tax_ngn ? <div className="flex justify-between"><dt>US sales tax ({quote.rates.us_tax_pct}%)</dt><dd>{naira(quote.tax_ngn)}</dd></div> : null}
                    {quote.shipping_lines.map((l) => (
                      <div key={l.region} className="flex justify-between"><dt>Shipping from {l.label} ({l.weight_kg} kg)</dt><dd>{naira(l.price_ngn)}</dd></div>
                    ))}
                    {quote.duty_ngn ? <div className="flex justify-between"><dt>Customs duty</dt><dd>{naira(quote.duty_ngn)}</dd></div> : null}
                    <div className="flex justify-between"><dt>Service fee ({quote.rates.fee_pct}%, min {naira(quote.rates.min_fee_ngn)})</dt><dd>{naira(quote.fee_ngn)}</dd></div>
                    <div className="flex justify-between border-t border-[#E6E8EE] pt-2 text-base font-bold"><dt>Total</dt><dd>{naira(quote.total_ngn)}</dd></div>
                  </dl>
                  <p className="text-xs text-[#5B6675]">Weights are estimates. The service fee covers buying your items and the store&apos;s delivery to our hub.</p>
                  <p className="text-sm">Wallet balance: <b>{naira(balance)}</b></p>
                  {short ? (
                    <Link href="/topup" className="flex h-12 w-full items-center justify-center rounded-full bg-[#3D47F2] font-bold text-white">Top up {naira(short)} to pay</Link>
                  ) : (
                    <button type="button" onClick={pay} disabled={!canPay || busy !== ''} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#3D47F2] font-bold text-white hover:bg-[#2A33D6] disabled:opacity-50">
                      {busy === 'pay' ? <Loader2 size={18} className="animate-spin" /> : null} Pay {naira(quote.total_ngn)} from wallet
                    </button>
                  )}
                </>
              )}
              {error ? <p className="rounded-xl bg-[#FDECEA] px-3 py-2 text-sm text-[#B42318]" role="alert">{error}</p> : null}
            </section>
          </aside>
        </div>
      )}
    </div>
  )
}

export default function CartPage() {
  return (
    <UserAppLayout activeNav="shop">
      <CartContent />
    </UserAppLayout>
  )
}
