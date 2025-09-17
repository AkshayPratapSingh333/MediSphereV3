'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Search, User, Calendar, FileText, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { debounce } from '@/lib/utils'

interface SearchResult {
  id: string
  title: string
  subtitle: string
  type: 'doctor' | 'appointment' | 'report'
  url: string
}

export default function GlobalSearch() {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const { data: session } = useSession()

  const debouncedSearch = debounce(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([])
      return
    }

    setLoading(true)
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`, {
        headers: {
          'Authorization': `Bearer ${session?.accessToken}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setResults(data)
      }
    } catch (error) {
      console.error('Search error:', error)
    } finally {
      setLoading(false)
    }
  }, 300)

  useEffect(() => {
    debouncedSearch(query)
  }, [query])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setIsOpen(true)
      }
      if (e.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  const getIcon = (type: string) => {
    switch (type) {
      case 'doctor': return <User className="h-4 w-4 text-blue-600" />
      case 'appointment': return <Calendar className="h-4 w-4 text-green-600" />
      case 'report': return <FileText className="h-4 w-4 text-purple-600" />
      default: return <Search className="h-4 w-4 text-gray-600" />
    }
  }

  const handleResultClick = (result: SearchResult) => {
    window.location.href = result.url
    setIsOpen(false)
    setQuery('')
  }

  return (
    <>
      {/* Search Trigger */}
      <div className="relative">
        <Input
          placeholder="Search... (Ctrl+/)"
          className="pr-10 cursor-pointer"
          onClick={() => setIsOpen(true)}
          readOnly
        />
        <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
      </div>

      {/* Search Modal */}
      <Modal
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false)
          setQuery('')
          setResults([])
        }}
        title="Search"
      >
        <div className="space-y-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search doctors, appointments, reports..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-10"
              autoFocus
            />
            {loading && (
              <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 animate-spin" />
            )}
          </div>

          {/* Search Results */}
          <div className="max-h-96 overflow-y-auto">
            {query && results.length === 0 && !loading && (
              <div className="text-center py-8 text-gray-500">
                <Search className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No results found for "{query}"</p>
              </div>
            )}

            {results.length > 0 && (
              <div className="space-y-2">
                {results.map((result) => (
                  <button
                    key={result.id}
                    onClick={() => handleResultClick(result)}
                    className="w-full p-3 text-left hover:bg-gray-50 rounded-lg border border-transparent hover:border-gray-200 transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      {getIcon(result.type)}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {result.title}
                        </p>
                        <p className="text-sm text-gray-600 truncate">
                          {result.subtitle}
                        </p>
                      </div>
                      <div className="capitalize text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        {result.type}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search Tips */}
          {!query && (
            <div className="text-sm text-gray-500 space-y-2">
              <p className="font-medium">Quick tips:</p>
              <ul className="space-y-1">
                <li>• Search for doctors by name or specialization</li>
                <li>• Find appointments by date or doctor name</li>
                <li>• Look up medical reports by title</li>
              </ul>
            </div>
          )}
        </div>
      </Modal>
    </>
  )
}