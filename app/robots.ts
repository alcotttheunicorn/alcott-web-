import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site/content'

// Signed-in app pages and admin are kept out of search results.
const PRIVATE = [
  '/admin', '/admin-print', '/home', '/orders', '/wallet', '/topup', '/transactions', '/receipts', '/inbox',
  '/settings', '/profile-setup', '/shipment', '/claims', '/freight-quotes', '/rates', '/locations', '/rider',
  '/team-invite', '/app-session', '/shop/cart', '/shop/orders', '/api',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: PRIVATE }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
