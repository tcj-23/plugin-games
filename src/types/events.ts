/**
 * Event Sourcing Types
 * 
 * Immutable event log for deterministic game state reconstruction
 */

import type { GameType } from './games'

/**
 * Core event interface
 * All game events follow this structure
 */
export interface GameEvent {
  id: string                          // Unique event ID (UUID v4)
  eventType: GameEventType            // What happened
  timestamp: number                   // Server-authoritative timestamp
  playerId: string                    // Which player triggered event
  gameToken: string                   // Associated game session
  payload: Record<string, any>        // Event-specific data
  version: number                     // Event structure version for migrations
  signature?: string                  // For cryptographic verification (optional)
}

/**
 * All possible game events
 */
export const GameEventType = {
  // Session lifecycle
  SESSION_CREATED: 'session_created',
  PLAYER_JOINED: 'player_joined',
  PLAYER_LEFT: 'player_left',
  SESSION_STARTED: 'session_started',
  SESSION_COMPLETED: 'session_completed',

  // Game play
  MOVE_SUBMITTED: 'move_submitted',
  MOVE_VALIDATED: 'move_validated',
  MOVE_REJECTED: 'move_rejected',
  TURN_CHANGED: 'turn_changed',

  // Game outcomes
  GAME_WON: 'game_won',
  GAME_DRAW: 'game_draw',
  GAME_FORFEITED: 'game_forfeited',

  // State changes
  STATE_CHANGED: 'state_changed',
  TIMEOUT: 'timeout',

  // Errors
  VALIDATION_ERROR: 'validation_error',
  CONNECTION_ERROR: 'connection_error',
} as const

export type GameEventType = (typeof GameEventType)[keyof typeof GameEventType]

/**
 * Complete event log for a game
 */
export interface GameEventLog {
  gameToken: string
  events: GameEvent[]
  lastEventTimestamp: number
  version: number                     // Schema version for migrations
}

/**
 * Event stream representation
 * Used for syncing events between peers
 */
export interface EventSnapshot {
  fromTimestamp: number           // Inclusive
  toTimestamp: number             // Inclusive
  events: GameEvent[]
  isComplete: boolean             // True if no events lost
}

/**
 * State reconstruction context
 * Used to compute current game state from events
 */
export interface StateReconstructionContext {
  gameToken: string
  gameType: GameType
  player1Id: string
  player2Id: string
  events: GameEvent[]
  targetTimestamp?: number        // If provided, reconstruct to this point
}
