'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { UserCheck, X, Check, Eye, Ban, Search, Filter, Download, MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { toast } from 'react-hot-toast'

interface Doctor {
  id: string
  user: {
    id: string
    name: string
    email: string
    phone: string
    createdAt: string
  }
  specialization: string
  experience: number
  qualifications: string
  licenseNumber: string
  isVerified: boolean
  isApproved: boolean
  rating: number
  totalRatings: number
  consultationFee: number
  bio?: string
  createdAt: string
}

interface FilterOptions {
  status: 'all' | 'pending' | 'approved' | 'rejected'
  specialization: string
  experience: string
  rating: string
}

export default function DoctorManagement() {
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [filteredDoctors, setFilteredDoctors] = useState<Doctor[]>([])
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const { data: session } = useSession()

  const [filters, setFilters] = useState<FilterOptions>({
    status: 'all',
    specialization: '',
    experience: '',
    rating: ''
  })

  const itemsPerPage = 10

  useEffect(() => {
    fetchDoctors()
  }, [currentPage, filters])

  useEffect(() => {
    filterDoctors()
  }, [doctors, searchQuery])

  const fetchDoctors = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        status: filters.status
      })

      if (filters.specialization) params.append('specialization', filters.specialization)
      if (filters.experience) params.append('experience', filters.experience)
      if (filters.rating) params.append('rating', filters.rating)

      const response = await fetch(`/api/admin/doctors?${params}`, {
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setDoctors(data.data)
        setTotalPages(data.pagination.totalPages)
      }
    } catch (error) {
      console.error('Error fetching doctors:', error)
      toast.error('Failed to fetch doctors')
    } finally {
      setLoading(false)
    }
  }

  const filterDoctors = () => {
    let filtered = doctors

    if (searchQuery) {
      filtered = filtered.filter(doctor =>
        doctor.user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doctor.user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doctor.specialization.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doctor.licenseNumber.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    setFilteredDoctors(filtered)
  }

  const updateDoctorStatus = async (doctorId: string, action: 'approve' | 'reject' | 'suspend') => {
    setActionLoading(doctorId)
    try {
      const response = await fetch(`/api/admin/doctors/${doctorId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.accessToken}`
        },
        body: JSON.stringify({ action })
      })

      if (response.ok) {
        toast.success(`Doctor ${action}d successfully!`)
        fetchDoctors()
        setShowModal(false)
      } else {
        const error = await response.json()
        toast.error(error.message || `Failed to ${action} doctor`)
      }
    } catch (error) {
      toast.error('Something went wrong')
    } finally {
      setActionLoading(null)
    }
  }

  const exportDoctors = async () => {
    try {
      const response = await fetch('/api/admin/doctors/export', {
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `doctors_${new Date().toISOString().split('T')[0]}.csv`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.URL.revokeObjectURL(url)
      }
    } catch (error) {
      toast.error('Failed to export doctors')
    }
  }

  const getStatusBadge = (doctor: Doctor) => {
    if (!doctor.isVerified && !doctor.isApproved) {
      return <Badge variant="error">Rejected</Badge>
    }
    if (doctor.isVerified && !doctor.isApproved) {
      return <Badge variant="warning">Pending</Badge>
    }
    if (doctor.isApproved) {
      return <Badge variant="success">Approved</Badge>
    }
    return <Badge variant="default">Unknown</Badge>
  }

  const specializations = [
    'General Medicine', 'Cardiology', 'Dermatology', 'Orthopedics', 
    'Pediatrics', 'Gynecology', 'Neurology', 'Psychiatry', 'ENT', 'Ophthalmology'
  ]

  const resetFilters = () => {
    setFilters({
      status: 'all',
      specialization: '',
      experience: '',
      rating: ''
    })
    setCurrentPage(1)
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Doctor Management</h2>
          <p className="text-gray-600">Manage doctor applications and profiles</p>
        </div>
        
        <div className="flex items-center space-x-3">
          <Button variant="outline" onClick={exportDoctors}>
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>
            <Filter className="w-4 h-4 mr-2" />
            Filters
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-lg border mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search doctors..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {[
              { key: 'all', label: 'All Doctors', count: doctors.length },
              { key: 'pending', label: 'Pending', count: doctors.filter(d => !d.isApproved && d.isVerified).length },
              { key: 'approved', label: 'Approved', count: doctors.filter(d => d.isApproved).length },
              { key: 'rejected', label: 'Rejected', count: doctors.filter(d => !d.isVerified && !d.isApproved).length }
            ].map(({ key, label, count }) => (
              <Button
                key={key}
                variant={filters.status === key ? 'primary' : 'outline'}
                size="sm"
                onClick={() => {
                  setFilters({...filters, status: key as any})
                  setCurrentPage(1)
                }}
              >
                {label} ({count})
              </Button>
            ))}
          </div>
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Specialization</label>
              <select
                value={filters.specialization}
                onChange={(e) => setFilters({...filters, specialization: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="">Any Experience</option>
                <option value="0-2">0-2 years</option>
                <option value="3-5">3-5 years</option>
                <option value="6-10">6-10 years</option>
                <option value="10+">10+ years</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rating</label>
              <select
                value={filters.rating}
                onChange={(e) => setFilters({...filters, rating: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="">Any Rating</option>
                <option value="4.5+">4.5+ Stars</option>
                <option value="4.0+">4.0+ Stars</option>
                <option value="3.5+">3.5+ Stars</option>
                <option value="3.0+">3.0+ Stars</option>
              </select>
            </div>

            <div className="flex items-end">
              <Button variant="outline" onClick={resetFilters} className="w-full">
                Reset Filters
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Doctors Table */}
      <div className="bg-white rounded-lg border overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Doctor
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Specialization
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Experience
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Rating
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Fee
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredDoctors.map((doctor) => (
                    <tr key={doctor.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{doctor.user.name}</div>
                          <div className="text-sm text-gray-500">{doctor.user.email}</div>
                          <div className="text-sm text-gray-500">{doctor.user.phone}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{doctor.specialization}</div>
                        <div className="text-sm text-gray-500">License: {doctor.licenseNumber}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {doctor.experience} years
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(doctor)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {doctor.rating.toFixed(1)} ⭐
                        </div>
                        <div className="text-sm text-gray-500">
                          ({doctor.totalRatings} reviews)
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        ₹{doctor.consultationFee}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedDoctor(doctor)
                              setShowModal(true)
                            }}
                          >
                            <Eye className="w-3 h-3 mr-1" />
                            View
                          </Button>
                          
                          {!doctor.isApproved && doctor.isVerified && (
                            <Button
                              size="sm"
                              onClick={() => updateDoctorStatus(doctor.id, 'approve')}
                              loading={actionLoading === doctor.id}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <Check className="w-3 h-3 mr-1" />
                              Approve
                            </Button>
                          )}

                          {doctor.isApproved && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateDoctorStatus(doctor.id, 'suspend')}
                              loading={actionLoading === doctor.id}
                            >
                              <Ban className="w-3 h-3 mr-1" />
                              Suspend
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateDoctorStatus(doctor.id, 'reject')}
                            loading={actionLoading === doctor.id}
                          >
                            <X className="w-3 h-3 mr-1" />
                            Reject
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredDoctors.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <UserCheck className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>No doctors found matching your criteria</p>
                </div>
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between">
                <div className="text-sm text-gray-500">
                  Page {currentPage} of {totalPages}
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Doctor Details Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Doctor Details"
        size="xl"
      >
        {selectedDoctor && (
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center">
                  <UserCheck className="w-8 h-8 text-gray-600" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">{selectedDoctor.user.name}</h3>
                  <p className="text-gray-600">{selectedDoctor.specialization}</p>
                  <div className="flex items-center mt-1">
                    <span className="text-yellow-400">⭐</span>
                    <span className="ml-1 text-sm text-gray-600">
                      {selectedDoctor.rating.toFixed(1)} ({selectedDoctor.totalRatings} reviews)
                    </span>
                  </div>
                </div>
              </div>
              {getStatusBadge(selectedDoctor)}
            </div>

            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="text-lg font-semibold text-gray-900">Contact Information</h4>
                <div className="space-y-2">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Email</label>
                    <p className="text-gray-900">{selectedDoctor.user.email}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Phone</label>
                    <p className="text-gray-900">{selectedDoctor.user.phone}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Joined</label>
                    <p className="text-gray-900">
                      {new Date(selectedDoctor.user.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-lg font-semibold text-gray-900">Professional Details</h4>
                <div className="space-y-2">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Experience</label>
                    <p className="text-gray-900">{selectedDoctor.experience} years</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">License Number</label>
                    <p className="text-gray-900">{selectedDoctor.licenseNumber}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Consultation Fee</label>
                    <p className="text-gray-900">₹{selectedDoctor.consultationFee}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Qualifications */}
            <div>
              <h4 className="text-lg font-semibold text-gray-900 mb-2">Qualifications</h4>
              <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">{selectedDoctor.qualifications}</p>
            </div>

            {/* Bio */}
            {selectedDoctor.bio && (
              <div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">Biography</h4>
                <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">{selectedDoctor.bio}</p>
              </div>
            )}

            {/* Verification Status */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="text-lg font-semibold text-gray-900 mb-3">Verification Status</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center">
                  <div className={`w-3 h-3 rounded-full mr-2 ${
                    selectedDoctor.isVerified ? 'bg-green-500' : 'bg-red-500'
                  }`}></div>
                  <span className="text-sm">
                    Documents {selectedDoctor.isVerified ? 'Verified' : 'Not Verified'}
                  </span>
                </div>
                <div className="flex items-center">
                  <div className={`w-3 h-3 rounded-full mr-2 ${
                    selectedDoctor.isApproved ? 'bg-green-500' : 'bg-yellow-500'
                  }`}></div>
                  <span className="text-sm">
                    {selectedDoctor.isApproved ? 'Approved' : 'Pending Approval'}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 pt-4 border-t">
              {!selectedDoctor.isApproved && selectedDoctor.isVerified && (
                <Button
                  onClick={() => updateDoctorStatus(selectedDoctor.id, 'approve')}
                  loading={actionLoading === selectedDoctor.id}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Check className="w-4 h-4 mr-2" />
                  Approve Doctor
                </Button>
              )}

              {selectedDoctor.isApproved && (
                <Button
                  variant="outline"
                  onClick={() => updateDoctorStatus(selectedDoctor.id, 'suspend')}
                  loading={actionLoading === selectedDoctor.id}
                >
                  <Ban className="w-4 h-4 mr-2" />
                  Suspend
                </Button>
              )}

              <Button
                variant="outline"
                onClick={() => updateDoctorStatus(selectedDoctor.id, 'reject')}
                loading={actionLoading === selectedDoctor.id}
              >
                <X className="w-4 h-4 mr-2" />
                Reject
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}