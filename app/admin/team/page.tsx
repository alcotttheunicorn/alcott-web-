'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Send, Trash2 } from 'lucide-react'
import { ABTN, ACARD, AINPUT, AdminTitle, Notice, personName } from '@/components/admin/ui'
import { adminChangeRole, adminGetTeam, adminInvite, adminRemoveMember, adminRevokeInvite } from '@/lib/api/admin-ops-api'
import { apiErrorMessage } from '@/lib/api/dashboard-api'
import { useProfile } from '@/hooks/use-profile'
import type { AdminRole } from '@/lib/api/types'

const AREAS: [string, string][] = [['orders', 'Orders, RFQs, claims and agents'], ['dispatch', 'Dispatch and riders'], ['users', 'Users and support'], ['finance', 'Finance and payments'], ['pricing', 'Pricing'], ['settings', 'Team and settings'], ['mail', 'Email (shared mailboxes)']]

function ago(value?: string | null) {
  if (!value) return 'Never'
  const mins = Math.round((Date.now() - new Date(value).getTime()) / 60000)
  if (mins < 10) return 'Now'
  if (mins < 60) return `${mins} min ago`
  if (mins < 1440) return `${Math.round(mins / 60)}h ago`
  const days = Math.round(mins / 1440)
  return days === 1 ? 'Yesterday' : `${days} days ago`
}

