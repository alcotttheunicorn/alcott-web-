'use client'

import { useState } from 'react'
import { Loader2, Minus, Plus, ShoppingBag, Star, X } from 'lucide-react'
import { money, type ShopProduct } from '@/lib/api/shop-api'

/**
 * How a store's shelf is laid out. Each store keeps Alcott's own look; the
 * layout follows how people shop that kind of store:
 * - market: dense grid with ratings and delivery (Amazon, Walmart, eBay…)
 * - fashion: tall photos, little text (Zara, ASOS, Shein, Nike…)
 * - tech: roomy cards, one product at a time (Apple, Samsung)
 */
export type ShelfStyle = 'market' | 'fashion' | 'tech'

export const STORE_INFO: Record<string, { style: ShelfStyle; blurb: string; departments?: string[] }> = {
  Amazon: { style: 'market', blurb: 'Everything, from gadgets to groceries' },
  Walmart: { style: 'market', blurb: 'Everyday low prices' },
  eBay: { style: 'market', blurb: 'New and used, great deals' },
  'Best Buy': { style: 'market', blurb: 'Electronics and appliances', departments: ['Laptops', 'TVs', 'Headphones', 'Gaming consoles', 'Cameras', 'Smart home'] },
  "Sam's Club": { style: 'market', blurb: 'Bulk buys and household', departments: ['Snacks', 'Household essentials', 'Electronics', 'Health and beauty', 'Kitchen'] },
  Argos: { style: 'market', blurb: 'Home, toys and tech', departments: ['Home', 'Toys', 'Small appliances', 'Phones', 'Furniture', 'Garden'] },
  AliExpress: { style: 'market', blurb: 'Gadgets, parts and more', departments: ['Phone accessories', 'Gadgets', 'Car accessories', 'Tools', 'Jewellery', 'Home decor'] },
  Apple: { style: 'tech', blurb: 'iPhone, Mac, iPad, AirPods', departments: ['iPhone', 'MacBook', 'iPad', 'AirPods', 'Apple Watch', 'Accessories'] },
  Samsung: { style: 'tech', blurb: 'Galaxy phones, TVs, appliances', departments: ['Galaxy phones', 'Galaxy tablets', 'Galaxy Watch', 'Galaxy Buds', 'TVs', 'Monitors'] },
  Nike: { style: 'fashion', blurb: 'Sneakers and sportswear', departments: ['Sneakers', 'Running shoes', "Men's clothing", "Women's clothing", 'Kids', 'Jordan'] },
  Zara: { style: 'fashion', blurb: 'Fashion for women and men', departments: ['Dresses', 'Blazers', 'Shirts', 'Trousers', 'Shoes', 'Bags'] },
  Mango: { style: 'fashion', blurb: 'Fashion and accessories', departments: ['Dresses', 'Jackets', 'Jeans', 'Shirts', 'Shoes', 'Bags'] },
  ASOS: { style: 'fashion', blurb: 'Fashion, shoes and beauty', departments: ['Dresses', 'Tops', 'Jeans', 'Sneakers', 'Activewear', 'Beauty'] },
  'Sports Direct': { style: 'fashion', blurb: 'Sports, trainers and kits', departments: ['Trainers', 'Football boots', 'Football shirts', 'Tracksuits', 'Gym wear'] },
  Shein: { style: 'fashion', blurb: 'Affordable trendy fashion', departments: ['Dresses', 'Tops', 'Two-piece sets', 'Shoes', 'Bags', 'Jewellery'] },
}

export const shelfStyle = (store?: string | null): ShelfStyle => (store && STORE_INFO[store]?.style) || 'market'

export const roughNaira = (price: number, currency: string, rates?: { USD: number | null; GBP: number | null }) => {
  const rate = currency === 'GBP' ? rates?.GBP : rates?.USD
  if (!rate) return null
  return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(Math.ceil(price * rate))
}

function Stars({ rating, reviews }: { rating: number; reviews: number | null }) {
  return (
    <p className="flex items-center gap-1 text-xs text-[#5B6675]" aria-label={`Rated ${rating} out of 5${reviews ? ` from ${reviews.toLocaleString()} reviews` : ''}`}>
      <Star size={12} className="fill-[#F5A524] text-[#F5A524]" aria-hidden="true" />
      <span className="font-semibold text-[#14202E]">{rating}</span>
      {reviews ? <span>({reviews.toLocaleString()})</span> : null}
    </p>
  )
}

