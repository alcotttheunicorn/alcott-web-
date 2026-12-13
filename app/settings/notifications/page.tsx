'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, Mail, MonitorSmartphone } from 'lucide-react'
import { UserAppLayout } from '@/components/layout/UserAppLayout'
import { PageHeading } from '@/components/user/page-primitives'
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  enableBrowserPush,
  disableBrowserPush,
  browserPushActive,
  browserPushSupported,
} from '@/lib/api/notifications-api'

function Toggle({ on, onChange, disabled, label }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors disabled:opacity-50 ${on ? 'bg-[#4043FF]' : 'bg-gray-200'}`}
    >
      <span className={`block h-5 w-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : ''}`} />
    </button>
  )
}

export default function NotificationSettingsPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const prefs = useQuery({ queryKey: ['notification-preferences'], queryFn: getNotificationPreferences })
  const [browserOn, setBrowserOn] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    browserPushActive().then(setBrowserOn).catch(() => setBrowserOn(false))
  }, [])

  const save = async (patch: { marketing_opt_in?: boolean; push_enabled?: boolean }) => {
    setBusy(true)
    setMessage(null)
    try {
      await updateNotificationPreferences(patch)
      await queryClient.invalidateQueries({ queryKey: ['notification-preferences'] })
    } catch {
      setMessage("Couldn't save that. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  const toggleBrowser = async (on: boolean) => {
    setBusy(true)
    setMessage(null)
    try {
      if (on) {
        const key = prefs.data?.vapid_public_key
        if (!key) return
        const ok = await enableBrowserPush(key)
        setBrowserOn(ok)
        if (!ok) setMessage('Your browser blocked notifications. Allow them for alcott.com.ng in your browser settings, then try again.')
      } else {
        await disableBrowserPush()
        setBrowserOn(false)
      }
    } catch {
      setMessage("Couldn't change browser notifications on this device.")
    } finally {
      setBusy(false)
    }
  }

  const p = prefs.data
  const rows = [
    {
      Icon: Bell,
      title: 'Shipment and account updates',
      text: 'Booked, picked up, out for delivery, delivered, quotes, claims and wallet. Always shown in the app; this also sends them to your phone or browser.',
      control: <Toggle label="Push notifications" on={Boolean(p?.push_enabled)} disabled={busy || !p} onChange={(v) => save({ push_enabled: v })} />,
    },
    {
      Icon: MonitorSmartphone,
      title: 'Notifications in this browser',
      text: !browserPushSupported()
        ? "This browser doesn't support notifications. On iPhone, add Alcott to your home screen first, or use the Alcott app."
        : p && !p.web_push_available
          ? 'Browser notifications are coming soon. You still get updates here and in the Alcott app.'
          : 'Get a pop-up on this computer or phone when something changes, even when Alcott is closed.',
      control: <Toggle label="Browser notifications" on={browserOn} disabled={busy || !p?.web_push_available || !browserPushSupported() || !p?.push_enabled} onChange={toggleBrowser} />,
    },
    {
      Icon: Mail,
      title: 'News and offers',
      text: 'Occasional emails about promo codes, new routes and Shop & Ship deals. You can turn this off any time.',
      control: <Toggle label="News and offers" on={Boolean(p?.marketing_opt_in)} disabled={busy || !p} onChange={(v) => save({ marketing_opt_in: v })} />,
    },
  ]

  return (
    <UserAppLayout activeNav="settings" contentBgClass="bg-[#F8F9FA]">
      <div className="mx-auto max-w-3xl p-4 lg:p-6">
        <PageHeading title="Notifications" onBack={() => router.push('/settings')} />
        <section className="overflow-hidden rounded-xl border border-gray-100 bg-white">
          {prefs.isLoading && <p className="p-5 text-sm text-gray-500">Loading…</p>}
          {prefs.isError && <p className="p-5 text-sm text-red-600">Couldn't load your settings. Refresh to try again.</p>}
          {p && rows.map(({ Icon, title, text, control }) => (
            <div key={title} className="flex items-start gap-3 border-b border-gray-100 p-4 last:border-b-0">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#4043FF]" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-gray-900">{title}</p>
                <p className="mt-0.5 text-sm text-gray-500">{text}</p>
              </div>
              {control}
            </div>
          ))}
        </section>
        {message && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{message}</p>}
        <p className="mt-4 text-xs text-gray-500">Emails about your own shipments, payments and account security are always sent.</p>
      </div>
    </UserAppLayout>
  )
}
