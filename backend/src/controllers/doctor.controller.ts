import { Request, Response } from 'express'
import { prisma } from '../config/database'
import { logger } from '../utils/logger'
import { z } from 'zod'
import { NotificationService } from '../services/notification.service'

const notificationService = new NotificationService()

const scheduleSlotSchema = z.object({
  day: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
  startTime: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
  endTime: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
  isAvailable: z.boolean().default(true),
  maxAppointments: z.number().optional().default(1)
})

const updateAppointmentStatusSchema = z.object({
  status: z.enum(['CONFIRMED', 'CANCELLED', 'RESCHEDULED', 'IN_PROGRESS', 'COMPLETED']),
  notes: z.string().optional(),
  prescription: z.string().optional(),
  nextAppointmentDate: z.string().optional()
})

export class DoctorController {
  async getStats(req: Request, res: Response) {
    try {
      const userId = req.user!.userId
      const now = new Date()
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1)

      const [
        todayAppointments,
        totalPatients,
        thisMonthAppointments,
        totalEarnings,
        thisMonthEarnings,
        avgRating,
        totalRatings
      ] = await Promise.all([
        prisma.appointment.count({
          where: {
            doctorId: userId,
            scheduledAt: {
              gte: today,
              lt: new Date(today.getTime() + 24 * 60 * 60 * 1000)
            },
            status: { not: 'CANCELLED' }
          }
        }),
        prisma.appointment.count({
          where: {
            doctorId: userId,
            status: 'COMPLETED'
          },
          distinct: ['patientId']
        }),
        prisma.appointment.count({
          where: {
            doctorId: userId,
            scheduledAt: { gte: thisMonth },
            status: { not: 'CANCELLED' }
          }
        }),
        prisma.appointment.aggregate({
          where: {
            doctorId: userId,
            status: 'COMPLETED'
          },
          _sum: {
            doctorProfile: {
              consultationFee: true
            }
          }
        }),
        prisma.appointment.aggregate({
          where: {
            doctorId: userId,
            status: 'COMPLETED',
            scheduledAt: { gte: thisMonth }
          },
          _sum: {
            doctorProfile: {
              consultationFee: true
            }
          }
        }),
        prisma.feedback.aggregate({
          where: { doctorId: userId },
          _avg: { rating: true }
        }),
        prisma.feedback.count({
          where: { doctorId: userId }
        })
      ])

      const doctorProfile = await prisma.doctorProfile.findUnique({
        where: { userId }
      })

      const stats = {
        todayAppointments,
        totalPatients,
        thisMonthAppointments,
        totalEarnings: totalEarnings._sum?.consultationFee || 0,
        thisMonthEarnings: thisMonthEarnings._sum?.consultationFee || 0,
        avgRating: avgRating._avg?.rating || 0,
        totalRatings,
        consultationFee: doctorProfile?.consultationFee || 0,
        isApproved: doctorProfile?.isApproved || false
      }

      res.json(stats)
    } catch (error) {
      logger.error('Get doctor stats error', error as Error)
      res.status(500).json({ error: 'Failed to get doctor stats' })
    }
  }

  async createScheduleSlot(req: Request, res: Response) {
    try {
      const userId = req.user!.userId
      const data = scheduleSlotSchema.parse(req.body)

      // Check if slot already exists for this day and time
      const existingSlot = await prisma.doctorSchedule.findFirst({
        where: {
          doctorId: userId,
          day: data.day,
          OR: [
            {
              AND: [
                { startTime: { lte: data.startTime } },
                { endTime: { gt: data.startTime } }
              ]
            },
            {
              AND: [
                { startTime: { lt: data.endTime } },
                { endTime: { gte: data.endTime } }
              ]
            },
            {
              AND: [
                { startTime: { gte: data.startTime } },
                { endTime: { lte: data.endTime } }
              ]
            }
          ]
        }
      })

      if (existingSlot) {
        return res.status(400).json({ error: 'Time slot conflicts with existing schedule' })
      }

      const scheduleSlot = await prisma.doctorSchedule.create({
        data: {
          doctorId: userId,
          ...data
        }
      })

      logger.info('Doctor schedule slot created', { userId, slotId: scheduleSlot.id })

      res.status(201).json(scheduleSlot)
    } catch (error) {
      logger.error('Create schedule slot error', error as Error)
      res.status(500).json({ error: 'Failed to create schedule slot' })
    }
  }

  async getSchedule(req: Request, res: Response) {
    try {
      const userId = req.user!.userId

      const scheduleSlots = await prisma.doctorSchedule.findMany({
        where: { doctorId: userId },
        orderBy: [
          { day: 'asc' },
          { startTime: 'asc' }
        ]
      })

      // Group by day
      const schedule: { [key: string]: any[] } = {}
      const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

      daysOfWeek.forEach(day => {
        schedule[day] = scheduleSlots.filter((slot: any) => slot.day === day)
      })

      res.json(schedule)
    } catch (error) {
      logger.error('Get doctor schedule error', error as Error)
      res.status(500).json({ error: 'Failed to get schedule' })
    }
  }

  async getWeekSchedule(req: Request, res: Response) {
    try {
      const userId = req.user!.userId
      const { date } = req.query

      let startDate: Date
      if (date) {
        startDate = new Date(date as string)
      } else {
        startDate = new Date()
      }

      // Get start of week (Monday)
      const dayOfWeek = startDate.getDay()
      const diff = startDate.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1)
      startDate.setDate(diff)

      const endDate = new Date(startDate)
      endDate.setDate(startDate.getDate() + 6)

      // Get schedule slots
      const scheduleSlots = await prisma.doctorSchedule.findMany({
        where: { doctorId: userId },
        orderBy: [
          { day: 'asc' },
          { startTime: 'asc' }
        ]
      })

      // Get appointments for the week
      const appointments = await prisma.appointment.findMany({
        where: {
          doctorId: userId,
          scheduledAt: {
            gte: startDate,
            lte: endDate
          },
          status: { not: 'CANCELLED' }
        },
        include: {
          patient: {
            select: {
              id: true,
              name: true,
              image: true
            }
          }
        }
      })

      // Combine schedule with appointments
      const weekSchedule: { [key: string]: any } = {}
      const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

      daysOfWeek.forEach(day => {
        const daySlots = scheduleSlots.filter((slot: any) => slot.day === day)
        const dayAppointments = appointments.filter((apt: any) => {
          const aptDay = new Date(apt.scheduledAt).toLocaleDateString('en-US', { weekday: 'long' })
          return aptDay === day
        })

        weekSchedule[day] = {
          slots: daySlots,
          appointments: dayAppointments
        }
      })

      res.json(weekSchedule)
    } catch (error) {
      logger.error('Get week schedule error', error as Error)
      res.status(500).json({ error: 'Failed to get week schedule' })
    }
  }

  async updateScheduleSlot(req: Request, res: Response) {
    try {
      const { id } = req.params
      const userId = req.user!.userId
      const data = scheduleSlotSchema.partial().parse(req.body)

      const existingSlot = await prisma.doctorSchedule.findFirst({
        where: { id, doctorId: userId }
      })

      if (!existingSlot) {
        return res.status(404).json({ error: 'Schedule slot not found' })
      }

      const updatedSlot = await prisma.doctorSchedule.update({
        where: { id },
        data
      })

      logger.info('Doctor schedule slot updated', { userId, slotId: id })

      res.json(updatedSlot)
    } catch (error) {
      logger.error('Update schedule slot error', error as Error)
      res.status(500).json({ error: 'Failed to update schedule slot' })
    }
  }

  async deleteScheduleSlot(req: Request, res: Response) {
    try {
      const { id } = req.params
      const userId = req.user!.userId

      const existingSlot = await prisma.doctorSchedule.findFirst({
        where: { id, doctorId: userId }
      })

      if (!existingSlot) {
        return res.status(404).json({ error: 'Schedule slot not found' })
      }

      await prisma.doctorSchedule.delete({
        where: { id }
      })

      logger.info('Doctor schedule slot deleted', { userId, slotId: id })

      res.json({ success: true, message: 'Schedule slot deleted successfully' })
    } catch (error) {
      logger.error('Delete schedule slot error', error as Error)
      res.status(500).json({ error: 'Failed to delete schedule slot' })
    }
  }

  async getAppointments(req: Request, res: Response) {
    try {
      const userId = req.user!.userId
      const { status, date, page = 1, limit = 20 } = req.query

      const where: any = { doctorId: userId }

      if (status) {
        where.status = status
      }

      if (date) {
        const searchDate = new Date(date as string)
        const nextDay = new Date(searchDate)
        nextDay.setDate(searchDate.getDate() + 1)
        
        where.scheduledAt = {
          gte: searchDate,
          lt: nextDay
        }
      }

      const appointments = await prisma.appointment.findMany({
        where,
        include: {
          patient: {
            select: {
              id: true,
              name: true,
              image: true,
              phone: true
            }
          },
          patientProfile: {
            select: {
              dateOfBirth: true,
              gender: true,
              bloodGroup: true,
              allergies: true,
              medicalHistory: true
            }
          },
          feedback: {
            select: {
              rating: true,
              comment: true
            }
          }
        },
        orderBy: { scheduledAt: 'desc' },
        take: Number(limit),
        skip: (Number(page) - 1) * Number(limit)
      })

      const total = await prisma.appointment.count({ where })

      res.json({
        data: appointments,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / Number(limit))
        }
      })
    } catch (error) {
      logger.error('Get doctor appointments error', error as Error)
      res.status(500).json({ error: 'Failed to get appointments' })
    }
  }

  async getTodayAppointments(req: Request, res: Response) {
    try {
      const userId = req.user!.userId
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const tomorrow = new Date(today)
      tomorrow.setDate(today.getDate() + 1)

      const appointments = await prisma.appointment.findMany({
        where: {
          doctorId: userId,
          scheduledAt: {
            gte: today,
            lt: tomorrow
          },
          status: { not: 'CANCELLED' }
        },
        include: {
          patient: {
            select: {
              id: true,
              name: true,
              image: true,
              phone: true
            }
          }
        },
        orderBy: { scheduledAt: 'asc' }
      })

      res.json(appointments)
    } catch (error) {
      logger.error('Get today appointments error', error as Error)
      res.status(500).json({ error: 'Failed to get today appointments' })
    }
  }

  async getActiveAppointments(req: Request, res: Response) {
    try {
      const userId = req.user!.userId

      const appointments = await prisma.appointment.findMany({
        where: {
          doctorId: userId,
          status: { in: ['CONFIRMED', 'IN_PROGRESS'] },
          scheduledAt: {
            gte: new Date(Date.now() - 60 * 60 * 1000), // Within last hour
            lte: new Date(Date.now() + 60 * 60 * 1000)  // Within next hour
          }
        },
        include: {
          patient: {
            select: {
              id: true,
              name: true,
              image: true,
              phone: true
            }
          },
          patientProfile: {
            select: {
              dateOfBirth: true,
              gender: true,
              bloodGroup: true,
              allergies: true,
              medicalHistory: true
            }
          }
        },
        orderBy: { scheduledAt: 'asc' }
      })

      // Add patient reports for active consultations
      const appointmentsWithReports = await Promise.all(
        appointments.map(async (appointment: any) => {
          const reports = await prisma.medicalReport.findMany({
            where: { 
              patientId: appointment.patient.id,
              isShared: true
            },
            orderBy: { uploadedAt: 'desc' },
            take: 5
          })

          return {
            ...appointment,
            patient: {
              ...appointment.patient,
              reports
            }
          }
        })
      )

      res.json(appointmentsWithReports)
    } catch (error) {
      logger.error('Get active appointments error', error as Error)
      res.status(500).json({ error: 'Failed to get active appointments' })
    }
  }

  async updateAppointmentStatus(req: Request, res: Response) {
    try {
      const { id } = req.params
      const userId = req.user!.userId
      const data = updateAppointmentStatusSchema.parse(req.body)

      const appointment = await prisma.appointment.findFirst({
        where: { id, doctorId: userId },
        include: {
          patient: {
            select: {
              id: true,
              name: true,
              phone: true
            }
          }
        }
      })

      if (!appointment) {
        return res.status(404).json({ error: 'Appointment not found' })
      }

      const updatedAppointment = await prisma.appointment.update({
        where: { id },
        data: {
          status: data.status,
          notes: data.notes,
          prescription: data.prescription
        }
      })

      // Send notification to patient
      let notificationMessage = ''
      switch (data.status) {
        case 'CONFIRMED':
          notificationMessage = `Your appointment has been confirmed by Dr. ${appointment.doctor?.name}`
          break
        case 'CANCELLED':
          notificationMessage = `Your appointment has been cancelled by Dr. ${appointment.doctor?.name}`
          break
        case 'COMPLETED':
          notificationMessage = `Your consultation with Dr. ${appointment.doctor?.name} has been completed`
          break
        case 'RESCHEDULED':
          notificationMessage = `Your consultation with Dr. ${appointment.doctor?.name} has been rescheduled`
          break
        default:
          notificationMessage = `Your appointment status has been updated`
      }

      // TODO: Send notification to patient
      // await sendNotification(appointment.patientId, {
      //   title: 'Appointment Update',
      //   message: notificationMessage,
      //   type: 'info'
      // })

      res.json({ message: 'Appointment status updated successfully', appointment: updatedAppointment })
    } catch (error) {
      logger.error('Update appointment status error', error as Error)
      res.status(500).json({ error: 'Failed to update appointment status' })
    }
  }

  // Missing methods that routes expect
  async getDashboard(req: Request, res: Response) {
    try {
      const doctorId = req.user?.userId
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      
      const [todayAppointments, totalPatients, upcomingAppointments] = await Promise.all([
        prisma.appointment.count({
          where: {
            doctorId,
            appointmentDate: {
              gte: today,
              lt: new Date(today.getTime() + 24 * 60 * 60 * 1000)
            }
          }
        }),
        prisma.appointment.groupBy({
          by: ['patientId'],
          where: { doctorId },
          _count: true
        }),
        prisma.appointment.findMany({
          where: {
            doctorId,
            appointmentDate: {
              gte: new Date()
            },
            status: { in: ['SCHEDULED', 'CONFIRMED'] }
          },
          include: {
            patient: true
          },
          take: 5,
          orderBy: { appointmentDate: 'asc' }
        })
      ])

      res.json({
        todayAppointments,
        totalPatients: totalPatients.length,
        upcomingAppointments
      })
    } catch (error) {
      logger.error('Get doctor dashboard error', error as Error)
      res.status(500).json({ error: 'Failed to get dashboard data' })
    }
  }

  async getDateAvailability(req: Request, res: Response) {
    try {
      const { date } = req.params
      const doctorId = req.user?.userId
      
      // Get schedule slots for the date
      const dayOfWeek = new Date(date).toLocaleDateString('en-US', { weekday: 'long' })
      const slots = await prisma.doctorSchedule.findMany({
        where: {
          doctorId,
          day: dayOfWeek.toUpperCase()
        }
      })

      // Get booked appointments for the date
      const appointments = await prisma.appointment.findMany({
        where: {
          doctorId,
          appointmentDate: {
            gte: new Date(date),
            lt: new Date(new Date(date).getTime() + 24 * 60 * 60 * 1000)
          }
        }
      })

      res.json({ slots, bookedAppointments: appointments })
    } catch (error) {
      logger.error('Get date availability error', error as Error)
      res.status(500).json({ error: 'Failed to get date availability' })
    }
  }

  async getUpcomingAppointments(req: Request, res: Response) {
    try {
      const doctorId = req.user?.userId
      const appointments = await prisma.appointment.findMany({
        where: {
          doctorId,
          appointmentDate: {
            gte: new Date()
          },
          status: { in: ['SCHEDULED', 'CONFIRMED'] }
        },
        include: {
          patient: true
        },
        orderBy: { appointmentDate: 'asc' }
      })

      res.json(appointments)
    } catch (error) {
      logger.error('Get upcoming appointments error', error as Error)
      res.status(500).json({ error: 'Failed to get upcoming appointments' })
    }
  }

  async getPatients(req: Request, res: Response) {
    try {
      const doctorId = req.user?.userId
      const patients = await prisma.user.findMany({
        where: {
          appointments: {
            some: {
              doctorId
            }
          }
        },
        include: {
          appointments: {
            where: { doctorId },
            orderBy: { appointmentDate: 'desc' },
            take: 1
          }
        }
      })

      res.json(patients)
    } catch (error) {
      logger.error('Get patients error', error as Error)
      res.status(500).json({ error: 'Failed to get patients' })
    }
  }

  async getPatientDetails(req: Request, res: Response) {
    try {
      const { id } = req.params
      const doctorId = req.user?.userId
      
      const patient = await prisma.user.findUnique({
        where: { id },
        include: {
          appointments: {
            where: { doctorId },
            include: {
              reports: true
            },
            orderBy: { appointmentDate: 'desc' }
          }
        }
      })

      res.json(patient)
    } catch (error) {
      logger.error('Get patient details error', error as Error)
      res.status(500).json({ error: 'Failed to get patient details' })
    }
  }

  async getPatientHistory(req: Request, res: Response) {
    try {
      const { id } = req.params
      const doctorId = req.user?.userId
      
      const appointments = await prisma.appointment.findMany({
        where: {
          patientId: id,
          doctorId
        },
        include: {
          reports: true
        },
        orderBy: { appointmentDate: 'desc' }
      })

      res.json(appointments)
    } catch (error) {
      logger.error('Get patient history error', error as Error)
      res.status(500).json({ error: 'Failed to get patient history' })
    }
  }

  async startConsultation(req: Request, res: Response) {
    try {
      const { appointmentId } = req.params
      
      const appointment = await prisma.appointment.update({
        where: { id: appointmentId },
        data: {
          status: 'IN_PROGRESS',
          consultationStartedAt: new Date()
        }
      })

      res.json({ message: 'Consultation started', appointment })
    } catch (error) {
      logger.error('Start consultation error', error as Error)
      res.status(500).json({ error: 'Failed to start consultation' })
    }
  }

  async endConsultation(req: Request, res: Response) {
    try {
      const { appointmentId } = req.params
      
      const appointment = await prisma.appointment.update({
        where: { id: appointmentId },
        data: {
          status: 'COMPLETED',
          consultationEndedAt: new Date()
        }
      })

      res.json({ message: 'Consultation ended', appointment })
    } catch (error) {
      logger.error('End consultation error', error as Error)
      res.status(500).json({ error: 'Failed to end consultation' })
    }
  }

  async addPrescription(req: Request, res: Response) {
    try {
      const { appointmentId } = req.params
      const { medications, instructions } = req.body
      
      // Create prescription record
      const prescription = await prisma.prescription.create({
        data: {
          appointmentId,
          medications: JSON.stringify(medications),
          instructions
        }
      })

      res.json({ message: 'Prescription added', prescription })
    } catch (error) {
      logger.error('Add prescription error', error as Error)
      res.status(500).json({ error: 'Failed to add prescription' })
    }
  }

  async getEarnings(req: Request, res: Response) {
    try {
      const doctorId = req.user?.userId
      
      const earnings = await prisma.appointment.aggregate({
        where: {
          doctorId,
          status: 'COMPLETED'
        },
        _sum: {
          consultationFee: true
        }
      })

      res.json({ totalEarnings: earnings._sum?.consultationFee || 0 })
    } catch (error) {
      logger.error('Get earnings error', error as Error)
      res.status(500).json({ error: 'Failed to get earnings' })
    }
  }

  async getMonthlyReport(req: Request, res: Response) {
    try {
      const doctorId = req.user?.userId
      const { month, year } = req.query
      
      const startDate = new Date(Number(year), Number(month) - 1, 1)
      const endDate = new Date(Number(year), Number(month), 0)
      
      const report = await prisma.appointment.groupBy({
        by: ['status'],
        where: {
          doctorId,
          appointmentDate: {
            gte: startDate,
            lte: endDate
          }
        },
        _count: true,
        _sum: {
          consultationFee: true
        }
      })

      res.json(report)
    } catch (error) {
      logger.error('Get monthly report error', error as Error)
      res.status(500).json({ error: 'Failed to get monthly report' })
    }
  }

  async getFeedback(req: Request, res: Response) {
    try {
      const doctorId = req.user?.userId
      
      const feedback = await prisma.review.findMany({
        where: {
          appointment: {
            doctorId
          }
        },
        include: {
          appointment: {
            include: {
              patient: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      })

      res.json(feedback)
    } catch (error) {
      logger.error('Get feedback error', error as Error)
      res.status(500).json({ error: 'Failed to get feedback' })
    }
  }
}