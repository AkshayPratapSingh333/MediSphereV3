'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Video, MessageCircle, FileText, Download, Eye } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import VideoCall from '@/components/VideoCall/VideoCall'
import Modal from '@/components/ui/Modal'

interface Patient {
  id: string
  name: string
  age: number
  gender: string
  image?: string
  reports: MedicalReport[]
}

interface MedicalReport {
  id: string
  title: string
  fileUrl: string
  fileType: string
  uploadedAt: string
}

interface Appointment {
  id: string
  patient: Patient
  scheduledAt: string
  status: string
  type: 'VIDEO' | 'CHAT' | 'PHONE'
  notes?: string
}

export default function PatientConsultation() {
  const [activeAppointments, setActiveAppointments] = useState<Appointment[]>([])
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [showVideoCall, setShowVideoCall] = useState(false)
  const [showReports, setShowReports] = useState(false)
  const [prescription, setPrescription] = useState('')
  const { data: session } = useSession()

  useEffect(() => {
    fetchActiveAppointments()
  }, [])

  const fetchActiveAppointments = async () => {
    try {
      const response = await fetch('/api/doctor/active-appointments', {
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setActiveAppointments(data)
      }
    } catch (error) {
      console.error('Error fetching appointments:', error)
    }
  }

  const startConsultation = (appointment: Appointment) => {
    setSelectedAppointment(appointment)
    if (appointment.type === 'VIDEO') {
      setShowVideoCall(true)
    }
  }

  const endConsultation = async () => {
    if (!selectedAppointment) return

    try {
      const response = await fetch(`/api/appointments/${selectedAppointment.id}/complete`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.accessToken}`
        },
        body: JSON.stringify({
          prescription,
          status: 'COMPLETED'
        })
      })

      if (response.ok) {
        setShowVideoCall(false)
        setSelectedAppointment(null)
        setPrescription('')
        fetchActiveAppointments()
      }
    } catch (error) {
      console.error('Error ending consultation:', error)
    }
  }

  const viewReports = (appointment: Appointment) => {
    setSelectedAppointment(appointment)
    setShowReports(true)
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Patient Consultations</h2>
        <p className="text-gray-600">Manage your active consultations and patient interactions</p>
      </div>

      {/* Active Consultations */}
      <div className="space-y-4">
        {activeAppointments.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Video className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No active consultations</p>
          </div>
        ) : (
          activeAppointments.map((appointment) => (
            <div key={appointment.id} className="bg-white border rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                    {appointment.patient.image ? (
                      <img 
                        src={appointment.patient.image} 
                        alt={appointment.patient.name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-lg font-medium text-gray-600">
                        {appointment.patient.name.charAt(0)}
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{appointment.patient.name}</h3>
                    <p className="text-sm text-gray-600">
                      {appointment.patient.age} years • {appointment.patient.gender}
                    </p>
                    <p className="text-sm text-gray-500">
                      Scheduled: {new Date(appointment.scheduledAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => viewReports(appointment)}
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Reports ({appointment.patient.reports.length})
                  </Button>
                  
                  <Button
                    onClick={() => startConsultation(appointment)}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {appointment.type === 'VIDEO' && <Video className="w-4 h-4 mr-2" />}
                    {appointment.type === 'CHAT' && <MessageCircle className="w-4 h-4 mr-2" />}
                    Start Consultation
                  </Button>
                </div>
              </div>

              {appointment.notes && (
                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm font-medium text-gray-700">Patient Notes:</p>
                  <p className="text-sm text-gray-600 mt-1">{appointment.notes}</p>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Video Call Modal */}
      <Modal
        isOpen={showVideoCall}
        onClose={() => setShowVideoCall(false)}
        title={`Video Call with ${selectedAppointment?.patient.name}`}
        size="xl"
      >
        <div className="space-y-6">
          {/* Video Call Component */}
          <div style={{ height: '400px' }}>
            {selectedAppointment && (
              <VideoCall 
                appointmentId={selectedAppointment.id}
                isDoctor={true}
              />
            )}
          </div>

          {/* Prescription Area */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Prescription & Notes
            </label>
            <textarea
              value={prescription}
              onChange={(e) => setPrescription(e.target.value)}
              placeholder="Write prescription and consultation notes..."
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={() => setShowVideoCall(false)}>
              Cancel
            </Button>
            <Button onClick={endConsultation} className="bg-red-600 hover:bg-red-700">
              End Consultation
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reports Modal */}
      <Modal
        isOpen={showReports}
        onClose={() => setShowReports(false)}
        title={`Medical Reports - ${selectedAppointment?.patient.name}`}
        size="lg"
      >
        <div className="space-y-4">
          {selectedAppointment?.patient.reports.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No reports uploaded</p>
          ) : (
            selectedAppointment?.patient.reports.map((report) => (
              <div key={report.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <h4 className="font-medium">{report.title}</h4>
                  <p className="text-sm text-gray-600">
                    {new Date(report.uploadedAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex space-x-2">
                  <Button size="sm" variant="outline">
                    <Eye className="w-4 h-4 mr-1" />
                    View
                  </Button>
                  <Button size="sm" variant="outline">
                    <Download className="w-4 h-4 mr-1" />
                    Download
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  )
}