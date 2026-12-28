import type { Metadata } from 'next'
import { pageMeta } from '@/lib/site/meta'
import { notFound } from 'next/navigation'
import { PublicPageShell } from '@/components/public/PublicPageShell'
import { Breadcrumbs, CheckList, Container, CtaBand, FaqList, LinkCard, QuoteButtons, SectionHeading } from '@/components/marketing/MarketingBlocks'
import { JsonLd, breadcrumbLd, faqLd, serviceLd } from '@/components/seo/JsonLd'
import { LANES, SERVICES, quoteHrefForLane } from '@/lib/site/content'

type Props = { params: { lane: string } }

export const dynamicParams = false

export function generateStaticParams() {
  return LANES.map((l) => ({ lane: l.slug }))
}

export function generateMetadata({ params }: Props): Metadata {
  const lane = LANES.find((l) => l.slug === params.lane)
  if (!lane) return {}
  return pageMeta(lane.title, lane.description, `/ship/${lane.slug}`)
}

export default function LanePage({ params }: Props) {
  const lane = LANES.find((l) => l.slug === params.lane)
  if (!lane) notFound()
  const path = `/ship/${lane.slug}`
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Routes', path: '/ship' }, { name: lane.title, path }]
  const message = `Hello Alcott, I would like a quote to ship from ${lane.from} to ${lane.to}.`
  const related = LANES.filter((l) => l.direction === lane.direction && l.slug !== lane.slug).slice(0, 3)
  const services = SERVICES.filter((s) => ['international-shipping', 'air-freight', 'sea-freight', 'customs-clearance'].includes(s.slug))

  return (
    <PublicPageShell
      kicker={lane.direction === 'import' ? 'Ship to Nigeria' : lane.direction === 'export' ? 'Ship from Nigeria' : 'Worldwide route'}
      title={`${lane.flag} ${lane.title}`}
      heroContent={
        <>
          <p className="max-w-2xl text-lg leading-relaxed text-[#3A4654]">{lane.intro}</p>
          <div className="mt-7"><QuoteButtons message={message} quoteHref={quoteHrefForLane(lane)} /></div>
        </>
      }
    >
      <JsonLd data={[breadcrumbLd(crumbs), serviceLd(lane.title, lane.description, path), faqLd(lane.faqs)]} />
      <Container className="pt-6"><Breadcrumbs items={crumbs} /></Container>

      <section className="py-10 sm:py-14">
        <Container>
          <SectionHeading kicker="Options" title="How you can ship" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {lane.modes.map((m) => (
              <div key={m.name} className="rounded-2xl border border-[#E6E8EE] bg-white p-6">
                <h3 className="text-lg font-bold text-[#14202E]">{m.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#3A4654]">{m.text}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="bg-[#F7F8FC] py-14 sm:py-20">
        <Container className="grid gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading kicker="Popular" title={`What people ship from ${lane.from} to ${lane.to}`} />
            <CheckList items={lane.popular} />
          </div>
          <div>
            <SectionHeading kicker="Before you ship" title="Tips for a smooth delivery" />
            <CheckList items={lane.tips} />
          </div>
        </Container>
      </section>

      <section className="py-14 sm:py-20">
        <Container className="grid gap-12 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <SectionHeading kicker="FAQ" title="Common questions" />
            <FaqList faqs={lane.faqs} />
          </div>
          <div>
            <SectionHeading title="Related services" />
            <div className="grid gap-4">
              {services.map((s) => <LinkCard key={s.slug} href={`/services/${s.slug}`} title={s.name} text={s.short} />)}
            </div>
          </div>
        </Container>
      </section>

      {related.length > 0 && (
        <section className="bg-[#F7F8FC] py-14 sm:py-20">
          <Container>
            <SectionHeading title="Other routes" />
            <div className="grid gap-5 sm:grid-cols-3">
              {related.map((l) => <LinkCard key={l.slug} href={`/ship/${l.slug}`} badge={l.flag} title={l.title} text={l.description} />)}
            </div>
          </Container>
        </section>
      )}

      <CtaBand title={`Ship from ${lane.from} to ${lane.to} today`} text="Request a freight quote online, check parcel rates instantly, or message us on WhatsApp." message={message} quoteHref={quoteHrefForLane(lane)} />
    </PublicPageShell>
  )
}
