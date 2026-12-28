import type { Metadata } from 'next'
import { PublicPageShell } from '@/components/public/PublicPageShell'
import { Container, CtaBand, LinkCard, SectionHeading } from '@/components/marketing/MarketingBlocks'
import { JsonLd, breadcrumbLd } from '@/components/seo/JsonLd'
import { LANES, routeLabel } from '@/lib/site/content'

export const metadata: Metadata = {
  title: 'Shipping routes to and from Nigeria',
  description: 'Ship to Nigeria from the UK, USA, China, Canada, Italy and the Netherlands, or send from Nigeria to the UK, USA, Canada and Europe with Alcott.',
  alternates: { canonical: '/ship' },
}

export default function ShipPage() {
  const imports = LANES.filter((l) => l.direction === 'import')
  const exports = LANES.filter((l) => l.direction === 'export')
  return (
    <PublicPageShell kicker="Routes" title="Where we ship">
      <JsonLd data={breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Routes', path: '/ship' }])} />
      <section className="py-14 sm:py-20">
        <Container>
          <SectionHeading kicker="Imports" title="Shipping to Nigeria" text="Parcels, freight and online orders from abroad, cleared through customs and delivered to your door in Nigeria." />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {imports.map((l) => <LinkCard key={l.slug} href={`/ship/${l.slug}`} badge={l.flag} title={routeLabel(l)} text={l.description} />)}
          </div>
          <div className="mt-16">
            <SectionHeading kicker="Exports" title="Shipping from Nigeria" text="Send parcels, foodstuff and cargo from Lagos to family, customers and partners abroad." />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {exports.map((l) => <LinkCard key={l.slug} href={`/ship/${l.slug}`} badge={l.flag} title={routeLabel(l)} text={l.description} />)}
            </div>
          </div>
        </Container>
      </section>
      <CtaBand title="Shipping somewhere else?" text="We ship worldwide. Tell us the origin and destination and we will quote you." message="Hello Alcott, I would like a quote for a route not listed on your site." />
    </PublicPageShell>
  )
}
