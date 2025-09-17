import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import PatientDashboard from '@/components/Dashboard/PatientDashboard'

export default async function PatientPage() {
  const session = await getServerSession(authOptions)
  
  if (!session || session.user.role !== 'PATIENT') {
    redirect('/auth/signin')
  }

  return <PatientDashboard />
}