/** @type {import('next').NextConfig} */

// The deployed backend only allows the production origin in its CORS allowlist,
// so direct browser calls from localhost get blocked. In development we route
// API calls through a same-origin Next.js rewrite (/api-proxy/*) which proxies
// server-to-server to the backend, sidestepping CORS entirely. Production uses
// the absolute NEXT_PUBLIC_API_BASE_URL and never hits this path.
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? ''

// Content-Security-Policy starts in REPORT-ONLY mode: the browser logs anything
// it would block without breaking the site. Once the console is clean on every
// page, rename the header key to 'Content-Security-Policy'.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://connect.facebook.net https://va.vercel-scripts.com https://js.paystack.co",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://res.cloudinary.com https://flagcdn.com https://tile.openstreetmap.org https://*.tile.openstreetmap.org https://www.facebook.com https://unpkg.com",
  "connect-src 'self' https://alcott-backend.onrender.com https://places.googleapis.com https://router.project-osrm.org https://www.facebook.com https://connect.facebook.net https://vitals.vercel-insights.com https://api.paystack.co",
  "frame-src https://checkout.paystack.com https://js.paystack.co",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://checkout.paystack.com",
  "object-src 'none'",
].join('; ')

const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), payment=(self), geolocation=(self)' },
  { key: 'Content-Security-Policy-Report-Only', value: csp },
]

const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }]
  },
  async rewrites() {
    // Dev-only: the /api-proxy pass-through must NOT exist in production, or it
    // becomes an open relay to the backend. Prod calls the backend directly.
    if (process.env.NODE_ENV !== 'development') return []
    return [
      {
        source: '/api-proxy/:path*',
        destination: `${API_BASE_URL}/:path*`,
      },
    ]
  },
}

export default nextConfig
