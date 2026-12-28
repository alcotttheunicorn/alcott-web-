import type { Metadata } from 'next'
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { PublicPageShell } from '@/components/public/PublicPageShell'
import { Container, SectionHeading } from '@/components/marketing/MarketingBlocks'
import { JsonLd, breadcrumbLd } from '@/components/seo/JsonLd'
import { EMAIL, INSTAGRAM, OFFICES, PHONE, PHONE_E164, whatsappLink } from '@/lib/site/content'

export const metadata: Metadata = {
  title: 'Contact Alcott Logistics',
  description: `Call ${PHONE}, chat on WhatsApp or email ${EMAIL}. Visit our head office in Yaba, Lagos, or our office at MMA2, Lagos airport.`,
  alternates: { canonical: '/contact' },
}

export default function ContactPage() {
  const channels = [
    { icon: MessageCircle, label: 'WhatsApp', value: 'Chat with us', href: whatsappLink('Hello Alcott, ') },
    { icon: Phone, label: 'Phone', value: PHONE, href: `tel:${PHONE_E164}` },
    { icon: Mail, label: 'Email', value: EMAIL, href: `mailto:${EMAIL}` },
  ]
  return (
    <PublicPageShell kicker="Contact" title="Talk to us">
      <JsonLd data={breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }])} />
      <section className="py-14 sm:py-20">
        <Container>
          <div className="grid gap-5 sm:grid-cols-3">
            {channels.map(({ icon: Icon, label, value, href }) => (
              <a key={label} href={href} className="group rounded-2xl border border-[#E6E8EE] bg-white p-6 transition-colors hover:border-[#4043FF]">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF0FF] text-[#4043FF]"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-[#5B6675]">{label}</p>
                <p className="mt-1 text-lg font-bold text-[#14202E] group-hover:text-[#4043FF]">{value}</p>
              </a>
            ))}
          </div>

          <div className="mt-16">
            <SectionHeading kicker="Visit" title="Our offices" />
            <div className="grid gap-5 sm:grid-cols-2">
              {OFFICES.map((office) => (
                <div key={office.name} className="rounded-2xl border border-[#E6E8EE] bg-white p-6">
                  <div className="flex items-center gap-2 text-[#4043FF]"><MapPin className="h-5 w-5" aria-hidden="true" /><h3 className="text-lg font-bold text-[#14202E]">{office.name}</h3></div>
                  <address className="mt-3 not-italic leading-relaxed text-[#3A4654]">
                    {office.lines.map((line) => <span key={line} className="block">{line}</span>)}
                  </address>
                  <p className="mt-3 text-sm text-[#5B6675]">{office.note}</p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(office.lines.join(', '))}`}
                    className="mt-4 inline-block text-sm font-bold text-[#4043FF] hover:underline"
                  >
                    Open in Google Maps
                  </a>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-12 text-[#3A4654]">
            Follow us on <a href={INSTAGRAM} className="font-bold text-[#4043FF] hover:underline">Instagram @alcottlogistics</a> for updates and offers.
          </p>
        </Container>
      </section>
    </PublicPageShell>
  )
}
