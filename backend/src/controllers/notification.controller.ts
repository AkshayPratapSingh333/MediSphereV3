import { Request, Response } from 'express'
import { prisma } from '../config/database'
import { logger } from '../utils/logger'
import { z } from 'zod'

const fcmTokenSchema = z.object({
  token: z.string().min(1)
})

export class NotificationController {
  async getNotifications(req: Request, res: Response) {
    try {
      const userId = req.user!.userId
      const { page = 1, limit = 20 } = req.query

      const notifications = await prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: Number(limit),
        skip: (Number(page) - 1) * Number(limit)
      })

      const total = await prisma.notification.count({
        where: { userId }
      })

      res.json({
        notifications,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / Number(limit))
        }
      })
    } catch (error) {
      logger.error('Get notifications error', error as Error)
      res.status(500).json({ error: 'Failed to get notifications' })
    }
  }

  async markAsRead(req: Request, res: Response) {
    try {
      const { id } = req.params
      const userId = req.user!.userId

      const notification = await prisma.notification.findFirst({
        where: { id, userId }
      })

      if (!notification) {
        return res.status(404).json({ error: 'Notification not found' })
      }

      await prisma.notification.update({
        where: { id },
        data: { isRead: true }
      })

      res.json({ success: true, message: 'Notification marked as read' })
    } catch (error) {
      logger.error('Mark notification as read error', error as Error)
      res.status(500).json({ error: 'Failed to mark notification as read' })
    }
  }

  async markAllAsRead(req: Request, res: Response) {
    try {
      const userId = req.user!.userId

      await prisma.notification.updateMany({
        where: { 
          userId,
          isRead: false
        },
        data: { isRead: true }
      })

      res.json({ success: true, message: 'All notifications marked as read' })
    } catch (error) {
      logger.error('Mark all notifications as read error', error as Error)
      res.status(500).json({ error: 'Failed to mark all notifications as read' })
    }
  }

  async updateFCMToken(req: Request, res: Response) {
    try {
      const userId = req.user!.userId
      const { token } = fcmTokenSchema.parse(req.body)

      // Store FCM token for the user
      await prisma.user.update({
        where: { id: userId },
        data: { 
          fcmTokens: JSON.stringify([token]) // In production, you might want to store multiple tokens
        }
      })

      res.json({ success: true, message: 'FCM token updated' })
    } catch (error) {
      logger.error('Update FCM token error', error as Error)
      res.status(500).json({ error: 'Failed to update FCM token' })
    }
  }

  async deleteNotification(req: Request, res: Response) {
    try {
      const { id } = req.params
      const userId = req.user!.userId

      const notification = await prisma.notification.findFirst({
        where: { id, userId }
      })

      if (!notification) {
        return res.status(404).json({ error: 'Notification not found' })
      }

      await prisma.notification.delete({
        where: { id }
      })

      res.json({ success: true, message: 'Notification deleted' })
    } catch (error) {
      logger.error('Delete notification error', error as Error)
      res.status(500).json({ error: 'Failed to delete notification' })
    }
  }
}