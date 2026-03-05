/**
 * Vercel Function: Send SDP Offer
 *
 * POST /api/games/[token]/offer — Player 1 sends SDP offer
 * OPTIONS — CORS preflight
 */

import {
  getSession,
  updateSession,
  extractTokenFromUrl,
  handleOptions,
  jsonResponse,
  errorResponse,
} from '../_store'

export default {
  async fetch(request: Request) {
    if (request.method === 'OPTIONS') return handleOptions()

    const token = extractTokenFromUrl(request.url)
    if (!token) return errorResponse('Missing game token', 400)

    if (request.method === 'POST') {
      return handleSendOffer(token, request)
    }

    return errorResponse('Method not allowed', 405)
  },
}

async function handleSendOffer(token: string, request: Request): Promise<Response> {
  try {
    const session = await getSession(token)

    if (!session) {
      return errorResponse('Game session not found', 404)
    }

    const payload = await request.json() as { sdpOffer?: string; playerId?: string }

    if (!payload.sdpOffer) {
      return errorResponse('Missing SDP offer')
    }

    // playerId is required for authorization
    if (!payload.playerId || payload.playerId !== session.player1Id) {
      return errorResponse('Only the game creator can send SDP offers', 403)
    }

    // State guard: player 2 must have joined
    if (!session.player2Id) {
      return errorResponse('Player 2 has not joined yet', 409)
    }

    // State guard: prevent overwriting existing offer
    if (session.sdpOffer) {
      return errorResponse('SDP offer already submitted', 409)
    }

    await updateSession(token, { sdpOffer: payload.sdpOffer })

    return jsonResponse({ success: true })
  } catch (error) {
    console.error('Send offer error:', error)
    return errorResponse('Internal server error', 500)
  }
}
