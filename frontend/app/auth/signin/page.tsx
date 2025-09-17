'use client'

import { useState } from 'react'
import { signIn, getSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Heart, Mail, Phone, ArrowLeft } from 'lucide-react'
import { toast } from 'react-hot-toast'

export default function SignInPage() {
  const [step, setStep] = useState<'method' | 'otp'>('method')
  const [identifier, setIdentifier] = useState('')
  const [identifierType, setIdentifierType] = useState<'phone' | 'email'>('phone')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const sendOTP = async () => {
    if (!identifier) {
      toast.error('Please enter your phone number or email')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier,
          type: identifierType
        })
      })

      if (response.ok) {
        setStep('otp')
        toast.success('OTP sent successfully!')
      } else {
        const error = await response.json()
        toast.error(error.message || 'Failed to send OTP')
      }
    } catch (error) {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const verifyOTP = async () => {
    if (!otp || otp.length !== 6) {
      toast.error('Please enter a valid 6-digit OTP')
      return
    }

    setLoading(true)
    try {
      const result = await signIn('credentials', {
        identifier,
        otp,
        redirect: false
      })

      if (result?.ok) {
        toast.success('Signed in successfully!')
        const session = await getSession()
        
        // Redirect based on role
        switch (session?.user?.role) {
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
            router.push('/')
        }
      } else {
        toast.error('Invalid OTP')
      }
    } catch (error) {
      toast.error('Failed to verify OTP')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignIn = () => {
    signIn('google', { callbackUrl: '/' })
  }

  const [showIdentifier, setShowIdentifier] = useState(false);

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Brand */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-indigo-700 items-center justify-center p-12">
        <div className="text-center text-white">
          <Heart className="h-16 w-16 mx-auto mb-8" />
          <h1 className="text-4xl font-bold mb-4">Welcome Back</h1>
          <p className="text-xl opacity-90 mb-8">
            Access your health dashboard and connect with healthcare professionals
          </p>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="bg-white/10 rounded-lg p-4">
              <div className="font-semibold mb-1">50,000+</div>
              <div className="opacity-80">Happy Patients</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="font-semibold mb-1">1,000+</div>
              <div className="opacity-80">Certified Doctors</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Link href="/" className="inline-flex items-center text-blue-600 mb-6">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Link>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Sign In</h2>
            <p className="text-gray-600">Welcome back! Please sign in to your account.</p>
          </div>

          {step === 'method' ? (
            <div className="space-y-6">
              {/* Google Sign In */}
              <Button
                onClick={handleGoogleSignIn}
                variant="outline"
                className="w-full"
                size="lg"
              >
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continue with Google
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">Or continue with</span>
                </div>
              </div>

              {/* Method Selection */}
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => setIdentifierType('phone')}
                  className={`p-4 border-2 rounded-lg flex items-center justify-center space-x-2 transition-all ${
                    identifierType === 'phone'
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <Phone className="h-5 w-5" />
                  <span>Phone</span>
                </button>
                <button
                  onClick={() => setIdentifierType('email')}
                  className={`p-4 border-2 rounded-lg flex items-center justify-center space-x-2 transition-all ${
                    identifierType === 'email'
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <Mail className="h-5 w-5" />
                  <span>Email</span>
                </button>
              </div>

              {/* Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {identifierType === 'phone' ? 'Phone Number' : 'Email Address'}
                </label>
                <Input
                  type={showIdentifier ? 'text' : 'password'}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    identifierType === 'phone' 
                      ? '+91 98765 43210' 
                      : 'you@example.com'
                  }
                  className="w-full"
                />
              </div>

              <Button
                onClick={sendOTP}
                loading={loading}
                className="w-full"
                size="lg"
              >
                Send OTP
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              <button
                onClick={() => setStep('method')}
                className="flex items-center text-blue-600 mb-4"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Change {identifierType}
              </button>

              <div className="text-center mb-6">
                <p className="text-gray-600">
                  We sent a code to{' '}
                  <span className="font-medium">{identifier}</span>
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enter 6-digit OTP
                </label>
                <Input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full text-center text-2xl tracking-widest"
                  maxLength={6}
                />
              </div>

              <Button
                onClick={verifyOTP}
                loading={loading}
                className="w-full"
                size="lg"
                disabled={otp.length !== 6}
              >
                Verify & Sign In
              </Button>

              <div className="text-center">
                <button
                  onClick={sendOTP}
                  className="text-sm text-blue-600 hover:underline"
                  disabled={loading}
                >
                  Didn't receive code? Resend
                </button>
              </div>
            </div>
          )}

          <div className="mt-6 text-center">
            <p className="text-gray-600">
              Don't have an account?{' '}
              <Link href="/auth/signup" className="text-blue-600 hover:underline font-medium">
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}