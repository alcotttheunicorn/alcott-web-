import type { Metadata } from 'next'
import { pageMeta } from '@/lib/site/meta'
import { PublicPageShell } from '@/components/public/PublicPageShell'
import { CheckList, Container, CtaBand, LinkCard, SectionHeading } from '@/components/marketing/MarketingBlocks'
import { JsonLd, breadcrumbLd } from '@/components/seo/JsonLd'
import { LEGAL_NAME, SERVICES } from '@/lib/site/content'

export const metadata: Metadata = pageMeta('About Alcott Logistics', 'Alcott coordinates door-to-door shipping worldwide by express, air, sea and road: parcels, freight, project cargo, customs clearance and delivery, from our head office in Lagos.', '/about')

export default function AboutPage() {
  return (
    <PublicPageShell kicker="About us" title="Door-to-door shipping, worldwide">
      <JsonLd data={breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'About', path: '/about' }])} />
      <section className="py-14 sm:py-20">
        <Container className="grid gap-12 lg:grid-cols-2">
          <div className="space-y-5 text-lg leading-relaxed text-[#3A4654]">
            <p>
              Alcott Logistics ({LEGAL_NAME}) is a one-stop shipping company. From our head office in Lagos, we coordinate door-to-door shipping between almost any two countries, by express, air, sea or road, for everything from small packages to heavy equipment.
            </p>
            <p>
              Our team has hands-on experience in international shipping, freight forwarding and complex project cargo, including out-of-gauge and breakbulk freight. With partners at origin and destination around the world, we handle the whole journey: collection, freight, customs at both ends and delivery to the door.
            </p>
            <p>
              Book, pay and track shipments online at alcott.com.ng or in the Alcott app, and talk to a real person whenever you need to.
            </p>
          </div>
          <div className="rounded-3xl bg-[#F3F5FF] p-8">
            <SectionHeading title="Why customers choose Alcott" />
            <CheckList
              items={[
                'One contact from collection to delivery, anywhere in the world',
                'Express, air, sea and road freight under one roof',
                'Instant parcel rates and online booking',
                'Duty and charges explained before you ship',
                'Tracking on every shipment',
                'Experience with heavy and oversized cargo',
                'Offices in Yaba and at Lagos airport (MMA2)',
              ]}
            />
          </div>
        </Container>
      </section>
      <section className="bg-[#F7F8FC] py-14 sm:py-20">
        <Container>
          <SectionHeading kicker="What we do" title="Our services" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((s) => <LinkCard key={s.slug} href={`/services/${s.slug}`} title={s.name} text={s.short} />)}
          </div>
        </Container>
      </section>
      <CtaBand title="Let's move something together" text="Get an instant parcel rate, or talk to us about freight and business logistics." message="Hello Alcott, I would like to know more about your services." />
    </PublicPageShell>
  )
}
