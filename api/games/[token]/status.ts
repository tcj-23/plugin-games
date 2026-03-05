/**
 * Vercel Function: Get Game Status (Signaling Relay)
 *
 * GET /api/games/[token]/status?playerId=xxx
 * OPTIONS — CORS preflight
 *
 * Returns full session state including SDP offer/answer and
 * the *opponent's* ICE candidates (filtered by playerId param).
 * This is the single endpoint both players poll for signaling data.
 */

import {
  getSession,
  getIceCandidates,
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

    if (request.method === 'GET') {
      const url = new URL(request.url)
      const playerId = url.searchParams.get('playerId')
      return handleGetStatus(token, playerId)
    }

    return errorResponse('Method not allowed', 405)
  },
}

async function handleGetStatus(
  token: string,
  playerId: string | null,
): Promise<Response> {
  try {
    const session = await getSession(token)

    if (!session) {
      return errorResponse('Game session not found', 404)
    }

    // Require playerId for ICE candidate filtering
    if (!playerId) {
      return errorResponse('playerId query parameter is required', 400)
    }

    if (playerId !== session.player1Id && playerId !== session.player2Id) {
      return errorResponse('playerId does not match any player in this session', 403)
    }

    // Get opponent's ICE candidates from Redis list
    const opponentIceCandidates = playerId === session.player1Id
      ? await getIceCandidates(token, 'p2') // P1 gets P2's candidates
      : await getIceCandidates(token, 'p1') // P2 gets P1's candidates

    return jsonResponse({
      state: session.state,
      player1Id: session.player1Id,
      player2Id: session.player2Id ?? null,
      isReady: !!session.player2Id,
      sdpOffer: session.sdpOffer ?? null,
      sdpAnswer: session.sdpAnswer ?? null,
      iceCandidates: opponentIceCandidates,
    })
  } catch (error) {
    console.error('Get status error:', error)
    return errorResponse('Internal server error', 500)
  }
}
