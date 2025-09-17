'use client'

import { useEffect, useRef, useState } from 'react'
import { useSocket } from '@/hooks/useSocket'
import { Button } from '@/components/ui/Button'
import { Mic, MicOff, Video, VideoOff, Phone, PhoneOff } from 'lucide-react'

interface VideoCallProps {
  appointmentId: string
  isDoctor: boolean
}

export default function VideoCall({ appointmentId, isDoctor }: VideoCallProps) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  const [peerConnection, setPeerConnection] = useState<RTCPeerConnection | null>(null)
  const [isCallActive, setIsCallActive] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [isVideoEnabled, setIsVideoEnabled] = useState(true)

  const localVideoRef = useRef<HTMLVideoElement>(null)
  const remoteVideoRef = useRef<HTMLVideoElement>(null)
  const socket = useSocket()

  const iceServers = [
    { urls: 'stun:stun.l.google.com:19302' },
    // Add TURN servers for production
  ]

  useEffect(() => {
    if (socket) {
      socket.emit('join-appointment', appointmentId)

      socket.on('webrtc-offer', handleReceiveOffer)
      socket.on('webrtc-answer', handleReceiveAnswer)
      socket.on('webrtc-ice-candidate', handleReceiveIceCandidate)

      return () => {
        socket.off('webrtc-offer')
        socket.off('webrtc-answer')
        socket.off('webrtc-ice-candidate')
      }
    }
  }, [socket, appointmentId])

  const startCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      })

      setLocalStream(stream)
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream
      }

      const pc = new RTCPeerConnection({ iceServers })
      setPeerConnection(pc)

      // Add local stream to peer connection
      stream.getTracks().forEach(track => {
        pc.addTrack(track, stream)
      })

      // Handle remote stream
      pc.ontrack = (event) => {
        const [remoteStream] = event.streams
        setRemoteStream(remoteStream)
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = remoteStream
        }
      }

      // Handle ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate && socket) {
          socket.emit('webrtc-ice-candidate', {
            appointmentId,
            candidate: event.candidate
          })
        }
      }

      setIsCallActive(true)

      // If doctor, create offer
      if (isDoctor) {
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        
        if (socket) {
          socket.emit('webrtc-offer', {
            appointmentId,
            offer
          })
        }
      }

    } catch (error) {
      console.error('Error starting call:', error)
    }
  }

  const handleReceiveOffer = async (data: { from: string, offer: RTCSessionDescriptionInit }) => {
    if (!peerConnection) return

    await peerConnection.setRemoteDescription(data.offer)
    const answer = await peerConnection.createAnswer()
    await peerConnection.setLocalDescription(answer)

    if (socket) {
      socket.emit('webrtc-answer', {
        appointmentId,
        answer
      })
    }
  }

  const handleReceiveAnswer = async (data: { from: string, answer: RTCSessionDescriptionInit }) => {
    if (!peerConnection) return
    await peerConnection.setRemoteDescription(data.answer)
  }

  const handleReceiveIceCandidate = async (data: { from: string, candidate: RTCIceCandidate }) => {
    if (!peerConnection) return
    await peerConnection.addIceCandidate(data.candidate)
  }

  const toggleMute = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach(track => {
        track.enabled = isMuted
      })
      setIsMuted(!isMuted)
    }
  }

  const toggleVideo = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach(track => {
        track.enabled = !isVideoEnabled
      })
      setIsVideoEnabled(!isVideoEnabled)
    }
  }

  const endCall = () => {
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop())
    }
    if (peerConnection) {
      peerConnection.close()
    }
    setLocalStream(null)
    setRemoteStream(null)
    setPeerConnection(null)
    setIsCallActive(false)
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 grid grid-cols-2 gap-4 p-4">
        {/* Remote Video */}
        <div className="relative bg-gray-900 rounded-lg overflow-hidden">
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-2 left-2 text-white text-sm">
            Remote
          </div>
        </div>

        {/* Local Video */}
        <div className="relative bg-gray-900 rounded-lg overflow-hidden">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-2 left-2 text-white text-sm">
            You
          </div>
        </div>
      </div>

      {/* Call Controls */}
      <div className="p-4 bg-gray-100 flex justify-center space-x-4">
        {!isCallActive ? (
          <Button onClick={startCall} className="bg-green-600 hover:bg-green-700">
            <Phone className="w-5 h-5 mr-2" />
            Start Call
          </Button>
        ) : (
          <>
            <Button
              onClick={toggleMute}
              variant={isMuted ? 'primary' : 'outline'}
            >
              {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </Button>
            
            <Button
              onClick={toggleVideo}
              variant={!isVideoEnabled ? 'primary' : 'outline'}
            >
              {!isVideoEnabled ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
            </Button>
            
            <Button
              onClick={endCall}
              className="bg-red-600 hover:bg-red-700"
            >
              <PhoneOff className="w-5 h-5" />
            </Button>
          </>
        )}
      </div>
    </div>
  )
}