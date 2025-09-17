import { Router } from 'express'
import { AdminController } from '../controllers/admin.controller'
import { authenticateToken, requireRole } from '../middleware/auth.middleware'

const router = Router()
const adminController = new AdminController()

router.use(authenticateToken)
router.use(requireRole(['ADMIN']))

// Dashboard stats
router.get('/stats', adminController.getDashboardStats)
router.get('/metrics', adminController.getSystemMetrics)

// User management
router.get('/users', adminController.getUsers)
router.put('/users/:id/status', adminController.updateUserStatus)

// Doctor management
router.get('/doctors', adminController.getDoctors)
router.get('/doctors/pending', adminController.getPendingDoctors)
router.put('/doctors/:id/status', adminController.updateDoctorStatus)
router.get('/doctors/:id', adminController.getDoctorDetails)

// Patient management
router.get('/patients', adminController.getPatients)
router.put('/patients/:id/status', adminController.updatePatientStatus)
router.get('/patients/:id', adminController.getPatientDetails)

// System management
router.get('/appointments/stats', adminController.getAppointmentStats)
router.get('/revenue/stats', adminController.getRevenueStats)
router.get('/audit-logs', adminController.getAuditLogs)

// Reports and analytics
router.get('/reports/usage', adminController.getUsageReport)
router.get('/reports/revenue', adminController.getRevenueReport)
router.get('/reports/user-activity', adminController.getUserActivityReport)

export default router