import { Router } from 'express'
import { UserController } from '../controllers/user.controller'
import { authenticateToken } from '../middleware/auth.middleware'

const router = Router()
const userController = new UserController()

router.use(authenticateToken)

router.get('/profile', userController.getProfile)
router.put('/profile', userController.updateProfile)
router.post('/upload-avatar', userController.uploadAvatar)
router.put('/change-language', userController.changeLanguage)
router.get('/stats', userController.getUserStats)

export default router