import type { Metadata } from 'next'
import { pageMeta } from '@/lib/site/meta'
import { PublicPageShell } from '@/components/public/PublicPageShell'
import { Container, CtaBand, LinkCard, SectionHeading } from '@/components/marketing/MarketingBlocks'
import { JsonLd, breadcrumbLd } from '@/components/seo/JsonLd'
import { LANES, routeLabel } from '@/lib/site/content'

export const metadata: Metadata = pageMeta('Shipping routes worldwide', 'Alcott ships door to door between almost any two countries. Popular routes include Europe to the USA, and the UK, USA, China, Canada, Italy, the Netherlands and Europe to and from Nigeria.', '/ship')

export default function ShipPage() {
  const imports = LANES.filter((l) => l.direction === 'import')
  const exports = LANES.filter((l) => l.direction === 'export')
  const cross = LANES.filter((l) => l.direction === 'cross')
  return (
    <PublicPageShell kicker="Routes" title="Where we ship">
      <section className="pt-14 sm:pt-20">
        <Container>
          <p className="max-w-3xl text-lg leading-relaxed text-[#3A4654]">
            We coordinate door-to-door shipping between almost any two countries, by express, air, sea or road, including routes that never touch Nigeria. Below are some of our most popular routes. Shipping somewhere else? Just ask for a quote.
          </p>
        </Container>
      </section>
      <JsonLd data={breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Routes', path: '/ship' }])} />
      <section className="py-14 sm:py-20">
        <Container>
          <SectionHeading kicker="Popular imports" title="Shipping to Nigeria" text="Parcels, freight and online orders from abroad, cleared through customs and delivered to your door in Nigeria." />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {imports.map((l) => <LinkCard key={l.slug} href={`/ship/${l.slug}`} badge={l.flag} title={routeLabel(l)} text={l.description} />)}
          </div>
          <div className="mt-16">
            <SectionHeading kicker="Popular exports" title="Shipping from Nigeria" text="Send parcels, foodstuff and cargo from Lagos to family, customers and partners abroad." />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {exports.map((l) => <LinkCard key={l.slug} href={`/ship/${l.slug}`} badge={l.flag} title={routeLabel(l)} text={l.description} />)}
            </div>
          </div>
          {cross.length > 0 && (
            <div className="mt-16">
              <SectionHeading kicker="Worldwide" title="Between other countries" text="Door-to-door shipping on routes that never touch Nigeria." />
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {cross.map((l) => <LinkCard key={l.slug} href={`/ship/${l.slug}`} badge={l.flag} title={routeLabel(l)} text={l.description} />)}
              </div>
            </div>
          )}
        </Container>
      </section>
      <CtaBand title="Shipping between other countries?" text="We ship door to door worldwide, by express, air, sea or road. Tell us the origin and destination and we will quote you." message="Hello Alcott, I would like a quote for a route not listed on your site." />
    </PublicPageShell>
  )
}
