/**
 * useWebRTC Hook
 *
 * Full WebRTC lifecycle: peer connection, SDP negotiation via signaling
 * server polling, ICE candidate relay, data channel setup.
 *
 * Flow:
 *   Initiator (P1): poll for P2 join → createOffer → sendOffer → poll for answer → handleAnswer → exchange ICE
 *   Joiner   (P2): poll for offer → handleOffer → createAnswer → sendAnswer → exchange ICE
 *
 * Polling: sequential setTimeout chain (~1.5 s), stops once data channel is open.
 * ICE candidates: only increments processed counter for successfully added candidates.
 * SDP: local offerSent/answerSent flags prevent duplicate creation.
 */

import { useState, useCallback, useEffect, useRef } from 'react'
import {
  parseIceServers,
  createPeerConnection,
  createGameDataChannel,
  setupDataChannelHandlers,
  monitorConnectionState,
  closePeerConnection,
  createOffer,
  createAnswer,
  handleOffer,
  handleAnswer,
  addIceCandidate,
} from '@/networking/webrtc'
import type { SignalingClient } from '@/networking/signalingClient'

export type WebRTCConnectionState = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error'

export interface UseWebRTCOptions {
  /** Set to false to skip initialization (e.g. solo mode) */
  enabled?: boolean
  gameToken: string
  playerId: string
  isInitiator: boolean
  signalingClient: SignalingClient
  onDataChannelReady?: (channel: RTCDataChannel) => void
  onDataChannelMessage?: (message: string) => void
  onConnectionStateChange?: (state: WebRTCConnectionState) => void
  onError?: (error: Error) => void
}

export interface UseWebRTCReturn {
  connection: RTCPeerConnection | null
  dataChannel: RTCDataChannel | null
  connectionState: WebRTCConnectionState
  error: Error | null
  disconnect: () => void
  sendMessage: (message: Record<string, any>) => boolean
}

const POLL_INTERVAL_MS = 1500
const RECONNECT_ATTEMPTS = 3
const RECONNECT_DELAYS = [1000, 2000, 4000]