export default function AdminTeamPage() {
  const qc = useQueryClient()
  const { profile } = useProfile()
  const { data, isLoading, error } = useQuery({ queryKey: ['admin', 'team'], queryFn: adminGetTeam })
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<AdminRole>('SUPPORT')
  const [ok, setOk] = useState('')
  const [err, setErr] = useState('')
  const [search, setSearch] = useState('')
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'team'] })
  const fail = (e: unknown) => { setOk(''); setErr(apiErrorMessage(e)) }

  const invite = useMutation({
    mutationFn: () => adminInvite(email.trim(), role),
    onSuccess: (r) => { setErr(''); setOk(r.emailed ? `Invite sent to ${email.trim()}. It expires in 48 hours.` : `The email didn't send. Share this link with ${email.trim()} yourself: ${r.invite_link}`); setEmail(''); refresh() },
    onError: fail,
  })
  const change = useMutation({ mutationFn: ({ id, r }: { id: string; r: AdminRole }) => adminChangeRole(id, r), onSuccess: () => { setErr(''); setOk('Role updated.'); refresh() }, onError: fail })
  const remove = useMutation({ mutationFn: (id: string) => adminRemoveMember(id), onSuccess: () => { setErr(''); setOk('Removed from the team.'); refresh() }, onError: fail })
  const revoke = useMutation({ mutationFn: (id: string) => adminRevokeInvite(id), onSuccess: refresh, onError: fail })

  const roles = data?.roles ?? []
  const members = (data?.members ?? []).filter((m) => !search.trim() || `${personName(m)} ${m.email}`.toLowerCase().includes(search.trim().toLowerCase()))

  return (
    <div className="p-4 lg:p-6">
      <AdminTitle title="Team and roles" subtitle="Who can sign in to the admin, and what each person can do" />
      {ok && <Notice kind="ok">{ok}</Notice>}
      {err && <Notice kind="error">{err}</Notice>}
      <div className="mb-6 grid items-start gap-5 xl:grid-cols-[1.5fr_1fr]">
        <section className={`${ACARD} overflow-hidden`}>
          <div className="flex items-center justify-between gap-3 p-4">
            <h2 className="font-bold text-[#14202E]">Members · {data?.members.length ?? '…'}</h2>
            <input aria-label="Search members" className={`${AINPUT} w-52`} placeholder="Name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {isLoading ? <p className="p-6 text-sm text-[#5B6675]">Loading…</p> : error ? <p className="p-6 text-sm text-[#B42318]">{apiErrorMessage(error)}</p> : (
            <div className="overflow-x-auto border-t border-[#EEF0F5]">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-[#F8F9FC] text-[11px] font-bold uppercase tracking-wider text-[#5B6675]"><tr><th className="px-4 py-2.5">Member</th><th className="px-3 py-2.5">Role</th><th className="px-3 py-2.5">Last active</th><th className="px-3 py-2.5" /></tr></thead>
                <tbody>
                  {members.map((m) => {
                    const me = profile?.email === m.email
                    return (
                      <tr key={m.id} className="border-t border-[#EEF0F5]">
                        <td className="px-4 py-3"><span className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EEF0FF] text-xs font-bold text-[#3D47F2]">{(personName(m).match(/\b\w/g) || []).slice(0, 2).join('').toUpperCase()}</span><span><b className="block text-[#14202E]">{personName(m)}{me ? ' (you)' : ''}</b><span className="text-xs text-[#5B6675]">{m.email}</span></span></span></td>
                        <td className="px-3 py-3">
                          <select aria-label={`Role for ${m.email}`} className={`${AINPUT} h-9 w-40`} value={m.admin_role} disabled={change.isPending} onChange={(e) => { const r = e.target.value as AdminRole; if (window.confirm(`Change ${personName(m)} to ${roles.find((x) => x.value === r)?.label}?`)) change.mutate({ id: m.id, r }) }}>
                            {roles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                          </select>
                        </td>
                        <td className="px-3 py-3 text-[#3A4654]">{ago(m.last_active_at)}</td>
                        <td className="px-3 py-3 text-right">{!me && <button type="button" aria-label={`Remove ${m.email}`} onClick={() => { if (window.confirm(`Remove ${personName(m)} from the admin? Their customer account stays.`)) remove.mutate(m.id) }} className="rounded p-1.5 text-[#8A94A6] hover:bg-[#FDECEA] hover:text-[#B42318]"><Trash2 size={15} /></button>}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          {(data?.invites ?? []).length > 0 && (
            <div className="border-t border-[#EEF0F5] p-4">
              <h3 className="text-sm font-bold text-[#14202E]">Pending invites</h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {data!.invites.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3">
                    <span>{i.email} · {roles.find((r) => r.value === i.admin_role)?.label} · expires {new Date(i.expires_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span>
                    <button type="button" onClick={() => revoke.mutate(i.id)} className="text-xs font-bold text-[#B42318] hover:underline">Cancel</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className={`${ACARD} p-5`}>
          <h2 className="font-bold text-[#14202E]">Invite a member</h2>
          <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); setErr(''); invite.mutate() }}>
            <label className="grid gap-1 text-sm font-semibold">Work email<input type="email" className={AINPUT} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@alcott.com.ng" /></label>
            <label className="grid gap-1 text-sm font-semibold">Role<select className={AINPUT} value={role} onChange={(e) => setRole(e.target.value as AdminRole)}>{roles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</select></label>
            <button type="submit" disabled={invite.isPending || !email.trim()} className={`${ABTN} w-full`}><Send size={15} /> {invite.isPending ? 'Sending…' : 'Send invite'}</button>
            <p className="text-xs text-[#5B6675]">They sign in (or create an account) with this email and open the link within 48 hours. Two-step sign-in isn&apos;t available yet.</p>
          </form>
        </section>
      </div>

      <section className={`${ACARD} overflow-hidden`}>
        <h2 className="p-4 font-bold text-[#14202E]">What each role can do</h2>
        <div className="overflow-x-auto border-t border-[#EEF0F5]">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-[#F8F9FC] text-[11px] font-bold uppercase tracking-wider text-[#5B6675]"><tr><th className="px-4 py-2.5">Area</th>{roles.map((r) => <th key={r.value} className="px-3 py-2.5 text-center">{r.label}</th>)}</tr></thead>
            <tbody>
              {AREAS.map(([key, label]) => (
                <tr key={key} className="border-t border-[#EEF0F5]">
                  <td className="px-4 py-3 font-semibold text-[#14202E]">{label}</td>
                  {roles.map((r) => {
                    const level = r.areas[key]
                    return <td key={r.value} className="px-3 py-3 text-center">{level === 'EDIT' ? <span className="rounded-full bg-[#E6F4EC] px-2 py-0.5 text-xs font-bold text-[#1E6B3C]">Edit</span> : level === 'VIEW' ? <span className="rounded-full bg-[#EEF0FF] px-2 py-0.5 text-xs font-bold text-[#3D47F2]">View</span> : <span className="text-[#CBD0DB]">—</span>}</td>
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
