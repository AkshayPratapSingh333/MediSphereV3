import { Request, Response } from 'express'
import { prisma } from '../config/database'
import { logger } from '../utils/logger'

export class SearchController {
  async globalSearch(req: Request, res: Response) {
    try {
      const { q } = req.query
      const userId = req.user!.userId
      const userRole = req.user!.role

      if (!q || typeof q !== 'string') {
        return res.status(400).json({ error: 'Search query is required' })
      }

      const searchQuery = q.toLowerCase()
      const results: any[] = []

      // Search doctors (for patients)
      if (userRole === 'PATIENT') {
        const doctors = await prisma.doctorProfile.findMany({
          where: {
            AND: [
              { isApproved: true },
              {
                OR: [
                  { 
                    user: {
                      name: {
                        contains: searchQuery,
                        mode: 'insensitive'
                      }
                    }
                  },
                  {
                    specialization: {
                      contains: searchQuery,
                      mode: 'insensitive'
                    }
                  }
                ]
              }
            ]
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                image: true
              }
            }
          },
          take: 5
        })

        results.push(...doctors.map((doctor: any) => ({
          id: doctor.id,
          title: doctor.user.name || 'Unknown Doctor',
          subtitle: doctor.specialization,
          type: 'doctor',
          url: `/patient/doctors/${doctor.id}`
        })))
      }

      // Search appointments
      const appointments = await prisma.appointment.findMany({
        where: {
          AND: [
            userRole === 'PATIENT' ? { patientId: userId } : { doctorId: userId },
            {
              OR: [
                {
                  notes: {
                    contains: searchQuery,
                    mode: 'insensitive'
                  }
                },
                {
                  doctor: {
                    name: {
                      contains: searchQuery,
                      mode: 'insensitive'
                    }
                  }
                },
                {
                  patient: {
                    name: {
                      contains: searchQuery,
                      mode: 'insensitive'
                    }
                  }
                }
              ]
            }
          ]
        },
        include: {
          doctor: {
            select: { name: true }
          },
          patient: {
            select: { name: true }
          }
        },
        take: 5
      })

      results.push(...appointments.map((appointment: any) => ({
        id: appointment.id,
        title: `Appointment with ${userRole === 'PATIENT' ? appointment.doctor.name : appointment.patient.name}`,
        subtitle: new Date(appointment.scheduledAt).toLocaleDateString(),
        type: 'appointment',
        url: `/${userRole.toLowerCase()}/appointments/${appointment.id}`
      })))

      // Search medical reports (for patients)
      if (userRole === 'PATIENT') {
        const reports = await prisma.medicalReport.findMany({
          where: {
            AND: [
              { patientId: userId },
              {
                OR: [
                  {
                    title: {
                      contains: searchQuery,
                      mode: 'insensitive'
                    }
                  },
                  {
                    description: {
                      contains: searchQuery,
                      mode: 'insensitive'
                    }
                  }
                ]
              }
            ]
          },
          take: 5
        })

        results.push(...reports.map((report: any) => ({
          id: report.id,
          title: report.title,
          subtitle: new Date(report.uploadedAt).toLocaleDateString(),
          type: 'report',
          url: `/patient/reports/${report.id}`
        })))
      }

