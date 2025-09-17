import { Request, Response } from 'express'
import { AppointmentService } from '../services/appointment.service'
import { z } from 'zod'

const appointmentService = new AppointmentService()

const createAppointmentSchema = z.object({
  doctorProfileId: z.string().cuid(),
  scheduledAt: z.string().transform(str => new Date(str)),
  type: z.enum(['VIDEO', 'CHAT', 'PHONE']),
  notes: z.string().optional()
})

export class AppointmentController {
  async create(req: Request, res: Response) {
    try {
      const data = createAppointmentSchema.parse(req.body)
      
      const appointment = await appointmentService.createAppointment({
        ...data,
        patientId: req.user!.userId
      })
      
      res.status(201).json(appointment)
    } catch (error) {
      res.status(400).json({ error: error.message })
    }
  }

  async updateStatus(req: Request, res: Response) {
    try {
      const { id } = req.params
      const { status } = req.body
      
      if (req.user!.role !== 'DOCTOR') {
        return res.status(403).json({ error: 'Unauthorized' })
      }
      
      const appointment = await appointmentService.updateAppointmentStatus(
        id,
        status,
        req.user!.userId
      )
      
      res.json(appointment)
    } catch (error) {
      res.status(400).json({ error: error.message })
    }
  }

  async getAppointments(req: Request, res: Response) {
    try {
      const appointments = await appointmentService.getAppointments(
        req.user!.userId,
        req.user!.role
      )
      
      res.json(appointments)
    } catch (error) {
      res.status(400).json({ error: error.message })
    }
  }
}