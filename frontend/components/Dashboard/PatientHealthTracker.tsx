'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Activity, Heart, Droplet, Weight, Ruler, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { toast } from 'react-hot-toast'

interface HealthMetric {
  id?: string
  type: 'weight' | 'blood_pressure' | 'blood_sugar' | 'heart_rate'
  value: string
  unit: string
  recordedAt: Date
  notes?: string
}

interface HealthStats {
  weight: number[]
  bloodPressure: { systolic: number; diastolic: number }[]
  bloodSugar: number[]
  heartRate: number[]
  dates: string[]
}

export default function PatientHealthTracker() {
  const [metrics, setMetrics] = useState<HealthMetric[]>([])
  const [healthStats, setHealthStats] = useState<HealthStats | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [selectedType, setSelectedType] = useState<HealthMetric['type']>('weight')
  const [loading, setLoading] = useState(false)
  const { data: session } = useSession()

  const [metricForm, setMetricForm] = useState({
    value: '',
    notes: ''
  })

  const metricTypes = [
    { 
      type: 'weight' as const, 
      label: 'Weight', 
      unit: 'kg', 
      icon: Weight, 
      color: 'blue' 
    },
    { 
      type: 'blood_pressure' as const, 
      label: 'Blood Pressure', 
      unit: 'mmHg', 
      icon: Heart, 
      color: 'red' 
    },
    { 
      type: 'blood_sugar' as const, 
      label: 'Blood Sugar', 
      unit: 'mg/dL', 
      icon: Droplet, 
      color: 'green' 
    },
    { 
      type: 'heart_rate' as const, 
      label: 'Heart Rate', 
      unit: 'bpm', 
      icon: Activity, 
      color: 'purple' 
    }
  ]

  useEffect(() => {
    fetchHealthMetrics()
    fetchHealthStats()
  }, [])

  const fetchHealthMetrics = async () => {
    try {
      const response = await fetch('/api/patient/health-metrics', {
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setMetrics(data)
      }
    } catch (error) {
      console.error('Error fetching health metrics:', error)
    }
  }

  const fetchHealthStats = async () => {
    try {
      const response = await fetch('/api/patient/health-stats', {
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setHealthStats(data)
      }
    } catch (error) {
      console.error('Error fetching health stats:', error)
    }
  }

  const openMetricModal = (type: HealthMetric['type']) => {
    setSelectedType(type)
    setMetricForm({ value: '', notes: '' })
    setShowModal(true)
  }

  const saveMetric = async () => {
    if (!metricForm.value) {
      toast.error('Please enter a value')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/patient/health-metrics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.accessToken}`
        },
        body: JSON.stringify({
          type: selectedType,
          value: metricForm.value,
          notes: metricForm.notes
        })
      })

      if (response.ok) {
        toast.success('Health metric recorded!')
        fetchHealthMetrics()
        fetchHealthStats()
        setShowModal(false)
      } else {
        toast.error('Failed to record metric')
      }
    } catch (error) {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const getLatestMetric = (type: HealthMetric['type']) => {
    const typeMetrics = metrics.filter(m => m.type === type)
    return typeMetrics.sort((a, b) => 
      new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
    )[0]
  }

  const getMetricColor = (type: string) => {
    const colors = {
      blue: 'text-blue-600 bg-blue-100',
      red: 'text-red-600 bg-red-100',
      green: 'text-green-600 bg-green-100',
      purple: 'text-purple-600 bg-purple-100'
    }
    return colors[type as keyof typeof colors] || colors.blue
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Health Tracker</h2>
        <Button onClick={() => openMetricModal('weight')}>
          <TrendingUp className="w-4 h-4 mr-2" />
          Record Metric
        </Button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metricTypes.map((metricType) => {
          const IconComponent = metricType.icon
          const latestMetric = getLatestMetric(metricType.type)
          
          return (
            <div
              key={metricType.type}
              className="bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => openMetricModal(metricType.type)}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-2 rounded-lg ${getMetricColor(metricType.color)}`}>
                  <IconComponent className="w-6 h-6" />
                </div>
                <Button variant="ghost" size="sm">
                  <TrendingUp className="w-4 h-4" />
                </Button>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-1">{metricType.label}</h3>
                {latestMetric ? (
                  <>
                    <p className="text-2xl font-bold text-gray-900">
                      {latestMetric.value} <span className="text-sm font-normal text-gray-600">{metricType.unit}</span>
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(latestMetric.recordedAt).toLocaleDateString()}
                    </p>
                  </>
                ) : (
                  <p className="text-gray-500">No data recorded</p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Recent Measurements */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="p-6 border-b">
          <h3 className="text-lg font-semibold text-gray-900">Recent Measurements</h3>
        </div>
        
        <div className="divide-y">
          {metrics.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              No measurements recorded yet
            </div>
          ) : (
            metrics
              .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())
              .slice(0, 10)
              .map((metric) => {
                const metricType = metricTypes.find(t => t.type === metric.type)
                const IconComponent = metricType?.icon || Activity
                
                return (
                  <div key={metric.id} className="p-4 flex items-center space-x-4">
                    <div className={`p-2 rounded-lg ${getMetricColor(metricType?.color || 'blue')}`}>
                      <IconComponent className="w-4 h-4" />
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium text-gray-900">
                            {metricType?.label} - {metric.value} {metric.unit}
                          </p>
                          {metric.notes && (
                            <p className="text-sm text-gray-600">{metric.notes}</p>
                          )}
                        </div>
                        <p className="text-sm text-gray-500">
                          {new Date(metric.recordedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })
          )}
        </div>
      </div>

      {/* Add Metric Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={`Record ${metricTypes.find(t => t.type === selectedType)?.label}`}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Value ({metricTypes.find(t => t.type === selectedType)?.unit})
            </label>
            {selectedType === 'blood_pressure' ? (
              <div className="flex space-x-2">
                <Input
                  placeholder="Systolic"
                  value={metricForm.value.split('/')[0] || ''}
                  onChange={(e) => {
                    const diastolic = metricForm.value.split('/')[1] || ''
                    setMetricForm({...metricForm, value: `${e.target.value}/${diastolic}`})
                  }}
                />
                <span className="self-center">/</span>
                <Input
                  placeholder="Diastolic"
                  value={metricForm.value.split('/')[1] || ''}
                  onChange={(e) => {
                    const systolic = metricForm.value.split('/')[0] || ''
                    setMetricForm({...metricForm, value: `${systolic}/${e.target.value}`})
                  }}
                />
              </div>
            ) : (
              <Input
                type="number"
                value={metricForm.value}
                onChange={(e) => setMetricForm({...metricForm, value: e.target.value})}
                placeholder={`Enter ${metricTypes.find(t => t.type === selectedType)?.label.toLowerCase()}`}
              />
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Notes (Optional)
            </label>
            <textarea
              value={metricForm.notes}
              onChange={(e) => setMetricForm({...metricForm, notes: e.target.value})}
              placeholder="Any additional notes..."
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button variant="outline" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button onClick={saveMetric} loading={loading}>
              Record Metric
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}