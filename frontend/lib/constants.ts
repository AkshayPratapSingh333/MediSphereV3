export const API_ENDPOINTS = {
  // Auth
  SEND_OTP: '/api/auth/send-otp',
  VERIFY_OTP: '/api/auth/verify-otp',
  SIGNUP: '/api/auth/signup',
  SIGNIN: '/api/auth/signin',

  // Users
  PROFILE: '/api/user/profile',
  UPDATE_PROFILE: '/api/user/profile',

  // Appointments
  APPOINTMENTS: '/api/appointments',
  BOOK_APPOINTMENT: '/api/appointments',
  UPDATE_APPOINTMENT: '/api/appointments',

  // Doctors
  DOCTORS: '/api/doctors',
  DOCTOR_SCHEDULE: '/api/doctor/schedule',
  DOCTOR_STATS: '/api/doctor/stats',

  // Reports
  REPORTS: '/api/reports',
  UPLOAD_REPORT: '/api/reports/upload',
  DOWNLOAD_REPORT: '/api/reports',

  // AI
  AI_CHAT: '/api/ai/chat',
  AI_ANALYZE: '/api/ai/analyze',

  // Admin
  ADMIN_STATS: '/api/admin/stats',
  ADMIN_DOCTORS: '/api/admin/doctors',
  ADMIN_PATIENTS: '/api/admin/patients',

  // Notifications
  FCM_TOKEN: '/api/notifications/fcm-token',
} as const

export const APPOINTMENT_STATUSES = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  RESCHEDULED: 'RESCHEDULED'
} as const

export const APPOINTMENT_TYPES = {
  VIDEO: 'VIDEO',
  CHAT: 'CHAT',
  PHONE: 'PHONE'
} as const

export const USER_ROLES = {
  ADMIN: 'ADMIN',
  DOCTOR: 'DOCTOR',
  PATIENT: 'PATIENT'
} as const

export const FILE_TYPES = {
  PDF: 'application/pdf',
  JPEG: 'image/jpeg',
  PNG: 'image/png',
  DOC: 'application/msword',
  DOCX: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
} as const

export const SUPPORTED_LANGUAGES = {
  en: 'English',
  hi: 'हिन्दी',
  kn: 'ಕನ್ನಡ',
  ta: 'தமிழ்',
  gu: 'ગુજરાતી',
  mr: 'मराठी'
} as const

export const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'
] as const

export const DAYS_OF_WEEK = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 
  'Friday', 'Saturday', 'Sunday'
] as const

export const SPECIALIZATIONS = [
  'General Medicine',
  'Cardiology',
  'Dermatology',
  'Orthopedics',
  'Pediatrics',
  'Gynecology',
  'Neurology',
  'Psychiatry',
  'ENT',
  'Ophthalmology',
  'Urology',
  'Gastroenterology',
  'Endocrinology',
  'Pulmonology',
  'Oncology'
] as const