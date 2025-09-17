import { Router } from 'express'
import { SearchController } from '../controllers/search.controller'
import { authenticateToken } from '../middleware/auth.middleware'

const router = Router()
const searchController = new SearchController()

router.use(authenticateToken)

router.get('/', searchController.globalSearch)
router.get('/doctors', searchController.searchDoctors)
router.get('/appointments', searchController.searchAppointments)
router.get('/reports', searchController.searchReports)

export default router