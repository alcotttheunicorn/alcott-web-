import type { MetadataRoute } from 'next'
import { PUBLIC_PATHS, SITE_URL } from '@/lib/site/content'
import { GUIDES } from '@/lib/site/guides'

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  const paths = [...PUBLIC_PATHS, '/duty-calculator', '/guides', ...GUIDES.map((g) => `/guides/${g.slug}`)]
  return paths.map((path) => ({
    url: `${SITE_URL}${path === '/' ? '' : path}`,
    lastModified: now,
    changeFrequency: path === '/' ? ('weekly' as const) : ('monthly' as const),
    priority: path === '/' ? 1 : path.split('/').length > 2 ? 0.7 : 0.8,
  }))
}
