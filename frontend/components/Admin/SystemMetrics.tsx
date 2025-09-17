'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { TrendingUp, Users, Calendar, DollarSign, Activity, AlertTriangle } from 'lucide-react'

interface SystemMetrics {
  totalUsers: number
  activeUsers: number
  totalAppointments: number
  completedAppointments: number
  totalRevenue: number
  monthlyRevenue: number
  systemHealth: {
    cpuUsage: number
    memoryUsage: number
    diskUsage: number
    uptime: number
  }
  recentErrors: Array<{
    id: string
    message: string
    timestamp: string
    level: 'error' | 'warning' | 'info'
  }>
}

export default function SystemMetrics() {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const { data: session } = useSession()

  useEffect(() => {
    fetchMetrics()
    const interval = setInterval(fetchMetrics, 30000) // Refresh every 30 seconds
    return () => clearInterval(interval)
  }, [])

  const fetchMetrics = async () => {
    try {
      const response = await fetch('/api/admin/metrics', {
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setMetrics(data)
      }
    } catch (error) {
      console.error('Error fetching metrics:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="flex justify-center p-8">Loading metrics...</div>
  }

  if (!metrics) {
    return <div className="text-center py-8 text-red-500">Failed to load metrics</div>
  }

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">System Metrics</h2>

      {/* Key Performance Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Users className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Users</p>
              <p className="text-2xl font-bold text-gray-900">{metrics.activeUsers}</p>
              <p className="text-xs text-gray-500">of {metrics.totalUsers} total</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <Calendar className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Appointments</p>
              <p className="text-2xl font-bold text-gray-900">{metrics.completedAppointments}</p>
              <p className="text-xs text-gray-500">of {metrics.totalAppointments} total</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <DollarSign className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Monthly Revenue</p>
              <p className="text-2xl font-bold text-gray-900">₹{metrics.monthlyRevenue.toLocaleString()}</p>
              <p className="text-xs text-gray-500">Total: ₹{metrics.totalRevenue.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Activity className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">System Uptime</p>
              <p className="text-2xl font-bold text-gray-900">{Math.floor(metrics.systemHealth.uptime / 24)}d</p>
              <p className="text-xs text-gray-500">{metrics.systemHealth.uptime % 24}h uptime</p>
            </div>
          </div>
        </div>
      </div>

      {/* System Health */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="p-6 border-b">
          <h3 className="text-lg font-semibold text-gray-900">System Health</h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* CPU Usage */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">CPU Usage</span>
                <span className="text-sm text-gray-600">{metrics.systemHealth.cpuUsage}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${
                    metrics.systemHealth.cpuUsage > 80 ? 'bg-red-600' :
                    metrics.systemHealth.cpuUsage > 60 ? 'bg-yellow-600' : 'bg-green-600'
                  }`}
                  style={{ width: `${metrics.systemHealth.cpuUsage}%` }}
                ></div>
              </div>
            </div>

            {/* Memory Usage */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">Memory Usage</span>
                <span className="text-sm text-gray-600">{metrics.systemHealth.memoryUsage}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${
                    metrics.systemHealth.memoryUsage > 80 ? 'bg-red-600' :
                    metrics.systemHealth.memoryUsage > 60 ? 'bg-yellow-600' : 'bg-green-600'
                  }`}
                  style={{ width: `${metrics.systemHealth.memoryUsage}%` }}
                ></div>
              </div>
            </div>

            {/* Disk Usage */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">Disk Usage</span>
                <span className="text-sm text-gray-600">{metrics.systemHealth.diskUsage}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${
                    metrics.systemHealth.diskUsage > 80 ? 'bg-red-600' :
                    metrics.systemHealth.diskUsage > 60 ? 'bg-yellow-600' : 'bg-green-600'
                  }`}
                  style={{ width: `${metrics.systemHealth.diskUsage}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Errors */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="p-6 border-b">
          <h3 className="text-lg font-semibold text-gray-900">Recent System Events</h3>
        </div>
        <div className="divide-y divide-gray-200">
          {metrics.recentErrors.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              No recent events
            </div>
          ) : (
            metrics.recentErrors.map((error) => (
              <div key={error.id} className="p-4 flex items-center space-x-3">
                <div className={`p-2 rounded-full ${
                  error.level === 'error' ? 'bg-red-100' :
                  error.level === 'warning' ? 'bg-yellow-100' : 'bg-blue-100'
                }`}>
                  <AlertTriangle className={`w-4 h-4 ${
                    error.level === 'error' ? 'text-red-600' :
                    error.level === 'warning' ? 'text-yellow-600' : 'text-blue-600'
                  }`} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{error.message}</p>
                  <p className="text-xs text-gray-500">{new Date(error.timestamp).toLocaleString()}</p>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  error.level === 'error' ? 'bg-red-100 text-red-800' :
                  error.level === 'warning' ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800'
                }`}>
                  {error.level}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}