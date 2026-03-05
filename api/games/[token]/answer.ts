/**
 * Vercel Function: Send SDP Answer
 *
 * POST /api/games/[token]/answer — Player 2 sends SDP answer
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
      return handleSendAnswer(token, request)
    }

    return errorResponse('Method not allowed', 405)
  },
}

async function handleSendAnswer(token: string, request: Request): Promise<Response> {
  try {
    const session = await getSession(token)

    if (!session) {
      return errorResponse('Game session not found', 404)
    }

    const payload = await request.json() as { sdpAnswer?: string; playerId?: string }

    if (!payload.sdpAnswer) {
      return errorResponse('Missing SDP answer')
    }

    // playerId is required for authorization
    if (!payload.playerId || payload.playerId !== session.player2Id) {
      return errorResponse('Only the joining player can send SDP answers', 403)
    }

    // State guard: offer must exist before answer
    if (!session.sdpOffer) {
      return errorResponse('No SDP offer exists yet', 409)
    }

    // State guard: prevent overwriting existing answer
    if (session.sdpAnswer) {
      return errorResponse('SDP answer already submitted', 409)
    }

    await updateSession(token, { sdpAnswer: payload.sdpAnswer })

    return jsonResponse({ success: true })
  } catch (error) {
    console.error('Send answer error:', error)
    return errorResponse('Internal server error', 500)
  }
}
