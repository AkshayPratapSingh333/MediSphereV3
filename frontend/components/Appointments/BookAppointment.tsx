'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Calendar, Clock, User, Star, Video, MessageCircle, Phone } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { toast } from 'react-hot-toast'

interface Doctor {
  id: string
  name: string
  specialization: string
  experience: number
  rating: number
  consultationFee: number
  image?: string
  availability: any
}

interface BookAppointmentProps {
  isOpen: boolean
  onClose: () => void
  doctorId?: string
}

export default function BookAppointment({ isOpen, onClose, doctorId }: BookAppointmentProps) {
  const [step, setStep] = useState<'doctor' | 'datetime' | 'details' | 'payment'>('doctor')
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null)
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [appointmentType, setAppointmentType] = useState<'VIDEO' | 'CHAT' | 'PHONE'>('VIDEO')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const { data: session } = useSession()

  useEffect(() => {
    if (isOpen) {
      fetchDoctors()
    }
  }, [isOpen])

  useEffect(() => {
    if (doctorId) {
      const doctor = doctors.find(d => d.id === doctorId)
      if (doctor) {
        setSelectedDoctor(doctor)
        setStep('datetime')
      }
    }
  }, [doctorId, doctors])

  const fetchDoctors = async () => {
    try {
      const response = await fetch('/api/doctors', {
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setDoctors(data)
      }
    } catch (error) {
      console.error('Error fetching doctors:', error)
    }
  }

  const bookAppointment = async () => {
    if (!selectedDoctor || !selectedDate || !selectedTime) {
      toast.error('Please fill all required fields')
      return
    }

    setLoading(true)
    try {
      const appointmentDateTime = new Date(`${selectedDate}T${selectedTime}`)
      
      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.accessToken}`
        },
        body: JSON.stringify({
          doctorProfileId: selectedDoctor.id,
          scheduledAt: appointmentDateTime.toISOString(),
          type: appointmentType,
          notes
        })
      })

      if (response.ok) {
        toast.success('Appointment booked successfully!')
        onClose()
        resetForm()
      } else {
        const error = await response.json()
        toast.error(error.message || 'Failed to book appointment')
      }
    } catch (error) {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setStep('doctor')
    setSelectedDoctor(null)
    setSelectedDate('')
    setSelectedTime('')
    setAppointmentType('VIDEO')
    setNotes('')
  }

  const getAvailableTimeSlots = () => {
    // Mock time slots - in real app, fetch from doctor's availability
    const timeSlots = []
    for (let hour = 9; hour <= 17; hour++) {
      timeSlots.push(`${hour.toString().padStart(2, '0')}:00`)
      timeSlots.push(`${hour.toString().padStart(2, '0')}:30`)
    }
    return timeSlots
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Book Appointment"
      size="lg"
    >
      <div className="space-y-6">
        {/* Progress Steps */}
        <div className="flex items-center space-x-4">
          {['Doctor', 'Date & Time', 'Details', 'Confirm'].map((stepName, index) => (
            <div key={stepName} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                index <= ['doctor', 'datetime', 'details', 'payment'].indexOf(step)
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}>
                {index + 1}
              </div>
              <span className={`ml-2 text-sm ${
                index <= ['doctor', 'datetime', 'details', 'payment'].indexOf(step)
                  ? 'text-blue-600 font-medium'
                  : 'text-gray-600'
              }`}>
                {stepName}
              </span>
              {index < 3 && <div className="w-8 h-0.5 bg-gray-200 ml-4" />}
            </div>
          ))}
        </div>

        {/* Step Content */}
        {step === 'doctor' && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Select a Doctor</h3>
            <div className="max-h-96 overflow-y-auto space-y-4">
              {doctors.map((doctor) => (
                <div
                  key={doctor.id}
                  className={`p-4 border rounded-lg cursor-pointer transition-all ${
                    selectedDoctor?.id === doctor.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => setSelectedDoctor(doctor)}
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                      {doctor.image ? (
                        <img src={doctor.image} alt={doctor.name} className="w-12 h-12 rounded-full object-cover" />
                      ) : (
                        <User className="w-6 h-6 text-gray-600" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium">{doctor.name}</h4>
                      <p className="text-sm text-gray-600">{doctor.specialization}</p>
                      <div className="flex items-center mt-1">
                        <Star className="w-4 h-4 text-yellow-400 fill-current" />
                        <span className="ml-1 text-sm">{doctor.rating}</span>
                        <span className="ml-2 text-sm text-gray-600">{doctor.experience} years exp.</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">₹{doctor.consultationFee}</p>
                      <p className="text-sm text-gray-600">Consultation</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 'datetime' && selectedDoctor && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-2">Selected Doctor</h3>
              <div className="p-3 bg-gray-50 rounded-lg flex items-center space-x-3">
                <User className="w-8 h-8 text-gray-600" />
                <div>
                  <p className="font-medium">{selectedDoctor.name}</p>
                  <p className="text-sm text-gray-600">{selectedDoctor.specialization}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Date
                </label>
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Time
                </label>
                <select
                  value={selectedTime}
                  onChange={(e) => setSelectedTime(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Choose time</option>
                  {getAvailableTimeSlots().map((time) => (
                    <option key={time} value={time}>
                      {time}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Consultation Type
              </label>
              <div className="grid grid-cols-3 gap-4">
                {[
                  { type: 'VIDEO' as const, icon: Video, label: 'Video Call' },
                  { type: 'CHAT' as const, icon: MessageCircle, label: 'Chat' },
                  { type: 'PHONE' as const, icon: Phone, label: 'Phone Call' }
                ].map(({ type, icon: Icon, label }) => (
                  <button
                    key={type}
                    onClick={() => setAppointmentType(type)}
                    className={`p-4 border rounded-lg flex flex-col items-center space-y-2 transition-all ${
                      appointmentType === type
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="w-6 h-6" />
                    <span className="text-sm font-medium">{label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 'details' && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Additional Details</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notes for Doctor (Optional)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Describe your symptoms or concerns..."
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        )}

        {step === 'payment' && selectedDoctor && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Confirm Booking</h3>
            
            <div className="bg-gray-50 p-4 rounded-lg space-y-3">
              <div className="flex justify-between">
                <span>Doctor:</span>
                <span className="font-medium">{selectedDoctor.name}</span>
              </div>
              <div className="flex justify-between">
                <span>Date & Time:</span>
                <span className="font-medium">{selectedDate} at {selectedTime}</span>
              </div>
              <div className="flex justify-between">
                <span>Type:</span>
                <span className="font-medium">{appointmentType}</span>
              </div>
              <div className="flex justify-between text-lg font-semibold pt-2 border-t">
                <span>Total:</span>
                <span>₹{selectedDoctor.consultationFee}</span>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex justify-between pt-4">
          <Button
            onClick={() => {
              if (step === 'doctor') {
                onClose()
              } else {
                const steps = ['doctor', 'datetime', 'details', 'payment']
                const currentIndex = steps.indexOf(step)
                setStep(steps[currentIndex - 1] as any)
              }
            }}
            variant="outline"
          >
            {step === 'doctor' ? 'Cancel' : 'Back'}
          </Button>

          <Button
            onClick={() => {
              if (step === 'payment') {
                bookAppointment()
              } else {
                const steps = ['doctor', 'datetime', 'details', 'payment']
                const currentIndex = steps.indexOf(step)
                setStep(steps[currentIndex + 1] as any)
              }
            }}
            loading={loading}
            disabled={
              (step === 'doctor' && !selectedDoctor) ||
              (step === 'datetime' && (!selectedDate || !selectedTime)) ||
              (step === 'payment' && loading)
            }
          >
            {step === 'payment' ? 'Book Appointment' : 'Next'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}