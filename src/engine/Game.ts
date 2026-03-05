/**
 * Base Game Interface
 * 
 * All game types extend this interface
 * Defines the contract for game behavior
 */

import type { GameMove, ValidatedMove, GameResult } from '@/types/games'
import type { GameEvent } from '@/types/events'

/**
 * Game configuration
 */
export interface GameConfig {
  id: string               // Game identifier (rps, coin, ttt)
  name: string             // Display name
  description: string
  version: string
  minPlayers: number
  maxPlayers: number
  timeoutSeconds: number   // How long before turn expires
  rulesUrl?: string
}

/**
 * Game state that applications work with
 * (different from GameState enum which is session state)
 */
export interface GamePlayState {
  currentTurn: 'player1' | 'player2' | 'none'
  board?: Record<string, any>          // Game-specific board state
  moves?: ValidatedMove[]              // History of moves
  phase?: number                        // Current game phase
  metadata?: Record<string, any>        // Custom game data
}

/**
 * Game rule validation result
 */
export interface ValidationResult {
  isValid: boolean
  error?: string
  suggestion?: string
}

/**
 * Base Game class
 * All concrete games (RPS, Coin, TicTacToe) extend this
 */
export abstract class Game {
  readonly config: GameConfig
  protected state: GamePlayState

  constructor(config: GameConfig) {
    this.config = config
    this.state = {
      currentTurn: 'player1',
      moves: [],
    }
  }

  /**
   * Initialize game for new match
   */
  abstract initialize(): void

  /**
   * Validate a move according to game rules
   * Must be deterministic (same move + state = same result)
   */
  abstract validateMove(move: GameMove): ValidationResult

  /**
   * Execute a validated move
   * Updates internal game state
   */
  abstract executeMove(move: ValidatedMove): void

  /**
   * Check if game has ended
   * Returns true if game is finished (win/draw/forfeit)
   */
  abstract isGameOver(): boolean

  /**
   * Determine winner/result
   * Only call after isGameOver() returns true
   */
  abstract getResult(): GameResult

  /**
   * Get current game state serializable form
   * For sending to opponent
   */
  abstract getState(): GamePlayState

  /**
   * Reconstruct game state from event log
   * Used for replays and verification
   * Must be deterministic
   */
  abstract reconstructFromEvents(events: GameEvent[]): void

  /**
   * Get valid moves for current position
   * Used for UI to show available actions
   */
  abstract getAvailableMoves(): string[]

  /**
   * Convert game state to JSON for storage
   */
  abstract toJSON(): Record<string, any>

  /**
   * Restore game from serialized state
   */
  abstract fromJSON(data: Record<string, any>): void

  /**
   * Get game name
   */
  getName(): string {
    return this.config.name
  }

  /**
   * Get game description
   */
  getDescription(): string {
    return this.config.description
  }

  /**
   * Get game version
   */
  getVersion(): string {
    return this.config.version
  }

  /**
   * Get current game state
   */
  getCurrentState(): GamePlayState {
    return this.state
  }

  /**
   * Check if move is from correct player
   */
  protected isValidPlayer(move: GameMove, expectedRole: string): boolean {
    return move.role.toString() === expectedRole
  }

  /**
   * Record a move in history
   */
  protected recordMove(move: ValidatedMove): void {
    if (!this.state.moves) {
      this.state.moves = []
    }
    this.state.moves.push(move)
  }

  /**
   * Get last N moves
   */
  protected getLastMoves(count: number): ValidatedMove[] {
    if (!this.state.moves) return []
    return this.state.moves.slice(-count)
  }
}

/**
 * Game factory for creating game instances
 */
export class GameFactory {
  private static registry = new Map<string, typeof Game>()

  /**
   * Register a game type
   */
  static register(gameId: string, GameClass: typeof Game): void {
    this.registry.set(gameId, GameClass)
  }

  /**
   * Create game instance by ID
   */
  static create(gameId: string): Game | null {
    const GameClass = this.registry.get(gameId)
    if (!GameClass) {
      return null
    }
    return new (GameClass as any)()
  }

  /**
   * Get registered game types
   */
  static getRegisteredGames(): string[] {
    return Array.from(this.registry.keys())
  }

  /**
   * Check if game type exists
   */
  static isRegistered(gameId: string): boolean {
    return this.registry.has(gameId)
  }

  /**
   * Register all built-in games (lazy to avoid circular deps)
   */
  static async registerBuiltins(): Promise<void> {
    const { HeadsOrTails } = await import('@/games/HeadsOrTails')
    const { RockPaperScissors } = await import('@/games/RockPaperScissors')
    GameFactory.register('coin', HeadsOrTails)
    GameFactory.register('rps', RockPaperScissors)
  }
}
