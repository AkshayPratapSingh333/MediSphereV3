import { Router } from 'express'
import { NotificationController } from '../controllers/notification.controller'
import { authenticateToken } from '../middleware/auth.middleware'

const router = Router()
const notificationController = new NotificationController()

router.use(authenticateToken)

router.get('/', notificationController.getNotifications)
router.put('/:id/read', notificationController.markAsRead)
router.put('/read-all', notificationController.markAllAsRead)
router.post('/fcm-token', notificationController.updateFCMToken)
router.delete('/:id', notificationController.deleteNotification)

export default router