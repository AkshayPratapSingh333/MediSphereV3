import { Request, Response } from 'express'
import { ReportService } from '../services/report.service'
import { prisma, decrypt } from '../config/database'
import { logger } from '../utils/logger'
import fs from 'fs/promises'

const reportService = new ReportService()

export class ReportController {
  async uploadReport(req: Request, res: Response) {
    try {
      const userId = req.user!.userId
      const { title, description } = req.body
      const file = req.file

      if (!file) {
        return res.status(400).json({ error: 'No file uploaded' })
      }

      if (!title) {
        return res.status(400).json({ error: 'Title is required' })
      }

      const report = await reportService.uploadReport(file, userId, title, description)
      
      logger.info('Report uploaded', { userId, reportId: report.id, fileSize: file.size })
      
      res.status(201).json(report)
    } catch (error) {
      logger.error('Upload report error', error as Error)
      res.status(500).json({ error: 'Failed to upload report' })
    }
  }

  async getReports(req: Request, res: Response) {
    try {
      const userId = req.user!.userId
      const reports = await reportService.getReports(userId)
      
      res.json(reports)
    } catch (error) {
      logger.error('Get reports error', error as Error)
      res.status(500).json({ error: 'Failed to get reports' })
    }
  }

  async getReport(req: Request, res: Response) {
    try {
      const { id } = req.params
      const userId = req.user!.userId

      const report = await prisma.medicalReport.findFirst({
        where: { 
          id,
          patientId: userId
        }
      })

      if (!report) {
        return res.status(404).json({ error: 'Report not found' })
      }

      res.json({
        ...report,
        fileUrl: decrypt(report.fileUrl)
      })
    } catch (error) {
      logger.error('Get report error', error as Error)
      res.status(500).json({ error: 'Failed to get report' })
    }
  }

  async downloadReport(req: Request, res: Response) {
    try {
      const { id } = req.params
      const userId = req.user!.userId

      const report = await prisma.medicalReport.findFirst({
        where: { 
          id,
          patientId: userId
        }
      })

      if (!report) {
        return res.status(404).json({ error: 'Report not found' })
      }

      const filePath = decrypt(report.fileUrl)
      const fileBuffer = await fs.readFile(filePath)

      res.setHeader('Content-Type', report.fileType)
      res.setHeader('Content-Disposition', `attachment; filename="${report.title}"`)
      res.send(fileBuffer)
    } catch (error) {
      logger.error('Download report error', error as Error)
      res.status(500).json({ error: 'Failed to download report' })
    }
  }

  async shareReport(req: Request, res: Response) {
    try {
      const { id } = req.params
      const userId = req.user!.userId
      const { doctorId } = req.body

      const report = await reportService.shareReport(id, userId, doctorId)
      
      res.json(report)
    } catch (error) {
      logger.error('Share report error', error as Error)
      res.status(500).json({ error: 'Failed to share report' })
    }
  }

  async deleteReport(req: Request, res: Response) {
    try {
      const { id } = req.params
      const userId = req.user!.userId

      const report = await prisma.medicalReport.findFirst({
        where: { 
          id,
          patientId: userId
        }
      })

      if (!report) {
        return res.status(404).json({ error: 'Report not found' })
      }

      // Delete file from disk
      try {
        const filePath = decrypt(report.fileUrl)
        await fs.unlink(filePath)
      } catch (fileError) {
        logger.warn('Failed to delete file from disk', fileError)
      }

      // Delete from database
      await prisma.medicalReport.delete({
        where: { id }
      })

      logger.info('Report deleted', { userId, reportId: id })

      res.json({ success: true, message: 'Report deleted successfully' })
    } catch (error) {
      logger.error('Delete report error', error as Error)
      res.status(500).json({ error: 'Failed to delete report' })
    }
  }
}