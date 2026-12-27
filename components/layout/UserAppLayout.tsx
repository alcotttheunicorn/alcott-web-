'use client'

import { useState, useEffect, type ReactNode } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { AuthGuard } from '@/components/auth-guard'
import { useAuth } from '@/hooks/use-auth'
import { useInboxUnread } from '@/hooks/use-support'
import { useProfile } from '@/hooks/use-profile'
import { isAdmin as hasAdminRole } from '@/lib/rbac'
import { NAV_ITEMS, type UserNavKey } from '@/components/shared/nav-icons'
import { DesktopSidebar } from './DesktopSidebar'
import { MobileSidebar } from './MobileSidebar'
import { MobileBottomNav } from './MobileBottomNav'
import { AppHeader } from './AppHeader'
import { ProfileWelcomeModal } from '@/components/shared/profile-welcome-modal'
import { VerifyPaymentHandler } from '@/components/wallet/verify-payment-handler'
import { TopContactBar } from '@/components/landing/TopContactBar'
import { LandingHeader } from '@/components/landing/LandingHeader'
import { Footer } from '@/components/footer'
import { useInApp } from '@/lib/in-app'

interface HeaderTitleConfig {
  title: string
  onBack?: () => void
}

interface UserAppLayoutProps {
  children: ReactNode
  activeNav?: UserNavKey
  headerTitle?: HeaderTitleConfig
  searchPlaceholder?: string
  searchOnNavigateToSearchPage?: boolean
  showCurrencySelector?: boolean
  showNotifications?: boolean
  showSearch?: boolean
  contentBgClass?: string
  inboxBadge?: boolean
  // Lets logged-out visitors see the page inside the public site header and
  // footer instead of being sent to sign-in (Terms, Privacy, Help).
  allowGuests?: boolean
}

function UserAppLayoutInner({
  children,
  activeNav,
  headerTitle,
  searchPlaceholder,
  searchOnNavigateToSearchPage = true,
  showCurrencySelector = true,
  showNotifications = true,
  showSearch = true,
  contentBgClass = 'bg-[#F8F9FA]',
  inboxBadge,
}: UserAppLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const inApp = useInApp()
  const router = useRouter()
  const pathname = usePathname()
  const { user } = useAuth()
  const isAdmin = hasAdminRole(user?.role)
  const inboxUnread = useInboxUnread()
  const resolvedInboxBadge = inboxBadge ?? inboxUnread

  
  const { profile, query: profileQuery } = useProfile()
  const hasProfileName = Boolean(
    profile?.first_name?.trim() && profile?.last_name?.trim(),
  )
  // Only send someone to profile setup when their profile has actually loaded
  // and the name is missing. A profile that is still loading, not yet requested
  // (sign-in not confirmed) or failed to load (server waking up) is not "empty".
  const profileLoaded = profileQuery.isSuccess && Boolean(profile)
  const needsProfileSetup = profileLoaded && !hasProfileName && !isAdmin && !hasAdminRole(profile?.role)
  const [setupPromptedOnMount] = useState<boolean>(
    () => typeof window !== 'undefined' && sessionStorage.getItem('alcott_setupPrompted') === '1',
  )
  useEffect(() => {
    if (hasProfileName && setupPromptedOnMount) {
      sessionStorage.removeItem('alcott_setupPrompted')
    }
  }, [hasProfileName, setupPromptedOnMount])
  const returnedFromSetup = needsProfileSetup && setupPromptedOnMount
  const onLandingPage = ['/home', '/settings', '/orders', '/inbox', '/wallet', '/freight-quotes'].includes(pathname)
  const showWelcomeModal = needsProfileSetup && onLandingPage && !returnedFromSetup
  const forceSetupRedirect = needsProfileSetup && (!onLandingPage || returnedFromSetup)

  useEffect(() => {
    if (forceSetupRedirect) {
      sessionStorage.setItem('alcott_setupPrompted', '1')
      router.replace('/profile-setup')
    }
  }, [forceSetupRedirect, router])

  let resolvedActiveNav = activeNav
  if (!resolvedActiveNav) {
    for (const item of NAV_ITEMS) {
      if (item.comingSoon) continue
      if (pathname === item.href || pathname.startsWith(item.href + '/')) {
        resolvedActiveNav = item.key
        break
      }
    }
  }

  const backHandler =
    headerTitle?.onBack !== undefined
      ? headerTitle.onBack
      : headerTitle
      ? () => router.back()
      : undefined

  // Don't paint the app shell while we're bouncing to setup.
  if (forceSetupRedirect) return null

  // Inside the Android app: the app draws the top bar and tabs, so only the page.
  if (inApp) {
    return (
      <div className={`min-h-screen ${contentBgClass}`}>
        <VerifyPaymentHandler />
        <main className="pb-6">{children}</main>
      </div>
    )
  }

  return (
    <div className={`min-h-screen ${contentBgClass} flex flex-col`}>
      <VerifyPaymentHandler />
      <ProfileWelcomeModal
        open={showWelcomeModal}
        onComplete={() => {
          sessionStorage.setItem('alcott_setupPrompted', '1')
          router.push('/profile-setup')
        }}
      />
      <div className="flex flex-1 min-h-0">
        <DesktopSidebar activeNav={resolvedActiveNav} inboxBadge={resolvedInboxBadge} />
        {mobileMenuOpen && (
          <MobileSidebar onClose={() => setMobileMenuOpen(false)} activeNav={resolvedActiveNav} inboxBadge={resolvedInboxBadge} />
        )}

        <div className="flex-1 flex flex-col min-w-0">
          <AppHeader
            mobileMenuOpen={mobileMenuOpen}
            onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
            headerTitle={
              headerTitle
                ? { title: headerTitle.title, onBack: backHandler }
                : undefined
            }
            searchPlaceholder={searchPlaceholder}
            searchOnNavigateToSearchPage={searchOnNavigateToSearchPage}
            showCurrencySelector={showCurrencySelector}
            showNotifications={showNotifications}
            showSearch={showSearch}
            isAdmin={isAdmin}
          />

          <main className="flex-1 overflow-auto pb-20 lg:pb-6">
            {children}
          </main>

          <MobileBottomNav activeNav={resolvedActiveNav} inboxBadge={resolvedInboxBadge} />
        </div>
      </div>
    </div>
  )
}

function hasStoredToken(): boolean {
  try {
    return Boolean(
      window.localStorage.getItem('authToken') ?? window.sessionStorage.getItem('authToken'),
    )
  } catch {
    return false
  }
}

export function UserAppLayout({ allowGuests, ...props }: UserAppLayoutProps) {
  // null until mounted, so server and first client render match.
  const [signedIn, setSignedIn] = useState<boolean | null>(null)

  useEffect(() => {
    setSignedIn(hasStoredToken())
  }, [])

  if (allowGuests) {
    if (signedIn === null) return null
    if (!signedIn) {
      return (
        <div className="min-h-screen flex flex-col bg-white">
          <TopContactBar />
          <LandingHeader />
          <main className={`flex-1 w-full ${props.contentBgClass ?? 'bg-white'}`}>
            <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">{props.children}</div>
          </main>
          <Footer />
        </div>
      )
    }
    return <UserAppLayoutInner {...props} />
  }

  return (
    <AuthGuard>
      <UserAppLayoutInner {...props} />
    </AuthGuard>
  )
}
