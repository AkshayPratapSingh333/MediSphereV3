'use client'
import { Heart, Users, Award, Globe, CheckCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import Link from 'next/link'

export default function AboutPage() {
  const features = [
    {
      icon: Heart,
      title: "Healthcare Excellence",
      description: "We provide world-class healthcare services with cutting-edge technology and compassionate care."
    },
    {
      icon: Users,
      title: "Expert Doctors",
      description: "Our platform connects you with certified and experienced medical professionals across all specialties."
    },
    {
      icon: Award,
      title: "Quality Assurance",
      description: "We maintain the highest standards of medical care and patient safety in all our services."
    },
    {
      icon: Globe,
      title: "Global Reach",
      description: "Access healthcare services from anywhere in the world with our telemedicine platform."
    }
  ]

  const stats = [
    { label: "Patients Served", value: "50,000+" },
    { label: "Qualified Doctors", value: "1,000+" },
    { label: "Countries", value: "25+" },
    { label: "Years of Excellence", value: "10+" }
  ]

  const team = [
    {
      name: "Dr. Sarah Johnson",
      role: "Chief Medical Officer",
      description: "Leading healthcare innovation with 20+ years of experience in telemedicine."
    },
    {
      name: "John Smith",
      role: "CEO & Founder",
      description: "Passionate about making healthcare accessible to everyone through technology."
    },
    {
      name: "Dr. Michael Chen",
      role: "Head of AI Research",
      description: "Pioneering AI-driven medical diagnosis and treatment recommendations."
    }
  ]

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              About MediSphere
            </h1>
            <p className="text-xl md:text-2xl text-blue-100 max-w-3xl mx-auto">
              Revolutionizing healthcare through technology, compassion, and innovation
            </p>
          </div>
        </div>
      </div>

      {/* Mission Section */}
      <div className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
              Our Mission
            </h2>
            <p className="text-xl text-gray-600 max-w-4xl mx-auto">
              To democratize healthcare by providing accessible, affordable, and high-quality medical services 
              through innovative technology. We believe everyone deserves access to expert medical care, 
              regardless of their location or circumstances.
            </p>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="text-center p-6 bg-white rounded-lg shadow-sm">
                <feature.icon className="w-12 h-12 text-blue-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  {feature.title}
                </h3>
                <p className="text-gray-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="py-20 bg-blue-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
              Our Impact
            </h2>
            <p className="text-xl text-blue-100">
              Numbers that reflect our commitment to healthcare excellence
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl md:text-5xl font-bold text-white mb-2">
                  {stat.value}
                </div>
                <div className="text-blue-100 text-lg">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Team Section */}
      <div className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">Meet Our Leadership</h2>
            <p className="text-xl text-gray-600">Experienced professionals dedicated to transforming healthcare</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {team.map((member, index) => (
              <div key={index} className="text-center p-6 bg-gray-50 rounded-lg">
                <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="w-12 h-12 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{member.name}</h3>
                <p className="text-blue-600 font-medium mb-3">{member.role}</p>
                <p className="text-gray-600">{member.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Values Section */}
      <div className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
              Our Values
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                title: "Patient-Centered Care",
                description: "Every decision we make prioritizes patient welfare and satisfaction"
              },
              {
                title: "Innovation & Technology",
                description: "We leverage cutting-edge technology to improve healthcare outcomes"
              },
              {
                title: "Accessibility",
                description: "Making quality healthcare accessible to everyone, everywhere"
              },
              {
                title: "Privacy & Security",
                description: "Protecting patient data with the highest security standards"
              },
              {
                title: "Professional Excellence",
                description: "Maintaining the highest standards in medical practice and service"
              },
              {
                title: "Continuous Improvement",
                description: "Always striving to enhance our services and patient experience"
              }
            ].map((value, index) => (
              <div key={index} className="p-6 bg-white rounded-lg shadow-sm">
                <CheckCircle className="w-8 h-8 text-green-500 mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  {value.title}
                </h3>
                <p className="text-gray-600">
                  {value.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-20 bg-blue-600">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
            Ready to Experience Better Healthcare?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Join thousands of patients who trust MediSphere for their healthcare needs
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/auth/signup">
              <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                Get Started Today
              </Button>
            </Link>
            <Link href="/contact">
              <Button size="lg" variant="outline" className="w-full sm:w-auto text-white border-white hover:bg-white hover:text-blue-600">
                Contact Us
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}