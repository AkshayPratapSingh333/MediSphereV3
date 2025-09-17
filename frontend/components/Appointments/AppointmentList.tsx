'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useTranslation } from 'next-i18next'
import { Calendar, Clock, Video, MessageCircle, User } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface Appointment {
  id: string
  scheduledAt: string
  duration: number
  status: 'PENDING' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
  type: 'VIDEO' | 'CHAT' | 'PHONE'
  notes?: string
  doctor: {
    name: string
    image?: string
  }
  patient: {
    name: string
    image?: string
  }
  doctorProfile: {
    specialization: string
  }
}

export default function AppointmentList() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming')
  const { data: session } = useSession()
  const { t } = useTranslation('common')

  useEffect(() => {
    fetchAppointments()
  }, [])

  const fetchAppointments = async () => {
    try {
      const response = await fetch('/api/appointments', {
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setAppointments(data)
      }
    } catch (error) {
      console.error('Error fetching appointments:', error)
    } finally {
      setLoading(false)
    }
  }

  const updateAppointmentStatus = async (appointmentId: string, status: string) => {
    try {
      const response = await fetch(`/api/appointments/${appointmentId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.accessToken}`
        },
        body: JSON.stringify({ status })
      })

      if (response.ok) {
        fetchAppointments() // Refresh list
      }
    } catch (error) {
      console.error('Error updating appointment:', error)
    }
  }

  const now = new Date()
  const upcomingAppointments = appointments.filter(apt => 
    new Date(apt.scheduledAt) >= now && apt.status !== 'COMPLETED' && apt.status !== 'CANCELLED'
  )
  const pastAppointments = appointments.filter(apt => 
    new Date(apt.scheduledAt) < now || apt.status === 'COMPLETED' || apt.status === 'CANCELLED'
  )

  const currentAppointments = activeTab === 'upcoming' ? upcomingAppointments : pastAppointments

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'CONFIRMED': return 'bg-green-100 text-green-800'
      case 'PENDING': return 'bg-yellow-100 text-yellow-800'
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-800'
      case 'COMPLETED': return 'bg-gray-100 text-gray-800'
      case 'CANCELLED': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return <div className="flex justify-center p-8">Loading...</div>
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">
          {t('appointments.title')}
        </h2>
        <Button onClick={() => {/* Open booking modal */}}>
          {t('appointments.book')}
        </Button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('upcoming')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'upcoming'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t('appointments.upcoming')} ({upcomingAppointments.length})
          </button>
          <button
            onClick={() => setActiveTab('past')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'past'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t('appointments.past')} ({pastAppointments.length})
          </button>
        </nav>
      </div>

      {/* Appointments List */}
      <div className="space-y-4">
        {currentAppointments.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {activeTab === 'upcoming' 
              ? t('appointments.noUpcoming')
              : t('appointments.noPast')
            }
          </div>
        ) : (
          currentAppointments.map((appointment) => (
            <div key={appointment.id} className="bg-white border rounded-lg p-4 shadow-sm">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <div className="flex-shrink-0">
                      {appointment.doctor.image ? (
                        <img 
                          src={appointment.doctor.image} 
                          alt={appointment.doctor.name}
                          className="w-10 h-10 rounded-full"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                          <User className="w-5 h-5 text-gray-600" />
                        </div>
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {session?.user.role === 'PATIENT' ? appointment.doctor.name : appointment.patient.name}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {appointment.doctorProfile.specialization}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-4 text-sm text-gray-600 mb-3">
                    <div className="flex items-center">
                      <Calendar className="w-4 h-4 mr-1" />
                      {new Date(appointment.scheduledAt).toLocaleDateString()}
                    </div>
                    <div className="flex items-center">
                      <Clock className="w-4 h-4 mr-1" />
                      {new Date(appointment.scheduledAt).toLocaleTimeString([], { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </div>
                    <div className="flex items-center">
                      {appointment.type === 'VIDEO' && <Video className="w-4 h-4 mr-1" />}
                      {appointment.type === 'CHAT' && <MessageCircle className="w-4 h-4 mr-1" />}
                      {appointment.type}
                    </div>
                  </div>

                  {appointment.notes && (
                    <p className="text-sm text-gray-700 mb-3">{appointment.notes}</p>
                  )}
                </div>

                <div className="flex flex-col items-end space-y-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                    {t(`appointments.status.${appointment.status.toLowerCase()}`)}
                  </span>

                  {/* Action buttons based on status and role */}
                  {appointment.status === 'CONFIRMED' && new Date(appointment.scheduledAt) <= new Date(Date.now() + 15 * 60 * 1000) && (
                    <Button size="sm" onClick={() => {/* Join call */}}>
                      {appointment.type === 'VIDEO' ? 'Join Video Call' : 'Join Chat'}
                    </Button>
                  )}

                  {session?.user.role === 'DOCTOR' && appointment.status === 'PENDING' && (
                    <div className="flex space-x-2">
                      <Button 
                        size="sm" 
                        onClick={() => updateAppointmentStatus(appointment.id, 'CONFIRMED')}
                      >
                        Accept
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => updateAppointmentStatus(appointment.id, 'CANCELLED')}
                      >
                        Decline
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}