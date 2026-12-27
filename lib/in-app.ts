'use client'

import { useEffect, useState } from 'react'

// Pages opened inside the Alcott Android app: the app adds "AlcottApp" to the
// browser's user agent, and draws its own top bar and tabs, so the website's
// header, sidebar, bottom tabs and cookie banner are hidden there.

export function isInApp(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return /\bAlcottApp\b/.test(window.navigator.userAgent) || window.sessionStorage.getItem('alcott_inapp') === '1'
  } catch {
    return false
  }
}

/** false on the server and the first render, then the real answer. */
export function useInApp(): boolean {
  const [inApp, setInApp] = useState(false)
  useEffect(() => setInApp(isInApp()), [])
  return inApp
}
