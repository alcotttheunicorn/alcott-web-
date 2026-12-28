'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { Info } from 'lucide-react'
import { PublicPageShell } from '@/components/public/PublicPageShell'
import { Container, FaqList, QuoteButtons, SectionHeading } from '@/components/marketing/MarketingBlocks'
import { JsonLd, faqLd } from '@/components/seo/JsonLd'
import { useExchangeRate } from '@/hooks/use-pricing'
import { DUTY_BANDS, estimateDuty } from '@/lib/duty/paar'

const FAQS = [
  { q: 'How does Nigeria Customs calculate import duty?', a: 'Duty is charged on the CIF value: the goods\' FOB value, plus insurance (1.5% of FOB), plus freight, converted to naira at the customs exchange rate. The duty rate for the goods\' HS code is then applied. A 4% FCS is also charged on the invoiced FOB value.' },
  { q: 'Why is the assessed value higher than my invoice?', a: 'Customs can uplift the FOB or freight value if it thinks the invoice is below the usual value for those goods. Duty is then charged on the assessed value shown on the PAAR.' },
  { q: 'Is this the final amount I will pay?', a: 'No. It is an estimate of the duty and 4% FCS shown on a PAAR. VAT, other levies, terminal, shipping line and clearing charges are separate. Ask us for a full landed-cost quote.' },
  { q: 'Where do I find the HS code and duty rate?', a: 'The HS code describes the goods in the customs tariff. Send us a description or invoice and we will confirm the code and rate.' },
]

