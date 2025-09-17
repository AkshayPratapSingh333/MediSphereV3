import { prisma } from '../config/database'
import { NotificationService } from './notification.service'

export class AppointmentService {
  private notificationService = new NotificationService()

  async createAppointment(data: {
    patientId: string
    doctorProfileId: string
    scheduledAt: Date
    type: 'VIDEO' | 'CHAT' | 'PHONE'
    notes?: string
  }) {
    const doctorProfile = await prisma.doctorProfile.findUnique({
      where: { id: data.doctorProfileId },
      include: { user: true }
    })

    if (!doctorProfile) {
      throw new Error('Doctor not found')
    }

    const appointment = await prisma.appointment.create({
      data: {
        ...data,
        doctorId: doctorProfile.userId,
        status: 'PENDING'
      },
      include: {
        patient: true,
        doctor: true,
        doctorProfile: true
      }
    })

    // Send notifications
    await this.notificationService.sendAppointmentNotification(
      appointment.doctorId,
      `New appointment request from ${appointment.patient.name}`,
      'NEW_APPOINTMENT'
    )

    return appointment
  }

  async updateAppointmentStatus(
    appointmentId: string,
    status: 'CONFIRMED' | 'CANCELLED' | 'RESCHEDULED',
    doctorId: string
  ) {
    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { patient: true, doctor: true }
    })

    if (!appointment || appointment.doctorId !== doctorId) {
      throw new Error('Appointment not found or unauthorized')
    }

    const updatedAppointment = await prisma.appointment.update({
      where: { id: appointmentId },
      data: { status },
      include: { patient: true, doctor: true }
    })

    // Notify patient
    await this.notificationService.sendAppointmentNotification(
      appointment.patientId,
      `Your appointment has been ${status.toLowerCase()}`,
      'APPOINTMENT_UPDATE'
    )

    return updatedAppointment
  }

  async getAppointments(userId: string, role: string) {
    const where = role === 'DOCTOR' 
      ? { doctorId: userId }
      : { patientId: userId }

    return prisma.appointment.findMany({
      where,
      include: {
        patient: true,
        doctor: true,
        doctorProfile: true
      },
      orderBy: { scheduledAt: 'asc' }
    })
  }
}