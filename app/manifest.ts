import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Alcott Logistics',
    short_name: 'Alcott',
    description: 'Ship, pay and track parcels and freight worldwide, door to door.',
    start_url: '/home',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#4043FF',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
