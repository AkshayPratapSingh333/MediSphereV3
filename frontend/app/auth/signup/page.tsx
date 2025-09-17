'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Heart, Mail, Phone, ArrowLeft, User, Stethoscope } from 'lucide-react'
import { toast } from 'react-hot-toast'

type UserRole = 'PATIENT' | 'DOCTOR'

export default function SignUpPage() {
  const [step, setStep] = useState<'role' | 'details' | 'verify'>('role')
  const [userRole, setUserRole] = useState<UserRole>('PATIENT')
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    specialization: '',
    licenseNumber: ''
  })
  const [showEmail, setShowEmail] = useState(false)
  const [showPhone, setShowPhone] = useState(false)
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleNext = async () => {
    if (step === 'details') {
      if (!formData.name || !formData.email || !formData.phone) {
        toast.error('Please fill in all required fields')
        return
      }

      if (userRole === 'DOCTOR' && (!formData.specialization || !formData.licenseNumber)) {
        toast.error('Please fill in specialization and license number')
        return
      }

      setLoading(true)
      try {
        const response = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formData,
            role: userRole
          })
        })

        if (response.ok) {
          setStep('verify')
          toast.success('OTP sent to your phone and email!')
        } else {
          const error = await response.json()
          toast.error(error.message || 'Failed to create account')
        }
      } catch (error) {
        toast.error('Something went wrong')
      } finally {
        setLoading(false)
      }
    }
  }

  const verifyAccount = async () => {
    if (!otp || otp.length !== 6) {
      toast.error('Please enter a valid 6-digit OTP')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/auth/verify-signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: formData.phone,
          otp
        })
      })

      if (response.ok) {
        toast.success('Account created successfully!')
        
        // Auto sign in
        const result = await signIn('credentials', {
          identifier: formData.phone,
          otp,
          redirect: false
        })

        if (result?.ok) {
          router.push(userRole === 'DOCTOR' ? '/doctor' : '/patient')
        }
      } else {
        const error = await response.json()
        toast.error(error.message || 'Failed to verify account')
      }
    } catch (error) {
      toast.error('Failed to verify account')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignUp = () => {
    signIn('google', { callbackUrl: '/' })
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Brand */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-green-600 to-teal-700 items-center justify-center p-12">
        <div className="text-center text-white">
          <Heart className="h-16 w-16 mx-auto mb-8" />
          <h1 className="text-4xl font-bold mb-4">Join HealthCare+</h1>
          <p className="text-xl opacity-90 mb-8">
            Start your journey to better health with AI-powered insights and expert medical care
          </p>
          <div className="bg-white/10 rounded-xl p-6">
            <div className="text-2xl font-bold mb-2">Get Started Today</div>
            <ul className="text-left space-y-2 opacity-90">
              <li>✓ Free AI health assistant</li>
              <li>✓ Connect with certified doctors</li>
              <li>✓ Secure health record storage</li>
              <li>✓ Multi-language support</li>
            </ul>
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
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Create Account</h2>
            <p className="text-gray-600">
              {step === 'role' && 'Choose your account type'}
              {step === 'details' && 'Tell us about yourself'}
              {step === 'verify' && 'Verify your account'}
            </p>
          </div>

          {step === 'role' && (
            <div className="space-y-6">
              {/* Google Sign Up */}
              <Button
                onClick={handleGoogleSignUp}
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
                Sign up with Google
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">Or choose account type</span>
                </div>
              </div>

              {/* Role Selection */}
              <div className="space-y-4">
                <button
                  onClick={() => setUserRole('PATIENT')}
                  className={`w-full p-6 border-2 rounded-xl flex items-start space-x-4 transition-all ${
                    userRole === 'PATIENT'
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className={`p-3 rounded-full ${
                    userRole === 'PATIENT' ? 'bg-blue-100' : 'bg-gray-100'
                  }`}>
                    <User className={`h-6 w-6 ${
                      userRole === 'PATIENT' ? 'text-blue-600' : 'text-gray-600'
                    }`} />
                  </div>
                  <div className="text-left">
                    <h3 className="font-semibold text-lg">I'm a Patient</h3>
                    <p className="text-gray-600 text-sm">
                      Book appointments, get AI health insights, manage medications
                    </p>
                  </div>
                </button>

                <button
                  onClick={() => setUserRole('DOCTOR')}
                  className={`w-full p-6 border-2 rounded-xl flex items-start space-x-4 transition-all ${
                    userRole === 'DOCTOR'
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className={`p-3 rounded-full ${
                    userRole === 'DOCTOR' ? 'bg-blue-100' : 'bg-gray-100'
                  }`}>
                    <Stethoscope className={`h-6 w-6 ${
                      userRole === 'DOCTOR' ? 'text-blue-600' : 'text-gray-600'
                    }`} />
                  </div>
                  <div className="text-left">
                    <h3 className="font-semibold text-lg">I'm a Doctor</h3>
                    <p className="text-gray-600 text-sm">
                      Manage appointments, consult patients, access AI tools
                    </p>
                  </div>
                </button>
              </div>

              <Button
                onClick={() => setStep('details')}
                className="w-full"
                size="lg"
              >
                Continue as {userRole === 'PATIENT' ? 'Patient' : 'Doctor'}
              </Button>
            </div>
          )}

          {step === 'details' && (
            <div className="space-y-6">
              <button
                onClick={() => setStep('role')}
                className="flex items-center text-blue-600 mb-4"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Change Role
              </button>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name *
                  </label>
                  <Input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="Dr. John Smith"
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Input
                      type={showEmail ? 'text' : 'password'}
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      placeholder="john@example.com"
                      className="w-full pr-10"
                    />
                    <button
                      type="button"
                      className="absolute right-2 top-2 text-gray-400 hover:text-gray-600"
                      tabIndex={-1}
                      onClick={() => setShowEmail((v) => !v)}
                    >
                      {showEmail ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.477 0-8.268-2.943-9.542-7a9.956 9.956 0 012.223-3.592m3.746-2.978A9.956 9.956 0 0112 5c4.477 0 8.268 2.943 9.542 7a9.96 9.96 0 01-4.205 5.442M3 3l18 18" /></svg>
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number *
                  </label>
                  <div className="relative">
                    <Input
                      type={showPhone ? 'text' : 'password'}
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      placeholder="+91 98765 43210"
                      className="w-full pr-10"
                    />
                    <button
                      type="button"
                      className="absolute right-2 top-2 text-gray-400 hover:text-gray-600"
                      tabIndex={-1}
                      onClick={() => setShowPhone((v) => !v)}
                    >
                      {showPhone ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.477 0-8.268-2.943-9.542-7a9.956 9.956 0 012.223-3.592m3.746-2.978A9.956 9.956 0 0112 5c4.477 0 8.268 2.943 9.542 7a9.96 9.96 0 01-4.205 5.442M3 3l18 18" /></svg>
                      )}
                    </button>
                  </div>
                </div>

                {userRole === 'DOCTOR' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Specialization *
                      </label>
                      <Input
                        type="text"
                        value={formData.specialization}
                        onChange={(e) => setFormData({...formData, specialization: e.target.value})}
                        placeholder="Cardiology, General Medicine, etc."
                        className="w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Medical License Number *
                      </label>
                      <Input
                        type="text"
                        value={formData.licenseNumber}
                        onChange={(e) => setFormData({...formData, licenseNumber: e.target.value})}
                        placeholder="Medical license number"
                        className="w-full"
                      />
                    </div>
                  </>
                )}
              </div>

              <Button
                onClick={handleNext}
                loading={loading}
                className="w-full"
                size="lg"
              >
                Create Account
              </Button>
            </div>
          )}

          {step === 'verify' && (
            <div className="space-y-6">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Mail className="h-8 w-8 text-green-600" />
                </div>
                <p className="text-gray-600">
                  We sent verification codes to
                </p>
                <p className="font-medium">{formData.phone}</p>
                <p className="font-medium">{formData.email}</p>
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
                onClick={verifyAccount}
                loading={loading}
                className="w-full"
                size="lg"
                disabled={otp.length !== 6}
              >
                Verify & Create Account
              </Button>

              <div className="text-center">
                <button
                  onClick={handleNext}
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
              Already have an account?{' '}
              <Link href="/auth/signin" className="text-blue-600 hover:underline font-medium">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}