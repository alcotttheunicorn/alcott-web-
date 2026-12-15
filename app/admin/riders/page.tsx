'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Map, Plus, Search, X } from 'lucide-react'
import { ABTN, ABTN_OUTLINE, ACARD, AINPUT, AdminTitle, Notice, Segmented, Stat } from '@/components/admin/ui'
import { Chip, ago, usePoll } from '@/components/admin/riders/shared'
import { naira } from '@/components/dashboard/ui'
import { apiErrorMessage } from '@/lib/api/dashboard-api'
import { adminRidersApi, VEHICLE, type AdminRider } from '@/lib/api/admin-riders-api'

type Filter = 'all' | 'PENDING' | 'INCOMPLETE' | 'REJECTED' | 'ACTIVE' | 'INVITED' | 'SUSPENDED'

export default function RidersPage() {
  const [filter, setFilter] = useState<Filter>('all')
  // Links from the "new application" email open the Applications tab.
  useEffect(() => {
    const st = new URLSearchParams(window.location.search).get('status')
    if (st === 'PENDING') setFilter('PENDING')
  }, [])
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const [inviting, setInviting] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const { data, error, loading, reload } = usePoll(() => adminRidersApi.list({ q: query || undefined, status: filter === 'all' ? undefined : filter }), 20000, [filter, query])
  const c = data?.counts

  return (
    <div className="p-4 lg:p-8">
      <AdminTitle
        title="Riders"
        subtitle="Review rider applications, check papers, and see who's working. Riders can apply in the app, or you can add them here."
        actions={<>
          <Link href="/admin/live-map" className={ABTN_OUTLINE}><Map size={16} /> Live map</Link>
          <button type="button" className={ABTN} onClick={() => setInviting(true)}><Plus size={16} /> Add rider</button>
        </>}
      />
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      {error ? <Notice kind="error">{apiErrorMessage(error)}</Notice> : null}
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Riders" value={c?.total ?? '–'} />
        <Stat label="Online now" value={c?.online ?? '–'} tone="green" />
        <Stat label="On a job" value={c?.on_job ?? '–'} />
        <Stat label="Applications to review" value={c?.applications ?? '–'} tone={c?.applications ? 'orange' : undefined} />
      </div>
      <div className={`${ACARD} p-4`}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Segmented value={filter} onChange={setFilter} options={[['all', 'All'], ['PENDING', `Applications${c?.applications ? ` · ${c.applications}` : ''}`], ['ACTIVE', 'Active'], ['INCOMPLETE', 'Not sent yet'], ['REJECTED', 'Declined'], ['INVITED', 'Invited'], ['SUSPENDED', 'Suspended']]} />
          <form className="relative ml-auto w-full max-w-xs" onSubmit={(e) => { e.preventDefault(); setQuery(q.trim()) }}>
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A94A6]" />
            <input className={`${AINPUT} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, phone or email" aria-label="Search riders" />
          </form>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead><tr className="border-b border-[#EEF0F5] text-left text-xs text-[#5B6675]"><th className="py-2">Rider</th><th>Vehicle</th><th>Zone</th><th>Status</th><th>Now</th><th>Jobs</th><th>Rating</th><th>Acceptance</th><th className="text-right">Earned</th></tr></thead>
            <tbody>
              {data?.riders.map((r) => (
                <tr key={r.id} className="border-b border-[#F3F4F7] hover:bg-[#F8F9FC]">
                  <td className="py-3"><Link href={`/admin/riders/${r.id}`} className="flex items-center gap-2 font-bold hover:text-[#3D47F2]">{r.photo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={r.photo} alt="" className="h-7 w-7 rounded-full object-cover" />}{r.name}</Link><p className="text-xs text-[#5B6675]">{r.phone_number} · {r.email}</p></td>
                  <td>{VEHICLE[r.vehicle_type]}{r.plate_number ? <span className="text-[#5B6675]"> · {r.plate_number}</span> : null}</td>
                  <td className="max-w-[160px] truncate text-[#5B6675]">{r.zone || '–'}</td>
                  <td><StatusChip r={r} /></td>
                  <td>{r.online ? (r.active_jobs ? <Chip tone="red">On a job</Chip> : <Chip tone="blue">Available</Chip>) : <span className="text-xs text-[#5B6675]">{r.location ? `Seen ${ago(r.location.at)}` : 'Offline'}</span>}</td>
                  <td>{r.completed_jobs ?? 0}</td>
                  <td>{r.rating != null ? <span><b>{r.rating}</b> <span className="text-[#F5A623]">★</span> <span className="text-xs text-[#5B6675]">({r.ratings})</span></span> : <span className="text-xs text-[#5B6675]">New</span>}</td>
                  <td>{r.acceptance_rate != null ? `${r.acceptance_rate}%` : '–'}</td>
                  <td className="text-right font-semibold">{naira(r.total_earned)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && !data?.riders.length && <p className="py-10 text-center text-sm text-[#5B6675]">No riders yet. Click “Add rider” to invite your first one.</p>}
        </div>
      </div>
      {inviting && <InviteDrawer onClose={() => setInviting(false)} onDone={(text) => { setInviting(false); setMsg({ kind: 'ok', text }); reload() }} />}
    </div>
  )
}

function StatusChip({ r }: { r: AdminRider }) {
  if (r.status === 'ACTIVE') return <Chip tone="green">Active</Chip>
  if (r.status === 'PENDING') return r.applied_at ? <Chip tone="orange">To review · {ago(r.applied_at)}</Chip> : <Chip tone="grey">Signing up</Chip>
  if (r.status === 'REJECTED') return <Chip tone="red">Declined</Chip>
  if (r.status === 'INVITED') return <Chip tone="orange">Invited</Chip>
  return <Chip tone="red">Suspended</Chip>
}

function InviteDrawer({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => void }) {
  const [f, setF] = useState({ first_name: '', last_name: '', phone_number: '', email: '', vehicle_type: 'MOTORBIKE', plate_number: '', zone: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [link, setLink] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await adminRidersApi.invite(f)
      if (res.emailed) onDone(`${f.first_name} was added. They've been emailed a link to set up the rider app.`)
      else setLink(res.invite_link || '')
    } catch (err) {
      setError(apiErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  const field = (k: keyof typeof f, label: string, props: Record<string, unknown> = {}) => (
    <label className="block text-sm font-semibold">{label}<input className={`${AINPUT} mt-1`} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...props} /></label>
  )
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
      <div className="h-full w-full max-w-md overflow-y-auto bg-white p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-bold">Add a rider</h2><button type="button" onClick={onClose} aria-label="Close"><X size={20} /></button></div>
        {link ? (
          <div className="space-y-3 text-sm">
            <Notice kind="ok">Rider added, but the invite email couldn't be sent. Send them this link (WhatsApp or SMS). It works for 7 days.</Notice>
            <input readOnly className={AINPUT} value={link} onFocus={(e) => e.target.select()} />
            <button type="button" className={ABTN} onClick={() => navigator.clipboard?.writeText(link)}>Copy link</button>
            <button type="button" className={ABTN_OUTLINE} onClick={() => onDone('Rider added')}>Done</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <p className="text-sm text-[#5B6675]">Add riders after you've checked their licence, vehicle papers, a valid ID and a guarantor. They get an email with a link to set a password and install the app.</p>
            <div className="grid grid-cols-2 gap-3">{field('first_name', 'First name', { required: true })}{field('last_name', 'Last name', { required: true })}</div>
            {field('phone_number', 'Phone number', { required: true, placeholder: '0803 412 7788', inputMode: 'tel' })}
            {field('email', 'Email (invite goes here)', { required: true, type: 'email' })}
            <label className="block text-sm font-semibold">Vehicle
              <select className={`${AINPUT} mt-1`} value={f.vehicle_type} onChange={(e) => setF({ ...f, vehicle_type: e.target.value })}>
                {Object.entries(VEHICLE).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            {field('plate_number', 'Plate number', { placeholder: 'LND 482 QK' })}
            {field('zone', 'Work zone', { placeholder: 'Yaba, Surulere, Ebute Metta' })}
            {error && <Notice kind="error">{error}</Notice>}
            <button type="submit" className={`${ABTN} w-full`} disabled={busy}>{busy ? 'Adding…' : 'Add rider and send invite'}</button>
            <p className="text-xs text-[#5B6675]">Use an email that isn't already a customer account on Alcott.</p>
          </form>
        )}
      </div>
    </div>
  )
}
