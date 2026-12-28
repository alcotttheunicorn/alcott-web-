import type { Metadata } from 'next'
import { pageMeta } from '@/lib/site/meta'
import { PublicPageShell } from '@/components/public/PublicPageShell'
import { Container, CtaBand, LinkCard } from '@/components/marketing/MarketingBlocks'
import { JsonLd, breadcrumbLd } from '@/components/seo/JsonLd'
import { SERVICES } from '@/lib/site/content'

export const metadata: Metadata = pageMeta('Logistics services: express, air, sea and road freight worldwide', 'Alcott services: worldwide express and parcel shipping, air freight, sea freight, road freight, project cargo, customs clearance, last-mile delivery and logistics for business.', '/services')

export default function ServicesPage() {
  return (
    <PublicPageShell kicker="Services" title="Everything you need to move goods">
      <JsonLd data={breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }])} />
      <section className="py-14 sm:py-20">
        <Container>
          <p className="mb-10 max-w-2xl text-lg leading-relaxed text-[#3A4654]">
            From a single parcel to a shipment of heavy machinery, Alcott coordinates door-to-door shipping worldwide by express, air, sea or road. We handle collection, freight, customs and delivery, so you deal with one company from start to finish.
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
