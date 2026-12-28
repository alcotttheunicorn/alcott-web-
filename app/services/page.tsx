import type { Metadata } from 'next'
import { PublicPageShell } from '@/components/public/PublicPageShell'
import { Container, CtaBand, LinkCard } from '@/components/marketing/MarketingBlocks'
import { JsonLd, breadcrumbLd } from '@/components/seo/JsonLd'
import { SERVICES } from '@/lib/site/content'

export const metadata: Metadata = {
  title: 'Logistics services: parcels, air and sea freight, customs and delivery',
  description: 'Alcott services: international parcel shipping, air freight, sea freight, project cargo, customs clearance in Lagos, last-mile delivery and logistics for business.',
  alternates: { canonical: '/services' },
}

export default function ServicesPage() {
  return (
    <PublicPageShell kicker="Services" title="Everything you need to move goods">
      <JsonLd data={breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }])} />
      <section className="py-14 sm:py-20">
        <Container>
          <p className="mb-10 max-w-2xl text-lg leading-relaxed text-[#3A4654]">
            From a single parcel to a shipment of heavy machinery, Alcott handles the collection, freight, customs and delivery, so you deal with one company from start to finish.
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((s) => (
              <LinkCard key={s.slug} href={`/services/${s.slug}`} title={s.name} text={s.short} />
            ))}
            <LinkCard href="/shop-and-ship" title="Shop & Ship" text="Buy from stores in the US, UK and China and we deliver to you in Nigeria." />
          </div>
        </Container>
      </section>
      <CtaBand title="Not sure which service you need?" text="Tell us what you are shipping, where from and where to. We will recommend the best way and send you a quote." message="Hello Alcott, I need help choosing a shipping service." />
    </PublicPageShell>
  )
}
