import { Router } from 'express'
import multer from 'multer'
import { AIController } from '../controllers/ai.controller'
import { authenticateToken } from '../middleware/auth.middleware'

const router = Router()
const aiController = new AIController()

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf|doc|docx/
    const extname = allowedTypes.test(file.originalname.toLowerCase())
    const mimetype = allowedTypes.test(file.mimetype)
    
    if (mimetype && extname) {
      return cb(null, true)
    }
    cb(new Error('Invalid file type'))
  }
})

router.use(authenticateToken)

router.post('/chat', upload.single('file'), aiController.chat)
router.post('/analyze-report', upload.single('file'), aiController.analyzeReport)
router.post('/speech-to-speech', upload.single('audio'), aiController.speechToSpeech)

export default router