      res.json(results)
    } catch (error) {
      logger.error('Global search error', error as Error)
      res.status(500).json({ error: 'Search failed' })
    }
  }

  async searchDoctors(req: Request, res: Response) {
    try {
      const { q, specialization, minRating, maxFee, location } = req.query

      const where: any = {
        isApproved: true
      }

      if (q) {
        where.OR = [
          {
            user: {
              name: {
                contains: q as string,
                mode: 'insensitive'
              }
            }
          },
          {
            bio: {
              contains: q as string,
              mode: 'insensitive'
            }
          }
        ]
      }

      if (specialization) {
        where.specialization = {
          contains: specialization as string,
          mode: 'insensitive'
        }
      }

      if (minRating) {
        where.rating = {
          gte: parseFloat(minRating as string)
        }
      }

      if (maxFee) {
        where.consultationFee = {
          lte: parseInt(maxFee as string)
        }
      }

      const doctors = await prisma.doctorProfile.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              image: true,
              phone: true
            }
          },
          _count: {
            select: {
              appointments: {
                where: {
                  status: 'COMPLETED'
                }
              }
            }
          }
        },
        orderBy: [
          { rating: 'desc' },
          { totalRatings: 'desc' }
        ]
      })

      const doctorsWithAvailability = await Promise.all(
        doctors.map(async (doctor: any) => {
          // Get next available slot
          const nextWeek = new Date()
          nextWeek.setDate(nextWeek.getDate() + 7)
          
          const upcomingAppointments = await prisma.appointment.count({
            where: {
              doctorId: doctor.userId,
              scheduledAt: {
                gte: new Date(),
                lte: nextWeek
              },
              status: { not: 'CANCELLED' }
            }
          })

          return {
            ...doctor,
            totalPatients: doctor._count.appointments,
            availability: upcomingAppointments < 20 ? 'Available' : 'Busy'
          }
        })
      )

      res.json(doctorsWithAvailability)
    } catch (error) {
      logger.error('Search doctors error', error as Error)
      res.status(500).json({ error: 'Failed to search doctors' })
    }
  }

  async searchAppointments(req: Request, res: Response) {
    try {
      const { q, status, date, doctorId } = req.query
      const userId = req.user!.userId
      const userRole = req.user!.role

      const where: any = {}

      if (userRole === 'PATIENT') {
        where.patientId = userId
      } else if (userRole === 'DOCTOR') {
        where.doctorId = userId
      }

      if (status) {
        where.status = status
      }

      if (doctorId) {
        where.doctorId = doctorId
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

      if (q) {
        where.OR = [
          {
            notes: {
              contains: q as string,
              mode: 'insensitive'
            }
          },
          {
            prescription: {
              contains: q as string,
              mode: 'insensitive'
            }
          },
          {
            doctor: {
              name: {
                contains: q as string,
                mode: 'insensitive'
              }
            }
          },
          {
            patient: {
              name: {
                contains: q as string,
                mode: 'insensitive'
              }
            }
          }
        ]
      }

      const appointments = await prisma.appointment.findMany({
        where,
        include: {
          doctor: {
            select: {
              id: true,
              name: true,
              image: true
            }
          },
          patient: {
            select: {
              id: true,
              name: true,
              image: true
            }
          },
          doctorProfile: {
            select: {
              specialization: true,
              consultationFee: true
            }
          },
          feedback: {
            select: {
              rating: true,
              comment: true
            }
          }
        },
        orderBy: {
          scheduledAt: 'desc'
        }
      })

      res.json(appointments)
    } catch (error) {
      logger.error('Search appointments error', error as Error)
      res.status(500).json({ error: 'Failed to search appointments' })
    }
  }

  async searchReports(req: Request, res: Response) {
    try {
      const { q, type, dateFrom, dateTo } = req.query
      const userId = req.user!.userId

      const where: any = {
        patientId: userId
      }

      if (q) {
        where.OR = [
          {
            title: {
              contains: q as string,
              mode: 'insensitive'
            }
          },
          {
            description: {
              contains: q as string,
              mode: 'insensitive'
            }
          }
        ]
      }

      if (type) {
        where.fileType = {
          contains: type as string,
          mode: 'insensitive'
        }
      }

      if (dateFrom || dateTo) {
        where.uploadedAt = {}
        if (dateFrom) where.uploadedAt.gte = new Date(dateFrom as string)
        if (dateTo) where.uploadedAt.lte = new Date(dateTo as string)
      }

      const reports = await prisma.medicalReport.findMany({
        where,
        orderBy: {
          uploadedAt: 'desc'
        }
      })

      // Add file type categories
      const reportsWithCategory = reports.map((report: any) => ({
        ...report,
        category: this.getFileCategory(report.fileType),
        sizeFormatted: this.formatFileSize(report.fileSize)
      }))

      res.json(reportsWithCategory)
    } catch (error) {
      logger.error('Search reports error', error as Error)
      res.status(500).json({ error: 'Failed to search reports' })
    }
  }

  private getFileCategory(fileType: string): string {
    if (fileType.includes('pdf')) return 'Document'
    if (fileType.includes('image')) return 'Image'
    if (fileType.includes('word')) return 'Document'
    return 'Other'
  }

  private formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }
}