/**
 * Vercel Function: Join Game Session
 *
 * POST /api/games/[token]/join — Player 2 joins an existing game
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
      return handleJoinGame(token, request)
    }

    return errorResponse('Method not allowed', 405)
  },
}

async function handleJoinGame(token: string, request: Request): Promise<Response> {
  try {
    const session = await getSession(token)

    if (!session) {
      return errorResponse('Game session not found', 404)
    }

    if (session.player2Id) {
      return errorResponse('Game session is full')
    }

    const payload = await request.json() as { player2Id?: string }

    if (!payload.player2Id) {
      return errorResponse('Missing player2Id')
    }

    if (payload.player2Id === session.player1Id) {
      return errorResponse('Cannot join as same player')
    }

    await updateSession(token, {
      player2Id: payload.player2Id,
      state: 'waiting',
    })

    return jsonResponse({
      player1Id: session.player1Id,
      gameType: session.gameType,
    })
  } catch (error) {
    console.error('Join game error:', error)
    return errorResponse('Internal server error', 500)
  }
}
