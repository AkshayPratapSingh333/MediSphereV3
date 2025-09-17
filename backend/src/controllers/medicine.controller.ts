import { Request, Response } from 'express'
import { prisma } from '../config/database'
import { logger } from '../utils/logger'
import { z } from 'zod'
import { NotificationService } from '../services/notification.service'
import cron from 'node-cron'

const notificationService = new NotificationService()

const createAlarmSchema = z.object({
  medicineName: z.string().min(1),
  dosage: z.string().min(1),
  frequency: z.enum(['daily', 'twice_daily', 'three_times_daily', 'weekly', 'custom']),
  times: z.array(z.string()).min(1),
  startDate: z.string(),
  endDate: z.string().optional(),
  notes: z.string().optional()
})

export class MedicineController {
  async createAlarm(req: Request, res: Response) {
    try {
      const userId = req.user!.userId
      const data = createAlarmSchema.parse(req.body)

      const alarm = await prisma.medicineAlarm.create({
        data: {
          patientId: userId,
          medicineName: data.medicineName,
          dosage: data.dosage,
          frequency: data.frequency,
          times: JSON.stringify(data.times),
          startDate: new Date(data.startDate),
          endDate: data.endDate ? new Date(data.endDate) : null,
          isActive: true
        }
      })

      logger.info('Medicine alarm created', { userId, alarmId: alarm.id })
      
      res.status(201).json(alarm)
    } catch (error) {
      logger.error('Create medicine alarm error', error as Error)
      res.status(500).json({ error: 'Failed to create medicine alarm' })
    }
  }

  async getAlarms(req: Request, res: Response) {
    try {
      const userId = req.user!.userId

      const alarms = await prisma.medicineAlarm.findMany({
        where: { patientId: userId },
        orderBy: { createdAt: 'desc' }
      })

      // Parse times JSON for each alarm
      const alarmsWithParsedTimes = alarms.map((alarm: any) => ({
        ...alarm,
        times: JSON.parse(alarm.times as string)
      }))

      res.json(alarmsWithParsedTimes)
    } catch (error) {
      logger.error('Get medicine alarms error', error as Error)
      res.status(500).json({ error: 'Failed to get medicine alarms' })
    }
  }

  async updateAlarm(req: Request, res: Response) {
    try {
      const { id } = req.params
      const userId = req.user!.userId
      const data = createAlarmSchema.partial().parse(req.body)

      const existingAlarm = await prisma.medicineAlarm.findFirst({
        where: { id, patientId: userId }
      })

      if (!existingAlarm) {
        return res.status(404).json({ error: 'Medicine alarm not found' })
      }

      const updateData: any = { ...data }
      if (data.times) {
        updateData.times = JSON.stringify(data.times)
      }
      if (data.startDate) {
        updateData.startDate = new Date(data.startDate)
      }
      if (data.endDate) {
        updateData.endDate = new Date(data.endDate)
      }

      const updatedAlarm = await prisma.medicineAlarm.update({
        where: { id },
        data: updateData
      })

      res.json(updatedAlarm)
    } catch (error) {
      logger.error('Update medicine alarm error', error as Error)
      res.status(500).json({ error: 'Failed to update medicine alarm' })
    }
  }

  async deleteAlarm(req: Request, res: Response) {
    try {
      const { id } = req.params
      const userId = req.user!.userId

      const alarm = await prisma.medicineAlarm.findFirst({
        where: { id, patientId: userId }
      })

      if (!alarm) {
        return res.status(404).json({ error: 'Medicine alarm not found' })
      }

      await prisma.medicineAlarm.delete({
        where: { id }
      })

      logger.info('Medicine alarm deleted', { userId, alarmId: id })

      res.json({ success: true, message: 'Medicine alarm deleted successfully' })
    } catch (error) {
      logger.error('Delete medicine alarm error', error as Error)
      res.status(500).json({ error: 'Failed to delete medicine alarm' })
    }
  }

  async markAsTaken(req: Request, res: Response) {
    try {
      const { id } = req.params
      const userId = req.user!.userId
      const { takenAt } = req.body

      const alarm = await prisma.medicineAlarm.findFirst({
        where: { id, patientId: userId }
      })

      if (!alarm) {
        return res.status(404).json({ error: 'Medicine alarm not found' })
      }

      // Create a health streak entry
      await prisma.healthStreak.upsert({
        where: {
          patientId_date_type: {
            patientId: userId,
            date: new Date(takenAt || new Date()).toISOString().split('T')[0],
            type: 'medication'
          }
        },
        update: { completed: true },
        create: {
          patientId: userId,
          date: new Date(takenAt || new Date()).toISOString().split('T')[0],
          type: 'medication',
          completed: true
        }
      })

      res.json({ success: true, message: 'Medicine marked as taken' })
    } catch (error) {
      logger.error('Mark medicine as taken error', error as Error)
      res.status(500).json({ error: 'Failed to mark medicine as taken' })
    }
  }

  // Method to send medicine reminders (called by cron job)
  static async sendMedicineReminders() {
    try {
      const now = new Date()
      const currentTime = now.toTimeString().slice(0, 5) // HH:MM format
      const currentDay = now.getDay() // 0 = Sunday, 1 = Monday, etc.

      // Get all active alarms
      const alarms = await prisma.medicineAlarm.findMany({
        where: {
          isActive: true,
          startDate: { lte: now },
          OR: [
            { endDate: null },
            { endDate: { gte: now } }
          ]
        },
        include: {
          patientProfile: {
            include: {
              user: true
            }
          }
        }
      })

      for (const alarm of alarms) {
        const times = JSON.parse(alarm.times as string)
        
        // Check if current time matches any of the alarm times
        if (times.includes(currentTime)) {
          const user = alarm.patientProfile.user

          // Send notifications
          const message = `Time to take your medication: ${alarm.medicineName} - ${alarm.dosage}`

          // Send SMS
          if (user.phone) {
            await notificationService.sendSMS(user.phone, message)
          }

          // Send WhatsApp
          if (user.phone) {
            await notificationService.sendWhatsApp(user.phone, message)
          }

          // Send push notification
          await notificationService.sendPushNotification(user.id, 'Medicine Reminder', message)

          logger.info('Medicine reminder sent', { 
            userId: user.id, 
            alarmId: alarm.id, 
            medicine: alarm.medicineName 
          })
        }
      }
    } catch (error) {
      logger.error('Send medicine reminders error', error as Error)
    }
  }
}

// Setup cron job for medicine reminders (runs every minute)
cron.schedule('* * * * *', () => {
  MedicineController.sendMedicineReminders()
})