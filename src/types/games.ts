/**
 * Game State Machine Types
 * 
 * Defines game states and transitions for all game types
 */

/**
 * Core game state enum
 * All games transition through these states
 */
export const GameState = {
  IDLE: 'idle',
  WAITING: 'waiting',
  PLAYING: 'playing',
  FINISHED: 'finished',
  ERROR: 'error',
} as const

export type GameState = (typeof GameState)[keyof typeof GameState]

/**
 * Game type enumeration
 * Identifies which game is being played
 */
export const GameType = {
  ROCK_PAPER_SCISSORS: 'rps',
  HEADS_OR_TAILS: 'coin',
  TIC_TAC_TOE: 'ttt',
} as const

export type GameType = (typeof GameType)[keyof typeof GameType]

/**
 * Player role in game
 */
export const PlayerRole = {
  PLAYER_1: 'player1',
  PLAYER_2: 'player2',
} as const

export type PlayerRole = (typeof PlayerRole)[keyof typeof PlayerRole]

/**
 * Game result enumeration
 */
export const GameResult = {
  PLAYER_1_WINS: 'player1_wins',
  PLAYER_2_WINS: 'player2_wins',
  DRAW: 'draw',
  ABORTED: 'aborted',
} as const

export type GameResult = (typeof GameResult)[keyof typeof GameResult]

/**
 * Game session data structure
 * Represents a single game instance
 */
export interface GameSession {
  token: string                    // Unique game session identifier
  gameType: GameType               // Which game is being played
  state: GameState                 // Current state
  player1Id: string               // First player identifier
  player2Id?: string              // Second player identifier (optional during waiting)
  createdAt: number               // Unix timestamp
  updatedAt: number               // Last update timestamp
  expiresAt: number               // Session expiry time
  result?: GameResult             // Game outcome (null while playing)
  metadata?: Record<string, any>  // Game-specific metadata
}

/**
 * Game move interface
 * Represents a player action during gameplay
 */
export interface GameMove {
  playerId: string
  role: PlayerRole
  moveData: Record<string, any>   // Game-specific move format
  timestamp: number               // Client timestamp
}

/**
 * Validated server move
 * After server validation and authorization
 */
export interface ValidatedMove extends GameMove {
  serverTimestamp: number         // Server-authoritative timestamp
  isValid: boolean
  validationError?: string
}

/**
 * Game phase for tracking game progression
 */
export interface GamePhase {
  number: number                  // Phase number (1, 2, 3...)
  state: GameState
  startedAt: number
  endedAt?: number
  player1Data?: Record<string, any>
  player2Data?: Record<string, any>
}

/**
 * Connection status for players
 */
export const ConnectionStatus = {
  DISCONNECTED: 'disconnected',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  ERROR: 'error',
} as const

export type ConnectionStatus = (typeof ConnectionStatus)[keyof typeof ConnectionStatus]

/**
 * Player status in game
 */
export interface PlayerStatus {
  playerId: string
  role: PlayerRole
  connectionStatus: ConnectionStatus
  lastHeartbeat: number
  isReady: boolean
}

/**
 * Game session status
 * Complete view of game state for both players
 */
export interface GameSessionStatus {
  session: GameSession
  players: PlayerStatus[]
  phase?: GamePhase
  allowedMoves?: string[]         // Current valid moves
  expectedNextState?: GameState   // For determinism verification
}
