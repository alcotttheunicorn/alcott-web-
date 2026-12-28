import type { Metadata } from 'next'
import { PublicPageShell } from '@/components/public/PublicPageShell'
import { Container, CtaBand, LinkCard } from '@/components/marketing/MarketingBlocks'
import { JsonLd, breadcrumbLd } from '@/components/seo/JsonLd'
import { GUIDES } from '@/lib/site/guides'
import { pageMeta } from '@/lib/site/meta'

export const metadata: Metadata = pageMeta(
  'Shipping guides',
  'Plain-English guides to international shipping: volumetric weight, air vs sea freight, FCL vs LCL, Incoterms, shipping documents, Form M and PAAR, packing and shipping a car.',
  '/guides',
)

export default function GuidesPage() {
  return (
    <PublicPageShell kicker="Guides" title="Shipping guides">
      <JsonLd data={breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Guides', path: '/guides' }])} />
      <section className="py-14 sm:py-20">
        <Container>
          <p className="mb-10 max-w-2xl text-lg leading-relaxed text-[#3A4654]">Straight answers to the questions we hear most, from working out what you will be charged to getting goods through customs.</p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {GUIDES.map((g) => <LinkCard key={g.slug} href={`/guides/${g.slug}`} title={g.title} text={`${g.summary} · ${g.minutes} min read`} />)}
            <LinkCard href="/duty-calculator" title="Nigeria import duty calculator" text="Estimate import duty and the 4% FCS, worked out the same way as a PAAR. · Free tool" />
          </div>
        </Container>
      </section>
      <CtaBand title="Still have a question?" text="Our team answers on WhatsApp, by phone and by email." message="Hello Alcott, I have a shipping question." />
    </PublicPageShell>
  )
}