const ngn = (n: number) => `₦${n.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const usd = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const num = (s: string) => {
  const n = parseFloat(s.replace(/,/g, ''))
  return Number.isFinite(n) && n >= 0 ? n : 0
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-[#14202E]">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-xs text-[#5B6675]">{hint}</span>}
    </label>
  )
}

const inputClass = 'h-12 w-full rounded-xl border border-[#D6D9E4] bg-white px-4 text-base text-[#14202E] outline-none focus:border-[#4043FF] focus:ring-2 focus:ring-[#4043FF]/20'

export default function DutyCalculatorPage() {
  const { data: rateData } = useExchangeRate()
  const [fob, setFob] = useState('')
  const [assessedFob, setAssessedFob] = useState('')
  const [freight, setFreight] = useState('')
  const [band, setBand] = useState('20')
  const [customRate, setCustomRate] = useState('')
  const [rate, setRate] = useState('')

  useEffect(() => {
    if (!rate && rateData?.ngn_per_usd) setRate(String(rateData.ngn_per_usd))
  }, [rateData, rate])

  const dutyRatePct = band === 'other' ? num(customRate) : Number(band)
  const result = useMemo(
    () => estimateDuty({ invoicedFobUsd: num(fob), assessedFobUsd: num(assessedFob), freightUsd: num(freight), dutyRatePct, exchangeRate: num(rate) }),
    [fob, assessedFob, freight, dutyRatePct, rate],
  )
  const ready = num(fob) > 0 && num(rate) > 0

  return (
    <PublicPageShell
      kicker="Free tool"
      title="Nigeria import duty calculator"
      heroContent={<p className="max-w-2xl text-lg leading-relaxed text-[#3A4654]">Estimate the import duty and 4% FCS on your goods, worked out the same way Nigeria Customs does on a PAAR.</p>}
    >
      <JsonLd data={faqLd(FAQS)} />
      <section className="py-12 sm:py-16">
        <Container className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
          <form className="space-y-5 rounded-3xl border border-[#E6E8EE] bg-white p-6 sm:p-8" onSubmit={(e) => e.preventDefault()}>
            <Field label="Invoiced FOB value (USD)" hint="The value of the goods on the supplier's invoice, without freight.">
              <input inputMode="decimal" className={inputClass} placeholder="e.g. 18,000" value={fob} onChange={(e) => setFob(e.target.value)} />
            </Field>
            <Field label="Freight (USD)" hint="The sea or air freight cost to Nigeria. On a CFR invoice, this is the invoice total minus the FOB value.">
              <input inputMode="decimal" className={inputClass} placeholder="e.g. 15,000" value={freight} onChange={(e) => setFreight(e.target.value)} />
            </Field>
            <Field label="Duty rate" hint="Set by the HS code of the goods. Not sure? Ask us.">
              <select className={inputClass} value={band} onChange={(e) => setBand(e.target.value)}>
                {DUTY_BANDS.map((b) => <option key={b.rate} value={String(b.rate)}>{b.label}</option>)}
                <option value="other">Another rate</option>
              </select>
            </Field>
            {band === 'other' && (
              <Field label="Duty rate (%)">
                <input inputMode="decimal" className={inputClass} placeholder="e.g. 15" value={customRate} onChange={(e) => setCustomRate(e.target.value)} />
              </Field>
            )}
            <Field label="Customs exchange rate (₦ per $1)" hint="Pre-filled with today's Alcott rate. The rate on your PAAR may differ, so change it if you know it.">
              <input inputMode="decimal" className={inputClass} value={rate} onChange={(e) => setRate(e.target.value)} />
            </Field>
            <details className="rounded-2xl bg-[#F7F8FC] p-4">
              <summary className="cursor-pointer text-sm font-semibold text-[#4043FF]">Customs assessed a higher value? (optional)</summary>
              <div className="mt-4">
                <Field label="Assessed FOB value (USD)" hint="If your PAAR shows an uplifted FOB value, enter it here. Duty is charged on this figure.">
                  <input inputMode="decimal" className={inputClass} placeholder="Leave blank to use the invoice value" value={assessedFob} onChange={(e) => setAssessedFob(e.target.value)} />
                </Field>
              </div>
            </details>
          </form>

          <div className="space-y-5">
            <div className="rounded-3xl bg-[#4043FF] p-6 text-white sm:p-8" aria-live="polite">
              <p className="text-sm font-semibold uppercase tracking-wide text-white/80">Estimated duty and FCS</p>
              <p className="mt-2 text-4xl font-extrabold tracking-tight">{ready ? ngn(result.totalNgn) : '₦0.00'}</p>
              <dl className="mt-6 space-y-2 text-sm">
                {[
                  ['FOB used for duty', usd(result.assessedFobUsd)],
                  ['Insurance (1.5% of FOB)', usd(result.insuranceUsd)],
                  ['Freight', usd(num(freight))],
                  ['CIF value', `${usd(result.cifUsd)} = ${ngn(result.cifNgn)}`],
                  [`Import duty (${dutyRatePct}% of CIF)`, ngn(result.dutyNgn)],
                  ['4% FCS (on invoiced FOB)', ngn(result.fcsNgn)],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-white/15 pb-2">
                    <dt className="text-white/80">{k}</dt>
                    <dd className="text-right font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="flex gap-3 rounded-2xl border border-[#E6E8EE] bg-white p-5 text-sm leading-relaxed text-[#3A4654]">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#4043FF]" aria-hidden="true" />
              <p>
                This is an estimate of the duty and 4% FCS that appear on a PAAR. It does not include VAT, other levies, or terminal, shipping line and clearing charges, and Customs may assess a higher value than your invoice. For a full landed-cost quote, send us your invoice.
              </p>
            </div>
            <QuoteButtons message="Hello Alcott, I would like a customs duty and clearance quote." />
          </div>
        </Container>
      </section>

      <section className="bg-[#F7F8FC] py-14 sm:py-20">
        <Container className="grid gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading kicker="How it works" title="How the duty is worked out" />
            <ol className="list-decimal space-y-3 pl-5 text-[#3A4654]">
              <li>Customs takes the FOB value (or a higher assessed value) and adds insurance at 1.5% of FOB and the freight.</li>
              <li>The total (CIF) is converted to naira at the customs exchange rate.</li>
              <li>The duty rate for the goods&apos; HS code is applied to the CIF value.</li>
              <li>A 4% FCS is charged on the invoiced FOB value.</li>
            </ol>
            <p className="mt-5 text-[#3A4654]">
              Learn more in our guide to <Link href="/guides/form-m-and-paar-nigeria" className="font-bold text-[#4043FF] hover:underline">Form M and PAAR</Link>.
            </p>
          </div>
          <div>
            <SectionHeading kicker="FAQ" title="Common questions" />
            <FaqList faqs={FAQS} />
          </div>
        </Container>
      </section>
    </PublicPageShell>
  )
}
