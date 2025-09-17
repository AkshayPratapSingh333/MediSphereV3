import { prisma } from '../config/database'
import { generateToken, JWTPayload } from '../config/auth'
import { sendWelcomeSMS } from './twilio.service'
import { maskEmail, maskPhone } from '../utils/masking'
import crypto from 'crypto'

export class AuthService {
  async sendOTP(phone: string, email?: string): Promise<void> {
    const otp = crypto.randomInt(100000, 999999).toString()
    const expires = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

    // Store OTP in cache/database (you might want to use Redis)
    // For now, we'll store in memory (not production ready)
    
    // Add actual SMS/email sending logic here if needed
  }

  async verifyOTP(identifier: string, otp: string): Promise<string> {
    // Verify OTP logic here
    // This is a simplified version
    
    let user = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: identifier },
          { email: identifier }
        ]
      }
    })

    if (!user) {
      // Create new user
      user = await prisma.user.create({
        data: {
          phone: identifier.includes('@') ? undefined : identifier,
          email: identifier.includes('@') ? identifier : undefined,
          phoneVerified: !identifier.includes('@') ? new Date() : undefined,
          emailVerified: identifier.includes('@') ? new Date() : undefined,
          role: 'PATIENT'
        }
      })
      // Send welcome SMS if phone
      if (user.phone) {
        try {
          await sendWelcomeSMS(user.phone)
        } catch (err) {
          // Log but don't block signup
          console.error('Twilio SMS error:', err)
        }
      }
    }

    // Mask email and phone for response
    const maskedEmail = maskEmail(user.email || '')
    const maskedPhone = maskPhone(user.phone || '')

    const payload: JWTPayload = {
      userId: user.id,
      role: user.role,
      email: maskedEmail
    }

    // Return token and masked info
    return JSON.stringify({ token: generateToken(payload), email: maskedEmail, phone: maskedPhone })
  }

  async googleAuth(googleUser: any): Promise<string> {
    let user = await prisma.user.findUnique({
      where: { email: googleUser.email }
    })

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: googleUser.email,
          name: googleUser.name,
          image: googleUser.picture,
          emailVerified: new Date(),
          role: 'PATIENT'
        }
      })
    }

    const payload: JWTPayload = {
      userId: user.id,
      role: user.role,
      email: user.email!
    }

    return generateToken(payload)
  }
}