'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { FileText, Download, Eye, Share, Trash2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import ReportUpload from './ReportUpload'
import { toast } from 'react-hot-toast'

interface MedicalReport {
  id: string
  title: string
  description?: string
  fileUrl: string
  fileType: string
  fileSize: number
  uploadedAt: string
  isShared: boolean
}

export default function ReportsList() {
  const [reports, setReports] = useState<MedicalReport[]>([])
  const [filteredReports, setFilteredReports] = useState<MedicalReport[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [loading, setLoading] = useState(true)
  const { data: session } = useSession()

  useEffect(() => {
    fetchReports()
  }, [])

  useEffect(() => {
    filterReports()
  }, [reports, searchQuery])

  const fetchReports = async () => {
    try {
      const response = await fetch('/api/reports', {
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setReports(data)
      }
    } catch (error) {
      console.error('Error fetching reports:', error)
    } finally {
      setLoading(false)
    }
  }

  const filterReports = () => {
    let filtered = reports

    if (searchQuery) {
      filtered = filtered.filter(report =>
        report.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        report.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    setFilteredReports(filtered)
  }

  const downloadReport = async (reportId: string, title: string) => {
    try {
      const response = await fetch(`/api/reports/${reportId}/download`, {
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })
      
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = title
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.URL.revokeObjectURL(url)
      }
    } catch (error) {
      toast.error('Failed to download report')
    }
  }

  const shareReport = async (reportId: string) => {
    try {
      const response = await fetch(`/api/reports/${reportId}/share`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })
      
      if (response.ok) {
        toast.success('Report shared successfully!')
        fetchReports()
      }
    } catch (error) {
      toast.error('Failed to share report')
    }
  }

  const deleteReport = async (reportId: string) => {
    if (!confirm('Are you sure you want to delete this report?')) return

    try {
      const response = await fetch(`/api/reports/${reportId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })
      
      if (response.ok) {
        toast.success('Report deleted successfully!')
        fetchReports()
      }
    } catch (error) {
      toast.error('Failed to delete report')
    }
  }

  const getFileIcon = (fileType: string) => {
    if (fileType.includes('pdf')) return '📄'
    if (fileType.includes('image')) return '🖼️'
    if (fileType.includes('word')) return '📝'
    return '📋'
  }

  if (loading) {
    return <div className="flex justify-center p-8">Loading reports...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold text-gray-900 mb-4 sm:mb-0">Medical Reports</h2>
        <Button onClick={() => setShowUploadModal(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Upload Report
        </Button>
      </div>

      {/* Search */}
      <div className="max-w-md">
        <Input
          placeholder="Search reports..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Reports Grid */}
      {filteredReports.length === 0 ? (
        <div className="text-center py-12">
          <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p className="text-gray-500 mb-4">
            {reports.length === 0 ? 'No reports uploaded yet' : 'No reports match your search'}
          </p>
          {reports.length === 0 && (
            <Button onClick={() => setShowUploadModal(true)}>
              Upload Your First Report
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredReports.map((report) => (
            <div key={report.id} className="bg-white border rounded-lg p-6 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">{getFileIcon(report.fileType)}</span>
                  <div>
                    <h3 className="font-semibold text-gray-900 truncate">{report.title}</h3>
                    <p className="text-sm text-gray-500">
                      {new Date(report.uploadedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {report.isShared && (
                  <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                    Shared
                  </span>
                )}
              </div>

              {report.description && (
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">{report.description}</p>
              )}

              <div className="text-xs text-gray-500 mb-4">
                Size: {(report.fileSize / 1024 / 1024).toFixed(2)} MB
              </div>

              <div className="flex space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => downloadReport(report.id, report.title)}
                  className="flex-1"
                >
                  <Download className="w-3 h-3 mr-1" />
                  Download
                </Button>
                
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => shareReport(report.id)}
                >
                  <Share className="w-3 h-3" />
                </Button>
                
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => deleteReport(report.id)}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      <Modal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        title="Upload Medical Reports"
        size="lg"
      >
        <ReportUpload
          onUploadComplete={() => {
            setShowUploadModal(false)
            fetchReports()
          }}
        />
      </Modal>
    </div>
  )
}