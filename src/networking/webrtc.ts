/**
 * WebRTC Utilities
 * 
 * Helpers for RTCPeerConnection setup and management
 */

/**
 * ICE server configuration
 */
export interface IceServerConfig {
  urls: string[]
  username?: string
  credential?: string
}

/**
 * Parse STUN/TURN server URLs from environment.
 * Format: "stun:server1.com:19302,stun:server2.com:19302"
 * URLs are already properly formatted — just wrap each in a server config.
 */
export function parseIceServers(serverString: string): RTCIceServer[] {
  if (!serverString) return []

  return serverString
    .split(',')
    .map(s => s.trim())
    .filter(s => s.startsWith('stun:') || s.startsWith('turn:') || s.startsWith('turns:'))
    .map(s => ({ urls: [s] }) as RTCIceServer)
}

/**
 * Create RTCPeerConnection with configured ICE servers
 */
export function createPeerConnection(iceServers: RTCIceServer[]): RTCPeerConnection {
  const config: RTCConfiguration = {
    iceServers,
    bundlePolicy: 'max-bundle',
    rtcpMuxPolicy: 'require',
  }

  return new RTCPeerConnection(config)
}

/**
 * Create reliable data channel for game messages
 */
export function createGameDataChannel(peerConnection: RTCPeerConnection): RTCDataChannel {
  return peerConnection.createDataChannel('gameState', {
    ordered: true, // Messages in order
    maxRetransmits: 5, // Retry up to 5 times
  })
}

/**
 * Setup data channel event handlers
 */
export function setupDataChannelHandlers(
  channel: RTCDataChannel,
  handlers: {
    onOpen?: () => void
    onClose?: () => void
    onMessage?: (data: string) => void
    onError?: (error: Event) => void
  },
): void {
  if (handlers.onOpen) {
    channel.onopen = handlers.onOpen
  }

  if (handlers.onClose) {
    channel.onclose = handlers.onClose
  }

  if (handlers.onMessage) {
    channel.onmessage = event => {
      handlers.onMessage?.(event.data as string)
    }
  }

  if (handlers.onError) {
    channel.onerror = handlers.onError
  }
}

/**
 * Send message through data channel
 */
export function sendDataChannelMessage(channel: RTCDataChannel, message: Record<string, any>): void {
  if (channel.readyState !== 'open') {
    throw new Error('Data channel is not open')
  }

  channel.send(JSON.stringify(message))
}

/**
 * Data channel state checker
 */
export function isDataChannelReady(channel: RTCDataChannel): boolean {
  return channel.readyState === 'open'
}

/**
 * Get peer connection state
 */
export function getPeerConnectionState(peerConnection: RTCPeerConnection): {
  connectionState: RTCPeerConnectionState
  iceConnectionState: RTCIceConnectionState
  iceGatheringState: RTCIceGatheringState
  signalingState: RTCSignalingState
} {
  return {
    connectionState: peerConnection.connectionState,
    iceConnectionState: peerConnection.iceConnectionState,
    iceGatheringState: peerConnection.iceGatheringState,
    signalingState: peerConnection.signalingState,
  }
}

/**
 * Close peer connection gracefully
 */
export function closePeerConnection(peerConnection: RTCPeerConnection): void {
  peerConnection.close()
}

/**
 * Get ICE connection stats
 */
export async function getIceStats(peerConnection: RTCPeerConnection): Promise<{
  currentRoundTripTime: number | null
  availableOutgoingBitrate: number | null
  connections: Array<{
    local: string
    remote: string
    type: string
    priority: number
  }>
}> {
  const stats = await peerConnection.getStats()
  let currentRoundTripTime: number | null = null
  let availableOutgoingBitrate: number | null = null
  const connections: Array<{
    local: string
    remote: string
    type: string
    priority: number
  }> = []

  stats.forEach(report => {
    if (report.type === 'inbound-rtp') {
      // Get RTT from inbound RTP
      if ('roundTripTime' in report && report.roundTripTime) {
        currentRoundTripTime = report.roundTripTime
      }
    } else if (report.type === 'outbound-rtp') {
      // Get available bitrate
      if ('availableOutgoingBitrate' in report) {
        availableOutgoingBitrate = (report as any).availableOutgoingBitrate
      }
    } else if (report.type === 'candidate-pair') {
      // Get connection details
      const pair = report as any
      if (pair.state === 'succeeded') {
        connections.push({
          local: pair.local?.address || 'unknown',
          remote: pair.remote?.address || 'unknown',
          type: pair.protocol || 'unknown',
          priority: pair.priority || 0,
        })
      }
    }
  })

  return {
    currentRoundTripTime,
    availableOutgoingBitrate,
    connections,
  }
}

/**
 * Create SDP offer
 */
export async function createOffer(peerConnection: RTCPeerConnection): Promise<string> {
  const offer = await peerConnection.createOffer({
    offerToReceiveAudio: false,
    offerToReceiveVideo: false,
  })

  await peerConnection.setLocalDescription(offer)

  if (!offer.sdp) throw new Error('SDP offer generation failed: no SDP content')
  return offer.sdp
}

/**
 * Create SDP answer
 */
export async function createAnswer(peerConnection: RTCPeerConnection): Promise<string> {
  const answer = await peerConnection.createAnswer()
  await peerConnection.setLocalDescription(answer)

  if (!answer.sdp) throw new Error('SDP answer generation failed: no SDP content')
  return answer.sdp
}

/**
 * Handle received SDP offer
 */
export async function handleOffer(peerConnection: RTCPeerConnection, sdpOffer: string): Promise<void> {
  const offer = new RTCSessionDescription({
    type: 'offer',
    sdp: sdpOffer,
  })

  await peerConnection.setRemoteDescription(offer)
}

/**
 * Handle received SDP answer
 */
export async function handleAnswer(peerConnection: RTCPeerConnection, sdpAnswer: string): Promise<void> {
  const answer = new RTCSessionDescription({
    type: 'answer',
    sdp: sdpAnswer,
  })

  await peerConnection.setRemoteDescription(answer)
}

/**
 * Add ICE candidate
 */
export async function addIceCandidate(
  peerConnection: RTCPeerConnection,
  candidate: string,
  sdpMLineIndex: number,
): Promise<void> {
  const iceCandidate = new RTCIceCandidate({
    candidate,
    sdpMLineIndex,
  })

  await peerConnection.addIceCandidate(iceCandidate)
}

/**
 * Setup connection state monitoring
 */
export function monitorConnectionState(
  peerConnection: RTCPeerConnection,
  callbacks: {
    onConnected?: () => void
    onDisconnected?: () => void
    onFailed?: () => void
  },
): () => void {
  const handleConnectionStateChange = () => {
    switch (peerConnection.connectionState) {
      case 'connected':
        callbacks.onConnected?.()
        break
      case 'disconnected':
        callbacks.onDisconnected?.()
        break
      case 'failed':
        callbacks.onFailed?.()
        break
    }
  }

  peerConnection.onconnectionstatechange = handleConnectionStateChange

  // Return cleanup function
  return () => {
    peerConnection.onconnectionstatechange = null
  }
}
