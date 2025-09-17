import { Router } from 'express'
import { AppointmentController } from '../controllers/appointment.controller'
import { authenticateToken } from '../middleware/auth.middleware'

const router = Router()
const appointmentController = new AppointmentController()

router.use(authenticateToken)

router.post('/', appointmentController.create)
router.put('/:id/status', appointmentController.updateStatus)
router.get('/', appointmentController.getAppointments)

export default router