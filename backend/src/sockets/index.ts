import { Server as HTTPServer } from 'http'
import { Server as SocketIOServer, Socket } from 'socket.io'
import { verifyToken } from '../config/auth'
import { MessageService } from '../services/message.service'

interface AuthenticatedSocket extends Socket {
  userId?: string
  userRole?: string
}

export class SocketService {
  private io: SocketIOServer
  private messageService = new MessageService()

  constructor(server: HTTPServer) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: process.env.FRONTEND_URL || "http://localhost:3000",
        methods: ["GET", "POST"]
      }
    })

    this.setupMiddleware()
    this.setupEventHandlers()
  }

  private setupMiddleware() {
    this.io.use((socket: AuthenticatedSocket, next) => {
      const token = socket.handshake.auth.token
      
      try {
        const user = verifyToken(token)
        socket.userId = user.userId
        socket.userRole = user.role
        next()
      } catch (error) {
        next(new Error('Authentication error'))
      }
    })
  }

  private setupEventHandlers() {
    this.io.on('connection', (socket: AuthenticatedSocket) => {
      console.log(`User ${socket.userId} connected`)

      // Join user-specific room
      socket.join(`user:${socket.userId}`)

      // Handle joining appointment rooms
      socket.on('join-appointment', (appointmentId: string) => {
        socket.join(`appointment:${appointmentId}`)
      })

      // Handle sending messages
      socket.on('send-message', async (data: {
        content: string
        type: 'TEXT' | 'IMAGE' | 'FILE' | 'VOICE'
        receiverId: string
        appointmentId?: string
        attachments?: any[]
      }) => {
        try {
          const message = await this.messageService.createMessage({
            ...data,
            senderId: socket.userId!
          })

          // Send to receiver
          this.io.to(`user:${data.receiverId}`).emit('new-message', message)
          
          // Send to appointment room if applicable
          if (data.appointmentId) {
            this.io.to(`appointment:${data.appointmentId}`).emit('new-message', message)
          }
        } catch (error) {
          socket.emit('error', { message: 'Failed to send message' })
        }
      })

      // Handle WebRTC signaling
      socket.on('webrtc-offer', (data: { appointmentId: string, offer: any }) => {
        socket.to(`appointment:${data.appointmentId}`).emit('webrtc-offer', {
          from: socket.userId,
          offer: data.offer
        })
      })

      socket.on('webrtc-answer', (data: { appointmentId: string, answer: any }) => {
        socket.to(`appointment:${data.appointmentId}`).emit('webrtc-answer', {
          from: socket.userId,
          answer: data.answer
        })
      })

      socket.on('webrtc-ice-candidate', (data: { appointmentId: string, candidate: any }) => {
        socket.to(`appointment:${data.appointmentId}`).emit('webrtc-ice-candidate', {
          from: socket.userId,
          candidate: data.candidate
        })
      })

      socket.on('disconnect', () => {
        console.log(`User ${socket.userId} disconnected`)
      })
    })
  }

  public sendNotification(userId: string, notification: any) {
    this.io.to(`user:${userId}`).emit('notification', notification)
  }
}