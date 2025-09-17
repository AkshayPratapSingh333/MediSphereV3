import { Request, Response } from 'express'
import { prisma } from '../config/database'
import { z } from 'zod'
import multer from 'multer'
import sharp from 'sharp'
import { logger } from '../utils/logger'

const updateProfileSchema = z.object({
  name: z.string().optional(),
  phone: z.string().optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['Male', 'Female', 'Other']).optional(),
  bloodGroup: z.string().optional(),
  height: z.number().optional(),
  weight: z.number().optional(),
  medicalHistory: z.string().optional(),
  allergies: z.string().optional(),
  emergencyContact: z.string().optional(),
  bio: z.string().optional(),
  specialization: z.string().optional(),
  consultationFee: z.number().optional()
})

export class UserController {
  async getProfile(req: Request, res: Response) {
    try {
      const userId = req.user!.userId
      
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          patientProfile: true,
          doctorProfile: true
        }
      })

      if (!user) {
        return res.status(404).json({ error: 'User not found' })
      }

      res.json(user)
    } catch (error) {
      logger.error('Get profile error', error as Error)
      res.status(500).json({ error: 'Failed to get profile' })
    }
  }

  async updateProfile(req: Request, res: Response) {
    try {
      const userId = req.user!.userId
      const data = updateProfileSchema.parse(req.body)
      
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { patientProfile: true, doctorProfile: true }
      })

      if (!user) {
        return res.status(404).json({ error: 'User not found' })
      }

      // Update user basic info
      const updateData: any = {}
      if (data.name) updateData.name = data.name
      if (data.phone) updateData.phone = data.phone

      if (Object.keys(updateData).length > 0) {
        await prisma.user.update({
          where: { id: userId },
          data: updateData
        })
      }

      // Update profile based on role
      if (user.role === 'PATIENT' && user.patientProfile) {
        const patientData: any = {}
        if (data.dateOfBirth) patientData.dateOfBirth = new Date(data.dateOfBirth)
        if (data.gender) patientData.gender = data.gender
        if (data.bloodGroup) patientData.bloodGroup = data.bloodGroup
        if (data.height) patientData.height = data.height
        if (data.weight) patientData.weight = data.weight
        if (data.medicalHistory) patientData.medicalHistory = data.medicalHistory
        if (data.allergies) patientData.allergies = data.allergies
        if (data.emergencyContact) patientData.emergencyContact = data.emergencyContact

        if (Object.keys(patientData).length > 0) {
          await prisma.patientProfile.update({
            where: { userId },
            data: patientData
          })
        }
      }

      if (user.role === 'DOCTOR' && user.doctorProfile) {
        const doctorData: any = {}
        if (data.bio) doctorData.bio = data.bio
        if (data.specialization) doctorData.specialization = data.specialization
        if (data.consultationFee) doctorData.consultationFee = data.consultationFee

        if (Object.keys(doctorData).length > 0) {
          await prisma.doctorProfile.update({
            where: { userId },
            data: doctorData
          })
        }
      }

      res.json({ success: true, message: 'Profile updated successfully' })
    } catch (error) {
      logger.error('Update profile error', error as Error)
      res.status(500).json({ error: 'Failed to update profile' })
    }
  }

  async changeLanguage(req: Request, res: Response) {
    try {
      const userId = req.user!.userId
      const { language } = req.body

      await prisma.user.update({
        where: { id: userId },
        data: { language }
      })

      res.json({ success: true, message: 'Language updated successfully' })
    } catch (error) {
      logger.error('Change language error', error as Error)
      res.status(500).json({ error: 'Failed to change language' })
    }
  }

  async getUserStats(req: Request, res: Response) {
    try {
      const userId = req.user!.userId
      const userRole = req.user!.role

      let stats: any = {}

      if (userRole === 'PATIENT') {
        const [appointmentCount, reportCount] = await Promise.all([
          prisma.appointment.count({ where: { patientId: userId } }),
          prisma.medicalReport.count({ where: { patientId: userId } })
        ])

        stats = {
          totalAppointments: appointmentCount,
          totalReports: reportCount
        }
      } else if (userRole === 'DOCTOR') {
        const [appointmentCount, patientCount, avgRating] = await Promise.all([
          prisma.appointment.count({ where: { doctorId: userId } }),
          prisma.appointment.count({ 
            where: { doctorId: userId, status: 'COMPLETED' },
            distinct: ['patientId']
          }),
          prisma.feedback.aggregate({
            where: { doctorId: userId },
            _avg: { rating: true },
            _count: { rating: true }
          })
        ])

        stats = {
          totalAppointments: appointmentCount,
          totalPatients: patientCount,
          averageRating: avgRating._avg.rating || 0,
          totalRatings: avgRating._count.rating || 0
        }
      }

      res.json(stats)
    } catch (error) {
      logger.error('Get user stats error', error as Error)
      res.status(500).json({ error: 'Failed to get user stats' })
    }
  }

  async uploadAvatar(req: Request, res: Response) {
    // Implementation for avatar upload using multer and sharp
    // This would handle image upload, resize, and save
    res.status(501).json({ error: 'Avatar upload not implemented yet' })
  }
}