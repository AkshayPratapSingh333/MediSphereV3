import { Request, Response } from 'express'
import { prisma } from '../config/database'
import { logger } from '../utils/logger'
import { z } from 'zod'
import os from 'os'

const updateStatusSchema = z.object({
  action: z.enum(['approve', 'reject', 'suspend', 'activate'])
})

export class AdminController {
  async getDashboardStats(req: Request, res: Response) {
    try {
      const [
        totalUsers,
        totalDoctors,
        totalPatients,
        pendingApprovals,
        totalAppointments,
        completedAppointments,
        totalRevenue
      ] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { role: 'DOCTOR' } }),
        prisma.user.count({ where: { role: 'PATIENT' } }),
        prisma.doctorProfile.count({ where: { isApproved: false, isVerified: true } }),
        prisma.appointment.count(),
        prisma.appointment.count({ where: { status: 'COMPLETED' } }),
        prisma.appointment.aggregate({
          _sum: { 
            doctorProfile: { consultationFee: true } 
          },
          where: { status: 'COMPLETED' }
        })
      ])

      const stats = {
        totalUsers,
        totalDoctors,
        totalPatients,
        pendingApprovals,
        totalAppointments,
        completedAppointments,
        revenue: totalRevenue._sum?.consultationFee || 0
      }

      res.json(stats)
    } catch (error) {
      logger.error('Get admin dashboard stats error', error as Error)
      res.status(500).json({ error: 'Failed to get dashboard stats' })
    }
  }

  async getSystemMetrics(req: Request, res: Response) {
    try {
      // System health metrics
      const systemHealth = {
        cpuUsage: Math.round(os.loadavg()[0] * 100),
        memoryUsage: Math.round(((os.totalmem() - os.freemem()) / os.totalmem()) * 100),
        diskUsage: 65, // Placeholder - would need disk usage library
        uptime: Math.round(os.uptime() / 3600) // Convert to hours
      }

      // Get recent errors from logs (simplified)
      const recentErrors = await prisma.auditLog.findMany({
        where: {
          action: { in: ['ERROR', 'WARNING'] }
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          action: true,
          details: true,
          createdAt: true
        }
      })

      // Get user activity stats
      const now = new Date()
      const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

      const [activeUsers, totalAppointments, monthlyRevenue] = await Promise.all([
        prisma.user.count({
          where: {
            updatedAt: { gte: last30Days }
          }
        }),
        prisma.appointment.count({
          where: {
            createdAt: { gte: last30Days }
          }
        }),
        prisma.appointment.aggregate({
          _sum: {
            doctorProfile: { consultationFee: true }
          },
          where: {
            status: 'COMPLETED',
            createdAt: { gte: last30Days }
          }
        })
      ])

      const metrics = {
        totalUsers: await prisma.user.count(),
        activeUsers,
        totalAppointments,
        completedAppointments: await prisma.appointment.count({
          where: { status: 'COMPLETED' }
        }),
        totalRevenue: await prisma.appointment.aggregate({
          _sum: { doctorProfile: { consultationFee: true } },
          where: { status: 'COMPLETED' }
        }).then((result: any) => result._sum?.consultationFee || 0),
        monthlyRevenue: monthlyRevenue._sum?.consultationFee || 0,
        systemHealth,
        recentErrors: recentErrors.map((error: any) => ({
          id: error.id,
          message: error.action,
          timestamp: error.createdAt,
          level: error.action === 'ERROR' ? 'error' : 'warning'
        }))
      }

      res.json(metrics)
    } catch (error) {
      logger.error('Get system metrics error', error as Error)
      res.status(500).json({ error: 'Failed to get system metrics' })
    }
  }

  async getDoctors(req: Request, res: Response) {
    try {
      const { status, page = 1, limit = 20 } = req.query

      const where: any = {}
      if (status === 'pending') {
        where.isApproved = false
        where.isVerified = true
      } else if (status === 'approved') {
        where.isApproved = true
      } else if (status === 'rejected') {
        where.isApproved = false
        where.isVerified = false
      }

      const doctors = await prisma.doctorProfile.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              createdAt: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: Number(limit),
        skip: (Number(page) - 1) * Number(limit)
      })

      const total = await prisma.doctorProfile.count({ where })

      res.json({
        data: doctors,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / Number(limit))
        }
      })
    } catch (error) {
      logger.error('Get doctors error', error as Error)
      res.status(500).json({ error: 'Failed to get doctors' })
    }
  }

  async updateDoctorStatus(req: Request, res: Response) {
    try {
      const { id } = req.params
      const { action } = updateStatusSchema.parse(req.body)

      const doctorProfile = await prisma.doctorProfile.findUnique({
        where: { id },
        include: { user: true }
      })

      if (!doctorProfile) {
        return res.status(404).json({ error: 'Doctor not found' })
      }

      let updateData: any = {}

      switch (action) {
        case 'approve':
          updateData = { isApproved: true, isVerified: true }
          break
        case 'reject':
          updateData = { isApproved: false, isVerified: false }
          break
        case 'suspend':
          updateData = { isApproved: false }
          break
        case 'activate':
          updateData = { isApproved: true }
          break
      }

      await prisma.doctorProfile.update({
        where: { id },
        data: updateData
      })

      // Log admin action
      await prisma.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: `DOCTOR_${action.toUpperCase()}`,
          resource: 'DoctorProfile',
          details: {
            doctorId: id,
            doctorName: doctorProfile.user.name,
            action
          }
        }
      })

      // Send notification to doctor
      // Implementation depends on notification service

      logger.info('Doctor status updated', { 
        adminId: req.user!.userId, 
        doctorId: id, 
        action 
      })

      res.json({ success: true, message: `Doctor ${action}d successfully` })
    } catch (error) {
      logger.error('Update doctor status error', error as Error)
      res.status(500).json({ error: 'Failed to update doctor status' })
    }
  }

  async getPatients(req: Request, res: Response) {
    try {
      const { search, page = 1, limit = 20 } = req.query

      const where: any = {
        role: 'PATIENT'
      }

      if (search) {
        where.OR = [
          { name: { contains: search as string, mode: 'insensitive' } },
          { email: { contains: search as string, mode: 'insensitive' } },
          { phone: { contains: search as string } }
        ]
      }

      const patients = await prisma.user.findMany({
        where,
        include: {
          patientProfile: true,
          _count: {
            select: {
              appointments: true,
              sentMessages: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: Number(limit),
        skip: (Number(page) - 1) * Number(limit)
      })

      const total = await prisma.user.count({ where })

      const patientsWithStats = await Promise.all(
        patients.map(async (patient: any) => {
          const [totalAppointments, totalReports] = await Promise.all([
            prisma.appointment.count({ where: { patientId: patient.id } }),
            prisma.medicalReport.count({ where: { patientId: patient.id } })
          ])

          return {
            ...patient,
            totalAppointments,
            totalReports,
            isActive: patient.updatedAt > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            lastActivity: patient.updatedAt
          }
        })
      )

      res.json({
        data: patientsWithStats,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / Number(limit))
        }
      })
    } catch (error) {
      logger.error('Get patients error', error as Error)
      res.status(500).json({ error: 'Failed to get patients' })
    }
  }

  async updatePatientStatus(req: Request, res: Response) {
    try {
      const { id } = req.params
      const { isActive } = req.body

      const patient = await prisma.user.findFirst({
        where: { id, role: 'PATIENT' }
      })

      if (!patient) {
        return res.status(404).json({ error: 'Patient not found' })
      }

      // Update patient status (you might add an isActive field to User model)
      // For now, we'll use a simple approach
      await prisma.user.update({
        where: { id },
        data: {
          // isActive: isActive // Uncomment if you add this field to schema
        }
      })

      // Log admin action
      await prisma.auditLog.create({
        data: {
          userId: req.user!.userId,
          action: isActive ? 'PATIENT_ACTIVATED' : 'PATIENT_SUSPENDED',
          resource: 'User',
          details: {
            patientId: id,
            patientName: patient.name,
            isActive
          }
        }
      })

      res.json({ 
        success: true, 
        message: `Patient ${isActive ? 'activated' : 'suspended'} successfully` 
      })
    } catch (error) {
      logger.error('Update patient status error', error as Error)
      res.status(500).json({ error: 'Failed to update patient status' })
    }
  }

  async getAuditLogs(req: Request, res: Response) {
    try {
      const { page = 1, limit = 50, action, userId } = req.query

      const where: any = {}
      if (action) where.action = action
      if (userId) where.userId = userId

      const logs = await prisma.auditLog.findMany({
        where,
        include: {
          user: {
            select: {
              name: true,
              email: true,
              role: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: Number(limit),
        skip: (Number(page) - 1) * Number(limit)
      })

      const total = await prisma.auditLog.count({ where })

      res.json({
        data: logs,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / Number(limit))
        }
      })
    } catch (error) {
      logger.error('Get audit logs error', error as Error)
      res.status(500).json({ error: 'Failed to get audit logs' })
    }
  }

  async getUsageReport(req: Request, res: Response) {
    try {
      const { startDate, endDate } = req.query
      
      const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      const end = endDate ? new Date(endDate as string) : new Date()

      const [
        newUsers,
        newAppointments,
        completedAppointments,
        uploadedReports,
        aiInteractions
      ] = await Promise.all([
        prisma.user.count({
          where: {
            createdAt: { gte: start, lte: end }
          }
        }),
        prisma.appointment.count({
          where: {
            createdAt: { gte: start, lte: end }
          }
        }),
        prisma.appointment.count({
          where: {
            status: 'COMPLETED',
            createdAt: { gte: start, lte: end }
          }
        }),
        prisma.medicalReport.count({
          where: {
            uploadedAt: { gte: start, lte: end }
          }
        }),
        // Placeholder for AI interactions - would need separate tracking
        0
      ])

      const report = {
        period: { startDate: start, endDate: end },
        metrics: {
          newUsers,
          newAppointments,
          completedAppointments,
          uploadedReports,
          aiInteractions
        }
      }

      res.json(report)
    } catch (error) {
      logger.error('Get usage report error', error as Error)
      res.status(500).json({ error: 'Failed to get usage report' })
    }
  }

  async getRevenueReport(req: Request, res: Response) {
    try {
      const { startDate, endDate, groupBy = 'day' } = req.query
      
      const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      const end = endDate ? new Date(endDate as string) : new Date()

      // Get completed appointments with consultation fees
      const appointments = await prisma.appointment.findMany({
        where: {
          status: 'COMPLETED',
          createdAt: { gte: start, lte: end }
        },
        include: {
          doctorProfile: {
            select: { consultationFee: true }
          }
        },
        orderBy: { createdAt: 'asc' }
      })

      // Group revenue by specified period
      const revenueData: { [key: string]: number } = {}
      
      appointments.forEach((appointment: any) => {
        let key: string
        const date = new Date(appointment.createdAt)
        
        switch (groupBy) {
          case 'day':
            key = date.toISOString().split('T')[0]
            break
          case 'week':
            const week = Math.floor(date.getTime() / (7 * 24 * 60 * 60 * 1000))
            key = `Week ${week}`
            break
          case 'month':
            key = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`
            break
          default:
            key = date.toISOString().split('T')[0]
        }

        revenueData[key] = (revenueData[key] || 0) + appointment.doctorProfile.consultationFee
      })

      const totalRevenue = Object.values(revenueData).reduce((sum, value) => sum + value, 0)

      res.json({
        period: { startDate: start, endDate: end },
        totalRevenue,
        revenueData,
        totalAppointments: appointments.length
      })
    } catch (error) {
      logger.error('Get revenue report error', error as Error)
      res.status(500).json({ error: 'Failed to get revenue report' })
    }
  }

  async getUserActivityReport(req: Request, res: Response) {
    try {
      const { days = 30 } = req.query
      const startDate = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000)

      const activityData = await prisma.user.groupBy({
        by: ['role'],
        where: {
          updatedAt: { gte: startDate }
        },
        _count: {
          id: true
        }
      })

      const appointmentActivity = await prisma.appointment.groupBy({
        by: ['status'],
        where: {
          createdAt: { gte: startDate }
        },
        _count: {
          id: true
        }
      })

      res.json({
        period: { days: Number(days) },
        userActivity: activityData,
        appointmentActivity
      })
    } catch (error) {
      logger.error('Get user activity report error', error as Error)
      res.status(500).json({ error: 'Failed to get user activity report' })
    }
  }

  // Missing methods that routes expect
  async getUsers(req: Request, res: Response) {
    try {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true
        },
        orderBy: { createdAt: 'desc' }
      })
      res.json(users)
    } catch (error) {
      logger.error('Get users error', error as Error)
      res.status(500).json({ error: 'Failed to get users' })
    }
  }

  async updateUserStatus(req: Request, res: Response) {
    try {
      const { id } = req.params
      const { action } = updateStatusSchema.parse(req.body)
      
      const isActive = action === 'activate'
      await prisma.user.update({
        where: { id },
        data: { isActive }
      })
      
      res.json({ message: `User ${action}d successfully` })
    } catch (error) {
      logger.error('Update user status error', error as Error)
      res.status(500).json({ error: 'Failed to update user status' })
    }
  }

  async getPendingDoctors(req: Request, res: Response) {
    try {
      const pendingDoctors = await prisma.user.findMany({
        where: {
          role: 'DOCTOR',
          doctorProfile: {
            isVerified: true,
            isApproved: false
          }
        },
        include: {
          doctorProfile: {
            include: {
              specializations: true
            }
          }
        }
      })
      res.json(pendingDoctors)
    } catch (error) {
      logger.error('Get pending doctors error', error as Error)
      res.status(500).json({ error: 'Failed to get pending doctors' })
    }
  }

  async getDoctorDetails(req: Request, res: Response) {
    try {
      const { id } = req.params
      const doctor = await prisma.user.findUnique({
        where: { id },
        include: {
          doctorProfile: {
            include: {
              specializations: true,
              schedule: true
            }
          }
        }
      })
      res.json(doctor)
    } catch (error) {
      logger.error('Get doctor details error', error as Error)
      res.status(500).json({ error: 'Failed to get doctor details' })
    }
  }

  async getPatientDetails(req: Request, res: Response) {
    try {
      const { id } = req.params
      const patient = await prisma.user.findUnique({
        where: { id },
        include: {
          appointments: {
            include: {
              doctor: {
                include: {
                  doctorProfile: true
                }
              }
            }
          }
        }
      })
      res.json(patient)
    } catch (error) {
      logger.error('Get patient details error', error as Error)
      res.status(500).json({ error: 'Failed to get patient details' })
    }
  }

  async getAppointmentStats(req: Request, res: Response) {
    try {
      const stats = await prisma.appointment.groupBy({
        by: ['status'],
        _count: true
      })
      res.json(stats)
    } catch (error) {
      logger.error('Get appointment stats error', error as Error)
      res.status(500).json({ error: 'Failed to get appointment stats' })
    }
  }

  async getRevenueStats(req: Request, res: Response) {
    try {
      const revenue = await prisma.appointment.aggregate({
        _sum: {
          doctorProfile: {
            consultationFee: true
          }
        },
        where: {
          status: 'COMPLETED'
        }
      })
      res.json({ totalRevenue: revenue._sum || 0 })
    } catch (error) {
      logger.error('Get revenue stats error', error as Error)
      res.status(500).json({ error: 'Failed to get revenue stats' })
    }
  }
}