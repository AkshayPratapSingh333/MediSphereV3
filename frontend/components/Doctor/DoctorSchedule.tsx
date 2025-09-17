'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Calendar, Clock, Plus, Edit, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { toast } from 'react-hot-toast'

interface TimeSlot {
  id: string
  day: string
  startTime: string
  endTime: string
  isAvailable: boolean
}

export default function DoctorSchedule() {
  const [schedule, setSchedule] = useState<TimeSlot[]>([])
  const [showModal, setShowModal] = useState(false)
  const [editingSlot, setEditingSlot] = useState<TimeSlot | null>(null)
  const [loading, setLoading] = useState(false)
  const { data: session } = useSession()

  const [formData, setFormData] = useState({
    day: 'Monday',
    startTime: '09:00',
    endTime: '17:00',
    isAvailable: true
  })

  const daysOfWeek = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday'
  ]

  useEffect(() => {
    fetchSchedule()
  }, [])

  // Fetch doctor schedule
  const fetchSchedule = async () => {
    try {
      const response = await fetch('/api/doctor/schedule', {
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })
      if (response.ok) {
        const data = await response.json()
        setSchedule(data)
      }
    } catch (error) {
      console.error('Error fetching schedule:', error)
    }
  }

  // Add or Update schedule
  const saveSchedule = async () => {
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
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        toast.success(editingSlot ? 'Schedule updated!' : 'Schedule added!')
        fetchSchedule()
        closeModal()
      } else {
        toast.error('Failed to save schedule')
      }
    } catch (error) {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  // Delete schedule
  const deleteSchedule = async (id: string) => {
    if (!confirm('Are you sure you want to delete this schedule?')) return
    try {
      const response = await fetch(`/api/doctor/schedule/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })

      if (response.ok) {
        toast.success('Schedule deleted!')
        fetchSchedule()
      } else {
        toast.error('Failed to delete schedule')
      }
    } catch (error) {
      toast.error('Something went wrong')
    }
  }

  // Open modal for add/edit
  const openModal = (slot?: TimeSlot) => {
    if (slot) {
      setEditingSlot(slot)
      setFormData({
        day: slot.day,
        startTime: slot.startTime,
        endTime: slot.endTime,
        isAvailable: slot.isAvailable
      })
    } else {
      setEditingSlot(null)
      setFormData({
        day: 'Monday',
        startTime: '09:00',
        endTime: '17:00',
        isAvailable: true
      })
    }
    setShowModal(true)
  }

  // Close modal
  const closeModal = () => {
    setShowModal(false)
    setEditingSlot(null)
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">My Schedule</h2>
        <Button onClick={() => openModal()}>
          <Plus className="w-4 h-4 mr-2" />
          Add Time Slot
        </Button>
      </div>

      {/* Schedule Grid */}
      <div className="bg-white rounded-lg border">
        <div className="p-4 border-b">
          <h3 className="font-semibold text-gray-900">Weekly Schedule</h3>
        </div>

        <div className="divide-y">
          {daysOfWeek.map((day) => {
            const daySlots = schedule.filter(slot => slot.day === day)

            return (
              <div key={day} className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900">{day}</h4>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openModal()}
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    Add
                  </Button>
                </div>

                {daySlots.length === 0 ? (
                  <p className="text-gray-500 text-sm">No schedule set</p>
                ) : (
                  <div className="space-y-2">
                    {daySlots.map((slot) => (
                      <div
                        key={slot.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex items-center space-x-3">
                          <Clock className="w-4 h-4 text-gray-600" />
                          <span>{slot.startTime} - {slot.endTime}</span>
                          <span
                            className={`px-2 py-1 rounded-full text-xs ${
                              slot.isAvailable
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {slot.isAvailable ? 'Available' : 'Unavailable'}
                          </span>
                        </div>
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openModal(slot)}
                          >
                            <Edit className="w-3 h-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => deleteSchedule(slot.id)}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={closeModal}
        title={editingSlot ? 'Edit Schedule' : 'Add Schedule'}
      >
        <div className="space-y-4">
          {/* Day */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Day
            </label>
            <select
              value={formData.day}
              onChange={(e) => setFormData({ ...formData, day: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {daysOfWeek.map(day => (
                <option key={day} value={day}>{day}</option>
              ))}
            </select>
          </div>

          {/* Time Inputs */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Start Time
              </label>
              <Input
                type="time"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                End Time
              </label>
              <Input
                type="time"
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
              />
            </div>
          </div>

          {/* Availability */}
          <div className="flex items-center">
            <input
              type="checkbox"
              id="isAvailable"
              checked={formData.isAvailable}
              onChange={(e) => setFormData({ ...formData, isAvailable: e.target.checked })}
              className="mr-2"
            />
            <label htmlFor="isAvailable" className="text-sm font-medium text-gray-700">
              Available for appointments
            </label>
          </div>

          {/* Buttons */}
          <div className="flex justify-end space-x-3 pt-4">
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button onClick={saveSchedule} loading={loading}>
              {editingSlot ? 'Update' : 'Add'} Schedule
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
