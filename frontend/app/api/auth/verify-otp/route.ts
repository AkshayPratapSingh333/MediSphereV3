import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { identifier, otp } = body

    // Validate input
    if (!identifier || !otp) {
      return NextResponse.json(
        { error: 'Phone/email and OTP are required' },
        { status: 400 }
      )
    }

    // Check OTP from temporary store (in production, use Redis or database)
    const otpStore = (global as any)?.otpStore || {}
    const storedOTPData = otpStore[identifier]

    if (!storedOTPData) {
      return NextResponse.json(
        { error: 'OTP not found or expired' },
        { status: 400 }
      )
    }

    if (Date.now() > storedOTPData.expires) {
      // Clean up expired OTP
      delete otpStore[identifier]
      return NextResponse.json(
        { error: 'OTP has expired' },
        { status: 400 }
      )
    }

    if (storedOTPData.otp !== otp) {
      return NextResponse.json(
        { error: 'Invalid OTP' },
        { status: 400 }
      )
    }

    // OTP is valid - clean up
    delete otpStore[identifier]

    // In a real application, you would:
    // 1. Check if user exists in database
    // 2. Create JWT token or session
    // 3. Return user data
    
    // For demo purposes, we'll return success
    return NextResponse.json(
      { 
        success: true, 
        message: 'OTP verified successfully',
        user: {
          identifier,
          isNewUser: true // This would be determined by database lookup
        }
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Verify OTP error:', error)
    return NextResponse.json(
      { error: 'Failed to verify OTP' },
      { status: 500 }
    )
  }
}