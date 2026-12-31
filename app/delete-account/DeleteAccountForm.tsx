'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/use-auth'
import { clearSession } from '@/lib/auth-store'
import { deleteAccount, deleteAccountError } from '@/lib/api/profile-api'

export function DeleteAccountForm() {
  const { isAuthenticated, isLoading } = useAuth()
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  if (isLoading) return null

  if (done) {
    return (
      <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-green-800">
        <p className="font-bold">Your Alcott account has been deleted.</p>
        <p className="mt-1">Thank you for shipping with us.</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="rounded-2xl border border-[#E6E8EE] bg-white p-6">
        <p className="font-semibold text-[#14202E]">Sign in to delete your account here.</p>
        <Link href="/sign-in?redirect=/delete-account" className="mt-4 inline-flex rounded-full bg-[#4043FF] px-5 py-2.5 font-semibold text-white">Sign in</Link>
      </div>
    )
  }

  const submit = async () => {
    setBusy(true)
    setError('')
    try {
      await deleteAccount()
      clearSession()
      setDone(true)
    } catch (e) {
      setError(deleteAccountError(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-2xl border border-red-200 bg-white p-6">
      <p className="font-bold text-[#14202E]">Delete my account</p>
      <p className="mt-1 text-sm">This can&apos;t be undone. Type <strong>DELETE</strong> to confirm.</p>
      <input
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        aria-label="Type DELETE to confirm"
        className="mt-4 w-full rounded-xl border border-[#E6E8EE] px-4 py-3 outline-none focus:border-red-400"
        placeholder="DELETE"
      />
      {error && <p className="mt-3 text-sm text-red-600" role="alert">{error}</p>}
      <button
        onClick={submit}
        disabled={busy || confirm.trim().toUpperCase() !== 'DELETE'}
        className="mt-4 rounded-full bg-red-600 px-5 py-2.5 font-semibold text-white disabled:opacity-40"
      >
        {busy ? 'Deleting…' : 'Delete my account'}
      </button>
    </div>
  )
}
