'use client'

import { useEffect, useState } from 'react'
import apiClient from '@/lib/api-client'
import { setSession, clearSession } from '@/lib/auth-store'
import type { AuthUser } from '@/lib/api/types'

// The Android app opens website pages through here so the customer is already
// signed in: /app-session#t=<token>&u=<base64url user JSON>&next=/orders/123
// The token is in the # part of the address, which is never sent to a server
// or written to its logs. It is checked against the API before it is used.

const decodeUser = (value: string | null): AuthUser | null => {
  if (!value) return null
  try {
    const b64 = value.replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(
      Array.from(atob(b64), (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''),
    )
    const user = JSON.parse(json)
    return user && typeof user.email === 'string' ? user : null
  } catch {
    return null
  }
}

// Only pages on this site, never another address.
const safeNext = (value: string | null) => (value && value.startsWith('/') && !value.startsWith('//') ? value : '/home')

export default function AppSessionPage() {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1))
    const token = params.get('t') || ''
    const user = decodeUser(params.get('u'))
    const next = safeNext(params.get('next'))
    // Remove the token from the address bar and history straight away.
    window.history.replaceState(null, '', '/app-session')
    try {
      window.sessionStorage.setItem('alcott_inapp', '1')
    } catch {
      // Private mode: the user agent still marks the app.
    }
    if (!token || !user) {
      setFailed(true)
      return
    }
    apiClient
      .get('/profile', { headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => {
        const p = data?.data || {}
        setSession({ ...user, first_name: p.first_name ?? user.first_name, last_name: p.last_name ?? user.last_name, role: p.role ?? user.role }, token, true)
        window.location.replace(next)
      })
      .catch(() => {
        clearSession()
        setFailed(true)
      })
  }, [])

  return (
    <div className="flex min-h-screen items-center justify-center bg-white p-6 text-center">
      {failed ? (
        <div>
          <p className="text-lg font-bold text-[#14202E]">Please sign in again</p>
          <p className="mt-1 text-sm text-[#5B6675]">Your session has ended. Close this page and sign in to the Alcott app.</p>
        </div>
      ) : (
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#E6E8EE] border-t-[#3D47F2]" aria-label="Loading" />
      )}
    </div>
  )
}
