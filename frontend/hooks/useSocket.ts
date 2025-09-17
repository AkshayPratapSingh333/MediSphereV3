'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { io, Socket } from 'socket.io-client'

export const useSocket = () => {
  const [socket, setSocket] = useState<Socket | null>(null)
  const { data: session } = useSession()

  useEffect(() => {
    if (session?.accessToken) {
      const newSocket = io(process.env.NEXT_PUBLIC_SOCKET_URL!, {
        auth: {
          token: session.accessToken
        }
      })

      newSocket.on('connect', () => {
        console.log('Connected to socket server')
      })

      newSocket.on('disconnect', () => {
        console.log('Disconnected from socket server')
      })

      setSocket(newSocket)

      return () => {
        newSocket.close()
      }
    }
  }, [session?.accessToken])

  return socket
}