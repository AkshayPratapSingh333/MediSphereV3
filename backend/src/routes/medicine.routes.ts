import { Router } from 'express'
import { MedicineController } from '../controllers/medicine.controller'
import { authenticateToken } from '../middleware/auth.middleware'

const router = Router()
const medicineController = new MedicineController()

router.use(authenticateToken)

router.post('/alarms', medicineController.createAlarm)
router.get('/alarms', medicineController.getAlarms)
router.put('/alarms/:id', medicineController.updateAlarm)
router.delete('/alarms/:id', medicineController.deleteAlarm)
router.post('/alarms/:id/take', medicineController.markAsTaken)

export default router