import { EMAIL, FACEBOOK, GOOGLE_MAPS_URL, HEAD_OFFICE, INSTAGRAM, LEGAL_NAME, LINKEDIN, PHONE_E164, SITE_NAME, SITE_URL, type Faq } from '@/lib/site/content'

/** Renders structured data for search engines. Safe in server and client components. */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      // JSON.stringify output with "<" escaped cannot break out of the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}

export const organizationLd = {
  '@context': 'https://schema.org',
  '@type': ['Organization', 'LocalBusiness'],
  '@id': `${SITE_URL}/#organization`,
  name: SITE_NAME,
  legalName: LEGAL_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/icon-512.png`,
  image: `${SITE_URL}/opengraph-image`,
  email: EMAIL,
  telephone: PHONE_E164,
  description: 'Worldwide door-to-door shipping by express, air, sea and road: parcels, freight forwarding, project cargo, customs clearance and delivery. Head office in Lagos, Nigeria.',
  address: {
    '@type': 'PostalAddress',
    streetAddress: HEAD_OFFICE.street,
    addressLocality: HEAD_OFFICE.locality,
    addressRegion: HEAD_OFFICE.region,
    addressCountry: HEAD_OFFICE.country,
  },
  areaServed: 'Worldwide',
  sameAs: [INSTAGRAM, FACEBOOK, LINKEDIN],
  hasMap: GOOGLE_MAPS_URL,
  contactPoint: [{ '@type': 'ContactPoint', telephone: PHONE_E164, email: EMAIL, contactType: 'customer service', areaServed: 'NG', availableLanguage: ['English'] }],
}

export const websiteLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: SITE_URL,
  publisher: { '@id': `${SITE_URL}/#organization` },
  potentialAction: {
    '@type': 'SearchAction',
    target: `${SITE_URL}/search?tracking-id={tracking_id}&submit=1`,
    'query-input': 'required name=tracking_id',
  },
}

export function faqLd(faqs: Faq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: `${SITE_URL}${item.path}` })),
  }
}

export function serviceLd(name: string, description: string, path: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name,
    description,
    url: `${SITE_URL}${path}`,
    provider: { '@id': `${SITE_URL}/#organization` },
    areaServed: 'Worldwide',
  }
}
