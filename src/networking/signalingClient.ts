/**
 * Signaling Client
 *
 * Handles communication with Vercel Function signaling endpoints.
 * Manages game session creation, joining, and WebRTC negotiation relay.
 *
 * All signaling data (SDP offers/answers, ICE candidates) flows through
 * the status polling endpoint — each player polls and receives only the
 * opponent's data.
 */

import type { GameType } from '@/types/games'

/**
 * Status response from GET /api/games/{token}/status?playerId=xxx
 */
export interface GameStatusResponse {
  state: string
  player1Id: string
  player2Id: string | null
  isReady: boolean
  sdpOffer: string | null
  sdpAnswer: string | null
  iceCandidates: Array<{ candidate: string; sdpMLineIndex: number; timestamp: number }>
}

/**
 * Signaling client for game session management and WebRTC relay.
 */
export class SignalingClient {
  private baseUrl: string
  private playerId: string
  private gameToken?: string

  constructor(baseUrl: string, playerId: string) {
    this.baseUrl = baseUrl.replace(/\/$/, '')
    this.playerId = playerId
  }

  /**
   * Create a new game session.
   * Returns the game token and expiry time.
   */
  async createGame(gameType: GameType): Promise<{ token: string; expiresAt: number }> {
    const data = await this.post<{ token: string; expiresAt: number }>('/games', {
      gameType,
      player1Id: this.playerId,
    })

    this.gameToken = data.token

    return { token: data.token, expiresAt: data.expiresAt }
  }

  /**
   * Join an existing game session.
   */
  async joinGame(gameToken: string): Promise<{ player1Id: string; gameType: GameType }> {
    const data = await this.post<{ player1Id: string; gameType: GameType }>(
      `/games/${gameToken}/join`,
      { player2Id: this.playerId },
    )

    this.gameToken = gameToken

    return data
  }

  /**
   * Get full game session status including signaling data.
   * Passes playerId so the server returns only opponent's ICE candidates.
   */
  async getGameStatus(gameToken: string): Promise<GameStatusResponse> {
    return this.get<GameStatusResponse>(
      `/games/${gameToken}/status?playerId=${encodeURIComponent(this.playerId)}`,
    )
  }

  /**
   * Send SDP offer (Player 1 only).
   */
  async sendOffer(gameToken: string, sdpOffer: string): Promise<void> {
    await this.post(`/games/${gameToken}/offer`, {
      sdpOffer,
      playerId: this.playerId,
    })
  }

  /**
   * Send SDP answer (Player 2 only).
   */
  async sendAnswer(gameToken: string, sdpAnswer: string): Promise<void> {
    await this.post(`/games/${gameToken}/answer`, {
      sdpAnswer,
      playerId: this.playerId,
    })
  }

  /**
   * Send an ICE candidate to the signaling relay.
   */
  async sendIceCandidate(
    gameToken: string,
    candidate: string,
    sdpMLineIndex: number,
  ): Promise<void> {
    await this.post(`/games/${gameToken}/ice-candidate`, {
      candidate,
      sdpMLineIndex,
      fromPlayerId: this.playerId,
    })
  }

  // ── HTTP helpers ──────────────────────────────────────────────

  private async post<T>(path: string, body: unknown): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}))
      throw new Error(
        (errorBody as any)?.error || `Signaling error: ${response.status} ${response.statusText}`,
      )
    }

    return response.json() as Promise<T>
  }

  private async get<T>(path: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    })

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}))
      throw new Error(
        (errorBody as any)?.error || `Signaling error: ${response.status} ${response.statusText}`,
      )
    }

    return response.json() as Promise<T>
  }

  // ── Accessors ─────────────────────────────────────────────────

  getGameToken(): string | undefined {
    return this.gameToken
  }

  setGameToken(token: string): void {
    this.gameToken = token
  }

  getPlayerId(): string {
    return this.playerId
  }
}

/**
 * Helper to create a signaling client with environment config.
 */
export function createSignalingClient(playerId: string): SignalingClient {
  const signalingUrl = import.meta.env.VITE_SIGNALING_URL || '/api'
  return new SignalingClient(signalingUrl, playerId)
}
