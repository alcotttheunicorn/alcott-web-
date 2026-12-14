'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { signInWithGoogle } from '@/lib/api/auth-api'
import { setSession } from '@/lib/auth-store'
import { trackLogin } from '@/lib/analytics/metaPixel'
import { toast } from '@/components/ui/use-toast'

/* Google Identity Services: Google draws its own button and hands us an ID token,
   which the server checks with Google before signing the person in. */

type GoogleCredentialResponse = { credential?: string }
type GoogleId = {
  initialize: (opts: Record<string, unknown>) => void
  renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void
}
declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleId } }
  }
}

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ''
const SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

let scriptPromise: Promise<void> | null = null
function loadGoogleScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'))
  if (window.google?.accounts?.id) return Promise.resolve()
  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const s = document.createElement('script')
      s.src = SCRIPT_SRC
      s.async = true
      s.defer = true
      s.onload = () => resolve()
      s.onerror = () => {
        scriptPromise = null
        reject(new Error('Google script failed to load'))
      }
      document.head.appendChild(s)
    })
  }
  return scriptPromise
}

export const googleSignInEnabled = Boolean(CLIENT_ID)

/**
 * variant "full": wide "Continue with Google" button.
 * variant "icon": round Google icon, for the "or continue with" row.
 */
type ButtonProps = { variant?: 'full' | 'icon'; text?: 'continue_with' | 'signin_with' | 'signup_with' }

// Wrapped in Suspense because it reads the ?redirect= query string.
export function GoogleSignInButton(props: ButtonProps) {
  if (!CLIENT_ID) return null
  return (
    <Suspense fallback={null}>
      <GoogleButtonInner {...props} />
    </Suspense>
  )
}

function GoogleButtonInner({ variant = 'full', text = 'continue_with' }: ButtonProps) {
  const ref = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectUrl = searchParams.get('redirect')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!CLIENT_ID || !ref.current) return
    let cancelled = false

    const onCredential = async (response: GoogleCredentialResponse) => {
      if (!response?.credential) return
      setBusy(true)
      try {
        const res = await signInWithGoogle(response.credential)
        const { user, token, is_new } = res?.data || ({} as { user?: never; token?: string; is_new?: boolean })
        if (!user || !token) throw new Error('Unexpected response from server. Please try again.')
        // Google sign-in is a deliberate choice on this device, so stay signed in.
        setSession(user, token, true)
        trackLogin()
        toast({ title: is_new ? 'Welcome to Alcott!' : 'Welcome back!', description: `Hello ${user.first_name || ''}!` })
        const needsDetails = !user.first_name || !user.last_name || !user.phone_number
        router.push(needsDetails ? '/profile-setup' : redirectUrl || '/home')
      } catch (err: unknown) {
        const e = err as { response?: { data?: { message?: string } }; message?: string }
        toast({ title: 'Google sign-in failed', description: e?.response?.data?.message || e?.message || 'Please try again.' })
      } finally {
        setBusy(false)
      }
    }

    loadGoogleScript()
      .then(() => {
        if (cancelled || !ref.current || !window.google?.accounts?.id) return
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: onCredential,
          ux_mode: 'popup',
          auto_select: false,
          cancel_on_tap_outside: true,
          use_fedcm_for_prompt: true,
        })
        const width = Math.min(400, Math.max(220, ref.current.offsetWidth || 320))
        window.google.accounts.id.renderButton(
          ref.current,
          variant === 'icon'
            ? { type: 'icon', shape: 'circle', theme: 'outline', size: 'large' }
            : { type: 'standard', shape: 'pill', theme: 'outline', size: 'large', text, logo_alignment: 'center', width },
        )
      })
      .catch(() => !cancelled && setFailed(true))

    return () => {
      cancelled = true
    }
  }, [variant, text, redirectUrl, router])

  if (!CLIENT_ID) return null

  return (
    <div className={variant === 'icon' ? 'inline-flex' : 'w-full'}>
      <div ref={ref} className={`${variant === 'icon' ? 'inline-flex' : 'flex w-full justify-center'} ${busy ? 'pointer-events-none opacity-60' : ''}`} aria-busy={busy} />
      {failed && <p className="mt-2 text-center text-xs text-red-600">Google sign-in couldn&apos;t load. Check your connection, or sign in with your password.</p>}
    </div>
  )
}
