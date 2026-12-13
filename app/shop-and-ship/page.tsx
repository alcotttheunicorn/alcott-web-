'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, Check, FileCheck2, MessageCircle, Plane, Truck } from 'lucide-react'
import { PublicPageShell } from '@/components/public/PublicPageShell'

const STORES: [string, string][] = [
  ['Amazon', 'US'], ['Walmart', 'US'], ['Best Buy', 'US'], ['Nike', 'US'], ['ASOS', 'UK'], ['Argos', 'UK'],
  ['Zara', 'EU'], ['Zalando', 'EU'], ['H&M', 'EU'], ['Shein', 'CN'], ['AliExpress', 'CN'], ['Taobao', 'CN'], ['1688', 'CN'],
]

const PRODUCTS = [
  { name: 'Running sneakers', store: 'Nike', region: 'US', price: '$89.99', img: 'sneaker', bg: 'bg-[#EEF0FF]' },
  { name: 'Wireless over-ear headphones', store: 'Best Buy', region: 'US', price: '$149.00', img: 'headphones', bg: 'bg-[#F1F3F7]' },
  { name: 'Leather top-handle bag', store: 'Zara', region: 'EU', price: '€59.95', img: 'handbag', bg: 'bg-[#FDECEA]' },
  { name: 'Fitness smartwatch', store: 'Amazon', region: 'US', price: '$199.00', img: 'smartwatch', bg: 'bg-[#EEF0FF]' },
  { name: 'Eau de parfum, 100 ml', store: 'Argos', region: 'UK', price: '£48.00', img: 'perfume', bg: 'bg-[#FDECEA]' },
  { name: 'Linen shirt', store: 'ASOS', region: 'UK', price: '£28.00', img: 'shirt', bg: 'bg-[#F4EFE8]' },
]

const STEPS = [
  { n: '01 · Pick a store', title: 'Open any store in the app', text: 'US, UK, Europe and China stores open right inside Alcott. No links to copy.' },
  { n: '02 · Add to cart', title: 'Tap Add to cart', text: 'Items from every store land in one cart. We estimate the weight as you go.' },
  { n: '03 · Pay in naira', title: 'Pay once, in ₦', text: 'Items, tax, shipping, duty and fee, every line in naira, by transfer, card or USSD.' },
  { n: '04 · Track it home', title: 'We bring it to your door', text: 'We buy, ship, clear customs and deliver. You follow every step.' },
]

const HUBS = [
  { code: 'US', name: 'United States', stores: 'Amazon, Walmart, Best Buy, Nike and more', time: 'Air · 7–10 days' },
  { code: 'GB', name: 'United Kingdom', stores: 'ASOS, Argos, Next, Boots and more', time: 'Air · 5–7 days' },
  { code: 'EU', name: 'Europe', stores: 'Zara, Zalando, H&M and more', time: 'Air · 7–10 days' },
  { code: 'CN', name: 'China', stores: 'Shein, AliExpress, Taobao, 1688', time: 'Air 10–14 days · Sea 45–60' },
]

const SAMPLE_ORDER: [string, string][] = [
  ['Items (3, from 2 stores)', '₦203,866'],
  ['US sales tax', '₦13,235'],
  ['Shipping · US hub', '₦117,300'],
  ['Shipping · UK hub', '₦103,200'],
  ['Customs duty (estimate)', '₦25,000'],
  ['Service fee (15%)', '₦30,580'],
]

const WHY = [
  { icon: Plane, title: 'Our own freight team', text: 'We move cargo every day, from small parcels to project cargo, by air and sea.' },
  { icon: FileCheck2, title: 'Customs handled', text: 'We prepare the paperwork and clear your items in Lagos. Duty is shown before you pay.' },
  { icon: Truck, title: 'Door delivery, nationwide', text: 'Anywhere in Nigeria, or collect from our office at Mobolaji Johnson Train Station, Yaba.' },
  { icon: MessageCircle, title: 'Updates on WhatsApp', text: 'A message at every step, from purchase to the hub, the flight and your door.' },
]

