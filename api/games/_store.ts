/**
 * Session Store — Upstash Redis
 *
 * Shared session storage for all Vercel Function endpoints.
 * Each game session is stored as JSON with a 30-minute TTL.
 *
 * Key pattern:
 *   game:{token}          → SignalingSession JSON
 *   game:{token}:ice:p1   → Player 1 ICE candidates (Redis list, atomic RPUSH)
 *   game:{token}:ice:p2   → Player 2 ICE candidates (Redis list, atomic RPUSH)
 */

import { Redis } from '@upstash/redis'

/**
 * ICE candidate stored per-player (in Redis list)
 */
export interface StoredIceCandidate {
  candidate: string
  sdpMLineIndex: number
  timestamp: number
}

/**
 * The signaling session stored in Redis.
 * ICE candidates are stored in separate Redis lists for atomic RPUSH.
 */
export interface SignalingSession {
  token: string
  gameType: string
  state: string
  player1Id: string
  player2Id?: string
  sdpOffer?: string
  sdpAnswer?: string
  createdAt: number
  updatedAt: number
  expiresAt: number
}

const SESSION_TTL_SECONDS = 30 * 60 // 30 minutes

/**
 * Lazy-initialized Redis client singleton.
 * Uses Upstash REST API — works in serverless without persistent connections.
 */
let _redis: Redis | null = null

function getRedis(): Redis {
  if (!_redis) {
    _redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    })
  }
  return _redis
}

function sessionKey(token: string): string {
  return `game:${token}`
}

function iceKey(token: string, player: 'p1' | 'p2'): string {
  return `game:${token}:ice:${player}`
}

// ── URL Helpers ─────────────────────────────────────────────────

/**
 * Extract the dynamic [token] segment from a Vercel Function URL.
 * Matches paths like /api/games/{TOKEN}/join, /api/games/{TOKEN}/status, etc.
 */
export function extractTokenFromUrl(url: string): string | null {
  try {
    const pathname = new URL(url).pathname
    const match = pathname.match(/\/api\/games\/([^/]+)/)
    return match ? match[1] : null
  } catch {
    return null
  }
}

// ── Session CRUD ────────────────────────────────────────────────

/**
 * Get a session from Redis. Returns null if not found or expired.
 */
export async function getSession(token: string): Promise<SignalingSession | null> {
  const redis = getRedis()
  const data = await redis.get<SignalingSession>(sessionKey(token))
  return data ?? null
}

/**
 * Create a new session in Redis with TTL.
 */
export async function createSession(session: SignalingSession): Promise<void> {
  const redis = getRedis()
  await redis.set(sessionKey(session.token), session, { ex: SESSION_TTL_SECONDS })
}

/**
 * Update a session in Redis. Merges updates into the existing session.
 * Preserves the remaining TTL.
 */
export async function updateSession(
  token: string,
  updates: Partial<SignalingSession>,
): Promise<SignalingSession | null> {
  const redis = getRedis()
  const existing = await getSession(token)

  if (!existing) return null

  const updated: SignalingSession = {
    ...existing,
    ...updates,
    updatedAt: Date.now(),
  }

  // Preserve remaining TTL (or reset to full if unknown)
  const ttl = await redis.ttl(sessionKey(token))
  const remainingTtl = ttl > 0 ? ttl : SESSION_TTL_SECONDS

  await redis.set(sessionKey(token), updated, { ex: remainingTtl })
  return updated
}

/**
 * Delete a session and its associated ICE candidate lists from Redis.
 */
export async function deleteSession(token: string): Promise<void> {
  const redis = getRedis()
  await redis.del(sessionKey(token), iceKey(token, 'p1'), iceKey(token, 'p2'))
}

// ── ICE Candidate Helpers (atomic via Redis lists) ──────────────

/**
 * Atomically append an ICE candidate to a player's list.
 * Uses RPUSH — no read-modify-write race condition.
 */
export async function appendIceCandidate(
  token: string,
  player: 'p1' | 'p2',
  candidate: StoredIceCandidate,
): Promise<void> {
  const redis = getRedis()
  const key = iceKey(token, player)

  await redis.rpush(key, JSON.stringify(candidate))

  // Ensure the ICE list inherits the session TTL
  const ttl = await redis.ttl(sessionKey(token))
  if (ttl > 0) {
    await redis.expire(key, ttl)
  } else {
    await redis.expire(key, SESSION_TTL_SECONDS)
  }
}

/**
 * Get all ICE candidates for a player, optionally starting from an offset.
 */
export async function getIceCandidates(
  token: string,
  player: 'p1' | 'p2',
): Promise<StoredIceCandidate[]> {
  const redis = getRedis()
  const raw = await redis.lrange(iceKey(token, player), 0, -1)

  return raw.map(entry => {
    if (typeof entry === 'string') {
      return JSON.parse(entry) as StoredIceCandidate
    }
    return entry as StoredIceCandidate
  })
}

// ── Response Helpers ────────────────────────────────────────────

/**
 * CORS helper — returns headers for API responses.
 */
export function corsHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  }
}

/**
 * Handle CORS preflight OPTIONS requests.
 */
export function handleOptions(): Response {
  return new Response(null, {
    status: 204,
    headers: corsHeaders(),
  })
}

/**
 * JSON response helper.
 */
export function jsonResponse(data: unknown, status: number = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: corsHeaders(),
  })
}

/**
 * Error response helper.
 */
export function errorResponse(message: string, status: number = 400): Response {
  return jsonResponse({ error: message }, status)
}
