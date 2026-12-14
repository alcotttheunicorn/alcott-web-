import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'Alcott Riders',
  description: 'Get delivery requests near you and get paid weekly.',
  manifest: '/rider.webmanifest',
  appleWebApp: { capable: true, title: 'Alcott Riders', statusBarStyle: 'default' },
  icons: { icon: '/rider/icon-192.png', apple: '/rider/apple-touch-icon.png' },
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#3D47F2',
  viewportFit: 'cover',
}

export default function RiderRootLayout({ children }: { children: ReactNode }) {
  return <div className="mx-auto min-h-[100dvh] max-w-md bg-[#F6F7FB] text-[#14202E] shadow-[0_0_0_1px_#EEF0F4]">{children}</div>
}
