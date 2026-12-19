'use client'

import { useState, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { listNotifications, markNotificationsRead } from '@/lib/api/notifications-api'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/use-auth'
import { useProfile } from '@/hooks/use-profile'
import { useCurrency, type CurrencyCode } from '@/components/providers/currency-provider'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog'

interface HeaderActionsProps {
  showCurrencySelector?: boolean
  showNotifications?: boolean
  isAdmin?: boolean
  compact?: boolean
  // The admin design: segmented currency, round bell, initials with name and role.
  adminLook?: boolean
  roleLabel?: string
}

const currencies: { code: CurrencyCode; symbol: string; name: string }[] = [
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
]

const NOTIFICATION_TONE: Record<string, string> = {
  SHIPMENT_BOOKED: 'bg-indigo-100 text-indigo-500',
  SHIPMENT_UPDATE: 'bg-indigo-100 text-indigo-500',
  SHIPMENT_DELIVERED: 'bg-emerald-100 text-emerald-500',
  QUOTE_READY: 'bg-amber-100 text-amber-500',
  CLAIM_UPDATE: 'bg-red-100 text-red-500',
  WALLET: 'bg-emerald-100 text-emerald-500',
  MESSAGE: 'bg-amber-100 text-amber-500',
}

const dayLabel = (iso: string) => {
  const d = new Date(iso)
  const today = new Date()
  const yesterday = new Date(Date.now() - 86400000)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function HeaderActions({ showCurrencySelector = true, showNotifications = true, isAdmin = false, compact = false, adminLook = false, roleLabel }: HeaderActionsProps) {
  const router = useRouter()
  const { displayName, profile } = useProfile()
  const { logout } = useAuth()
  const { currency: selectedCurrency, setCurrency } = useCurrency()
  const [openMenu, setOpenMenu] = useState<'currency' | 'notifications' | 'profile' | null>(null)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const notificationsButtonRef = useRef<HTMLButtonElement>(null)
  const [notificationsPos, setNotificationsPos] = useState<{ top: number; right: number } | null>(null)

  const closeMenu = () => setOpenMenu(null)
  const queryClient = useQueryClient()
  const notificationsQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: listNotifications,
    enabled: showNotifications && Boolean(profile),
    refetchInterval: 60000,
    retry: false,
  })
  const notifications = notificationsQuery.data?.items ?? []
  const unread = notificationsQuery.data?.unread ?? 0
  const markAllRead = async () => {
    if (!unread) return
    await markNotificationsRead().catch(() => undefined)
    queryClient.invalidateQueries({ queryKey: ['notifications'] })
  }

  const toggleNotifications = () => {
    if (openMenu === 'notifications') {
      closeMenu()
      return
    }
    const button = notificationsButtonRef.current
    if (button) {
      const rect = button.getBoundingClientRect()
      const menuWidth = Math.min(352, window.innerWidth - 32)
      const right = Math.min(window.innerWidth - rect.right - 8, window.innerWidth - menuWidth - 16)
      setNotificationsPos({ top: rect.bottom + 8, right: Math.max(right, 16) })
    }
    setOpenMenu('notifications')
  }

  const initials = (displayName ?? 'A').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')

  return (
    <div className={`flex shrink-0 items-center ${adminLook ? 'gap-3.5' : 'gap-2 lg:gap-3'}`}>
      {adminLook && showCurrencySelector && (
        <div role="group" aria-label="Currency" className="hidden gap-1 rounded-xl bg-[#EEF0F5] p-1 md:flex">
          {currencies.map((c) => (
            <button key={c.code} type="button" aria-pressed={selectedCurrency === c.code} onClick={() => setCurrency(c.code)} className={`h-[34px] whitespace-nowrap rounded-[9px] px-3.5 text-sm ${selectedCurrency === c.code ? 'bg-white font-semibold text-[#14202E] shadow-[0_1px_3px_rgba(20,32,46,.12)]' : 'font-medium text-[#475467]'}`}>
              {c.symbol} {c.code}
            </button>
          ))}
        </div>
      )}
      {!adminLook && showCurrencySelector && (
        <div className="relative hidden md:block">
          <button
            type="button"
            onClick={() => setOpenMenu((menu) => menu === 'currency' ? null : 'currency')}
            aria-expanded={openMenu === 'currency'}
            className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            {selectedCurrency === 'NGN' ? '₦ NGN' : '$ USD'}
            <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
          </button>
          {openMenu === 'currency' && (
            <div className="absolute right-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl">
              {currencies.map((currency) => (
                <button
                  key={currency.code}
                  type="button"
                  onClick={() => { setCurrency(currency.code); closeMenu() }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[#F0F0FF] ${selectedCurrency === currency.code ? 'font-bold text-[#4043FF]' : 'text-gray-700'}`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E0E0FF] text-xs font-bold text-[#4043FF]">
                      {currency.symbol}
                    </span>
                    <span className="flex flex-col leading-tight">
                      <span className="text-sm font-semibold">{currency.code}</span>
                      <span className="text-[10px] font-normal text-gray-400">{currency.name}</span>
                    </span>
                  </span>
                  {selectedCurrency === currency.code && (
                    <svg className="h-4 w-4 text-[#4043FF]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {isAdmin && !adminLook && (
        <button type="button" onClick={() => router.push('/admin/orders')} className="hidden items-center gap-2 rounded-lg bg-[#4043FF] px-4 py-2 text-sm font-bold text-white hover:bg-[#3333CC] md:flex">Admin</button>
      )}

      {showNotifications && <div className="relative">
        <button
          ref={notificationsButtonRef}
          type="button"
          onClick={toggleNotifications}
          aria-label="Open notifications"
          aria-expanded={openMenu === 'notifications'}
          className={adminLook ? 'relative flex h-[42px] w-[42px] items-center justify-center rounded-full border border-[#E6E8EE] bg-white text-[#5B6675] hover:bg-[#F7F8FB]' : 'relative rounded-lg p-2 hover:bg-gray-100'}
        >
          <svg className={adminLook ? 'h-5 w-5' : 'h-5 w-5 text-gray-600'} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
          {unread > 0 && (adminLook
            ? <span className="absolute right-[10px] top-[9px] h-2 w-2 rounded-full bg-[#E5332A] shadow-[0_0_0_2px_#fff]" aria-label={`${unread} new`} />
            : <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>)}
        </button>
        {openMenu === 'notifications' && (
          <div
            className="fixed z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-gray-100 bg-white shadow-xl"
            style={notificationsPos ? { top: notificationsPos.top, right: notificationsPos.right } : undefined}
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <h2 className="text-sm font-bold text-gray-900">Notifications</h2>
              <div className="flex items-center gap-3">
                {unread > 0 && <button type="button" onClick={markAllRead} className="text-xs font-semibold text-[#4043FF] hover:underline">Mark all read</button>}
                <button type="button" onClick={closeMenu} aria-label="Close notifications" className="text-gray-400 hover:text-gray-700">×</button>
              </div>
            </div>
            <div className="max-h-88 space-y-4 overflow-y-auto p-3 scrollbar-hidden">
              {notificationsQuery.isLoading && <p className="p-4 text-center text-xs text-gray-500">Loading…</p>}
              {!notificationsQuery.isLoading && notifications.length === 0 && (
                <p className="p-6 text-center text-xs text-gray-500">No notifications yet. We'll let you know when your shipments move.</p>
              )}
              {notifications.map((n, index) => {
                const group = dayLabel(n.created_at)
                const showGroup = index === 0 || group !== dayLabel(notifications[index - 1].created_at)
                return (
                  <div key={n.id}>
                    {showGroup && <p className="mb-2 text-[10px] font-semibold text-gray-700">{group}</p>}
                    <button
                      type="button"
                      onClick={async () => {
                        closeMenu()
                        if (!n.read_at) {
                          await markNotificationsRead(n.id).catch(() => undefined)
                          queryClient.invalidateQueries({ queryKey: ['notifications'] })
                        }
                        if (n.link) router.push(n.link)
                      }}
                      className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left shadow-sm hover:bg-gray-50 ${n.read_at ? 'border-gray-100' : 'border-[#C9CCFF] bg-[#F7F7FF]'}`}
                    >
                      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${NOTIFICATION_TONE[n.type] ?? 'bg-gray-100 text-gray-500'}`}><span className="text-sm font-bold">•</span></div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900">{n.title}</p>
                        <p className="line-clamp-2 text-[11px] text-gray-500">{n.body}</p>
                      </div>
                    </button>
                  </div>
                )
              })}
            </div>
            <button type="button" onClick={() => { closeMenu(); router.push('/settings/notifications') }} className="w-full border-t border-gray-100 px-4 py-2.5 text-center text-xs font-semibold text-gray-600 hover:bg-gray-50">Notification settings</button>
          </div>
        )}
      </div>}

      <div className="relative">
        <button
          type="button"
          onClick={() => setOpenMenu((menu) => menu === 'profile' ? null : 'profile')}
          aria-expanded={openMenu === 'profile'}
          className="flex items-center gap-2 rounded-lg p-1 hover:bg-gray-50 lg:gap-3"
        >
          {adminLook ? (
            <>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF0FF] text-[13px] font-bold text-[#3D47F2]">{initials}</span>
              <span className="hidden flex-col whitespace-nowrap text-left text-sm font-semibold leading-tight text-[#14202E] md:flex">
                {displayName ?? 'Admin'}
                {roleLabel ? <span className="text-xs font-normal text-[#5B6675]">{roleLabel}</span> : null}
              </span>
            </>
          ) : (
            <>
              <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-gray-300"><img src="/avatar-placeholder.png" alt="Profile" className="h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = 'none' }} /></div>
              <span className={`${compact ? 'hidden' : 'hidden md:block'} text-sm font-semibold text-gray-900`}>{displayName ?? 'Guest'}</span>
            </>
          )}
          <svg className="hidden h-4 w-4 shrink-0 text-gray-400 md:block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
        </button>
        {openMenu === 'profile' && (
          <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-gray-100 bg-white p-2 shadow-xl">
            <div className="border-b border-gray-100 px-3 py-2"><p className="text-sm font-bold text-gray-900">{displayName ?? 'Guest'}</p><p className="truncate text-xs text-gray-500">{profile?.email ?? 'Manage your account'}</p></div>
            <button type="button" onClick={() => { closeMenu(); router.push('/profile-setup') }} className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-gray-700 hover:bg-gray-50">Edit profile</button>
            <button type="button" onClick={() => { closeMenu(); router.push('/settings') }} className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-gray-700 hover:bg-gray-50">Settings</button>
            <button type="button" onClick={() => { closeMenu(); setLogoutOpen(true) }} className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50">Log out</button>
          </div>
        )}
      </div>

      <AlertDialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Log out of Alcott?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to log out? You can sign back in anytime.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={logout} className="bg-red-600 hover:bg-red-700 text-white">
              Log out
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
