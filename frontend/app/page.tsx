'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import LandingPage from '@/components/Landing/LandingPage'
import { Loader2 } from 'lucide-react'

export default function HomePage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (session) {
      // Redirect based on role
      switch (session.user.role) {
        case 'ADMIN':
          router.push('/admin')
          break
        case 'DOCTOR':
          router.push('/doctor')
          break
        case 'PATIENT':
          router.push('/patient')
          break
        default:
          router.push('/auth/signin')
      }
    }
  }, [session, router])

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return <LandingPage />
}