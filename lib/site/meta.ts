import type { Metadata } from 'next'

/** Title, description, canonical URL and share card for a public page. */
export function pageMeta(title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title: `${title} | Alcott Logistics`, description, url: path, siteName: 'Alcott Logistics', type: 'website', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title: `${title} | Alcott Logistics`, description, images: ['/opengraph-image'] },
  }
}
