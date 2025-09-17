import { Request, Response } from 'express'
import { AuthService } from '../services/auth.service'
import { z } from 'zod'

const authService = new AuthService()

const sendOTPSchema = z.object({
  identifier: z.string().min(1), // phone or email
  type: z.enum(['phone', 'email'])
})

const verifyOTPSchema = z.object({
  identifier: z.string().min(1),
  otp: z.string().length(6)
})

export class AuthController {
  async sendOTP(req: Request, res: Response) {
    try {
      const { identifier, type } = sendOTPSchema.parse(req.body)
      
      if (type === 'phone') {
        await authService.sendOTP(identifier)
      } else {
        await authService.sendOTP('', identifier)
      }
      
      res.json({ success: true, message: 'OTP sent successfully' })
    } catch (error) {
      res.status(400).json({ error: (error as Error).message })
    }
  }

  async verifyOTP(req: Request, res: Response) {
    try {
      const { identifier, otp } = verifyOTPSchema.parse(req.body)
      const result = await authService.verifyOTP(identifier, otp)
      const { token, email, phone } = JSON.parse(result)
      res.json({ success: true, token, email, phone })
    } catch (error) {
      res.status(400).json({ error: (error as Error).message })
    }
  }

  async googleAuth(req: Request, res: Response) {
    try {
      const { googleUser } = req.body
      
      const token = await authService.googleAuth(googleUser)
      
      res.json({ success: true, token })
    } catch (error) {
      res.status(400).json({ error: (error as Error).message })
    }
  }
}