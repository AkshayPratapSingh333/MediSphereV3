import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import DoctorDashboard from '@/components/Dashboard/DoctorDashboard'

export default async function DoctorPage() {
  const session = await getServerSession(authOptions)
  
  if (!session || session.user.role !== 'DOCTOR') {
    redirect('/auth/signin')
  }

  return <DoctorDashboard />
}