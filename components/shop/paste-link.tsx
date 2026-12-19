'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ExternalLink, Link2, Loader2, Minus, Plus, ShoppingBag, X } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { errorText, shopApi, type LinkInfo, type ShopRegion } from '@/lib/api/shop-api'
import { roughNaira } from '@/components/shop/storefront'

const REGIONS: { code: ShopRegion; label: string; currency: string }[] = [
  { code: 'US', label: 'United States', currency: 'USD' },
  { code: 'UK', label: 'United Kingdom', currency: 'GBP' },
  { code: 'CN', label: 'China', currency: 'USD' },
]
const SYMBOL: Record<string, string> = { USD: '$', GBP: '£' }

/**
 * "Paste a link": the customer copies a product's address from any online store
 * and we add it to their Shop & Ship cart.
 */
export function PasteLink({
  variant = 'light',
  placeholder = 'Paste a product link from any store, e.g. https://www.nike.com/t/…',
  rates,
  onAdded,
  initialUrl = '',
  autoRead = false,
}: {
  variant?: 'light' | 'dark'
  placeholder?: string
  rates?: { USD: number | null; GBP: number | null }
  onAdded?: (message: string) => void
  initialUrl?: string
  // Read the initial link straight away (after signing in with a pasted link).
  autoRead?: boolean
}) {
  const router = useRouter()
  const { isAuthenticated } = useAuth()
  const [url, setUrl] = useState(initialUrl)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState<LinkInfo | null>(null)

  const read = async (e?: FormEvent) => {
    e?.preventDefault()
    const link = url.trim()
    if (!link) return
    if (!isAuthenticated) {
      router.push(`/lets-get-you-in?redirect=${encodeURIComponent(`/shop?link=${encodeURIComponent(link)}`)}`)
      return
    }
    setBusy(true)
    setError('')
    try {
      setInfo(await shopApi.readLink(link))
    } catch (err) {
      setError(errorText(err, "We couldn't open that link. Please check it and try again."))
    } finally {
      setBusy(false)
    }
  }

  const started = useRef(false)
  useEffect(() => {
    if (autoRead && initialUrl && isAuthenticated && !started.current) {
      started.current = true
      read()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRead, initialUrl, isAuthenticated])

  const dark = variant === 'dark'
  return (
    <>
      <form onSubmit={read} className="flex w-full gap-2">
        <label htmlFor={`link-${variant}`} className="sr-only">Product link</label>
        <div className="relative flex-1">
          <Link2 size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#5B6675]" aria-hidden="true" />
          <input
            id={`link-${variant}`}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            inputMode="url"
            autoComplete="off"
            placeholder={placeholder}
            className={`h-12 w-full rounded-full pl-11 pr-4 text-[15px] outline-none ${dark ? 'bg-white/10 text-white placeholder:text-white/50 ring-1 ring-white/20 focus:ring-white/50' : 'border border-[#E6E8EE] bg-white text-[#14202E] focus:border-[#3D47F2] focus:ring-4 focus:ring-[#3D47F2]/10'}`}
          />
        </div>
        <button type="submit" disabled={busy || !url.trim()} className={`flex h-12 items-center gap-2 rounded-full px-5 font-semibold disabled:opacity-60 ${dark ? 'bg-white text-[#14202E] hover:bg-white/90' : 'bg-[#14202E] text-white hover:bg-[#3D47F2]'}`}>
          {busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null} Add
        </button>
      </form>
      {error ? <p className={`mt-2 text-sm ${dark ? 'text-[#FFB4AB]' : 'text-[#B42318]'}`} role="alert">{error}</p> : null}
      {info ? (
        <LinkSheet
          info={info}
          rates={rates}
          onClose={() => setInfo(null)}
          onAdded={(m) => {
            setInfo(null)
            setUrl('')
            onAdded?.(m)
          }}
        />
      ) : null}
    </>
  )
}

/** Checks what we read from the link, lets the customer fill gaps, then adds it to the cart. */
export function LinkSheet({ info, rates, onClose, onAdded }: { info: LinkInfo; rates?: { USD: number | null; GBP: number | null }; onClose: () => void; onAdded: (message: string) => void }) {
  const qc = useQueryClient()
  const [region, setRegion] = useState<ShopRegion>(info.region)
  const [title, setTitle] = useState(info.title || '')
  const [price, setPrice] = useState(info.price ? String(info.price) : '')
  const [note, setNote] = useState('')
  const [qty, setQty] = useState(1)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const currency = REGIONS.find((r) => r.code === region)?.currency ?? 'USD'
  const amount = Number(price)
  const naira = amount > 0 ? roughNaira(amount, currency, rates) : null
  const typed = !info.price || region !== info.region || amount !== info.price

  const add = async () => {
    if (title.trim().length < 3) return setError('Please type the name of the item.')
    if (!(amount > 0)) return setError(`Please type the price shown on ${info.store}'s website.`)
    setBusy(true)
    setError('')
    try {
      await shopApi.addLink({ url: info.url, region, store: info.store, title: title.trim(), price: amount, image: info.image, quantity: qty, note: note.trim() || undefined })
      qc.invalidateQueries({ queryKey: ['shop', 'cart'] })
      onAdded('Added to your cart')
    } catch (e) {
      setError(errorText(e, "Couldn't add this item. Please try again."))
    } finally {
      setBusy(false)
    }
  }

  const field = 'mt-1.5 h-12 w-full rounded-xl border border-[#E6E8EE] px-3.5 text-sm outline-none focus:border-[#3D47F2] focus:ring-4 focus:ring-[#3D47F2]/10'
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#14202E]/50 backdrop-blur-[2px] sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="link-title" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]" onClick={(e) => e.stopPropagation()}>
        <div className="grid sm:grid-cols-2">
          <div className="relative flex min-h-48 items-center justify-center bg-[#F8F9FC] p-6 sm:rounded-l-[28px]">
            {info.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={info.image} alt="" className="max-h-80 w-full object-contain" />
            ) : (
              <div className="text-center text-sm text-[#5B6675]">
                <Link2 size={28} className="mx-auto mb-2 text-[#9AA3B2]" aria-hidden="true" />
                No photo from {info.store}
              </div>
            )}
          </div>
          <div className="flex flex-col p-6">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#5B6675]">From {info.store}</p>
              <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-[#5B6675] hover:bg-[#F1F3F7]"><X size={20} /></button>
            </div>
            <h2 id="link-title" className="mt-1 text-lg font-bold text-[#14202E]">Check the item</h2>
            {!info.price ? (
              <p className="mt-3 flex gap-2 rounded-xl bg-[#FFF6E5] px-3 py-2.5 text-sm text-[#8A5300]">
                <AlertTriangle size={16} className="mt-0.5 flex-none" aria-hidden="true" />
                {info.page_currency && !['USD', 'GBP'].includes(info.page_currency)
                  ? `${info.store} showed a price in ${info.page_currency}. Please type the price in ${currency} from its ${REGIONS.find((r) => r.code === region)?.label} website.`
                  : `${info.store} didn't let us read ${info.title ? 'the price' : 'this page'}. Please type ${info.title ? 'the price' : 'the name and price'} shown on the website.`}
              </p>
            ) : null}

            <label className="mt-4 text-sm font-semibold text-[#14202E]" htmlFor="link-name">Item name</label>
            <input id="link-name" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={300} placeholder="e.g. Nike Air Max 90" className={field} />

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-semibold text-[#14202E]" htmlFor="link-region">Store ships from</label>
                <select id="link-region" value={region} onChange={(e) => setRegion(e.target.value as ShopRegion)} className={`${field} bg-white`}>
                  {REGIONS.map((r) => <option key={r.code} value={r.code}>{r.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-[#14202E]" htmlFor="link-price">Price ({currency})</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] -translate-y-1/2 text-sm text-[#5B6675]">{SYMBOL[currency]}</span>
                  <input id="link-price" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ''))} inputMode="decimal" placeholder="0.00" className={`${field} pl-8`} />
                </div>
              </div>
            </div>
            {naira ? <p className="mt-1.5 text-xs text-[#5B6675]">About {naira} for the item. Shipping and our fee are added at checkout.</p> : null}

            <label className="mt-4 text-sm font-semibold text-[#14202E]" htmlFor="link-note">Size, colour or model</label>
            <input id="link-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="e.g. Size 42, white" className={field} />
            <p className="mt-1.5 text-xs text-[#5B6675]">We buy exactly what you write here. Leave it empty if there are no options.</p>

            <div className="mt-5 flex items-center gap-3">
              <div className="flex items-center rounded-full border border-[#E6E8EE]">
                <button type="button" aria-label="One less" onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-[#F1F3F7]"><Minus size={16} /></button>
                <span className="w-8 text-center font-bold" aria-live="polite">{qty}</span>
                <button type="button" aria-label="One more" onClick={() => setQty((q) => Math.min(20, q + 1))} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-[#F1F3F7]"><Plus size={16} /></button>
              </div>
              <button type="button" onClick={add} disabled={busy} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#3D47F2] font-bold text-white hover:bg-[#2A33D6] disabled:opacity-60">
                {busy ? <Loader2 size={18} className="animate-spin" /> : <ShoppingBag size={18} />} Add to cart
              </button>
            </div>
            {error ? <p className="mt-3 rounded-xl bg-[#FDECEA] px-3 py-2 text-sm text-[#B42318]" role="alert">{error}</p> : null}
            <div className="mt-5 space-y-1.5 border-t border-[#F1F3F7] pt-4 text-xs text-[#5B6675]">
              <a href={info.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#3D47F2] hover:underline">
                Open the item on {info.store} <ExternalLink size={12} aria-hidden="true" />
              </a>
              <p>{typed ? 'We check the price on the website before we buy. If it is different, we contact you first.' : 'We check the price again before we buy.'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
