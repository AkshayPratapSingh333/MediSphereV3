import twilio from 'twilio'
import sgMail from '@sendgrid/mail'
import admin from 'firebase-admin'
import { prisma } from '../config/database'

const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
sgMail.setApiKey(process.env.SENDGRID_API_KEY!)

export class NotificationService {
  async sendSMS(to: string, body: string): Promise<void> {
    try {
      await twilioClient.messages.create({
        body,
        from: process.env.TWILIO_PHONE_NUMBER,
        to
      })
    } catch (error) {
      console.error('SMS send error:', error)
    }
  }

  async sendWhatsApp(to: string, body: string): Promise<void> {
    try {
      await twilioClient.messages.create({
        body,
        from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`,
        to: `whatsapp:${to}`
      })
    } catch (error) {
      console.error('WhatsApp send error:', error)
    }
  }

  async sendEmail(to: string, subject: string, html: string): Promise<void> {
    try {
      const msg = {
        to,
        from: process.env.FROM_EMAIL!,
        subject,
        html
      }
      await sgMail.send(msg)
    } catch (error) {
      console.error('Email send error:', error)
    }
  }

  async sendPushNotification(userId: string, title: string, body: string): Promise<void> {
    try {
      // Get user's FCM tokens from database
      const user = await prisma.user.findUnique({
        where: { id: userId }
      })

      if (user && user.fcmTokens) {
        const tokens = JSON.parse(user.fcmTokens as string)
        
        await admin.messaging().sendMulticast({
          tokens,
          notification: {
            title,
            body
          }
        })
      }
    } catch (error) {
      console.error('Push notification error:', error)
    }
  }

  async sendAppointmentNotification(userId: string, message: string, type: string): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) return

    // Send multiple notification types
    const promises = []

    if (user.phone) {
      promises.push(this.sendSMS(user.phone, message))
      promises.push(this.sendWhatsApp(user.phone, message))
    }

    if (user.email) {
      promises.push(this.sendEmail(
        user.email,
        'Appointment Update',
        `<p>${message}</p>`
      ))
    }

    promises.push(this.sendPushNotification(userId, 'Appointment Update', message))

    await Promise.allSettled(promises)
  }
}