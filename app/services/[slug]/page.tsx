import type { Metadata } from 'next'
import { pageMeta } from '@/lib/site/meta'
import { notFound } from 'next/navigation'
import { PublicPageShell } from '@/components/public/PublicPageShell'
import { Breadcrumbs, CheckList, Container, CtaBand, FaqList, LinkCard, QuoteButtons, SectionHeading, Steps } from '@/components/marketing/MarketingBlocks'
import { JsonLd, breadcrumbLd, faqLd, serviceLd } from '@/components/seo/JsonLd'
import { LANES, SERVICES, quoteHrefForService, routeLabel } from '@/lib/site/content'

type Props = { params: { slug: string } }

export const dynamicParams = false

export function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.slug }))
}

export function generateMetadata({ params }: Props): Metadata {
  const service = SERVICES.find((s) => s.slug === params.slug)
  if (!service) return {}
  return pageMeta(service.title, service.description, `/services/${service.slug}`)
}

export default function ServicePage({ params }: Props) {
  const service = SERVICES.find((s) => s.slug === params.slug)
  if (!service) notFound()
  const path = `/services/${service.slug}`
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }, { name: service.name, path }]
  const others = SERVICES.filter((s) => s.slug !== service.slug).slice(0, 3)

  return (
    <PublicPageShell
      title={service.title}
      heroContent={
        <>
          <p className="max-w-2xl text-lg leading-relaxed text-[#3A4654]">{service.intro}</p>
          <div className="mt-7"><QuoteButtons message={service.quoteMessage} quoteHref={quoteHrefForService(service.slug)} /></div>
        </>
      }
    >
      <JsonLd data={[breadcrumbLd(crumbs), serviceLd(service.name, service.description, path), faqLd(service.faqs)]} />
      <Container className="pt-6"><Breadcrumbs items={crumbs} /></Container>

      <section className="py-10 sm:py-14">
        <Container>
          <div className="grid gap-5 sm:grid-cols-2">
            {service.points.map((p) => (
              <div key={p.title} className="rounded-2xl border border-[#E6E8EE] bg-white p-6">
                <h2 className="text-lg font-bold text-[#14202E]">{p.title}</h2>
                <p className="mt-2 leading-relaxed text-[#3A4654]">{p.text}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {service.slug === 'customs-clearance' && (
        <Container className="pb-10">
          <a href="/duty-calculator" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#4043FF] bg-[#F3F5FF] p-6 hover:bg-[#EEF0FF]">
            <span>
              <span className="block text-lg font-bold text-[#14202E]">Importing into Nigeria? Estimate your duty</span>
              <span className="block text-sm text-[#3A4654]">Our free calculator works it out the same way Customs does on a PAAR.</span>
            </span>
            <span className="text-sm font-bold text-[#4043FF]">Open the duty calculator →</span>
          </a>
        </Container>
      )}

      <section className="bg-[#F7F8FC] py-14 sm:py-20">
        <Container>
          <SectionHeading kicker="How it works" title={`${service.name} with Alcott`} />
          <Steps steps={service.steps} />
        </Container>
      </section>

      <section className="py-14 sm:py-20">
        <Container className="grid gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading kicker="Who it's for" title="Built for" />
            <CheckList items={service.forWho} />
          </div>
          <div>
            <SectionHeading kicker="FAQ" title="Common questions" />
            <FaqList faqs={service.faqs} />
          </div>
        </Container>
      </section>

      <section className="bg-[#F7F8FC] py-14 sm:py-20">
        <Container>
          <SectionHeading kicker="Popular routes" title="Where we ship" />
          <div className="flex flex-wrap gap-3">
            {LANES.map((l) => (
              <a key={l.slug} href={`/ship/${l.slug}`} className="rounded-full border border-[#E6E8EE] bg-white px-4 py-2 text-sm font-semibold text-[#14202E] hover:border-[#4043FF] hover:text-[#4043FF]">
                <span aria-hidden="true">{l.flag}</span> {routeLabel(l)}
              </a>
            ))}
          </div>
          <div className="mt-14">
            <SectionHeading title="Other services" />
            <div className="grid gap-5 sm:grid-cols-3">
              {others.map((s) => <LinkCard key={s.slug} href={`/services/${s.slug}`} title={s.name} text={s.short} />)}
            </div>
          </div>
        </Container>
      </section>

      <CtaBand title="Ready to ship?" text="Request a freight quote online, check parcel rates instantly, or message us on WhatsApp." message={service.quoteMessage} quoteHref={quoteHrefForService(service.slug)} />
    </PublicPageShell>
  )
}
