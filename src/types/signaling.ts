/**
 * Signaling Server Types
 * 
 * Types for WebRTC signaling and game session management
 * Used by both client and Vercel Functions
 */

import type { GameType } from './games'

/**
 * Signaling message types for game session setup
 */
export const SignalingMessageType = {
  CREATE_GAME: 'create_game',
  GAME_CREATED: 'game_created',
  JOIN_GAME: 'join_game',
  GAME_JOINED: 'game_joined',
  SEND_OFFER: 'send_offer',
  SEND_ANSWER: 'send_answer',
  SEND_ICE_CANDIDATE: 'send_ice_candidate',
  GAME_STATUS: 'game_status',
  ERROR: 'error',
  HEARTBEAT: 'heartbeat',
} as const

export type SignalingMessageType = (typeof SignalingMessageType)[keyof typeof SignalingMessageType]

/**
 * Base signaling message
 */
export interface SignalingMessage {
  type: SignalingMessageType
  timestamp: number
  gameToken?: string
  playerId?: string
  data?: Record<string, any>
}

/**
 * API request/response types for Vercel Functions
 */
export interface ApiCreateGameRequest {
  gameType: GameType
  player1Id: string
}

export interface ApiCreateGameResponse {
  token: string
  expiresAt: number
}

export interface ApiJoinGameRequest {
  player2Id: string
}

export interface ApiJoinGameResponse {
  player1Id: string
  gameType: GameType
}

/**
 * Create game response
 */
export interface CreateGameResponse extends SignalingMessage {
  gameToken: string
  data: {
    expiresAt: number
  }
}

/**
 * Join game response
 */
export interface JoinGameResponse extends SignalingMessage {
  gameToken: string
  data: {
    player1Id: string
    gameType: GameType
  }
}

/**
 * Game status query response
 */
export interface GameStatusMessage extends SignalingMessage {
  gameToken: string
  data: {
    state: string
    player1Id: string
    player2Id?: string
    isReady: boolean
  }
}

/**
 * Heartbeat message for connection keep-alive
 */
export interface HeartbeatMessage extends SignalingMessage {
  gameToken: string
  playerId: string
}

/**
 * Session state stored on server
 * Used by Vercel Functions to manage sessions
 */
export interface SessionState {
  token: string
  gameType: GameType
  state: string
  player1: {
    id: string
    connectTime: number
    lastHeartbeat: number
  }
  player2?: {
    id: string
    connectTime: number
    lastHeartbeat: number
  }
  sdpOffer?: string
  sdpAnswer?: string
  iceCandidates: IceCandidate[]
  createdAt: number
  expiresAt: number
}

/**
 * ICE candidate structure
 */
export interface IceCandidate {
  candidate: string
  sdpMLineIndex: number
  timestamp: number
  fromPlayerId: string
}

export interface ApiGameStatusResponse {
  state: string
  player1Id: string
  player2Id?: string
  isReady: boolean
}
