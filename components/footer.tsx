import Link from 'next/link'
import { CookiePreferencesLink } from '@/components/analytics/CookiePreferencesLink'
import { FACEBOOK, GOOGLE_REVIEW_URL, INSTAGRAM, LANES, LINKEDIN, routeLabel } from '@/lib/site/content'

const linkStyle = 'text-sm text-[#3A4654] transition-colors hover:text-[#4043FF]'

export function Footer() {
  return (
    <footer className="bg-white">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[1.5fr_repeat(3,1fr)_1.3fr] lg:gap-8 lg:px-10 lg:py-16">
        <div>
          <Link href="/" aria-label="Alcott home" className="inline-flex items-center">
            <img src="/alcott-small.png" alt="Alcott" className="h-10 w-auto" />
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#3A4654]">
            Door-to-door shipping worldwide for individuals and businesses, by express, air, sea and road, with customs clearance and delivery handled for you.
          </p>
        </div>
        <div>
          <h2 className="mb-4 text-base font-bold text-[#14202E]">Company</h2>
          <ul className="space-y-3">
            <li><Link href="/about" className={linkStyle}>About Alcott</Link></li>
            <li><Link href="/services" className={linkStyle}>Our services</Link></li>
            <li><Link href="/ship" className={linkStyle}>Shipping routes</Link></li>
            <li><Link href="/contact" className={linkStyle}>Contact us</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-base font-bold text-[#14202E]">Services</h2>
          <ul className="space-y-3">
            <li><Link href="/services/business-logistics" className={linkStyle}>For business</Link></li>
            <li><Link href="/services/air-freight" className={linkStyle}>Air freight</Link></li>
            <li><Link href="/services/sea-freight" className={linkStyle}>Sea freight</Link></li>
            <li><Link href="/services/road-freight" className={linkStyle}>Road freight</Link></li>
            <li><Link href="/services/customs-clearance" className={linkStyle}>Customs clearance</Link></li>
            <li><Link href="/shop-and-ship" className={linkStyle}>Shop &amp; Ship</Link></li>
            <li><Link href="/quote" className={linkStyle}>Request a freight quote</Link></li>
            <li><a href="/#quote" className={linkStyle}>Check parcel rates</a></li>
            <li><Link href="/search" className={linkStyle}>Track a shipment</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-base font-bold text-[#14202E]">Help</h2>
          <ul className="space-y-3">
            <li><Link href="/help" className={linkStyle}>Customer support</Link></li>
            <li><Link href="/guides" className={linkStyle}>Shipping guides</Link></li>
            <li><Link href="/duty-calculator" className={linkStyle}>Import duty calculator</Link></li>
            <li><Link href="/terms" className={linkStyle}>Terms and conditions</Link></li>
            <li><Link href="/policies" className={linkStyle}>Privacy policy</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-base font-bold text-[#14202E]">Contact</h2>
          <ul className="space-y-3 text-sm text-[#3A4654]">
            <li><a href="tel:+2349060007571" className={linkStyle}>+234 906 000 7571</a></li>
            <li><a href="mailto:info@alcott.com.ng" className={linkStyle}>info@alcott.com.ng</a></li>
            <li className="leading-relaxed">Suite 13, Departure Hall, Mobolaji Johnson Train Station, Alagomeji, Yaba, Lagos</li>
            <li className="flex flex-wrap gap-x-4 gap-y-2">
              <a href={INSTAGRAM} className={linkStyle}>Instagram</a>
              <a href={FACEBOOK} className={linkStyle}>Facebook</a>
              <a href={LINKEDIN} className={linkStyle}>LinkedIn</a>
            </li>
            <li>
              <a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-[#D6D9E4] px-3 py-1.5 text-sm font-bold text-[#14202E] transition-colors hover:border-[#4043FF] hover:text-[#4043FF]">
                <span aria-hidden="true" className="text-[#F5B400]">★</span> Review us on Google
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-[#EEF0F5]">
        <div className="mx-auto max-w-[1200px] px-5 py-6 sm:px-8 lg:px-10">
          <h2 className="mb-3 text-sm font-bold text-[#14202E]">Popular routes</h2>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {LANES.map((lane) => (
              <li key={lane.slug}><Link href={`/ship/${lane.slug}`} className={linkStyle}>{routeLabel(lane)}</Link></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-[#EEF0F5]">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-3 px-5 py-5 text-xs text-[#5B6675] sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
          <span>© {new Date().getFullYear()} Alcott Courier and Logistics Limited. All rights reserved.</span>
          <span className="flex flex-wrap gap-4">
            <Link href="/policies" className={linkStyle}>Privacy policy</Link>
            <Link href="/terms" className={linkStyle}>Terms</Link>
            <Link href="/help" className={linkStyle}>Support</Link>
            <CookiePreferencesLink className={linkStyle} />
          </span>
        </div>
      </div>
    </footer>
  )
}
