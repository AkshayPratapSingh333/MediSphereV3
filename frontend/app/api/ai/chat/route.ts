import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const message = formData.get('message') as string
    const type = formData.get('type') as string
    const file = formData.get('file') as File

    const apiFormData = new FormData()
    apiFormData.append('message', message)
    apiFormData.append('type', type)
    apiFormData.append('userId', session.user.id)
    apiFormData.append('language', session.user.language || 'en')
    
    if (file) {
      apiFormData.append('file', file)
    }

    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/ai/chat`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.accessToken}`
      },
      body: apiFormData
    })

    const data = await response.json()
    
    return NextResponse.json(data)
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    )
  }
}