export function useWebRTC(options: UseWebRTCOptions): UseWebRTCReturn {
  const {
    enabled = true,
    gameToken,
    playerId,
    isInitiator,
    signalingClient,
  } = options

  const [connection, setConnection] = useState<RTCPeerConnection | null>(null)
  const [dataChannel, setDataChannel] = useState<RTCDataChannel | null>(null)
  const [connectionState, setConnectionState] = useState<WebRTCConnectionState>('idle')
  const [error, setError] = useState<Error | null>(null)

  // ── Stable callback refs (avoids stale closures) ──────────────
  const onDataChannelReadyRef = useRef(options.onDataChannelReady)
  const onDataChannelMessageRef = useRef(options.onDataChannelMessage)
  const onConnectionStateChangeRef = useRef(options.onConnectionStateChange)
  const onErrorRef = useRef(options.onError)

  useEffect(() => { onDataChannelReadyRef.current = options.onDataChannelReady }, [options.onDataChannelReady])
  useEffect(() => { onDataChannelMessageRef.current = options.onDataChannelMessage }, [options.onDataChannelMessage])
  useEffect(() => { onConnectionStateChangeRef.current = options.onConnectionStateChange }, [options.onConnectionStateChange])
  useEffect(() => { onErrorRef.current = options.onError }, [options.onError])

  const reconnectAttemptsRef = useRef(0)
  const cleanupFnsRef = useRef<(() => void)[]>([])
  const pollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const processedIceCandidatesRef = useRef(0)
  const isNegotiatingRef = useRef(false)
  const pcRef = useRef<RTCPeerConnection | null>(null)
  const stoppedRef = useRef(false) // prevents scheduling more polls after cleanup

  // ── Stop polling ──────────────────────────────────────────────
  const stopPolling = useCallback(() => {
    if (pollTimeoutRef.current) {
      clearTimeout(pollTimeoutRef.current)
      pollTimeoutRef.current = null
    }
    stoppedRef.current = true
  }, [])

  // ── Setup data channel handlers ───────────────────────────────
  const setUpDataChannel = useCallback(
    (dc: RTCDataChannel) => {
      setDataChannel(dc)

      setupDataChannelHandlers(dc, {
        onOpen: () => {
          stopPolling()
          onDataChannelReadyRef.current?.(dc)
        },
        onClose: () => {
          setDataChannel(null)
        },
        onMessage: (data: string) => {
          onDataChannelMessageRef.current?.(data)
        },
        onError: (event: Event) => {
          const err = new Error(`Data channel error: ${event.type}`)
          setError(err)
          onErrorRef.current?.(err)
        },
      })
    },
    [stopPolling],
  )

  // ── Send message through data channel (returns success bool) ──
  const sendMessage = useCallback(
    (message: Record<string, any>): boolean => {
      if (!dataChannel || dataChannel.readyState !== 'open') {
        console.warn('useWebRTC.sendMessage: data channel not ready')
        return false
      }
      try {
        dataChannel.send(JSON.stringify(message))
        return true
      } catch (err) {
        console.error('useWebRTC.sendMessage failed:', err)
        return false
      }
    },
    [dataChannel],
  )

  // ── Disconnect and cleanup ────────────────────────────────────
  const disconnect = useCallback(() => {
    stopPolling()

    if (pcRef.current) {
      closePeerConnection(pcRef.current)
      pcRef.current = null
      setConnection(null)
    }

    if (dataChannel) {
      dataChannel.close()
      setDataChannel(null)
    }

    cleanupFnsRef.current.forEach(fn => fn())
    cleanupFnsRef.current = []
    processedIceCandidatesRef.current = 0
    isNegotiatingRef.current = false

    setConnectionState('idle')
    setError(null)
  }, [dataChannel, stopPolling])

  // ── Main initialization ───────────────────────────────────────
  const initializePeerConnection = useCallback(async () => {
    if (isNegotiatingRef.current) return
    isNegotiatingRef.current = true
    stoppedRef.current = false

    try {
      setConnectionState('connecting')
      onConnectionStateChangeRef.current?.('connecting')

      // Parse ICE servers
      const iceServerString = import.meta.env.VITE_STUN_SERVERS || ''
      const iceServers = parseIceServers(iceServerString)

      // Create peer connection
      const pc = createPeerConnection(iceServers)
      pcRef.current = pc
      setConnection(pc)

      // ICE candidate handler — send to relay
      pc.onicecandidate = event => {
        if (event.candidate) {
          signalingClient
            .sendIceCandidate(
              gameToken,
              event.candidate.candidate,
              event.candidate.sdpMLineIndex ?? 0,
            )
            .catch(err => console.warn('Failed to send ICE candidate:', err))
        }
      }

      // Connection state monitoring
      const cleanup = monitorConnectionState(pc, {
        onConnected: () => {
          setConnectionState('connected')
          onConnectionStateChangeRef.current?.('connected')
          reconnectAttemptsRef.current = 0
          stopPolling()
        },
        onDisconnected: () => {
          setConnectionState('disconnected')
          onConnectionStateChangeRef.current?.('disconnected')
        },
        onFailed: () => {
          setConnectionState('error')
          onConnectionStateChangeRef.current?.('error')
          const err = new Error('Peer connection failed')
          setError(err)
          onErrorRef.current?.(err)
        },
      })
      cleanupFnsRef.current.push(cleanup)

      // Data channel setup
      if (isInitiator) {
        const dc = createGameDataChannel(pc)
        setUpDataChannel(dc)
      } else {
        pc.ondatachannel = event => {
          setUpDataChannel(event.channel)
        }
      }

      // ── Start signaling polling (sequential setTimeout chain) ─
      processedIceCandidatesRef.current = 0
      let offerSent = false
      let answerSent = false
      let remoteDescriptionSet = false
      const pendingIceCandidates: Array<{ candidate: string; sdpMLineIndex: number }> = []

      const scheduleNextPoll = () => {
        if (stoppedRef.current) return
        pollTimeoutRef.current = setTimeout(poll, POLL_INTERVAL_MS)
      }

      const poll = async () => {
        if (stoppedRef.current) return

        try {
          const status = await signalingClient.getGameStatus(gameToken)

          // ── Process ICE candidates from opponent ────────────
          if (status.iceCandidates && status.iceCandidates.length > processedIceCandidatesRef.current) {
            const newCandidates = status.iceCandidates.slice(processedIceCandidatesRef.current)

            if (remoteDescriptionSet) {
              // Remote description is set — add candidates directly
              // First drain any pending candidates from before remote desc was set
              while (pendingIceCandidates.length > 0) {
                const pending = pendingIceCandidates.shift()!
                try {
                  await addIceCandidate(pc, pending.candidate, pending.sdpMLineIndex)
                } catch (err) {
                  console.warn('Failed to add buffered ICE candidate:', err)
                }
              }

              let successCount = 0
              for (const c of newCandidates) {
                try {
                  await addIceCandidate(pc, c.candidate, c.sdpMLineIndex)
                  successCount++
                } catch (err) {
                  console.warn('Failed to add ICE candidate, will retry:', err)
                  break // Stop processing; retry remaining on next poll
                }
              }
              processedIceCandidatesRef.current += successCount
            } else {
              // Remote description not set yet — buffer candidates for later
              for (const c of newCandidates) {
                pendingIceCandidates.push({ candidate: c.candidate, sdpMLineIndex: c.sdpMLineIndex })
              }
              processedIceCandidatesRef.current = status.iceCandidates.length
            }
          }

          // ── SDP negotiation ─────────────────────────────────
          if (isInitiator) {
            // P1: Wait for P2 to join, then create and send offer
            if (!status.isReady) {
              scheduleNextPoll()
              return
            }

            if (!offerSent && !status.sdpOffer) {
              // P2 joined but no offer sent yet — create and send
              const sdp = await createOffer(pc)
              await signalingClient.sendOffer(gameToken, sdp)
              offerSent = true
              scheduleNextPoll()
              return
            }

            // Offer sent — wait for answer
            if (status.sdpAnswer && !remoteDescriptionSet) {
              await handleAnswer(pc, status.sdpAnswer)
              remoteDescriptionSet = true

              // Drain buffered ICE candidates
              while (pendingIceCandidates.length > 0) {
                const pending = pendingIceCandidates.shift()!
                try {
                  await addIceCandidate(pc, pending.candidate, pending.sdpMLineIndex)
                } catch (err) {
                  console.warn('Failed to add buffered ICE candidate:', err)
                }
              }
            }
          } else {
            // P2: Wait for offer to appear
            if (!status.sdpOffer) {
              scheduleNextPoll()
              return
            }

            if (!answerSent && !status.sdpAnswer) {
              // Offer available — set remote, create and send answer
              await handleOffer(pc, status.sdpOffer)
              remoteDescriptionSet = true

              // Drain buffered ICE candidates
              while (pendingIceCandidates.length > 0) {
                const pending = pendingIceCandidates.shift()!
                try {
                  await addIceCandidate(pc, pending.candidate, pending.sdpMLineIndex)
                } catch (err) {
                  console.warn('Failed to add buffered ICE candidate:', err)
                }
              }

              const sdp = await createAnswer(pc)
              await signalingClient.sendAnswer(gameToken, sdp)
              answerSent = true
            }
          }
        } catch (err) {
          console.warn('Signaling poll error:', err)
        }

        scheduleNextPoll()
      }

      // Run first poll immediately
      poll()
      cleanupFnsRef.current.push(stopPolling)
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      setConnectionState('error')
      onConnectionStateChangeRef.current?.('error')
      setError(error)
      onErrorRef.current?.(error)

      // Exponential backoff reconnection
      if (reconnectAttemptsRef.current < RECONNECT_ATTEMPTS) {
        const delay = RECONNECT_DELAYS[reconnectAttemptsRef.current]
        reconnectAttemptsRef.current++
        isNegotiatingRef.current = false
        setTimeout(() => initializePeerConnection(), delay)
      }
    }
  }, [
    gameToken,
    playerId,
    isInitiator,
    signalingClient,
    setUpDataChannel,
    stopPolling,
  ])

  // Initialize on mount (only when enabled)
  useEffect(() => {
    if (!enabled) return
    initializePeerConnection()
    return () => disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, gameToken, playerId, isInitiator])

  return {
    connection,
    dataChannel,
    connectionState,
    error,
    disconnect,
    sendMessage,
  }
}
