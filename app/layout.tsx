import type { Metadata, Viewport } from 'next'
import { Suspense } from 'react'

import { Analytics } from '@vercel/analytics/next'
import { Toaster } from '@/components/ui/toaster'
import { MetaPixelPageView } from '@/components/analytics/MetaPixelPageView'
import { CookieConsent } from '@/components/analytics/CookieConsent'
import { QueryProvider } from '@/components/providers/query-provider'
import { CurrencyProvider } from '@/components/providers/currency-provider'
import { AuthHydrator } from '@/components/providers/auth-hydrator'
import { JsonLd, organizationLd, websiteLd } from '@/components/seo/JsonLd'
import { SITE_NAME, SITE_URL } from '@/lib/site/content'
import './globals.css'

// Import Urbanist font from Google Fonts with fallback
import { Urbanist } from 'next/font/google'

const urbanist = Urbanist({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap',
  fallback: ['system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif']
});

const DEFAULT_TITLE = 'Alcott Logistics | Global Shipping, Freight & Last-Mile Delivery'
const DEFAULT_DESCRIPTION =
  'Worldwide door-to-door shipping by express, air, sea and road. Instant parcel rates, freight forwarding, customs clearance, Shop & Ship and delivery, with tracking on every shipment.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: DEFAULT_TITLE, template: '%s | Alcott Logistics' },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    'door to door shipping worldwide', 'international courier', 'freight forwarder', 'air freight', 'sea freight', 'road freight',
    'customs clearance', 'shipping to Nigeria', 'shipping from Nigeria', 'freight forwarder Lagos', 'shop and ship', 'project cargo',
  ],
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'en_NG',
    url: '/',
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: ['/opengraph-image'],
  },
  twitter: { card: 'summary_large_image', title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, images: ['/opengraph-image'] },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#4043FF',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={urbanist.className}>
        <JsonLd data={[organizationLd, websiteLd]} />
        <QueryProvider>
          <CurrencyProvider>
            <AuthHydrator>
              {children}
            </AuthHydrator>
          </CurrencyProvider>
        </QueryProvider>
        <Toaster />
        <Analytics />

        {/* Consent-gated Meta Pixel. Suspense isolates MetaPixelPageView's
            useSearchParams() so the rest of the tree still statically prerenders. */}
        <Suspense fallback={null}>
          <MetaPixelPageView />
        </Suspense>
        <CookieConsent />
      </body>
    </html>
  )
}