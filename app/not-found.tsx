import Link from 'next/link'
import { PublicPageShell } from '@/components/public/PublicPageShell'
import { Container } from '@/components/marketing/MarketingBlocks'

export default function NotFound() {
  return (
    <PublicPageShell kicker="404" title="We couldn't find that page">
      <section className="py-14 sm:py-20">
        <Container>
          <p className="max-w-xl text-lg text-[#3A4654]">The link may be old or mistyped. Here are some places to start:</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {[
              ['/', 'Home'],
              ['/search', 'Track a shipment'],
              ['/#quote', 'Check rates'],
              ['/services', 'Services'],
              ['/help', 'Help centre'],
              ['/contact', 'Contact us'],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="rounded-full border border-[#D6D9E4] px-5 py-2.5 text-sm font-bold text-[#14202E] hover:border-[#4043FF] hover:text-[#4043FF]">
                {label}
              </Link>
            ))}
          </div>
        </Container>
      </section>
    </PublicPageShell>
  )
}
