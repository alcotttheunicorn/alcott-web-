'use client'

import { useEffect, type ReactNode } from 'react'
import { RiderProvider, useRider } from '@/components/rider/RiderProvider'
import { Application } from '@/components/rider/Application'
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
      <Gate>{children}</Gate>
    </RiderProvider>
  )
}

/** Riders who signed up themselves see their application until Alcott approves them. */
function Gate({ children }: { children: ReactNode }) {
  const { me } = useRider()
  if (me && me.rider.status !== 'ACTIVE') return <Application />
  return <>{children}</>
}
