// User Types
export interface User {
  id: string
  email: string
  phone?: string
  name?: string
  image?: string
  role: 'ADMIN' | 'DOCTOR' | 'PATIENT'
  language: string
  emailVerified?: Date
  phoneVerified?: Date
  createdAt: Date
  updatedAt: Date
}

// Profile Types
export interface DoctorProfile {
  id: string
  userId: string
  specialization: string
  experience: number
  qualifications: string
  licenseNumber: string
  isVerified: boolean
  isApproved: boolean
  consultationFee: number
  bio?: string
  availability: any
  rating: number
  totalRatings: number
  createdAt: Date
  updatedAt: Date
}

export interface PatientProfile {
  id: string
  userId: string
  dateOfBirth?: Date
  gender?: string
  bloodGroup?: string
  height?: number
  weight?: number
  medicalHistory?: string
  allergies?: string
  emergencyContact?: string
  createdAt: Date
  updatedAt: Date
}

// Appointment Types
export interface Appointment {
  id: string
  patientId: string
  doctorId: string
  doctorProfileId: string
  scheduledAt: Date
  duration: number
  status: 'PENDING' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED'
  type: 'VIDEO' | 'CHAT' | 'PHONE'
  notes?: string
  prescription?: string
  createdAt: Date
  updatedAt: Date
  patient: User
  doctor: User
  doctorProfile: DoctorProfile
}

// Message Types
export interface Message {
  id: string
  content: string
  type: 'TEXT' | 'IMAGE' | 'FILE' | 'VOICE' | 'PRESCRIPTION'
  senderId: string
  receiverId: string
  appointmentId?: string
  attachments?: any[]
  isRead: boolean
  createdAt: Date
  sender: User
  receiver: User
}

// Medical Report Types
export interface MedicalReport {
  id: string
  patientId: string
  title: string
  description?: string
  fileUrl: string
  fileType: string
  fileSize: number
  uploadedAt: Date
  isShared: boolean
}

// Medicine Alarm Types
export interface MedicineAlarm {
  id: string
  patientId: string
  medicineName: string
  dosage: string
  frequency: string
  times: string[]
  startDate: Date
  endDate?: Date
  isActive: boolean
  createdAt: Date
}

// Feedback Types
export interface Feedback {
  id: string
  appointmentId: string
  doctorId: string
  patientId: string
  rating: number
  comment?: string
  createdAt: Date
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// Form Types
export interface LoginForm {
  identifier: string
  type: 'phone' | 'email'
  otp?: string
}

export interface SignupForm {
  name: string
  email: string
  phone: string
  role: 'DOCTOR' | 'PATIENT'
  specialization?: string
  licenseNumber?: string
}

export interface BookAppointmentForm {
  doctorProfileId: string
  scheduledAt: Date
  type: 'VIDEO' | 'CHAT' | 'PHONE'
  notes?: string
}

// Socket Types
export interface SocketEvents {
  'join-appointment': (appointmentId: string) => void
  'leave-appointment': (appointmentId: string) => void
  'send-message': (data: {
    content: string
    type: 'TEXT' | 'IMAGE' | 'FILE' | 'VOICE'
    receiverId: string
    appointmentId?: string
    attachments?: any[]
  }) => void
  'new-message': (message: Message) => void
  'webrtc-offer': (data: { appointmentId: string, offer: any }) => void
  'webrtc-answer': (data: { appointmentId: string, answer: any }) => void
  'webrtc-ice-candidate': (data: { appointmentId: string, candidate: any }) => void
  'notification': (data: {
    title: string
    message: string
    type: 'success' | 'error' | 'info' | 'warning'
  }) => void
}