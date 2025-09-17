import { Router } from 'express'
import { DoctorController } from '../controllers/doctor.controller'
import { authenticateToken, requireRole } from '../middleware/auth.middleware'

const router = Router()
const doctorController = new DoctorController()

router.use(authenticateToken)
router.use(requireRole(['DOCTOR']))

// Dashboard and stats
router.get('/stats', doctorController.getStats)
router.get('/dashboard', doctorController.getDashboard)

// Schedule management
router.get('/schedule', doctorController.getSchedule)
router.post('/schedule', doctorController.createScheduleSlot)
router.put('/schedule/:id', doctorController.updateScheduleSlot)
router.delete('/schedule/:id', doctorController.deleteScheduleSlot)
router.get('/schedule/week', doctorController.getWeekSchedule)
router.get('/schedule/availability/:date', doctorController.getDateAvailability)

// Appointment management
router.get('/appointments', doctorController.getAppointments)
router.get('/appointments/today', doctorController.getTodayAppointments)
router.get('/appointments/upcoming', doctorController.getUpcomingAppointments)
router.get('/active-appointments', doctorController.getActiveAppointments)
router.put('/appointments/:id/status', doctorController.updateAppointmentStatus)

// Patient management
router.get('/patients', doctorController.getPatients)
router.get('/patients/:id', doctorController.getPatientDetails)
router.get('/patients/:id/history', doctorController.getPatientHistory)

// Consultation management
router.post('/consultations/:appointmentId/start', doctorController.startConsultation)
router.put('/consultations/:appointmentId/end', doctorController.endConsultation)
router.post('/consultations/:appointmentId/prescription', doctorController.addPrescription)

// Earnings and reports
router.get('/earnings', doctorController.getEarnings)
router.get('/reports/monthly', doctorController.getMonthlyReport)
router.get('/feedback', doctorController.getFeedback)

export default router