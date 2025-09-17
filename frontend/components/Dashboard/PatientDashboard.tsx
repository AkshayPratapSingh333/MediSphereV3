'use client'

import { useState } from 'react'
import { useTranslation } from 'next-i18next'
import { Calendar, Bot, FileText, Bell, Activity } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import AIAssistant from '@/components/AI/AIAssistant'
import AppointmentList from '@/components/Appointments/AppointmentList'
import MedicineReminders from '@/components/Medicine/MedicineReminders'

export default function PatientDashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  const { t } = useTranslation('common')

  const tabs = [
    { id: 'overview', label: t('dashboard.overview'), icon: Activity },
    { id: 'appointments', label: t('dashboard.appointments'), icon: Calendar },
    { id: 'ai-assistant', label: t('dashboard.aiAssistant'), icon: Bot },
    { id: 'reports', label: t('dashboard.reports'), icon: FileText },
    { id: 'reminders', label: t('dashboard.reminders'), icon: Bell },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <h1 className="text-2xl font-bold text-gray-900">
              {t('dashboard.patient.title')}
            </h1>
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="sm">
                {t('dashboard.profile')}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar */}
          <div className="lg:w-64">
            <nav className="space-y-2">
              {tabs.map((tab) => {
                const IconComponent = tab.icon
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                      activeTab === tab.id
                        ? 'bg-blue-100 text-blue-700 border-blue-200'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <IconComponent className="w-5 h-5 mr-3" />
                    {tab.label}
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Main Content */}
          <div className="flex-1">
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white p-6 rounded-lg shadow-sm border">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {t('dashboard.stats.upcomingAppointments')}
                    </h3>
                    <p className="text-3xl font-bold text-blue-600">2</p>
                  </div>
                  <div className="bg-white p-6 rounded-lg shadow-sm border">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {t('dashboard.stats.reportsUploaded')}
                    </h3>
                    <p className="text-3xl font-bold text-green-600">5</p>
                  </div>
                  <div className="bg-white p-6 rounded-lg shadow-sm border">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {t('dashboard.stats.healthStreak')}
                    </h3>
                    <p className="text-3xl font-bold text-purple-600">7</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'appointments' && (
              <div className="bg-white rounded-lg shadow-sm border">
                <AppointmentList />
              </div>
            )}

            {activeTab === 'ai-assistant' && (
              <div className="bg-white rounded-lg shadow-sm border overflow-hidden" style={{ height: '600px' }}>
                <AIAssistant />
              </div>
            )}

            {activeTab === 'reminders' && (
              <div className="bg-white rounded-lg shadow-sm border">
                <MedicineReminders />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}