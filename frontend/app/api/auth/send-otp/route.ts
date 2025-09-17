import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { identifier, identifierType } = body

    // Validate input
    if (!identifier) {
      return NextResponse.json(
        { error: 'Phone number or email is required' },
        { status: 400 }
      )
    }

    // Generate OTP (6-digit random number)
    const otp = Math.floor(100000 + Math.random() * 900000).toString()

    // In a real application, you would:
    // 1. Store the OTP in Redis/Database with expiration (5-10 minutes)
    // 2. Send SMS via Twilio/AWS SNS for phone numbers
    // 3. Send email via SendGrid/AWS SES for email addresses
    
    // For development/demo purposes, we'll log the OTP
    console.log(`OTP for ${identifier}: ${otp}`)
    
    // Store OTP temporarily (in production, use Redis or database)
    // This is just for demo - don't use global variables in production
    if (typeof global !== 'undefined') {
      (global as any).otpStore = (global as any).otpStore || {}
      ;(global as any).otpStore[identifier] = {
        otp,
        expires: Date.now() + 5 * 60 * 1000 // 5 minutes
      }
    }

    if (identifierType === 'phone') {
      // Send SMS OTP
      console.log(`Sending SMS OTP to ${identifier}: ${otp}`)
      // await sendSMSOTP(identifier, otp)
    } else {
      // Send Email OTP
      console.log(`Sending Email OTP to ${identifier}: ${otp}`)
      // await sendEmailOTP(identifier, otp)
    }

    return NextResponse.json(
      { 
        success: true, 
        message: `OTP sent to ${identifier}`,
        // In development, return the OTP for testing
        ...(process.env.NODE_ENV === 'development' && { otp })
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Send OTP error:', error)
    return NextResponse.json(
      { error: 'Failed to send OTP' },
      { status: 500 }
    )
  }
}