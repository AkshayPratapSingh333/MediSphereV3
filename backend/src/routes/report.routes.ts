import { Router } from 'express'
import { ReportController } from '../controllers/report.controller'
import { authenticateToken } from '../middleware/auth.middleware'
import { ReportService } from '../services/report.service'

const router = Router()
const reportController = new ReportController()
const reportService = new ReportService()

router.use(authenticateToken)

router.post('/upload', reportService.getUploadMiddleware(), reportController.uploadReport)
router.get('/', reportController.getReports)
router.get('/:id', reportController.getReport)
router.get('/:id/download', reportController.downloadReport)
router.put('/:id/share', reportController.shareReport)
router.delete('/:id', reportController.deleteReport)

export default router