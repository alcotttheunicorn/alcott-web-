/**
 * Location pings from the Alcott Riders Android app while it runs in the background.
 * The app only ever talks to www.alcott.com.ng; this passes the ping to Alcott's server
 * unchanged (the app's location-only token is checked there).
 */
export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function POST(req: Request) {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL
  if (!base) return Response.json({ status: 'error', message: 'Not configured' }, { status: 500 })
  const auth = req.headers.get('authorization') || ''
  if (!auth.startsWith('Bearer ')) return Response.json({ status: 'fail', tracking: false }, { status: 401 })
  const body = await req.text()
  if (body.length > 2000) return Response.json({ status: 'fail' }, { status: 413 })
  try {
    const res = await fetch(`${base.replace(/\/$/, '')}/rider/bg/location`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: auth },
      body,
      cache: 'no-store',
    })
    return new Response(await res.text(), { status: res.status, headers: { 'Content-Type': 'application/json' } })
  } catch {
    return Response.json({ status: 'error', message: 'Alcott server unreachable' }, { status: 502 })
  }
}
