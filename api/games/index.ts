/**
 * Vercel Function: Create Game Session
 *
 * POST /api/games — Creates a new game session in Redis
 * OPTIONS /api/games — CORS preflight
 *
 * Player 1 calls this to start a game, gets a token to share with Player 2.
 */

import {
  createSession,
  handleOptions,
  jsonResponse,
  errorResponse,
  type SignalingSession,
} from './_store'

const VALID_GAME_TYPES = ['rps', 'coin', 'ttt']

export default {
  async fetch(request: Request) {
    if (request.method === 'OPTIONS') return handleOptions()
    if (request.method === 'POST') return handleCreateGame(request)
    return errorResponse('Method not allowed', 405)
  },
}

/**
 * Generate 8-char uppercase alphanumeric token (ambiguity-free charset)
 */
function generateToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let token = ''
  const bytes = new Uint8Array(8)
  crypto.getRandomValues(bytes)
  for (const b of bytes) {
    token += chars[b % chars.length]
  }
  return token
}

async function handleCreateGame(request: Request): Promise<Response> {
  try {
    const payload = await request.json() as { gameType?: string; player1Id?: string }

    if (!payload.gameType || !payload.player1Id) {
      return errorResponse('Missing required fields: gameType, player1Id')
    }

    if (!VALID_GAME_TYPES.includes(payload.gameType)) {
      return errorResponse('Invalid game type')
    }

    const token = generateToken()
    const now = Date.now()

    const session: SignalingSession = {
      token,
      gameType: payload.gameType,
      state: 'idle',
      player1Id: payload.player1Id,
      createdAt: now,
      updatedAt: now,
      expiresAt: now + 30 * 60 * 1000,
    }

    await createSession(session)

    return jsonResponse({ token, expiresAt: session.expiresAt }, 201)
  } catch (error) {
    console.error('Create game error:', error)
    return errorResponse('Internal server error', 500)
  }
}