const FAQS = [
  {
    q: 'Which stores can I shop from?',
    a: 'Stores in the US, UK, Europe and China that open inside the Alcott app, including Amazon, Walmart, Best Buy, Nike, ASOS, Zara, Zalando, Shein, AliExpress, Taobao and 1688.',
  },
  {
    q: "What's in the 15% service fee?",
    a: "Buying your items from each store and the store's delivery to our hub. The minimum fee is ₦10,000. US sales tax is shown separately.",
  },
  {
    q: 'Why might I pay a top-up?',
    a: 'Shipping is first priced on an estimated weight. If our hub scale shows a parcel is heavier, you pay the difference before it flies. If it is lighter, the difference goes to your wallet.',
  },
  {
    q: 'How long does delivery take?',
    a: 'Usually 5–7 days from the UK, 7–10 days from the US and Europe, and 10–14 days by air from China, counted from when the store delivers to our hub.',
  },
  {
    q: 'How do I pay?',
    a: 'In naira, by bank transfer, card or USSD, or from your Alcott wallet. The exchange rate is held for 30 minutes while you check out.',
  },
  {
    q: 'What if an item is out of stock or the price changes?',
    a: 'We ask before we buy. You can swap it, pick another item or get a refund.',
  },
]

const kicker = 'text-xs font-bold uppercase tracking-[0.16em] text-[#E5332A] sm:text-sm'
const h2 = 'text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-4xl lg:text-5xl'

