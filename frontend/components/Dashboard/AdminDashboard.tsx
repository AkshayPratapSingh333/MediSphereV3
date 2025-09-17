'use client'

import { useSession } from 'next-auth/react'
import DoctorManagement from '@/components/Admin/DoctorManagement'
import PatientManagement from '@/components/Admin/PatientManagement'
import SystemMetrics from '@/components/Admin/SystemMetrics'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs'

export default function AdminDashboard() {
  const { data: session } = useSession()

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">
            Welcome back, {session?.user?.name}! Manage your healthcare platform.
          </p>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-[400px]">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="doctors">Doctors</TabsTrigger>
            <TabsTrigger value="patients">Patients</TabsTrigger>
            <TabsTrigger value="metrics">Metrics</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <SystemMetrics />
          </TabsContent>

          <TabsContent value="doctors" className="space-y-6">
            <DoctorManagement />
          </TabsContent>

          <TabsContent value="patients" className="space-y-6">
            <PatientManagement />
          </TabsContent>

          <TabsContent value="metrics" className="space-y-6">
            <SystemMetrics />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}