function Img({ src, className }: { src: string | null; className: string }) {
  if (!src) return <div className={`${className} bg-[#F1F3F7]`} />
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading="lazy" className={className} />
}

/** One product on a shelf, in the layout that suits the store. */
export function ProductCard({ item, style, showStore, naira, onOpen }: { item: ShopProduct; style: ShelfStyle; showStore: boolean; naira: string | null; onOpen: () => void }) {
  if (style === 'fashion') {
    return (
      <button type="button" onClick={onOpen} className="group flex w-full flex-col text-left" aria-label={`${item.title}, ${money(item.price, item.currency)}`}>
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#F4F4F2]">
          <Img src={item.image} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
          <span className="absolute inset-x-3 bottom-3 translate-y-2 rounded-full bg-white/95 py-2 text-center text-xs font-bold uppercase tracking-wider text-[#14202E] opacity-0 shadow transition-all group-hover:translate-y-0 group-hover:opacity-100">
            Add to bag
          </span>
        </div>
        <p className="mt-2.5 line-clamp-1 text-[13px] uppercase tracking-wide text-[#14202E]">{item.title}</p>
        <p className="mt-0.5 text-[13px] text-[#14202E]">{money(item.price, item.currency)}</p>
        {naira ? <p className="text-[11px] text-[#5B6675]">≈ {naira}</p> : null}
      </button>
    )
  }
  if (style === 'tech') {
    return (
      <button type="button" onClick={onOpen} className="group flex w-full flex-col items-center rounded-[28px] bg-white p-6 text-center transition-shadow hover:shadow-[0_20px_50px_rgba(20,32,46,0.12)]">
        <Img src={item.image} className="h-44 w-full object-contain transition-transform duration-500 group-hover:scale-105" />
        <p className="mt-5 line-clamp-2 text-base font-semibold text-[#14202E]">{item.title}</p>
        <p className="mt-1 text-sm text-[#14202E]">From {money(item.price, item.currency)}</p>
        {naira ? <p className="text-xs text-[#5B6675]">≈ {naira}</p> : null}
        <span className="mt-4 rounded-full bg-[#14202E] px-5 py-2 text-sm font-semibold text-white group-hover:bg-[#3D47F2]">Buy</span>
      </button>
    )
  }
  return (
    <button type="button" onClick={onOpen} className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[#E6E8EE] bg-white text-left transition-all hover:-translate-y-0.5 hover:border-[#C9CDF9] hover:shadow-lg">
      <div className="flex aspect-square items-center justify-center bg-white p-4">
        <Img src={item.image} className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105" />
      </div>
      <div className="flex flex-1 flex-col border-t border-[#F1F3F7] p-3">
        {showStore ? <p className="text-[11px] font-bold uppercase tracking-wide text-[#5B6675]">{item.store}</p> : null}
        <p className="line-clamp-2 text-sm leading-snug text-[#14202E] group-hover:text-[#3D47F2]">{item.title}</p>
        {item.rating ? <div className="mt-1"><Stars rating={item.rating} reviews={item.reviews} /></div> : null}
        <p className="mt-auto pt-2 text-lg font-bold text-[#14202E]">{money(item.price, item.currency)}</p>
        {naira ? <p className="text-xs text-[#5B6675]">≈ {naira} before shipping</p> : null}
        {item.delivery ? <p className="mt-0.5 text-[11px] text-[#1E6B3C]">{item.delivery}</p> : null}
      </div>
    </button>
  )
}

export function ShelfSkeleton({ style }: { style: ShelfStyle }) {
  const n = style === 'tech' ? 6 : 10
  return (
    <ul className={gridFor(style)} aria-hidden="true">
      {Array.from({ length: n }).map((_, i) => (
        <li key={i} className="animate-pulse">
          <div className={`${style === 'fashion' ? 'aspect-[3/4] rounded-xl' : style === 'tech' ? 'h-64 rounded-[28px]' : 'aspect-square rounded-2xl'} bg-[#ECEEF3]`} />
          <div className="mt-3 h-3 w-3/4 rounded bg-[#ECEEF3]" />
          <div className="mt-2 h-3 w-1/3 rounded bg-[#ECEEF3]" />
        </li>
      ))}
    </ul>
  )
}

export const gridFor = (style: ShelfStyle) =>
  style === 'fashion'
    ? 'grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-4'
    : style === 'tech'
      ? 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'

/** Product details with quantity and size/colour, then add to the cart. */
export function QuickView({ item, naira, onClose, onAdd }: { item: ShopProduct; naira: string | null; onClose: () => void; onAdd: (qty: number, note: string) => Promise<void> }) {
  const [qty, setQty] = useState(1)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const style = shelfStyle(item.store)

  const add = async () => {
    setBusy(true)
    setError('')
    try {
      await onAdd(qty, note.trim())
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't add this item. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#14202E]/50 backdrop-blur-[2px] sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="qv-title" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]" onClick={(e) => e.stopPropagation()}>
        <div className="grid sm:grid-cols-2">
          <div className={`relative flex items-center justify-center ${style === 'fashion' ? 'bg-[#F4F4F2]' : 'bg-[#F8F9FC]'} p-6 sm:rounded-l-[28px]`}>
            <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-[#14202E] shadow sm:hidden"><X size={18} /></button>
            <Img src={item.image} className={`w-full ${style === 'fashion' ? 'aspect-[3/4] object-cover rounded-xl' : 'h-72 object-contain'}`} />
          </div>
          <div className="flex flex-col p-6">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#5B6675]">{item.store}</p>
              <button type="button" onClick={onClose} aria-label="Close" className="hidden rounded-full p-1.5 text-[#5B6675] hover:bg-[#F1F3F7] sm:block"><X size={20} /></button>
            </div>
            <h2 id="qv-title" className="mt-1 text-xl font-bold leading-snug text-[#14202E]">{item.title}</h2>
            {item.rating ? <div className="mt-2"><Stars rating={item.rating} reviews={item.reviews} /></div> : null}
            <p className="mt-4 text-3xl font-extrabold tracking-tight text-[#14202E]">{money(item.price, item.currency)}</p>
            {naira ? <p className="text-sm text-[#5B6675]">About {naira} for the item. Shipping and our fee are added at checkout.</p> : null}

            <label className="mt-5 text-sm font-semibold text-[#14202E]" htmlFor="qv-note">Size, colour or model</label>
            <input
              id="qv-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              placeholder={style === 'fashion' ? 'e.g. Size M, black' : style === 'tech' ? 'e.g. 256GB, Natural Titanium' : 'e.g. Size, colour or model'}
              className="mt-1.5 h-12 w-full rounded-xl border border-[#E6E8EE] px-3.5 text-sm outline-none focus:border-[#3D47F2] focus:ring-4 focus:ring-[#3D47F2]/10"
            />
            <p className="mt-1.5 text-xs text-[#5B6675]">We buy exactly what you write here. Leave it empty if there are no options.</p>

            <div className="mt-5 flex items-center gap-3">
              <div className="flex items-center rounded-full border border-[#E6E8EE]">
                <button type="button" aria-label="One less" onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-[#F1F3F7]"><Minus size={16} /></button>
                <span className="w-8 text-center font-bold" aria-live="polite">{qty}</span>
                <button type="button" aria-label="One more" onClick={() => setQty((q) => Math.min(20, q + 1))} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-[#F1F3F7]"><Plus size={16} /></button>
              </div>
              <button type="button" onClick={add} disabled={busy} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#3D47F2] font-bold text-white transition-colors hover:bg-[#2A33D6] disabled:opacity-60">
                {busy ? <Loader2 size={18} className="animate-spin" /> : <ShoppingBag size={18} />} Add to cart
              </button>
            </div>
            {error ? <p className="mt-3 rounded-xl bg-[#FDECEA] px-3 py-2 text-sm text-[#B42318]" role="alert">{error}</p> : null}
            <ul className="mt-6 space-y-1.5 border-t border-[#F1F3F7] pt-4 text-xs text-[#5B6675]">
              <li>We buy it from {item.store} for you</li>
              <li>Shipped to Nigeria and delivered to your door</li>
              <li>One naira total before you pay, from your wallet</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
