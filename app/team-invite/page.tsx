'use client'

import Link from 'next/link'
import { Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { acceptStaffInvite } from '@/lib/api/admin-ops-api'
import { apiErrorMessage } from '@/lib/api/dashboard-api'

const ROLE_LABEL: Record<string, string> = { SUPER_ADMIN: 'Super admin', OPERATIONS: 'Operations', FINANCE: 'Finance', SUPPORT: 'Support', DISPATCHER: 'Dispatcher' }

function AcceptInvite() {
  const token = useSearchParams().get('token') || ''
  const qc = useQueryClient()
  const [state, setState] = useState<{ kind: 'working' | 'ok' | 'error'; text: string }>({ kind: 'working', text: 'Checking your invite…' })
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true
    if (!token) { setState({ kind: 'error', text: 'This link is missing its invite code.' }); return }
    acceptStaffInvite(token)
      .then((r) => {
        qc.invalidateQueries()
        setState({ kind: 'ok', text: `You've joined the Alcott admin as ${ROLE_LABEL[r.admin_role] ?? r.admin_role}. Sign out and sign back in once, then open the admin.` })
      })
      .catch((e) => setState({ kind: 'error', text: apiErrorMessage(e, 'This invite could not be accepted.') }))
  }, [token, qc])

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F7FB] p-6">
      <div className="w-full max-w-md rounded-2xl border border-[#E6E8EE] bg-white p-8 text-center">
        <img src="/alcott-small.png" alt="Alcott" className="mx-auto h-9 w-auto" />
        <h1 className="mt-6 text-xl font-extrabold text-[#14202E]">Admin invitation</h1>
        <p className={`mt-3 text-[15px] ${state.kind === 'error' ? 'text-[#B42318]' : 'text-[#3A4654]'}`}>{state.text}</p>
        {state.kind !== 'working' && <Link href="/home" className="mt-6 inline-flex h-11 items-center rounded-full bg-[#3D47F2] px-6 text-sm font-bold text-white">Go to my dashboard</Link>}
      </div>
    </div>
  )
}

export default function AcceptInvitePage() {
  return <Suspense fallback={null}><AcceptInvite /></Suspense>
}
