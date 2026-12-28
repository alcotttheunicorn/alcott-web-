import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PublicPageShell } from '@/components/public/PublicPageShell'
import { Breadcrumbs, CheckList, Container, CtaBand, FaqList, LinkCard, SectionHeading } from '@/components/marketing/MarketingBlocks'
import { JsonLd, breadcrumbLd, faqLd } from '@/components/seo/JsonLd'
import { SERVICES, SITE_NAME, SITE_URL } from '@/lib/site/content'
import { GUIDES } from '@/lib/site/guides'
import { pageMeta } from '@/lib/site/meta'

type Props = { params: { slug: string } }

export const dynamicParams = false

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }))
}

export function generateMetadata({ params }: Props): Metadata {
  const guide = GUIDES.find((g) => g.slug === params.slug)
  if (!guide) return {}
  return pageMeta(guide.title, guide.description, `/guides/${guide.slug}`)
}

export default function GuidePage({ params }: Props) {
  const guide = GUIDES.find((g) => g.slug === params.slug)
  if (!guide) notFound()
  const path = `/guides/${guide.slug}`
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Guides', path: '/guides' }, { name: guide.title, path }]
  const services = SERVICES.filter((s) => guide.services.includes(s.slug))
  const more = GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 3)
  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.description,
    dateModified: guide.updated,
    datePublished: guide.updated,
    mainEntityOfPage: `${SITE_URL}${path}`,
    image: `${SITE_URL}/opengraph-image`,
    author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    publisher: { '@id': `${SITE_URL}/#organization` },
  }

  return (
    <PublicPageShell kicker={`Guide · ${guide.minutes} min read`} title={guide.title} heroContent={<p className="max-w-2xl text-lg leading-relaxed text-[#3A4654]">{guide.summary}</p>}>
      <JsonLd data={[breadcrumbLd(crumbs), articleLd, faqLd(guide.faqs)]} />
      <Container className="pt-6"><Breadcrumbs items={crumbs} /></Container>

      <article className="py-8 sm:py-12">
        <Container className="grid gap-12 lg:grid-cols-[1fr_320px]">
          <div className="max-w-3xl space-y-10">
            {guide.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-2xl font-extrabold tracking-tight text-[#14202E]">{section.heading}</h2>
                {section.paragraphs?.map((p) => <p key={p.slice(0, 40)} className="mt-4 text-[17px] leading-relaxed text-[#3A4654]">{p}</p>)}
                {section.table && (
                  <div className="mt-5 overflow-x-auto rounded-2xl border border-[#E6E8EE]">
                    <table className="w-full min-w-[520px] text-left text-sm">
                      <thead className="bg-[#F3F5FF] text-[#14202E]">
                        <tr>{section.table.head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-bold">{h}</th>)}</tr>
                      </thead>
                      <tbody className="divide-y divide-[#E6E8EE] text-[#3A4654]">
                        {section.table.rows.map((row) => (
                          <tr key={row.join('|')}>{row.map((cell, i) => (i === 0 ? <th key={i} scope="row" className="px-4 py-3 font-semibold text-[#14202E]">{cell}</th> : <td key={i} className="px-4 py-3">{cell}</td>))}</tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {section.list && <div className="mt-5"><CheckList items={section.list} /></div>}
              </section>
            ))}
            <section>
              <SectionHeading kicker="FAQ" title="Common questions" />
              <FaqList faqs={guide.faqs} />
            </section>
            <p className="text-sm text-[#5B6675]">Updated {new Date(guide.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. General information only; rules and charges change, so ask us about your shipment.</p>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-40 lg:self-start">
            <div className="rounded-2xl bg-[#F3F5FF] p-5">
              <p className="font-bold text-[#14202E]">Need a price?</p>
              <p className="mt-1 text-sm text-[#3A4654]">Check parcel rates instantly or estimate Nigerian import duty.</p>
              <div className="mt-4 flex flex-col gap-2 text-sm font-bold">
                <Link href="/#quote" className="rounded-full bg-[#4043FF] px-4 py-2.5 text-center text-white hover:bg-[#3134E0]">Check rates</Link>
                <Link href="/duty-calculator" className="rounded-full border border-[#D6D9E4] bg-white px-4 py-2.5 text-center text-[#14202E] hover:border-[#4043FF]">Duty calculator</Link>
              </div>
            </div>
            {services.map((s) => <LinkCard key={s.slug} href={`/services/${s.slug}`} title={s.name} text={s.short} />)}
          </aside>
        </Container>
      </article>

      <section className="bg-[#F7F8FC] py-14 sm:py-20">
        <Container>
          <SectionHeading title="More guides" />
          <div className="grid gap-5 sm:grid-cols-3">
            {more.map((g) => <LinkCard key={g.slug} href={`/guides/${g.slug}`} title={g.title} text={g.summary} />)}
          </div>
        </Container>
      </section>
      <CtaBand title="Let us handle it" text="Door-to-door shipping worldwide by express, air, sea and road, with customs handled at both ends." message="Hello Alcott, I read your shipping guide and would like a quote." />
    </PublicPageShell>
  )
}
