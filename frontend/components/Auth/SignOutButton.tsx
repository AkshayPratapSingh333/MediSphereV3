'use client'
import { signOut } from 'next-auth/react'
import { LogOut, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useState } from 'react'

interface SignOutButtonProps {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  showIcon?: boolean
  showConfirmation?: boolean
  className?: string
  children?: React.ReactNode
}

export default function SignOutButton({
  variant = 'primary',
  size = 'md',
  showIcon = true,
  showConfirmation = true,
  className = '',
  children
}: SignOutButtonProps) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)

  const handleSignOut = async () => {
    if (showConfirmation && !isConfirmOpen) {
      setIsConfirmOpen(true)
      return
    }

    setIsSigningOut(true)
    try {
      await signOut({
        redirect: true,
        callbackUrl: '/'
      })
    } catch (error) {
      console.error('Sign out error:', error)
      setIsSigningOut(false)
    }
  }

  const handleCancel = () => {
    setIsConfirmOpen(false)
  }

  if (isConfirmOpen) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
          <div className="flex items-center space-x-3 mb-4">
            <AlertTriangle className="w-6 h-6 text-amber-500" />
            <h3 className="text-lg font-semibold text-gray-900">
              Confirm Sign Out
            </h3>
          </div>
          
          <p className="text-gray-600 mb-6">
            Are you sure you want to sign out? You'll need to sign in again to access your account.
          </p>
          
          <div className="flex space-x-3">
            <Button
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="flex-1"
            >
              {isSigningOut ? (
                <>
                  <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></span>
                  Signing out...
                </>
              ) : (
                <>
                  <LogOut className="w-4 h-4 mr-2" />
                  Yes, Sign Out
                </>
              )}
            </Button>
            
            <Button
              variant="outline"
              onClick={handleCancel}
              disabled={isSigningOut}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleSignOut}
      disabled={isSigningOut}
      className={className}
    >
      {isSigningOut ? (
        <>
          <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></span>
          Signing out...
        </>
      ) : (
        <>
          {showIcon && <LogOut className="w-4 h-4 mr-2" />}
          {children || 'Sign Out'}
        </>
      )}
    </Button>
  )
}