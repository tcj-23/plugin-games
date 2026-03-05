/**
 * Vercel Function: Send ICE Candidate
 *
 * POST /api/games/[token]/ice-candidate — Send ICE candidate to relay
 * OPTIONS — CORS preflight
 *
 * Atomically appends to player's ICE candidate Redis list via RPUSH.
 * The status endpoint returns only the opponent's candidates.
 */

import {
  getSession,
  appendIceCandidate,
  extractTokenFromUrl,
  handleOptions,
  jsonResponse,
  errorResponse,
  type StoredIceCandidate,
} from '../_store'

export default {
  async fetch(request: Request) {
    if (request.method === 'OPTIONS') return handleOptions()

    const token = extractTokenFromUrl(request.url)
    if (!token) return errorResponse('Missing game token', 400)

    if (request.method === 'POST') {
      return handleSendIceCandidate(token, request)
    }

    return errorResponse('Method not allowed', 405)
  },
}

async function handleSendIceCandidate(token: string, request: Request): Promise<Response> {
  try {
    const session = await getSession(token)

    if (!session) {
      return errorResponse('Game session not found', 404)
    }

    const payload = await request.json() as {
      candidate?: string
      sdpMLineIndex?: number
      fromPlayerId?: string
    }

    if (!payload.candidate || payload.sdpMLineIndex === undefined || !payload.fromPlayerId) {
      return errorResponse('Missing ICE candidate data (candidate, sdpMLineIndex, fromPlayerId)')
    }

    const iceCandidate: StoredIceCandidate = {
      candidate: payload.candidate,
      sdpMLineIndex: payload.sdpMLineIndex,
      timestamp: Date.now(),
    }

    // Atomically append to the correct player's Redis list
    if (payload.fromPlayerId === session.player1Id) {
      await appendIceCandidate(token, 'p1', iceCandidate)
    } else if (payload.fromPlayerId === session.player2Id) {
      await appendIceCandidate(token, 'p2', iceCandidate)
    } else {
      return errorResponse('fromPlayerId does not match any player in this session', 403)
    }

    return jsonResponse({ success: true })
  } catch (error) {
    console.error('Send ICE candidate error:', error)
    return errorResponse('Internal server error', 500)
  }
}
