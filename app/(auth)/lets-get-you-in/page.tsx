'use client'

import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton'

function LetsGetYouInContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectUrl = searchParams.get('redirect')

  const handleSignInClick = () => {
    // Preserve the redirect parameter when navigating to sign-in
    if (redirectUrl) {
      router.push(`/sign-in?redirect=${encodeURIComponent(redirectUrl)}`)
    } else {
      router.push('/sign-in')
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Top Logo */}
      <div className="absolute top-6 left-6 lg:top-8 lg:left-8 z-10">
        <Link href="/" aria-label="Alcott home">
          <img src="/alcott-small.png" alt="Alcott Logo" className="h-8 lg:h-10 w-auto" />
        </Link>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Left Side - Illustration */}
        <div className="hidden lg:flex lg:w-1/2 items-center justify-center p-12">
          <div className="max-w-lg text-center">
            {/* Actual illustration */}
            <img
              src="/lets_get_you_in.png"
              alt="Let's get you in illustration"
              className="w-full h-auto max-w-md mx-auto"
            />
          </div>
        </div>

        {/* Right Side - Sign In Form */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-8 pt-20 lg:pt-8">
          <div className="w-full max-w-md">
            {/* Mobile Illustration */}
            <div className="lg:hidden flex justify-center mb-8">
              <img
                src="/lets_get_you_in.png"
                alt="Let's get you in illustration"
                className="w-64 h-auto"
              />
            </div>

            {/* Header */}
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-2 text-center">Let's get you in</h1>
            </div>

          {/* Social Sign In Buttons */}
          <div className="space-y-4 mb-6">
            <GoogleSignInButton variant="full" text="continue_with" />

            <Button 
              variant="outline" 
              className="w-full h-14 border border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 flex items-center justify-center gap-4 px-6 rounded-xl"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
              </svg>
              <span className="font-bold text-gray-900">Continue with Apple</span>
            </Button>
          </div>

          {/* Divider */}
          <div className="text-center mb-6">
            <span className="text-sm text-gray-500 font-bold">or</span>
          </div>

          {/* Sign in with password button */}
          <div className="mb-6">
            <Button
              type="button"
              className="w-full h-16 bg-[#4043FF] hover:bg-[#3333CC] text-white font-semibold rounded-full shadow-lg hover:shadow-xl transition-all duration-200 text-lg"
              onClick={handleSignInClick}
            >
              Sign in with password
            </Button>
          </div>

            {/* Sign Up Link */}
            <div className="text-center text-sm text-gray-500 font-bold">
              Don't have an account?{' '}
              <Link href="/register" className="font-bold text-[#4043FF] hover:text-[#3333CC]">
                Sign up
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function LetsGetYouInPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#4043FF]"></div>
      </div>
    }>
      <LetsGetYouInContent />
    </Suspense>
  )
}
