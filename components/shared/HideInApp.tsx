'use client'

import type { ReactNode } from 'react'
import { useInApp } from '@/lib/in-app'

/** Website-only parts (site header, footer) that the Android app replaces with its own. */
export function HideInApp({ children }: { children: ReactNode }) {
  const inApp = useInApp()
  return inApp ? null : <>{children}</>
}
