'use client'
import { useState } from 'react'
import { Mail, Phone, MapPin, Clock, Send, CheckCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import Link from 'next/link'
export default function ContactPage() {
  const faqs = [
    {
      question: "Can I get a prescription online?",
      answer: "Yes, our licensed doctors can prescribe medications during online consultations."
    }
  ];

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    phone: '',
    inquiry_type: 'general'
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setSubmitted(true);
      setLoading(false);
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white py-20">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl font-bold mb-4">Contact Us</h1>
          <p className="text-xl mb-8">We're here to help you with any questions about MediSphere, appointments, or technical support.</p>
        </div>
      </div>
      <div className="max-w-5xl mx-auto py-16 px-4">
        <div className="grid md:grid-cols-2 gap-12">
          <div>
            <h2 className="text-2xl font-bold mb-6 text-blue-700">Send a Message</h2>
            {submitted ? (
              <div className="text-center py-12">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-2xl font-semibold text-gray-900 mb-2">Message Sent!</h3>
                <p className="text-gray-600 mb-6">Thank you for contacting us. We'll get back to you soon.</p>
                <Button onClick={() => setSubmitted(false)}>Send Another</Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <Input name="name" value={formData.name} onChange={handleChange} required placeholder="Your Name" />
                <Input name="email" value={formData.email} onChange={handleChange} required type="email" placeholder="Your Email" />
                <Input name="subject" value={formData.subject} onChange={handleChange} required placeholder="Subject" />
                <textarea name="message" value={formData.message} onChange={handleChange} required rows={5} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Your Message" />
                <Button type="submit" size="lg" disabled={loading}>
                  {loading ? <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></span> : <Send className="w-4 h-4 mr-2" />}
                  Send Message
                </Button>
              </form>
            )}
          </div>
          <div>
            <h2 className="text-2xl font-bold mb-6 text-blue-700">General Details</h2>
            <div className="space-y-6">
              <div className="flex items-center space-x-3">
                <Phone className="w-6 h-6 text-blue-600" />
                <span className="text-gray-700">+1 (555) 123-4567</span>
              </div>
              <div className="flex items-center space-x-3">
                <Mail className="w-6 h-6 text-blue-600" />
                <span className="text-gray-700">support@medisphere.com</span>
              </div>
              <div className="flex items-center space-x-3">
                <MapPin className="w-6 h-6 text-blue-600" />
                <span className="text-gray-700">123 Healthcare Ave, Medical City, MC 12345</span>
              </div>
              <div className="flex items-center space-x-3">
                <Clock className="w-6 h-6 text-blue-600" />
                <span className="text-gray-700">Mon-Fri: 8am - 8pm</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Map Section (Placeholder) */}
      <div className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Visit Our Office
            </h2>
            <p className="text-lg text-gray-600">
              We'd love to meet you in person
            </p>
          </div>
          
          <div className="bg-gray-200 h-96 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">Interactive map would be here</p>
              <p className="text-sm text-gray-400">123 Healthcare Ave, Medical City, MC 12345</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}