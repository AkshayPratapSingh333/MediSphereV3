'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X, Home, Calendar, Bot, FileText, User } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

interface NavItem {
  href: string
  label: string
  icon: React.ElementType
}

const patientNavItems: NavItem[] = [
  { href: '/patient', label: 'Dashboard', icon: Home },
  { href: '/patient/appointments', label: 'Appointments', icon: Calendar },
  { href: '/patient/ai-assistant', label: 'AI Assistant', icon: Bot },
  { href: '/patient/reports', label: 'Reports', icon: FileText },
  { href: '/patient/profile', label: 'Profile', icon: User },
]

const doctorNavItems: NavItem[] = [
  { href: '/doctor', label: 'Dashboard', icon: Home },
  { href: '/doctor/appointments', label: 'Appointments', icon: Calendar },
  { href: '/doctor/schedule', label: 'Schedule', icon: Calendar },
  { href: '/doctor/patients', label: 'Patients', icon: User },
  { href: '/doctor/profile', label: 'Profile', icon: User },
]

interface MobileNavProps {
  userRole: 'PATIENT' | 'DOCTOR' | 'ADMIN'
}

export default function MobileNav({ userRole }: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false)
  const pathname = usePathname()

  const navItems = userRole === 'PATIENT' ? patientNavItems : doctorNavItems

  return (
    <>
      {/* Mobile menu button */}
      <div className="md:hidden fixed top-4 left-4 z-50">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsOpen(!isOpen)}
          className="bg-white shadow-md"
        >
          {isOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </Button>
      </div>

      {/* Mobile menu overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Mobile menu */}
      <nav className={cn(
        'fixed top-0 left-0 h-full w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out z-50 md:hidden',
        isOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="p-6 border-b">
          <h2 className="text-lg font-semibold text-gray-900">
            {userRole === 'PATIENT' ? 'Patient Portal' : 'Doctor Portal'}
          </h2>
        </div>

        <div className="py-4">
          {navItems.map((item) => {
            const IconComponent = item.icon
            const isActive = pathname === item.href

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={cn(
                  'flex items-center px-6 py-3 text-gray-700 hover:bg-gray-100 transition-colors',
                  isActive && 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                )}
              >
                <IconComponent className="h-5 w-5 mr-3" />
                {item.label}
              </Link>
            )
          })}
        </div>
      </nav>
    </>
  )
}