function PhoneFrame({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-[2.4rem] border-[10px] border-[#14202E] bg-white shadow-[0_40px_80px_rgba(10,14,70,.3)] ${className}`}>
      <Image src={src} alt={alt} width={428} height={926} className="h-auto w-full" />
    </div>
  )
}

export default function ShopAndShipPage() {
  const [openFaq, setOpenFaq] = useState(FAQS[0].q)

  return (
    <PublicPageShell>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#F3F5FF] via-[#F3F5FF] to-white">
        <div aria-hidden="true" className="absolute -right-40 -top-24 h-[620px] w-[620px] rounded-full bg-[#E4E7FF]" />
        <div className="relative mx-auto grid max-w-[1200px] items-center gap-12 px-5 pb-12 pt-12 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:px-10 lg:pb-16 lg:pt-16">
          <div>
            <span className="inline-flex rounded-full bg-[#3D47F2] px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-white">Shop &amp; Ship by Alcott</span>
            <h1 className="mt-5 text-[44px] font-extrabold leading-[1.02] tracking-tight text-[#14202E] sm:text-6xl lg:text-[68px]">
              Shop <span className="text-[#3D47F2]">the world.</span>
              <br />
              Pay in <span className="text-[#3D47F2]">naira</span>
              <span className="text-[#E5332A]">.</span>
              <br />
              We bring it home.
            </h1>
            <p className="mt-6 max-w-[560px] text-lg leading-relaxed text-[#3A4654]">
              Shop US, UK, European and Chinese stores inside the Alcott app. Every store in one cart, the full cost in ₦ before you pay, and delivery to your door anywhere in Nigeria.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="inline-flex h-14 items-center gap-2 rounded-full bg-[#3D47F2] px-7 font-bold text-white transition-colors hover:bg-[#2A33D6]">
                Start shopping <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <a href="#pricing" className="inline-flex h-14 items-center rounded-full border border-[#3D47F2] bg-white px-7 font-bold text-[#3D47F2] transition-colors hover:bg-[#F3F5FF]">
                How pricing works
              </a>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#3A4654]">
              {['US, UK, EU and China', 'Transfer, card or USSD', 'Customs and door delivery'].map((t) => (
                <li key={t} className="flex items-center gap-2"><Check size={16} className="text-[#1E7A43]" aria-hidden="true" />{t}</li>
              ))}
            </ul>
            <dl className="mt-8 flex flex-wrap gap-x-12 gap-y-4">
              {[['4', 'Shopping hubs'], ['1', 'Cart for every store'], ['₦', 'Full price before you pay']].map(([v, l]) => (
                <div key={l}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="text-3xl font-extrabold text-[#14202E]">{v}</dd>
                  <dd className="text-sm text-[#5B6675]">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-[460px]">
            <div className="relative mx-auto flex justify-center">
              <PhoneFrame src="/landing-app-tracking.png" alt="Shipment tracking in the Alcott app" className="absolute right-0 top-10 w-[46%] rotate-[8deg] opacity-90" />
              <PhoneFrame src="/landing-app-home.png" alt="The Alcott app home screen" className="relative w-[58%] -rotate-[4deg]" />
            </div>
            <div className="absolute -left-2 top-6 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm shadow-[0_18px_40px_rgba(6,10,60,.18)] sm:-left-8">
              <img src="/shop-and-ship/sneaker.svg" alt="" className="h-9 w-11" />
              <span><b className="block text-[#14202E]">Added from Nike</b><span className="text-[#5B6675]">Running sneakers · $89.99</span></span>
            </div>
            <div className="absolute -right-2 top-1/2 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm shadow-[0_18px_40px_rgba(6,10,60,.18)] sm:-right-6">
              <img src="/shop-and-ship/headphones.svg" alt="" className="h-9 w-11" />
              <span><b className="block text-[#14202E]">Weighed at US hub</b><span className="text-[#5B6675]">1.2 kg · photo sent</span></span>
            </div>
            <div className="absolute bottom-8 left-2 rounded-2xl bg-[#3D47F2] px-5 py-3 text-white shadow-[0_18px_40px_rgba(61,71,242,.4)]">
              <span className="block text-xs text-[#DDE0FF]">Total to pay (sample)</span>
              <b className="text-xl">₦493,181</b>
            </div>
          </div>
        </div>
      </section>

      {/* Stores */}
      <section aria-label="Stores you can shop" className="overflow-hidden bg-white pb-12 pt-2">
        <p className="mb-5 text-center text-[15px] text-[#5B6675]">Shop thousands of stores, including</p>
        <div className="flex w-max animate-[ss-marquee_40s_linear_infinite] gap-3 motion-reduce:animate-none">
          {[...STORES, ...STORES].map(([name, region], i) => (
            <span key={`${name}-${i}`} aria-hidden={i >= STORES.length} className="inline-flex h-12 items-center gap-2 rounded-full border border-[#E6E8EE] bg-white px-5 text-lg font-extrabold text-[#14202E]">
              {name}
              <span className="rounded-full bg-[#F3F5FF] px-2 py-0.5 text-[11px] font-bold text-[#5B6675]">{region}</span>
            </span>
          ))}
        </div>
        <style>{'@keyframes ss-marquee{to{transform:translateX(-50%)}}'}</style>
      </section>

      {/* Trending */}
      <section className="bg-white pb-16 lg:pb-20">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <p className={kicker}>Trending abroad</p>
              <h2 className={`${h2} mt-3 text-[#14202E]`}>What Nigerians are<br className="hidden sm:block" /> shopping this week.</h2>
            </div>
            <p className="max-w-[380px] text-[15px] leading-relaxed text-[#5B6675]">
              Sample items and prices. Tax, shipping, duty and our fee are added at checkout, with the full total in naira before you pay.
            </p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PRODUCTS.map((p) => (
              <article key={p.name} className="overflow-hidden rounded-[20px] border border-[#E6E8EE] bg-white">
                <div className={`relative h-44 ${p.bg}`}>
                  <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-[#14202E]">
                    {p.store} <span className="font-semibold text-[#5B6675]">{p.region}</span>
                  </span>
                  <img src={`/shop-and-ship/${p.img}.svg`} alt={p.name} className="mx-auto h-full w-auto p-4" />
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-semibold text-[#14202E]">{p.name}</h3>
                  <p className="mt-1 text-2xl font-extrabold text-[#14202E]">{p.price}</p>
                  <Link href="/register" className="mt-4 flex h-11 items-center justify-center rounded-full bg-[#EEF0FF] text-sm font-bold text-[#3D47F2] transition-colors hover:bg-[#3D47F2] hover:text-white">
                    Shop this in the app
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="bg-white pb-16 lg:pb-20">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <p className={kicker}>How it works</p>
              <h2 className={`${h2} mt-3 text-[#14202E]`}>No links to copy.<br />Just shop.</h2>
            </div>
            <p className="max-w-[420px] text-lg leading-relaxed text-[#3A4654]">Four steps from a store abroad to your door in Nigeria. One app, one cart, one price in naira.</p>
          </div>
          <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.n} className={`rounded-[20px] border bg-white p-6 ${i === 0 ? 'border-[#3D47F2] shadow-[0_20px_44px_rgba(61,71,242,.18)]' : 'border-[#E6E8EE]'}`}>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#E5332A]">{s.n}</p>
                <h3 className="mt-2 text-xl font-bold leading-tight text-[#14202E]">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#5B6675]">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Hubs */}
      <section className="relative overflow-hidden bg-[#3D47F2] py-16 text-white lg:py-20">
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:px-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#DDE0FF] sm:text-sm">Four hubs, one door</p>
            <h2 className={`${h2} mt-3`}>From the US, UK, Europe and China to your door.</h2>
            <p className="mt-4 max-w-[500px] text-lg leading-relaxed text-[#DDE0FF]">
              Stores deliver to our hubs. We check, weigh and pack everything, fly it to Lagos, clear customs and bring it to you.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {HUBS.map((h) => (
                <div key={h.code} className="rounded-[18px] border border-white/25 bg-white/10 p-5">
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-[#3D47F2]">{h.code}</span>
                  <b className="mt-2 block text-lg">{h.name}</b>
                  <p className="mt-1 text-sm text-[#DDE0FF]">{h.stores}</p>
                  <p className="mt-3 text-sm font-bold">{h.time}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-[24px] border border-white/20 bg-white/10 p-4">
            <img src="/shop-and-ship/hubs-map.svg" alt="Routes from hubs in the US, UK, Europe and China to Lagos" className="h-auto w-full" />
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-32 bg-[#F3F5FF] py-16 lg:py-20">
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:px-10">
          <div>
            <p className={kicker}>Clear pricing</p>
            <h2 className={`${h2} mt-3 text-[#14202E]`}>Every naira, shown before you pay.</h2>
            <p className="mt-4 max-w-[520px] text-lg leading-relaxed text-[#3A4654]">
              No surprise charges at the door. Your total is broken down line by line, at an exchange rate we hold for 30 minutes while you check out.
            </p>
            <div className="mt-8 grid max-w-[460px] grid-cols-2 gap-4">
              {[['15%', 'Service fee, minimum ₦10,000'], ['30 min', 'Exchange rate held at checkout']].map(([v, l]) => (
                <div key={l} className="rounded-[18px] border border-[#E6E8EE] bg-white p-5">
                  <b className="block text-3xl font-extrabold text-[#3D47F2]">{v}</b>
                  <p className="mt-1.5 text-[15px] text-[#5B6675]">{l}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-[24px] bg-white p-6 shadow-[0_30px_70px_rgba(30,40,140,.14)] sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <b className="text-xl text-[#14202E]">Your order total</b>
              <span className="rounded-full bg-[#F3F5FF] px-3 py-1 text-xs font-semibold text-[#5B6675]">Sample</span>
            </div>
            <dl className="mt-4 divide-y divide-[#EEF0F5]">
              {SAMPLE_ORDER.map(([k, v]) => (
                <div key={k} className="flex justify-between py-3 text-[15px]">
                  <dt className="text-[#3A4654]">{k}</dt>
                  <dd className="font-bold text-[#14202E]">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#3D47F2] px-5 py-4 text-white">
              <span>Total to pay</span>
              <b className="text-2xl font-extrabold sm:text-3xl">₦493,181</b>
            </div>
            <p className="mt-3 text-xs text-[#5B6675]">Sample order. Your total depends on the items, their weight and the exchange rate on the day.</p>
          </div>
        </div>
      </section>

      {/* Fair weight */}
      <section className="bg-white py-16 lg:py-20">
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:px-10">
          <div className="relative rounded-[24px] bg-gradient-to-b from-[#EEF0FF] to-[#F7F8FF] p-6">
            <img src="/shop-and-ship/hub-scale.svg" alt="A parcel on the hub scale, reading 1.20 kg, framed for its photo" className="mx-auto h-auto w-full max-w-[420px]" />
            <div className="absolute left-4 top-4 rounded-xl bg-white px-3 py-2 text-xs shadow-md">
              <span className="text-[#5B6675]">Estimated at checkout</span>
              <b className="block text-sm text-[#14202E]">1.0 kg</b>
            </div>
            <div className="absolute bottom-4 right-4 rounded-xl bg-[#3D47F2] px-3 py-2 text-xs text-white shadow-md">
              <span className="text-[#DDE0FF]">Weighed at our hub</span>
              <b className="block text-sm">1.2 kg · +0.2 kg</b>
            </div>
          </div>
          <div>
            <p className={kicker}>Fair weight</p>
            <h2 className={`${h2} mt-3 text-[#14202E]`}>We estimate.<br />Our scale decides.</h2>
            <p className="mt-4 max-w-[520px] text-lg leading-relaxed text-[#3A4654]">
              You pay shipping on an estimated weight. At our hub we weigh every item and send you a photo, so you only pay for what flies.
            </p>
            <div className="mt-6 grid max-w-[520px] grid-cols-2 gap-4">
              <div className="rounded-[18px] border border-[#E6E8EE] p-5">
                <b className="text-lg text-[#14202E]">Heavier?</b>
                <p className="mt-1 text-[15px] leading-relaxed text-[#5B6675]">A small top-up in ₦ before it flies.</p>
              </div>
              <div className="rounded-[18px] border border-[#E6E8EE] p-5">
                <b className="text-lg text-[#14202E]">Lighter?</b>
                <p className="mt-1 text-[15px] leading-relaxed text-[#5B6675]">The difference goes back to your wallet.</p>
              </div>
            </div>
            <p className="mt-5 text-base leading-relaxed text-[#3A4654]">Out of stock or price changed? We ask before we buy: swap it, pick another item or get a refund.</p>
          </div>
        </div>
      </section>

      {/* Why Alcott */}
      <section className="bg-[#F3F5FF] py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-10">
          <p className={kicker}>Why Alcott</p>
          <h2 className={`${h2} mt-3 max-w-[760px] text-[#14202E]`}>A shipping company, not just a shop.</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WHY.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-[20px] border border-[#E6E8EE] bg-white p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#3D47F2]"><Icon size={20} aria-hidden="true" /></span>
                <h3 className="mt-4 text-lg font-bold text-[#14202E]">{title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#5B6675]">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-white py-16 lg:py-20">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 sm:px-8 lg:grid-cols-[380px_1fr] lg:px-10">
          <div>
            <p className={kicker}>FAQ</p>
            <h2 className={`${h2} mt-3 text-[#14202E]`}>Questions about Shop &amp; Ship</h2>
            <p className="mt-4 text-[15px] text-[#3A4654]">
              Still unsure? Call or WhatsApp us on{' '}
              <a href="https://wa.me/2349060007571" className="font-semibold text-[#3D47F2] underline">+234 906 000 7571</a>.
            </p>
          </div>
          <div className="divide-y divide-[#EEF0F5] border-y border-[#EEF0F5]">
            {FAQS.map((f) => {
              const open = openFaq === f.q
              return (
                <div key={f.q}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenFaq(open ? '' : f.q)}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left text-lg font-semibold text-[#14202E] hover:text-[#3D47F2]"
                  >
                    {f.q}
                    <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#8A94A6] text-[#5B6675]">{open ? '−' : '+'}</span>
                  </button>
                  {open && <p className="pb-5 text-[15px] leading-relaxed text-[#3A4654]">{f.a}</p>}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-white pb-16 lg:pb-20">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-10">
          <div className="relative overflow-hidden rounded-[28px] bg-[#3D47F2] px-7 py-12 text-white sm:px-12">
            <div aria-hidden="true" className="absolute -right-16 -top-20 h-72 w-72 rounded-full bg-[#E5332A]" />
            <div aria-hidden="true" className="absolute -bottom-24 right-48 h-56 w-56 rounded-full bg-white/10" />
            <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div>
                <h2 className="max-w-[560px] text-3xl font-extrabold leading-tight sm:text-4xl">Your next order from abroad starts here.</h2>
                <p className="mt-3 text-[#DDE0FF]">Create a free account to start shopping.</p>
              </div>
              <Link href="/register" className="inline-flex h-14 w-fit items-center gap-2 rounded-full bg-white px-7 font-bold text-[#3D47F2] transition-colors hover:bg-[#EEF0FF]">
                Start shopping <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicPageShell>
  )
}
