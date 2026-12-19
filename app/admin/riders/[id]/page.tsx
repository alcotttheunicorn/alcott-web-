'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ChevronLeft, Phone } from 'lucide-react'
import PointsMapLazy, { type MapPoint } from '@/components/maps/PointsMapLazy'
import { ABTN, ABTN_OUTLINE, ACARD, AINPUT, Notice, Stat } from '@/components/admin/ui'
import { Chip, JobPill, ago, clock, usePoll } from '@/components/admin/riders/shared'
import { naira } from '@/components/dashboard/ui'
import { apiErrorMessage } from '@/lib/api/dashboard-api'
import { adminRidersApi, VEHICLE } from '@/lib/api/admin-riders-api'

const DOC_LABEL: Record<string, string> = { NIN: 'Valid ID (NIN)', LICENCE: "Rider's licence", VEHICLE_PAPERS: 'Vehicle papers', INSURANCE: 'Insurance', GUARANTOR: 'Guarantor', OTHER: 'Other' }

export default function RiderProfilePage() {
  const { id } = useParams<{ id: string }>()
  const { data, error, reload } = usePoll(() => adminRidersApi.get(id), 15000, [id])
  const [edit, setEdit] = useState(false)
  const [f, setF] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  const r = data?.rider
  useEffect(() => {
    if (r && !edit) setF({ first_name: r.first_name || '', last_name: r.last_name || '', phone_number: r.phone_number || '', vehicle_type: r.vehicle_type, plate_number: r.plate_number || '', zone: r.zone || '', bank_name: r.bank_name || '', account_number: r.account_number || '', account_name: r.account_name || '' })
  }, [r, edit])

  const run = async (key: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(key)
    setMsg(null)
    try {
      await fn()
      setMsg({ kind: 'ok', text: ok })
      await reload()
    } catch (e) {
      setMsg({ kind: 'error', text: apiErrorMessage(e) })
    } finally {
      setBusy('')
    }
  }

  const trail = useMemo<[number, number][]>(() => (data?.trail || []).map((p) => [p.lat, p.lng]), [data?.trail])
  const points = useMemo<MapPoint[]>(() => {
    const p: MapPoint[] = []
    if (trail.length) p.push({ id: 'start', lat: trail[0][0], lng: trail[0][1], kind: 'pickup', label: 'Start' })
    if (r?.location) p.push({ id: 'now', lat: r.location.lat, lng: r.location.lng, kind: r.online ? (r.active_jobs ? 'rider' : 'idle') : 'offline', label: r.name })
    return p
  }, [trail, r])

  if (!r) return <div className="p-4 lg:p-8">{error ? <Notice kind="error">{apiErrorMessage(error)}</Notice> : <p className="text-sm text-[#5B6675]">Loading…</p>}</div>

  const activeJob = data?.jobs.find((j) => ['ACCEPTED', 'AT_PICKUP', 'PICKED_UP', 'AT_DROPOFF', 'AT_HUB', 'RETURNING'].includes(j.status))
  const lastPayout = data?.payouts.find((p) => p.status === 'PAID')
  const pending = data?.payouts.filter((p) => p.status === 'REQUESTED') || []
  const docs = data?.documents || []
  const latestDocs = Object.values(docs.reduce<Record<string, (typeof docs)[number]>>((acc, d) => { if (!acc[d.type]) acc[d.type] = d; return acc }, {}))

  return (
    <div className="p-4 lg:p-8">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link href="/admin/riders" aria-label="Back to riders" className="flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[#E6E8EE] bg-white"><ChevronLeft size={18} /></Link>
        {r.photo ? (
          <a href={r.photo} target="_blank" rel="noreferrer" title="Open photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={r.photo} alt={`${r.name}'s photo`} className="h-12 w-12 rounded-full object-cover" />
          </a>
        ) : <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FDECEA] font-bold text-[#B42318]">{r.name.split(' ').map((s) => s[0]).slice(0, 2).join('')}</span>}
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold">{r.name}</h1>
          <p className="text-sm text-[#5B6675]">{r.phone_number} · {VEHICLE[r.vehicle_type]}{r.plate_number ? ` ${r.plate_number}` : ''} · Rider since {new Date(r.created_at).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })}</p>
        </div>
        {activeJob && <Link href={`/admin/dispatch/${activeJob.id}`}><Chip tone="red">On a job · {activeJob.tracking_id || activeJob.id.slice(0, 8)}</Chip></Link>}
        {r.status === 'INVITED' && <Chip tone="orange">Invite not accepted</Chip>}
        {r.status === 'PENDING' && <Chip tone={r.applied_at ? 'orange' : 'grey'}>{r.applied_at ? 'Application to review' : 'Still signing up'}</Chip>}
        {r.status === 'REJECTED' && <Chip tone="red">Application declined</Chip>}
        {r.status === 'SUSPENDED' && <Chip tone="red">Suspended</Chip>}
        {r.phone_number && <a href={`tel:${r.phone_number}`} className={ABTN_OUTLINE}><Phone size={16} /> Call</a>}
        {r.status === 'INVITED' && <button type="button" className={ABTN_OUTLINE} disabled={busy === 'invite'} onClick={() => run('invite', async () => { const res = await adminRidersApi.resendInvite(r.id); if (!res.emailed && res.invite_link) window.prompt('Email failed. Send this link to the rider:', res.invite_link) }, 'Invite sent again')}>Resend invite</button>}
        {r.status === 'ACTIVE' && <button type="button" className="inline-flex h-10 items-center rounded-full bg-[#E5332A] px-4 text-sm font-bold text-white disabled:opacity-60" disabled={busy === 'status'} onClick={() => window.confirm(`Suspend ${r.name}? They go offline and can't get jobs until you reactivate them.`) && run('status', () => adminRidersApi.update(r.id, { status: 'SUSPENDED' }), 'Rider suspended')}>Suspend</button>}
        {r.status === 'SUSPENDED' && <button type="button" className={ABTN} disabled={busy === 'status'} onClick={() => run('status', () => adminRidersApi.update(r.id, { status: 'ACTIVE' }), 'Rider reactivated')}>Reactivate</button>}
      </div>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}

      {(r.status === 'PENDING' || r.status === 'REJECTED') && (
        <div className={`${ACARD} mb-6 p-5`}>
          <div className="flex flex-wrap items-start gap-4">
            {r.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.photo} alt={`${r.name}'s photo`} className="h-28 w-28 rounded-2xl object-cover" />
            ) : <div className="flex h-28 w-28 items-center justify-center rounded-2xl bg-[#F1F3F7] text-xs text-[#5B6675]">No photo</div>}
            <div className="min-w-0 flex-1 text-sm">
              <h2 className="text-lg font-bold">{r.status === 'REJECTED' ? 'Application declined' : r.applied_at ? 'Review this application' : 'Still signing up'}</h2>
              <p className="mt-1 text-[#5B6675]">
                {r.applied_at ? `Sent ${clock(r.applied_at)}. ` : "They haven't sent their application yet. "}
                Check the photo matches the licence and NIN, the papers are readable, and call the guarantor on the number on their form. Approving also approves the papers they sent.
              </p>
              {r.status === 'REJECTED' && r.review_note && <p className="mt-2 rounded-xl bg-[#FDECEA] p-3 text-[#B42318]">Told the rider: {r.review_note}</p>}
              <p className="mt-2 text-[#5B6675]">{VEHICLE[r.vehicle_type]}{r.plate_number ? ` · ${r.plate_number}` : ''}{r.zone ? ` · ${r.zone}` : ''} · {r.email}</p>
            </div>
            {r.status === 'PENDING' && r.applied_at && (
              <div className="flex flex-col gap-2">
                <button type="button" className={ABTN} disabled={busy === 'approve'} onClick={() => run('approve', () => adminRidersApi.update(r.id, { status: 'ACTIVE' }), `${r.first_name} is approved and has been told by email and notification`)}>Approve rider</button>
                <button type="button" className={ABTN_OUTLINE} disabled={busy === 'decline'} onClick={() => { const note = window.prompt('What does the rider need to fix? They see this exactly as you type it.', 'Your licence photo is not clear. Please upload a sharper photo of the front.'); if (note) run('decline', () => adminRidersApi.update(r.id, { status: 'REJECTED', note }), 'Declined. The rider has been told what to fix.') }}>Decline with reason</button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Rating" value={r.rating != null ? `${r.rating} ★` : 'New'} note={r.ratings ? `${r.ratings} rating${r.ratings === 1 ? '' : 's'}` : 'No ratings yet'} />
        <Stat label="Acceptance (30 days)" value={r.acceptance_rate != null ? `${r.acceptance_rate}%` : '–'} />
        <Stat label="Jobs done" value={r.completed_jobs ?? 0} />
        <Stat label="Earned this week" value={naira(r.week_earned)} />
        <Stat label="Balance" value={naira(data?.balance.available)} note={pending.length ? `${pending.length} withdrawal waiting` : undefined} tone={pending.length ? 'orange' : undefined} />
        <Stat label="Now" value={r.online ? (r.active_jobs ? 'On a job' : 'Available') : 'Offline'} note={r.location ? `Seen ${ago(r.location.at)}` : undefined} tone={r.online ? 'green' : undefined} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className={`${ACARD} relative h-[380px] overflow-hidden`}>
          <span className="absolute left-3 top-3 z-[500] rounded-full bg-white px-3 py-1.5 text-xs font-semibold shadow"><b>Last 24 hours</b> · {trail.length} points{r.location ? ` · updated ${ago(r.location.at)}` : ''}</span>
          {points.length ? <PointsMapLazy points={points} route={trail} solidRoute /> : <p className="flex h-full items-center justify-center text-sm text-[#5B6675]">No location yet. It shows once the rider goes online in the app.</p>}
        </div>
        <div className="space-y-4">
          <div className={`${ACARD} p-5 text-sm`}>
            <h2 className="mb-2 font-bold">Documents</h2>
            {latestDocs.length ? latestDocs.map((d) => (
              <div key={d.id} className="flex items-center gap-2 border-t border-[#F3F4F7] py-2 first:border-0">
                <a href={d.url} target="_blank" rel="noreferrer" className="flex-1 font-semibold hover:text-[#3D47F2]">{DOC_LABEL[d.type] || d.type}</a>
                {d.status === 'PENDING' ? (
                  <>
                    <button type="button" className="text-xs font-bold text-[#1E7A43]" disabled={busy === d.id} onClick={() => run(d.id, () => adminRidersApi.reviewDocument(r.id, d.id, 'VERIFIED'), 'Document approved')}>Approve</button>
                    <button type="button" className="text-xs font-bold text-[#B42318]" disabled={busy === d.id} onClick={() => { const note = window.prompt('Why is it rejected? The rider sees this.'); if (note != null) run(d.id, () => adminRidersApi.reviewDocument(r.id, d.id, 'REJECTED', note), 'Document rejected') }}>Reject</button>
                  </>
                ) : <span className={`text-xs font-bold ${d.status === 'VERIFIED' ? 'text-[#1E7A43]' : 'text-[#B42318]'}`}>{d.status === 'VERIFIED' ? (d.expires_at ? `Valid to ${new Date(d.expires_at).toLocaleDateString('en-NG', { month: 'short', year: 'numeric' })}` : 'Verified') : 'Rejected'}</span>}
              </div>
            )) : <p className="text-[#5B6675]">No documents uploaded yet. Riders upload them from Profile in the app.</p>}
          </div>
          <div className={`${ACARD} p-5 text-sm`}>
            <h2 className="mb-2 font-bold">Payouts</h2>
            <div className="flex justify-between py-1"><span className="text-[#5B6675]">Balance</span><b>{naira(data?.balance.available)}</b></div>
            <div className="flex justify-between py-1"><span className="text-[#5B6675]">Last payout</span><b>{lastPayout ? `${naira(lastPayout.amount)} · ${clock(lastPayout.decided_at)}` : '–'}</b></div>
            <div className="flex justify-between py-1"><span className="text-[#5B6675]">Account</span><b className="text-right">{r.bank_name ? `${r.bank_name} ${r.account_number} · ${r.account_name}` : 'Not added'}</b></div>
            {pending.length > 0 && <Link href="/admin/rider-payouts" className="mt-2 inline-block font-semibold text-[#3D47F2]">Pay waiting withdrawal</Link>}
          </div>
          <div className={`${ACARD} p-5 text-sm`}>
            <div className="mb-2 flex items-center justify-between"><h2 className="font-bold">Details</h2><button type="button" className="text-sm font-semibold text-[#3D47F2]" onClick={() => setEdit(!edit)}>{edit ? 'Cancel' : 'Edit'}</button></div>
            {edit ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <input className={AINPUT} value={f.first_name} onChange={(e) => setF({ ...f, first_name: e.target.value })} aria-label="First name" />
                  <input className={AINPUT} value={f.last_name} onChange={(e) => setF({ ...f, last_name: e.target.value })} aria-label="Last name" />
                </div>
                <input className={AINPUT} value={f.phone_number} onChange={(e) => setF({ ...f, phone_number: e.target.value })} aria-label="Phone" placeholder="Phone" />
                <div className="grid grid-cols-2 gap-2">
                  <select className={AINPUT} value={f.vehicle_type} onChange={(e) => setF({ ...f, vehicle_type: e.target.value })} aria-label="Vehicle">{Object.entries(VEHICLE).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                  <input className={AINPUT} value={f.plate_number} onChange={(e) => setF({ ...f, plate_number: e.target.value })} aria-label="Plate" placeholder="Plate" />
                </div>
                <input className={AINPUT} value={f.zone} onChange={(e) => setF({ ...f, zone: e.target.value })} aria-label="Zone" placeholder="Zone" />
                <input className={AINPUT} value={f.bank_name} onChange={(e) => setF({ ...f, bank_name: e.target.value })} aria-label="Bank" placeholder="Bank" />
                <div className="grid grid-cols-2 gap-2">
                  <input className={AINPUT} value={f.account_number} onChange={(e) => setF({ ...f, account_number: e.target.value })} aria-label="Account number" placeholder="Account number" />
                  <input className={AINPUT} value={f.account_name} onChange={(e) => setF({ ...f, account_name: e.target.value })} aria-label="Account name" placeholder="Account name" />
                </div>
                <button type="button" className={`${ABTN} w-full`} disabled={busy === 'save'} onClick={() => run('save', () => adminRidersApi.update(r.id, f), 'Saved').then(() => setEdit(false))}>Save</button>
              </div>
            ) : (
              <dl className="grid grid-cols-[80px_1fr] gap-y-1">
                <dt className="text-[#5B6675]">Email</dt><dd className="truncate">{r.email}</dd>
                <dt className="text-[#5B6675]">Zone</dt><dd>{r.zone || '–'}</dd>
              </dl>
            )}
          </div>
        </div>
      </div>

      {data?.ratings && data.ratings.length > 0 && (
        <div className={`${ACARD} mt-6 p-5`}>
          <h2 className="mb-3 font-bold">Customer ratings</h2>
          <ul className="divide-y divide-[#F3F4F7] text-sm">
            {data.ratings.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <span><span className="text-[#F5A623]">{'★'.repeat(x.stars)}</span><span className="text-[#DDE0EA]">{'★'.repeat(5 - x.stars)}</span></span>
                <Link href={`/admin/dispatch/${x.job_id}`} className="font-semibold hover:text-[#3D47F2]">{x.tracking_id || x.job_id.slice(0, 8)}</Link>
                <span className="text-[#5B6675]">{[x.tags.join(', '), x.comment && `“${x.comment}”`].filter(Boolean).join(' · ')}</span>
                <span className="ml-auto text-xs text-[#5B6675]">{clock(x.created_at)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={`${ACARD} mt-6 p-5`}>
        <h2 className="mb-3 font-bold">Recent jobs</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead><tr className="border-b border-[#EEF0F5] text-left text-xs text-[#5B6675]"><th className="py-2">Order</th><th>Route</th><th>Time</th><th>Result</th><th className="text-right">Rider pay</th></tr></thead>
            <tbody>
              {data?.jobs.map((j) => (
                <tr key={j.id} className="border-b border-[#F3F4F7]">
                  <td className="py-2.5 font-semibold"><Link href={`/admin/dispatch/${j.id}`} className="hover:text-[#3D47F2]">{j.tracking_id || j.id.slice(0, 8)}</Link></td>
                  <td>{j.kind === 'TO_HUB' ? j.route.replace(/→.*/, '→ Hub') : j.route}</td>
                  <td className="text-[#5B6675]">{clock(j.created_at)}{j.completed_at ? ` – ${new Date(j.completed_at).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Lagos' })}` : ''}</td>
                  <td><JobPill status={j.status} /></td>
                  <td className="text-right font-semibold">{naira(j.rider_pay)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data?.jobs.length && <p className="py-6 text-center text-sm text-[#5B6675]">No jobs yet.</p>}
        </div>
      </div>
    </div>
  )
}
