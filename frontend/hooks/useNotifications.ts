'use client'

import { useEffect } from 'react'
import { useSocket } from './useSocket'
import { toast } from 'react-hot-toast'

export const useNotifications = () => {
  const socket = useSocket()

  useEffect(() => {
    if (socket) {
      socket.on('notification', (data: {
        title: string
        message: string
        type: 'success' | 'error' | 'info' | 'warning'
      }) => {
        toast[data.type](data.message, {
          position: 'top-right',
          duration: 5000
        })
      })

      socket.on('new-message', (message: any) => {
        toast.success(`New message from ${message.sender.name}`, {
          position: 'top-right'
        })
      })

      return () => {
        socket.off('notification')
        socket.off('new-message')
      }
    }
  }, [socket])
}