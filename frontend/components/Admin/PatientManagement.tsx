'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Users, Eye, Ban, Activity } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { toast } from 'react-hot-toast'

interface Patient {
  id: string
  name: string
  email: string
  phone: string
  dateOfBirth?: string
  gender?: string
  totalAppointments: number
  totalReports: number
  isActive: boolean
  lastActivity: string
  createdAt: string
}

export default function PatientManagement() {
  const [patients, setPatients] = useState<Patient[]>([])
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([])
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const { data: session } = useSession()

  useEffect(() => {
    fetchPatients()
  }, [])

  useEffect(() => {
    filterPatients()
  }, [patients, searchQuery])

  const fetchPatients = async () => {
    try {
      const response = await fetch('/api/admin/patients', {
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setPatients(data)
      }
    } catch (error) {
      console.error('Error fetching patients:', error)
    }
  }

  const filterPatients = () => {
    let filtered = patients

    if (searchQuery) {
      filtered = filtered.filter(patient =>
        patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        patient.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        patient.phone.includes(searchQuery)
      )
    }

    setFilteredPatients(filtered)
  }

  const togglePatientStatus = async (patientId: string, isActive: boolean) => {
    setLoading(true)
    try {
      const response = await fetch(`/api/admin/patients/${patientId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.accessToken}`
        },
        body: JSON.stringify({ isActive: !isActive })
      })

      if (response.ok) {
        toast.success(`Patient ${!isActive ? 'activated' : 'suspended'} successfully!`)
        fetchPatients()
      } else {
        toast.error('Failed to update patient status')
      }
    } catch (error) {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Patient Management</h2>
        <div className="text-sm text-gray-600">
          Total Patients: {patients.length}
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <Input
          placeholder="Search patients by name, email, or phone..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="max-w-md"
        />
      </div>

      {/* Patients Table */}
      <div className="bg-white rounded-lg border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Patient
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Activity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredPatients.map((patient) => (
                <tr key={patient.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{patient.name}</div>
                      <div className="text-sm text-gray-500">
                        {patient.dateOfBirth && `${patient.gender}, ${new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear()} years`}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{patient.email}</div>
                    <div className="text-sm text-gray-500">{patient.phone}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {patient.totalAppointments} appointments
                    </div>
                    <div className="text-sm text-gray-500">
                      {patient.totalReports} reports
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`status-badge ${patient.isActive ? 'status-confirmed' : 'status-cancelled'}`}>
                      {patient.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedPatient(patient)
                        setShowModal(true)
                      }}
                    >
                      <Eye className="w-3 h-3 mr-1" />
                      View
                    </Button>
                    
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => togglePatientStatus(patient.id, patient.isActive)}
                      loading={loading}
                    >
                      {patient.isActive ? (
                        <>
                          <Ban className="w-3 h-3 mr-1" />
                          Suspend
                        </>
                      ) : (
                        <>
                          <Activity className="w-3 h-3 mr-1" />
                          Activate
                        </>
                      )}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredPatients.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No patients found matching your criteria
            </div>
          )}
        </div>
      </div>

      {/* Patient Details Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Patient Details"
        size="lg"
      >
        {selectedPatient && (
          <div className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Name</label>
                <p className="text-gray-900">{selectedPatient.name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Email</label>
                <p className="text-gray-900">{selectedPatient.email}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Phone</label>
                <p className="text-gray-900">{selectedPatient.phone}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Gender</label>
                <p className="text-gray-900">{selectedPatient.gender || 'Not specified'}</p>
              </div>
            </div>

            {/* Activity Stats */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-blue-600">{selectedPatient.totalAppointments}</div>
                <div className="text-sm text-gray-600">Total Appointments</div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-green-600">{selectedPatient.totalReports}</div>
                <div className="text-sm text-gray-600">Medical Reports</div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg text-center">
                <div className={`text-2xl font-bold ${selectedPatient.isActive ? 'text-green-600' : 'text-red-600'}`}>
                  {selectedPatient.isActive ? 'Active' : 'Inactive'}
                </div>
                <div className="text-sm text-gray-600">Account Status</div>
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Joined</label>
                <p className="text-gray-900">{new Date(selectedPatient.createdAt).toLocaleDateString()}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Last Activity</label>
                <p className="text-gray-900">{new Date(selectedPatient.lastActivity).toLocaleDateString()}</p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-3 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => togglePatientStatus(selectedPatient.id, selectedPatient.isActive)}
                loading={loading}
              >
                {selectedPatient.isActive ? 'Suspend Patient' : 'Activate Patient'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}