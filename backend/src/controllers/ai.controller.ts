import { Request, Response } from 'express'
import { AIService } from '../services/ai.service'
import { z } from 'zod'
import { logger } from '../utils/logger'

const aiService = new AIService()

const chatSchema = z.object({
  message: z.string().min(1),
  type: z.enum(['text', 'voice', 'file']).optional().default('text'),
  language: z.string().optional().default('en')
})

export class AIController {
  async chat(req: Request, res: Response) {
    try {
      const { message, type, language } = chatSchema.parse(req.body)
      const userId = req.user!.userId
      const file = req.file

      let response: string

      if (type === 'voice' && file) {
        const result = await aiService.speechToSpeech(file.buffer, userId, language)
        response = result.response
      } else if (type === 'file' && file) {
        const analysis = await aiService.analyzeReport({
          imageBuffer: file.buffer,
          userId,
          language
        })
        response = analysis
      } else {
        response = await aiService.chatWithAI(message, userId, language)
      }

      logger.info('AI chat request processed', { userId, type, language })

      res.json({
        success: true,
        response,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      logger.error('AI chat error', error as Error)
      res.status(400).json({ error: (error as Error).message })
    }
  }

  async analyzeReport(req: Request, res: Response) {
    try {
      const userId = req.user!.userId
      const language = req.body.language || 'en'
      const file = req.file

      if (!file) {
        return res.status(400).json({ error: 'No file uploaded' })
      }

      const analysis = await aiService.analyzeReport({
        imageBuffer: file.buffer,
        userId,
        language
      })

      logger.info('Report analysis completed', { userId, fileSize: file.size })

      res.json({
        success: true,
        analysis,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      logger.error('Report analysis error', error as Error)
      res.status(500).json({ error: 'Failed to analyze report' })
    }
  }

  async speechToSpeech(req: Request, res: Response) {
    try {
      const userId = req.user!.userId
      const language = req.body.language || 'en'
      const audioFile = req.file

      if (!audioFile) {
        return res.status(400).json({ error: 'No audio file uploaded' })
      }

      const result = await aiService.speechToSpeech(audioFile.buffer, userId, language)

      res.json({
        success: true,
        ...result,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      logger.error('Speech-to-speech error', error as Error)
      res.status(500).json({ error: 'Failed to process speech' })
    }
  }
}