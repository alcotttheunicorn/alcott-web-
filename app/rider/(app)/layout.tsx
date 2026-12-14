'use client'

import { useEffect, type ReactNode } from 'react'
import { RiderProvider } from '@/components/rider/RiderProvider'
import { NetBanner, Toast } from '@/components/rider/ui'

export default function RiderAppLayout({ children }: { children: ReactNode }) {
  useEffect(() => {
    // Installable app + notifications.
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  }, [])
  return (
    <RiderProvider>
      <NetBanner />
      <Toast />
      {children}
    </RiderProvider>
  )
}
