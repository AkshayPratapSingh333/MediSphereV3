'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Calendar, Clock, Plus, Edit, Trash2, ChevronLeft, ChevronRight, User, Phone, Video, MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { toast } from 'react-hot-toast'

interface TimeSlot {
  id?: string
  startTime: string
  endTime: string
  isAvailable: boolean
  maxAppointments?: number
}

interface Appointment {
  id: string
  scheduledAt: string
  type: 'VIDEO' | 'CHAT' | 'PHONE'
  status: string
  patient: {
    id: string
    name: string
    image?: string
    phone: string
  }
  notes?: string
}

interface DaySchedule {
  day: string
  date: string
  slots: TimeSlot[]
  appointments: Appointment[]
}

export default function ScheduleCalendar() {
  const [currentWeek, setCurrentWeek] = useState(new Date())
  const [weekSchedule, setWeekSchedule] = useState<DaySchedule[]>([])
  const [showSlotModal, setShowSlotModal] = useState(false)
  const [showAppointmentModal, setShowAppointmentModal] = useState(false)
  const [selectedDay, setSelectedDay] = useState<string>('')
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [editingSlot, setEditingSlot] = useState<TimeSlot | null>(null)
  const [loading, setLoading] = useState(false)
  const { data: session } = useSession()

  const [slotForm, setSlotForm] = useState({
    startTime: '09:00',
    endTime: '10:00',
    isAvailable: true,
    maxAppointments: 1
  })

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

  useEffect(() => {
    generateWeekDates()
    fetchWeekSchedule()
  }, [currentWeek])

  const generateWeekDates = () => {
    const week: DaySchedule[] = []
    const startOfWeek = new Date(currentWeek)
    startOfWeek.setDate(currentWeek.getDate() - currentWeek.getDay() + 1)

    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek)
      date.setDate(startOfWeek.getDate() + i)
      
      week.push({
        day: daysOfWeek[i],
        date: date.toISOString().split('T')[0],
        slots: [],
        appointments: []
      })
    }

    setWeekSchedule(week)
  }

  const fetchWeekSchedule = async () => {
    try {
      const startOfWeek = new Date(currentWeek)
      startOfWeek.setDate(currentWeek.getDate() - currentWeek.getDay() + 1)

      const response = await fetch(`/api/doctor/schedule/week?date=${startOfWeek.toISOString()}`, {
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })
      
      if (response.ok) {
        const scheduleData = await response.json()
        
        setWeekSchedule(prev => prev.map(day => ({
          ...day,
          slots: scheduleData[day.day]?.slots || [],
          appointments: scheduleData[day.day]?.appointments || []
        })))
      }
    } catch (error) {
      console.error('Error fetching schedule:', error)
    }
  }

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newWeek = new Date(currentWeek)
    newWeek.setDate(currentWeek.getDate() + (direction === 'next' ? 7 : -7))
    setCurrentWeek(newWeek)
  }

  const openSlotModal = (day: string, slot?: TimeSlot) => {
    setSelectedDay(day)
    setEditingSlot(slot || null)
    
    if (slot) {
      setSlotForm({
        startTime: slot.startTime,
        endTime: slot.endTime,
        isAvailable: slot.isAvailable,
        maxAppointments: slot.maxAppointments || 1
      })
    } else {
      setSlotForm({
        startTime: '09:00',
        endTime: '10:00',
        isAvailable: true,
        maxAppointments: 1
      })
    }
    
    setShowSlotModal(true)
  }

  const saveSlot = async () => {
    if (!selectedDay) return

    setLoading(true)
    try {
      const url = editingSlot 
        ? `/api/doctor/schedule/${editingSlot.id}`
        : '/api/doctor/schedule'
      
      const method = editingSlot ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.accessToken}`
        },
        body: JSON.stringify({
          ...slotForm,
          day: selectedDay
        })
      })

      if (response.ok) {
        toast.success(editingSlot ? 'Time slot updated!' : 'Time slot added!')
        fetchWeekSchedule()
        setShowSlotModal(false)
      } else {
        const error = await response.json()
        toast.error(error.message || 'Failed to save time slot')
      }
    } catch (error) {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const deleteSlot = async (slotId: string) => {
    if (!confirm('Are you sure you want to delete this time slot?')) return

    try {
      const response = await fetch(`/api/doctor/schedule/${slotId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })

      if (response.ok) {
        toast.success('Time slot deleted!')
        fetchWeekSchedule()
      } else {
        const error = await response.json()
        toast.error(error.message || 'Failed to delete time slot')
      }
    } catch (error) {
      toast.error('Something went wrong')
    }
  }

  const openAppointmentModal = (appointment: Appointment) => {
    setSelectedAppointment(appointment)
    setShowAppointmentModal(true)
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
        toast.success('Appointment status updated!')
        fetchWeekSchedule()
        setShowAppointmentModal(false)
      } else {
        toast.error('Failed to update appointment')
      }
    } catch (error) {
      toast.error('Something went wrong')
    }
  }

  const formatWeekRange = () => {
    const startOfWeek = new Date(currentWeek)
    startOfWeek.setDate(currentWeek.getDate() - currentWeek.getDay() + 1)
    const endOfWeek = new Date(startOfWeek)
    endOfWeek.setDate(startOfWeek.getDate() + 6)

    return `${startOfWeek.toLocaleDateString()} - ${endOfWeek.toLocaleDateString()}`
  }

  const getAppointmentTypeIcon = (type: string) => {
    switch (type) {
      case 'VIDEO': return <Video className="w-3 h-3" />
      case 'PHONE': return <Phone className="w-3 h-3" />
      case 'CHAT': return <MessageCircle className="w-3 h-3" />
      default: return <Calendar className="w-3 h-3" />
    }
  }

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

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Schedule Calendar</h2>
          <p className="text-gray-600">{formatWeekRange()}</p>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Button variant="outline" onClick={() => navigateWeek('prev')}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button variant="outline" onClick={() => navigateWeek('next')}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          
          <Button onClick={() => setCurrentWeek(new Date())}>
            Today
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg border overflow-hidden">
        <div className="grid grid-cols-7 gap-px bg-gray-200">
          {weekSchedule.map((daySchedule) => (
            <div key={daySchedule.day} className="bg-white">
              <div className="p-4 border-b bg-gray-50">
                <div className="text-center">
                  <h3 className="font-semibold text-gray-900">{daySchedule.day}</h3>
                  <p className="text-sm text-gray-600">
                    {new Date(daySchedule.date).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </p>
                </div>
              </div>

              <div className="p-4 min-h-96">
                <div className="space-y-2">
                  {daySchedule.slots.map((slot) => (
                    <div key={slot.id} className={`p-2 rounded border text-sm ${
                      slot.isAvailable 
                        ? 'bg-green-50 border-green-200 text-green-800'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}>
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="font-medium">
                            {slot.startTime} - {slot.endTime}
                          </div>
                          <div className="text-xs">
                            {slot.isAvailable ? 'Available' : 'Unavailable'}
                          </div>
                        </div>
                        
                        <div className="flex space-x-1">
                          <button
                            onClick={() => openSlotModal(daySchedule.day, slot)}
                            className="p-1 hover:bg-white rounded"
                          >
                            <Edit className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => slot.id && deleteSlot(slot.id)}
                            className="p-1 hover:bg-white rounded"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {daySchedule.appointments.map((appointment) => (
                    <div 
                      key={appointment.id} 
                      className="p-2 rounded border bg-blue-50 border-blue-200 cursor-pointer hover:bg-blue-100"
                      onClick={() => openAppointmentModal(appointment)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-blue-900">
                            {new Date(appointment.scheduledAt).toLocaleTimeString('en-US', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>
                          <div className="text-xs text-blue-700">
                            {appointment.patient.name}
                          </div>
                        </div>
                        <div className="flex items-center space-x-1">
                          {getAppointmentTypeIcon(appointment.type)}
                          <Badge variant="info" className="text-xs">
                            {appointment.status}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  <button
                    onClick={() => openSlotModal(daySchedule.day)}
                    className="w-full p-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-blue-300 hover:text-blue-600 transition-colors"
                  >
                    <Plus className="w-4 h-4 mx-auto mb-1" />
                    <div className="text-sm">Add Time Slot</div>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Modal
        isOpen={showSlotModal}
        onClose={() => setShowSlotModal(false)}
        title={editingSlot ? 'Edit Time Slot' : 'Add Time Slot'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Day: {selectedDay}
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Start Time
              </label>
              <Input
                type="time"
                value={slotForm.startTime}
                onChange={(e) => setSlotForm({...slotForm, startTime: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                End Time
              </label>
              <Input
                type="time"
                value={slotForm.endTime}
                onChange={(e) => setSlotForm({...slotForm, endTime: e.target.value})}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Max Appointments
            </label>
            <Input
              type="number"
              min="1"
              max="10"
              value={slotForm.maxAppointments}
              onChange={(e) => setSlotForm({...slotForm, maxAppointments: parseInt(e.target.value)})}
            />
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="isAvailable"
              checked={slotForm.isAvailable}
              onChange={(e) => setSlotForm({...slotForm, isAvailable: e.target.checked})}
              className="mr-2"
            />
            <label htmlFor="isAvailable" className="text-sm font-medium text-gray-700">
              Available for appointments
            </label>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button variant="outline" onClick={() => setShowSlotModal(false)}>
              Cancel
            </Button>
            <Button onClick={saveSlot} loading={loading}>
              {editingSlot ? 'Update' : 'Add'} Time Slot
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showAppointmentModal}
        onClose={() => setShowAppointmentModal(false)}
        title="Appointment Details"
        size="lg"
      >
        {selectedAppointment && (
          <div className="space-y-4">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                {selectedAppointment.patient.image ? (
                  <img 
                    src={selectedAppointment.patient.image} 
                    alt={selectedAppointment.patient.name}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <User className="w-6 h-6 text-gray-600" />
                )}
              </div>
              <div>
                <h3 className="font-semibold text-lg">{selectedAppointment.patient.name}</h3>
                <p className="text-gray-600">{selectedAppointment.patient.phone}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Date & Time</label>
                <p className="text-gray-900">
                  {new Date(selectedAppointment.scheduledAt).toLocaleString()}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Type</label>
                <div className="flex items-center space-x-2">
                  {getAppointmentTypeIcon(selectedAppointment.type)}
                  <span className="text-gray-900">{selectedAppointment.type}</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <Badge className={getStatusColor(selectedAppointment.status)}>
                {selectedAppointment.status}
              </Badge>
            </div>

            {selectedAppointment.notes && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Notes</label>
                <p className="text-gray-900">{selectedAppointment.notes}</p>
              </div>
            )}

            <div className="flex justify-end space-x-3 pt-4">
              {selectedAppointment.status === 'PENDING' && (
                <>
                  <Button
                    variant="outline"
                    onClick={() => updateAppointmentStatus(selectedAppointment.id, 'CANCELLED')}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => updateAppointmentStatus(selectedAppointment.id, 'CONFIRMED')}
                  >
                    Confirm
                  </Button>
                </>
              )}
              {selectedAppointment.status === 'CONFIRMED' && (
                <Button
                  onClick={() => updateAppointmentStatus(selectedAppointment.id, 'IN_PROGRESS')}
                >
                  Start Consultation
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}