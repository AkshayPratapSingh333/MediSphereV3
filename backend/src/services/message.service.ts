import { prisma } from '../config/database'
import { encrypt } from '../config/database'

export class MessageService {
  async createMessage(data: {
    content: string
    type: 'TEXT' | 'IMAGE' | 'FILE' | 'VOICE' | 'PRESCRIPTION'
    senderId: string
    receiverId: string
    appointmentId?: string
    attachments?: any[]
  }) {
    // Encrypt sensitive content
    const encryptedContent = encrypt(data.content)

    const message = await prisma.message.create({
      data: {
        ...data,
        content: encryptedContent,
        attachments: data.attachments ? JSON.stringify(data.attachments) : null
      },
      include: {
        sender: {
          select: { id: true, name: true, image: true }
        },
        receiver: {
          select: { id: true, name: true, image: true }
        }
      }
    })

    // Decrypt content for response
    return {
      ...message,
      content: data.content
    }
  }

  async getMessages(appointmentId: string, userId: string) {
    const messages = await prisma.message.findMany({
      where: {
        appointmentId,
        OR: [
          { senderId: userId },
          { receiverId: userId }
        ]
      },
      include: {
        sender: {
          select: { id: true, name: true, image: true }
        },
        receiver: {
          select: { id: true, name: true, image: true }
        }
      },
      orderBy: { createdAt: 'asc' }
    })

    // Decrypt messages
    return messages.map(message => ({
      ...message,
      content: decrypt(message.content)
    }))
  }

  async markAsRead(messageIds: string[], userId: string) {
    return prisma.message.updateMany({
      where: {
        id: { in: messageIds },
        receiverId: userId
      },
      data: { isRead: true }
    })
  }
}