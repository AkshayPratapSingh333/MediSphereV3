import { prisma, encrypt, decrypt } from '../config/database'
import multer from 'multer'
import path from 'path'
import fs from 'fs/promises'
import pdfParse from 'pdf-parse'
import sharp from 'sharp'

export class ReportService {
  private upload = multer({
    storage: multer.diskStorage({
      destination: 'uploads/reports/',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname))
      }
    }),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
    fileFilter: (req, file, cb) => {
      const allowedTypes = /jpeg|jpg|png|pdf|doc|docx/
      const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase())
      const mimetype = allowedTypes.test(file.mimetype)
      
      if (mimetype && extname) {
        return cb(null, true)
      }
      cb(new Error('Invalid file type'))
    }
  })

  async uploadReport(file: Express.Multer.File, patientId: string, title: string, description?: string) {
    // Encrypt file path
    const encryptedPath = encrypt(file.path)
    
    const report = await prisma.medicalReport.create({
      data: {
        patientId,
        title,
        description,
        fileUrl: encryptedPath,
        fileType: file.mimetype,
        fileSize: file.size
      }
    })

    return report
  }

  async getReports(patientId: string) {
    const reports = await prisma.medicalReport.findMany({
      where: { patientId },
      orderBy: { uploadedAt: 'desc' }
    })

    return reports.map(report => ({
      ...report,
      fileUrl: decrypt(report.fileUrl)
    }))
  }

  async extractTextFromFile(filePath: string, fileType: string): Promise<string> {
    try {
      if (fileType === 'application/pdf') {
        const buffer = await fs.readFile(filePath)
        const data = await pdfParse(buffer)
        return data.text
      }
      
      if (fileType.startsWith('image/')) {
        // For images, you'd typically use OCR service like Google Vision API
        // This is a placeholder for OCR implementation
        return 'OCR text extraction would go here'
      }
      
      return ''
    } catch (error) {
      console.error('Error extracting text:', error)
      return ''
    }
  }

  async processImage(filePath: string): Promise<Buffer> {
    return sharp(filePath)
      .resize(800, 600, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toBuffer()
  }

  async shareReport(reportId: string, patientId: string, doctorId: string) {
    const report = await prisma.medicalReport.findFirst({
      where: { id: reportId, patientId }
    })

    if (!report) {
      throw new Error('Report not found')
    }

    await prisma.medicalReport.update({
      where: { id: reportId },
      data: { isShared: true }
    })

    return report
  }

  getUploadMiddleware() {
    return this.upload.single('report')
  }
}